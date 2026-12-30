#include "Tide.h"
#include "QuayMesh.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FTideMeshTest,"Equator.Water.ShoreAndHorizon",
    EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)
bool FTideMeshTest::RunTest(const FString&)
{
    FQuayMeshData Sea;
    EquatorTide::Surface(Sea);
    TestTrue(TEXT("Enough detail for a swimmer without an island-wide dense lattice"),
        Sea.Vertices.Num()>4096 && Sea.Vertices.Num()<53000);
    TestTrue(TEXT("Horizon extends beyond the island, even at the edge of the map"),
        Sea.Bounds.Max.X>8000000. && Sea.Bounds.Min.Y< -8000000.);
    TMap<uint64,int32> Edges;
    double Near=0.;
    for (int32 I=0;I<Sea.Indices.Num();I+=3)
    {
        const auto* Index=Sea.Indices.GetData()+I;
        const FVector3f A=Sea.Vertices[Index[0]].Position;
        const FVector3f B=Sea.Vertices[Index[1]].Position;
        const FVector3f C=Sea.Vertices[Index[2]].Position;
        if (FVector3f::CrossProduct(B-A,C-A).Z>=-.01f) return false;
        if (A.X*A.X+A.Y*A.Y<360.f*360.f)
            Near=FMath::Max(Near,double(FMath::Max((B-A).Size(),(C-A).Size())));
        for (int32 J=0;J<3;J++)
        {
            const uint32 U=Index[J],V=Index[(J+1)%3];
            ++Edges.FindOrAdd((uint64(FMath::Min(U,V))<<32)|FMath::Max(U,V));
        }
    }
    TestTrue(TEXT("Close triangles contain wavelengths smaller than the swimmer"),Near>0. && Near<18.);
    int32 Rim=0;
    for (const auto& E:Edges)
    {
        if (E.Value==1) ++Rim;
        else if (E.Value!=2) return false;
    }
    TestEqual(TEXT("Only one open perimeter, no cracks in the radial joins"),
        Rim,8*EquatorTide::Radius);
    return true;
}
#endif
