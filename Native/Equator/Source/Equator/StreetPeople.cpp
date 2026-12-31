#include "StreetPeople.h"
#include "Portrait.h"
#include "PhoneGrip.h"
#include "StreetHand.h"
#include "IsleDirector.h"
#include "Wear.h"
#include "Equator.h"
#include "Components/PoseableMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Engine/StreamableManager.h"
#include "Engine/AssetManager.h"
#include "GroomAsset.h"
#include "GroomComponent.h"
#include "GroomBlueprintLibrary.h"
#include "Misc/CommandLine.h"
#include "Materials/MaterialInstanceDynamic.h"

namespace
{
constexpr int32 PersonStride=120;
// Five regular props and one high bit around two nine-bit hand poses.
constexpr int32 RiderShell=1<<23;
void StreetComponent(UMeshComponent* Mesh)
{
    Mesh->SetMobility(EComponentMobility::Movable);
    Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Mesh->SetCanEverAffectNavigation(false);
    Mesh->SetGenerateOverlapEvents(false);
    Mesh->SetReceivesDecals(false);
    Mesh->SetCastShadow(true);
    Mesh->SetLightingChannels(true,true,false);
}
// The binding data describes the neutral, open hand. The first fourteen
// transforms come from the gait solver. Finger rotations below are local
// to those bones. Grip and prop share one wrist contact.
void StreetGrasp(TArray<FTransform>& Pose,int32 Flags,double Time,float Seed,float Pace,bool bDown,bool bFemale)
{
    if (Pose.Num()!=24) return;
    const FVector Curl=FVector::ForwardVector;
    for (int32 I=0;I<2;I++)
    {
        const int32 K=14+I*5;
        const double Side=I?1.:-1.;
        FTransform& Elbow=Pose[I?10:6];
        const bool bItem=I && (Flags&3) && !bDown;
        const bool bRain=(Flags&1)!=0;
        if(bItem && !bRain)
        {
            EquatorGrip::Read(Pose,Elbow.GetRotation(),Pose[13].GetRotation(),bFemale,K,Time+Seed*.787);
            continue;
        }
        const double Motion=bDown||bItem ? 0. : EquatorStreetHand::Read(Flags,I);
        const double Rest=bDown?.179:bItem?.971:
            (.176+.041*FMath::Cos(Time*2.124+Seed+I*1.714)+.362*FMath::SmoothStep(.74,4.77,double(Pace)));
        const double Tension=FMath::Lerp(Rest,Motion>0.?.012:.989,FMath::Abs(Motion));
        FQuat Wrist=FQuat(FVector::UpVector,-Side*(.347+.167*Tension))*
            FQuat(FVector::RightVector,-.021-.065*Tension)*FQuat(Curl,-Side*.049);
        if (bItem)
        {
            FTransform& Kit=Pose[13];
            const FQuat Grip=Kit.GetRotation();
            // The long axis of the handle runs across the four fingers.
            const FQuat Palm=Grip*FQuat(FVector::RightVector,-1.571)*
                FQuat(FVector::UpVector,-.072);
            Wrist=Elbow.GetRotation().Inverse()*Palm;
            const FVector At=Elbow.TransformPosition(Pose[K].GetTranslation());
            const FVector Hold(bFemale?6.0:6.7,-3.04,.18);
            Kit.SetTranslation(At+Grip.RotateVector(Hold));
        }
        else if(Motion>0.)
            EquatorStreetHand::Signal(Elbow,Pose[1].GetRotation(),Side,Motion,Wrist);
        Pose[K].SetRotation(Wrist.GetNormalized());
        Pose[K+1].SetRotation(FQuat(Curl,-Side*.448*Tension));
        Pose[K+2].SetRotation(FQuat(Curl,-Side*(.841+.371*Tension)*Tension));
        Pose[K+3].SetRotation(FQuat(Curl,-Side*(.709+.396*Tension)*Tension));
        const double Grip=Tension;
        Pose[K+4].SetRotation(FQuat(FVector::UpVector,-Side*Grip*.846)*
            FQuat(FVector::RightVector,-.112*Grip)*FQuat(Curl,-Side*.215*Grip));
    }
}
FLinearColor StreetTint(int32 RGB)
{
    return FLinearColor((RGB>>16 & 255)/255.f,(RGB>>8 & 255)/255.f,(RGB & 255)/255.f,1.f);
}
}

FStreetPeople::FStreetPeople()=default;
FStreetPeople::~FStreetPeople()=default;

bool FStreetPeople::Start(AIsleDirector* Owner)
{
    Parent=Owner;
    Clothes.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Walker.M_Walker")));
    Epidermis.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Skin.M_Skin")));
    Cornea.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Cornea.M_Cornea")));
    Feature.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Feature.M_Feature")));
    Strands.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Fibres.M_Fibres")));
    bFibreEnabled=UGroomBlueprintLibrary::IsHairStrandsSupportedInWorld(Owner);
#if !UE_BUILD_SHIPPING
    if(FParse::Param(FCommandLine::Get(),TEXT("EqSimpleHair")))bFibreEnabled=false;
    if(FParse::Value(FCommandLine::Get(),TEXT("EqCrowdLevel="),DetailOverride))
        DetailOverride=FMath::Clamp(DetailOverride,0,2);
#endif
    if (!Clothes || !Epidermis || !Cornea || !Feature || !Strands)
    {
        UE_LOG(LogEquator,Error,TEXT("Missing street clothing or faces"));
        return false;
    }
    return true;
}

void FStreetPeople::FEntry::Release()
{
    if (Cut.IsValid()) Cut->DestroyComponent();
    if (Cameo.IsValid()) Cameo->DestroyComponent();
    if (Hand.IsValid()) Hand->DestroyComponent();
    if (Helmet.IsValid()) Helmet->DestroyComponent();
    if (Uniform.IsValid()) Uniform->DestroyComponent();
    if (Face.IsValid()) Face->DestroyComponent();
    if (Body.IsValid()) Body->DestroyComponent();
}

USkeletalMesh* FStreetPeople::Suit(int32 Id)
{
    if (Id<0 || Id>48) return nullptr;
    if (!Wardrobe[Id])
    {
        const FString Token=Id==48?FString(TEXT("Officer")):FString::Printf(TEXT("Walker%d"),Id);
        const FString Path=FString::Printf(TEXT("/Game/Generated/Cast/SK_%s.SK_%s"),*Token,*Token);
        Wardrobe[Id].Reset(LoadObject<USkeletalMesh>(nullptr,*Path));
    }
    return Wardrobe[Id].Get();
}

bool FStreetPeople::Dress(FEntry& P,const float* D,const FTransform& Pose)
{
    int32 Model=int32(D[1])+16*int32(D[2]);
#if !UE_BUILD_SHIPPING
    if (DetailOverride>=0) Model=int32(D[1])+16*DetailOverride;
#endif
    if (Model<0 || Model>=48) return false;
    auto* Outfit=Suit(Model);
    if (!Outfit) return false;
    if (!P.Body.IsValid())
    {
        auto* Mesh=NewObject<UPoseableMeshComponent>(Parent.Get());
        StreetComponent(Mesh);
        Mesh->SetSkinnedAssetAndUpdate(Outfit);
        Mesh->SetWorldTransform(Pose);
        Mesh->bComponentUseFixedSkelBounds=true;
        Mesh->SetBoundsScale(1.71f);
        Mesh->SetLightAttachmentsAsGroup(true);
        Mesh->VisibilityBasedAnimTickOption=EVisibilityBasedAnimTickOption::AlwaysTickPoseAndRefreshBones;
        Mesh->AddTickPrerequisiteActor(Parent.Get());
        auto* Dye=UMaterialInstanceDynamic::Create(Clothes.Get(),Mesh);
        for (int32 J=0;J<10;J++)
        {
            const FName Param(*FString::Printf(TEXT("Swatch%d"),J));
            Dye->SetVectorParameterValue(Param,StreetTint(int32(D[16+J])));
        }
        Mesh->SetMaterial(0,Dye);
        Mesh->RegisterComponent();
        P.Body=Mesh;
        P.Wardrobe=Dye;
    }
    else
    {
        P.Body->SetSkinnedAssetAndUpdate(Outfit);
        P.Body->SetMaterial(0,P.Wardrobe.Get());
        if (P.Uniform.IsValid()) P.Uniform->SetLeaderPoseComponent(P.Body.Get(),true);
    }
    P.Model=Model;
    if (Model<32)
    {
        if (P.Face.IsValid()) P.Face->SetVisibility(false);
        return Distant(P,D);
    }
    if (P.Cameo.IsValid()) P.Cameo->SetVisibility(false);
    return Head(P,D);
}

bool FStreetPeople::Distant(FEntry& P,const float* D)
{
    const int32 Id=int32(D[3]);
    if (Id<0 || Id>=16) return false;
    // The face never changes for a given street resident. Distant
    // versions keep the original projection and follow the same skull.
    if (P.Cameo.IsValid())
    {
        P.Cameo->SetVisibility(true);
        return true;
    }
    const int32 Group=Id/4;
    if (!Cameos[Id])
    {
        const FString Path=FString::Printf(TEXT("/Game/Generated/Prop/SM_Cameo%d.SM_Cameo%d"),Id,Id);
        Cameos[Id].Reset(LoadObject<UStaticMesh>(nullptr,*Path));
    }
    if (!Portraits[Group])
    {
        const FString Path=FString::Printf(TEXT("/Game/Generated/Faces/T_Sheet%d.T_Sheet%d"),Group,Group);
        Portraits[Group].Reset(LoadObject<UTexture2D>(nullptr,*Path));
    }
    if (!Cameos[Id] || !Portraits[Group]) return false;
    auto* Mesh=NewObject<UStaticMeshComponent>(Parent.Get());
    StreetComponent(Mesh);
    Mesh->SetStaticMesh(Cameos[Id].Get());
    Mesh->SetupAttachment(P.Body.Get(),TEXT("skull"));
    Mesh->AddTickPrerequisiteComponent(P.Body.Get());
    P.Wardrobe->SetTextureParameterValue(TEXT("Visage"),Portraits[Group].Get());
    Mesh->SetMaterial(0,P.Wardrobe.Get());
    Mesh->RegisterComponent();
    P.Cameo=Mesh;
    return true;
}

bool FStreetPeople::Head(FEntry& P,const float* D)
{
    const int32 Id=int32(D[3]);
    if (Id<0 || Id>=16) return false;
    if (P.Face.IsValid() && P.FaceId==Id)
    {
        P.Face->SetVisibility(true);
        return true;
    }
    const int32 Group=Id/4;
    if (!Heads[Id])
    {
        const FString Path=FString::Printf(TEXT("/Game/Generated/Cast/SK_Neighbour%d.SK_Neighbour%d"),Id,Id);
        Heads[Id].Reset(LoadObject<USkeletalMesh>(nullptr,*Path));
    }
    if (!Portraits[Group])
    {
        const FString Path=FString::Printf(TEXT("/Game/Generated/Faces/T_Sheet%d.T_Sheet%d"),Group,Group);
        Portraits[Group].Reset(LoadObject<UTexture2D>(nullptr,*Path));
    }
    if (!Heads[Id] || !Portraits[Group]) return false;
    if (P.Face.IsValid()) P.Face->DestroyComponent();
    auto* Face=NewObject<USkeletalMeshComponent>(Parent.Get());
    StreetComponent(Face);
    Face->bComponentUseFixedSkelBounds=true;
    Face->VisibilityBasedAnimTickOption=EVisibilityBasedAnimTickOption::AlwaysTickPoseAndRefreshBones;
    Face->SetSkeletalMesh(Heads[Id].Get());
    Face->SetAnimationMode(EAnimationMode::AnimationSingleNode);
    Face->SetupAttachment(P.Body.Get(),TEXT("skull"));
    Face->AddTickPrerequisiteComponent(P.Body.Get());
    P.Skin=UMaterialInstanceDynamic::Create(Epidermis.Get(),Face);
    P.Eye=UMaterialInstanceDynamic::Create(Cornea.Get(),Face);
    P.Fibre=UMaterialInstanceDynamic::Create(Feature.Get(),Face);
    P.Eye->SetVectorParameterValue(TEXT("Pigment"),FLinearColor(-1,0,0,1));
    P.Skin->SetTextureParameterValue(TEXT("Visage"),Portraits[Group].Get());
    const FLinearColor Tone=StreetTint(int32(D[23]));
    P.Skin->SetVectorParameterValue(TEXT("Pigment"),
        FLinearColor(FMath::Pow(Tone.R,2.2f),FMath::Pow(Tone.G,2.2f),FMath::Pow(Tone.B,2.2f),1));
    Face->SetMaterialByName(TEXT("Skin"),P.Skin.Get());
    Face->SetMaterialByName(TEXT("Cornea"),P.Eye.Get());
    Face->SetMaterialByName(TEXT("Feature"),P.Fibre.Get());
    Face->RegisterComponent();
    P.Face=Face;
    P.FaceId=Id;
    P.Weather.R=-2;
    return true;
}


bool FStreetPeople::Accessories(FEntry& P,int32 Flags)
{
    if ((Flags&4) && !P.Uniform.IsValid())
    {
        auto* Asset=Suit(48);
        if (!Asset) return false;
        auto* Uniform=NewObject<USkeletalMeshComponent>(Parent.Get());
        StreetComponent(Uniform);
        Uniform->SetSkeletalMesh(Asset);
        Uniform->SetupAttachment(P.Body.Get());
        Uniform->SetLeaderPoseComponent(P.Body.Get());
        Uniform->bUseAttachParentBound=true;
        Uniform->SetMaterial(0,P.Wardrobe.Get());
        Uniform->RegisterComponent();
        P.Uniform=Uniform;
    }
    if (P.Uniform.IsValid()) P.Uniform->SetVisibility((Flags&4)!=0);
    const bool bHelmet=(Flags&RiderShell)!=0;
    if (bHelmet && !P.Helmet.IsValid())
    {
        if (!JetShell) JetShell.Reset(LoadObject<UStaticMesh>(nullptr,TEXT("/Game/Generated/Prop/SM_StreetHelmet.SM_StreetHelmet")));
        if (!JetShell) return false;
        auto* Shell=NewObject<UStaticMeshComponent>(Parent.Get());
        StreetComponent(Shell);
        Shell->SetupAttachment(P.Body.Get(),TEXT("skull"));
        Shell->SetStaticMesh(JetShell.Get());
        Shell->SetMaterial(0,P.Wardrobe.Get());
        Shell->RegisterComponent();
        P.Helmet=Shell;
    }
    if (P.Helmet.IsValid()) P.Helmet->SetVisibility(bHelmet);
    P.Wardrobe->SetVectorParameterValue(TEXT("Features"),FLinearColor(
        Flags&4?1.f:0.f,(P.bFibreVisible||bHelmet)?1.f:0.f,0,0));
    if (Flags&3)
    {
        const int32 Id=(Flags&1)?0:1;
        if (!Carry[Id]) Carry[Id].Reset(LoadObject<UStaticMesh>(nullptr,Id?
            TEXT("/Game/Generated/Prop/SM_Mobile.SM_Mobile"):TEXT("/Game/Generated/Prop/SM_Canopy.SM_Canopy")));
        if (!Carry[Id]) return false;
        if (!P.Hand.IsValid())
        {
            auto* Grip=NewObject<UStaticMeshComponent>(Parent.Get());
            StreetComponent(Grip);
            Grip->SetupAttachment(P.Body.Get(),TEXT("grip"));
            Grip->SetStaticMesh(Carry[Id].Get());
            Grip->SetMaterial(0,P.Wardrobe.Get());
            Grip->RegisterComponent();
            P.Hand=Grip;
        }
        else P.Hand->SetStaticMesh(Carry[Id].Get());
    }
    if (P.Hand.IsValid()) P.Hand->SetVisibility((Flags&3)!=0);
    if((P.Flags^Flags)&1)P.Weather.R=-2.f;
    P.Flags=Flags;
    return true;
}

// Stream the shared style on first approach. The fitted shell remains
// visible during I/O and PSO creation. No callbacks own actor pointers.
bool FStreetPeople::Coiffure(FEntry& P,const float* D)
{
    const bool bRequest=bFibreEnabled&&P.Model>=32&&(P.Flags&8)&&!(P.Flags&(4|RiderShell));
    bool bVisible=false;
    if (bRequest)
    {
        const int32 Style=P.Model-32;
        TSharedPtr<FStreamableHandle>& Ticket=Barbers[Style];
        if (!Ticket.IsValid())
        {
            const FString Name=FString::Printf(TEXT("G_Civic%d"),Style);
            const FString Path=FString::Printf(TEXT("/Game/Generated/Cast/%s.%s"),*Name,*Name);
            Ticket=UAssetManager::GetStreamableManager().RequestAsyncLoad(FSoftObjectPath(Path));
            if (!Ticket.IsValid()) return false;
        }
        if (!P.Cut.IsValid() && Ticket->HasLoadCompleted())
        {
            UGroomAsset* Groom=Ticket->GetLoadedAsset<UGroomAsset>();
            if (!Groom)
            {
                UE_LOG(LogEquator,Error,TEXT("Missing resident groom %d"),Style);
                return false;
            }
            auto* Cut=NewObject<UGroomComponent>(Parent.Get());
            Cut->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Cut->SetGenerateOverlapEvents(false);
            Cut->SetLightingChannels(true,true,false);
            Cut->SetCanEverAffectNavigation(false);
            Cut->SetupAttachment(P.Body.Get(),TEXT("skull"));
            Cut->AddTickPrerequisiteComponent(P.Body.Get());
            Cut->SetGroomAsset(Groom,nullptr,false);
            auto* Hair=UMaterialInstanceDynamic::Create(Strands.Get(),Cut);
            const FLinearColor Dye=StreetTint(int32(D[22]));
            // A neutral undercoat on very dark hair preserves some
            // multiple scattering on the unlit side of a street.
            Hair->SetVectorParameterValue(TEXT("Toner"),FLinearColor(
                .0082f+FMath::Pow(Dye.R,2.09f),.0073f+FMath::Pow(Dye.G,2.09f),
                .0087f+FMath::Pow(Dye.B,2.09f),1.f));
            Hair->SetScalarParameterValue(TEXT("Dye"),.391f);
            Hair->SetScalarParameterValue(TEXT("Sheen"),.02f);
            Hair->SetScalarParameterValue(TEXT("Glint"),.116f);
            Cut->SetMaterial(0,Hair);
            Cut->RegisterComponent();
            P.Cover.Reset();
            P.Cut=Cut;
            P.Weather.R=-2.f;
            P.HeadWait=0;
            UE_LOG(LogEquator,Verbose,TEXT("Groom resident %d ready"),Style);
        }
        ++P.HeadWait;
        bVisible=P.Cover.Ready(P.Cut.Get());
#if !UE_BUILD_SHIPPING
        if (bVisible && !P.bFibreVisible && FParse::Param(FCommandLine::Get(),TEXT("EqHairWatch")))
            UE_LOG(LogEquator,Display,TEXT("Strands resident=%d cover=%d"),Style,P.HeadWait);
#endif
    }
    else
    {
        P.HeadWait=0;
        if (P.Cut.IsValid()) P.Cut->DestroyComponent();
        P.Cut.Reset();
        P.Cover.Reset();
    }
    if (P.bFibreVisible!=bVisible)
    {
        P.bFibreVisible=bVisible;
        P.Wardrobe->SetVectorParameterValue(TEXT("Features"),FLinearColor(
            (P.Flags&4)?1.f:0.f,(bVisible||(P.Flags&RiderShell))?1.f:0.f,0,0));
    }
    return true;
}

void FStreetPeople::Express(FEntry& P,const float* D,const FLinearColor& Weather)
{
    if (!P.Weather.Equals(Weather,.008f))
    {
        P.Weather=Weather;
        const auto Exposure=FWear::Resident(Weather,(P.Flags&1)!=0);
        if (P.Wardrobe.IsValid()) P.Wardrobe->SetVectorParameterValue(TEXT("SkyState"),Exposure.Coat);
        if (P.Skin.IsValid()) P.Skin->SetVectorParameterValue(TEXT("SkyState"),Exposure.Skin);
        if (P.Eye.IsValid()) P.Eye->SetVectorParameterValue(TEXT("SkyState"),Exposure.Eye);
        if (P.Fibre.IsValid()) P.Fibre->SetVectorParameterValue(TEXT("SkyState"),Exposure.Eye);
        if (P.Cut.IsValid())
            if(auto* Hair=Cast<UMaterialInstanceDynamic>(P.Cut->GetMaterial(0)))
                Hair->SetScalarParameterValue(TEXT("Hydration"),Exposure.Hair);
    }
    if (P.Model<32) return;
    P.Face->SetMorphTarget(TEXT("Blink"),D[10]);
    P.Face->SetMorphTarget(TEXT("Open"),D[11]);
    P.Face->SetMorphTarget(TEXT("Smile"),D[12]);
    P.Face->SetMorphTarget(TEXT("Focus"),D[13]);
    P.Skin->SetVectorParameterValue(TEXT("Features"),FLinearColor(D[10],D[11],D[12],D[13]));
    P.Fibre->SetVectorParameterValue(TEXT("Features"),FLinearColor(D[11],D[10],0,0));
    P.Eye->SetVectorParameterValue(TEXT("Features"),FLinearColor(D[14],D[15],D[10],0));
}

bool FStreetPeople::Frame(TConstArrayView<float> Data,int32 Count,const FVector& Origin,const FVector& Camera,const FLinearColor& Weather,bool bCut)
{
    if (!Parent.IsValid() || Count<0 || Count>272 || Data.Num()<Count*PersonStride) return false;
    ++Stamp;
    const float* D=Data.GetData();
    for (int32 N=0;N<Count;N++,D+=PersonStride)
    {
        FEntry& P=Live.FindOrAdd(int32(D[0]));
        P.Stamp=Stamp;
        const FTransform Pose(FQuat::Identity,Origin+FVector(D[5],D[6],D[7]),FVector(D[8]));
        int32 Level=int32(D[2]);
#if !UE_BUILD_SHIPPING
        if (DetailOverride>=0) Level=DetailOverride;
#endif
        if (P.Model!=int32(D[1])+16*Level && !Dress(P,D,Pose)) return false;
        const int32 Equipment=int32(D[4])&(31|RiderShell);
        if (P.Flags!=Equipment && !Accessories(P,Equipment)) return false;
        if (((P.Flags&8)||P.Cut.IsValid()||P.bFibreVisible) && !Coiffure(P,D)) return false;
        auto* Mesh=P.Body.Get();
        // Entries arrive in distance order. Bound the number of per-object
        // maps even in a packed forecourt. Head, coat and hands share one.
        const bool bNear=Level==2 && N<(Parent->Level>=3?10:Parent->Level>=2?6:Parent->Level>=1?2:0);
        if (Mesh && bool(Mesh->bCastInsetShadow)!=bNear) Mesh->SetCastInsetShadow(bNear);
        if (!Mesh || (Mesh->BoneSpaceTransforms.Num()!=14 && Mesh->BoneSpaceTransforms.Num()!=24)) return false;
        Mesh->SetWorldTransform(Pose,false,nullptr,bCut?ETeleportType::TeleportPhysics:ETeleportType::None);
        Mesh->BoneSpaceTransforms[0]=FTransform::Identity;
        const float* V=D+28;
        for (int32 J=1;J<=13;J++,V+=7)
        {
            const FQuat Q(V[3],V[4],V[5],V[6]);
            if (!Q.IsNormalized()) return false;
            const FVector Scale(1.,J==1?FMath::Clamp(D[9],.89f,1.14f):1.f,1.);
            Mesh->BoneSpaceTransforms[J]=FTransform(Q,FVector(V[0],V[1],V[2]),Scale);
        }
        StreetGrasp(Mesh->BoneSpaceTransforms,int32(D[4]),Parent->WharfSeconds,D[0],D[119],D[26]>.5f,(P.Model&1)!=0);
        Mesh->MarkRefreshTransformDirty();
        Express(P,D,Weather);
        if (P.Model>=32 && P.Eye.IsValid())
        {
            const FTransform Skull=Mesh->BoneSpaceTransforms[2]*Pose;
            const FVector Axis=EquatorPortrait::EyeAxis(Skull,Camera);
            P.Eye->SetVectorParameterValue(TEXT("Pigment"),
                FLinearColor(-1.f,float(Axis.Y),float(Axis.Z),float(Axis.X)));
        }
    }
    for (auto It=Live.CreateIterator();It;++It)
    {
        FEntry& P=It.Value();
        if (P.Stamp==Stamp) continue;
        P.Release();
        It.RemoveCurrent();
    }
    return true;
}

bool FStreetPeople::Ready() const
{
    for (const auto& Row:Live)
    {
        const auto& P=Row.Value;
        if (P.Model<32)
        {
#if !UE_BUILD_SHIPPING
            if (DetailOverride>=0 && (!P.Cameo.IsValid() || !P.Cameo->GetSceneProxy() ||
                P.Cameo->IsPSOPrecaching())) return false;
#endif
            continue;
        }
        if (!P.Body.IsValid() || !P.Body->GetSceneProxy() || P.Body->IsPSOPrecaching()) return false;
        if (!P.Face.IsValid() || !P.Face->GetSceneProxy() || P.Face->IsPSOPrecaching()) return false;
        if (bFibreEnabled && (P.Flags&8) && !P.bFibreVisible && P.HeadWait<420) return false;
    }
    return true;
}
