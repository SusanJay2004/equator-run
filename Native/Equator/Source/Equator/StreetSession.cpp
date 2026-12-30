#include "IsleDirector.h"
#include "Portrait.h"
#include "StreetSound.h"
#include "IsleAtlas.h"
#include "StreetFleet.h"
#include "ShowStream.h"
#include "PartyStream.h"
#include "StreetFX.h"
#include "FlightShadows.h"
#include "Components/DirectionalLightComponent.h"
#include "SetDressing.h"
#include "StreetPeople.h"
#include "StreetWildlife.h"
#include "StreetInterior.h"
#include "Footprints.h"
#include "StreetTiming.h"
#include "SimLink.h"
#include "CastMember.h"
#include "Equator.h"
#include "Components/PoseableMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "InputCoreTypes.h"
#include "HAL/PlatformApplicationMisc.h"
#include "Framework/Application/SlateApplication.h"
#include "GameFramework/PlayerController.h"
#include "Camera/CameraActor.h"
#include "Camera/PlayerCameraManager.h"
#include "Camera/CameraComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/World.h"

namespace
{
struct FModeAction
{
    FKey Key;
    const TCHAR* Token;
};
constexpr double Degrees=180./UE_DOUBLE_PI;
bool IsLocalCode(const FString& Text)
{
    if(Text.Len()<82 || Text.Len()>90 || !Text.StartsWith(TEXT("EQ6-"),ESearchCase::CaseSensitive))return false;
    int Parts=0;
    for(int I=4;I<Text.Len();++I)
    {
        const TCHAR C=Text[I];
        if(C=='-')++Parts;
        else if(C!='.' && !(C>='0'&&C<='9') && !(C>='a'&&C<='f'))return false;
    }
    return Parts==2 && Text[Text.Len()-65]=='-';
}
}

void AIsleDirector::Playback()
{
#if !UE_BUILD_SHIPPING
    if (Simulation->bWaiting) return;
    Held=0;
    if (Replay>=760 && Replay<=769 && SampleGoal)
    {
        const double T=SampleCount?Submitted-SampleStart:-1.;
        if (Steps==3 && (Replay==761 || Replay==766)) Taps.Add(TEXT("F"));
        if (Steps==3 && Replay==762) Taps.Add(TEXT("B"));
        if (Steps==5 && (Replay==763 || Replay==766)) Taps.Add(TEXT("V"));
        if (Steps==6 && Replay==766) Taps.Add(TEXT("V"));
        if (Steps==4 && Replay==765) Taps.Add(TEXT("3"));
        if (T<0.) return;
        const auto Dt=FMath::Clamp(GetWorld()->GetDeltaSeconds(),.004f,.083f);
        if(Replay==764) {DragX=Dt*.748f;DragY=Dt*.117f*FMath::Sin(T*1.83);}
        else if(Replay==767) {Held=8; DragX=-Dt*.414f;}
        else if(Replay==768) { Held=1; if (T>=4.3 && T<5.2) DragX=Dt*.897f; }
        else if(Replay!=769) Held=1|16;
        return;
    }
    if (Replay==1 && Steps>=12 && Steps<68) Held=1|16;
    if (Replay>=260 && Replay<300 && Steps>=42)
    {
        switch ((Replay-260)%10)
        {
            case 0: Held=1|16; break;
            case 1: Held=8; break;
            case 2: Held=1; break;
            case 3: Held=2; break;
            case 4: if (Steps<110) Held=1|16; break;
            case 5: if (Steps<127) DragX=.041f; break;
            case 6: Held=1|16; if (Steps==95) Held|=32; break;
            case 7: Held=1|64; break;
            case 8: Held=1|16; if (Steps>=83 && Steps<116) DragX=.033f; break;
            case 9: Held=1|8; break;
        }
    }
    if(Replay>=310 && Replay<=329)
    {
        if (Steps==3 && Replay>=320) Taps.Add(TEXT("3"));
        if (Steps>=53 && Steps<230) Held=1|16;
        if ((Replay%10)==2 && Steps>=110 && Steps<126) DragX=.062f;
        if ((Replay%10)==3 && Steps==125) Held|=32;
    }
    if (Replay==2 || Replay==14 || Replay==15 || Replay==16 || Replay==17)
    {
        if (Replay!=15 && Steps==2) Taps.Add(TEXT("Q"));
        if ((Replay==14||Replay==16) && (Steps==4||Steps==5)) Taps.Add(TEXT("V"));
        if (Steps>=6) Held=Replay==15?2048:Replay>=16?4096|2048:4096;
    }
    if (Replay==3)
    {
        if (Steps==1) Taps.Add(TEXT("B"));
        if (Steps>6 && Steps<98) Held=1;
    }
    if (Replay>=200 && Replay<210 && Steps==2) Taps.Add(TEXT("F"));
    if (Replay>=5 && Replay<=8)
    {
        if (Steps==2) Taps.Add(Replay==7?TEXT("B"):TEXT("F"));
        if (Replay==6 && (Steps==7 || Steps==8)) Taps.Add(TEXT("V"));
        if (Replay==5 && Steps>9 && Steps<106) Held=1;
        if ((Replay==7 || Replay==8) && Steps>12 && Steps<52) DragX=.031f;
        if ((Replay==7 || Replay==8) && Steps>=52) DragX=.00003f;
        if ((Replay==7 || Replay==8) && Steps==10) Wheel=-200.f;
    }
    if (Replay==4 && Steps>11 && Steps<90) { DragX=.014f; Held=1|8; }
    if (Replay>=10 && Replay<14 && Steps==1) Taps.Add(FString::FromInt(1+Replay-10));
#endif
}

bool AIsleDirector::ApplyFrame(bool bFresh)
{
    if (!Current || !Current->Data || Current->Stream.Num()<195) return false;
    const FJsonObject& Meta=*Current->Data;
    const auto& LensData=Meta.GetArrayField(TEXT("lens"));
    const auto& Where=Meta.GetArrayField(TEXT("place"));
    const auto& Weather=Meta.GetArrayField(TEXT("sky"));
    if (LensData.Num()!=7 || Where.Num()!=8 || Weather.Num()!=8) return false;
    const FVector CameraLocation(LensData[0]->AsNumber(),LensData[1]->AsNumber(),LensData[2]->AsNumber());
    const FRotator View(LensData[4]->AsNumber()*Degrees,LensData[3]->AsNumber()*Degrees,LensData[5]->AsNumber()*Degrees);
    if (CameraLocation.ContainsNaN() || View.ContainsNaN()) return false;
    Lens->SetActorLocationAndRotation(CameraLocation,View);
    const FString TravelMode=Meta.GetStringField(TEXT("mode"));
    const bool bAirView=TravelMode==TEXT("plane") || TravelMode==TEXT("heli");
    const float Range=EquatorShadows::Range(bAirView,CameraLocation.Z,Level,ShadowRange);
    if (Range!=ShadowRange)
    {
        ShadowRange=Range;
        Sun->SetDynamicShadowDistanceMovableLight(ShadowRange);
    }
    const double Horizontal=2.*Degrees*FMath::Atan(FMath::Tan(LensData[6]->AsNumber()/(2.*Degrees))*Aspect);
    double FocusM=0,Aperture=0;
    const bool bCloseUp=Meta.TryGetNumberField(TEXT("focusM"),FocusM) && FocusM>.11 && Meta.TryGetNumberField(TEXT("fStop"),Aperture);
    Lens->GetCameraComponent()->SetFieldOfView(FMath::Clamp(float(Horizontal),bCloseUp?2.1f:16.f,136.f));
    const int32 Warp=Meta.GetIntegerField(TEXT("warp"));
    const bool bCut=Warp!=LastWarp;
    if (bCut)
    {
        LastWarp=Warp;
        if (auto* PC=GetWorld()->GetFirstPlayerController())
            if (PC->PlayerCameraManager) PC->PlayerCameraManager->SetGameCameraCutThisFrame();
    }
    CelestialFrame(Meta);
    const float Hour=float(Weather[0]->AsNumber());
    const float Wet=float(Weather[1]->AsNumber()), Rain=float(Weather[2]->AsNumber());
    const float Cloud=Weather[3]->AsNumber(),Haze=Weather[4]->AsNumber(),Alt=Weather[5]->AsNumber();
    const float Az=Weather[6]->AsNumber(),Flash=Weather[7]->AsNumber();
    if (bCut || WeatherQuality!=Level || FMath::Abs(Hour-SkyClock)>.004f || FMath::Abs(Wet-SkyState.G)>.005f
        || FMath::Abs(Rain-SkyState.B)>.005f || FMath::Abs(Cloud-SkyCloud)>.008f || FMath::Abs(SkyHaze-Haze)>.009f
        || FMath::Abs(SkyElevation-Alt)>.026f || FMath::Abs(SkyAzimuth-Az)>.048f || FMath::Abs(SkyFlash-Flash)>.009f)
    {
        SkyClock=Hour;
        SkyState.G=Wet;
        SkyState.B=Rain;
        SetDaylight(Alt,Az,Cloud,Haze,Flash);
    }
    Target=FVector(Where[0]->AsNumber(),Where[1]->AsNumber(),Where[2]->AsNumber());
    if (Target.ContainsNaN()) return false;
    if(!bReplay || bPreviewArrival || bReplayArrival)Arrival.Visit(Target,FPlatformTime::Seconds());
    if(bCloseUp || bThroughLens)
    {
        auto& FX=Lens->GetCameraComponent()->PostProcessSettings;
        FX.bOverride_DepthOfFieldFocalDistance=bCloseUp;
        FX.bOverride_DepthOfFieldFstop=bCloseUp;
        FX.bOverride_DepthOfFieldSensorWidth=bCloseUp;
        if(bCloseUp)
        {
            FX.DepthOfFieldSensorWidth=36.f;
            FX.DepthOfFieldFocalDistance=100.f*FMath::Clamp(float(FocusM),.12f,500.f);
            FX.DepthOfFieldFstop=FMath::Clamp(float(Aperture),1.4f,22.f);
        }
        bThroughLens=bCloseUp;
    }
    if (!Indoor || !Indoor->Frame(*Current,*Atlas,Palette,SkyState,Level)) return false;
    if (!Hero)
    {
        Hero=GetWorld()->SpawnActor<ACastMember>(Target,FRotator::ZeroRotator);
        Hero->Body->AddTickPrerequisiteActor(this);
        Hero->Face->AddTickPrerequisiteComponent(Hero->Body);
    }
    const int32 Model=Meta.GetIntegerField(TEXT("actor"));
    int32 Outfit=0;
    Meta.TryGetNumberField(TEXT("kit"),Outfit);
    const bool bFullHair=Level>0;
    if ((Hero->Subject!=Model || Hero->Garment!=Outfit || Hero->bPreferStrands!=bFullHair) &&
        !Hero->Choose(Model,SkyState,bFullHair,Outfit)) return false;
    const int32 CarCount=Meta.GetIntegerField(TEXT("cars")),Pivots=Meta.GetIntegerField(TEXT("joints"));
    const bool bCockpit=Meta.GetBoolField(TEXT("cockpit"));
    const int32 CrowdCount=Meta.GetIntegerField(TEXT("people"));
    if(CarCount<0||CarCount>280||Pivots<0||Pivots>160||CrowdCount<0||CrowdCount>272)return false;
    const int32 Begin=195+CarCount*24+Pivots*7+120*CrowdCount;
    if(Begin>Current->Stream.Num())return false;
    int32 Animals=0;
    Meta.TryGetNumberField(TEXT("beasts"),Animals);
    if(Animals<0 || Animals>FStreetWildlife::MaxAnimals)return false;
    const int32 Fauna=Animals*FStreetWildlife::Stride;
    int32 Points=0,LightStart=0;
    Meta.TryGetNumberField(TEXT("lights"),Points);
    if(!EquatorShow::Tail(Current->Stream.Num(),Begin,Fauna,Points,LightStart))return false;
    const int32 End=LightStart-Fauna;
    if(SetPieces && !SetPieces->Lights(this,MakeArrayView(Current->Stream).RightChop(LightStart),View))return false;
    const auto Party=MakeArrayView(Current->Stream).Slice(Begin,End-Begin);
    if(Wildlife && !Wildlife->Apply(this,MakeArrayView(Current->Stream).Slice(End,Fauna),SkyState,bCut))return false;
#if !UE_BUILD_SHIPPING
    const double CarsStart=SampleGoal?FPlatformTime::Seconds():0.;
#endif
    TArray<float,TInlineAllocator<FStreetFleet::WindowRecord*2>> Windows;
    const TArray<TSharedPtr<FJsonValue>>* Strikes=nullptr;
    if (Meta.TryGetArrayField(TEXT("windows"),Strikes))
    {
        if (CarCount<0 || CarCount>280 || Strikes->Num()>CarCount*FStreetFleet::WindowRecord) return false;
        Windows.Reserve(Strikes->Num());
        for (const auto& Strike:*Strikes)
        {
            double Number=0;
            if (!Strike.IsValid() || !Strike->TryGetNumber(Number) || !FMath::IsFinite(Number) || FMath::Abs(Number)>280.) return false;
            Windows.Add(float(Number));
        }
    }
    if (!Fleet || !Fleet->Frame(MakeArrayView(Current->Stream).RightChop(195),CarCount,Pivots,Target,SkyState,bCut,bCockpit,Party,Windows))
        return false;
#if !UE_BUILD_SHIPPING
    const double PeopleStart=SampleGoal?FPlatformTime::Seconds():0.;
    FleetTime=(PeopleStart-CarsStart)*1000.;
#endif
    if (!People || !People->Frame(MakeArrayView(Current->Stream).RightChop(195+CarCount*24+Pivots*7),CrowdCount,Target,CameraLocation,SkyState,bCut))
        return false;
#if !UE_BUILD_SHIPPING
    if (SampleGoal) CrowdTime=(FPlatformTime::Seconds()-PeopleStart)*1000.;
#endif
    const FQuat Body(Where[3]->AsNumber(),Where[4]->AsNumber(),Where[5]->AsNumber(),Where[6]->AsNumber());
    if (!Body.IsNormalized()) return false;
    const bool bEye=Meta.GetBoolField(TEXT("eyes"));
    const auto& Arms=Meta.GetArrayField(TEXT("gun"));
    Hero->SetActorHiddenInGame(!bEye && Meta.GetBoolField(TEXT("hidden")));
    const bool bBounce=!Meta.GetBoolField(TEXT("portrait")) && Target.Z<63100. &&
        Meta.GetBoolField(TEXT("foot")) && FVector::DistSquared(CameraLocation,Target)<1400.*1400.;
    StreetBounce(bBounce,Target+FVector(0,0,144.*Where[7]->AsNumber()),View.Vector());
    Hero->Carry(float(Arms[0]->AsNumber()),float(Arms[2]->AsNumber()),float(Arms[4]->AsNumber()),
        Meta.GetBoolField(TEXT("rotary")),float(Meta.GetNumberField(TEXT("barrel"))),SkyState);
    Hero->Headgear(Meta.GetBoolField(TEXT("helmet")),bCockpit||bEye,Fleet->PlayerFinish());
    Hero->SetActorTransform(FTransform(Body,
        Target,FVector(Where[7]->AsNumber())),false,nullptr,bCut?ETeleportType::TeleportPhysics:ETeleportType::None);
    const float* Src=Current->Stream.GetData();
    FTransform Bones[27];
    for (int32 J=0; J<27; ++J,Src+=7)
    {
        FQuat Q(Src[3],Src[4],Src[5],Src[6]);
        const FVector P(Src[0],Src[1],Src[2]);
        if (!Q.IsNormalized() || P.ContainsNaN()) return false;
        Bones[J]=FTransform(Q,P);
    }
    const bool bDressing=Meta.GetBoolField(TEXT("portrait"));
    const auto Frame=EquatorPortrait::Measure(Bones,Hero->GetActorTransform(),CameraLocation,View.Vector());
    Hero->Reflection(Frame.Axis);
    if (bDressing)
    {
        SetPortrait(true,Frame.At,CameraLocation,float(Frame.Distance),float(Frame.Stop));
    }
    else if(KeyLight) SetPortrait(false,Target,CameraLocation,0.f,0.f);
    const double ClothStep=(bPause&&!bDressing)?0.:(bFixedPlayback?1./60.:double(GetWorld()->GetDeltaSeconds()));
    Hero->Pose(Bones,ClothStep,bCut);
    const TArray<TSharedPtr<FJsonValue>>* ContactState=nullptr;
    if(Meta.TryGetArrayField(TEXT("contact"),ContactState)&&ContactState&&ContactState->Num()==4)
    {
        const auto& Local=*ContactState;
        const FLinearColor State(float(Local[0]->AsNumber()),float(Local[1]->AsNumber()),
                                 float(Local[2]->AsNumber()),float(Local[3]->AsNumber()));
        Hero->Weathering(SkyState,State);
#if !UE_BUILD_SHIPPING
        if(bReplay && bFresh && Steps%60==0)
            UE_LOG(LogEquator,Display,TEXT("Personal climate %d | %s"),Steps,*State.ToString());
#endif
    }
    else Hero->Environment(SkyState);
    if (!ApplyGuests(Party,bFixedPlayback?1./60.:double(GetWorld()->GetDeltaSeconds()),bCut,CameraLocation))return false;
    if (SetPieces && !SetPieces->Frame(this,Meta,!bHud||bShooting))return false;
    if (Particles) Particles->Update(*Current,CameraLocation,View,SkyState,bCut,bCockpit,Hero->GetActorTransform(),Bones);
    if (Contact) Contact->Frame(Meta,Current->Stream,Hero->GetActorTransform(),Bones,Particles?&Particles->RoadFilm():nullptr);
    Hero->Expression(Src[0],Src[1],Src[2],Src[3],FVector2D(Src[4],Src[5]));
    if (bReplay && bFresh && Steps%60==0 && SetPieces)
        UE_LOG(LogEquator,Display,TEXT("Stage set %d | %d objects"),Steps,SetPieces->Count());
    if (bCut || (bReplay && bFresh && Steps%60==0))
        UE_LOG(LogEquator,Display,TEXT("Actor %d | frame %d | at %s camera %s | %.1f ms | %d motors, %d pivots, cockpit %d | %d residents (%d near)"),
            Model,Steps,*Target.ToString(),*CameraLocation.ToString(),StepMS,CarCount,Pivots,bCockpit,CrowdCount,Meta.GetIntegerField(TEXT("close")));
#if !UE_BUILD_SHIPPING
    if (bReplay && bFresh && !SampleGoal)
    {
        const auto& Metrics=Meta.GetArrayField(TEXT("metrics"));
        UE_LOG(LogEquator,Display,TEXT("BENCH step=%d time=%.4f sim=%.3f rtt=%.3f count=%d skips=%d"),
            Steps,Meta.GetNumberField(TEXT("elapsed")),Metrics[4]->AsNumber(),StepMS,CrowdCount,Skips);
    }
#endif
    return true;
}

void AIsleDirector::StreetTick(float Delta)
{
    if (Simulation)
    {
        const bool bActive=bReplay || (FSlateApplication::IsInitialized() && FSlateApplication::Get().IsActive());
        Simulation->UpdatePlaySpeed(bActive,bPause || !Problem.IsEmpty());
    }
    if (!Problem.IsEmpty())
    {
        if(auto* PC=GetWorld()->GetFirstPlayerController())
            if(PC->WasInputKeyJustPressed(EKeys::Escape))FPlatformMisc::RequestExit(false);
        return;
    }
    // Leave the local clock parked at the destination until the nearest
    // pavement has streamed in. The queued packet is consumed on reveal.
#if !UE_BUILD_SHIPPING
    if (bPrimeStrip && Steps>=3 && Current) return;
#endif
    if(!bReplay && Arrival.Blocking() && Current)
    {
        Lag=DragX=DragY=Wheel=0;
        Held=0;
        AxisX=AxisY=0;
        return;
    }
    auto Frame=Simulation->Take();
    const bool bFresh=bool(Frame);
    if (bFresh)
    {
        StepMS=float(Simulation->RoundTrip);
        ++Steps;
        FrameClock->Push(MoveTemp(Frame),Submitted);
    }
    if (!Simulation->Failure.IsEmpty())
    {
        Problem=Simulation->Failure;
        UE_LOG(LogEquator,Error,TEXT("Simulation | %s"),*Problem);
        return;
    }
    const bool bFill=!bFresh && Steps>1 && !bFixedPlayback && !bPause;
    if (bFresh || bFill)
    {
        const double Time=Submitted+(bFixedPlayback?0.:Lag-.004);
        Current=FrameClock->Present(Time);
        if (bFill) ++FrameClock->Filled;
    }
    if (bFresh && Current && Current->Data)
    {
        ApplyControls(*Current->Data);
        const TSharedPtr<FJsonObject>* Transfer=nullptr;
        if(!bReplay && Current->Data->TryGetObjectField(TEXT("transfer"),Transfer) && Transfer && *Transfer)
        {
            FString Code;
            bool bPaste=false;
            if((*Transfer)->TryGetStringField(TEXT("write"),Code) && IsLocalCode(Code))
                FPlatformApplicationMisc::ClipboardCopy(*Code);
            else if((*Transfer)->TryGetBoolField(TEXT("read"),bPaste) && bPaste)
            {
                FPlatformApplicationMisc::ClipboardPaste(Code);
                Code.TrimStartAndEndInline();
                LocalInvitation=IsLocalCode(Code)?Code:TEXT(".");
            }
        }
        const TSharedPtr<FJsonObject>* StageTransfer=nullptr;
        if(!bReplay && Current->Data->TryGetObjectField(TEXT("card"),StageTransfer) && StageTransfer && *StageTransfer)
        {
            FString Message;
            bool bPaste=false;
            if((*StageTransfer)->TryGetStringField(TEXT("copy"),Message) &&
                ((Message.Len()<=768 && Message.StartsWith(TEXT("#bay="))) || (Message.Len()<=2055 && Message.StartsWith(TEXT("#mix=Q1")))))
                FPlatformApplicationMisc::ClipboardCopy(*Message);
            else if((*StageTransfer)->TryGetBoolField(TEXT("paste"),bPaste) && bPaste)
            {
                // Only explicit in-game paste requests reach the active show.
                FPlatformApplicationMisc::ClipboardPaste(Message);
                Message.TrimStartAndEndInline();
                bool bValid=!Message.IsEmpty() && (Message.Len()<=48 ||
                    (Message.Len()<=768 && Message.StartsWith(TEXT("#bay="))) ||
                    (Message.Len()<=2055 && Message.StartsWith(TEXT("#mix=Q1"))));
                for(TCHAR C:Message)
                {
                    if(C<32||C==127||C==34||C==92){bValid=false;break;}
                }
                LocalInvitation=bValid?Message:TEXT("!");
            }
        }
        if(StreetSound)StreetSound->Frame(*Current->Data,MixLevel);
    }
    if (bReplay) Playback();
    else ReadKeys();
    if (Steps>0) Lag=FMath::Min(.133f,Lag+Delta);
    if (Simulation->bWaiting)
    {
        if (Steps>0) ++Skips;
    }
    else
    {
    FString Events;
    for (const auto& Key:Taps)
    {
        if (!Events.IsEmpty()) Events+=TEXT(",");
        Events+=TEXT("\"")+Key.ReplaceCharWithEscapedChar()+TEXT("\"");
    }
    const double Advance=bFixedPlayback?1./60.:double(Lag);
    const FString Request=FString::Printf(TEXT("{\"id\":%d,\"quality\":%d,\"keys\":[%s],\"held\":%d,\"ax\":%.4f,\"ay\":%.4f,\"dt\":%.7f,\"dx\":%.6f,\"dy\":%.6f,\"aspect\":%.6f,\"scroll\":%.2f,\"arg\":%d,\"subject\":\"%s\"}"),
        Steps+1,Level,*Events,Held,AxisX,AxisY,Advance,DragX,DragY,Aspect,Wheel,bReplay?Replay:0,*LocalInvitation);
    if (Simulation->Send(Request))
    {
        LocalInvitation.Reset();
        Submitted+=Advance;
        Lag=DragX=DragY=Wheel=0;
        Taps.Reset();
    }
    }
    // Receive the next result while the engine updates poses and graphics.
    if ((bFresh || bFill) && !ApplyFrame(bFresh))
    {
        Problem=TEXT("Invalid pose or unavailable player assets");
        UE_LOG(LogEquator,Error,TEXT("Simulation | %s"),*Problem);
    }
}


bool AIsleDirector::ApplyGuests(TConstArrayView<float> Poses,double Delta,bool bCut,const FVector& Eye)
{
    const TArray<TSharedPtr<FJsonValue>>* ForStage=nullptr;
    if (!Current->Data->TryGetArrayField(TEXT("party"),ForStage) || !ForStage)return Poses.IsEmpty();
    if (ForStage->Num()>FPartyStream::Max)return false;
    if (Guests.IsEmpty() && ForStage->IsEmpty())return Poses.IsEmpty();
    if (Guests.IsEmpty())Guests.SetNum(8);
    int32 Taken=0,Seen=0;
    for(const auto& Participant:*ForStage)
    {
        const auto& Style=*Participant->AsObject();
        const int32 Id=Style.GetIntegerField(TEXT("id")),Offset=Style.GetIntegerField(TEXT("at"));
        const int32 Actor=Style.GetIntegerField(TEXT("actor")),Look=Style.GetIntegerField(TEXT("kit"));
        const int32 Vehicle=Style.GetIntegerField(TEXT("model"));
        if(!Guests.IsValidIndex(Id) || (Seen&(1<<Id))!=0 || Taken!=Offset)return false;
        const auto Pose=FPartyStream::Read(Poses,Offset);
        if (Pose.IsEmpty())return false;
        Taken+=Pose.Num();
        Seen|=1<<Id;
        const FVector Here=Target+FVector(Pose[0],Pose[1],Pose[2]);
        const FQuat Basis(Pose[3],Pose[4],Pose[5],Pose[6]);
        if (!Basis.IsNormalized() || Here.ContainsNaN() || !(Pose[7]>.1f && Pose[7]<5.f))return false;
        auto* Person=Guests[Id].Get();
        bool bSnap=bCut;
        if(!IsValid(Person))
        {
            Person=GetWorld()->SpawnActor<ACastMember>(Here,Basis.Rotator());
            if(!Person)return false;
            Guests[Id]=Person;
            Person->Body->AddTickPrerequisiteActor(this);
            Person->Face->AddTickPrerequisiteComponent(Person->Body);
            bSnap=true;
        }
        const bool bFullHair=Level>=2;
        if (Person->Subject!=Actor || Person->Garment!=Look || Person->bPreferStrands!=bFullHair)
        {
            if (!Person->Choose(Actor,SkyState,bFullHair,Look))return false;
            bSnap=true;
        }
        bSnap|=FVector::DistSquared(Person->GetActorLocation(),Here)>1.e7;
        if((Vehicle>=0 && Vehicle!=9 && Vehicle!=11)||Vehicle==-2||Vehicle==-3)
            Person->Weathering(SkyState,FLinearColor(0,0,0,0));
        else Person->Environment(SkyState);
        Person->Headgear(Vehicle==9,false,Fleet->PlayerFinish(FPartyStream::DriverKey+Id));
        Person->SetActorTransform(FTransform(Basis,Here,FVector(Pose[7])),false,nullptr,
            bSnap?ETeleportType::TeleportPhysics:ETeleportType::None);
        const float* Item=Pose.GetData()+FPartyStream::Rig;
        FTransform Bones[27];
        for(int K=0;K<27;++K,Item+=7)
        {
            const FVector P(Item[0],Item[1],Item[2]);
            const FQuat Q(Item[3],Item[4],Item[5],Item[6]);
            if(!Q.IsNormalized()||P.ContainsNaN())return false;
            Bones[K]=FTransform(Q,P);
        }
        Person->Pose(Bones,Delta,bSnap);
        Person->Reflection(EquatorPortrait::Measure(Bones,Person->GetActorTransform(),Eye,(Here-Eye).GetSafeNormal()).Axis);
        Person->Expression(Item[0],Item[1],Item[2],Item[3],FVector2D(Item[4],Item[5]));
    }
    for(int K=0;K<Guests.Num();++K) if(!(Seen&(1<<K)) && Guests[K])
    {
        Guests[K]->Destroy();
        Guests[K]=nullptr;
    }
    return Taken==Poses.Num();
}
