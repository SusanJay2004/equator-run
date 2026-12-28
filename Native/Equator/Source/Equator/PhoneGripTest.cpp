#include "PhoneGrip.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorPhoneGrip,"Equator.Crowd.Handset",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorPhoneGrip::RunTest(const FString&)
{
    for(bool bSmall : {false,true})
    {
        TArray<FTransform> Bones;
        Bones.Init(FTransform::Identity,24);
        const FQuat Phone=FRotator(-18.,116.,1.25).Quaternion();
        const FQuat Forearm=FRotator(52.,94.,-.29).Quaternion();
        EquatorGrip::Read(Bones,Forearm,Phone,bSmall,19,0.);
        const FQuat Wrist=Bones[19].GetRotation();
        const FQuat Rest=Bones[23].GetRotation();
        const FQuat World=Forearm*Wrist;
        double MaxTap=0.;
        for(int32 J=0;J<=199;J++)
        {
            const double Time=J/48.;
            const FQuat Turn(FVector::UpVector,Time);
            EquatorGrip::Read(Bones,Turn*Forearm,Turn*Phone,bSmall,19,Time);
            for(int32 K=19;K<24;K++)TestTrue(TEXT("Unit orientation"),Bones[K].GetRotation().IsNormalized());
            TestTrue(TEXT("Anchor follows handset yaw"),(Turn*Forearm*Bones[19].GetRotation()).Equals(Turn*World,1.e-6));
            const FQuat Thumb=Bones[23].GetRotation();
            MaxTap=FMath::Max(MaxTap,Rest.AngularDistance(Thumb));
            EquatorGrip::Read(Bones,Turn*Forearm,Turn*Phone,bSmall,19,Time);
            TestTrue(TEXT("Paused thumb"),Thumb.Equals(Bones[23].GetRotation(),1.e-7));
        }
        TestTrue(TEXT("Natural press range"),MaxTap>.023 && MaxTap<.168);
    }
    return true;
}
#endif
