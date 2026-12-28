#include "ShopOpening.h"

namespace
{
struct FEdgeVertex
{
    FVector Location;
    uint32 Index;
    uint8 Mask;
};
using FLoop=TArray<FEdgeVertex,TInlineAllocator<12>>;

uint32 SplitEdge(FQuayMeshData& Out,uint32 A,uint32 B,double T)
{
    const FDynamicMeshVertex& P=Out.Vertices[A];
    const FDynamicMeshVertex& Q=Out.Vertices[B];
    FDynamicMeshVertex R=P;
    const float F=float(T);
    R.Position=FMath::Lerp(P.Position,Q.Position,F);
    R.TextureCoordinate[0]=FMath::Lerp(P.TextureCoordinate[0],Q.TextureCoordinate[0],F);
    auto C=[F](uint8 L,uint8 H){return uint8(FMath::RoundToInt(FMath::Lerp(float(L),float(H),F)));};
    R.Color=FColor(C(P.Color.R,Q.Color.R),C(P.Color.G,Q.Color.G),C(P.Color.B,Q.Color.B),P.Color.A);
    return Out.Vertices.Add(R);
}

void Fan(FQuayMeshData& Out,const FLoop& Loop)
{
    for(int32 I=2;I<Loop.Num();I++)
    {
        if(Loop[0].Index==Loop[I-1].Index || Loop[I].Index==Loop[0].Index || Loop[I].Index==Loop[I-1].Index) continue;
        Out.Indices.Add(Loop[0].Index);
        Out.Indices.Add(Loop[I-1].Index);
        Out.Indices.Add(Loop[I].Index);
    }
}

void Subtract(FQuayMeshData& Out,FLoop& Polygon,const FBox& B)
{
    FLoop In,Outside;
    for(int Face=0;Face<6 && Polygon.Num()>=3;Face++)
    {
        const int Axis=Face/2;
        const double Sign=(Face&1)?-1.:1.;
        const double Edge=(Face&1)?B.Max[Axis]:B.Min[Axis];
        In.Reset();Outside.Reset();
        FEdgeVertex Prev=Polygon.Last();
        double S=(Prev.Location[Axis]-Edge)*Sign;
        for(const auto& Next:Polygon)
        {
            const double D=(Next.Location[Axis]-Edge)*Sign;
            if((D<0.)!=(S<0.))
            {
                const double T=S/(S-D);
                const FEdgeVertex V=T<1.e-8?Prev:T>1.-1.e-8?Next:FEdgeVertex{
                    FMath::Lerp(Prev.Location,Next.Location,T),SplitEdge(Out,Prev.Index,Next.Index,T),0};
                In.Add(V); Outside.Add(V);
            }
            (D<0.?Outside:In).Add(Next);
            Prev=Next; S=D;
        }
        // Once outside a plane, this fragment cannot be inside the box.
        Fan(Out,Outside);
        Polygon=In;
    }
}
}

FQuayBuffer FShopOpening::Cut(const FQuayBuffer& Source,FVector Origin) const
{
    if(!Box.IsValid || !Source || Source->Indices.IsEmpty() ||
        !World.Intersect(Source->Bounds.ShiftBy(Origin))) return Source;
    TArray<FEdgeVertex> Points;
    Points.SetNumUninitialized(Source->Vertices.Num());
    uint8 Common=63;
    const auto Offset=Frame.InverseTransformPosition(Origin);
    for(int32 J=0;J<Points.Num();J++)
    {
        const FVector P=Offset+Frame.InverseTransformVector(FVector(Source->Vertices[J].Position));
        const uint8 Code=(P.X<Box.Min.X?1:0)|(P.X>Box.Max.X?2:0)|
            (P.Y<Box.Min.Y?4:0)|(P.Y>Box.Max.Y?8:0)|(P.Z<Box.Min.Z?16:0)|(P.Z>Box.Max.Z?32:0);
        Points[J]={P,uint32(J),Code};
        Common&=Code;
    }
    if(Common) return Source;
    auto Out=MakeShared<FQuayMeshData,ESPMode::ThreadSafe>();
    Out->Bounds=Source->Bounds;
    bool bChanged=false;
    auto StartCopy=[&](){
        if(!bChanged)
        {
            Out->Vertices=Source->Vertices;
            bChanged=true;
        }
    };
    Out->Indices.Reserve(Source->Indices.Num());
    for(const auto& S:Source->Sections)
    {
        uint32 Since=S.First;
        const uint32 End=S.First+S.Count, From=Out->Indices.Num();
        if(S.Material!=ESurface::Terrain && S.Material!=ESurface::Road && S.Material!=ESurface::Sea)
        {
            for(uint32 K=S.First;K<End;K+=3)
            {
                const FEdgeVertex& A=Points[Source->Indices[K]];
                const FEdgeVertex& B=Points[Source->Indices[K+1]];
                const FEdgeVertex& C=Points[Source->Indices[K+2]];
                if(A.Mask & B.Mask & C.Mask) continue;
                StartCopy();
                if(K!=Since) Out->Indices.Append(Source->Indices.GetData()+Since,K-Since);
                Since=K+3;
                if(A.Mask | B.Mask | C.Mask)
                {
                    FLoop Poly{A,B,C};
                    Subtract(*Out,Poly,Box);
                }
            }
        }
        if(End!=Since) Out->Indices.Append(Source->Indices.GetData()+Since,End-Since);
        const uint32 Count=uint32(Out->Indices.Num())-From;
        if(Count) Out->Sections.Add({S.Material,From,Count});
    }
    return bChanged?Out:Source;
}
