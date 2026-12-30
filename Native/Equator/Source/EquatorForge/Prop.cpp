#include "Atelier.h"
#include "AssetCompilingManager.h"
#include "Engine/StaticMesh.h"
#include "Materials/Material.h"
#include "MeshDescription.h"
#include "StaticMeshAttributes.h"
#include "StaticMeshResources.h"

namespace
{
struct FSurveyPoint
{
    FVector3f Place;
    FVector2f UV;
    int8 NX,NY,NZ,Seat;
    uint8 R,G,B,K;
};
static_assert(sizeof(FSurveyPoint)==28);
}

bool Atelier::BuildProp(FInput& Src)
{
    const FString Key=Src.Name();
    const bool bCab=Key.StartsWith(TEXT("Cab"));
    const int32 Levels=Src.Read<int32>(), Slots=Src.Read<int32>();
    if (!Src.bOk || Levels<1 || Levels>6 || Slots<1 || Slots>32) return false;
    auto* Asset=NewAsset<UStaticMesh>(TEXT("Prop"),TEXT("SM_")+Key);
    Asset->PreEditChange(nullptr);
    Asset->SetAutoComputeLODScreenSize(false);
    Asset->SetLightMapCoordinateIndex(0);
    TArray<FName> Labels;
    for (int32 S=0; S<Slots; ++S)
    {
        FName Slot(*Src.Name());
        if (!Src.bOk || Labels.Contains(Slot)) return false;
        Labels.Add(Slot);
        Asset->GetStaticMaterials().Emplace(UMaterial::GetDefaultMaterial(MD_Surface),Slot,Slot);
    }
    Asset->SetNumSourceModels(Levels);
    for (int32 L=0; L<Levels; ++L)
    {
        auto& Source=Asset->GetSourceModel(L);
        Source.ScreenSize.Default=Src.Read<float>();
        Source.BuildSettings.bGenerateLightmapUVs=false;
        Source.BuildSettings.bRecomputeNormals=false;
        Source.BuildSettings.bRecomputeTangents=false;
        Source.BuildSettings.bUseMikkTSpace=false;
        Source.BuildSettings.bUseHighPrecisionTangentBasis=false;
        Source.BuildSettings.bUseFullPrecisionUVs=true;
        Source.BuildSettings.bRemoveDegenerates=false;
        Source.BuildSettings.bBuildReversedIndexBuffer=false;
        Source.BuildSettings.DistanceFieldResolutionScale=0;
        Source.ReductionSettings.BaseLODModel=L;
        Source.ReductionSettings.PercentTriangles=1;
        FMeshDescription Desc;
        FStaticMeshAttributes Data(Desc);
        Data.Register();
        auto Pos=Data.GetVertexPositions();
        auto UV=Data.GetVertexInstanceUVs();
        UV.SetNumChannels(bCab?4:2);
        auto Ink=Data.GetVertexInstanceColors();
        auto N=Data.GetVertexInstanceNormals();
        auto T=Data.GetVertexInstanceTangents();
        auto Sign=Data.GetVertexInstanceBinormalSigns();
        int32 Total=0, Section=0;
        for (int32 S=0; S<Slots; ++S)
        {
            int32 Format=Src.Read<int32>(), Count=Src.Read<int32>(), Indices=Src.Read<int32>();
            if (!Src.bOk || Count<0 || Indices<0 || Count>2000000 || Indices>9000000 || Indices%3) return false;
            if (!Count && !Indices) continue;
            if (!Count || !Indices) return false;
            auto Id=Desc.CreatePolygonGroup();
            Data.GetPolygonGroupMaterialSlotNames()[Id]=Labels[S];
            Asset->GetSectionInfoMap().Set(L,Section,FMeshSectionInfo(S));
            Asset->GetOriginalSectionInfoMap().Set(L,Section,FMeshSectionInfo(S));
            ++Section;
            TArray<FVertexInstanceID> Map;
            Map.Reserve(Count);
            Desc.ReserveNewVertices(Count);
            Desc.ReserveNewVertexInstances(Count);
            Desc.ReserveNewTriangles(Indices/3);
            for (int32 I=0; I<Count; ++I)
            {
                const auto V=Src.Read<FSurveyPoint>();
                if (!Src.bOk || V.Place.ContainsNaN() || V.UV.ContainsNaN()) return false;
                const auto Vert=Desc.CreateVertex();
                const auto C=Desc.CreateVertexInstance(Vert);
                Pos[Vert]=FVector3f(-V.Place.Z,V.Place.X,V.Place.Y)*100.f;
                FVector3f Normal(-float(V.NZ),V.NX,V.NY);
                if (!Normal.Normalize()) Normal=FVector3f::UpVector;
                N[C]=Normal;
                const auto Pole=FMath::Abs(Normal.Z)>.98f?FVector3f::ForwardVector:FVector3f::UpVector;
                T[C]=FVector3f::CrossProduct(Pole,Normal).GetSafeNormal();
                Sign[C]=1;
                UV.Set(C,0,V.UV);
                UV.Set(C,1,FVector2f(float(Format),float(V.K)));
                if (bCab)
                {
                    UV.Set(C,2,FVector2f(V.Place.X,V.Place.Y));
                    UV.Set(C,3,FVector2f(V.Place.Z,float(V.Seat)));
                }
                Ink[C]=FVector4f(V.R,V.G,V.B,V.K)*(1.f/255.f);
                Map.Add(C);
            }
            for (int32 J=0; J<Indices; J+=3)
            {
                FVertexInstanceID Corners[3];
                FVector3f P[3];
                for (int32 K=0; K<3; ++K)
                {
                    const int32 Index=Src.Read<int32>();
                    if (!Src.bOk || !Map.IsValidIndex(Index)) return false;
                    Corners[K]=Map[Index];
                    P[K]=Pos[Desc.GetVertexInstanceVertex(Corners[K])];
                }
                auto Cross=FVector3f::CrossProduct(P[1]-P[0],P[2]-P[0]);
                if (Cross.SizeSquared()<1.e-12f) continue;
                if (FVector3f::DotProduct(Cross,N[Corners[0]]+N[Corners[1]]+N[Corners[2]])>0.f)
                    Swap(Corners[1],Corners[2]);
                Desc.CreateTriangle(Id,Corners);
                ++Total;
            }
        }
        UE_LOG(LogAtelier,Display,TEXT("%s LOD%d sections=%d tris=%d"),*Key,L,Section,Total);
        if (!Total) return false;
        Asset->CreateMeshDescription(L,MoveTemp(Desc));
        Asset->CommitMeshDescription(L);
    }
    if (Src.Ptr!=Src.End) return false;
    Asset->Build(true);
    FAssetCompilingManager::Get().FinishAllCompilation();
    if (!Asset->GetRenderData() || Asset->GetRenderData()->LODResources.Num()!=Levels) return false;
    for (const auto& L:Asset->GetRenderData()->LODResources)
        if (!L.GetNumVertices() || L.Sections.Num()==0) return false;
    return Save(Asset);
}
