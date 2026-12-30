#if WITH_DEV_AUTOMATION_TESTS && !UE_BUILD_SHIPPING
#include "StripCapture.h"
#include "Misc/AutomationTest.h"
#include "Serialization/MemoryWriter.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorStripCapture,"Equator.Studio.LinearFrameSequence",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorStripCapture::RunTest(const FString&)
{
    TArray<uint8> Buffer;
    FMemoryWriter Sink(Buffer);
    FStripLayout Layout;
    TArray<FColor> Pair{FColor(16,32,64,255),FColor(80,90,100,255)};
    TestFalse(TEXT("Reject missing first frame"),Layout.Append(Sink,1,2,1,Pair));
    TestFalse(TEXT("Reject truncation"),Layout.Append(Sink,0,2,2,Pair));
    TestTrue(TEXT("First frame"),Layout.Append(Sink,0,2,1,Pair));
    TestFalse(TEXT("No duplicate frame"),Layout.Append(Sink,0,2,1,Pair));
    TestFalse(TEXT("No changed aspect"),Layout.Append(Sink,1,1,2,Pair));
    Pair[0]=FColor::Green;
    TestTrue(TEXT("Second frame"),Layout.Append(Sink,1,2,1,Pair));
    TestEqual(TEXT("Two opaque pairs"),Buffer.Num(),16);
    if(Buffer.Num()==16)
    {
        TestEqual(TEXT("BGRA order"),int32(Buffer[0]),64);
        TestEqual(TEXT("Red"),int32(Buffer[2]),16);
        TestEqual(TEXT("Next frame"),int32(Buffer[9]),255);
    }
    Sink.SetError();
    TestFalse(TEXT("An I/O error aborts the strip"),Layout.Append(Sink,2,2,1,Pair));
    TestEqual(TEXT("Only complete frames advance"),Layout.Count,2);
    return true;
}
#endif
