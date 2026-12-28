#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "ApplianceRig.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorApplianceBounds,"Equator.Motion.AerialCage",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorApplianceBounds::RunTest(const FString& Params)
{
    const FTransform At(FRotator(0,91,0),FVector(240580.0,-90600.0,610.0));
    const FBoxSphereBounds Cab(FBox(FVector(-532,-135,-8),FVector(535,135,391)));
    const auto Chassis=Cab.TransformBy(At);
    const FTransform Outer[] = {
        FTransform(FVector(0.0,-2300.0,1830.0)),
        FTransform(FVector(419.0,334.0,-15.0)),
        FTransform(FVector(-260.0,-337.0,-15.0))
    };
    const auto Bounds=UApplianceRig::Sweep(Chassis,At,MakeArrayView(Outer));
    TestTrue(TEXT("keeps wheels"),Bounds.GetBox().IsInsideOrOn(Chassis.GetBox().Min));
    TestTrue(TEXT("across the road"),Bounds.GetBox().IsInside(At.TransformPosition(FVector(63.,-2364.,1947.))));
    TestTrue(TEXT("outboard jack"),Bounds.GetBox().IsInside(At.TransformPosition(FVector(419.,359.,-21.))));
    TestTrue(TEXT("only extends along deployed axes"),Bounds.BoxExtent.Y<810.);
    const auto Home=UApplianceRig::Sweep(Chassis,At,{});
    TestTrue(TEXT("stowed with no pose"),Home.BoxExtent.Equals(Chassis.BoxExtent,.05));
    return true;
}
#endif
