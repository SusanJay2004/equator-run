#pragma once
#include "CoreMinimal.h"

namespace EquatorPortrait
{
    struct FReading
    {
        FVector At;
        double Distance;
        double Stop;
        FVector Axis;
    };

    inline FVector EyeAxis(const FTransform& Crown,const FVector& Eye)
    {
        const FVector Iris=Crown.TransformPosition(FVector(9.99,0.,11.19));
        return Crown.InverseTransformVectorNoScale(Eye-Iris).GetSafeNormal();
    }

    // Sample the current pose, before the render thread publishes the
    // skeleton. This also works on the first frame after a model swap.
    inline FReading Measure(TConstArrayView<FTransform> Bones,const FTransform& World,
                            const FVector& Eye,const FVector& Look)
    {
        check(Bones.Num()>=5);
        FTransform Crown=Bones[0]*World;
        for(int32 J=1;J<=4;++J)Crown=Bones[J]*Crown;
        const FVector At=Crown.TransformPosition(FVector(0,0,10.2));
        const FVector ToCam=Crown.InverseTransformVectorNoScale(-Look).GetSafeNormal2D();
        const double Frontal=FMath::SmoothStep(.12,.614,ToCam.X);
        // Smooth absolute value prevents the focus jumping between left
        // and right eyes as the nose crosses the camera's optical axis.
        const double Near=FMath::Sqrt(ToCam.Y*ToCam.Y+.015625)-.125;
        const FVector Iris=Crown.TransformPosition(FVector(9.99,0,11.19));
        const double Cornea=FVector::DotProduct(Iris-Eye,Look)-2.82*Near*World.GetScale3D().X;
        const double Wrap=7.42+3.12*FMath::Square(FMath::Min(0.,ToCam.X));
        const double Contour=FVector::DotProduct(At-Eye,Look)-Wrap*World.GetScale3D().X;
        const double Distance=FMath::Max(24.,FMath::Lerp(Contour,Cornea,Frontal));
        const double Macro=1.-FMath::SmoothStep(45.,87.,Distance);
        const double Stop=FMath::Lerp(5.1,2.51,FMath::SmoothStep(94.,216.,Distance))+2.36*Macro;
        // Eye-space view direction for the moving corneal reflection.
        // Evaluate in double precision before handing it to the GPU to
        // avoid precision loss on faraway parts of the island.
        const FVector Axis=EyeAxis(Crown,Eye);
        return {At,Distance,Stop,Axis};
    }
}
