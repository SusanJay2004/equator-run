#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "MenuText.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FMenuTextTest,"Equator.Interface.LineBreaks",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FMenuTextTest::RunTest(const FString& Params)
{
    auto Check=[this](int32 Limit,const FString& Source,const FString& Expected){
        TArray<FString> Lines;
        const int32 Count=EquatorUI::FlowCopy(Source,Limit,
            [](const FString& T){return double(T.Len());},
            [&Lines](const FString& T,int32){Lines.Add(T);});
        TestEqual(*Source,FString::Join(Lines,TEXT("|")),Expected);
        TestEqual(TEXT("Actual row count"),Count,Lines.Num());
    };
    Check(6,TEXT("这是 2070 年"),TEXT("这是|2070 年"));
    Check(6,TEXT("出发 S$1,580"),TEXT("出发|S$1,58|0"));
    Check(8,TEXT("余额 S$1,580"),TEXT("余额|S$1,580"));
    Check(8,TEXT("试用 AK-47 视角"),TEXT("试用 AK-47|视角"));
    Check(8,TEXT("到 Hill Street"),TEXT("到 Hill|Street"));
    Check(4,TEXT("现在出发，走吗？"),TEXT("现在出发，|走吗？"));
    Check(4,TEXT("前往站《海岸》"),TEXT("前往站|《海岸》"));
    Check(8,TEXT("沿河行走   V 看车厢"),TEXT("沿河行走|V 看车厢"));
    Check(8,TEXT("开车\r\n\n回家"),TEXT("开车||回家"));
    Check(2,TEXT("ABCDE"),TEXT("AB|CD|E"));
    Check(0,TEXT("岛"),TEXT("岛"));
    Check(8,TEXT(""),TEXT(""));
    return true;
}
#endif
