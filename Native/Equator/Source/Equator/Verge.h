#pragma once
#include "CoreMinimal.h"
#include "UObject/StrongObjectPtr.h"

class FIsleAtlas;
struct FQuayInstance;
class UInstancedStaticMeshComponent;
class UMaterialInstanceDynamic;
class UStaticMesh;

// These are local detail passes on top of matching solid geometry.
// They cannot change traffic, door clearance or the height of a kerb.
class FVerge
{
public:
    static constexpr int32 Total=12;
    void Start(AActor* World,FIsleAtlas& Atlas,UMaterialInterface* Leaves);
    void Weather(FLinearColor Sky);
    static bool Local(const FQuayInstance& P,const FVector& Origin,FTransform& Out);
    int32 Count=0;
private:
    TWeakObjectPtr<AActor> Parent;
    TStrongObjectPtr<UMaterialInstanceDynamic> Finish;
    TWeakObjectPtr<UMaterialInterface> Green;
    TStrongObjectPtr<UStaticMesh> Meshes[Total];
    struct FBlock
    {
        TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>,TInlineAllocator<Total>> Draws;
        int32 Count=0;
    };
    TMap<int32,FBlock> Blocks;
    void Fill(int32 Key,const FVector& Origin,const TArray<FQuayInstance>& Instances);
    void Clear(int32 Key);
};
