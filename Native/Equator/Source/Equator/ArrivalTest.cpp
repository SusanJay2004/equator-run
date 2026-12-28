#include "Arrival.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FArrivalTest,"Equator.World.Arrival",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FArrivalTest::RunTest(const FString&)
{
    FEquatorArrival A;
    const FVector Bay(24567.,123420.,0.);
    const FVector Hill=Bay+FVector(1200000.,-320000.,2347.);
    TestFalse(TEXT("Allow the first frame request"),A.Blocking());
    A.Visit(Bay,2.);
    TestTrue(TEXT("Local geometry requested"),A.Blocking());
    A.Step(2.25,42,200,false);
    TestTrue(TEXT("Actual fraction of visible cells"),FMath::IsNearlyEqual(A.Fraction(),.21,.00001));
    A.Step(2.4,180,200,true);
    A.Step(2.45,195,200,true);
    TestTrue(TEXT("Neighbourhood still missing pieces"),A.Blocking());
    A.Step(2.5,200,200,true);
    A.Step(2.52,200,200,true);
    A.Step(2.54,200,200,true);
    TestFalse(TEXT("Geometry stable"),A.Blocking());
    A.Step(2.67,0,0,false);
    TestTrue(TEXT("Gentle reveal"),A.Opacity()>0. && A.Opacity()<1.);
    A.Step(2.95,0,0,false);
    TestFalse(TEXT("No lingering overlay"),A.Visible());
    A.Visit(Bay+FVector(115.,17.,70000.),3.11);
    TestFalse(TEXT("Local camera or wardrobe"),A.Visible());
    A.Visit(Hill,3.25);
    TestTrue(TEXT("Cross island cut"),A.Blocking());
    A.Step(3.28,40,121,false);
    A.Visit(Bay,3.39);
    TestTrue(TEXT("Destination replacement resets progress"),A.Fraction()==0.);
    A.Step(7.1,0,0,false);
    TestFalse(TEXT("Empty region cannot lock controls"),A.Blocking());
    A.Step(7.6,0,0,false);
    TestFalse(TEXT("Reveal even in open water"),A.Visible());
    return true;
}
#endif
