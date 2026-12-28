#include "QuayMesh.h"

namespace
{
struct FStreetVertex
{
    float X, Y, Z, U, V;
    int8 NX, NY, NZ;
    uint8 Surface, Red, Green, Blue, Group;
};
static_assert(sizeof(FStreetVertex) == 28);

ESurface Category(const FStreetVertex& V, bool bVehicle)
{
    const uint8 S = V.Surface;
    if (V.Group >= 64 && V.Group < 64 + QuaySlots) return ESurface(V.Group - 64);
    if (bVehicle)
    {
        if (S == 3 || S == 11 || S == 58 || S == 132) return ESurface::GlassCar;
        if (S == 12) return ESurface::Wheel;
        return ESurface::Body;
    }
    switch (V.Group)
    {
        case 1: return ESurface::Tower;
        case 2: return ESurface::Leaves;
        case 3: return ESurface::Road;
        case 4: return ESurface::Glass;
        case 5: return ESurface::Terrain;
        case 6: return ESurface::Signs;
    }
    if (S >= 140 && S <= 143) return ESurface::Signs;
    if (S == 154 || S == 190 || S == 191) return ESurface::Glass;
    if (S == 23 || S == 39 || S == 133) return ESurface::Leaves;
    return ESurface::City;
}

// Survey coordinates are in metres. The change of handedness gives
// clockwise triangles from a front-facing three-dimensional survey face.
FVector Survey(float X, float Y, float Z)
{
    return FVector(-double(Z)*100.0, double(X)*100.0, double(Y)*100.0);
}
}

int64 FQuayMeshData::Footprint() const
{
    return int64(Vertices.GetAllocatedSize()) + Indices.GetAllocatedSize() +
        Sections.GetAllocatedSize() + Lamps.GetAllocatedSize() + Instances.GetAllocatedSize();
}

bool FQuayMeshData::Decode(TConstArrayView<uint8> Packet, FVector Centre, bool bVehicle)
{
    if (Packet.Num() < 20 || Packet.Num() > 512 * 1024 * 1024) return false;
    const uint32* H = reinterpret_cast<const uint32*>(Packet.GetData());
    const uint32 N = H[1], Count = H[2], LightCount = H[3], InstanceCount = H[4];
    if (H[0] != 0x36544745 || Count % 3 ||
        20LL + 28LL*N + 4LL*Count + 24LL*LightCount + 24LL*InstanceCount != Packet.Num()) return false;

    const auto* Src = reinterpret_cast<const FStreetVertex*>(H + 5);
    const uint32* Idx = reinterpret_cast<const uint32*>(Src + N);
    Vertices.SetNumUninitialized(N);
    Bounds.Init();
    for (uint32 I = 0; I < N; ++I)
    {
        const FStreetVertex& A = Src[I];
        FVector Position = Survey(A.X, A.Y, A.Z) - Centre;
        if (Position.ContainsNaN() || !FMath::IsFinite(A.U) || !FMath::IsFinite(A.V)) return false;
        Bounds += Position;
        auto& V = Vertices[I];
        V.Position = FVector3f(Position);
        V.Color = FColor(A.Red, A.Green, A.Blue, A.Surface);
        V.TextureCoordinate[0] = FVector2f(A.U, A.V);
        V.TextureCoordinate[1] = FVector2f(float(A.Group), float(A.Surface));
        FVector3f Normal(-float(A.NZ), float(A.NX), float(A.NY));
        if (!Normal.Normalize()) Normal = FVector3f::ZAxisVector;
        const FVector3f Pivot = FMath::Abs(Normal.Z) > 0.98f ? FVector3f::XAxisVector : FVector3f::ZAxisVector;
        const FVector3f T = FVector3f::CrossProduct(Pivot, Normal).GetSafeNormal();
        V.SetTangents(T, FVector3f::CrossProduct(Normal, T), Normal);
    }

    uint32 Totals[QuaySlots]{}, Next[QuaySlots]{};
    for (uint32 I = 0; I < Count; I += 3)
    {
        if (Idx[I] >= N || Idx[I+1] >= N || Idx[I+2] >= N) return false;
        Totals[static_cast<uint8>(Category(Src[Idx[I]], bVehicle))] += 3;
    }
    uint32 Cursor = 0;
    Sections.Reset();
    for (int32 S = 0; S < QuaySlots; ++S)
    {
        Next[S] = Cursor;
        if (Totals[S]) Sections.Add({ESurface(S), Cursor, Totals[S]});
        Cursor += Totals[S];
    }
    Indices.SetNumUninitialized(Count);
    for (uint32 I = 0; I < Count; I += 3)
    {
        auto& Offset = Next[static_cast<uint8>(Category(Src[Idx[I]], bVehicle))];
        // Some extrusions in the survey have opposite winding on the
        // two sides of the street, despite the artist's explicit normals.
        // UE's two-sided shading flips the normals again on a backface.
        const uint32 A=Idx[I], B=Idx[I+1], C=Idx[I+2];
        const FVector3f& P=Vertices[A].Position;
        const FVector3f Winding=FVector3f::CrossProduct(Vertices[B].Position-P,Vertices[C].Position-P);
        const FVector3f Facing(
            -float(Src[A].NZ+Src[B].NZ+Src[C].NZ),
             float(Src[A].NX+Src[B].NX+Src[C].NX),
             float(Src[A].NY+Src[B].NY+Src[C].NY));
        const bool bReverse=FVector3f::DotProduct(Winding,Facing)>0.f;
        Indices[Offset++] = A;
        Indices[Offset++] = bReverse?C:B;
        Indices[Offset++] = bReverse?B:C;
    }

    struct FLight { float X, Y, Z, Range; uint32 RGB; float Power; };
    const auto* Light = reinterpret_cast<const FLight*>(Idx + Count);
    Lamps.Reset(LightCount);
    for (uint32 I=0; I<LightCount; ++I)
    {
        const auto& A = Light[I];
        const FColor C(uint8(A.RGB>>16), uint8(A.RGB>>8), uint8(A.RGB));
        Lamps.Add({Survey(A.X,A.Y,A.Z), FLinearColor::FromSRGBColor(C), A.Range*100.f, A.Power});
    }
    struct FPlacement { float X, Y, Z, Scale, Yaw; uint32 Kind; };
    const auto* Placements = reinterpret_cast<const FPlacement*>(Light + LightCount);
    Instances.Reset(InstanceCount);
    for (uint32 I=0; I<InstanceCount; ++I)
    {
        const auto& A = Placements[I];
        Instances.Add({Survey(A.X,A.Y,A.Z), FMath::RadiansToDegrees(A.Yaw), A.Scale, A.Kind});
    }
    return true;
}
