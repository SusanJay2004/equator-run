#include "StreetInterior.h"
#include "Equator.h"
#include "IsleAtlas.h"
#include "SimLink.h"
#include "Dom/JsonObject.h"
#include "Components/RectLightComponent.h"
#include "Components/PointLightComponent.h"
#include "Engine/Texture2D.h"
#include "ImageUtils.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

bool FStreetInterior::Start(AActor* Host)
{
    Owner=Host;
    auto Load=[Host](const TCHAR* Name)->UMaterialInstanceDynamic* {
        auto* Parent=LoadObject<UMaterialInterface>(nullptr,Name);
        return Parent?UMaterialInstanceDynamic::Create(Parent,Host):nullptr;
    };
    Interior.Reset(Load(TEXT("/Game/Generated/Material/M_Interior.M_Interior")));
    Pane.Reset(Load(TEXT("/Game/Generated/Material/M_Pane.M_Pane")));
    return Interior.IsValid() && Pane.IsValid();
}

void FStreetInterior::Reset()
{
    for(auto& Part:Fittings) if(Part.IsValid()) Part->DestroyComponent();
    Fittings.Empty();
    WindowLight.Reset();
    if(RoomMesh.IsValid()) RoomMesh->DestroyComponent();
    RoomMesh.Reset();
    Key.Reset();
    if(Interior.IsValid()) Interior->SetTextureParameterValue(TEXT("Menu"),nullptr);
}

bool FStreetInterior::Frame(const FSimFrame& State,FIsleAtlas& Atlas,
        const TArray<TObjectPtr<UMaterialInterface>>& Palette,FLinearColor Sky,int32 Quality)
{
    const TSharedPtr<FJsonObject>* Ptr=nullptr;
    if(!State.Data->TryGetObjectField(TEXT("room"),Ptr))
    {
        if(Active())
        {
            Reset();
            Atlas.SetOpening({},Palette);
            UE_LOG(LogEquator,Display,TEXT("Storefront | street restored"));
        }
        return true;
    }
    const FJsonObject& Info=**Ptr;
    if(SkyState!=Sky)
    {
        SkyState=Sky;
        if(WindowLight.IsValid()) WindowLight->SetIntensity(83.f*(1.f-Sky.R)*(1.f-.29f*Sky.B)+8.f);
        Interior->SetVectorParameterValue(TEXT("SkyState"),Sky);
        Pane->SetVectorParameterValue(TEXT("SkyState"),Sky);
    }
    const FString Next=Info.GetStringField(TEXT("key"));
    if(Next==Key) return true;
    if(!State.Shop || !Owner.IsValid()) return false;
    const auto& Position=Info.GetArrayField(TEXT("pos"));
    const auto& Size=Info.GetArrayField(TEXT("size"));
    if(Position.Num()!=4 || Size.Num()!=3) return false;
    auto XYZ=[](const TArray<TSharedPtr<FJsonValue>>& V) {
        return FVector(V[0]->AsNumber(),V[1]->AsNumber(),V[2]->AsNumber());
    };
    const FVector Origin=XYZ(Position), Extent=XYZ(Size);
    const double A=Position[3]->AsNumber();
    if(Origin.ContainsNaN() || Extent.ContainsNaN() || !FMath::IsFinite(A) || Extent.GetMin()<70. || Extent.GetMax()>5400.) return false;
    const FTransform Door(FQuat(FVector::UpVector,A),Origin);
    bool bStage=false;
    Info.TryGetBoolField(TEXT("stage"),bStage);
    const int32 Ink=Info.GetIntegerField(TEXT("menu"));
    const FString Print=FPaths::ProjectContentDir()/TEXT("IsleData/Stationery")/FString::Printf(TEXT("%d.jpg"),Ink);
    TArray<uint8> Bytes;
    UTexture2D* Menu=nullptr;
    if(Ink>0 && FFileHelper::LoadFileToArray(Bytes,*Print)) Menu=FImageUtils::ImportBufferAsTexture2D(Bytes);
    if(!Menu&&!bStage)
    {
        UE_LOG(LogEquator,Error,TEXT("No printed art for %s (%d)"),*Next,Ink);
        return false;
    }
    Reset();
    Key=Next;
    for(auto* Material:{Interior.Get(),Pane.Get()})
    {
        Material->SetVectorParameterValue(TEXT("StoreOrigin"),FLinearColor(Origin.X,Origin.Y,Origin.Z));
        Material->SetVectorParameterValue(TEXT("StoreAxis"),FLinearColor(FMath::Cos(A),FMath::Sin(A),0));
        Material->SetVectorParameterValue(TEXT("StoreSize"),FLinearColor(Extent.X*.01,Extent.Y*.01,Extent.Z*.01));
    }
    Interior->SetTextureParameterValue(TEXT("Menu"),Menu);
    const double Half=Extent.Y*.5;
    const double Radius=Info.GetBoolField(TEXT("arcade"))?172.:97.;
    const FBox Void(FVector(-Radius,-Half-9.,-2.5),FVector(Extent.X+6.,Half+9.,Extent.Z+7.));
    if(bStage)Atlas.SetOpening({},Palette);
    else Atlas.SetOpening(FShopOpening(Door,Void),Palette);
    auto* Part=NewObject<UQuayMesh>(Owner.Get());
    Part->SetWorldTransform(Door);
    TArray<TObjectPtr<UMaterialInterface>> Local;
    Local.SetNum(QuaySlots);
    Local[int32(ESurface::Interior)]=Interior.Get();
    Local[int32(ESurface::GlassCar)]=Pane.Get();
    Part->Bind(State.Shop,Local);
    Part->RegisterComponent();
    RoomMesh=Part;
    const int32 C=Info.GetIntegerField(TEXT("tint"));
    const auto Temp=FLinearColor::FromSRGBColor(FColor((C>>16)&255,(C>>8)&255,C&255));
    const auto White=FMath::Lerp(Temp,FLinearColor::White,.34f);
    auto Fixture=[&](ULocalLightComponent* Light,const FVector& At,const FQuat& Aim,float Lm,float Reach,
                     FLinearColor Tint,bool bShadow)
    {
        Light->SetMobility(EComponentMobility::Movable);
        Light->SetWorldLocationAndRotation(Door.TransformPosition(At),Door.TransformRotation(Aim));
        Light->SetIntensityUnits(ELightUnits::Lumens);
        Light->SetLightColor(Tint);
        Light->SetIntensity(Lm);
        Light->SetAttenuationRadius(Reach);
        Light->SetCastShadows(bShadow);
        Light->SetVolumetricScatteringIntensity(.074f);
        Light->RegisterComponent();
        Fittings.Add(Light);
    };
    if(bStage)
    {
        const bool bAutomotive=Next==TEXT("motorcourt");
        const FVector Base(Extent.X*.5,0,0);
        auto Strip=[&](FVector A,FVector Target,FVector2D Lamp,float Power,float Reach,FLinearColor Tint,float Specular,bool bShadow)
        {
            auto* Light=NewObject<URectLightComponent>(Owner.Get());
            Light->SetSourceWidth(float(Lamp.X));
            Light->SetSourceHeight(float(Lamp.Y));
            Light->SetSpecularScale(Specular);
            if(!bAutomotive && bShadow) Light->SetCastDeepShadow(true);
            Fixture(Light,Base+A,(Target-A).Rotation().Quaternion(),Power,Reach,Tint,bShadow&&Quality>=1);
        };
        const auto Cool=FLinearColor(.619f,.844f,1.f);
        const auto Gold=FLinearColor(1.f,.77f,.529f);
        const auto Ivory=FLinearColor(1.f,.962f,.912f);
        if(bAutomotive)
        {
            Strip({11.,3.,715.},{0,0,0},{627,403},531.f,1350.f,Ivory,.472f,true);
            Strip({355.,-245.,259.},{35,0,66},{119,384},163.f,949.f,Cool,.214f,false);
            Strip({-331.,255.,312.},{-97,0,74},{365,135},177.f,1114.f,Gold,.433f,true);
            Strip({151.,367.,145.},{182,0,98},{348,82},113.f,798.f,Ivory,.562f,false);
            Strip({-57.,-714.,631.},{0,0,45},{724,197},358.f,1646.f,Cool,.221f,false);
        }
        else
        {
            Strip({70.,35.,357.},{0,0,10},{108,114},25.74f,607.f,Ivory,.229f,true);
            Strip({-243.,-121.,199.},{-79,0,131},{74,146},24.f,512.f,Gold,.25f,false);
            Strip({97.,-256.,108.},{0,0,73},{137,118},19.f,489.f,Cool,.29f,false);
        }
        UE_LOG(LogEquator,Display,TEXT("Gallery | %s lights=%d tris=%d"),*Key,Fittings.Num(),State.Shop->Indices.Num()/3);
        return true;
    }
    const auto& Pips=Info.GetArrayField(TEXT("pips"));
    const int32 N=Pips.Num();
    // Pair each row of downlights with a reflected strip of light. The
    // middle strips cast contact and silhouette shadows across the room.
    for(int32 J=0;J<N;J++)
    {
        const auto& PositionData=Pips[J]->AsArray();
        if(PositionData.Num()<3) continue;
        const FVector At=XYZ(PositionData);
        auto* Light=NewObject<URectLightComponent>(Owner.Get());
        Light->SetSourceWidth(Quality>0?43.f:66.f);
        Light->SetSourceHeight(36.f);
        const bool bKey=J==1 || J==N-2;
        const float High=float(FMath::Clamp(Extent.Z/365.,.85,1.63));
        Fixture(Light,At-FVector(0,0,1.),FRotator(-89.,0,0).Quaternion(),
            34.f*High*High,523.f*High,White,bKey && Quality>=2);
    }
    auto* Main=NewObject<URectLightComponent>(Owner.Get());
    Main->SetSpecularScale(.21f);
    Main->SetSourceWidth(284.f);
    Main->SetSourceHeight(211.f);
    Fixture(Main,FVector(.5*Extent.X,0,Extent.Z-42.),FRotator(-90,0,0).Quaternion(),
        73.f*float(Extent.Z/365.),float(Extent.X*.737),White,Quality>=1);
    auto* Daylight=NewObject<URectLightComponent>(Owner.Get());
    WindowLight=Daylight;
    Daylight->SetSpecularScale(.024f);
    Daylight->SetSourceWidth(float(Extent.Y*.61));
    Daylight->SetSourceHeight(184.f);
    Fixture(Daylight,FVector(19.,0,176.),FRotator(-11,0,0).Quaternion(),
        83.f*(1.f-Sky.R)*(1.f-.29f*Sky.B)+8.f,846.f,FLinearColor(.778f,.886f,1.f),Quality>=2);
    const auto& Glow=Info.GetArrayField(TEXT("glow"));
    for(int J=0;J<FMath::Min(Glow.Num(),Quality>1?7:3);J++)
    {
        const auto& G=Glow[J]->AsArray();
        if(G.Num()<4) continue;
        auto* Light=NewObject<UPointLightComponent>(Owner.Get());
        Light->SetSourceRadius(13.f);
        Fixture(Light,XYZ(G),FQuat::Identity,FMath::Clamp(float(G[3]->AsNumber())*11.f,1.6f,21.f),155.f,Temp,false);
    }
    UE_LOG(LogEquator,Display,TEXT("Storefront | %s %s plate %d fixtures %d tris %d Z=%.1f"),
        *Info.GetStringField(TEXT("kind")),*Key,Ink,Fittings.Num(),State.Shop->Indices.Num()/3,Origin.Z);
    return true;
}
