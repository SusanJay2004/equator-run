#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Arrival.h"
#include "IsleDirector.generated.h"

class FIsleAtlas;
class FSimLink;
struct FSimFrame;
class ACastMember;
class ACameraActor;
class UDirectionalLightComponent;
class USkyLightComponent;
class USkyAtmosphereComponent;
class UExponentialHeightFogComponent;

UCLASS(Transient)
class EQUATOR_API AIsleDirector final : public AActor
{
    GENERATED_BODY()
public:
    AIsleDirector();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;

    UPROPERTY(Transient) TObjectPtr<ACameraActor> Lens;
    UPROPERTY(Transient) TObjectPtr<UDirectionalLightComponent> Sun;
    UPROPERTY(Transient) TObjectPtr<UDirectionalLightComponent> Moon;
    UPROPERTY(Transient) TObjectPtr<class UVolumetricCloudComponent> Clouds;
    UPROPERTY(Transient) TObjectPtr<class UMaterialInstanceDynamic> CloudCover;
    UPROPERTY(Transient) TObjectPtr<USkyLightComponent> Skylight;
    UPROPERTY(Transient) TObjectPtr<class UProceduralMeshComponent> Firmament;
    UPROPERTY(Transient) TObjectPtr<class UMaterialInstanceDynamic> StarChart;
    void BuildFirmament();
    void CelestialFrame(const class FJsonObject& Data);
    FVector Selene{0.,0.,-1.};
    float LitFraction=0.f;
    bool bCelestial=false;
    UPROPERTY(Transient) TObjectPtr<USkyAtmosphereComponent> Sky;
    UPROPERTY(Transient) TObjectPtr<UExponentialHeightFogComponent> Mist;
    UPROPERTY(Transient) TArray<TObjectPtr<UMaterialInterface>> Palette;
    TSharedPtr<FIsleAtlas> Atlas;
    TSharedPtr<class FPromenade> Waterfront;
    TSharedPtr<class FIslandTransit> Transit;
    double WharfSeconds=0;
    TSharedPtr<class FCanopy> Canopy;
    TSharedPtr<class FVerge> Verge;
    TSharedPtr<class FMeadow> Meadow;
    FVector Target;
    int32 Level=2;
    UPROPERTY(Transient) TObjectPtr<ACastMember> Hero;
    UPROPERTY(Transient) TArray<TObjectPtr<ACastMember>> Guests;
    bool ApplyGuests(TConstArrayView<float> Poses,double Delta,bool bCut,const FVector& Eye);
    TSharedPtr<FSimLink> Simulation;
    TSharedPtr<class FStreetTiming> FrameClock;
    double Submitted=0.;
    bool bFixedPlayback=false;
    TSharedPtr<class FStreetFleet> Fleet;
    TSharedPtr<class FStreetPeople> People;
    TSharedPtr<class FStreetWildlife> Wildlife;
    TSharedPtr<class FFootprints> Contact;
    TSharedPtr<class FStreetFX> Particles;
    TSharedPtr<class FSetDressing> SetPieces;
    TSharedPtr<class FStreetInterior> Indoor;
    TSharedPtr<FSimFrame,ESPMode::ThreadSafe> Current;
    FString Problem;
    bool bReplay=false;
    int32 Replay=0;
    bool bHud=true;
    bool bShowTestUI=false;
    FEquatorArrival Arrival;
    bool bPreviewArrival=false, bReplayArrival=false;
    bool bCounter=false;
    bool bPause=false;
    bool bShooting=false;
    UPROPERTY(Transient) TObjectPtr<class UStreetSound> StreetSound;
    float MixLevel=.69f;
    float Compensation=0.f, Saturation=1.f;
    int32 SettingsRevision=INDEX_NONE;
    FIntPoint SamplingViewport=FIntPoint::ZeroValue;
    UPROPERTY(Transient) TObjectPtr<class URectLightComponent> KeyLight;
    UPROPERTY(Transient) TObjectPtr<class URectLightComponent> RimLight;
    UPROPERTY(Transient) TObjectPtr<class URectLightComponent> BounceLight;
    UPROPERTY(Transient) TObjectPtr<class URectLightComponent> EdgeLight;
    void SetPortrait(bool bEnabled,FVector At,const FVector& Eye,float Distance,float Stop);
    void StreetBounce(bool bOn,const FVector& Focus,const FVector& Look);
    int32 Steps=0;
    int32 Skips=0;
    float StepMS=0;

private:
    void StreetTick(float Delta);
    bool ApplyFrame(bool bFresh);
    void ReadKeys();
    void Playback();
    void ApplyControls(const class FJsonObject& Data);
    int32 Held=0;
    float AxisX=0.f,AxisY=0.f;
    bool bPointerFree=false,bPressed=false,bDragged=false,bWaitUp=false;
    bool bRequestShot=false;
    int32 ShotId=0;
    int64 TravelFrame=0;
    bool bThroughLens=false;
    FVector2D LastPointer{},ClickAt{};
    double RepeatAt=0.;
    FString Repeat;
    int32 LastWarp=INDEX_NONE;
    float Lag=0.f;
    float DragX=0.f, DragY=0.f, Wheel=0.f;
    float Aspect=16.f/9.f;
    float SkyClock=-50.f;
    float ShadowRange=20200.f;
    TArray<FString> Taps;
    FString LocalInvitation;
    void InstallCityMaterials();
    void InitWater();
    void SetDaylight(float Altitude,float Azimuth,float Cover,float Haze,float Flash);
    void InitMonsoon();
    float SkyCloud=-1.f,SkyHaze=-1.f,SkyFlash=-1.f;
    float SkyAzimuth=0.f,SkyElevation=-200.f;
    int32 WeatherQuality=-1;
    FLinearColor SkyState{0,.28f,0,1};
    void SetupView();
    void StudioTick();
    void WarmStreet();
    bool bStreetRequested=false;
    TSharedPtr<struct FStreamableHandle> StreetResources;
    FString Shot;
    bool bSnapped = false;
    int32 Frames = 0;
    int32 Settled = 0;
    int32 StripStart=0,StripCount=0,StripInterval=0,StripIndex=0;
    TWeakObjectPtr<class ACastMember> TestFigure;
    int32 Gallery=0;
    int32 Plate=0;
    FString PrintStem;
    double Started = 0;
    double LastFrame = 0;
    TArray<double> Costs;
#if !UE_BUILD_SHIPPING
    TSharedPtr<struct FStripCapture> RawStrip;
    bool bPrimeStrip=false;
    void AppendStrip(int32 Width,int32 Height,const TArray<FColor>& Pixels);
    void CloseStrip();
    int32 SampleGoal=0,SampleCount=0;
    double SampleStart=0.,GameTickStart=0.,ActorsDone=0.,AtlasDone=0.;
    double CrowdTime=0.,FleetTime=0.;
    FString TraceLog;
#endif
};
