#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "StreetTiming.h"
#include "Dom/JsonObject.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorStreetTiming,"Equator.Motion.StreetTiming",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorStreetTiming::RunTest(const FString& Params)
{
    for(const int32 HZ : {30,60,90,120,144})
    {
        double Next=0.;
        int32 Rendered=0,Miss=0,Hold=0;
        for(int32 Frame=0;Frame<HZ*10;Frame++)
        {
            const double Now=70.+double(Frame)/HZ+FMath::Sin(Frame*.816)*.00151;
            if(FStreetTiming::SampleMirror(Now,Next,30.,false))
            {
                ++Rendered;Hold=0;
            }
            else Miss=FMath::Max(Miss,++Hold);
        }
        TestTrue(TEXT("Bounded gaps in rear view"),Miss<=FMath::CeilToInt(HZ/30.));
        TestTrue(TEXT("A jittery frame must not slow the mirror clock"),FMath::Abs(Rendered-300)<=1);
        TestTrue(TEXT("Sample immediately after a pause"),FStreetTiming::SampleMirror(85.,Next,30.,false));
        TestFalse(TEXT("No camera catch-up bursts"),FStreetTiming::SampleMirror(85.001,Next,30.,false));
        TestTrue(TEXT("Immediate sample on cuts"),FStreetTiming::SampleMirror(85.002,Next,30.,true));
    }
    auto Make=[](double X,int32 Warp,bool bFlip)
    {
        FSimPtr P=MakeShared<FSimFrame,ESPMode::ThreadSafe>();
        P->Data=MakeShared<FJsonObject>();
        auto Set=[&](const TCHAR* Field,const TArray<double>& List)
        {
            TArray<TSharedPtr<FJsonValue>> Out;
            for (double N:List) Out.Add(MakeShared<FJsonValueNumber>(N));
            P->Data->SetArrayField(Field,MoveTemp(Out));
        };
        P->Data->SetNumberField(TEXT("warp"),Warp);
        P->Data->SetNumberField(TEXT("actor"),1);
        P->Data->SetNumberField(TEXT("cars"),2);
        P->Data->SetNumberField(TEXT("joints"),0);
        P->Data->SetNumberField(TEXT("people"),1);
        P->Data->SetBoolField(TEXT("cockpit"),false);
        P->Data->SetBoolField(TEXT("foot"),true);
        Set(TEXT("place"),{X,-18.,110.,0.,0.,0.,bFlip?-1.:1.,.97});
        Set(TEXT("lens"),{X-455.,16.,254.,bFlip?-3.13:3.13,.1,.1,69.});
        Set(TEXT("sets"),{bFlip?7.:8.,21.,X,0.,0.,0.,0.,0.,1.,1.,1.,0.,
                          41.,39.,X+19.,40.,60.,bFlip?-179.:179.,0.,0.,1.,1.,1.,0.});
        P->Stream.SetNumZeroed(195+48+120);
        for (int J=0;J<27;J++) P->Stream[7*J+6]=1;
        for (int J=0;J<2;J++)
        {
            const int K=195+24*J;
            const int Id=bFlip?44-J:43+J;
            P->Stream[K]=float(Id);
            P->Stream[K+1]=4;
            P->Stream[K+2]=float(Id*100-X);
            P->Stream[K+8]=bFlip?-1.f:1.f;
        }
        P->Stream[243]=11;
        P->Stream[243+5]=float(15000.-X*.8);
        P->Stream[243+23]=12556488;
        for (int J=0;J<13;J++) P->Stream[243+28+7*J+6]=1;
        return P;
    };
    FStreetTiming Timing;
    FSimPtr First=Make(400000.,1,false);
    FSimPtr Second=Make(400024.,1,true);
    Timing.Push(First,1.);
    Timing.Push(Second,1.02);
    const FSimPtr Sample=Timing.Present(1.01);
    const auto& Base=Sample->Data->GetArrayField(TEXT("place"));
    const auto& View=Sample->Data->GetArrayField(TEXT("lens"));
    TestTrue(TEXT("halfway position"),FMath::IsNearlyEqual(Base[0]->AsNumber(),400012.,.001));
    TestTrue(TEXT("antipodal rotation"),FMath::IsNearlyEqual(FMath::Abs(Base[6]->AsNumber()),1.,.0001));
    TestTrue(TEXT("view crosses +/-pi without turning around"),FMath::IsNearlyEqual(FMath::Abs(View[3]->AsNumber()),UE_DOUBLE_PI,.001));
    TestEqual(TEXT("stable vehicle identity"),Sample->Stream[195],44.f);
    TestTrue(TEXT("world-stationary parked vehicle"),FMath::IsNearlyEqual(Base[0]->AsNumber()+Sample->Stream[197],4400.,.05));
    const auto& Set=Sample->Data->GetArrayField(TEXT("sets"));
    TestTrue(TEXT("new scene part retains its own pose"),FMath::IsNearlyEqual(Set[2]->AsNumber(),400024.,.001));
    TestTrue(TEXT("carriage and camera have the same time basis"),FMath::IsNearlyEqual(Set[14]->AsNumber()-View[0]->AsNumber(),474.,.001));
    TestTrue(TEXT("carriage takes the short arc across north"),FMath::IsNearlyEqual(FMath::Abs(Set[17]->AsNumber()),180.,.001));
    TestEqual(TEXT("palette is discrete"),Sample->Stream[243+23],12556488.f);
    TestTrue(TEXT("coordinate basis for walkers"),FMath::IsNearlyEqual(Base[0]->AsNumber()+Sample->Stream[248],95002.4,.08));
    auto X=[](const FSimPtr& State){return State->Data->GetArrayField(TEXT("place"))[0]->AsNumber();};
    const double InFlight=X(Timing.Present(1.03));
    TestTrue(TEXT("one short missed frame advances smoothly"),InFlight>400033. && InFlight<=400036.001);
    TestTrue(TEXT("stall cannot race indefinitely"),X(Timing.Present(2.))<400053.);
    TestTrue(TEXT("incoming samples stay immutable"),X(Second)==400024.);
    Timing.Push(Make(-800000.,2,false),1.04);
    TestTrue(TEXT("warp is an instant cut"),X(Timing.Present(1.03))==-800000.);
    return true;
}
#endif
