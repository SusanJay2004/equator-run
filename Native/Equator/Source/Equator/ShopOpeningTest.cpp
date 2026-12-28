#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "ShopOpening.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorOpening,"Equator.City.Storefront",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorOpening::RunTest(const FString& Params)
{
    FQuayBuffer Cell=MakeShared<FQuayMeshData,ESPMode::ThreadSafe>();
    const FVector Base(-1719300.,277432.,2150.);
    FShopOpening Door(FTransform(FQuat(FVector::UpVector,.642),Base),FBox(FVector(-7,-70,10),FVector(15,70,180)));
    const FVector Origin=Base+FVector(10130.,-3050.,-15.);
    for (const FVector& P : {FVector(0,-200,0),FVector(0,200,0),FVector(0,200,300),FVector(0,-200,300)})
    {
        const FVector Local=Door.Frame.TransformPosition(P)-Origin;
        Cell->Bounds+=Local;
        FDynamicMeshVertex Vertex{FVector3f(Local)};
        Vertex.Color=FColor(224,37,11,58);
        Vertex.TextureCoordinate[0]=FVector2f((P.Y+200.)/400.,P.Z/300.);
        Vertex.TextureCoordinate[1]=FVector2f(4,58);
        Cell->Vertices.Add(Vertex);
    }
    Cell->Indices={0,1,2,0,2,3};
    Cell->Sections.Add({ESurface::Tower,0,6});
    auto Cut=Door.Cut(Cell,Origin);
    TestTrue(TEXT("only the local copy changes"),Cut!=Cell && Cell->Indices.Num()==6 && Cell->Vertices.Num()==4);
    TestTrue(TEXT("remote cell is still shared"),Door.Cut(Cell,Origin+FVector(3020,0,0))==Cell);
    double Area=0;
    for(int32 I=0;I<Cut->Indices.Num();I+=3)
    {
        FVector P[3];
        for(int32 J=0;J<3;J++)
        {
            const auto& V=Cut->Vertices[Cut->Indices[I+J]];
            P[J]=Door.Frame.InverseTransformPosition(FVector(V.Position)+Origin);
            TestTrue(TEXT("material and UVs preserved"),V.Color.A==58 &&
                FMath::Abs((P[J].Y+200.)/400.-V.TextureCoordinate[0].X)<.0001);
        }
        const auto Mid=(P[0]+P[1]+P[2])/3.;
        TestFalse(TEXT("open space excludes facade"),Door.Box.ExpandBy(-.01).IsInside(Mid));
        Area+=FVector::CrossProduct(P[1]-P[0],P[2]-P[0]).Size()*.5;
    }
    TestTrue(TEXT("window alone is removed"),FMath::Abs(Area-(400.*300.-140.*170.))<2.);
    return true;
}
#endif
