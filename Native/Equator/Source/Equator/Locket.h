#pragma once
#include "CoreMinimal.h"

// Two hinged jump rings ride on a moving, independently animated head.
// Store the displacement relative to gravity to preserve the pendulum
// direction when the wearer looks up or tilts her head.
class FLocket
{
public:
    void Clear(){ bTracked=false; }
    void Pose(TArrayView<FTransform> Joints,const FTransform& World,double Delta,bool bCut);
private:
    struct FSide
    {
        FVector Hinge=FVector::ZeroVector,Previous=FVector::ZeroVector;
        FVector Angle=FVector::ZeroVector,Speed=FVector::ZeroVector;
    } Both[2];
    bool bTracked=false;
    FVector Origin=FVector::ZeroVector;
};
