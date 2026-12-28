#include "ClothFollow.h"
namespace
{
    // Bones are appended by Native/Forge/tailor.ts in this order.
    constexpr int32 Drivers[]={0,1,2,5,6,9,10,13,14,16,17,19,20};
    constexpr int32 Parents[]={-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,0,16,17,1,1,8,21,7,12,24,11};
    struct FCut
    {
        double Length;
        double Frequency;
        double Friction;
        double Inertia;
        double Drag;
        double Limit;
    };
    // Length measured from the driver, in cm. Values for waist, chest,
    // cuffs, knees and the lined tails are deliberately different.
    constexpr FCut Belt={7.,5.4,.739,.043,.00024,.664};
    constexpr FCut Body={11.,4.83,.701,.061,.00043,.826};
    constexpr FCut Upper={-18.,4.77,.711,.046,.00037,.838};
    constexpr FCut Cuff={-17.,5.051,.657,.059,.00042,1.12};
    constexpr FCut Leg={-25.,4.916,.715,.042,.00047,.932};
    constexpr FCut Shin={-24.,4.774,.735,.049,.00037,1.039};
    constexpr FCut Tail={-37.,2.36,.572,.218,.00371,9.381};
    constexpr FCut Parts[]={Belt,Body,Body,Upper,Cuff,Upper,Cuff,Leg,Shin,Leg,Shin,Tail,Tail};
    static_assert(UE_ARRAY_COUNT(Parts)==13 && UE_ARRAY_COUNT(Drivers)==13);
}

void FClothFollow::Pose(TArrayView<FTransform> Bones,const FTransform& World,double Delta,bool bCut)
{
    if(Bones.Num()!=40){ Clear();return; }
    const bool bReset=!bActive || bCut || Delta>.133 || !FMath::IsFinite(Delta)
        || FVector::DistSquared(Last,World.GetLocation())>245.*245.;
    FTransform J[21];
    J[0]=Bones[0]*World;
    for(int32 I=1;I<21;++I)J[I]=Bones[I]*J[Parents[I]];
    for(int32 I=0;I<13;++I)
    {
        const auto& P=Parts[I];
        auto& S=State[I];
        const auto& Limb=J[Drivers[I]];
        const FVector Here=Limb.TransformPosition(FVector(0.,0.,P.Length));
        if(bReset)
        {
            S=FState{};
            S.Point=Here;
            Bones[27+I]=FTransform::Identity;
            continue;
        }
        if(Delta>UE_SMALL_NUMBER)
        {
            const FVector Motion=((Here-S.Point)/Delta).GetClampedToMaxSize(1660.);
            const FVector Target=(-P.Drag*Motion).GetClampedToMaxSize(.59*P.Limit);
            S.Speed+=(S.Motion-Motion)*P.Inertia;
            S.Motion=Motion;
            S.Point=Here;

            // Exact damped oscillator over this interval; no dependence
            // on the number of rendering substeps in the simulation tick.
            const double W=2.*UE_DOUBLE_PI*P.Frequency;
            const double A=W*P.Friction;
            const double B=FMath::Sqrt(W*W-A*A);
            const double E=FMath::Exp(-A*Delta);
            const double C=E*FMath::Cos(B*Delta);
            const double U=E*FMath::Sin(B*Delta)/B;
            const FVector D=S.Offset-Target;
            S.Offset=Target+(C+A*U)*D+U*S.Speed;
            S.Speed=(C-A*U)*S.Speed-W*W*U*D;
            if(S.Offset.SizeSquared()>P.Limit*P.Limit)
            {
                const auto N=S.Offset.GetSafeNormal();
                S.Offset=P.Limit*N;
                S.Speed-=N*FMath::Max(0.,FVector::DotProduct(N,S.Speed));
            }
        }
        const FVector at=Limb.InverseTransformVector(S.Offset);
        // Blend translation and rotation around the seam. The cuff
        // cannot tear away from the elbow and the hem stays attached.
        const FVector axis=FVector::CrossProduct(FVector(0.,0.,1.),at)*(.476/P.Length);
        const FQuat Q=FQuat::MakeFromRotationVector(axis);
        const FVector Pivot(0.,0.,P.Length);
        Bones[27+I]=FTransform(Q,at+Pivot-Q.RotateVector(Pivot));
    }
    Last=World.GetLocation();
    bActive=true;
}
