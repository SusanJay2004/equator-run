#include "Locket.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorLocket,"Equator.Cast.Earring",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FEquatorLocket::RunTest(const FString&)
{
    const FVector Down(0.,0.,-1.);
    double Lo=10.,Hi=0.;
    for(const int32 FPS:{24,30,60,90,120,144})
    {
        FTransform Joints[42];
        for(auto& Transform:Joints)Transform=FTransform::Identity;
        Joints[4].SetLocation(FVector(0,0,165));
        const FVector Origin(753836.92,-1840890.42,431.);
        FLocket Motion;
        double Peak=0.;
        bool bPlaced=true,bCorrect=true,bGuard=true,bHeld=true;
        for(int32 I=0;I<=FPS*4;++I)
        {
            const double T=double(I)/FPS;
            const double Phase=FMath::Min(.83,T);
            const FTransform Body(FRotator::ZeroRotator,Origin+FVector(346.*Phase,0,0));
            Motion.Pose(Joints,Body,1./FPS,I==0);
            const FVector A=Joints[40].TransformVector(Down);
            bHeld&=Joints[40].GetRotation().IsNormalized() && !Joints[41].ContainsNaN();
            bPlaced&=Joints[40].GetLocation().Equals(FVector(.6,-8.6,5.9),.00001) &&
                     Joints[41].GetLocation().Equals(FVector(.6,8.6,5.9),.00001);
            bGuard&=A.Z<-.61;
            if(I==1)bCorrect=A.X<-.017;
            if(T>.82)Peak=FMath::Max(Peak,A.X);
        }
        TestTrue(TEXT("Fixed to both attachment points"),bPlaced);
        TestTrue(TEXT("Stable rotation"),bHeld);
        TestTrue(TEXT("Blocked from striking the cheek"),bGuard);
        TestTrue(TEXT("Leans behind on launch"),bCorrect);
        TestTrue(TEXT("Swings ahead on stopping"),Peak>.109);
        TestTrue(TEXT("Settled on level ground"),Joints[40].GetRotation().IsIdentity(.002));
        Lo=FMath::Min(Lo,Peak);Hi=FMath::Max(Hi,Peak);
        const FTransform Stopped(FRotator(0,15,0),Origin);
        Joints[4].SetRotation(FRotator(19.,0.,0.).Quaternion());
        Motion.Pose(Joints,Stopped,1./FPS,true);
        const FVector Normal=(Joints[40]*Joints[4]*Stopped).TransformVector(Down);
        TestTrue(TEXT("Gravity remains vertical under a tilted head"),Normal.Equals(Down,.002));
        Joints[4].SetRotation(FRotator::ZeroRotator.Quaternion());
        Motion.Pose(Joints,FTransform(Origin+FVector(1765.,45.,-21.)),1./FPS,false);
        TestTrue(TEXT("No impulse on teleport"),Joints[40].GetRotation().IsIdentity(.002));
        const FTransform Copy=Joints[40];
        Motion.Pose(Joints,FTransform(Origin+FVector(1772.,42.,-21.)),0.,false);
        TestTrue(TEXT("Still on pause"),Joints[40].Equals(Copy));
    }
    AddInfo(FString::Printf(TEXT("Swing %.3f to %.3f at 24 to 144 fps"),Lo,Hi));
    TestTrue(TEXT("Stable peak across frame rates"),Hi-Lo<.17);
    return !HasAnyErrors();
}
#endif
