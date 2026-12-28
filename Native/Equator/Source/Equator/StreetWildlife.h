#pragma once
#include "CoreMinimal.h"
#include "UObject/StrongObjectPtr.h"

class AIsleDirector;
class UPoseableMeshComponent;
class USkeletalMesh;
class UMaterialInterface;
class UMaterialInstanceDynamic;

class FStreetWildlife final
{
public:
    static constexpr int32 MaxAnimals=24;
    static constexpr int32 Stride=12+28*10;
    bool Apply(AIsleDirector* World,TConstArrayView<float> Frames,FLinearColor Sky,bool bCut);
    bool Ready() const;
private:
    struct FSlot
    {
        TWeakObjectPtr<UPoseableMeshComponent> Skin;
        TWeakObjectPtr<UMaterialInstanceDynamic> Dye;
        int32 Species=INDEX_NONE;
    };
    TStrongObjectPtr<UMaterialInterface> Coat;
    TStrongObjectPtr<USkeletalMesh> Species[8];
    FSlot Performers[MaxAnimals];
    int32 Count=0;
};
