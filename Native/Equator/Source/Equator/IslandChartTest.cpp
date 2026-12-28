#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "IslandChart.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorChartTest,"Equator.Navigation.Chart",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorChartTest::RunTest(const FString& Params)
{
    for(const bool bRound:{false,true})
    {
        const auto Pin=FVector2D(196.31,211.72);
        const auto Here=FVector2D(-18899.1,-6873.15);
        const FVector2D Ext=bRound?FVector2D(109.,109.):FVector2D(172.,102.);
        for(double Yaw:{-3.13,0.,1.24,6.6})
        {
            FChartView Map(Here,Pin,Ext,1.472,Yaw,bRound);
            TestTrue(TEXT("registered centre"),Map.Project(Here).Equals(Pin,.0001));
            const auto Beacon=Here+FVector2D(93.72,-92.24);
            TestTrue(TEXT("screen to survey roundtrip"),Map.World(Map.Project(Beacon)).Equals(Beacon,.0001));
            const auto Ahead=Map.Project(Here+FVector2D(FMath::Sin(Yaw),-FMath::Cos(Yaw)));
            TestTrue(TEXT("heading points upwards"),Ahead.Equals(Pin-FVector2D(0.,1.472),.0001));
            auto A=Pin+FVector2D(-522.,0.),B=Pin+FVector2D(87.5,0.);
            TestTrue(TEXT("route intersects radar"),Map.Crop(A,B));
            TestTrue(TEXT("route begins on rim"),A.Equals(Pin-FVector2D(Ext.X,0.),.0001));
            const auto D=Map.Clamp(Pin+FVector2D(307.,290.),4.);
            TestTrue(TEXT("marker remains on screen"),Map.Contains(D,3.99));
            A=Pin+FVector2D(-483.,-172.); B=Pin+FVector2D(423.,-114.);
            TestFalse(TEXT("route outside"),Map.Crop(A,B));
        }
    }
    return true;
}
#endif
