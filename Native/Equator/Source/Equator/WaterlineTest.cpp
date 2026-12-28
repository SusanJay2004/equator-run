#include "Waterline.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorWaterline,"Equator.Lighting.Waterline",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorWaterline::RunTest(const FString&)
{
    using namespace EquatorWaterline;
    FFilm Scene;
    const FVector P(-40000.,91230.,219.);
    TestFalse(TEXT("Dry asphalt"),Scene.Begin(0.,.14f,.0f,false));
    TestTrue(TEXT("Wet asphalt"),Scene.Begin(.02,.95f,.3f,false));
    Scene.Step(0,P,0.,true);
    for (int I=2;I<15;I++)
    {
        Scene.Begin(.02*I,.95f,.3f,false);
        Scene.Step(0,P,0.,true);
    }
    TestEqual(TEXT("No splash from an idle foot"),Scene.Bursts.Num(),0);
    Scene.Begin(.30,.95f,.3f,false);
    Scene.Step(0,P+FVector(6,0,14),14.,true);
    Scene.Begin(.34,.95f,.3f,false);
    Scene.Step(0,P+FVector(12,0,2),2.,true);
    TestEqual(TEXT("A single heel strike"),Scene.Bursts.Num(),1);
    for(int I=18;I<21;I++)
    {
        Scene.Begin(.02*I,.95f,.3f,false);
        Scene.Step(0,P+FVector(12,0,2),2.,true);
    }
    TestEqual(TEXT("Held for more than one frame"),Scene.Bursts.Num(),1);
    TestTrue(TEXT("The ripple stays at the contact point"),Scene.Bursts[0].At.Equals(P+FVector(12,0,0),.001));
    TestFalse(TEXT("Paused"),Scene.Begin(.4,.95f,.3f,false));
    Scene.Begin(.43,.95f,.3f,true);
    TestEqual(TEXT("No trail across a cut"),Scene.Bursts.Num(),0);
    int Reference=-1;
    for (int Hz : {30,60,120})
    {
        FFilm Wheels;
        int Total=0;
        for (int I=0;I<=Hz;++I)
        {
            const double T=double(I)/Hz;
            Wheels.Begin(T,1.f,1.f,false);
            const FVector Site=P+FVector(1900.*T,0,0);
            Wheels.Axle(0,0,Site,FQuat::Identity,19.f,0.f,1.f);
            for (const auto& Arc:Wheels.Bursts)
            {
                TestTrue(TEXT("No water ahead of the moving vehicle"),Arc.At.X<Site.X-130.);
                TestTrue(TEXT("Matches rear wheel track"),FMath::Abs(FMath::Abs(Arc.At.Y-Site.Y)-82.)<.5);
                TestTrue(TEXT("Stays on ground"),FMath::Abs(Arc.At.Z-P.Z)<.2);
            }
            TestTrue(TEXT("Bounded quads"),Wheels.Bursts.Num()<=FFilm::MaxBursts);
            Total+=Wheels.Spawned;
        }
        if (Reference<0)Reference=Total;
        TestTrue(TEXT("Arc spacing depends on distance, not refresh rate"),FMath::Abs(Reference-Total)<=2 && Total>60);
        TestTrue(TEXT("The player leaves two short trails"),Wheels.Marks.Num()>12 && Wheels.Marks.Num()<=FFilm::MaxMarks);
        for (const auto& Trail:Wheels.Marks)
        {
            TestTrue(TEXT("Continuous film"),FMath::Abs((Trail.B-Trail.A).Length()-FFilm::Pitch)<.01);
        }
        Wheels.Begin(1.01,.07f,0.f,false);
        TestEqual(TEXT("Drying road clears old track"),Wheels.Marks.Num(),0);
    }
    FFilm Bike;
    Bike.Begin(0.,1.f,1.f,false);
    Bike.Axle(0,9,P,FQuat::Identity,15.f,0.f,1.f);
    Bike.Begin(.08,1.f,1.f,false);
    Bike.Axle(0,9,P+FVector(120,0,0),FQuat::Identity,15.f,0.f,1.f);
    TestTrue(TEXT("Two-wheelers also displace water"),Bike.Bursts.Num()>0);
    for(const auto& A:Bike.Bursts)TestTrue(TEXT("One wheel line"),FMath::Abs(A.At.Y-P.Y)<.001);
    Bike.Begin(.09,1.f,1.f,false);
    Bike.Axle(0,9,P+FVector(29000,0,0),FQuat::Identity,15.f,0.f,1.f);
    TestEqual(TEXT("No interpolation through a teleport"),Bike.Spawned,0);
    return true;
}
#endif
