#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "ClothFollow.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorWeave,"Equator.Cast.Inertia",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorWeave::RunTest(const FString& Parameters)
{
    double Largest=0.,Smallest=1000.;
    for(const int32 FPS:{24,30,60,90,144})
    {
        FClothFollow Layer;
        FTransform Joints[40];
        for(auto& Joint:Joints)Joint=FTransform::Identity;
        double Peak=0.,Arm=0.;
        for(int32 Frame=0;Frame<=FPS*4;++Frame)
        {
            const double T=Frame/double(FPS);
            const double Run=FMath::Min(T,1.);
            const FVector At(726.*Run,0.,T<1.?6.*FMath::Sin(4.*UE_DOUBLE_PI*T):0.);
            Layer.Pose(Joints,FTransform(At),1./FPS,Frame==0);
            for(int32 I=0;I<27;++I)TestTrue(TEXT("Driver remains exact"),Joints[I].Equals(FTransform::Identity));
            for(int32 I=27;I<40;++I)
            {
                const auto& P=Joints[I];
                if(P.ContainsNaN()||!P.GetRotation().IsNormalized()||P.GetLocation().Size()>9.81)
                {
                    AddError(TEXT("Secondary joint escaped motion envelope"));return false;
                }
            }
            if(T>.24&&T<1.)TestTrue(TEXT("Drag follows behind the runner"),Joints[38].GetLocation().X<0.);
            if(T>1.03&&T<1.23)Peak=FMath::Max(Peak,Joints[38].GetLocation().X);
            Arm=FMath::Max(Arm,Joints[31].GetLocation().Size());
        }
        Largest=FMath::Max(Largest,Peak);
        Smallest=FMath::Min(Smallest,Peak);
        TestTrue(TEXT("Hem comes forward on braking"),Peak>.62);
        TestTrue(TEXT("Cuff cannot slip down the forearm"),Arm>.06&&Arm<1.3);
        for(int32 I=27;I<40;++I)TestTrue(TEXT("Rest after three seconds"),Joints[I].GetLocation().Size()<.003);
        Layer.Pose(Joints,FTransform(FVector(380000.,-278000.,14000.)),.017,false);
        TestTrue(TEXT("Fast travel drops inertia"),Joints[39].Equals(FTransform::Identity));
        Layer.Pose(Joints,FTransform(FVector(380002.,-278000.,14000.)),0.,true);
        TestTrue(TEXT("Camera cut drops inertia"),Joints[31].Equals(FTransform::Identity));
    }
    AddInfo(FString::Printf(TEXT("Hem run-stop excursion %.3f..%.3f cm"),Smallest,Largest));
    TestTrue(TEXT("Consistent at 24 through 144 fps"),Largest-Smallest<1.22);
    return !HasAnyErrors();
}
#endif
