#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "FacialPerformance.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorPerformance,"Equator.Actors.FacialPerformance",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorPerformance::RunTest(const FString& Parameters)
{
    bool bRange=true, bSmooth=true, bBlink=true;
    float Sides[4]{};
    for(int32 K=0;K<4;K++)
    {
        FEquatorExpression Prev;
        for (int32 I=0;I<1200;I++)
        {
            const float T=float(I)/120.f;
            const float Open=.427f*(1.f+FMath::Sin(T*12.1f));
            const float Smile=.5f+.5f*FMath::Sin(T*3.f+.4f*K);
            const float Focus=.28f*(1.f+FMath::Cos(T*4.78f));
            FVector2D Gaze(3.52*FMath::Cos(T*3.),2.14*FMath::Sin(T*4.62));
            const auto E=FEquatorExpression::Sample(K,T,0,Open,Smile,Focus,Gaze);
            const auto Shut=FEquatorExpression::Sample(K,T,1,Open,Smile,Focus,Gaze);
            bBlink&=Shut.Squint==0.f && Shut.LookUp==0.f && Shut.LookDown==0.f;
            bRange&=E.LookUp*E.LookDown==0.f && E.InRange();
            bSmooth&=I==0||E.LargestChange(Prev)<.092f;
            Sides[K]=FMath::Max(Sides[K],FMath::Abs(E.BrowL-E.BrowR)+FMath::Abs(E.DimpleL-E.DimpleR));
            Prev=E;
        }
    }
    TestTrue(TEXT("Morphed weights and mutually exclusive gaze"),bRange);
    TestTrue(TEXT("Continuous under speech"),bSmooth);
    TestTrue(TEXT("Full blinks override the ocular surface"),bBlink);
    for (float Range:Sides)TestTrue(TEXT("Independent cheek and arch"),Range>.11f);
    auto Neutral=FEquatorExpression::Sample(2,3.f,0,0,0,0,FVector2D::ZeroVector);
    TestTrue(TEXT("Resting lips"),Neutral.Pucker<.003f);
    TestTrue(TEXT("Identical time while paused"),Neutral.LargestChange(
        FEquatorExpression::Sample(2,3.f,0,0,0,0,FVector2D::ZeroVector))==0.f);
    return true;
}
#endif
