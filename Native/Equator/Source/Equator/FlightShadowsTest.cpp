#include "FlightShadows.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "HAL/IConsoleManager.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorFlightShadowTest,"Equator.Vehicle.FlightShadows",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorFlightShadowTest::RunTest(const FString&)
{
    // ShadowSetup uses a primitive octree centred on (0,0). In UE 5.9
    // that root still has the old half-world extent. Both Tuas and the
    // island runway lie outside its bounds, including at street height.
    const auto* Octree=IConsoleManager::Get().FindConsoleVariable(TEXT("r.Shadow.UseOctreeForCulling"));
    if (!TestNotNull(TEXT("Shadow culling policy"),Octree)) return false;
    TestEqual(TEXT("Direction light reaches the entire atlas"),Octree->GetInt(),0);
    TestEqual(TEXT("No screen trace in economy mode"),EquatorShadows::ContactLength(0),0.f);
    TestEqual(TEXT("No screen trace in the compatibility preset"),EquatorShadows::ContactLength(1),0.f);
    const float Trace=EquatorShadows::ContactLength(3);
    TestTrue(TEXT("Film contact stays within a shoe height"),Trace>3.f && Trace<=9.f);
    for (int32 Quality=1;Quality<=3;++Quality)
    {
        const float Ground=EquatorShadows::Range(false,83400.,Quality,0.f);
        const float Low=EquatorShadows::Range(true,9000.,Quality,Ground);
        const float High=EquatorShadows::Range(true,36500.,Quality,Low);
        TestEqual(TEXT("Street detail at the top of a tower"),Ground,20200.f);
        TestTrue(TEXT("Ground inside flight shadow distance"),High>78000.f && Low>40000.f);
        TestEqual(TEXT("Taxiing"),EquatorShadows::Range(true,100.,Quality,High),Ground);
        TestEqual(TEXT("Chase camera on ascent"),EquatorShadows::Range(true,15280.,Quality,Low),Low);
        TestEqual(TEXT("Chase camera on descent"),EquatorShadows::Range(true,15280.,Quality,High),High);
        TestEqual(TEXT("Small head movement"),EquatorShadows::Range(true,4610.,Quality,Low),Low);
        TestEqual(TEXT("Economy"),EquatorShadows::Range(true,36500.,0,High),Ground);
    }
    return true;
}
#endif
