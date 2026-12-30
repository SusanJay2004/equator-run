#pragma once
#include "CoreMinimal.h"

namespace EquatorGlove
{
    // Geometry in glove coordinates (cm), after the inverse wrist bias in
    // handheld.ts. Share the attachment with the effect in the same frame
    // rather than querying a component awaiting a deferred bone refresh.
    inline const FVector WristOffset(.5,-2.6,-8.9);
    inline const FVector Axis=FVector(.0167955,-.1028035,-.9945599).GetSafeNormal();
    inline const FVector Top=FVector(.9998589,.0017269,.0167065).GetSafeNormal();
    inline FTransform Attachment(bool bRotor,double Angle,float Enter,float Recoil)
    {
        const FVector Pivot=bRotor?WristOffset+FVector(6.10229,-2.45744,-23.77421):FVector::ZeroVector;
        const FVector At=WristOffset*(1.-Enter)+Pivot*Enter-Axis*Recoil*.42;
        return FTransform(bRotor?FQuat(Axis,Angle):FQuat::Identity,At,FVector(Enter));
    }
    inline FVector Outlet(const FTransform& Actor,TConstArrayView<FTransform> Pose,bool bRotor,double Angle,float Recoil)
    {
        const FTransform Wrist=Pose[11]*Pose[10]*Pose[9]*Pose[2]*Pose[1]*Pose[0]*Actor;
        const auto Rig=Attachment(bRotor,Angle,1.f,Recoil)*Wrist;
        if(!bRotor)return Rig.TransformPosition(WristOffset+Axis*58.6+Top*5.7);
        // The nearest of the six spinning outlets to the top of the cluster.
        constexpr double Step=UE_DOUBLE_PI/3.;
        const double Phase=UE_DOUBLE_PI*.5+Step*FMath::RoundToDouble((-Angle-UE_DOUBLE_PI*.5)/Step);
        return Rig.TransformPosition(Axis*51.6+FQuat(Axis,Phase).RotateVector(Top)*6.1);
    }
}
