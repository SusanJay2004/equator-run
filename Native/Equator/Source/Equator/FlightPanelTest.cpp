#include "FlightPanel.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FFlightPanelTest,"Equator.Vehicle.FlightPanel",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FFlightPanelTest::RunTest(const FString&)
{
    const auto Ground=FFlightPanel::Read(FQuat::Identity, -137.);
    TestEqual(TEXT("Sea level, still in flight display mode"),Ground.B,1.f);
    TestEqual(TEXT("Horizon at rest"),Ground.R,0.f);
    TestEqual(TEXT("No bank on the runway"),Ground.G,0.f);
    for (const double Yaw : {0.,-96.,162.})
    {
        const FQuat Heading=FRotator(0.,Yaw,0.).Quaternion();
        const FQuat Tilt=FRotator(12.,0.,34.).Quaternion();
        const auto Live=FFlightPanel::Read(Heading*Tilt,43641.);
        TestTrue(TEXT("Nose up: horizon moves down"),
            FMath::IsNearlyEqual(FMath::RadiansToDegrees(Live.R),12.f,.001f));
        TestTrue(TEXT("Bank right: horizon rises on the right"),
            FMath::IsNearlyEqual(FMath::RadiansToDegrees(Live.G),-34.f,.001f));
        TestEqual(TEXT("Round metres above the sea, plus mode bit"),Live.B,439.f);
    }
    return true;
}
#endif
