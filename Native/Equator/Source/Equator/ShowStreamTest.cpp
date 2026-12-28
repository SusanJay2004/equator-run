#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "ShowStream.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorShowStream,"Equator.World.ShowBuffers",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorShowStream::RunTest(const FString& Params)
{
    int32 End=0;
    using namespace EquatorShow;
    TestTrue(TEXT("river, audience and otters"),Tail(411+2400*6,195,216,2400,End));
    TestEqual(TEXT("no light in fauna poses"),End,411);
    TestFalse(TEXT("one missing scalar"),Tail(410+2400*6,195,216,2400,End));
    TestFalse(TEXT("over capacity"),Tail(20*MaxLights,195,0,MaxLights+1,End));
    TestFalse(TEXT("negative point count"),Tail(290,195,1,-1,End));
    TestTrue(TEXT("millisecond key"),PrintId(1798491728456LL));
    TestFalse(TEXT("no parent component"),PrintId(-3));
    TestFalse(TEXT("no extra digits"),PrintId(10000000000000LL));
    return true;
}
#endif
