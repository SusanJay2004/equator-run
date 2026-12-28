#include "Waterline.h"

namespace EquatorWaterline
{
bool FFilm::Begin(double Now,float Road,float Rain,bool bCut)
{
    Spawned=0;
    Wet=FMath::SmoothStep(.44f,.962f,Road)*(.48f+.52f*FMath::Clamp(Rain,0.f,1.f));
    const double Dt=Now-Time;
    Time=Now;
    if (Wet<.01f || bCut || Dt<0. || Dt>.19)
    {
        History.Reset(); Bursts.Reset(); Marks.Reset();
        Shoe[0]=FToe{}; Shoe[1]=FToe{};
        return Wet>=.01f;
    }
    if(Dt<.0001)return false;
    Bursts.RemoveAll([Now](const FBurst& B){return Now-B.Stamp>.496;});
    Marks.RemoveAll([Now](const FMark& M){return Now-M.Stamp>Hold;});
    for(auto It=History.CreateIterator(); It; ++It)
        if(Now-It.Value().Seen>.175)It.RemoveCurrent();
    return true;
}

void FFilm::Add(const FBurst& Burst)
{
    // A crowded intersection can use the entire pool. Replace older
    // spray first and keep an originating boot strike for its full arc.
    if(Bursts.Num()>=MaxBursts)
    {
        const int32 J=Bursts.IndexOfByPredicate([](const FBurst& B){return !B.bShoe;});
        Bursts.RemoveAt(J<0?0:J,1,EAllowShrinking::No);
    }
    Bursts.Add(Burst);
    ++Spawned;
}

void FFilm::Step(int32 Side,FVector At,double Height,bool bOnFloor)
{
    FToe& Last=Shoe[Side];
    const double Gap=Time-Last.Stamp;
    if(Gap>.16 || Last.Stamp<0.)Last.bRaised=false;
    else if(bOnFloor && Last.bRaised && Height<2.82 && Gap>.001)
    {
        const float Speed=float((Last.Height-Height)/Gap);
        const FVector Ahead=(At-Last.At).GetSafeNormal2D();
        const float Force=Wet*(.49f+.51f*FMath::SmoothStep(30.f,267.f,Speed));
        At.Z-=Height;
        Add({At,Ahead,Time,Force,0.f,Side*2-1,++Index,true});
        Last.bRaised=false;
    }
    else if(Height>5.22||!bOnFloor)Last.bRaised=true;
    Last.At=At;Last.Height=Height;Last.Stamp=Time;
}

void FFilm::Trace(FTrack& Track,int32 Model,FVector End,FVector Axis,float Force,float Glow,int32 Side,bool Hero)
{
    const double Gap=Time-Track.Stamp;
    const FVector Stride=End-Track.At;
    const double Distance=Stride.Length();
    if (Gap>.15 || Gap<=0. || Track.Stamp<0. || Track.Model!=Model ||
        Distance>105.+Gap*7600. || FVector::DotProduct(Stride,Axis)<-11.)
    {
        Track.At=End;Track.Stamp=Time;Track.Model=Model;Track.Mark=End;Track.Next=0.;
        return;
    }
    if(Distance<.01)return;
    const double Spacing=Hero?34.:61.;
    const FVector Tangent=Stride/Distance;
    for (;Track.Next<Distance;Track.Next+=Spacing)
    {
        const FVector P=Track.At+Tangent*Track.Next;
        const double Stamp=Track.Stamp+Gap*Track.Next/Distance;
        Add({P,Axis,Stamp,Force,Glow,Side,++Index,false});
    }
    Track.Next-=Distance;
    if(Hero)
    {
        // At a turn the displaced film follows a polyline. Connect the
        // last endpoint to the current tread rather than revolving it.
        const FVector Path=End-Track.Mark;
        const FVector Along=Path.GetSafeNormal();
        for(double Len=Path.Length();Len>=Pitch;Len-=Pitch)
        {
            if(Marks.Num()>=MaxMarks)Marks.RemoveAt(0,1,EAllowShrinking::No);
            const FVector Next=Track.Mark+Along*Pitch;
            Marks.Add({Track.Mark,Next,Time,Force,Side==0?9.f:Model==8||Model==13?19.f:13.f});
            Track.Mark=Next;
        }
    }
    Track.At=End;Track.Stamp=Time;
}

void FFilm::Axle(int32 Key,int32 Model,FVector Base,FQuat Q,float Speed,float Brake,float Gain)
{
    // Wheel hub offsets in cm from the existing vehicle rigs. The three
    // narrow two-wheelers have a single contact on their rear axle.
    constexpr float Rear[]={138,139,121,139,140,141,141,173,361,79,72,58,135,357,139,146,143,146};
    constexpr float Front[]={137,148,125,141,142,139,139,169,373,77,71,63,135,349,139,146,143,146};
    constexpr float Half[]={82,86,75,83,80,81,81,86,109,0,0,0,83,101,78,84,82,80};
    if(Model<0||Model>=UE_ARRAY_COUNT(Rear)||Gain<.012f||FMath::Abs(Speed)<2.2f)return;
    const float Force=Wet*Gain*FMath::SmoothStep(2.f,22.f,FMath::Abs(Speed));
    if(Force<.017f)return;
    FVehicle& V=History.FindOrAdd(Key);
    V.Seen=Time;
    const bool One=Half[Model]<1.f;
    const auto Axis=Q.GetAxisX()*(Speed<0.f?-1.:1.);
    const auto P=Base-Axis*(Speed<0.f?Front[Model]:Rear[Model]);
    for(int32 J=0;J<(One?1:2);++J)
    {
        const int32 S=One?0:J*2-1;
        const FVector At=P+Q.GetAxisY()*(S*Half[Model]);
        Trace(V.Tracks[J],Model,At,Axis,Force,FMath::Clamp(Brake,0.f,1.f),S,Key==0);
    }
}

// Ballistic sheet breakup. A different seed per contact gives temporal
// coherence and an asymmetric spray without regenerating noise per frame.
FVector FFilm::Drop(const FBurst& B,int32 K,double Age,float& Light)
{
    FRandomStream R(int32(B.Seed*747796405u+uint32(K)*2891336453u));
    const double V=(.52+R.FRand()*.83)*(.59+.41*B.Force);
    const double Launch=(B.bShoe?154.:198.)*V;
    const double Life=2.*Launch/981.;
    Light=float((1.-FMath::SmoothStep(Life*.51,Life,Age))*FMath::SmoothStep(0.,.013,Age));
    const double Angle=R.FRand()*UE_DOUBLE_TWO_PI;
    const FVector Spin=FVector(FMath::Cos(Angle),FMath::Sin(Angle),0.);
    const FVector Across(-B.Direction.Y,B.Direction.X,0.);
    const FVector Throw=B.bShoe?Spin*(97.*V)+B.Direction*12.:
        Spin*36.+Across*((B.Side?B.Side:(K%2?1:-1))*V*183.)-B.Direction*(32.+345.*B.Force*R.FRand());
    return B.At+Throw*Age+FVector(0.,0.,1.4+Age*(Launch-490.5*Age));
}
}
