#include "Tide.h"
#include "QuayMesh.h"

void EquatorTide::Surface(FQuayMeshData& Sea)
{
    // A fine, regular square under the viewer. Each subsequent ring has
    // exactly the previous ring's edge count, including the four corners.
    // The shader snaps this lattice to the eye, sampling world-space
    // waves so a camera pan cannot drag the crests along.
    constexpr int32 Side=Radius*2;
    constexpr int32 Rim=Side*4;
    Sea.Vertices.Reserve(42000);
    Sea.Indices.Reserve(252000);
    auto Emit=[&](double X,double Y)
    {
        const FVector3f P{float(X),float(Y),float(WaterZ)};
        FDynamicMeshVertex V{P,FVector2f::ZeroVector,FColor::White};
        V.SetTangents(FVector3f::XAxisVector,FVector3f::YAxisVector,FVector3f::ZAxisVector);
        V.TextureCoordinate[1]=FVector2f::ZeroVector;
        Sea.Bounds+=FVector(P);
        return uint32(Sea.Vertices.Add(V));
    };
    for (int32 Y=0;Y<=Side;++Y)
    {
        for (int32 X=0;X<=Side;++X)
        {
            const uint32 A=Emit((X-Radius)*Spacing,(Y-Radius)*Spacing);
            if (X==Side || Y==Side) continue;
            const uint32 B=A+uint32(Side+1);
            Sea.Indices.Append({A,B,A+1,B,B+1,A+1});
        }
    }
    uint32 Inner[Rim];
    for (int32 N=0;N<Side;N++)
    {
        Inner[N]=N;
        Inner[N+Side]=N*(Side+1)+Side;
        Inner[N+Side*2]=Side*(Side+1)+Side-N;
        Inner[N+Side*3]=(Side-N)*(Side+1);
    }
    double R=Radius*Spacing;
    while(R<8290000.)
    {
        R+=FMath::Max(Spacing,R*(R<30000.?.038:.22));
        uint32 Outer[Rim];
        for(int32 N=0;N<Side;N++)
        {
            const double X=R*(double(N)/Radius-1.);
            Outer[N]=Emit(X,-R);
            Outer[N+Side]=Emit(R,X);
            Outer[N+Side*2]=Emit(-X,R);
            Outer[N+Side*3]=Emit(-R,-X);
        }
        for(int32 N=0;N<Rim;N++)
        {
            const int32 J=(N+1)%Rim;
            Sea.Indices.Append({Inner[N],Inner[J],Outer[N],Outer[N],Inner[J],Outer[J]});
        }
        FMemory::Memcpy(Inner,Outer,sizeof(Inner));
    }
    Sea.Bounds=Sea.Bounds.ExpandBy(FVector(0.,0.,86.));
    Sea.Sections.Add({ESurface::Sea,0,uint32(Sea.Indices.Num())});
}
