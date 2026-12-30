#include "IsleAtlas.h"
#include "Equator.h"
#include "Async/Async.h"
#include "HAL/PlatformProcess.h"
#include "Misc/CommandLine.h"
#include "GameFramework/Actor.h"
#include "HAL/FileManager.h"
#include "Misc/Compression.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/Archive.h"

class FIsleVolume
{
public:
    TUniquePtr<FArchive> Reader;
    FCriticalSection Lock;
    FString Label;
    FQuayBuffer Read(FIsleEntry E)
    {
        TArray<uint8> Encoded, Plain;
        Encoded.SetNumUninitialized(E.Compressed);
        {
            FScopeLock Guard(&Lock);
            Reader->Seek(E.Offset);
            Reader->Serialize(Encoded.GetData(), E.Compressed);
            if (Reader->IsError()) return nullptr;
        }
        Plain.SetNumUninitialized(E.Bytes);
        if (!FCompression::UncompressMemory(NAME_Zlib, Plain.GetData(), E.Bytes, Encoded.GetData(), E.Compressed))
            return nullptr;
        auto Mesh = MakeShared<FQuayMeshData, ESPMode::ThreadSafe>();
        if (!Mesh->Decode(Plain,E.Origin())) return nullptr;
        return Mesh;
    }
};

void FIsleAtlas::Init(AActor* Host)
{
    Parent = Host;
    // Mesh decoding shares neither state nor timing with the engine's
    // asset loader. Keep road and bridge reads moving through a cold
    // texture or shader upload. Never take over the engine I/O pool.
    bool bIsolate=FPlatformProcess::SupportsMultithreading();
#if !UE_BUILD_SHIPPING
    bIsolate &= !FParse::Param(FCommandLine::Get(),TEXT("EqSharedIO"));
#endif
    if (bIsolate)
    {
        Readers.Reset(FQueuedThreadPool::Allocate());
        const int32 Workers=FMath::Clamp(FPlatformMisc::NumberOfCoresIncludingHyperthreads()/4,2,5);
        if (!Readers || !Readers->Create(Workers,512*1024,TPri_Normal,TEXT("EquatorRoad")))
            Readers.Reset();
        else UE_LOG(LogEquator,Display,TEXT("Isle | %d road readers"),Workers);
    }
    const FString Dir = FPaths::ConvertRelativePathToFull(FPaths::ProjectContentDir()/TEXT("IsleData/Regions"));
    TArray<FString> Tables;
    IFileManager::Get().FindFiles(Tables, *(Dir/TEXT("*.eix")), true, false);
    Tables.Sort();
    TMap<uint32,int32> Sites, FarSites;
    for (const FString& Table : Tables)
    {
        const FString Name = FPaths::GetBaseFilename(Table);
        TArray<uint8> Bytes;
        if (!FFileHelper::LoadFileToArray(Bytes, *(Dir/Table)) || Bytes.Num()<8)
        {
            ++Errors;
            UE_LOG(LogEquator, Error, TEXT("Missing index %s"), *Table);
            continue;
        }
        const uint32* Head = reinterpret_cast<const uint32*>(Bytes.GetData());
        if (Head[0]!=0x36584745 || 8LL + Head[1]*48LL != Bytes.Num())
        {
            ++Errors;
            UE_LOG(LogEquator, Error, TEXT("Corrupt index %s"), *Table);
            continue;
        }
        auto Volume = MakeShared<FIsleVolume,ESPMode::ThreadSafe>();
        Volume->Reader.Reset(IFileManager::Get().CreateFileReader(*(Dir/(Name+TEXT(".edb")))));
        Volume->Label = Name;
        if (!Volume->Reader)
        {
            ++Errors;
            UE_LOG(LogEquator, Error, TEXT("Missing geometry archive %s"), *Name);
            continue;
        }
        const int32 File = Files.Add(Volume);
        const bool bForest = Name == TEXT("forest");
        const bool bStreet = Name == TEXT("street");
        const bool bTurf = Name == TEXT("turf");
        const auto* Items = reinterpret_cast<const FIsleEntry*>(Head+2);
        const uint64 FileSize = Volume->Reader->TotalSize();
        // Half sizes emitted by islandPack, including its coarser road,
        // foundation and skyline grids. Sites use individual draw radii.
        const bool bSite = Name == TEXT("site");
        const bool bFar = Name == TEXT("distant");
        const bool bUrban = Name == TEXT("horizon");
        const bool bShore = Name == TEXT("seaboard");
        float Half = 96.f;
        if (Name == TEXT("ground")) Half = 256.f;
        else if (Name == TEXT("road0") || Name == TEXT("bridge") || Name == TEXT("pier") ||
                 Name == TEXT("tower2")) Half = 192.f;
        else if (Name == TEXT("tower3")) Half = 288.f;
        else if (Name == TEXT("display")) Half = 48.f;
        else if (bTurf) Half = 16.f;
        else if (bFar) Half = 0.f;
        else if (bUrban) Half = 576.f;
        else if (bShore) Half = 1152.f;
        float Cost = 1;
        if (Name == TEXT("ground") || Name == TEXT("road0")) Cost = .12f;
        else if (Name.StartsWith(TEXT("tower"))) Cost = .38f;
        else if (Name == TEXT("bridge")) Cost = .18f;
        else if (Name == TEXT("pier")) Cost = .25f;
        else if (bSite) Cost = .45f;
        else if (Name == TEXT("road1")) Cost = .55f;
        else if (bForest || Name == TEXT("roofs")) Cost = 1.32f;
        else if (bTurf) Cost = 1.61f;
        else if (bUrban) Cost = .218f;
        else if (bShore) Cost = .087f;
        Index.Reserve(Index.Num() + int32(Head[1]));
        for (uint32 I=0; I<Head[1]; ++I)
        {
            const FIsleEntry& Row = Items[I];
            if (Row.Bytes<20 || Row.Bytes>512*1024*1024 || Row.Compressed>512*1024*1024 ||
                Row.Offset>FileSize || Row.Compressed>FileSize-Row.Offset ||
                !FMath::IsFinite(Row.X+Row.Z+Row.Range[3]+Row.Near))
            {
                ++Errors;
                continue;
            }
            const float Extent = bSite ? FMath::Clamp(.385f*Row.Range[2],0.f,545.f) : Half;
            const int32 Key = Index.Add({Row,File,Cost,Extent,bSite,bForest,bStreet,bTurf,bUrban||bShore});
            if (bSite) Sites.Add(Row.Slot,Key);
            else if (bFar) FarSites.Add(Row.Slot,Key);
        }
    }
    // Slot, not the physical row, identifies a landmark. A volume may
    // omit empty sites. Match only alternatives that share a swap radius.
    for(const auto& Pair:FarSites)
    {
        const int32* Local=Sites.Find(Pair.Key);
        if (!Local) continue;
        const FIsleEntry& A=Index[*Local].Address;
        const FIsleEntry& B=Index[Pair.Value].Address;
        if (A.X!=B.X || A.Z!=B.Z || A.Range[2]!=B.Near) continue;
        Alternates.Add(Pair.Value,*Local);
        Alternates.Add(*Local,Pair.Value);
    }
    UE_LOG(LogEquator, Display, TEXT("Isle | %d volumes, %d entries, %d errors | %s"), Files.Num(), Index.Num(), Errors, *Dir);
    if (Index.IsEmpty()) ++Errors;
}

FIntPoint FIsleAtlas::NearProgress() const
{
    int32 Count=0,Total=0;
    for(int32 I:Wanted)
    {
        const FCell& Cell=Index[I];
        if(Cell.RankAt(Last)>236.f || Rejected.Contains(I))continue;
        ++Total;
        if (Live.Contains(I)) ++Count;
    }
    return FIntPoint(Count,Total);
}

bool FIsleAtlas::Ready() const
{
    if (Live.Num()<1 || bShutdown || Quality<0) return false;
    if (!Queue.Num() && Active.IsEmpty()) return true;
    if (Queue.Num() && Queue.Last().Rank < 180.f) return false;
    for (const auto& Job : Active)
    {
        const FCell& C=Index[Job.Cell];
        if (Wanted.Contains(Job.Cell) && C.RankAt(Last) < 180.f) return false;
    }
    return true;
}

void FIsleAtlas::Plan(const FVector& Point)
{
    Last = Point;
    Since = FPlatformTime::Seconds();
    Wanted.Reset();
    Queue.Reset();
    const float X = float(Point.Y*.01), Z = float(-Point.X*.01);
    const float Above=FMath::Clamp((float(Point.Z)-4250.f)/6870.f,0.f,1.f);
    TSet<int32> Loading;
    for (const auto& Job : Active) Loading.Add(Job.Cell);
    for (int32 I=0; I<Index.Num(); ++I)
    {
        const auto& Cell = Index[I];
        const FIsleEntry& E = Cell.Address;
        const float DX=E.X-X, DZ=E.Z-Z;
        const float R=E.Range[Quality]*(Cell.bOutlook ? 1.f+Above*.264f : 1.f);
        const float D2=DX*DX+DZ*DZ;
        if (D2>FMath::Square(R+67.f) || D2<FMath::Square(E.Near)) continue;
        const bool bLoaded = Live.Contains(I);
        if (D2>R*R && (!bLoaded || Cell.bSite)) continue;
        if (E.Near>0 && D2==FMath::Square(E.Near) && Alternates.Contains(I)) continue;
        Wanted.Add(I);
        if (bLoaded || Loading.Contains(I) || Rejected.Contains(I)) continue;
        const float Rank = Cell.Rank(DX,DZ);
        Queue.Add({I,Rank});
    }
    Queue.Sort([](const FRequest& A,const FRequest& B){return A.Rank>B.Rank;});
}

void FIsleAtlas::Mount(int32 Key, FQuayBuffer Buffer, const TArray<TObjectPtr<UMaterialInterface>>& Palette)
{
    if(const int32* Other=Alternates.Find(Key)) Unload(*Other);
    auto& Record = Live.Add(Key);
    Record.Buffer = Buffer;
    const auto& Item = Index[Key];
    GeometryBytes += Buffer->Footprint();
    Triangles += Buffer->Indices.Num()/3;
    if (Item.bTree && OnPlant) OnPlant(Key, Buffer->Instances);
    if (Item.bStreet && OnFit) OnFit(Key,Item.Address.Origin(),Buffer->Instances);
    if (Item.bTurf && OnTurf) OnTurf(Key,Item.Address.Origin(),Buffer->Instances);
    if (Buffer->Indices.IsEmpty()) return;
    auto* Part = NewObject<UQuayMesh>(Parent.Get());
    Part->SetMobility(EComponentMobility::Static);
    if (Item.bOutlook || Files[Item.File]->Label==TEXT("ground")) Part->SetCastShadow(false);
    Part->SetWorldLocation(Item.Address.Origin());
    Part->Bind(Opening.Cut(Buffer,Item.Address.Origin()), Palette);
    Part->RegisterComponent();
    Record.Mesh = Part;
}

void FIsleAtlas::SetOpening(const FShopOpening& Window,const TArray<TObjectPtr<UMaterialInterface>>& Palette)
{
    Opening=Window;
    for(auto& Pair:Live)
    {
        auto& Record=Pair.Value;
        if(auto* Part=Record.Mesh.Get())
        {
            const auto Visible=Opening.Cut(Record.Buffer,Index[Pair.Key].Address.Origin());
            if(Visible!=Part->GetGeometry()) Part->Bind(Visible,Palette);
        }
    }
}

void FIsleAtlas::Unload(int32 Key)
{
    FMounted Record;
    if (!Live.RemoveAndCopyValue(Key,Record)) return;
    GeometryBytes -= Record.Buffer->Footprint();
    Triangles -= Record.Buffer->Indices.Num()/3;
    if (Index[Key].bTree && OnUproot) OnUproot(Key);
    if (Index[Key].bStreet && OnStrip) OnStrip(Key);
    if (Index[Key].bTurf && OnMow) OnMow(Key);
    if (auto* Part = Record.Mesh.Get()) Part->DestroyComponent();
}

void FIsleAtlas::Update(const FVector& Eye, int32 Level, const TArray<TObjectPtr<UMaterialInterface>>& Palette)
{
    if (!Parent.IsValid() || bShutdown) return;
    const double Start = FPlatformTime::Seconds();
    Level = FMath::Clamp(Level,0,3);
    const double Dist = FVector::DistSquared2D(Eye,Last);
    if (Quality!=Level || FMath::Abs(Eye.Z-Last.Z)>825. || Dist>FMath::Square(1900.) || (Start-Since>.265 && Dist>FMath::Square(460.)))
    {
        Quality = Level;
        Plan(Eye);
    }
    int32 Removed[32]; int32 N = 0;
    for (const auto& Pair : Live)
    {
        if (Wanted.Contains(Pair.Key)) continue;
        // Keep the old silhouette until its replacement is mounted. It
        // must still go away if the player moves clear of both ranges.
        const int32* Other=Alternates.Find(Pair.Key);
        if (Other && Wanted.Contains(*Other) && !Live.Contains(*Other)) continue;
        Removed[N++] = Pair.Key;
        if (N==32) break;
    }
    for (int32 I=0; I<N; ++I) Unload(Removed[I]);
    const double TimeBudget = Live.Num()<150 ? .009 : .0038;
    int32 Placed = 0;
    // Mount ready parcels in submission order. The old reverse scan
    // kept expensive landing surfaces behind a stream of small props.
    for (int32 J=0; J<Active.Num(); )
    {
        if (!Active[J].Future.IsReady()) { ++J; continue; }
        const int32 Key = Active[J].Cell;
        auto Data = Active[J].Future.Get();
        Active.RemoveAt(J,1,EAllowShrinking::No);
        if (!Data)
        {
            ++Errors;
            Rejected.Add(Key);
            UE_LOG(LogEquator,Error,TEXT("Unreadable cell %d in %s"),Key,*Files[Index[Key].File]->Label);
            continue;
        }
        if (Wanted.Contains(Key)) Mount(Key, MoveTemp(Data), Palette);
        if (++Placed >= 28 || FPlatformTime::Seconds()-Start > TimeBudget) break;
    }
    while (Active.Num() < 24 && Queue.Num())
    {
        const FRequest Request = Queue.Pop(EAllowShrinking::No);
        const auto& Cell = Index[Request.Cell];
        const auto File = Files[Cell.File];
        const auto Address = Cell.Address;
        Active.Add(FJob{Request.Cell,AsyncPool(Readers ? *Readers : *GThreadPool,[File,Address]()
        {
            return File->Read(Address);
        })});
    }
}

void FIsleAtlas::LampsInRange(const FVector& P, TArray<FQuayLamp>& Output, float Distance) const
{
    Output.Reset();
    const double Radius2=Distance*Distance;
    for (const auto& Pair : Live)
    {
        for (const auto& Lamp : Pair.Value.Buffer->Lamps)
            if (FVector::DistSquared(P,Lamp.Position)<Radius2) Output.Add(Lamp);
    }
}
void FIsleAtlas::Close()
{
    bShutdown = true;
    // No worker captures an actor or an atlas. The only held objects are
    // immutable index rows and shared archive readers.
    for (auto& Job : Active) Job.Future.Wait();
    Active.Reset();
    if (Readers)
    {
        Readers->Destroy();
        Readers.Reset();
    }
    TArray<int32> All;
    Live.GenerateKeyArray(All);
    for (int32 Key : All) Unload(Key);
    Files.Reset();
}
