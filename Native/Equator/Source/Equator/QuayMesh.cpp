#include "QuayMesh.h"
#include "Equator.h"
#include "LocalVertexFactory.h"
#include "Materials/Material.h"
#include "Materials/MaterialInterface.h"
#include "Materials/MaterialRenderProxy.h"
#include "PrimitiveSceneProxy.h"
#include "PrimitiveViewRelevance.h"
#include "SceneInterface.h"
#include "SceneManagement.h"
#include "StaticMeshResources.h"

class FQuayProxy final : public FPrimitiveSceneProxy
{
    struct FDraw
    {
        const FMaterialRenderProxy* Proxy;
        uint32 Start;
        uint32 Count;
    };
    TArray<FDraw> Draws;
    FStaticMeshVertexBuffers Streams;
    FDynamicMeshIndexBuffer32 Elements;
    FLocalVertexFactory Factory;
    FMaterialRelevance MaterialFlags;
    uint32 VertexCount = 0;
public:
    explicit FQuayProxy(const UQuayMesh* Part)
        : FPrimitiveSceneProxy(Part)
        , Factory(GetScene().GetFeatureLevel(), "FQuayMesh")
        , MaterialFlags(Part->GetMaterialRelevance(GetScene().GetShaderPlatform()))
    {
        bStaticElementsAlwaysUseProxyPrimitiveUniformBuffer = true;
        const auto& Data = Part->GetGeometry();
        VertexCount = Data->Vertices.Num();
        for (const auto& S : Data->Sections)
        {
            UMaterialInterface* Material = Part->GetMaterial(int32(S.Material));
            if (!Material) Material = UMaterial::GetDefaultMaterial(MD_Surface);
            Draws.Add({Material->GetRenderProxy(), S.First, S.Count});
        }
        Streams.StaticMeshVertexBuffer.SetUseFullPrecisionUVs(true);
        Streams.InitFromDynamicVertex(&Factory, Data->Vertices, Data->Coordinates);
        Elements.Indices = Data->Indices;
        BeginInitResource(&Streams.PositionVertexBuffer);
        BeginInitResource(&Streams.StaticMeshVertexBuffer);
        BeginInitResource(&Streams.ColorVertexBuffer);
        BeginInitResource(&Elements);
        BeginInitResource(&Factory);
    }
    ~FQuayProxy() override
    {
        Factory.ReleaseResource();
        Elements.ReleaseResource();
        Streams.ColorVertexBuffer.ReleaseResource();
        Streams.StaticMeshVertexBuffer.ReleaseResource();
        Streams.PositionVertexBuffer.ReleaseResource();
    }
    virtual void DrawStaticElements(FStaticPrimitiveDrawInterface* PDI) override
    {
        for (const FDraw& Item : Draws)
        {
            FMeshBatch Batch;
            Batch.VertexFactory = &Factory;
            Batch.MaterialRenderProxy = Item.Proxy;
            Batch.DepthPriorityGroup = SDPG_World;
            Batch.ReverseCulling = IsLocalToWorldDeterminantNegative();
            Batch.Type = PT_TriangleList;
            // Tile LOD selection already happened in the streaming layer.
            Batch.LODIndex = 0;
            Batch.CastShadow = CastsDynamicShadow();
            Batch.bCanApplyViewModeOverrides = true;
            auto& E = Batch.Elements[0];
            E.IndexBuffer = &Elements;
            E.FirstIndex = Item.Start;
            E.NumPrimitives = Item.Count/3;
            E.MinVertexIndex = 0;
            E.MaxVertexIndex = VertexCount - 1;
            E.VertexFactoryUserData = Factory.GetUniformBuffer();
            PDI->DrawMesh(Batch, FLT_MAX);
        }
    }
    virtual FPrimitiveViewRelevance GetViewRelevance(const FSceneView* View) const override
    {
        FPrimitiveViewRelevance R;
        R.bStaticRelevance = true;
        R.bDrawRelevance = IsShown(View);
        R.bShadowRelevance = IsShadowCast(View);
        R.bRenderInMainPass = ShouldRenderInMainPass();
        R.bRenderInDepthPass = ShouldRenderInDepthPass();
        R.bRenderCustomDepth = ShouldRenderCustomDepth();
        MaterialFlags.SetPrimitiveViewRelevance(R);
        R.bVelocityRelevance = DrawsVelocity() && R.bOpaque && R.bRenderInMainPass;
        return R;
    }
    virtual bool CanBeOccluded() const override { return !MaterialFlags.bDisableDepthTest; }
    virtual uint32 GetMemoryFootprint() const override
    {
        return uint32(sizeof(*this)+GetAllocatedSize()+Elements.Indices.GetAllocatedSize()+Draws.GetAllocatedSize());
    }
    virtual SIZE_T GetTypeHash() const override
    {
        static uint8 QuayMeshType;
        return reinterpret_cast<SIZE_T>(&QuayMeshType);
    }
};

UQuayMesh::UQuayMesh()
{
    PrimaryComponentTick.bCanEverTick = false;
    SetCollisionEnabled(ECollisionEnabled::NoCollision);
    SetGenerateOverlapEvents(false);
    SetCanEverAffectNavigation(false);
    SetMobility(EComponentMobility::Movable);
    CastShadow = true;
}

void UQuayMesh::Bind(FQuayBuffer Data, const TArray<TObjectPtr<UMaterialInterface>>& Palette)
{
    Geometry = MoveTemp(Data);
    OverrideMaterials.Reset();
    if (Geometry)
    {
        for (const auto& S : Geometry->Sections)
        {
            const int32 Slot = int32(S.Material);
            if (Palette.IsValidIndex(Slot) && Palette[Slot]) SetMaterial(Slot, Palette[Slot]);
        }
    }
    UpdateBounds();
    MarkRenderStateDirty();
}
int32 UQuayMesh::GetNumMaterials() const { return OverrideMaterials.Num(); }
FBoxSphereBounds UQuayMesh::CalcBounds(const FTransform& World) const
{
    if (Geometry && Geometry->Bounds.IsValid) return FBoxSphereBounds(Geometry->Bounds.ExpandBy(8.0)).TransformBy(World);
    return FBoxSphereBounds(World.GetLocation(), FVector(1), 1);
}
FPrimitiveSceneProxy* UQuayMesh::CreateSceneProxy()
{
    return Geometry && Geometry->Indices.Num() ? new FQuayProxy(this) : nullptr;
}
