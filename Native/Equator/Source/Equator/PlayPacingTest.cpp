#include "PlayPacing.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FPlayPacingTest,"Equator.Motion.ForegroundPolicy",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FPlayPacingTest::RunTest(const FString&)
{
    using P=FPlayPacing;
    TestTrue(TEXT("Playing on mains"),P::Request(true,false,true));
    TestFalse(TEXT("Window lost focus"),P::Request(false,false,true));
    TestFalse(TEXT("Pause menu"),P::Request(true,true,true));
    TestFalse(TEXT("Battery"),P::Request(true,false,false));
    TestEqual(TEXT("Request interactive speed"),P::Control(true,false,0,0),1u);
    TestEqual(TEXT("Retain timer resolution control"),P::Control(true,false,4,4),5u);
    TestEqual(TEXT("Return only our flag"),P::Control(false,true,5,4),4u);
    TestEqual(TEXT("Pre-existing high policy"),P::Control(false,false,1,0),1u);
    TestEqual(TEXT("Manual change while running"),P::Control(false,true,1,1),1u);
    TestEqual(TEXT("Existing efficiency mode"),P::Control(true,false,1,1),1u);
    TestEqual(TEXT("Already released"),P::Control(false,true,0,0),0u);
    return true;
}
#endif
