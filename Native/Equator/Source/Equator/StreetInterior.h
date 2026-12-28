#pragma once

#include "CoreMinimal.h"
#include "QuayMesh.h"
#include "UObject/StrongObjectPtr.h"

class ULocalLightComponent;
class UMaterialInstanceDynamic;
class FIsleAtlas;
struct FSimFrame;

class FStreetInterior
{
public:
    bool Start(AActor* Host);
    bool Frame(const FSimFrame& State,FIsleAtlas& Atlas,const TArray<TObjectPtr<UMaterialInterface>>& Palette,
               FLinearColor Sky,int32 Quality);
    bool Active() const {return !Key.IsEmpty();}
    void Reset();
private:
    TWeakObjectPtr<AActor> Owner;
    TWeakObjectPtr<UQuayMesh> RoomMesh;
    TWeakObjectPtr<ULocalLightComponent> WindowLight;
    TArray<TWeakObjectPtr<ULocalLightComponent>> Fittings;
    TStrongObjectPtr<UMaterialInstanceDynamic> Interior;
    TStrongObjectPtr<UMaterialInstanceDynamic> Pane;
    FString Key;
    FLinearColor SkyState=FLinearColor::Transparent;
};
