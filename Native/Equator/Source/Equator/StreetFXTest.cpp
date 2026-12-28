#include "StreetFX.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FStreetRainCoherence,"Equator.Lighting.Showers",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FStreetRainCoherence::RunTest(const FString&)
{
    for(int I=-25;I<=25;I++)
    {
        double At=I*97216.345;
        const double A=FStreetFX::NearCamera(At+231.,At,4200.);
        const double B=FStreetFX::NearCamera(At+231.,At+47.,4200.);
        const double C=FStreetFX::NearCamera(At+231.+4200.*I,At,4200.);
        TestTrue(TEXT("A drop is fixed in the street as the driver moves"),FMath::Abs(A-B)<.0001);
        TestTrue(TEXT("Periodic rain volume"),FMath::Abs(A-C)<.0001);
        for (double X : {-12789.,-2099.,-33.,125.,8762.})
        {
            const double T=FStreetFX::NearCamera(At+X,At,4200.);
            TestTrue(TEXT("Drop remains close to camera"),FMath::Abs(T-At)<=2100.0001);
        }
    }
    TestTrue(TEXT("Off in sunlight"),FStreetFX::LampDrive(FLinearColor(0.f,.2f,0.f))<.008f);
    TestTrue(TEXT("Light rain in daytime"),FStreetFX::LampDrive(FLinearColor(.0f,.93f,.48f))>.05f);
    TestTrue(TEXT("Full power in darkness"),FStreetFX::LampDrive(FLinearColor(1.f,.1f,.0f))>.97f);
    return true;
}
#endif
