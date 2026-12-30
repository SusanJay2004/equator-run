#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "Portrait.h"
#include "Engine/Texture2D.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorFaceSheets,"Equator.Rendering.FaceSheets",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorFaceSheets::RunTest(const FString& Params)
{
    const TCHAR* const Sheets[] = {TEXT("VisageDu"),TEXT("VisageLan"),TEXT("VisageHami"),TEXT("VisageMia"),
                                    TEXT("Sheet0"),TEXT("Sheet1"),TEXT("Sheet2"),TEXT("Sheet3")};
    for (auto* Id: Sheets)
    {
        const FString Path=FString::Printf(TEXT("/Game/Generated/Faces/T_%s.T_%s"),Id,Id);
        auto* Texture=LoadObject<UTexture2D>(nullptr,*Path);
        TestTrue(FString::Printf(TEXT("%s is available at match start and after avatar switches"),Id),
                 Texture && Texture->NeverStream);
    }
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorPortrait,"Equator.Rendering.Focus",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorPortrait::RunTest(const FString& Params)
{
    // The bridge sends local transforms. Offsetting the torso or
    // tilting the head must move the plane with the cornea.
    FTransform Bones[5]{};
    Bones[0].SetTranslation(FVector(0,0,89));
    Bones[1].SetTranslation(FVector(0,0,13));
    Bones[2].SetTranslation(FVector(0,0,25));
    Bones[3].SetTranslation(FVector(0,0,15));
    Bones[4].SetTranslation(FVector(0,0,9));
    auto Resolve=[&](FTransform World, double Azimuth,double Radius)
    {
        FVector Look=FRotator(0,Azimuth,0).Vector();
        FVector Eye=World.TransformPosition(FVector(0,0,162.2))-Look*Radius;
        return EquatorPortrait::Measure(Bones,World,Eye,Look);
    };
    const FTransform World(FRotator::ZeroRotator,FVector(19721,16788,33620));
    auto Image=Resolve(World,180.,61.);
    TestTrue(TEXT("On axis corneal reflection"),Image.Axis.X>.999 && FMath::Abs(Image.Axis.Y)<.001);
    TestTrue(TEXT("Corneal highlights follow orbit"),Resolve(World,125.,61.).Axis.Y<-.76 && Resolve(World,235.,61.).Axis.Y>.76);
    TestTrue(TEXT("Front eye plane"),FMath::IsNearlyEqual(Image.Distance,51.06,.42));
    TestTrue(TEXT("Macro coverage"),Image.Stop>5.8);
    TestTrue(TEXT("Head height"),FMath::IsNearlyEqual(Image.At.Z,33620.+161.,1.7));
    auto Profile=Resolve(World,90.,90.);
    TestTrue(TEXT("Ear and swept fringe"),Profile.Distance>81.&&Profile.Distance<84.);
    const auto Back=Resolve(World,0.,90.);
    TestTrue(TEXT("Back of head"),Back.Distance<80.&&Back.Distance>76.);
    for(int32 I=0;I<360;++I)
    {
        auto Left=Resolve(World,I-1,89.);
        auto Right=Resolve(World,I,89.);
        TestTrue(TEXT("Focus follows orbit smoothly"),FMath::Abs(Left.Distance-Right.Distance)<.34);
    }
    Bones[4].SetRotation(FRotator(0,90,0).Quaternion());
    TestTrue(TEXT("Local head turn"),FMath::IsNearlyEqual(Resolve(World,-90,61.).Distance,Image.Distance,.02));
    Bones[4].SetRotation(FQuat::Identity);
    const FTransform Other(FRotator(0,44,0),FVector(-811328,1903712,738),FVector(.951));
    TestTrue(TEXT("Small model in city"),FMath::IsNearlyEqual(Resolve(Other,-136,61.).Distance,51.55,.48));
    TestTrue(TEXT("Wide shot preserves bokeh"),Resolve(Other,0.,290.).Stop<3.4);
    TestTrue(TEXT("Minimum focus"),Resolve(Other,0.,8.).Distance>=24.);
    // A passing face is attached to a single local skull bone.
    const FVector Iris=Other.TransformPosition(FVector(9.99,0,11.19));
    for (double Side : {-1.,1.})
    {
        FVector Ray=FVector(108.,46.*Side,-22.).GetSafeNormal();
        const FVector View=Iris+Other.TransformVectorNoScale(Ray*231.);
        TestTrue(TEXT("Far from origin, head space tracks both sides"),
            EquatorPortrait::EyeAxis(Other,View).Equals(Ray,.000001));
    }
    return true;
}
#endif
