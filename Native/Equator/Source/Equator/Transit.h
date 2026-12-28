#pragma once
#include "CoreMinimal.h"
#include "QuayMesh.h"
class AIsleDirector;

class FIslandTransit
{
public:
    struct FEntry
    {
        TArray<FTransform3f> Frames;
        TWeakObjectPtr<UQuayMesh> Part;
    };
    struct FLine
    {
        FString Name;
        float Seconds=0,Radius=0;
        bool bLocalTime=false,bMounted=false;
        int32 Frames=0;
        FQuayBuffer Geometry;
        FBox Region=FBox(ForceInit);
        TArray<FEntry> Entries;
        FTransform Pose(const FEntry& Entry,double Time) const;
    };
    TArray<FLine> Groups;
    bool Load();
    bool Read(TConstArrayView<uint8> Bytes);
    void Frame(AIsleDirector* Owner,const FVector& Eye,const TArray<TObjectPtr<UMaterialInterface>>& Materials,
               double Now,float LocalHour,int32 Detail);
};
