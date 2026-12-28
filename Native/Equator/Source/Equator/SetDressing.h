#pragma once
#include "CoreMinimal.h"
#include "QuayMesh.h"

class FJsonObject;
class UProceduralMeshComponent;
class AIsleDirector;

class FSetDressing
{
public:
    bool Frame(AIsleDirector* Host,const FJsonObject& State,bool bHideOptional);
    bool Lights(AIsleDirector* Host,TConstArrayView<float> Stream,const FRotator& Camera);
    int32 Count() const {return Scenery.Num();}
private:
    TMap<int32,FQuayBuffer> Assets;
    struct FPlaced
    {
        TWeakObjectPtr<UQuayMesh> Component;
        uint32 Stamp=0;
        int32 Style=-1;
    };
    TMap<int32,FPlaced> Scenery;
    uint32 Serial=0;
    int32 Room=0;
    TWeakObjectPtr<UProceduralMeshComponent> Sprites;
    TArray<FVector> Positions;
    TArray<FVector2D> UV,Strength;
    TArray<FColor> Dye;
    TArray<int32> Elements;
    TWeakObjectPtr<class UMaterialInstanceDynamic> Paper;
    int64 Stamp=0;
    double LastAttempt=0;
    void Mount(AIsleDirector* Host,UQuayMesh* Part,int64 Picture);
};
