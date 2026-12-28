#pragma once

#include "CoreMinimal.h"
#include "UObject/StrongObjectPtr.h"

class FIsleAtlas;
struct FQuayInstance;
class UInstancedStaticMeshComponent;
class UMaterialInstanceDynamic;
class UStaticMesh;

// Three broadleaf families with three mature forms each, plus the palm.
// Instances select LOD independently. Sectors share the source meshes.
class FCanopy
{
public:
    void Start(AActor* City,FIsleAtlas& Atlas,UMaterialInterface* Leaves);
    void Weather(FLinearColor Sky);
    int32 Count=0;
private:
    TWeakObjectPtr<AActor> Parent;
    static constexpr int32 Total=10;
    TStrongObjectPtr<UStaticMesh> Species[Total];
    TStrongObjectPtr<UMaterialInstanceDynamic> Bark;
    TWeakObjectPtr<UMaterialInterface> Green;
    struct FStand
    {
        TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>,TInlineAllocator<Total>> Rows;
        int32 Trees=0;
    };
    TMap<int32,FStand> Planted;
    void Install(int32 Key,const TArray<FQuayInstance>& Trees);
    void Remove(int32 Key);
};
