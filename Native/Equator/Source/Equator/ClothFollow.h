#pragma once
#include "CoreMinimal.h"

/** World-space momentum for the second layer of each skinned garment.
 * Bind parents 0..26 come directly from the gameplay rig. */
class FClothFollow
{
public:
    void Pose(TArrayView<FTransform> Bones,const FTransform& World,double Delta,bool bCut);
    void Clear(){ bActive=false; }
private:
    struct FState
    {
        FVector Point=FVector::ZeroVector;
        FVector Motion=FVector::ZeroVector;
        FVector Offset=FVector::ZeroVector;
        FVector Speed=FVector::ZeroVector;
    };
    FState State[13];
    bool bActive=false;
    FVector Last=FVector::ZeroVector;
};
