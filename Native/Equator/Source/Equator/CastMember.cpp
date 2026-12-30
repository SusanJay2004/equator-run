#include "CastMember.h"
#include "HandEffect.h"
#include "FacialPerformance.h"
#include "Wear.h"
#include "Equator.h"
#include "Components/SkeletalMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Components/PoseableMeshComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/Texture2D.h"
#include "GroomComponent.h"
#include "GroomAsset.h"
#include "GroomBlueprintLibrary.h"
#include "Misc/CommandLine.h"
#include "Materials/MaterialInstanceDynamic.h"

namespace
{
UMaterialInstanceDynamic* Surface(UObject* Outer, const TCHAR* Name)
{
    const FString Path=FString::Printf(TEXT("/Game/Generated/Material/M_%s.M_%s"),Name,Name);
    auto* Original=LoadObject<UMaterialInterface>(nullptr,*Path);
    if (!Original)
    {
        UE_LOG(LogEquator,Error,TEXT("Missing material %s"),Name);
        return nullptr;
    }
    return UMaterialInstanceDynamic::Create(Original,Outer);
}
}

FString ACastMember::Alias(int32 Id)
{
    static const TCHAR* Labels[]={TEXT("Lan"),TEXT("Hami"),TEXT("Mia"),TEXT("Du")};
    return Labels[FMath::Clamp(Id,0,3)];
}

float ACastMember::HeightScale(int32 Id)
{
    constexpr float Scale[]={.972f,1.041f,.951f,1.058f};
    return Scale[FMath::Clamp(Id,0,3)];
}

void ACastMember::Pose(TConstArrayView<FTransform> Bones,double Delta,bool bCut)
{
    const int32 Count=Body->BoneSpaceTransforms.Num();
    if ((Count!=27&&Count!=40&&Count!=42) || Bones.Num()!=27) return;
    for (int32 Joint=0; Joint<Bones.Num(); ++Joint)
        Body->BoneSpaceTransforms[Joint]=Bones[Joint];
    PerformanceTime+=float(FMath::Clamp(Delta,0.,.133));
    if (Count>=40)Drape.Pose(MakeArrayView(Body->BoneSpaceTransforms).Slice(0,40),GetActorTransform(),Delta,bCut);
    if (Count==42)Earring.Pose(Body->BoneSpaceTransforms,GetActorTransform(),Delta,bCut);
    Body->MarkRefreshTransformDirty();
}

void ACastMember::Headgear(bool bHelmet,bool bInterior,UMaterialInterface* Paint)
{
    const bool bShow=!bHelmet && !bInterior;
    Face->SetVisibility(bShow);
    const bool bHair=bShow && (Garment<8 || Garment>13);
    Cut->SetVisibility(bHair && bUsingStrands);
    if (!bHair) Cover.Reset();
    if (Crop) Crop->SetVisibility(bHair && (!bUsingStrands || !Cover.Ready(Cut.Get())));
    if (Coat) Coat->SetVectorParameterValue(TEXT("Features"),FLinearColor(bInterior?1.f:0.f,bShow?0.f:1.f,float(Grip),0));
    if (bHelmet && !bInterior && !Helmet)
    {
        auto* Mesh=LoadObject<UStaticMesh>(nullptr,TEXT("/Game/Generated/Prop/SM_KiteHelmet.SM_KiteHelmet"));
        if (!Mesh) { UE_LOG(LogEquator,Error,TEXT("Missing rider helmet")); return; }
        Helmet=NewObject<UStaticMeshComponent>(this);
        Helmet->SetMobility(EComponentMobility::Movable);
        Helmet->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Helmet->SetGenerateOverlapEvents(false);
        Helmet->SetCanEverAffectNavigation(false);
        Helmet->SetStaticMesh(Mesh);
        Helmet->SetupAttachment(Body,TEXT("crown"));
        Helmet->RegisterComponent();
    }
    if (Helmet)
    {
        if (bHelmet && Paint && Helmet->GetMaterial(0)!=Paint) Helmet->SetMaterial(0,Paint);
        Helmet->SetVisibility(bHelmet && !bInterior);
    }
}

ACastMember::ACastMember()
{
    PrimaryActorTick.bCanEverTick=false;
    RootComponent=CreateDefaultSubobject<USceneComponent>(TEXT("Mark"));
    Body=CreateDefaultSubobject<UPoseableMeshComponent>(TEXT("Body"));
    Body->SetupAttachment(RootComponent);
    Body->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Body->SetReceivesDecals(false);
    Body->SetLightAttachmentsAsGroup(true);
    Body->SetCastInsetShadow(true);
    Body->SetLightingChannels(true,true,false);
    Body->SetGenerateOverlapEvents(false);
    Body->SetCanEverAffectNavigation(false);
    Body->bComponentUseFixedSkelBounds=true;
    Body->VisibilityBasedAnimTickOption=EVisibilityBasedAnimTickOption::AlwaysTickPoseAndRefreshBones;
    Face=CreateDefaultSubobject<USkeletalMeshComponent>(TEXT("Head"));
    Face->SetupAttachment(Body);
    Face->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Face->SetReceivesDecals(false);
    Face->SetLightingChannels(true,true,false);
    Face->SetGenerateOverlapEvents(false);
    Face->SetCanEverAffectNavigation(false);
    Face->bComponentUseFixedSkelBounds=true;
    Cut=CreateDefaultSubobject<UGroomComponent>(TEXT("Haircut"));
    Cut->SetupAttachment(Face);
    Cut->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Cut->SetGenerateOverlapEvents(false);
    Cut->SetLightingChannels(true,true,false);
    Cut->SetCanEverAffectNavigation(false);
    Face->VisibilityBasedAnimTickOption=EVisibilityBasedAnimTickOption::AlwaysTickPoseAndRefreshBones;
}

bool ACastMember::Choose(int32 Id,const FLinearColor& Sky,bool bHero,int32 Look)
{
    if (Id<0 || Id>3) return false;
    const FString Name=Alias(Id);
    Look=FMath::Clamp(Look,0,22);
    const auto Pattern=Look?Name+TEXT("K")+FString::FromInt(Look):Name;
    const FString BodyPath=FString::Printf(TEXT("/Game/Generated/Cast/SK_Suit%s.SK_Suit%s"),*Pattern,*Pattern);
    const FString HeadPath=FString::Printf(TEXT("/Game/Generated/Cast/SK_Head%s.SK_Head%s"),*Name,*Name);
    const FString MapPath=FString::Printf(TEXT("/Game/Generated/Faces/T_Visage%s.T_Visage%s"),*Name,*Name);
    auto* Head=LoadObject<USkeletalMesh>(nullptr,*HeadPath);
    auto* Texture=LoadObject<UTexture2D>(nullptr,*MapPath);
    auto* Outfit=LoadObject<USkeletalMesh>(nullptr,*BodyPath);
    if (!Head || !Texture || !Outfit)
    {
        UE_LOG(LogEquator,Error,TEXT("Missing character data %s"),*Name);
        return false;
    }
    if (!Skin) Skin=Surface(this,TEXT("Skin"));
    if (!Cornea) Cornea=Surface(this,TEXT("Cornea"));
    if (!Filament) Filament=Surface(this,TEXT("Feature"));
    if (!Coat) Coat=Surface(this,TEXT("Suit"));
    if (!Skin || !Cornea || !Filament || !Coat) return false;
    const bool bSwim=Look>=8 && Look<=13;
    const bool bWasSwimming=Garment>=8 && Garment<=13;
    const bool bReuse=Subject==Id && bPreferStrands==bHero && Face->GetSkeletalMeshAsset()==Head && bSwim==bWasSwimming;
    bPreferStrands=bHero;
    Drape.Clear();
    Earring.Clear();
    Subject=Id;
    Garment=Look;
    Body->SetSkinnedAssetAndUpdate(Outfit);
    Body->SetMaterialByName(TEXT("Suit"),Coat);
    Body->SetMaterialByName(TEXT("Accessory"),Coat);
    Body->RefreshBoneTransforms();
    Face->AttachToComponent(Body,FAttachmentTransformRules::SnapToTargetNotIncludingScale,TEXT("crown"));
    Face->SetRelativeScale3D(FVector::OneVector);
    PrevNight=-2.f;
    if(bReuse){Environment(Sky);return true;}
    Face->SetSkeletalMesh(Head);
    Face->SetAnimationMode(EAnimationMode::AnimationSingleNode);
    static const FLinearColor Pigments[]={
        {.553f,.309f,.204f,1.f},{.321f,.124f,.064f,1.f},{.463f,.214f,.131f,1.f},{.474f,.241f,.149f,1.f}
    };
    Coat->SetVectorParameterValue(TEXT("Pigment"),Pigments[Id]);
    Skin->SetTextureParameterValue(TEXT("Visage"),Texture);
    Skin->SetVectorParameterValue(TEXT("Pigment"),Pigments[Id]);
    Face->SetMaterialByName(TEXT("Skin"),Skin);
    Face->SetMaterialByName(TEXT("Cornea"),Cornea);
    Face->SetMaterialByName(TEXT("Feature"),Filament);
    Cover.Reset();
    bUsingStrands=false;
    if (bHero && !bSwim && UGroomBlueprintLibrary::IsHairStrandsSupportedInWorld(this) &&
        !FParse::Param(FCommandLine::Get(),TEXT("EqNoGroom")))
    {
        const FString Hair=FString::Printf(TEXT("/Game/Generated/Cast/G_%s.G_%s"),*Name,*Name);
        if (auto* Style=LoadObject<UGroomAsset>(nullptr,*Hair))
        {
            if (!Fibres) Fibres=Surface(this,TEXT("Fibres"));
            auto& Dynamics=Cut->SimulationSettings;
            // The face uses a single bone named Crown. Falling back to
            // the default "root" may evaluate a missing bone in world space.
            Dynamics.SimulationSetup.LocalBone=TEXT("Crown");
            Dynamics.SimulationSetup.bLocalSimulation=true;
            // The bind curves already include the styled, gravity-loaded
            // rest shape. Let only a fraction of running velocity drive
            // the scalp, with a softer tip on Mia's longer locks.
            const bool bFlow=Style->IsSimulationEnable();
            const bool bLong=Id==2;
            Dynamics.SimulationSetup.LinearVelocityScale=bLong?.344f:.256f;
            Dynamics.SimulationSetup.AngularVelocityScale=bLong?.576f:.438f;
            Dynamics.SimulationSetup.TeleportDistance=76.f;
            Dynamics.bOverrideSettings=bFlow;
            Dynamics.SolverSettings.bEnableSimulation=bFlow;
            Dynamics.ExternalForces.GravityVector=FVector(0.,0.,-139.);
            Dynamics.ExternalForces.AirDrag=bLong?.153f:.107f;
            Dynamics.MaterialConstraints.BendStiffness=bLong?.167f:.223f;
            Dynamics.MaterialConstraints.StretchStiffness=2.1f;
            Dynamics.MaterialConstraints.BendDamping=.032f;
            Dynamics.MaterialConstraints.StretchDamping=.035f;
#if !UE_BUILD_SHIPPING
            if(FParse::Param(FCommandLine::Get(),TEXT("EqLocalHead")))Dynamics.SimulationSetup.LocalBone.Empty();
            FParse::Value(FCommandLine::Get(),TEXT("EqFlow="),Dynamics.SimulationSetup.LinearVelocityScale);
            FParse::Value(FCommandLine::Get(),TEXT("EqTurn="),Dynamics.SimulationSetup.AngularVelocityScale);
            FParse::Value(FCommandLine::Get(),TEXT("EqDrag="),Dynamics.ExternalForces.AirDrag);
            FParse::Value(FCommandLine::Get(),TEXT("EqBend="),Dynamics.MaterialConstraints.BendStiffness);
            FParse::Value(FCommandLine::Get(),TEXT("EqBrake="),Dynamics.MaterialConstraints.BendDamping);
            if (FParse::Param(FCommandLine::Get(),TEXT("EqRigid")))
            {
                Dynamics.bOverrideSettings=true;
                Dynamics.SolverSettings.bEnableSimulation=false;
            }
#endif
            Cut->SetGroomAsset(Style,nullptr,true);
            Cut->ResetSimulation();
            if (Fibres)
            {
                // Melanin/pigment, roughness offset, surface reflection and
                // transmitted light, respectively. Preserve dark regrowth.
                constexpr float Profiles[][4]={
                    {.224f,.024f,.081f,.064f},
                    {.163f,.028f,.089f,.057f},
                    {.330f,.041f,.111f,.072f},
                    {.391f,.048f,.103f,.097f}
                };
                float Values[4]={};
                for(int32 I=0;I<4;++I) Values[I]=Profiles[Id][I];
#if !UE_BUILD_SHIPPING
                FParse::Value(FCommandLine::Get(),TEXT("EqDye="),Values[0]);
                FParse::Value(FCommandLine::Get(),TEXT("EqSheen="),Values[1]);
                FParse::Value(FCommandLine::Get(),TEXT("EqGlint="),Values[2]);
                FParse::Value(FCommandLine::Get(),TEXT("EqBacklight="),Values[3]);
#endif
                BaseSheen=Values[1];
                BaseGlint=Values[2];
                Fibres->SetScalarParameterValue(TEXT("Dye"),Values[0]);
                Fibres->SetScalarParameterValue(TEXT("Sheen"),Values[1]);
                Fibres->SetScalarParameterValue(TEXT("Glint"),Values[2]);
                Fibres->SetScalarParameterValue(TEXT("Backlight"),Values[3]);
                Cut->SetMaterial(0,Fibres);
            }
            bUsingStrands=Fibres!=nullptr;
            UE_LOG(LogEquator,Display,TEXT("Strands %s slots=%d motion=%d"),*Name,Cut->GetNumMaterials(),bFlow);
        }
        else UE_LOG(LogEquator,Warning,TEXT("Using ribbons for missing groom %s"),*Hair);
    }
    Cut->SetVisibility(bUsingStrands);
    if (!bUsingStrands && Cut->GroomAsset) Cut->SetGroomAsset(nullptr,nullptr,true);
    if (!bSwim)
    {
        const FString Path=FString::Printf(TEXT("/Game/Generated/Prop/SM_Crop%s.SM_Crop%s"),*Name,*Name);
        auto* Model=LoadObject<UStaticMesh>(nullptr,*Path);
        if (!Ribbon) Ribbon=Surface(this,TEXT("Ribbons"));
        if (!Model || !Ribbon)
        {
            UE_LOG(LogEquator,Error,TEXT("Missing ribbon data %s"),*Path);
            return false;
        }
        if (!Crop)
        {
            Crop=NewObject<UStaticMeshComponent>(this);
            Crop->SetupAttachment(Face);
            Crop->SetMobility(EComponentMobility::Movable);
            Crop->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Crop->SetReceivesDecals(false);
            Crop->SetLightingChannels(true,true,false);
            Crop->SetGenerateOverlapEvents(false);
            Crop->SetCanEverAffectNavigation(false);
            Crop->AddTickPrerequisiteComponent(Face);
        }
        Crop->SetStaticMesh(Model);
        Crop->SetMaterial(0,Ribbon);
        if (!Crop->IsRegistered()) Crop->RegisterComponent();
        UE_LOG(LogEquator,Display,TEXT("Fibre ribbons %s"),*Name);
    }
    if (Crop) Crop->SetVisibility(!bSwim);
    Environment(Sky);
    Expression(0,0,0,0,FVector2D::ZeroVector);
    UE_LOG(LogEquator,Display,TEXT("Cast %s slots=%d morphs=%d"),*Name,Face->GetNumMaterials(),Head->GetMorphTargets().Num());
    return true;
}

void ACastMember::Reflection(const FVector& EyeAxis)
{
    if(Cornea) Cornea->SetVectorParameterValue(TEXT("Pigment"),
        FLinearColor(1.f,float(EyeAxis.Y),float(EyeAxis.Z),float(EyeAxis.X)));
}

void ACastMember::Environment(const FLinearColor& Sky)
{
    Weathering(Sky,FLinearColor(Sky.B*.76f,Sky.B*.92f,0.f,Sky.B));
}

void ACastMember::Weathering(const FLinearColor& Sky,const FLinearColor& Contact)
{
    if(FMath::Abs(Sky.R-PrevNight)<.004f && PrevWet.Equals(Contact,.003f))return;
    PrevWet=Contact;
    PrevNight=Sky.R;
    const auto State=FWear::Compose(Sky,Contact);
    if(Skin) Skin->SetVectorParameterValue(TEXT("SkyState"),State.Skin);
    if(Coat) Coat->SetVectorParameterValue(TEXT("SkyState"),State.Coat);
    for (UMaterialInstanceDynamic* Layer : {Cornea.Get(),Filament.Get(),Ribbon.Get()})
        if (Layer) Layer->SetVectorParameterValue(TEXT("SkyState"),State.Eye);
    if(Fibres && bUsingStrands)
    {
        Fibres->SetScalarParameterValue(TEXT("Hydration"),State.Hair);
        Fibres->SetScalarParameterValue(TEXT("Sheen"),BaseSheen-.023f*State.Hair);
        Fibres->SetScalarParameterValue(TEXT("Glint"),BaseGlint+.0195f*State.Hair);
    }
}

void ACastMember::Expression(float Blink,float Open,float Smile,float Focus,FVector2D Gaze)
{
    if (Subject<0) return;
    const auto E=FEquatorExpression::Sample(Subject,PerformanceTime,Blink,Open,Smile,Focus,Gaze);
    // Cache attribute names. No geometry or material is recreated when
    // another control becomes active on an existing head.
    static const FName Names[]={TEXT("BrowL"),TEXT("BrowR"),TEXT("DimpleL"),TEXT("DimpleR"),TEXT("Pucker"),
        TEXT("Flare"),TEXT("Squint"),TEXT("LookUp"),TEXT("LookDown")};
    const float Blend[]={E.BrowL,E.BrowR,E.DimpleL,E.DimpleR,E.Pucker,E.Flare,E.Squint,E.LookUp,E.LookDown};
    static_assert(UE_ARRAY_COUNT(Names)==UE_ARRAY_COUNT(Blend));
    for(int32 J=0;J<UE_ARRAY_COUNT(Blend);++J)
        Face->SetMorphTarget(Names[J],Blend[J]);
    Face->SetMorphTarget(TEXT("Blink"),FMath::Clamp(Blink,0.f,1.f));
    Face->SetMorphTarget(TEXT("Open"),FMath::Clamp(Open,0.f,1.f));
    Face->SetMorphTarget(TEXT("Smile"),FMath::Clamp(Smile,0.f,1.f));
    Face->SetMorphTarget(TEXT("Focus"),FMath::Clamp(Focus,0.f,1.f));
    Skin->SetVectorParameterValue(TEXT("Features"),FLinearColor(Blink,Open,Smile,Focus));
    Filament->SetVectorParameterValue(TEXT("Features"),FLinearColor(Open,Blink,0,0));
    Cornea->SetVectorParameterValue(TEXT("Features"),FLinearColor(Gaze.X,Gaze.Y,Blink,0));
}


void ACastMember::Carry(float Draw,float Recoil,float Guard,bool bRotary,float Barrel,const FLinearColor& Weather)
{
    const int32 Mode=Draw>.404f?2:Guard>.38f?1:0;
    if (Draw<.003f && !Mode && !Grip && !Props.Num()) return;
    if (!Trim)
    {
        Trim=Surface(this,TEXT("Cab"));
        if (!Trim) return;
        Trim->SetVectorParameterValue(TEXT("Paint"),FLinearColor(.886f,.894f,.871f));
        Trim->SetVectorParameterValue(TEXT("Band"),FLinearColor(.234f,.914f,.943f));
    }
    Trim->SetVectorParameterValue(TEXT("SkyState"),Weather);
    static const TCHAR* Names[]={TEXT("Kestrel"),TEXT("Hurricane"),TEXT("GuardL"),TEXT("GuardR"),TEXT("GraspL"),TEXT("GraspR"),TEXT("Spindle")};
    if (!Props.Num()) Props.SetNum(UE_ARRAY_COUNT(Names));
    Grip=Mode;
    for (int32 J=0; J<Props.Num(); ++J)
    {
        const bool bShow=(J<2||J==6)?Draw>.004f&&(bRotary?J!=0:J==0):J/2==Grip;
        auto* Component=Props[J].Get();
        if (bShow && !Component)
        {
            const FString Path=FString::Printf(TEXT("/Game/Generated/Prop/SM_%s.SM_%s"),Names[J],Names[J]);
            auto* Asset=LoadObject<UStaticMesh>(nullptr,*Path);
            if (!Asset) { UE_LOG(LogEquator,Error,TEXT("Missing wrist attachment %s"),Names[J]);continue; }
            Component=NewObject<UStaticMeshComponent>(this);
            Props[J]=Component;
            Component->SetMobility(EComponentMobility::Movable);
            Component->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Component->SetGenerateOverlapEvents(false);
            Component->SetCanEverAffectNavigation(false);
            Component->SetReceivesDecals(false);
            Component->SetStaticMesh(Asset);
            Component->SetMaterial(0,Trim);
            Component->SetupAttachment(Body,(J<2 || J==6 || J%2)?TEXT("wristR"):TEXT("wristL"));
            Component->RegisterComponent();
        }
        if (!Component) continue;
        Component->SetVisibility(bShow);
        if (bShow && (J<2 || J==6))
        {
            const float Enter=FMath::Clamp(Draw*2.2f,.04f,1.f);
            Component->SetRelativeTransform(EquatorGlove::Attachment(J==6,Barrel,Enter,Recoil));
        }
    }
}
