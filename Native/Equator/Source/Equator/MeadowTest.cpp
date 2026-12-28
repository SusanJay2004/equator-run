#include "Meadow.h"
#include "QuayMesh.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorMeadow,"Equator.World.TerrainPatches",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorMeadow::RunTest(const FString&)
{
    const FVector Origin(871200.,-1843498.,0.);
    for (uint32 Id=0;Id<8;Id++)
    {
        FQuayInstance P{Origin+FVector(739.,124.,857.),FMath::RadiansToDegrees(.091f),-.124f,Id};
        FTransform Mat;
        TestTrue(TEXT("Both source windings"),FMeadow::FrameOf(P,Origin,Mat));
        TestTrue(TEXT("Base corner"),(Mat.GetLocation()+Origin).Equals(P.Position,.001));
        for (FVector Q : {FVector(-675.,25.,0.),FVector(-65.,710.,0.),FVector(-201.,178.,0.)})
        {
            const FVector T=Mat.TransformVector(Q);
            TestTrue(TEXT("Plane matches gradient"),FMath::Abs(T.Z+T.X*.091+T.Y*.124)<.002);
            TestTrue(TEXT("Orientation sign"),Id<4 ? T.X<0. && T.Y>0. : T.X>0. && T.Y<0.);
        }
    }
    FQuayInstance Invalid{Origin,0,0,8};
    FTransform Mat;
    TestFalse(TEXT("No grass over a tree grate"),FMeadow::FrameOf(Invalid,Origin,Mat));
    Invalid.Kind=2;
    Invalid.Scale=.85f;
    TestFalse(TEXT("Reject cliff"),FMeadow::FrameOf(Invalid,Origin,Mat));
    for(uint32 Kind : {8u,9u})
    {
        const FQuayInstance Pit{Origin,41.5f,1.32f,Kind};
        const FTransform Basis=FMeadow::Projection(Pit);
        auto Contains=[&](const FVector& P)
        {
            return Basis.InverseTransformPosition(Origin+P).GetAbsMax()<=1.;
        };
        TestTrue(TEXT("Ground under root"),Contains(FVector(19.,62.,-1.1)));
        TestEqual(TEXT("Only soft earth crosses a 14 cm rise"),Contains(FVector(-57.,68.,14.)),Kind==9);
        TestFalse(TEXT("No overhead receiver"),Contains(FVector(0.,0.,81.)));
    }
    return true;
}
#endif
