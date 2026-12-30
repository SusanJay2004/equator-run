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
    A.Visit(Hill,8.);
    A.Step(10.7,47,109,false);
    A.Step(11.2,87,109,false);
    TestTrue(TEXT("Keep the cover while the landing surfaces are arriving"),A.Blocking());
    A.Step(11.26,109,109,true);
    A.Step(11.28,109,109,true);
    A.Step(11.30,109,109,true);
    TestFalse(TEXT("Reveal a slow crossing as soon as the cells settle"),A.Blocking());
    A.Visit(Bay,12.);
    A.Step(12.5,4,45,false);
    A.Step(20.2,4,45,false);
    TestFalse(TEXT("A damaged archive cannot lock the player out"),A.Blocking());
    A.Visit(Hill,21.);
    A.Step(21.1,3,210,false);
    A.Step(28.68,159,210,false);
    A.Step(28.83,167,210,false);
    TestTrue(TEXT("A busy disk must not expose a missing road during active progress"),A.Blocking());
    A.Step(29.,210,210,true);
    A.Step(29.02,210,210,true);
    A.Step(29.04,210,210,true);
    TestFalse(TEXT("No fixed delay after the last surface"),A.Blocking());
    A.Visit(Bay,31.);
    A.Step(31.12,3,290,false);
    A.Step(38.65,155,290,false);
    A.Step(38.92,159,290,false);
    TestTrue(TEXT("Bridge streaming gets the same grace period"),A.Blocking());
    A.Step(41.22,159,290,false);
    TestFalse(TEXT("A real stall expires even if decoding previously advanced"),A.Blocking());
    A.Visit(Hill,42.);
    for (int K=1; K<19; ++K) A.Step(42.+K,K,400,false);
    TestFalse(TEXT("Bound the total wait even on pathological storage"),A.Blocking());
    return true;
}
#endif
