#pragma once

#include "CoreMinimal.h"
#include "Commandlets/Commandlet.h"
#include "StreetCastCommandlet.generated.h"

UCLASS()
class UStreetCastCommandlet : public UCommandlet
{
    GENERATED_BODY()
public:
    UStreetCastCommandlet();
    virtual int32 Main(const FString& Args) override;
};
