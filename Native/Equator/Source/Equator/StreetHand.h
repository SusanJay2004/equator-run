#pragma once
#include "CoreMinimal.h"

namespace EquatorStreetHand
{
    /** First five bits are equipment. Each hand then has one signed byte
        of amplitude plus a sign bit. These values travel as a float. */
    inline double Read(int32 Flags,int32 Hand)
    {
        const int32 Raw=(Flags>>(5+Hand*9))&511;
        return double(Raw>=256 ? Raw-512 : Raw)/255.;
    }

    inline void Signal(FTransform& Elbow,const FQuat& Chest,double Side,double Weight,FQuat& Wrist)
    {
        // The rig's palm faces inwards and the fingers point down. Aim the
        // whole palm outwards in chest space, with a slight forward tilt.
        const FVector Normal(.979795897,0.,-.2);
        const FVector Fingers(.2,0.,.979795897);
        const FQuat Target=Chest*FRotationMatrix::MakeFromYZ(-Side*Normal,-Fingers).ToQuat();
        const FQuat Forearm=Elbow.GetRotation();
        const FQuat Local=Forearm.Inverse()*Target;
        Wrist=FQuat::Slerp(Wrist,Local,Weight).GetNormalized();

        // Pronation happens along the forearm. Share the axial rotation
        // below the elbow, leaving its length and the hand centre unchanged.
        FQuat Axial(0.,0.,Wrist.Z,Wrist.W);
        Axial.Normalize();
        const FQuat Twist=FQuat::Slerp(FQuat::Identity,Axial,Weight*.82);
        Elbow.SetRotation((Forearm*Twist).GetNormalized());
        Wrist=(Twist.Inverse()*Wrist).GetNormalized();
    }
}
