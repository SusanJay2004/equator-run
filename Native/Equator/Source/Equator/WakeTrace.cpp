#include "WakeTrace.h"

FWakeTrace::FPoint FWakeTrace::Between(const FPoint& A,const FPoint& B,double T)
{
    const double U=FMath::Clamp((T-A.T)/FMath::Max(1.e-6,B.T-A.T),0.,1.);
    return {FMath::Lerp(A.P,B.P,U),T,FMath::Lerp(A.Energy,B.Energy,float(U))};
}

void FWakeTrace::Step(double T,int32 Mode,int32 Actor,FVector2D P,float Energy,bool bCut)
{
    constexpr double Interval=1./18.;
    const double Dt=T-Head.T;
    const FPoint Now{P,T,Energy};
    const double Travel=FVector2D::Distance(P,Head.P);
    // Cycling a boat camera is a cut for temporal AA and the lens drops.
    // Its prop wash stays at the old world coordinates if the hull only
    // travelled one ordinary step. Warps and subject changes start clean.
    const bool bLostBoat=Mode!=2 || Dt>.1 || Travel>.16+42.5*Dt;
    if ((bCut && bLostBoat) || Mode!=Kind || Subject!=Actor || Dt<0. || Dt>.31 ||
        Travel>1.2+Dt*(Mode==2?64.:7.))
    {
        *this=FWakeTrace{};
        Kind=Mode;
        Subject=Actor;
        History[0]=Head=Now;
        Next=T+Interval;
        return;
    }
    Last=Head.T;
    for (;Next<=T;Next+=Interval)
    {
        Slot=(Slot+1)%UE_ARRAY_COUNT(History);
        History[Slot]=Between(Head,Now,Next);
    }
    Head=Now;
}

FWakeTrace::FPoint FWakeTrace::Sample(int32 Index) const
{
    const double T=Head.T-(Index+1)*Span();
    auto B=Head;
    constexpr int32 N=UE_ARRAY_COUNT(History);
    for (int32 I=0;I<N;I++)
    {
        const auto& A=History[(Slot+N-I)%N];
        if (A.T<0.) return {B.P,T,0.f};
        if (A.T<=T) return Between(A,B,T);
        B=A;
    }
    return {B.P,T,0.f};
}

FVector FWakeTrace::Splash(int32 Index) const
{
    const FPoint& Hit=Impact[Index];
    const double Age=Head.T-Hit.T;
    if (Hit.T<0. || Age<0. || Age>=1.38) return FVector::ZeroVector;
    return FVector(Entry[Index],FMath::Clamp(FMath::Abs(Hit.Energy),0.f,1.f));
}

void FWakeTrace::Touch(int32 Limb,FVector Tip)
{
    auto& Part=Limbs[Limb];
    const bool bKick=Limb>1;
    // Track the sole and the base of the fingers at the actual waterline.
    constexpr double Film=0.;
    if (!bKick)
    {
        if(Tip.Z<Film-.037) Part.bSubmerged=true;
        if(Part.bSubmerged && Tip.Z>Film)
        {
            const double Dt=Head.T-Last,Height=Tip.Z-Part.Point.Z;
            if(Last>=0. && Dt>0. && Height>.172*Dt && Head.T-Release[Limb].T>.373)
            {
                const double U=FMath::Clamp((Film-Part.Point.Z)/Height,0.,1.);
                const FVector At=FMath::Lerp(Part.Point,Tip,U);
                const float Power=Head.Energy*FMath::Clamp(float(.52*Height/Dt),0.f,1.f);
                Release[Limb]={FVector2D(At.X,At.Y),FMath::Lerp(Last,Head.T,U),Power};
                const FVector2D Delta(Tip.X-Part.Point.X,Tip.Y-Part.Point.Y);
                Outflow[Limb]=Delta/FMath::Max(Dt,Delta.Size()/3.42);
            }
            Part.bSubmerged=false;
        }
    }
    if (Tip.Z>Film+(bKick?.009:.015)) Part.bAbove=true;
    if (Part.bAbove && Tip.Z<=Film)
    {
        const double Depth=Part.Point.Z-Tip.Z;
        if (Last>=0. && Head.T>Last && Head.T-Part.Hit>(bKick?.147:.263) &&
            Depth>(Head.T-Last)*.083)
        {
            const double U=FMath::Clamp((Part.Point.Z-Film)/Depth,0.,1.);
            const FVector At=FMath::Lerp(Part.Point,Tip,U);
            Part.Hit=FMath::Lerp(Last,Head.T,U);
            const float Power=FMath::Clamp(float(Depth/(Head.T-Last))*.47f,.314f,1.f);
            // Rapid kicks must not evict the longer-lived hand ripples.
            const int32 SlotId=bKick?4+Heel:Palm;
            if (bKick) Heel=(Heel+1)%2;
            else Palm=(Palm+1)%4;
            const FVector2D V(Tip.X-Part.Point.X,Tip.Y-Part.Point.Y);
            // Catch the direction at contact rather than steering older froth
            // with the swimmer. Limit the effect of a discontinuous pose.
            Entry[SlotId]=V/FMath::Max(Head.T-Last,V.Size()/4.6);
            Impact[SlotId]={FVector2D(At.X,At.Y),Part.Hit,(bKick?-.68f:1.f)*Head.Energy*Power};
        }
        Part.bAbove=false;
    }
    Part.Point=Tip;
}
