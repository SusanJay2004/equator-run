#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "StreetHUD.generated.h"

class AIsleDirector;
class FStreetCanvas;

UCLASS()
class EQUATOR_API AStreetHUD final : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
    FString Pick(FVector2D Mouse) const;
    FString Delta(FVector2D Pixels) const;
    FString Roll(FVector2D At,bool bZoomIn) const;
    bool IsReady() const;
private:
    TWeakObjectPtr<AIsleDirector> Scene;
    TSharedPtr<FStreetCanvas> Painter;
};
