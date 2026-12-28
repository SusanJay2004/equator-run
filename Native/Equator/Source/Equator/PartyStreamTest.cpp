#include "PartyStream.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorPartyTest,"Equator.Motion.PartyStream",EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorPartyTest::RunTest(const FString&)
{
    using Row=FPartyStream;
    TArray<float> Stream;
    Stream.SetNumZeroed(Row::Values*2+49);
    Stream[Row::Count]=7;
    const int Second=Row::Read(Stream,0).Num();
    TestEqual(TEXT("Seven animated pivots"),Second,Row::Values+49);
    TestEqual(TEXT("Walker following the car"),Row::Read(Stream,Second).Num(),Row::Values);
    TestEqual(TEXT("No read past tail"),Row::Read(Stream,Second+1).Num(),0);
    TestEqual(TEXT("Reject negative offsets"),Row::Read(Stream,-1).Num(),0);
    Stream[Second+Row::Count]=1;
    TestEqual(TEXT("Reject truncated bike"),Row::Read(Stream,Second).Num(),0);
    Stream[Row::Count]=2.5f;
    TestEqual(TEXT("Reject a fractional pivot"),Row::Read(Stream,0).Num(),0);
    TestTrue(TEXT("No collision with taxi traffic"),!Row::Driver(8000002) && Row::Driver(Row::DriverKey+7) && !Row::Driver(Row::DriverKey+8));
    return true;
}
#endif
