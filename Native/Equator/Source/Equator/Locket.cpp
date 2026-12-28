#include "Locket.h"

void FLocket::Pose(TArrayView<FTransform> Joints,const FTransform& World,double Delta,bool bCut)
{
    if(Joints.Num()!=42){ Clear();return; }
    const bool bReset=bCut || !bTracked || Delta>.133 || !FMath::IsFinite(Delta)
        || FVector::DistSquared(Origin,World.GetLocation())>145.*145.;
    if(!bReset && Delta<=UE_SMALL_NUMBER)return;
    FTransform Head=Joints[0]*World;
    for(int32 K=1;K<=4;++K)Head=Joints[K]*Head;
    const FVector Down(0.,0.,-1.);
    // 28 mm effective length, gravity in cm/s². Integrate the damped
    // free oscillation analytically, with a finite impulse at each step.
    constexpr double Length=2.8,OmegaSq=981./Length,Drag=4.31;
    const double W=FMath::Sqrt(OmegaSq-Drag*Drag);
    const double Step=bReset?0.:Delta;
    const double E=FMath::Exp(-Drag*Step);
    const double C=E*FMath::Cos(W*Step);
    const double U=E*FMath::Sin(W*Step)/W;
    for(int32 I=0;I<2;++I)
    {
        const double Sign=I?1.:-1.;
        const FVector Pivot(.6,Sign*8.6,5.9);
        auto& S=Both[I];
        const FVector Here=Head.TransformPosition(Pivot);
        if(bReset || FVector::DistSquared(Here,S.Hinge)>121.*121.) S=FSide{};
        else
        {
            FVector Move=(Here-S.Hinge)/Delta;
            Move.Z=0.;
            Move=Move.GetClampedToMaxSize(1380.);
            S.Speed+=(S.Previous-Move).GetClampedToMaxSize(593.)*(.078/Length);
            S.Previous=Move;
            const FVector Old=S.Angle;
            S.Angle=((C+Drag*U)*Old+U*S.Speed).GetClampedToMaxSize(.771);
            S.Speed=((C-Drag*U)*S.Speed-OmegaSq*U*Old).GetClampedToMaxSize(16.);
        }
        S.Hinge=Here;
        const FVector Direction=Head.InverseTransformVectorNoScale((Down+S.Angle).GetSafeNormal());
        // The jaw blocks inward travel. The clasp limits large swings
        // before the gemstone can turn upside down during a stunt.
        const double X=FMath::Clamp(Direction.X,-.612,.612);
        const double Y=FMath::Clamp(Direction.Y*Sign,-.129,.442)*Sign;
        const FVector Local(X,Y,-FMath::Sqrt(1.-X*X-Y*Y));
        Joints[40+I]=FTransform(FQuat::FindBetweenNormals(Down,Local),Pivot);
    }
    Origin=World.GetLocation();
    bTracked=true;
}
