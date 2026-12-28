#pragma once
#include "CoreMinimal.h"
#include "Engine/GameViewportClient.h"
#include "StreetViewport.generated.h"

/** Forward OS text only while the map search field has focus. */
UCLASS()
class EQUATOR_API UStreetViewport final : public UGameViewportClient
{
    GENERATED_BODY()
public:
    virtual bool InputChar(FViewport* Viewport,int32 ControllerId,TCHAR Character) override;
    static bool Accept(TCHAR C);
    static FString MapPaste(const FString& Raw);
    bool bSearch=false;
    FString Typed;
};
