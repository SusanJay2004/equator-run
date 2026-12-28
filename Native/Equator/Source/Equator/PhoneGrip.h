#pragma once
#include "CoreMinimal.h"

namespace EquatorGrip
{
    // Radians. Palm ZYZ, knuckle / PIP / DIP and thumb ZYX. Calibrated in
    // the handle frame from both skinned meshes. The offsets are evaluated
    // in handset.ts so the speaker's eyes and handset share a target.
    inline constexpr double Large[9]={-.53523,-1.74509,.27644,.036,1.12470,-.040,-.73028,.23014,-.23405};
    inline constexpr double Small[9]={-.54747,-1.75924,.24647,.036,1.18336,-.03992,-.87078,.10710,-.38818};
    inline void Read(TArray<FTransform>& Pose,const FQuat& Forearm,const FQuat& Phone,
                     bool bSmall,int32 Wrist,double Time)
    {
        const double* Fit=bSmall?Small:Large;
        const FVector X=FVector::ForwardVector,Y=FVector::RightVector,Z=FVector::UpVector;
        const FQuat Palm=Phone*FQuat(Z,Fit[0])*FQuat(Y,Fit[1])*FQuat(Z,Fit[2]);
        Pose[Wrist].SetRotation((Forearm.Inverse()*Palm).GetNormalized());
        for(int32 J=0;J<3;J++) Pose[Wrist+J+1].SetRotation(FQuat(X,-Fit[3+J]));
        const double Tap=FMath::Pow(FMath::Max(0.,FMath::Sin(Time*3.082+.5*FMath::Sin(Time*2.47))),8.);
        const double Slide=FMath::Sin(Time*1.763)*.036;
        const FQuat Thumb=FQuat(Z,Fit[6]+Slide)*FQuat(Y,Fit[7]+(bSmall?.14:.029)*Tap)*FQuat(X,Fit[8]);
        Pose[Wrist+4].SetRotation(Thumb.GetNormalized());
    }
}
