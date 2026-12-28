#include "Monsoon.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorHorizon,
    "Equator.Lighting.Horizon",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorHorizon::RunTest(const FString&)
{
    const auto Dawn=FEquatorSky::Calculate(.8f,88.f,.15f,.04f,0.f,0.f);
    const auto Noon=FEquatorSky::Calculate(72.f,305.f,.14f,.09f,0.f,0.f);
    const auto Night=FEquatorSky::Calculate(-55.f,358.f,.14f,.0f,0.f,0.f);
    const auto Storm=FEquatorSky::Calculate(72.f,305.f,1.f,.842f,1.f,0.f);
    TestTrue(TEXT("An easterly sun casts shadows to the west"),Dawn.Direct.Vector().Y<-.97);
    TestTrue(TEXT("Noon shadows point down"),Noon.Direct.Vector().Z<-.89);
    TestTrue(TEXT("Illuminated lunar atmosphere"),Night.Lunar>0. && Night.Solar==0.);
    TestTrue(TEXT("Night time street lamps"),Night.Night>.98f && Noon.Night<.01f);
    TestTrue(TEXT("Squall reduces direct sun"),Storm.Solar<Noon.Solar*.53f);
    TestTrue(TEXT("View distance shortens in a heavy shower"),Storm.Density>Noon.Density);
    for(int J=-90;J<90;J++)
    {
        auto A=FEquatorSky::Calculate(J,211.f,.9f,.4f,.32f,.05f);
        auto B=FEquatorSky::Calculate(J+.01f,211.f,.9f,.4f,.32f,.05f);
        TestTrue(TEXT("No discontinuity along the horizon"),FMath::Abs(A.Solar-B.Solar)<.05f&&FMath::Abs(A.Night-B.Night)<.012f);
        TestTrue(TEXT("Valid exposure"),A.Solar>=0.f&&FMath::IsFinite(A.Air.R+A.Air.G+A.Air.B));
    }
    return true;
}
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorSatellite,
    "Equator.Lighting.Moonlight",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorSatellite::RunTest(const FString&)
{
    auto Sky=FEquatorSky::Calculate(-49.f,110.f,.2f,.09f,0.f,0.f);
    const auto Soft=Sky.Satellite;
    const float Ref=Sky.Lunar;
    Sky.Moonlight(FVector(.6,0,-.8),.96f);
    TestTrue(TEXT("Below-horizon moon leaves soft indirect fill"),Sky.Satellite.Equals(Soft,.002f) && Sky.Lunar>.5f*Ref);
    Sky=FEquatorSky::Calculate(-49.f,110.f,.2f,.09f,0.f,0.f);
    Sky.Moonlight(FVector(0,.8,.6),.995f);
    TestTrue(TEXT("The light comes from the visible moon"),Sky.Satellite.Vector().Equals(FVector(0,-.8,-.6),.00005));
    TestTrue(TEXT("Full moon contributes a key light"),Sky.Lunar>.96f*Ref);
    auto Thin=FEquatorSky::Calculate(-49.f,110.f,.2f,.09f,0.f,0.f);
    Thin.Moonlight(FVector(0,.8,.6),.02f);
    TestTrue(TEXT("Narrow crescents are dimmer"),Thin.Lunar<Sky.Lunar*.85f);
    return true;
}
#endif
