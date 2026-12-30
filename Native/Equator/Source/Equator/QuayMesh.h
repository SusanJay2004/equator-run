#pragma once

#include "CoreMinimal.h"
#include "Components/MeshComponent.h"
#include "DynamicMeshBuilder.h"
#include "QuayMesh.generated.h"

enum class ESurface : uint8
{
    City, Tower, Road, Leaves, Glass, Terrain, Signs, Sea,
    Body, GlassCar, Wheel, Interior, Light, Fabric, Hair, Skin, Iris, Nozzle, Horizon, Count
};
constexpr int32 QuaySlots = static_cast<int32>(ESurface::Count);

struct FQuaySection
{
    ESurface Material;
    uint32 First;
    uint32 Count;
};

struct FQuayLamp
{
    FVector Position;
    FLinearColor Color;
    float Radius;
    float Power;
};

struct FQuayInstance
{
    FVector Position;
    float Yaw;
    float Scale;
    uint32 Kind;
};

struct FQuayMeshData
{
    TArray<FDynamicMeshVertex> Vertices;
    TArray<uint32> Indices;
    TArray<FQuaySection> Sections;
    TArray<FQuayLamp> Lamps;
    TArray<FQuayInstance> Instances;
    FBox Bounds{ForceInit};
    uint8 Coordinates = 2;

    // Worker thread, no UObjects. Coordinates are rebased before the cast
    // to the local float buffer, including sites near Tuas and Changi.
    bool Decode(TConstArrayView<uint8> Packet, FVector Centre, bool bVehicle = false);
    int64 Footprint() const;
};

using FQuayBuffer = TSharedPtr<FQuayMeshData, ESPMode::ThreadSafe>;

UCLASS(Transient, ClassGroup=Rendering)
class EQUATOR_API UQuayMesh final : public UMeshComponent
{
    GENERATED_BODY()
public:
    UQuayMesh();
    void Bind(FQuayBuffer Data, const TArray<TObjectPtr<UMaterialInterface>>& Palette);
    virtual FPrimitiveSceneProxy* CreateSceneProxy() override;
    virtual int32 GetNumMaterials() const override;
    virtual FBoxSphereBounds CalcBounds(const FTransform& World) const override;
    const FQuayBuffer& GetGeometry() const { return Geometry; }

private:
    FQuayBuffer Geometry;
};
