#pragma once
#include "CoreMinimal.h"
#include "QuayMesh.h"

// A window is a subtraction in building-local coordinates. No level swap
// or secondary view is needed for the traffic on the other side.
struct FShopOpening
{
    FTransform Frame=FTransform::Identity;
    FBox Box{ForceInit};
    FBox World{ForceInit};
    FShopOpening()=default;
    FShopOpening(const FTransform& At,const FBox& Volume)
        : Frame(At),Box(Volume),World(Volume.TransformBy(At)) {}
    FQuayBuffer Cut(const FQuayBuffer& Source,FVector Origin) const;
};
