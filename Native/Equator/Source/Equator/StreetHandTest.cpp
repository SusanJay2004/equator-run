#include "StreetHand.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorStreetHand,"Equator.Crowd.Signal",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorStreetHand::RunTest(const FString&)
{
    for (int32 I=0;I<2;++I)
    {
        const double Side=I?1.:-1.;
        const int32 Shift=5+I*9;
        const int32 Bits=int32(float((255<<Shift)|4));
        TestEqual(TEXT("Signal"),EquatorStreetHand::Read(Bits,I),1.);
        TestEqual(TEXT("Other hand at rest"),EquatorStreetHand::Read(Bits,1-I),0.);
        TestEqual(TEXT("Fist"),EquatorStreetHand::Read((257<<Shift)|3,I),-1.);
        const int32 Equipped=int32(float((1<<23)|(257<<Shift)|(255<<(5+(1-I)*9))));
        TestEqual(TEXT("Rider pulling hand"),EquatorStreetHand::Read(Equipped,I),-1.);
        TestEqual(TEXT("Rider open hand"),EquatorStreetHand::Read(Equipped,1-I),1.);
        for(int32 Step=0;Step<29;++Step)
        {
            const FQuat Chest=FRotator(6.,Step*13.,-1.).Quaternion();
            const FQuat Arm=Chest*FRotator(0.,Side*5.,0.).Quaternion()*FQuat(FVector::RightVector,-2.08);
            const FVector Joint(32.,18.*Side,132.);
            const FVector Anchor(0.,0.,-23.2);
            const FTransform Rest(Arm,Joint);
            FQuat Previous=Arm;
            for(int32 J=0;J<=40;++J)
            {
                FTransform Elbow=Rest;
                FQuat Wrist=FQuat::Identity;
                EquatorStreetHand::Signal(Elbow,Chest,Side,J/40.,Wrist);
                const FQuat Pose=Elbow.GetRotation()*Wrist;
                TestTrue(TEXT("Continuous rotation"),Pose.AngularDistance(Previous)<.093);
                TestTrue(TEXT("Wrist stays on its axis"),Elbow.TransformPosition(Anchor).Equals(Rest.TransformPosition(Anchor),.00001));
                Previous=Pose;
            }
            const FQuat Local=Chest.Inverse()*Previous;
            TestTrue(TEXT("Fingers up"),Local.RotateVector(-FVector::UpVector).Z>.96);
            TestTrue(TEXT("Palm out"),Local.RotateVector(-Side*FVector::RightVector).X>.96);
            TestTrue(TEXT("Thumb points inward"),Local.RotateVector(FVector::ForwardVector).Y*Side<-.94);
        }
    }
    return true;
}
#endif
