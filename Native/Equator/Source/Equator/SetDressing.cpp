#include "SetDressing.h"
#include "IsleDirector.h"
#include "Equator.h"
#include "ShowStream.h"
#include "ProceduralMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/Material.h"
#include "Engine/Texture2D.h"
#include "ImageUtils.h"
#include "Dom/JsonObject.h"
#include "Misc/Paths.h"
#include "Misc/FileHelper.h"

bool FSetDressing::Frame(AIsleDirector* Host,const FJsonObject& State,bool bHideOptional)
{
    ++Serial;
    int64 Picture=0;
    State.TryGetNumberField(TEXT("paper"),Picture);
    bool bUsesPaper=false;
    const TArray<TSharedPtr<FJsonValue>>* Records=nullptr;
    if(State.TryGetArrayField(TEXT("sets"),Records))
    {
        constexpr int32 Stride=12;
        if(Records->Num()%Stride || Records->Num()>Stride*640) return false;
        for(int32 K=0;K<Records->Num();K+=Stride)
        {
            auto D=[Records,K](int32 At){return (*Records)[K+At]->AsNumber();};
            const int32 Id=int32(D(0)),Type=int32(D(1));
            const int32 Flags=int32(D(11));
            if((Flags&1)&&bHideOptional)continue;
            if(Id<0||Type<0||Type>999) return false;
            auto& Old=Scenery.FindOrAdd(Id);
            if(Old.Stamp==Serial) return false;
            Old.Stamp=Serial;
            const FVector P(D(2),D(3),D(4)),Scale(D(8),D(9),D(10));
            const FRotator View(D(6),D(5),D(7));
            if(P.ContainsNaN() || View.ContainsNaN() || Scale.ContainsNaN() || Scale.GetMin()<=0. || Scale.GetMax()>655.) return false;
            const FTransform Pose(View.Quaternion(),P,Scale);
            UQuayMesh* Part=Old.Component.Get();
            if(!Part || Old.Style!=Type)
            {
                auto& Model=Assets.FindOrAdd(Type);
                if(!Model)
                {
                    TArray<uint8> Bytes;
                    const auto File=FPaths::ProjectContentDir()/TEXT("IsleData/StreetKit")/FString::FromInt(Type)+TEXT(".eqp");
                    auto Parsed=MakeShared<FQuayMeshData,ESPMode::ThreadSafe>();
                    if(!FFileHelper::LoadFileToArray(Bytes,*File)||!Parsed->Decode(Bytes,FVector::ZeroVector))
                    {
                        UE_LOG(LogEquator,Error,TEXT("Cannot read set piece %d"),Type);
                        return false;
                    }
                    Model=MoveTemp(Parsed);
                }
                if(Part) Part->DestroyComponent();
                Part=NewObject<UQuayMesh>(Host);
                Old.Component=Part;
                Old.Style=Type;
                Part->SetWorldTransform(Pose);
                Part->SetCastShadow(!(Flags&3));
                Part->Bind(Model,Host->Palette);
                Part->RegisterComponent();
            }
            else Part->SetWorldTransform(Pose);
            if(Type>=437 && Type<=444 && EquatorShow::PrintId(Picture))
            {
                bUsesPaper=true;
                Mount(Host,Part,Picture);
            }
        }
    }
    if(!bUsesPaper){Paper.Reset();Stamp=0;}
    for(auto It=Scenery.CreateIterator();It;++It)
    {
        if(It.Value().Stamp==Serial) continue;
        if(auto* Part=It.Value().Component.Get())Part->DestroyComponent();
        It.RemoveCurrent();
    }
    return true;
}


bool FSetDressing::Lights(AIsleDirector* Host,TConstArrayView<float> Stream,const FRotator& Camera)
{
    const int32 Count=Stream.Num()/EquatorShow::Stride;
    if(Stream.Num()%EquatorShow::Stride || Count>EquatorShow::MaxLights)return false;
    UProceduralMeshComponent* Part=Sprites.Get();
    if(!Count)
    {
        if(Part&&Part->IsVisible())Part->SetVisibility(false);
        return true;
    }
    if(!Part)
    {
        auto* Material=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Gala.M_Gala"));
        if(!Material)return false;
        Part=NewObject<UProceduralMeshComponent>(Host);
        Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Part->SetCanEverAffectNavigation(false);
        Part->SetCastShadow(false);
        Part->SetMaterial(0,Material);
        Part->SetWorldTransform(FTransform::Identity);
        Part->RegisterComponent();
        Part->SetTranslucentSortPriority(3);
        Sprites=Part;
        Room=0;
    }
    Part->SetVisibility(true);
    const bool bAllocate=Room<Count || (Room>4096&&Count<Room/5);
    if(bAllocate)
    {
        Room=FMath::Max(1024,int32(FMath::RoundUpToPowerOfTwo(uint32(Count))));
        UV.SetNumUninitialized(Room*4);
        Strength.SetNumUninitialized(Room*4);
        Dye.SetNumZeroed(Room*4);
        Positions.SetNumUninitialized(Room*4);
        Elements.Reset(Room*6);
        for(int32 I=0;I<Room;++I)
        {
            const int32 J=I*4;
            UV[J]=FVector2D(0,0);UV[J+1]=FVector2D(1,0);UV[J+2]=FVector2D(1,1);UV[J+3]=FVector2D(0,1);
            Elements.Append({J,J+1,J+2,J,J+2,J+3});
        }
    }
    const FRotationMatrix Basis(Camera);
    const FVector Side=Basis.GetUnitAxis(EAxis::Y),Up=Basis.GetUnitAxis(EAxis::Z);
    for(int32 I=0;I<Count;++I)
    {
        const float* A=Stream.GetData()+EquatorShow::Stride*I;
        const FVector Centre(A[0],A[1],A[2]);
        if(Centre.ContainsNaN() || !FMath::IsFinite(A[3]+A[4]+A[5]))return false;
        const float Radius=FMath::Clamp(A[5],.2f,3000.f);
        const FVector H=Side*Radius,V=Up*Radius;
        const int32 J=I*4;
        Positions[J]=Centre-H-V; Positions[J+1]=Centre+H-V;
        Positions[J+2]=Centre+H+V; Positions[J+3]=Centre-H+V;
        const int32 Tint=FMath::Clamp(int32(A[3]),0,0xffffff);
        const FColor Colour((Tint>>16)&255,(Tint>>8)&255,Tint&255,255);
        for(int32 K=J;K<J+4;++K)
        {
            Dye[K]=Colour; Strength[K]=FVector2D(FMath::Clamp(A[4],0.f,24.f),0.);
        }
    }
    for(int32 J=Count*4;J<Positions.Num();++J)
    {
        Positions[J]=Positions[0];Strength[J]=FVector2D::ZeroVector;Dye[J]=FColor::Black;
    }
    if(bAllocate)Part->CreateMeshSection(0,Positions,Elements,{},UV,Strength,{},{},Dye,{},false);
    else Part->UpdateMeshSection(0,Positions,{},UV,Strength,{},{},Dye,{});
    return true;
}


void FSetDressing::Mount(AIsleDirector* Host,UQuayMesh* Part,int64 Picture)
{
    // Only an EQR millisecond id is accepted from a save. No input paths or URLs.
    if(Paper.IsValid() && Stamp==Picture)
    {
        if(Part->GetMaterial(0)!=Paper.Get()) Part->SetMaterial(0,Paper.Get());
        return;
    }
    const double Now=FPlatformTime::Seconds();
    if(Stamp==Picture && Now-LastAttempt<.72)return;
    LastAttempt=Now;
    const FString Dir=FPaths::ConvertRelativePathToFull(FPaths::ScreenShotDir());
    const FString Name=Dir/FString::Printf(TEXT("EQR_%lld.png"),static_cast<long long>(Picture));
    const int64 Size=IFileManager::Get().FileSize(*Name);
    Stamp=Picture;
    Paper.Reset();
    if(Size<33 || Size>96*1024*1024)return;
    TArray<uint8> Bytes;
    if(!FFileHelper::LoadFileToArray(Bytes,*Name) || Bytes.Num()<33)return;
    const uint8 Signature[]={137,80,78,71,13,10,26,10};
    if(FMemory::Memcmp(Bytes.GetData(),Signature,8)!=0 || FMemory::Memcmp(Bytes.GetData()+12,"IHDR",4)!=0)return;
    auto Read=[&Bytes](int32 K)->uint32{
        return (uint32(Bytes[K])<<24)|(uint32(Bytes[K+1])<<16)|(uint32(Bytes[K+2])<<8)|Bytes[K+3];
    };
    const uint32 U=Read(16),V=Read(20);
    if(!U||!V||U>8192||V>8192||uint64(U)*V>33554432)return;
    UTexture2D* Image=FImageUtils::ImportBufferAsTexture2D(Bytes);
    if(!Image)return;
    auto* Mounted=UMaterialInstanceDynamic::Create(Host->Palette[0]->GetMaterial(),Host);
    if(!Mounted)return;
    Mounted->SetTextureParameterValue(TEXT("Gallery"),Image);
    Mounted->SetVectorParameterValue(TEXT("SkyState"),FLinearColor(.46f,.0f,.0f,1.f));
    Part->SetMaterial(0,Mounted);
    Paper=Mounted;
}
