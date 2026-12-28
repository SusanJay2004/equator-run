#include "Wear.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorWear,"Equator.Lighting.PersonalWeather",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorWear::RunTest(const FString&)
{
    const FLinearColor Sky(.52f,.94f,.78f,1.f);
    const auto AtHome=FWear::Compose(Sky,FLinearColor(0,0,0,0));
    TestTrue(TEXT("An indoor jacket is dry despite wet roads"),AtHome.Coat.G==0 && AtHome.Coat.B==0);
    TestEqual(TEXT("Ambient night response retained"),AtHome.Coat.R,Sky.R);
    const auto Warm=FWear::Compose(Sky,FLinearColor(.4f,.7f,.9f,0.f));
    TestEqual(TEXT("Residual water"),Warm.Skin.G,.4f);
    TestTrue(TEXT("Perspiring, no fresh drops"),Warm.Skin.B>.8f && Warm.Eye.B==0 && Warm.Coat.B==0);
    const auto Umbrella=FWear::Resident(Sky,true);
    const auto Open=FWear::Resident(Sky,false);
    TestTrue(TEXT("Umbrella shields, jacket still damp"),Umbrella.Skin.G<Open.Skin.G*.25f && Umbrella.Coat.G>0);
    TestTrue(TEXT("Hair hydration bound"),Open.Hair>=0 && Open.Hair<=1);
    return true;
}
#endif
