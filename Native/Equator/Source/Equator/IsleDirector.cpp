#include "IsleDirector.h"
#include "StreetSound.h"
#include "Promenade.h"
#include "Tide.h"
#include "Transit.h"
#include "Equator.h"
#include "CastMember.h"
#include "Components/RectLightComponent.h"
#include "IsleAtlas.h"
#include "Canopy.h"
#include "Verge.h"
#include "Meadow.h"
#include "SimLink.h"
#include "Engine/StreamableManager.h"
#include "Engine/AssetManager.h"
#include "Dom/JsonObject.h"
#include "StreetFleet.h"
#include "StreetFX.h"
#include "SetDressing.h"
#include "StreetPeople.h"
#include "StreetWildlife.h"
#include "StreetInterior.h"
#include "Footprints.h"
#include "StreetTiming.h"
#include "Components/PoseableMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "ShaderPipelineCache.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/VolumetricCloudComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Materials/Material.h"
#include "Materials/MaterialInterface.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"
#if !UE_BUILD_SHIPPING
#include "Misc/FileHelper.h"
#include "RHI.h"
#include "DynamicResolutionState.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "HAL/FileManager.h"
#include "StripCapture.h"
#endif
#if WITH_EDITOR
#include "AssetCompilingManager.h"
#endif

AIsleDirector::AIsleDirector()
{
    PrimaryActorTick.bCanEverTick = true;
    PrimaryActorTick.TickGroup = TG_PrePhysics;
    RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Datum"));
    RootComponent->SetMobility(EComponentMobility::Static);
    Sun = CreateDefaultSubobject<UDirectionalLightComponent>(TEXT("EquatorialSun"));
    Sun->SetupAttachment(RootComponent);
    Sun->SetMobility(EComponentMobility::Movable);
    Sun->SetAtmosphereSunLight(true);
    Sun->SetLightSourceAngle(.925f);
    Sun->bCastCloudShadows=true;
    Sun->CloudShadowStrength=.718f;
    Sun->CloudShadowOnAtmosphereStrength=.68f;
    Sun->CloudShadowOnSurfaceStrength=.78f;
    Sun->CloudShadowExtent=9.5f;
    Sun->CloudShadowRaySampleCountScale=.664f;
    Sun->CloudShadowMapResolutionScale=1.f;
    Sun->SetDynamicShadowDistanceMovableLight(20200.f);
    Sun->SetDynamicShadowCascades(4);
    Sun->SetCascadeDistributionExponent(3.51f);
    Sun->SetCascadeTransitionFraction(.143f);
    Sun->SetShadowBias(.326f);
    Sun->SetRelativeRotation(FRotator(-33,142,0));
    Moon = CreateDefaultSubobject<UDirectionalLightComponent>(TEXT("WaxingMoon"));
    Moon->SetupAttachment(RootComponent);
    Moon->SetMobility(EComponentMobility::Movable);
    Moon->SetAtmosphereSunLight(true);
    Moon->SetAtmosphereSunLightIndex(1);
    Moon->SetLightSourceAngle(1.568f);
    Moon->SetAtmosphereSunDiskColorScale(FLinearColor(.041f,.062f,.079f));
    Moon->SetLightColor(FLinearColor(.526f,.679f,1.f));
    Moon->SetDynamicShadowDistanceMovableLight(8800.f);
    Moon->SetDynamicShadowCascades(2);
    Moon->SetShadowBias(.382f);
    Moon->SetIntensity(0.f);
    Skylight = CreateDefaultSubobject<USkyLightComponent>(TEXT("StraitSky"));
    Skylight->SetupAttachment(RootComponent);
    Skylight->SetMobility(EComponentMobility::Movable);
    Skylight->SetRealTimeCapture(true);
    Sky = CreateDefaultSubobject<USkyAtmosphereComponent>(TEXT("Atmosphere"));
    Sky->SetupAttachment(RootComponent);
    Sky->SetMobility(EComponentMobility::Movable);
    Clouds = CreateDefaultSubobject<UVolumetricCloudComponent>(TEXT("StraitsCumulus"));
    Clouds->SetupAttachment(RootComponent);
    Clouds->SetMobility(EComponentMobility::Movable);
    Mist = CreateDefaultSubobject<UExponentialHeightFogComponent>(TEXT("SaltHaze"));
    Mist->SetupAttachment(RootComponent);
    Mist->SetMobility(EComponentMobility::Movable);
}

void AIsleDirector::InstallCityMaterials()
{
    constexpr const TCHAR* Keys[] = { TEXT("City"),TEXT("Tower"),TEXT("Road"),TEXT("Leaves"),
        TEXT("Glass"),TEXT("Terrain"),TEXT("Signs"),TEXT("Sea"),TEXT("Horizon") };
    static_assert(int32(ESurface::Horizon)==18, "Keep the townMesh export slot in sync");
    Palette.SetNum(QuaySlots);
    for (auto& M : Palette) M=UMaterial::GetDefaultMaterial(MD_Surface);
    for (int32 I=0; I<UE_ARRAY_COUNT(Keys); ++I)
    {
        const FString Path = FString::Printf(TEXT("/Game/Generated/Material/M_%s.M_%s"),Keys[I],Keys[I]);
        if (auto* M = LoadObject<UMaterialInterface>(nullptr,*Path))
        {
            auto* Dyn = UMaterialInstanceDynamic::Create(M, this);
            Dyn->SetVectorParameterValue(TEXT("SkyState"), SkyState);
            const auto Slot = I==UE_ARRAY_COUNT(Keys)-1 ? int32(ESurface::Horizon) : I;
            Palette[Slot] = Dyn;
        }
        else UE_LOG(LogEquator,Error,TEXT("Cannot load %s"),*Path);
    }
}

void AIsleDirector::InitWater()
{
    auto Ocean = MakeShared<FQuayMeshData,ESPMode::ThreadSafe>();
    EquatorTide::Surface(*Ocean);
    auto* OceanPart = NewObject<UQuayMesh>(this);
    OceanPart->SetMobility(EComponentMobility::Static);
    OceanPart->SetCastShadow(false);
    OceanPart->Bind(Ocean, Palette);
    OceanPart->RegisterComponent();
}

void AIsleDirector::SetupView()
{
    float Hour=16.4f, East=-412.46f, South=887.1f, Height=4.78f, Heading=31.8f, Pitch=1.7f, Fov=73.f;
    const auto* Args = FCommandLine::Get();
#if !UE_BUILD_SHIPPING
    FParse::Value(Args,TEXT("EqShot="), Shot);
    FParse::Value(Args,TEXT("EqStrip="), StripCount);
    FParse::Value(Args,TEXT("EqFirst="), StripStart);
    FParse::Value(Args,TEXT("EqStep="), StripInterval);
    StripCount=FMath::Clamp(StripCount,0,1800);
    StripStart=FMath::Clamp(StripStart,16,3000);
    StripInterval=FMath::Clamp(StripInterval,1,120);
    FParse::Value(Args,TEXT("EqEast="), East);
    FParse::Value(Args,TEXT("EqSouth="), South);
    FParse::Value(Args,TEXT("EqHeight="), Height);
    FParse::Value(Args,TEXT("EqHeading="), Heading);
    FParse::Value(Args,TEXT("EqPitch="), Pitch);
    FParse::Value(Args,TEXT("EqFov="), Fov);
    FParse::Value(Args,TEXT("EqHour="), Hour);
    FParse::Value(Args,TEXT("EqWet="), SkyState.G);
    FParse::Value(Args,TEXT("EqRain="), SkyState.B);
    FParse::Value(Args,TEXT("EqQuality="), Level);
#endif
    Target = FVector(-double(South)*100.,double(East)*100.,double(Height)*100.);
    Lens = GetWorld()->SpawnActor<ACameraActor>(Target,FRotator(Pitch,Heading,0));
    auto* Cam = Lens->GetCameraComponent();
    Cam->bConstrainAspectRatio = false;
    Cam->SetFieldOfView(Fov);
    auto& FX = Cam->PostProcessSettings;
    FX.bOverride_AutoExposureMethod = 1;
    FX.AutoExposureMethod = AEM_Manual;
    FX.bOverride_AutoExposureApplyPhysicalCameraExposure = 1;
    FX.AutoExposureApplyPhysicalCameraExposure = false;
    FX.bOverride_AutoExposureBias = 1;
    FX.AutoExposureBias = .63f;
    FX.bOverride_IndirectLightingIntensity = 1;
    FX.IndirectLightingIntensity = 1.73f;
    FX.bOverride_VignetteIntensity = 1;
    FX.VignetteIntensity = .27f;
    FX.bOverride_BloomIntensity = 1;
    FX.BloomIntensity = .54f;
    FX.bOverride_MotionBlurAmount = 1;
    FX.MotionBlurAmount = 0;
    InitMonsoon();
    const float Phase=(Hour-7.08f)*UE_PI/12.f;
    float Elev=FMath::RadiansToDegrees(FMath::Asin(.97f*FMath::Sin(Phase)));
    float Az=FMath::RadiansToDegrees(FMath::Atan2(FMath::Cos(Phase),-.224f));
    float Cover=.29f,Haze=.165f,Flash=0.f;
#if !UE_BUILD_SHIPPING
    FParse::Value(Args,TEXT("EqAlt="),Elev);
    FParse::Value(Args,TEXT("EqAzimuth="),Az);
    FParse::Value(Args,TEXT("EqCloud="),Cover);
    FParse::Value(Args,TEXT("EqHaze="),Haze);
    FParse::Value(Args,TEXT("EqFlash="),Flash);
#endif
    SkyClock=Hour;
    SetDaylight(Elev,Az,Cover,Haze,Flash);
    if (auto* PC = GetWorld()->GetFirstPlayerController())
    {
        PC->bAutoManageActiveCameraTarget = false;
        PC->SetViewTarget(Lens);
        PC->SetInputMode(FInputModeGameOnly());
        PC->bShowMouseCursor = false;
    }
}

void AIsleDirector::BeginPlay()
{
    Super::BeginPlay();
    Started = LastFrame = FPlatformTime::Seconds();
    // SetupView sets the first weather and visibility parameters on the
    // dynamic palette, including the user's initial quality level.
    InstallCityMaterials();
    SetupView();
#if !UE_BUILD_SHIPPING
    int32 Model=INDEX_NONE;
    const TCHAR* Cmd=FCommandLine::Get();
    if (FParse::Value(Cmd,TEXT("EqPortrait="),Model))
    {
        const FRotator View=Lens->GetActorRotation();
        float Angle=0, Tilt=0, Blink=0, Mouth=0, Smile=0, Focus=0, LookX=0, LookY=0, Fill=6.5f;
        float Range=85.f, Eye=10.6f;
        FParse::Value(Cmd,TEXT("EqAngle="),Angle);
        FParse::Value(Cmd,TEXT("EqTilt="),Tilt);
        FParse::Value(Cmd,TEXT("EqBlink="),Blink);
        FParse::Value(Cmd,TEXT("EqMouth="),Mouth);
        FParse::Value(Cmd,TEXT("EqSmile="),Smile);
        FParse::Value(Cmd,TEXT("EqFocus="),Focus);
        FParse::Value(Cmd,TEXT("EqLookX="),LookX);
        FParse::Value(Cmd,TEXT("EqLookY="),LookY);
        FParse::Value(Cmd,TEXT("EqFill="),Fill);
        FParse::Value(Cmd,TEXT("EqRange="),Range);
        FParse::Value(Cmd,TEXT("EqEye="),Eye);
        const FVector Aim=Target+View.Vector()*Range;
        const FRotator Stance(Tilt,View.Yaw+180.+Angle,0);
        const FVector Offset=Stance.RotateVector(FVector(1.6,0,157.4+Eye));
        auto* Actor=GetWorld()->SpawnActor<ACastMember>(Aim-Offset,Stance);
        TestFigure=Actor;
        FParse::Value(Cmd,TEXT("EqGallery="),Gallery);
        PrintStem=FPaths::ChangeExtension(Shot,TEXT(""));
        if (Actor->Choose(Model,SkyState))
            Actor->Expression(Blink,Mouth,Smile,Focus,FVector2D(LookX,LookY));
        auto& FX=Lens->GetCameraComponent()->PostProcessSettings;
        FX.bOverride_DepthOfFieldFocalDistance=1;
        FX.DepthOfFieldFocalDistance=Range-9.f;
        FX.bOverride_DepthOfFieldFstop=1;
        FX.DepthOfFieldFstop=2.6f;
        if (Fill>0)
        {
            auto* Softbox=NewObject<URectLightComponent>(this);
            Softbox->SetMobility(EComponentMobility::Movable);
            Softbox->SetIntensityUnits(ELightUnits::Lumens);
            Softbox->SetSourceWidth(78.f);
            Softbox->SetSourceHeight(52.f);
            Softbox->SetCastShadows(false);
            Softbox->SetIntensity(Fill);
            Softbox->SetAttenuationRadius(235.f);
            const FVector Loc=Target+View.RotateVector(FVector(18.,-37.,32.));
            Softbox->SetWorldLocationAndRotation(Loc,(Aim-Loc).Rotation());
            Softbox->RegisterComponent();
        }
    }
#endif
    InitWater();
    Transit=MakeShared<FIslandTransit>();
    if(!Transit->Load())
    {
        UE_LOG(LogEquator,Error,TEXT("Unable to load local transit"));
        Transit.Reset();
    }
    Waterfront=MakeShared<FPromenade>();
    if(!Waterfront->Start(this,Palette))
    {
        UE_LOG(LogEquator,Error,TEXT("Missing or invalid waterfront"));
        Waterfront.Reset();
    }
    else if(auto* Fountain=Cast<UMaterialInstanceDynamic>(Palette[int32(ESurface::Nozzle)]))
        Fountain->SetVectorParameterValue(TEXT("SkyState"),SkyState);
#if !UE_BUILD_SHIPPING
    FParse::Value(FCommandLine::Get(),TEXT("EqWharf="),WharfSeconds);
#endif
    Atlas = MakeShared<FIsleAtlas>();
    Atlas->Init(this);
    Canopy=MakeShared<FCanopy>();
    Canopy->Start(this,*Atlas,Palette[int32(ESurface::Leaves)]);
    Canopy->Weather(SkyState);
    Verge=MakeShared<FVerge>();
    Verge->Start(this,*Atlas,Palette[int32(ESurface::Leaves)]);
    Verge->Weather(SkyState);
    Meadow=MakeShared<FMeadow>();
    Meadow->Start(this,*Atlas,Palette[int32(ESurface::Leaves)]);
#if !UE_BUILD_SHIPPING
    bReplay=FParse::Value(FCommandLine::Get(),TEXT("EqReplay="),Replay);
    bPreviewArrival=bReplay && FParse::Param(FCommandLine::Get(),TEXT("EqArrival"));
    bReplayArrival=bReplay && FParse::Param(FCommandLine::Get(),TEXT("EqJourney"));
    bShowTestUI=FParse::Param(FCommandLine::Get(),TEXT("EqHud")) || (Replay>=100 && Replay<180) || (Replay>=210 && Replay<260);
    if (bReplay && StripCount==0 && !Shot.IsEmpty())
    {
        int32 Value=0;
        if (FParse::Value(FCommandLine::Get(),TEXT("EqTrace="),Value))
            SampleGoal=FMath::Clamp(Value,90,9600);
    }
    bFixedPlayback=bReplay && !SampleGoal && !FParse::Param(FCommandLine::Get(),TEXT("EqRealtime"));
    if (bFixedPlayback && !Shot.IsEmpty() && StripCount>0 && FParse::Param(FCommandLine::Get(),TEXT("EqRaw")))
        RawStrip=MakeShared<FStripCapture>();
    bPrimeStrip=bFixedPlayback && !Shot.IsEmpty() && StripCount>0 &&
        FParse::Param(FCommandLine::Get(),TEXT("EqPrime"));
#endif
    Particles=MakeShared<FStreetFX>();
    if (!Particles->Start(this)) Problem=TEXT("Unable to load the street lighting rig");
    if (Shot.IsEmpty() || bReplay)
    {
        Fleet=MakeShared<FStreetFleet>();
        if (!Fleet->Start(this)) Problem=TEXT("Unable to load vehicle library");
        Wildlife=MakeShared<FStreetWildlife>();
        People=MakeShared<FStreetPeople>();
        if (!People->Start(this)) Problem=TEXT("Unable to load street clothing");
        Indoor=MakeShared<FStreetInterior>();
        if (!Indoor->Start(this)) Problem=TEXT("Unable to load interior finishes");
        Contact=MakeShared<FFootprints>();
        if (!Contact->Start(this)) Problem=TEXT("Unable to load contact material");
        SetPieces=MakeShared<FSetDressing>();
        FrameClock=MakeShared<FStreetTiming>();
        bool bTrack=false;
#if !UE_BUILD_SHIPPING
        bTrack=bFixedPlayback && !Shot.IsEmpty() && FParse::Param(FCommandLine::Get(),TEXT("EqTrack"));
#endif
        if(bTrack || !FParse::Param(FCommandLine::Get(),TEXT("NoSound")))
        {
            StreetSound=NewObject<UStreetSound>(this);
            if(!StreetSound->Open(bTrack))
            {
                UE_LOG(LogEquator,Warning,TEXT("Foley bank unavailable"));
                StreetSound=nullptr;
            }
        }
        Simulation=MakeShared<FSimLink>();
        if (!Simulation->Start(bReplay)) Problem=Simulation->Failure;
        if (auto* PC=GetWorld()->GetFirstPlayerController()) AddTickPrerequisiteActor(PC);
    }
}

void AIsleDirector::WarmStreet()
{
    // Wait until the initial camera and cast own their priority assets.
    // Then warm the small shared library in the background. Crossing a
    // distance boundary must not synchronously read a new outfit or face.
    bStreetRequested=true;
#if !UE_BUILD_SHIPPING
    if(FParse::Param(FCommandLine::Get(),TEXT("EqCold")))return;
#endif
    TArray<FSoftObjectPath> Paths;
    auto Add=[&Paths](const TCHAR* Type,const FString& Model)
    {
        const FString Asset=FString::Printf(TEXT("/Game/Generated/%s/%s.%s"),Type,*Model,*Model);
        FSoftObjectPath Candidate(Asset);
        if (!Candidate.ResolveObject()) Paths.Add(MoveTemp(Candidate));
    };
    for (int32 K=0;K<16;++K)
    {
        Add(TEXT("Cast"),FString::Printf(TEXT("SK_Walker%d"),K+32));
        Add(TEXT("Cast"),FString::Printf(TEXT("SK_Neighbour%d"),K));
    }
    for(int32 K=0;K<32;K++)Add(TEXT("Cast"),FString::Printf(TEXT("SK_Walker%d"),K));
    for(int32 K=0;K<16;K++)Add(TEXT("Prop"),FString::Printf(TEXT("SM_Cameo%d"),K));
    for(int32 K=0;K<4;K++)Add(TEXT("Faces"),FString::Printf(TEXT("T_Sheet%d"),K));
    for(int32 K=0;K<18;K++)
        if(K<9 || K>=14)Add(TEXT("Prop"),FString::Printf(TEXT("SM_Cab%d"),K));
    Add(TEXT("Cast"),TEXT("SK_Officer"));
    Add(TEXT("Cast"),TEXT("SK_Ride2"));
    Add(TEXT("Cast"),TEXT("SK_Ride11"));
    Add(TEXT("Prop"),TEXT("SM_KiteHelmet"));
    Add(TEXT("Prop"),TEXT("SM_Mobile"));
    Add(TEXT("Prop"),TEXT("SM_Canopy"));
    UE_LOG(LogEquator,Display,TEXT("Street streaming %d shared models"),Paths.Num());
    if(!Paths.IsEmpty())StreetResources=UAssetManager::GetStreamableManager().RequestAsyncLoad(MoveTemp(Paths));
}

void AIsleDirector::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if (!Atlas) return;
#if !UE_BUILD_SHIPPING
    if (SampleGoal) { GameTickStart=FPlatformTime::Seconds(); CrowdTime=FleetTime=0; }
#endif
    if (Simulation) StreetTick(DeltaSeconds);
#if !UE_BUILD_SHIPPING
    else if(Particles && PrintStem.IsEmpty() && Lens)
    {
        // Free survey cameras use the same lamp selection, bloom and
        // precipitation as a player standing at this position.
        FSimFrame Survey;
        Survey.Data=MakeShared<FJsonObject>();
        Survey.Data->SetNumberField(TEXT("elapsed"),WharfSeconds);
        Survey.Data->SetNumberField(TEXT("cars"),0);
        Survey.Data->SetArrayField(TEXT("flashes"),{});
        Survey.Stream.SetNumZeroed(195);
        Particles->Update(Survey,Lens->GetActorLocation(),Lens->GetActorRotation(),SkyState,false,false,FTransform::Identity,{});
    }
#endif
#if !UE_BUILD_SHIPPING
    if (SampleGoal) ActorsDone=FPlatformTime::Seconds();
#endif
    Atlas->Update(Target, Level, Palette);
#if !UE_BUILD_SHIPPING
    // A fixed-step take can start from a cold disk. Hold the simulation at
    // the first populated pose until all tiles in its initial plan arrive.
    // Allow ordinary streaming for every subsequent movement and camera cut.
    if (bPrimeStrip && Steps>=3 && Current && Problem.IsEmpty())
    {
        const double Elapsed=FPlatformTime::Seconds()-Started;
        if (Atlas->Errors || Elapsed>104.)
            Problem=TEXT("Unable to prime the initial strip location");
        else if (!Atlas->Waiting() && Atlas->Attached())
        {
            bPrimeStrip=false;
            UE_LOG(LogEquator,Display,TEXT("STUDIO primed %d cells at step %d in %.2fs"),Atlas->Attached(),Steps,Elapsed);
        }
    }
#endif
    if(Arrival.Visible())
    {
        const FIntPoint Progress=Arrival.Blocking()?Atlas->NearProgress():FIntPoint(0,0);
        Arrival.Step(FPlatformTime::Seconds(),Progress.X,Progress.Y,Atlas->Ready());
    }
    Meadow->Update(Target,Level,SkyState.G);
#if !UE_BUILD_SHIPPING
    if (SampleGoal) AtlasDone=FPlatformTime::Seconds();
#endif
#if !UE_BUILD_SHIPPING
    if(!bPrimeStrip || Steps<3)
#endif
    {
        if(!bPause)WharfSeconds+=bFixedPlayback?1./60.:DeltaSeconds;
    }
    // Use the exact clock which decides whether a driver stops at the
    // line. Unlike material time this is frozen during map and wardrobe.
    if (auto* Lamps=Cast<UMaterialInstanceDynamic>(Palette[int32(ESurface::City)]))
    {
        const double RoadClock=Current && Current->Data?Current->Data->GetNumberField(TEXT("elapsed")):WharfSeconds;
        Lamps->SetScalarParameterValue(TEXT("SignalTime"),float(FMath::Fmod(RoadClock,46.)));
    }
    if (auto* Water=Cast<UMaterialInstanceDynamic>(Palette[int32(ESurface::Sea)]))
    {
        const FVector Eye=Lens?Lens->GetActorLocation():Target;
        // In centimetres, the same coordinate frame as the local ocean.
        const double X=FMath::GridSnap(Eye.X,EquatorTide::Spacing);
        const double Y=FMath::GridSnap(Eye.Y,EquatorTide::Spacing);
        Water->SetVectorParameterValue(TEXT("SeaAnchor"),FLinearColor(float(X),float(Y),float(WharfSeconds)));
    }
    if(auto* Sheet=Cast<UMaterialInstanceDynamic>(Palette[int32(ESurface::Glass)]))
    {
        double Strength=0.;
        if(Current&&Current->Data) Current->Data->TryGetNumberField(TEXT("swimmer"),Strength);
        Sheet->SetVectorParameterValue(TEXT("PoolGuest"),
            FLinearColor(float(Target.Y*.01),float(-Target.X*.01),float(Strength),float(Target.Z*.01)));
        const TArray<TSharedPtr<FJsonValue>>* Race=nullptr;
        if(Current&&Current->Data)Current->Data->TryGetArrayField(TEXT("wakes"),Race);
        static const FName Lanes[]={TEXT("LaneA"),TEXT("LaneB"),TEXT("LaneC"),TEXT("LaneD"),TEXT("LaneE"),TEXT("LaneF")};
        for(int32 J=0;J<6;++J)
        {
            FLinearColor Motion=FLinearColor::Transparent;
            if(Race && Race->Num()==18)
            {
                const auto At=[Race,J](int32 K){return float((*Race)[3*J+K]->AsNumber());};
                Motion=FLinearColor(At(0),At(1),At(2),0);
            }
            Sheet->SetVectorParameterValue(Lanes[J],Motion);
        }
    }
    if(Waterfront) Waterfront->Step(Target,Palette,WharfSeconds,SkyClock,Level);
    if(Transit) Transit->Frame(this,Target,Palette,WharfSeconds,SkyClock,Level);
    if(!bStreetRequested && Simulation && Steps>=2 && Problem.IsEmpty())WarmStreet();
    StudioTick();
}

void AIsleDirector::EndPlay(const EEndPlayReason::Type Reason)
{
#if !UE_BUILD_SHIPPING
    CloseStrip();
#endif
    if (StreetSound) StreetSound->Close();
    if (Simulation) Simulation->Finish();
    FrameClock.Reset();
    Simulation.Reset();
    if (Indoor) Indoor->Reset();
    Indoor.Reset();
    SetPieces.Reset();
    Transit.Reset();
    Waterfront.Reset();
    Particles.Reset();
    Contact.Reset();
    for(auto& Visitor:Guests) if(IsValid(Visitor))Visitor->Destroy();
    Guests.Reset();
    StreetResources.Reset();
    Wildlife.Reset();
    People.Reset();
    Fleet.Reset();
    Current.Reset();
    if (Atlas) Atlas->Close();
    Atlas.Reset();
    Canopy.Reset();
    Verge.Reset();
    Meadow.Reset();
    Super::EndPlay(Reason);
}

#if !UE_BUILD_SHIPPING
void AIsleDirector::AppendStrip(int32 Width,int32 Height,const TArray<FColor>& Pixels)
{
    if (!RawStrip || !RawStrip->Sink ||
        !RawStrip->Layout.Append(*RawStrip->Sink,StripIndex-1,Width,Height,Pixels))
        Problem=TEXT("Invalid or incomplete BGRA frame");
}

void AIsleDirector::CloseStrip()
{
    if (!RawStrip) return;
    if (RawStrip->Handle.IsValid())
        UGameViewportClient::OnScreenshotCaptured().Remove(RawStrip->Handle);
    if (RawStrip->Sink && !RawStrip->Sink->Close())
        Problem=TEXT("Cannot finish BGRA strip");
    RawStrip.Reset();
}
#endif

void AIsleDirector::StudioTick()
{
#if !UE_BUILD_SHIPPING
    ++Frames;
    if (Shot.IsEmpty()) return;
    const double Now=FPlatformTime::Seconds();
    const double MS = (Now-LastFrame)*1000.;
    LastFrame=Now;
    if (Frames%60==0 || Frames==1)
    {
        UE_LOG(LogEquator,Display,TEXT("STUDIO frame=%d time=%.2f cells=%d waiting=%d errors=%d tri=%lld buffers=%lld MB"),
            Frames,Now-Started,Atlas->Attached(),Atlas->Waiting(),Atlas->Errors,Atlas->Triangles,Atlas->GeometryBytes/1048576);
    }
    if (Now-Started>240.)
    {
        UE_LOG(LogEquator,Error,TEXT("STUDIO timed out before image could be written"));
        FPlatformMisc::RequestExitWithStatus(false,11);
        return;
    }
    if (RawStrip && RawStrip->Layout.Count!=StripIndex && Problem.IsEmpty())
        Problem=TEXT("Expected one viewport capture per strip step");
    if (RawStrip && StripIndex>=StripCount)
    {
        const FStripLayout& L=RawStrip->Layout;
        UE_LOG(LogEquator,Display,TEXT("STUDIO BGRA %d x %d frames=%d"),L.Width,L.Height,L.Count);
        CloseStrip();
    }
    if (bReplay && !Problem.IsEmpty())
    {
        UE_LOG(LogEquator,Error,TEXT("SIMULATION: %s"),*Problem);
        FPlatformMisc::RequestExitWithStatus(false,14);
        return;
    }
    if (bReplay && StripIndex<StripCount && Steps>=StripStart+StripInterval*StripIndex)
    {
        const FString Seq=FString::Printf(TEXT("%s_%04d.png"),*FPaths::ChangeExtension(Shot,TEXT("")),StripIndex);
        if (RawStrip && StripIndex==0)
        {
            const FString Path=FPaths::ChangeExtension(Shot,TEXT("bgra"));
            auto& Listener=UGameViewportClient::OnScreenshotCaptured();
            if (Listener.IsBound())
            {
                Problem=TEXT("Another viewport capture is already active");
                return;
            }
            RawStrip->Sink.Reset(IFileManager::Get().CreateFileWriter(*Path,FILEWRITE_NoReplaceExisting));
            if (!RawStrip->Sink)
            {
                Problem=TEXT("Cannot create a new BGRA file");
                return;
            }
            RawStrip->Handle=Listener.AddUObject(this,&AIsleDirector::AppendStrip);
        }
        FScreenshotRequest::RequestScreenshot(Seq,false,false);
        if (!RawStrip)
            UE_LOG(LogEquator,Display,TEXT("STUDIO sequence %d @ %d -> %s"),StripIndex,Steps,*Seq);
        ++StripIndex;
        return;
    }
    const bool bStripDone=bReplay && ((StripCount>0 && StripIndex>=StripCount) || SampleCount>0);
    if (!bStripDone && ((bReplay && Steps<16) || (Fleet && !Fleet->Ready()) || (People && !People->Ready()) || (Wildlife && !Wildlife->Ready()) || Atlas->Waiting() || !Atlas->Ready())) { Settled = 0; Costs.Reset(); return; }
#if WITH_EDITOR
    // Editor texture encodes may continue long after geometry has streamed.
    // A white checker at this point is the engine proxy, not an asphalt map.
    if (FAssetCompilingManager::Get().GetNumRemainingAssets())
    {
        if (Frames%300==0) UE_LOG(LogEquator,Display,TEXT("STUDIO waiting on %d assets"), FAssetCompilingManager::Get().GetNumRemainingAssets());
        Settled = 0;
        Costs.Reset();
        return;
    }
#endif
    ACastMember* Probe=Hero?Hero.Get():TestFigure.Get();
    if (Probe && Frames%90==0)
    {
        UE_LOG(LogEquator,Display,TEXT("STUDIO pose root=%s crown=%s hidden=%d skin=%d,%d shown=%d,%d pso=%d,%d pending=%u"),
            *Probe->GetActorTransform().ToString(),*Probe->Body->GetSocketLocation(TEXT("crown")).ToString(),Probe->IsHidden(),
            Probe->Body->GetSceneProxy()!=nullptr,Probe->Face->GetSceneProxy()!=nullptr,
            Probe->Body->WasRecentlyRendered(.4f),Probe->Face->WasRecentlyRendered(.4f),
            Probe->Body->IsPSOPrecaching(),Probe->Face->IsPSOPrecaching(),FShaderPipelineCache::NumPrecompilesRemaining());
    }
    if (!SampleCount && Probe && !Probe->IsHidden() && !bSnapped &&
        (Probe->Body->IsPSOPrecaching() || !Probe->Body->GetSceneProxy() ||
        (Probe->Face->IsVisible() && (Probe->Face->IsPSOPrecaching() || !Probe->Face->GetSceneProxy()))))
    {
        Settled=0;
        Costs.Reset();
        return;
    }
    ++Settled;
    if (SampleGoal && !bSnapped)
    {
        if(!SampleCount)
        {
            if(Settled<65)return;
            SampleStart=Submitted;
            SampleCount=1;
            Costs.Reset(SampleGoal);
            TraceLog.Reserve(160*SampleGoal);
            TraceLog=TEXT("frame,step,time,ms,gpu,actors,fleet,crowd,atlas,other,sim,rtt,fills,actorsNear,actorsTotal,cars,queued,cells,meshMB,x,y,z,errors,ratio\n");
            return;
        }
        const auto& Meta=*Current->Data;
        const double GPUMS=FPlatformTime::ToMilliseconds64(RHIGetGPUFrameCycles());
        FDynamicResolutionStateInfos Scale;
        GEngine->GetDynamicResolutionCurrentStateInfos(Scale);
        const float Ratio=Scale.Status==EDynamicResolutionStatus::Enabled?
            Scale.ResolutionFractionApproximations[GDynamicPrimaryResolutionFraction]*100.f:0.f;
        const double SimMS=Meta.GetArrayField(TEXT("metrics"))[4]->AsNumber();
        TraceLog+=FString::Printf(TEXT("%d,%d,%.4f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%d,%d,%d,%d,%d,%d,%lld,%.1f,%.1f,%.1f,%d,%.2f\n"),
            SampleCount,Steps,Submitted-SampleStart,MS,GPUMS,(ActorsDone-GameTickStart)*1000.,FleetTime,CrowdTime,
            (AtlasDone-ActorsDone)*1000.,(Now-AtlasDone)*1000.,SimMS,StepMS,FrameClock?FrameClock->Filled:0,
            Meta.GetIntegerField(TEXT("close")),Meta.GetIntegerField(TEXT("people")),Meta.GetIntegerField(TEXT("cars")),
            Atlas->Waiting(),Atlas->Attached(),Atlas->GeometryBytes/1048576,Target.X,Target.Y,Target.Z,Atlas->Errors,Ratio);
        if(SampleCount<SampleGoal){Costs.Add(MS);++SampleCount;return;}
        const FString Path=FPaths::ChangeExtension(Shot,TEXT("csv"));
        if(!FFileHelper::SaveStringToFile(TraceLog,*Path,FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM))
            UE_LOG(LogEquator,Error,TEXT("No frame trace %s"),*Path);
        Settled=90;
    }
    if (Settled>20 && !bSnapped) Costs.Add(MS);
    if (!bSnapped && Settled>=90 && (!bReplay || StripIndex>=StripCount))
    {
        Costs.Sort();
        if (auto* PC = GetWorld()->GetFirstPlayerController())
        {
            FVector P; FRotator R;
            PC->GetPlayerViewPoint(P,R);
            TArray<UQuayMesh*> Parts;
            GetComponents<UQuayMesh>(Parts);
            int32 Count=0, Recent=0;
            for (const auto* Part : Parts)
            {
                if (Part->GetSceneProxy()!=nullptr) ++Count;
                if (Part->WasRecentlyRendered(.4f)) ++Recent;
            }
            UE_LOG(LogEquator,Display,TEXT("TRACE lens %s %s parts=%d proxies=%d visible=%d"), *P.ToString(), *R.ToString(),Parts.Num(),Count,Recent);
        }
        UE_LOG(LogEquator,Display,TEXT("STUDIO trees=%d fittings=%d turf=%d roots=%d steps=%d skips=%d rtt=%.2f fills=%d"),Canopy->Count,Verge->Count,Meadow->Plots,Meadow->VisibleRoots,Steps,Skips,StepMS,FrameClock?FrameClock->Filled:0);
        UE_LOG(LogEquator,Display,TEXT("STUDIO capture %s | median=%.2f ms p95=%.2f ms time=%.1fs tris=%lld cells=%d errors=%d"),
            *Shot,Costs[Costs.Num()/2],Costs[Costs.Num()*95/100],Now-Started,Atlas->Triangles,Atlas->Attached(),Atlas->Errors);
        FScreenshotRequest::RequestScreenshot(Shot,false,false);
        bSnapped=true;
    }
    else if (bSnapped && Settled>97 && FPaths::FileExists(Shot))
    {
        UE_LOG(LogEquator,Display,TEXT("STUDIO frame saved"));
        if (TestFigure.IsValid() && (Gallery==1 || Gallery==2 || Gallery==3))
        {
            const int32 Max=Gallery==1?4:Gallery==2?7:3;
            if (++Plate<=Max)
            {
                ACastMember* Subject=TestFigure.Get();
                const int32 Id=Gallery==1?Subject->Subject:Gallery==2?Plate/2:Plate;
                if (Subject->Subject!=Id) Subject->Choose(Id,SkyState);
                float Yaw=0, Pitch=0, Blink=0, Open=0, Smile=0, LookX=0;
                if (Gallery==1)
                {
                    if (Plate==1) { Yaw=32; Smile=.52f; LookX=-1.6f; }
                    if (Plate==2) { Yaw=-69; Pitch=3; }
                    if (Plate==3) { Yaw=9; Blink=1; }
                    if (Plate==4) { Yaw=-12; Blink=.4f; Open=.81f; Smile=.28f; }
                }
                else if (Gallery==2 && Plate%2) { Yaw=Plate%4==1?41:-41; Smile=.46f; }
                const FRotator View=Lens->GetActorRotation();
                const FVector Centre=Subject->GetActorTransform().TransformPosition(FVector(1.6,0,167.85));
                const FRotator Facing(Pitch,View.Yaw+180.+Yaw,0);
                Subject->SetActorLocationAndRotation(Centre-Facing.RotateVector(FVector(1.6,0,167.85)),Facing);
                Subject->Expression(Blink,Open,Smile,0,FVector2D(LookX,0));
                Shot=FString::Printf(TEXT("%s_%d.png"),*PrintStem,Plate);
                bSnapped=false;
                Settled=0;
                Costs.Reset();
                return;
            }
        }
        Shot.Reset();
        FPlatformMisc::RequestExitWithStatus(false, Atlas->Errors ? 12 : 0);
    }
#endif
}


void AIsleDirector::SetPortrait(bool bEnabled,FVector At,const FVector& Eye,float Distance,float Stop)
{
    auto& FX=Lens->GetCameraComponent()->PostProcessSettings;
    if(!bEnabled)
    {
        if(KeyLight&&KeyLight->IsVisible())
        {
            KeyLight->SetVisibility(false);
            RimLight->SetVisibility(false);
            FX.bOverride_DepthOfFieldFocalDistance=false;
            FX.bOverride_DepthOfFieldFstop=false;
            FX.bOverride_DepthOfFieldSensorWidth=false;
        }
        return;
    }
    auto MakeLight=[this](float Size,float Power,FLinearColor Dye)
    {
        auto* Light=NewObject<URectLightComponent>(this);
        Light->SetMobility(EComponentMobility::Movable);
        Light->SetIntensityUnits(ELightUnits::Lumens);
        Light->SetSourceWidth(Size);
        Light->SetSourceHeight(Size*.731f);
        Light->SetCastShadows(false);
        Light->SetIntensity(Power);
        Light->SetLightColor(Dye);
        Light->SetAttenuationRadius(275.f);
        Light->SetSpecularScale(.354f);
        Light->RegisterComponent();
        return Light;
    };
    if(!KeyLight)
    {
        KeyLight=MakeLight(108.f,7.38f,FLinearColor(1.f,.845f,.755f));
        KeyLight->SetCastShadows(true);
        KeyLight->SetCastDeepShadow(true);
        RimLight=MakeLight(53.f,6.07f,FLinearColor(.44f,.77f,1.f));
    }
    const FVector Front=(Eye-At).GetSafeNormal2D();
    const FVector Side(-Front.Y,Front.X,0.);
    const FVector Key=At+Front*107.+Side*55.+FVector(0,0,37.);
    const FVector Rim=At-Front*64.-Side*91.+FVector(0,0,51.);
    KeyLight->SetWorldLocationAndRotation(Key,(At-Key).Rotation());
    RimLight->SetWorldLocationAndRotation(Rim,(At-Rim).Rotation());
    if(!KeyLight->IsVisible())
    {
        KeyLight->SetVisibility(true);
        RimLight->SetVisibility(true);
    }
    FX.bOverride_DepthOfFieldSensorWidth=true;
    FX.DepthOfFieldSensorWidth=41.f;
    FX.bOverride_DepthOfFieldFocalDistance=true;
    FX.DepthOfFieldFocalDistance=Distance;
    FX.bOverride_DepthOfFieldFstop=true;
    FX.DepthOfFieldFstop=Stop;
}


void AIsleDirector::StreetBounce(bool bOn,const FVector& Focus,const FVector& Look)
{
    // Model the broad pool of reflected daylight under the bridges.
    // A second channel confines it to people, apart from the road and
    // storefront reflections. Keep unlit rainy nights noticeably dark.
    if (!bOn || Level==0)
    {
        if (BounceLight && BounceLight->IsVisible()) BounceLight->SetVisibility(false);
        if (EdgeLight && EdgeLight->IsVisible()) EdgeLight->SetVisibility(false);
        return;
    }
    if (!BounceLight)
    {
        BounceLight=NewObject<URectLightComponent>(this);
        BounceLight->SetMobility(EComponentMobility::Movable);
        BounceLight->SetLightingChannels(false,true,false);
        BounceLight->SetIntensityUnits(ELightUnits::Lumens);
        BounceLight->SetSourceWidth(236.f);
        BounceLight->SetSourceHeight(172.f);
        BounceLight->SetCastShadows(false);
        BounceLight->SetVolumetricScatteringIntensity(0.f);
        BounceLight->SetSpecularScale(.163f);
        BounceLight->SetAttenuationRadius(431.f);
        BounceLight->RegisterComponent();
    }
    const FVector Out=-Look.GetSafeNormal2D();
    const FVector Lateral(-Out.Y,Out.X,0.);
    const FVector Source=Focus+Out*161.+Lateral*68.+FVector(0,0,59.-43.*SkyState.R);
    BounceLight->SetWorldLocationAndRotation(Source,(Focus-Source).Rotation());
    const float Day=1.f-SkyState.R;
    BounceLight->SetIntensity(14.02f+SkyState.R*2.54f+SkyState.B*3.37f);
    BounceLight->SetLightColor(FLinearColor(.812f+.188f*Day,.851f+.077f*Day,1.f-.134f*Day));
    if (!BounceLight->IsVisible()) BounceLight->SetVisibility(true);
    // Reflected shop lighting along the opposite temple. Keep cars and
    // architecture on channel zero, especially polished shop windows.
    const float Weight=Level<2?0.f:FMath::SmoothStep(.032f,.862f,SkyState.R+SkyState.B*.522f);
    if (Weight>.005f)
    {
        if (!EdgeLight)
        {
            EdgeLight=NewObject<URectLightComponent>(this);
            EdgeLight->SetMobility(EComponentMobility::Movable);
            EdgeLight->SetLightingChannels(false,true,false);
            EdgeLight->SetIntensityUnits(ELightUnits::Lumens);
            EdgeLight->SetSourceWidth(81.f);
            EdgeLight->SetSourceHeight(181.f);
            EdgeLight->SetCastShadows(false);
            EdgeLight->SetVolumetricScatteringIntensity(0.f);
            EdgeLight->SetSpecularScale(.31f);
            EdgeLight->SetAttenuationRadius(359.f);
            EdgeLight->RegisterComponent();
        }
        const FVector Opposite=Focus-Out*68.-Lateral*139.+FVector(0.,0.,58.);
        EdgeLight->SetWorldLocationAndRotation(Opposite,(Focus-Opposite).Rotation());
        EdgeLight->SetIntensity(Weight*(7.14f+SkyState.R*14.25f));
        EdgeLight->SetLightColor(FLinearColor(.304f,.691f,1.f));
        if (!EdgeLight->IsVisible()) EdgeLight->SetVisibility(true);
    }
    else if(EdgeLight && EdgeLight->IsVisible())EdgeLight->SetVisibility(false);
}
