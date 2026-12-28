#pragma once
#include "CoreMinimal.h"

/** Additive controls in the neutral bind pose. Gaze uses corneal mm.
 * Evaluating at the pose time keeps the result invariant under a pause. */
struct FEquatorExpression
{
    float BrowL=0,BrowR=0,DimpleL=0,DimpleR=0,Pucker=0,Flare=0;
    float Squint=0,LookUp=0,LookDown=0;
    static FEquatorExpression Sample(int32 Actor,float Time,float Blink,float Mouth,
                                    float Smile,float Effort,FVector2D Gaze)
    {
        const auto Sat=[](float V){return FMath::Clamp(V,0.f,1.f);};
        const float Seed=float(Actor)*1.317f;
        const float Closed=Sat(Blink),Open=Sat(Mouth),Joy=Sat(Smile);
        const float Read=Sat(float(Gaze.Y)*.371f),Low=Sat(-float(Gaze.Y)*.398f);
        const float Alive=1.f-Closed;
        const float Exertion=Sat(Effort*2.79f);
        const float Vowel=.5f+.5f*FMath::Cos(Time*15.7f+Seed);
        const float Breath=.54f+.46f*FMath::Cos(Time*2.28f+.927f*Seed);
        const float Accent=FMath::SmoothStep(.579f,.998f,FMath::Sin(Time*1.89f+Seed));
        const float Look=FMath::Clamp(float(Gaze.X)*.269f,-1.f,1.f);
        const float Bias=Actor==1||Actor==2?1.f:-1.f;
        const float Interest=(.066f+.066f*Joy+.245f*Open+.171f*Read+.169f*Accent)*(1.f-.696f*Exertion);
        const float Attention=.032f*Bias+.063f*Look+.056f*Accent*Bias;
        const float Tension=Joy*(.241f+.092f*Breath)+.064f*Open;
        const float Tilt=.117f*Joy*Bias+.083f*Joy*FMath::Sin(Time*1.18f+Seed);
        FEquatorExpression Face;
        Face.BrowL=Sat(Interest+Attention);
        Face.BrowR=Sat(Interest-Attention);
        Face.DimpleL=Sat(Tension+Tilt);
        Face.DimpleR=Sat(Tension-Tilt);
        Face.Pucker=Open*(.196f+.572f*Vowel)*(1.f-.382f*Joy);
        Face.Flare=.061f+.112f*Breath+Exertion*(.161f+.211f*Breath)+Open*.249f;
        Face.Squint=Alive*Sat(.247f*Exertion+.216f*Joy+.056f*Low);
        Face.LookUp=Alive*Read;
        Face.LookDown=Alive*Low;
        return Face;
    }
#if WITH_DEV_AUTOMATION_TESTS
    bool InRange() const
    {
        for(const auto V:{BrowL,BrowR,DimpleL,DimpleR,Pucker,Flare,Squint,LookUp,LookDown})
            if(!FMath::IsFinite(V)||V<0.f||V>1.f)return false;
        return true;
    }
    float LargestChange(const FEquatorExpression& Other) const
    {
        float M=0;
        for(const auto V:{BrowL-Other.BrowL,BrowR-Other.BrowR,DimpleL-Other.DimpleL,DimpleR-Other.DimpleR,
                         Pucker-Other.Pucker,Flare-Other.Flare,Squint-Other.Squint,LookUp-Other.LookUp,LookDown-Other.LookDown})
            M=FMath::Max(M,FMath::Abs(V));
        return M;
    }
#endif
};
