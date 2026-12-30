#include "WakeTrace.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FWakeTraceTest,"Equator.Water.EntryAndCurvedWake",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FWakeTraceTest::RunTest(const FString&)
{
    // The palm enters halfway between two samples. Holding it under or
    // scrubbing back and forth through the film must not keep firing.
    FWakeTrace W;
    W.Step(5.,1,0,{0.,0.},.5f,false);
    W.Touch(0,{.44,.21,.04});
    W.Step(5.1,1,0,{.1,0.},.5f,false);
    W.Touch(0,{.64,.21,-.04});
    W.Step(5.2,1,0,{.2,0.},.5f,false);
    W.Touch(0,{.77,.21,-.35});
    const auto Palm=W.Impact[0];
    TestTrue(TEXT("Interpolated palm entry"),FMath::Abs(Palm.P.X-.54)<.001 && FMath::Abs(Palm.T-5.05)<.001);
    TestTrue(TEXT("One impact"),W.Impact[1].T<0.);
    const FVector Stroke=W.Splash(0);
    TestTrue(TEXT("Water sees the palm's entry speed and impulse"),
        Stroke.Equals({2.,0.,.188},.001) && W.Splash(1).IsZero());
    // A recovering arm leaves a short trail of drops. The downward hit
    // remains in the surface history until its own ring has dispersed.
    auto Recovery=W;
    Recovery.Step(5.3,1,0,{.3,0.},.52f,false);
    Recovery.Touch(0,{.81,.22,-.06});
    Recovery.Step(5.4,1,0,{.4,0.},.52f,false);
    Recovery.Touch(0,{.95,.20,.04});
    TestTrue(TEXT("Recovery follows the waterline"),FMath::IsNearlyEqual(Recovery.Release[0].T,5.36,.0001) &&
        Recovery.Release[0].Energy>.16f && Recovery.Release[1].T<0.);
    Recovery.Step(5.46,1,0,{.46,0.},.52f,false);
    Recovery.Touch(0,{.99,.20,.12});
    TestTrue(TEXT("One spray per recovery without erasing the entry"),
        FMath::IsNearlyEqual(Recovery.Release[0].T,5.36,.0001) && Recovery.Impact[0].T==Palm.T);
    Recovery.Step(5.5,1,0,{.5,0.},.44f,true);
    TestTrue(TEXT("A cut removes the previous spray"),Recovery.Release[0].T<0.);
    auto Old=W;
    for (int32 I=1;I<8;++I)
        Old.Step(5.2+.2*I,1,0,{.2,0.},.5f,false);
    TestTrue(TEXT("Old surface currents expire"),Old.Splash(0).IsZero());
    FWakeTrace Kicking;
    for (int32 I=0;I<=16;I++)
    {
        const double T=1.+I*.06;
        Kicking.Step(T,1,1,{T,0.},.9f,false);
        if (I<2) Kicking.Touch(0,{.18,.4,I==0?.066:-.031});
        for (int32 J=0;J<2;J++)
            Kicking.Touch(2+J,{T-.4,.26*J,((I+2*J)%4)<2?.026:-.037});
    }
    int32 Hands=0,Feet=0;
    for (const auto& Mark:Kicking.Impact)
    {
        if (Mark.Energy>0.f && Mark.T>0.) Hands++;
        if (Mark.Energy<0.f && Mark.T>0.) Feet++;
    }
    TestTrue(TEXT("Repeated heel strikes leave the arm entry intact"),Hands==1 && Feet>=2);
    TestTrue(TEXT("Feet impart weaker positive energy to two independent heel traces"),
        Kicking.Splash(4).Z>.28 && Kicking.Splash(4).Z<.32 &&
        Kicking.Splash(5).Z>.28 && Kicking.Splash(0).Z>.67);
    Kicking.Step(2.,1,1,{150.,0.},.9f,false);
    TestTrue(TEXT("A camera cut leaves no drift"),Kicking.Splash(4).IsZero());
    W.Step(5.24,1,0,{.25,0.},.45f,false);
    W.Touch(0,{.12,.22,.003});
    W.Step(5.26,1,0,{.26,0.},.45f,false);
    W.Touch(0,{.15,.22,-.002});
    TestTrue(TEXT("Film jitter rejected"),W.Impact[1].T<0.);
    W.Step(5.27,1,0,{102.,197.},.8f,false);
    TestTrue(TEXT("Teleport resets the splashes"),W.Impact[0].T<0.);
    W.Step(5.28,2,0,{0.,0.},.8f,false);
    for (int32 Hz:{24,60,127})
    {
        for (int32 K=0;K<=Hz*2;K++)
        {
            const double T=double(K)/Hz;
            W.Step(T,2,7,{12.*FMath::Sin(T),12.*FMath::Cos(T)},.72f,K==0);
        }
        for (int32 K=0;K<4;K++)
        {
            const auto R=W.Sample(K);
            const double T=2.-(K+1)*W.Span();
            TestTrue(TEXT("Curved path contacts remain in world space"),
                FVector2D::Distance(R.P,{12.*FMath::Sin(T),12.*FMath::Cos(T)})<.03 && R.Energy>.71f);
        }
        // A player can tap V midway through a turn. The lens jumps,
        // while the boat advances by one ordinary movement step.
        auto Camera=W;
        const double D=2.+1./Hz;
        const FVector2D P{12.*FMath::Sin(D),12.*FMath::Cos(D)};
        Camera.Step(D,2,7,P,.72f,true);
        const auto Aft=Camera.Sample(2);
        const double Prior=D-3.*Camera.Span();
        TestTrue(TEXT("Changing views retains the curved wake"),Aft.Energy>.71f &&
            FVector2D::Distance(Aft.P,{12.*FMath::Sin(Prior),12.*FMath::Cos(Prior)})<.03);
        Camera.Step(D+1./Hz,2,7,P+FVector2D(4.,0.),.72f,true);
        TestEqual(TEXT("A relocation still clears the prop wash"),Camera.Sample(0).Energy,0.f);
        W.Step(1.,2,7,{0.,0.},.85f,false);
        TestTrue(TEXT("No streak after rewind"),W.Sample(1).Energy==0);
        W.Step(1.03,1,8,{0.,0.},.17f,false);
        TestTrue(TEXT("A new swimmer never inherits the previous wake"),W.Sample(0).Energy==0);
    }
    return true;
}
#endif
