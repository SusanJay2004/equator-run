#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "Transit.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorTransit,"Equator.World.Transit",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorTransit::RunTest(const FString& Parameters)
{
    FIslandTransit Trains;
    TestFalse(TEXT("Corrupt manifest"),Trains.Read({}));
    if(!TestTrue(TEXT("Timetable and rolling stock installed"),Trains.Load()))return false;
    int32 Count=0;
    TMap<FString,int32> Lines;
    double Travel=0,Turn=0;
    for(const auto& G:Trains.Groups)
    {
        Count+=G.Entries.Num();
        Lines.FindOrAdd(G.Name)+=G.Entries.Num();
        for(auto& Entry:G.Entries)
        {
            const FTransform Zero=G.Pose(Entry,0.);
            TestTrue(TEXT("Full period closes at identical transform"),Zero.Equals(G.Pose(Entry,G.Seconds)));
            for(int32 I=0;I<G.Frames;++I)
            {
                const FTransform A=G.Pose(Entry,(I+.25)*double(G.Seconds)/G.Frames);
                const FTransform B=G.Pose(Entry,(I+1.25)*double(G.Seconds)/G.Frames);
                Travel=FMath::Max(Travel,FVector::Dist(A.GetLocation(),B.GetLocation()));
                Turn=FMath::Max(Turn,FMath::RadiansToDegrees(A.GetRotation().AngularDistance(B.GetRotation())));
                if(A.ContainsNaN()||!A.GetRotation().IsNormalized()){AddError(G.Name+TEXT(": invalid pose"));return false;}
            }
        }
    }
    TestEqual(TEXT("Twelve Sentosa carriages"),Lines.FindRef(TEXT("Sentosa")),12);
    TestEqual(TEXT("Airport shuttle"),Lines.FindRef(TEXT("Skytrain")),3);
    TestEqual(TEXT("Cable cars"),Lines.FindRef(TEXT("Cable")),42);
    TestEqual(TEXT("Crane hoist assemblies"),Lines.FindRef(TEXT("Crane")),60);
    TestEqual(TEXT("Scheduled air passenger services"),Lines.FindRef(TEXT("AirLink")),17);
    TestEqual(TEXT("Service quadcopters"),Lines.FindRef(TEXT("Courier")),13);
    TestTrue(TEXT("Regional moving landmarks"),Count>=179);
    for(const auto& G:Trains.Groups)
    {
        const bool IsShuttle=G.Name==TEXT("Skytrain");
        if(!IsShuttle&&G.Name!=TEXT("Sentosa"))continue;
        for(int32 J=1;J<G.Entries.Num();J+=IsShuttle?1:2)
        {
            for(int32 I=0;I<G.Frames*2;++I)
            {
                const double T=I*double(G.Seconds)/(G.Frames*2.);
                const FVector A=G.Pose(G.Entries[J-1],T).GetLocation();
                const FVector B=G.Pose(G.Entries[J],T).GetLocation();
                const double Gap=FVector::Dist(A,B);
                if(Gap<1238.||Gap>1297.)
                {
                    AddError(FString::Printf(TEXT("%s coupler %.1f cm at %.2f"),*G.Name,Gap,T));
                    return false;
                }
            }
        }
    }
    TestTrue(TEXT("No instantaneous jump from one station to the other"),Travel<480.);
    TestTrue(TEXT("No abrupt half turn"),Turn<57.);
    AddInfo(FString::Printf(TEXT("%d tracks, max offset %.1f cm, rotation %.1f deg"),Count,Travel,Turn));
    return !HasAnyErrors();
}
#endif
