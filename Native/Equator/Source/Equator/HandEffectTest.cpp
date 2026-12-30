#include "HandEffect.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FHandEffectTest,"Equator.Cast.HandEffect",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FHandEffectTest::RunTest(const FString&)
{
    using namespace EquatorGlove;
    FTransform Pose[27];
    for(auto& X:Pose) X=FTransform::Identity;
    const FTransform Actor(FRotator(-17.,81.,3.),FVector(-230563.,36728.,975.),FVector(.947));
    Pose[2]=FTransform(FRotator(9.,.5,-2.),FVector(0.,1.,17.));
    Pose[11]=FTransform(FRotator(-1.,24.,8.),FVector(15.,-4.,32.));
    const FTransform Wrist=Pose[11]*Pose[2]*Actor;
    for(double Angle:{0.,.18,2.47,5.24,178.})
    {
        const auto Rotary=Outlet(Actor,Pose,true,Angle,.76f);
        const auto Rig=Attachment(true,Angle,1.f,.76f)*Wrist;
        const FVector At=Rig.InverseTransformPosition(Rotary);
        const double Z=At.Dot(Axis);
        TestTrue(TEXT("End of the rotating cluster"),FMath::Abs(Z-51.6)<.002);
        TestTrue(TEXT("One socket off centre"),FMath::Abs((At-Axis*Z).Size()-6.1)<.002);
        const auto Fixed=Outlet(Actor,Pose,false,Angle,.76f);
        const auto Rifle=Attachment(false,0.,1.f,.76f)*Wrist;
        TestTrue(TEXT("Rifle socket follows this pose"),Rifle.InverseTransformPosition(Fixed).Equals(FVector(7.18341,-8.61444,-67.08598),.002));
    }
    return true;
}
#endif
