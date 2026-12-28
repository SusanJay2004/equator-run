#include "Registration.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorRegistration,"Equator.Vehicles.IndividualMarks",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorRegistration::RunTest(const FString&)
{
    const auto Tag=FVehicleMark::Design(8191,3);
    TestEqual(TEXT("Personal car"),int32(Tag.G),2070);
    TestTrue(TEXT("Carry identity through traffic to hero"),FVehicleMark::Design(793,14).Equals(FVehicleMark::Design(793,0)));
    TestTrue(TEXT("SUV bodywork keeps registration"),FVehicleMark::Design(112,16).Equals(FVehicleMark::Design(112,1)));
    TestTrue(TEXT("Street car keeps its registration even when SE lamps are on"),FVehicleMark::Design(972,17).Equals(FVehicleMark::Design(972,3)));
    TSet<int32> Series;
    int32 Alternate=0;
    for(int32 Id=0;Id<8192;Id++)
    {
        const auto Label=FVehicleMark::Design(Id,2);
        const int32 Prefix=int32(Label.R),Suffix=int32(Label.B)%40;
        const int32 Number=int32(Label.G);
        if(Label.B>=40)++Alternate;
        if(Number<1000||Number>9999||Prefix/1600>36||Prefix%40>36||Suffix<10||Suffix>35)
        {
            AddError(TEXT("Plate cell out of range")); return false;
        }
        Series.Add(Number*2+int32(Label.B>=40));
    }
    TestTrue(TEXT("Distinct city traffic"),Series.Num()>=8191);
    TestTrue(TEXT("Both reflective and dark paint"),Alternate>2500&&Alternate<6600);
    TestTrue(TEXT("Bus prefix"),int32(FVehicleMark::Design(73,8).R)%40==36);
    return !HasAnyErrors();
}
#endif
