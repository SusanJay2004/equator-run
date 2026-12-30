#include "StreetFX.h"
#include "IsleDirector.h"
#include "SimLink.h"
#include "Tide.h"
#include "Dom/JsonObject.h"
#include "Materials/MaterialInstanceDynamic.h"

namespace
{
FVector SurfacePoint(const FVector& Tip)
{
    return FVector(Tip.Y,-Tip.X,Tip.Z-EquatorTide::WaterZ)*.01;
}
FLinearColor MarkAt(FVector2D P,float Amount)
{
    return FLinearColor(float(P.X),float(P.Y),Amount);
}
}

void FStreetFX::DisplaceWater(const FSimFrame& State,const FTransform& Hero,TConstArrayView<FTransform> Joints)
{
    if (!Owner->Palette.IsValidIndex(int32(ESurface::Sea))) return;
    auto* Sea=Cast<UMaterialInstanceDynamic>(Owner->Palette[int32(ESurface::Sea)]);
    if (!Sea) return;
    const auto& Meta=*State.Data;
    int32 Kind=0,Subject=0;
    FVector2D P(0.,0.),Flow(0.,0.);
    float Energy=0.f;
    const TArray<TSharedPtr<FJsonValue>>* Surge=nullptr;
    if (Meta.TryGetArrayField(TEXT("wake"),Surge) && Surge->Num()==6)
    {
        auto At=[Surge](int I){return (*Surge)[I]->AsNumber();};
        P={At(0),At(1)};
        Flow={At(2),At(3)};
        Kind=int32(At(4));
        Energy=float(At(5));
    }
    // A spectator on the pier can also see a nearby swimmer. The record
    // contains 13 component-space bones, unlike the local hero skeleton.
    const float* Guest=nullptr;
    FVector Base{};
    auto Limb=[&](int32 J,FVector Local=FVector::ZeroVector){
        const float* B=Guest+28+7*J;
        const FQuat Q(B[3],B[4],B[5],B[6]);
        return Base+(FVector(B[0],B[1],B[2])+Q.RotateVector(Local))*Guest[8];
    };
    if (!Kind && !bIndoor && Camera.Z<2350.)
    {
        int32 People=0,Cars=0,Pivots=0;
        if (Meta.TryGetNumberField(TEXT("people"),People) && People>0 &&
            Meta.TryGetNumberField(TEXT("cars"),Cars) && Meta.TryGetNumberField(TEXT("joints"),Pivots))
        {
            const int32 Offset=195+24*Cars+7*Pivots;
            if (Offset>=195 && Offset+120*People<=State.Stream.Num())
                for (int32 J=0;J<People;J++)
                {
                    const float* D=State.Stream.GetData()+Offset+120*J;
                    if (!(int32(D[4])&16)) continue;
                    Base=Origin+FVector(D[5],D[6],D[7]);
                    if (FMath::Abs(Base.Z-EquatorTide::WaterZ)>46. || (Base-Camera).SizeSquared()>3700.*3700.) continue;
                    Guest=D;
                    Kind=1;Subject=1+int32(D[0]);
                    P={Base.Y*.01,-Base.X*.01};
                    const auto Neck=Limb(1)-Limb(0);
                    Flow=FVector2D(Neck.Y,-Neck.X).GetSafeNormal();
                    Energy=FMath::Clamp(.12f+.464f*D[119],.14f,1.f);
                    break;
                }
        }
    }
    if (!Kind && !Wake.Kind) return;
    Wake.Step(T,Kind,Subject,P,Energy,bSnap);
    Sea->SetVectorParameterValue(TEXT("WakeOrigin"),MarkAt(P,float(Kind)));
    if (!Kind) return;
    Sea->SetVectorParameterValue(TEXT("WakeFlow"),MarkAt(Flow,Energy));
    if (Kind==1 && Guest)
    {
        for (int32 I=0;I<2;I++)
        {
            Wake.Touch(I,SurfacePoint(Limb(5+4*I,FVector(0.,0.,-32.5))));
            Wake.Touch(I+2,SurfacePoint(Limb(10+I,FVector(-3.2,0.,-8.3))));
        }
    }
    else if (Kind==1 && Joints.Num()>=19)
    {
        const FTransform Hips=Joints[0]*Hero;
        const FTransform Chest=Joints[2]*Joints[1]*Hips;
        for (int32 I=0;I<2;I++)
        {
            const int32 H=8+I*4,F=15+I*3;
            const auto Hand=Joints[H]*Joints[H-1]*Joints[H-2]*Joints[H-3]*Chest;
            const auto Ankle=Joints[F]*Joints[F-1]*Joints[F-2]*Hips;
            Wake.Touch(I,SurfacePoint(Hand.GetTranslation()));
            Wake.Touch(I+2,SurfacePoint(Ankle.TransformPosition(FVector(-3.2,0.,-8.3))));
        }
    }
    static const FName Trail[]={TEXT("TrailA"),TEXT("TrailB"),TEXT("TrailC"),TEXT("TrailD")};
    for (int32 I=0;I<4;I++)
    {
        const auto S=Wake.Sample(I);
        Sea->SetVectorParameterValue(Trail[I],MarkAt(S.P,S.Energy));
    }
    const float Light=.247f+1.45f*Weather.R;
    const float Sunlit=.537f+1.015f*Weather.R;
    // A thin curtain comes off each recovering hand. It falls back in
    // place even if the swimmer turns or changes pace.
    if(Kind==1 && Quality)
    {
        for(int32 I=0;I<2;I++)
        {
            const auto& Mark=Wake.Release[I];
            const double Age=T-Mark.T;
            if(Mark.T<0. || Age<0. || Age>.491 || Mark.Energy<.027f)continue;
            const auto& V=Wake.Outflow[I];
            const FVector Start(-Mark.P.Y*100.,Mark.P.X*100.,EquatorTide::WaterZ+.741);
            const FVector Carry(-V.Y*44.,V.X*44.,0.);
            FRandomStream Drops(14383*I+int32(183.*Mark.T));
            const int32 Count=FMath::RoundToInt((Quality>1?28.f:15.f)*FMath::Sqrt(Mark.Energy))+6;
            for(int32 J=0;J<Count;J++)
            {
                const double Rise=Drops.FRandRange(51.f,197.f)*(.681+.319*Mark.Energy);
                const double A=Drops.FRandRange(0.f,6.28318f);
                const double Speed=Drops.FRandRange(19.f,82.f);
                const double Pull=Drops.FRandRange(.31f,1.07f);
                const double Size=Drops.FRandRange(.39f,1.32f);
                const double Z=(Rise-490.*Age)*Age;
                if(Z<=0.)continue;
                const FVector Drop=Start+FVector(Speed*FMath::Cos(A)*Age,Speed*FMath::Sin(A)*Age,Z)+Carry*(Age*Pull);
                Quad(Drop,Side*Size,Up*(Size+FMath::Abs(Rise-980.*Age)*.0048),
                    FColor(213,241,249),Sunlit*(.32f+.452f*Mark.Energy),2);
            }
        }
    }
    static const FName Ring[]={TEXT("RippleA"),TEXT("RippleB"),TEXT("RippleC"),
        TEXT("RippleD"),TEXT("RippleE"),TEXT("RippleF")};
    static const FName Stroke[]={TEXT("StrokeA"),TEXT("StrokeB"),TEXT("StrokeC"),
        TEXT("StrokeD"),TEXT("StrokeE"),TEXT("StrokeF")};
    for (int32 I=0;I<6;I++)
    {
        const auto& Hit=Wake.Impact[I];
        const double Age=T-Hit.T;
        const bool bKick=Hit.Energy<0.f;
        const float Life=Age>=0. && Age<1.38?FMath::Max(.001f,float(Age))*(bKick?-1.f:1.f):0.f;
        Sea->SetVectorParameterValue(Ring[I],MarkAt(Hit.P,Life));
        const FVector V=Wake.Splash(I);
        Sea->SetVectorParameterValue(Stroke[I],FLinearColor(float(V.X),float(V.Y),float(V.Z)));
        if (!Quality || V.Z<=0. || Age>.55) continue;
        FRandomStream SpraySeed(4331*I+int32(79.*Hit.T));
        const FVector Start(-Hit.P.Y*100.,Hit.P.X*100.,EquatorTide::WaterZ+1.1);
        const FVector Carry(-V.Y*24.,V.X*24.,0.);
        const int32 Count=FMath::RoundToInt((bKick?8.:14.)+V.Z*(bKick?14.:28.));
        for (int32 J=0;J<Count;J++)
        {
            const float Speed=SpraySeed.FRandRange(88.f,273.f)*(.642f+.358f*FMath::Abs(Hit.Energy))*(bKick?.692f:1.f);
            const double A=SpraySeed.FRand()*2.*UE_DOUBLE_PI;
            const double X=SpraySeed.FRandRange(29.f,121.f);
            const double R=SpraySeed.FRandRange(.33f,1.28f)*(.73+.478*V.Z);
            const double Drag=SpraySeed.FRandRange(.48f,1.28f);
            const double Z=(Speed-490.*Age)*Age;
            if (Z<0.) continue;
            const FVector Drop=Start+FVector(X*FMath::Sin(A)*Age,X*FMath::Cos(A)*Age,Z)+
                Carry*(Age*Drag);
            Quad(Drop,Side*R,Up*(R+.0067*FMath::Abs(Speed-980.*Age)),FColor(193,236,251),
                Sunlit*(.32f+.658f*float(V.Z))*(bKick?.72f:1.f),2);
        }
    }
    if (Kind!=2 || Energy<.13f || !Quality) return;
    const FVector Bow(-P.Y*100.,P.X*100.,EquatorTide::WaterZ);
    const FVector Run(-Flow.Y,Flow.X,0.),Port(-Run.Y,Run.X,0.);
    for (const double S:{-1.,1.})
    {
        FRandomStream Grain(S>0.?31217:1943);
        for (int32 J=0;J<62;J++)
        {
            const double A=FMath::Frac(T*1.61+Grain.FRand());
            const double Time=A*.62;
            const double H=6.+(Grain.FRandRange(171.f,369.f)*Energy-490.*Time)*Time;
            const double Z=Grain.FRandRange(37.f,244.f)-A*Energy*958.;
            const double D=(135.-Z*.291)+Grain.FRandRange(-27.f,39.f);
            const double R=Grain.FRandRange(5.f,17.f)*(1.+A*1.373);
            if (H<0.) continue;
            const auto Drop=Bow+Run*Z+Port*(S*D)+FVector::UpVector*H;
            Quad(Drop,Side*R*1.78,Up*R,FColor(203,237,246),float((1.-A)*Energy*.487)*Light,6);
            Quad(Drop+Up*R,Side*1.68,Up*2.86,FColor(222,234,242),Light*Energy,2);
        }
    }
}
