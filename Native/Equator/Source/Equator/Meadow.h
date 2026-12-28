#pragma once
#include "CoreMinimal.h"
#include "QuayMesh.h"
#include "UObject/StrongObjectPtr.h"

class FIsleAtlas;
class UInstancedStaticMeshComponent;
class UStaticMesh;
class UDecalComponent;

// Blades use the exact rise/run of the triangles below. The tree
// projections are separate so they can conform to the raised pavement.
class FMeadow
{
public:
    void Start(AActor* Owner,FIsleAtlas& Atlas,UMaterialInterface* Leaves);
    void Update(FVector Eye,int32 Level,float Wet);
    static bool FrameOf(const FQuayInstance& P,const FVector& Pivot,FTransform& Out);
    static FTransform Projection(const FQuayInstance& P);
    int32 Plots=0;
    int32 VisibleRoots=0;
private:
    TWeakObjectPtr<AActor> Parent;
    TWeakObjectPtr<UMaterialInterface> Green;
    TStrongObjectPtr<UMaterialInterface> Ground;
    TStrongObjectPtr<UStaticMesh> Varieties[4];
    struct FSlice
    {
        TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>,TInlineAllocator<4>> Parts;
        TArray<FQuayInstance> Roots;
        int32 Count=0;
    };
    TMap<int32,FSlice> Active;
    TArray<TWeakObjectPtr<UDecalComponent>> Pool;
    FVector Previous=FVector::ZeroVector;
    int32 Quality=-1;
    float Damp=-1.f;
    bool bMoved=true;
    void Plant(int32 Key,FVector Pivot,const TArray<FQuayInstance>& List);
    void Remove(int32 Key);
};
