#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "EquatorMode.generated.h"

UCLASS()
class EQUATOR_API AEquatorMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AEquatorMode();
    virtual void StartPlay() override;
};
