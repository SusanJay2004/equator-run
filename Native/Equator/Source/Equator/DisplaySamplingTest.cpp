#include "DisplaySampling.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "HAL/IConsoleManager.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorSamplingTest,"Equator.Rendering.DisplaySampling",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorSamplingTest::RunTest(const FString&)
{
    using EquatorSampling::HistoryPercent;
    TestNotNull(TEXT("TSR available"),IConsoleManager::Get().FindConsoleVariable(TEXT("r.TSR.History.ScreenPercentage")));
    TestEqual(TEXT("Full film history"),HistoryPercent(3,1920,1080,8188,true),200);
    TestEqual(TEXT("QHD film history"),HistoryPercent(3,2560,1440,8188,true),150);
    TestEqual(TEXT("Native UHD history"),HistoryPercent(3,3840,2160,12288,true),100);
    TestEqual(TEXT("Compatibility path"),HistoryPercent(3,1920,1080,8188,false),100);
    TestEqual(TEXT("Absent display"),HistoryPercent(3,0,0,8192,true),100);
    for(int Tier=0;Tier<3;++Tier)
        TestEqual(TEXT("Preserve frame budget outside film mode"),HistoryPercent(Tier,1920,1080,12288,true),100);
    for(const int MiB : {0,4096,6140,8188,12288,24576})
    {
        for(const auto Screen : {FIntPoint(1024,768),FIntPoint(1280,720),FIntPoint(1920,1080),FIntPoint(1920,1200),
            FIntPoint(2560,1440),FIntPoint(3440,1440),FIntPoint(5120,1440),FIntPoint(8192,1440),FIntPoint(7680,4320)})
        {
            const int N=HistoryPercent(3,Screen.X,Screen.Y,MiB,true);
            TestTrue(TEXT("Supported scale"),N>=100 && N<=200);
            if(MiB<5120)TestEqual(TEXT("Small or unknown GPU"),N,100);
            if(N==100)continue;
            const int W=(Screen.X*N+99)/100,H=(Screen.Y*N+99)/100;
            const int Budget=MiB>=7168 ? 3840*2160 : 2688*1512;
            TestTrue(TEXT("History fits output budget"),W<=8192 && H<=8192 && W*H<=Budget);
        }
    }
    return true;
}
#endif
