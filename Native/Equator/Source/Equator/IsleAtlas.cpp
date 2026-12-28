#include "IsleAtlas.h"
#include "Equator.h"
#include "Async/Async.h"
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
    const FString Dir = FPaths::ConvertRelativePathToFull(FPaths::ProjectContentDir()/TEXT("IsleData/Regions"));
    TArray<FString> Tables;
    IFileManager::Get().FindFiles(Tables, *(Dir/TEXT("*.eix")), true, false);
    Tables.Sort();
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
        float Cost = 1;
        if (Name == TEXT("ground") || Name == TEXT("road0")) Cost = .12f;
        else if (Name.StartsWith(TEXT("tower"))) Cost = .38f;
        else if (Name == TEXT("site") || Name == TEXT("road1")) Cost = .55f;
        else if (bForest || Name == TEXT("roofs")) Cost = 1.32f;
        else if (bTurf) Cost = 1.61f;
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
            Index.Add({Row,File,Cost,bForest,bStreet,bTurf});
        }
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
        const double Distance2=FVector::DistSquared2D(Cell.Address.Origin(),Last);
        if(Distance2*Cell.Bias*Cell.Bias>FMath::Square(29200.) || Rejected.Contains(I))continue;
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
        if (FVector::DistSquared2D(C.Address.Origin(),Last)*C.Bias*C.Bias < FMath::Square(18500.)) return false;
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
    TSet<int32> Loading;
    for (const auto& Job : Active) Loading.Add(Job.Cell);
    for (int32 I=0; I<Index.Num(); ++I)
    {
        const auto& Cell = Index[I];
        const FIsleEntry& E = Cell.Address;
        const float DX=E.X-X, DZ=E.Z-Z;
        const float R=E.Range[Quality];
        const float D2=DX*DX+DZ*DZ;
        if (D2>FMath::Square(R+67.f) || D2<FMath::Square(E.Near)) continue;
        const bool bLoaded = Live.Contains(I);
        if (D2>R*R && (!bLoaded || Files[Cell.File]->Label==TEXT("site"))) continue;
        Wanted.Add(I);
        if (bLoaded || Loading.Contains(I) || Rejected.Contains(I)) continue;
        const float Rank = FMath::Sqrt(D2)*Cell.Bias + FMath::Min(E.Bytes*.000006f, 60.f);
        Queue.Add({I,Rank});
    }
    Queue.Sort([](const FRequest& A,const FRequest& B){return A.Rank>B.Rank;});
}

void FIsleAtlas::Mount(int32 Key, FQuayBuffer Buffer, const TArray<TObjectPtr<UMaterialInterface>>& Palette)
{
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
    if (Files[Item.File]->Label==TEXT("ground")) Part->SetCastShadow(false);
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
    if (Quality!=Level || Dist>FMath::Square(1900.) || (Start-Since>.265 && Dist>FMath::Square(460.)))
    {
        Quality = Level;
        Plan(Eye);
    }
    int32 Removed[32]; int32 N = 0;
    for (const auto& Pair : Live)
    {
        if (!Wanted.Contains(Pair.Key)) Removed[N++] = Pair.Key;
        if (N==32) break;
    }
    for (int32 I=0; I<N; ++I) Unload(Removed[I]);
    const double TimeBudget = Live.Num()<150 ? .009 : .0038;
    int32 Placed = 0;
    for (int32 J=Active.Num()-1; J>=0; --J)
    {
        if (!Active[J].Future.IsReady()) continue;
        const int32 Key = Active[J].Cell;
        auto Data = Active[J].Future.Get();
        Active.RemoveAtSwap(J,1,EAllowShrinking::No);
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
        Active.Add(FJob{Request.Cell,Async(EAsyncExecution::ThreadPool,[File,Address]()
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
    TArray<int32> All;
    Live.GenerateKeyArray(All);
    for (int32 Key : All) Unload(Key);
    Files.Reset();
}
