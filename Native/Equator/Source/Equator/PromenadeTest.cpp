#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "Promenade.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorPromenade,"Equator.World.Promenade",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorPromenade::RunTest(const FString& Parameters)
{
    TArray<uint8> Data;
    if(!TestTrue(TEXT("Animated sites installed"),FFileHelper::LoadFileToArray(Data,*(FPaths::ProjectContentDir()/TEXT("IsleData/Promenade.eam")))))return false;
    FPromenade Coast;
    TestFalse(TEXT("Refuse partial data"),Coast.Read(MakeArrayView(Data).Left(43)));
    if(!TestTrue(TEXT("Load moving sites"),Coast.Read(Data)))return false;
    TestEqual(TEXT("Eight original fountain fields"),Coast.Springs.Num(),8);
    TestEqual(TEXT("Merlion droplets"),Coast.Springs[1].Particles,1442);
    TestTrue(TEXT("Merlion requires a significant flight"),Coast.Springs[1].Data->Bounds.GetSize().Size()>1400.);
    TestTrue(TEXT("Jewel waterfall reaches the basin"),Coast.Springs.Last().Data->Bounds.GetSize().Z>3800.);
    const FVector Pivot=Coast.Rigs[0].Pivot;
    for(double Time:{0.,183.,450.,769.,1650.,1800.,48000.})
    {
        FVector Mean=FVector::ZeroVector;
        for(int32 I=0;I<28;++I)
        {
            const FTransform M=Coast.Cabin(I,Time);
            Mean+=M.GetLocation();
            TestTrue(TEXT("Level gondola"),M.GetRotation().Equals(FQuat::Identity));
            TestTrue(TEXT("Constant radius"),FMath::Abs(FVector::Distance(M.GetLocation(),Pivot)-7295.4)<.4);
        }
        TestTrue(TEXT("Symmetric cabins"),FVector::Dist(Mean/28.,Pivot)<.001);
    }
    TestTrue(TEXT("Quarter revolution"),FMath::Abs(Coast.Cabin(0,450).GetLocation().Z-Pivot.Z-7295.4)<.4);
    TestTrue(TEXT("Full turn"),Coast.Cabin(0,1800).Equals(Coast.Cabin(0,0)));
    return !HasAnyErrors();
}
#endif
