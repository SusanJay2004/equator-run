#include "EquatorMode.h"
#include "Equator.h"
#include "IsleDirector.h"
#include "StreetHUD.h"
#include "Engine/World.h"

AEquatorMode::AEquatorMode()
{
    DefaultPawnClass = nullptr;
    HUDClass = AStreetHUD::StaticClass();
}

void AEquatorMode::StartPlay()
{
    Super::StartPlay();
#if WITH_DEV_AUTOMATION_TESTS
    if (FParse::Param(FCommandLine::Get(),TEXT("EqUnit"))) return;
#endif
    GetWorld()->SpawnActor<AIsleDirector>();
    UE_LOG(LogEquator, Display, TEXT("Singapore | Unreal Engine native client v8.0.0"));
}
