#include "Verge.h"
#include "QuayMesh.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorVerge,"Equator.World.StreetFittings",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorVerge::RunTest(const FString&)
{
    const FVector Origin(-84800.,-35400.,0.);
    FQuayInstance P{Origin+FVector(113.,-279.,52.),90.f,1.37f,2};
    FTransform Frame;
    TestTrue(TEXT("Planter"),FVerge::Local(P,Origin,Frame));
    TestTrue(TEXT("Local X from survey is Y in Unreal"),Frame.TransformVector(FVector(0.,100.,0.)).Equals(FVector(-137.,0.,0.),.01));
    TestTrue(TEXT("Depth stays the same"),Frame.TransformVector(FVector(100.,0.,0.)).Equals(FVector(0.,100.,0.),.01));
    TestTrue(TEXT("Ground anchor remains in place"),(Frame.GetLocation()+Origin).Equals(P.Position,.01));
    TestTrue(TEXT("Height is unaffected"),Frame.TransformVector(FVector(0.,0.,100.)).Equals(FVector(0.,0.,100.),.01));
    P.Kind=12;
    TestFalse(TEXT("Out of range"),FVerge::Local(P,Origin,Frame));
    P.Kind=6;
    P.Scale=-1.f;
    TestFalse(TEXT("No inverse scale"),FVerge::Local(P,Origin,Frame));
    P.Scale=1.f;
    TestTrue(TEXT("Valid light"),FVerge::Local(P,Origin,Frame));
    return true;
}
#endif
