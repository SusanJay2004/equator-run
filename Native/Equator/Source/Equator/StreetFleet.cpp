#include "StreetFleet.h"
#include "StreetTiming.h"
#include "ApplianceRig.h"
#include "Registration.h"
#include "FlightPanel.h"
#include "PartyStream.h"
#include "CastMember.h"
#include "Engine/TextureRenderTarget2D.h"
#include "Components/SceneCaptureComponent2D.h"
#include "IsleDirector.h"
#include "Equator.h"
#include "Components/PoseableMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/SkeletalMesh.h"
#include "Materials/MaterialInstanceDynamic.h"

namespace
{
constexpr int32 Record=24;
// Keep in sync with motorSlot. Ride16 is the fixed-wing aircraft.
constexpr int32 RigIndex(int32 Model)
{
    return Model==-3?16:Model>=14?Model+3:Model+2;
}
const FName WheelFinish[]={TEXT("Spiral"),TEXT("Bronze"),TEXT("Rally"),TEXT("Twin")};
FLinearColor Swatch(int32 RGB)
{
    return FLinearColor(float((RGB>>16)&255)/255.f,float((RGB>>8)&255)/255.f,float(RGB&255)/255.f,1.f);
}
}

FStreetFleet::FStreetFleet()=default;
FStreetFleet::~FStreetFleet()=default;

bool FStreetFleet::Start(AIsleDirector* Owner)
{
    Parent=Owner;
    Traffic.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Cab.M_Cab")));
    Machine.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Motor.M_Motor")));
    Window.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Windshield.M_Windshield")));
    if (!Traffic || !Machine || !Window)
    {
        UE_LOG(LogEquator,Error,TEXT("Incomplete vehicle material library"));
        return false;
    }
    return true;
}

bool FStreetFleet::Make(FEntry& Item,int32 Model,bool bRigid,const FTransform& At)
{
    if (!Parent.IsValid()) return false;
    auto* City=Parent.Get();
    UMeshComponent* Shell=nullptr;
    if (bRigid)
    {
        const int32 Id=RigIndex(Model);
        if (Id<0 || Id>=int32(UE_ARRAY_COUNT(Rigs))) return false;
        if (!Rigs[Id])
        {
            const FString Name=FString::Printf(TEXT("/Game/Generated/Cast/SK_Ride%d.SK_Ride%d"),Id,Id);
            Rigs[Id].Reset(LoadObject<USkeletalMesh>(nullptr,*Name));
        }
        if (!Rigs[Id]) return false;
        UPoseableMeshComponent* Body=Model==13?NewObject<UApplianceRig>(City):NewObject<UPoseableMeshComponent>(City);
        Body->SetSkinnedAssetAndUpdate(Rigs[Id].Get());
        Body->bComponentUseFixedSkelBounds=true;
        Body->SetBoundsScale(1.13f);
        Body->SetCastInsetShadow(true);
        Body->VisibilityBasedAnimTickOption=EVisibilityBasedAnimTickOption::AlwaysTickPoseAndRefreshBones;
        Shell=Body;
    }
    else
    {
        if (Model<0 || Model>=18) return false;
        if (!Autos[Model])
        {
            const FString Name=FString::Printf(TEXT("/Game/Generated/Prop/SM_Cab%d.SM_Cab%d"),Model,Model);
            Autos[Model].Reset(LoadObject<UStaticMesh>(nullptr,*Name));
        }
        if (!Autos[Model]) return false;
        auto* Body=NewObject<UStaticMeshComponent>(City);
        Body->SetStaticMesh(Autos[Model].Get());
        Shell=Body;
    }
    Shell->SetMobility(EComponentMobility::Movable);
    Shell->SetCanEverAffectNavigation(false);
    Shell->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Shell->SetGenerateOverlapEvents(false);
    Shell->SetCastShadow(true);
    Shell->SetCastContactShadow(true);
    Shell->SetReceivesDecals(false);
    Shell->SetAffectDistanceFieldLighting(false);
    Shell->SetWorldTransform(At);
    Shell->AddTickPrerequisiteActor(City);
    Item.Shell=Shell;
    Item.Model=Model;
    Item.bRigid=bRigid;
    Item.Paint=UMaterialInstanceDynamic::Create(bRigid?Machine.Get():Traffic.Get(),Shell);
    Shell->SetMaterial(0,Item.Paint.Get());
    if(bRigid)
        for(auto Name:WheelFinish)
        {
            const int32 Slot=Shell->GetMaterialIndex(Name);
            if(Slot!=INDEX_NONE) Shell->SetMaterial(Slot,Item.Paint.Get());
        }
    const int32 Glass=Shell->GetMaterialIndex(TEXT("Windscreen"));
    if (Glass>=0)
    {
        Item.Glass=UMaterialInstanceDynamic::Create(Window.Get(),Shell);
        Shell->SetMaterial(Glass,Item.Glass.Get());
    }
    Shell->RegisterComponent();
    if (auto* Animated=Cast<UPoseableMeshComponent>(Shell)) Animated->RefreshBoneTransforms();
    return true;
}

void FStreetFleet::Shade(FEntry& Item,const float* S,const FLinearColor& Sky,bool bInterior)
{
    constexpr int32 Band[]={0xfff4d8,0x30f5db,0xffbb33,0xff5b20,0xf92f64,0xa99afe,0xc3fa45,0x141822};
    auto* Base=Item.Paint.Get();
    auto* Glass=Item.Glass.Get();
    if (!Base) return;
    auto Both=[Base,Glass](FName Param,const FLinearColor& V)
    {
        Base->SetVectorParameterValue(Param,V);
        if (Glass) Glass->SetVectorParameterValue(Param,V);
    };
    const int32 Tint=int32(S[9]), Finish=int32(S[10]);
    if (Item.Tint!=Tint || Item.Recipe!=Finish)
    {
        if(Item.bRigid && (Item.Recipe==INDEX_NONE || ((Item.Recipe^Finish)&768)))
        {
            if(auto* Rig=Cast<UPoseableMeshComponent>(Item.Shell.Get()))
            {
                int32 Count=0;
                for(int32 J=0;J<UE_ARRAY_COUNT(WheelFinish);J++)
                {
                    const int32 Slot=Rig->GetMaterialIndex(WheelFinish[J]);
                    if(Slot==INDEX_NONE) continue;
                    Rig->ShowMaterialSection(Slot,Slot,J==((Finish>>8)&3),0);
                    ++Count;
                }
                if(Count&&Count!=4)UE_LOG(LogEquator,Error,TEXT("Incomplete wheel mesh %d"),Item.Model);
            }
        }
        Item.Tint=Tint;
        Item.Recipe=Finish;
        Base->SetVectorParameterValue(TEXT("Paint"),Swatch(Tint));
        Base->SetVectorParameterValue(TEXT("Band"),Swatch(Band[(Finish>>5)&7]));
        Base->SetVectorParameterValue(TEXT("Chassis"),FLinearColor(Finish&3,(Finish>>2)&7,(Finish>>10)&1));
        Base->SetVectorParameterValue(TEXT("Registration"),FVehicleMark::Design(Finish>>11,Item.Model));
    }
    if (!Item.Weather.Equals(Sky,.001f))
    {
        Item.Weather=Sky;
        Both(TEXT("SkyState"),Sky);
    }
    Base->SetVectorParameterValue(TEXT("Lamps"),FLinearColor(S[11],S[12],S[13]));
    Both(TEXT("Strobe"),FLinearColor(S[14],!Item.bRigid?-1.f:bInterior?1.f:0.f,float(int32(S[19])&8191)/8191.f));
    Both(TEXT("Axle"),FLinearColor(S[15],S[16],S[17]));
    if (!Item.bRigid)
    {
        Base->SetVectorParameterValue(TEXT("Features"),FLinearColor(S[20],S[21],0));
    }
    if (Item.bRigid)
    {
        Base->SetVectorParameterValue(TEXT("CreaseL"),FLinearColor(S[20],S[22],int32(S[19])/8192-1));
        Base->SetVectorParameterValue(TEXT("CreaseR"),FLinearColor(S[21],S[23],0));
    }
}

bool FStreetFleet::Frame(TConstArrayView<float> Data,int32 Count,int32 Joints,const FVector& Origin,
    const FLinearColor& Sky,bool bCut,bool bCockpit,TConstArrayView<float> Crew,TConstArrayView<float> Windows)
{
    if (Count<0 || Count>280 || Joints<0 || Joints>160 || Count*Record+Joints*7>Data.Num()) return false;
    if (Windows.Num()%WindowRecord || Windows.Num()>Count*WindowRecord) return false;
    float Last=-1;
    for (int32 I=0;I<Windows.Num();I+=WindowRecord)
    {
        const float Row=Windows[I];
        if (!FMath::IsFinite(Row) || Row<=Last || Row>=Count || Row!=float(int32(Row))) return false;
        Last=Row;
    }
    static const FName Chip[] = { TEXT("Features"), TEXT("ChipB"), TEXT("ChipC"), TEXT("ChipD") };
    int32 Next=0;
    ++Stamp;
    bool bDriver=false;
    for (int32 Row=0;Row<Count;++Row)
    {
        const float* V=Data.GetData()+Row*Record;
        const int32 Key=int32(V[0]),Id=int32(V[1]);
        const FVector P=Origin+FVector(V[2],V[3],V[4]);
        const FQuat Q(V[5],V[6],V[7],V[8]);
        if (P.ContainsNaN() || !Q.IsNormalized()) return false;
        const FTransform At(Q,P);
        const bool bRigid=V[18]>.5f;
        FEntry& E=Live.FindOrAdd(Key);
        if (!E.Shell.IsValid() || E.Model!=Id || E.bRigid!=bRigid)
        {
            if (E.Shell.IsValid()) E.Shell->DestroyComponent();
            E=FEntry();
            if (!Make(E,Id,bRigid,At))
            {
                UE_LOG(LogEquator,Error,TEXT("Cannot resolve vehicle %d, model %d"),Key,Id);
                return false;
            }
        }
        auto* Body=E.Shell.Get();
        const bool bSnap=bCut || FVector::DistSquared(Body->GetComponentLocation(),P)>1.e7;
        Body->SetWorldTransform(At,false,nullptr,bSnap?ETeleportType::TeleportPhysics:ETeleportType::None);
        E.Stamp=Stamp;
        Shade(E,V,Sky,bCockpit&&Key==0);
        const bool bMarked=Next<Windows.Num() && Windows[Next]==float(Row);
        if ((E.bMarked || bMarked) && E.Glass.IsValid())
        {
            // A different vehicle may take over the player's stable key.
            // Clear all channels once when its replacement has intact glass.
            auto* Glass=E.Glass.Get();
            for (int32 J=0;J<4;++J)
            {
                const int32 N=Next+1+3*J;
                const FLinearColor Hit=bMarked?FLinearColor(Windows[N],Windows[N+1],Windows[N+2]):FLinearColor::Black;
                Glass->SetVectorParameterValue(Chip[J],Hit);
            }
        }
        if (!bRigid && (E.bMarked || bMarked))
        {
            // Static traffic shares the two extra pose channels with
            // articulated-car dents. Never feed those dents to a seat.
            const FLinearColor Hinge=bMarked?FLinearColor(Windows[Next+13],Windows[Next+14],Windows[Next+15]):FLinearColor::Black;
            const FLinearColor Access=bMarked?FLinearColor(Windows[Next+16],Windows[Next+17],Windows[Next+18]):FLinearColor::Black;
            for (auto* Material : {E.Paint.Get(),E.Glass.Get()})
            {
                if (!Material) continue;
                Material->SetVectorParameterValue(TEXT("SeatHinge"),Hinge);
                Material->SetVectorParameterValue(TEXT("Access"),Access);
                Material->SetVectorParameterValue(TEXT("Injury"),FLinearColor(V[22],V[23],0));
            }
        }
        E.bMarked=bMarked;
        if (bMarked) Next+=WindowRecord;
        const bool bMember=FPartyStream::Driver(Key) && V[18]>=3.f;
        if (Key==0 || bMember)
        {
            if (Key==0) bDriver=true;
            auto* Rig=Cast<UPoseableMeshComponent>(Body);
            int32 Pivots=Joints;
            const float* Bone=Data.GetData()+Count*Record;
            if(bMember)
            {
                const auto Guest=FPartyStream::Read(Crew,int32(V[18])-3);
                if(Guest.IsEmpty()) return false;
                Pivots=int32(Guest[FPartyStream::Count]);
                Bone=Guest.GetData()+FPartyStream::Values;
            }
            if (!Rig || Rig->BoneSpaceTransforms.Num()!=Pivots)
            {
                UE_LOG(LogEquator,Error,TEXT("Driver rig %d, joints transmitted %d / loaded %d"),
                    Id,Pivots,Rig?Rig->BoneSpaceTransforms.Num():0);
                return false;
            }
            for (int32 J=0;J<Pivots;++J,Bone+=7)
            {
                const FQuat Axis(Bone[3],Bone[4],Bone[5],Bone[6]);
                const FVector Position(Bone[0],Bone[1],Bone[2]);
                if (!Axis.IsNormalized() || Position.ContainsNaN()) return false;
                Rig->BoneSpaceTransforms[J]=FTransform(Axis,Position);
            }
            if (Id==-3 && Key==0 && bCockpit && Pivots>1 && E.Paint.IsValid())
            {
                const FQuat FramePose=Q*Rig->BoneSpaceTransforms[1].GetRotation();
                E.Paint->SetVectorParameterValue(TEXT("Features"),FFlightPanel::Read(FramePose,P.Z));
            }
            Rig->MarkRefreshTransformDirty();
        }
    }
    for (auto It=Live.CreateIterator();It;++It)
    {
        const FEntry& Old=It.Value();
        if (Old.Stamp==Stamp) continue;
        if (Old.Shell.IsValid()) Old.Shell->DestroyComponent();
        It.RemoveCurrent();
    }
    Dash(bDriver && bCockpit,bCut);
    return bDriver==(Joints>0);
}
UMaterialInterface* FStreetFleet::PlayerFinish(int32 Key) const
{
    const FEntry* Player=Live.Find(Key);
    return Player?Player->Paint.Get():nullptr;
}
bool FStreetFleet::Ready() const
{
    for (const auto& E:Live)
    {
        if (E.Key>0 && !FPartyStream::Driver(E.Key)) continue;
        auto* Mesh=E.Value.Shell.Get();
        if (!Mesh || !Mesh->GetSceneProxy() || Mesh->IsPSOPrecaching()) return false;
    }
    return true;
}

void FStreetFleet::Dash(bool bInside,bool bRefresh)
{
    const FEntry* Player=bInside?Live.Find(0):nullptr;
    const int32 Model=Player?Player->Model:-99;
    auto* City=Parent.Get();
    if (!Player || !City || (Model>=9 && Model<=11))
    {
        if (Panels.IsValid()) Panels->SetVisibility(false);
        return;
    }
    auto* Shell=Player->Shell.Get();
    if (!Shell) return;
    const bool bUseMirror=Model>=0 && (Model<8 || Model==12 || Model>=14);
    if (bUseMirror && !RearCamera.IsValid())
    {
        auto* Rear=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_RearView.M_RearView"));
        if (!Rear) return;
        RearSource.Reset(NewObject<UTextureRenderTarget2D>(City));
        RearSource->ClearColor=FLinearColor::Black;
        RearSource->InitCustomFormat(544,152,PF_FloatRGBA,true);
        RearSource->UpdateResourceImmediate(true);
        RearDisplay.Reset(UMaterialInstanceDynamic::Create(Rear,City));
        RearDisplay->SetTextureParameterValue(TEXT("Rear"),RearSource.Get());
        auto* Cam=NewObject<USceneCaptureComponent2D>(City);
        RearCamera=Cam;
        Cam->TextureTarget=RearSource.Get();
        Cam->CaptureSource=ESceneCaptureSource::SCS_SceneColorHDRNoAlpha;
        Cam->SetMobility(EComponentMobility::Movable);
        Cam->bCaptureEveryFrame=false;
        Cam->bCaptureOnMovement=false;
        Cam->bAlwaysPersistRenderingState=false;
        Cam->FOVAngle=86.f;
        Cam->LODDistanceFactor=2.1f;
        Cam->MaxViewDistanceOverride=36500.f;
        Cam->ShowFlags.SetDynamicShadows(false);
        Cam->ShowFlags.SetScreenSpaceReflections(false);
        Cam->ShowFlags.SetMotionBlur(false);
        Cam->ShowFlags.SetTemporalAA(false);
        Cam->ShowFlags.SetVolumetricFog(false);
        Cam->RegisterComponent();
    }
    if (!Panels.IsValid() || PanelModel!=Model || Panels->GetAttachParent()!=Shell)
    {
        if (Panels.IsValid()) Panels->DestroyComponent();
        const int32 Key=RigIndex(Model);
        const FString Path=FString::Printf(TEXT("/Game/Generated/Prop/SM_Panels%d.SM_Panels%d"),Key,Key);
        auto* Mesh=LoadObject<UStaticMesh>(nullptr,*Path);
        if (!Mesh) { UE_LOG(LogEquator,Error,TEXT("Missing cabin panels for %d"),Model);return; }
        auto* Screen=NewObject<UStaticMeshComponent>(City);
        Panels=Screen;
        PanelModel=Model;
        Screen->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Screen->SetCanEverAffectNavigation(false);
        Screen->SetGenerateOverlapEvents(false);
        Screen->SetCastShadow(false);
        Screen->SetMobility(EComponentMobility::Movable);
        Screen->SetStaticMesh(Mesh);
        Screen->SetMaterial(0,PlayerFinish());
        Screen->SetupAttachment(Shell,TEXT("shell_1"));
        if (bUseMirror)
        {
            Screen->SetMaterial(1,RearDisplay.Get());
            RearCamera->HiddenComponents.Reset();
            RearCamera->HideComponent(Screen);
            RearCamera->HideComponent(Shell);
            if (City->Hero) RearCamera->HideActorComponents(City->Hero);
        }
        Screen->RegisterComponent();
        NextSample=0;
    }
    Panels->SetVisibility(true);
    if (!bUseMirror) return;
    const double Now=FPlatformTime::Seconds();
    constexpr double Rate[]={12.,15.,30.,30.};
    if (!FStreetTiming::SampleMirror(Now,NextSample,Rate[FMath::Clamp(City->Level,0,3)],bRefresh))return;
    auto* Cam=RearCamera.Get();
    const FTransform Basis=Shell->GetComponentTransform();
    const FVector At=Basis.TransformPosition(FVector(-181.,0.,112.));
    const FQuat Rot=Basis.GetRotation()*FRotator(-3.22,180,0).Quaternion();
    Cam->SetWorldLocationAndRotation(At,Rot);
    Cam->CaptureSceneDeferred();
}
