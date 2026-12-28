#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "StreetViewport.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FStreetSearchTest,"Equator.Navigation.SearchText",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FStreetSearchTest::RunTest(const FString& Params)
{
    for (const TCHAR* Name:{TEXT("post=9"),TEXT("drink=3"),TEXT("train=10"),TEXT("little-india"),
        TEXT("牛车水"),TEXT("1.28425，103.86025"),TEXT("Maxwell Road"),TEXT("St. John's")})
    {
        const FString Text(Name);
        for (TCHAR C:Text)TestTrue(TEXT("Keyboard accepts place name"),UStreetViewport::Accept(C));
        TestEqual(TEXT("Paste trims outside whitespace only"),UStreetViewport::MapPaste(TEXT("  ")+Text+TEXT("\r\n")),Text);
    }
    TestFalse(TEXT("Control characters do not reach the search box"),UStreetViewport::Accept(22));
    TestTrue(TEXT("No multiple lines"),UStreetViewport::MapPaste(TEXT("nus\r\nntu")).IsEmpty());
    TestTrue(TEXT("No commands"),UStreetViewport::MapPaste(TEXT("train=6;quit")).IsEmpty());
    TestTrue(TEXT("Oversized text ignored"),UStreetViewport::MapPaste(FString::ChrN(68,TCHAR('x'))).IsEmpty());
    return true;
}
#endif
