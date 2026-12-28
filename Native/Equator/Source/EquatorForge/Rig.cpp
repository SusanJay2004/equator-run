#include "Atelier.h"
#include "Animation/Skeleton.h"
#include "Animation/MorphTarget.h"
#include "AssetCompilingManager.h"
#include "BoneWeights.h"
#include "Engine/SkeletalMesh.h"
#include "Materials/Material.h"
#include "MeshDescription.h"
#include "ReferenceSkeleton.h"
#include "Rendering/SkeletalMeshModel.h"
#include "Rendering/SkeletalMeshLODModel.h"
#include "SkeletalMeshAttributes.h"

namespace
{
struct FRigVertex
{
    FVector3f Position, Normal;
    FVector2f UV[4];
    uint8 Color[4];
    uint16 Bone[4];
    float Weight[4];
};
static_assert(sizeof(FRigVertex)==84);
}

bool Atelier::BuildRig(FInput& Src)
{
    using namespace UE::AnimationCore;
    const FString Key=Src.Name();
    const int32 NB=Src.Read<int32>(), NM=Src.Read<int32>(), NS=Src.Read<int32>();
    if (!Src.bOk || NB<1 || NB>160 || NM<0 || NM>32 || NS<1 || NS>64) return false;
    USkeleton* Skeleton=NewAsset<USkeleton>(TEXT("Cast"),TEXT("Rig_")+Key);
    USkeletalMesh* Mesh=NewAsset<USkeletalMesh>(TEXT("Cast"),TEXT("SK_")+Key);
    Mesh->PreEditChange(nullptr);
    Mesh->SetSkeleton(Skeleton);
    FMeshDescription Desc;
    FSkeletalMeshAttributes Attr(Desc);
    Attr.Register();
    TArray<FVector> Origin;
    {
        FReferenceSkeletonModifier Bind(Mesh->GetRefSkeleton(),Skeleton);
        for (int32 Idx=0; Idx<NB; ++Idx)
        {
            const FString Label=Src.Name();
            const FName Name(*Label);
            const int32 Parent=Src.Read<int32>();
            const FVector Joint(Src.Read<FVector3f>());
            if (!Src.bOk || Parent>=Idx || Parent<(Idx==0?-1:0) || Joint.ContainsNaN()) return false;
            const FTransform Local(Joint-(Idx>0 ? Origin[Parent] : FVector::ZeroVector));
            Bind.Add(FMeshBoneInfo(Name,Label,Parent),Local);
            Origin.Add(Joint);
            FBoneID Bone=Attr.CreateBone();
            Attr.GetBoneNames()[Bone]=Name;
            Attr.GetBonePoses()[Bone]=Local;
            Attr.GetBoneParentIndices()[Bone]=Parent;
        }
    }
    Mesh->CalculateInvRefMatrices();
    TArray<FName> Shapes;
    for (int32 M=0; M<NM; ++M)
    {
        const FName Shape(*Src.Name());
        if (!Attr.RegisterMorphTargetAttribute(Shape,false)) return false;
        Shapes.Add(Shape);
    }
    auto Coords=Attr.GetVertexInstanceUVs();
    Coords.SetNumChannels(4);
    auto Positions=Attr.GetVertexPositions();
    auto Normals=Attr.GetVertexInstanceNormals();
    auto Tangents=Attr.GetVertexInstanceTangents();
    auto Signs=Attr.GetVertexInstanceBinormalSigns();
    auto Dye=Attr.GetVertexInstanceColors();
    auto Skin=Attr.GetVertexSkinWeights();
    FBox Box(ForceInit);
    int32 Total=0;
    Desc.SuspendVertexInstanceIndexing();
    Desc.SuspendPolygonIndexing();
    Desc.SuspendPolygonGroupIndexing();
    for (int32 S=0; S<NS; ++S)
    {
        const FString Slot=Src.Name();
        const int32 N=Src.Read<int32>(), Faces=Src.Read<int32>();
        if (!Src.bOk || N<3 || N>3000000 || Faces<1 || Faces>6000000) return false;
        const FName SlotName(*Slot);
        const FPolygonGroupID Group=Desc.CreatePolygonGroup();
        Attr.GetPolygonGroupMaterialSlotNames()[Group]=SlotName;
        Mesh->GetMaterials().Emplace(UMaterial::GetDefaultMaterial(MD_Surface),true,false,SlotName,SlotName);
        TArray<FVertexInstanceID> Corners;
        Corners.Reserve(N);
        TArray<FVertexID> Vertices;
        Vertices.Reserve(N);
        for (int32 J=0; J<N; ++J)
        {
            const FRigVertex P=Src.Read<FRigVertex>();
            if (!Src.bOk || P.Position.ContainsNaN() || P.Normal.ContainsNaN()) return false;
            const FVertexID V=Desc.CreateVertex();
            Vertices.Add(V);
            Positions[V]=P.Position;
            Box+=FVector(P.Position);
            TArray<FBoneWeight,TInlineAllocator<4>> BW;
            for (int32 I=0; I<4; ++I) if (P.Weight[I]>0)
            {
                if (P.Bone[I]>=NB) return false;
                BW.Emplace(P.Bone[I],P.Weight[I]);
            }
            if (BW.Num()==0) return false;
            Skin.Set(V,MakeArrayView(BW));
            const FVertexInstanceID C=Desc.CreateVertexInstance(V);
            Corners.Add(C);
            for (int32 I=0; I<4; ++I) Coords.Set(C,I,P.UV[I]);
            const FVector3f Normal=P.Normal.GetSafeNormal(SMALL_NUMBER,FVector3f::UpVector);
            Normals[C]=Normal;
            const FVector3f Pole=FMath::Abs(Normal.Z)>.98f?FVector3f::ForwardVector:FVector3f::UpVector;
            Tangents[C]=FVector3f::CrossProduct(Pole,Normal).GetSafeNormal();
            Signs[C]=1.f;
            Dye[C]=FVector4f(P.Color[0],P.Color[1],P.Color[2],P.Color[3])*(1.f/255.f);
        }
        for (int32 J=0; J<Faces; ++J)
        {
            FVertexInstanceID Tri[3];
            for (auto& Part : Tri)
            {
                const int32 Idx=Src.Read<int32>();
                if (!Corners.IsValidIndex(Idx)) return false;
                Part=Corners[Idx];
            }
            if (Tri[0]!=Tri[1] && Tri[1]!=Tri[2] && Tri[0]!=Tri[2])
            {
                Desc.CreateTriangle(Group,Tri);
                ++Total;
            }
        }
        for (const FName& Shape : Shapes)
        {
            auto Shift=Attr.GetVertexMorphPositionDelta(Shape);
            const int32 K=Src.Read<int32>();
            if (K<0 || K>N || !Src.bOk) return false;
            for (int32 J=0; J<K; ++J)
            {
                const int32 Idx=Src.Read<int32>();
                const FVector3f Delta=Src.Read<FVector3f>();
                if (!Src.bOk || !Vertices.IsValidIndex(Idx) || Delta.ContainsNaN()) return false;
                Shift[Vertices[Idx]]=Delta;
            }
        }
    }
    if (!Src.bOk || Src.Ptr!=Src.End) return false;
    Desc.ResumeVertexInstanceIndexing();
    Desc.ResumePolygonIndexing();
    Desc.ResumePolygonGroupIndexing();
    Mesh->SetImportedBounds(FBoxSphereBounds(Box.ExpandBy(1.3)));
    Mesh->SetHasVertexColors(true);
    Mesh->SetVertexColorGuid(FGuid::NewGuid());
    auto& LOD=Mesh->AddSourceModel();
    LOD.BuildSettings.bRecomputeNormals=false;
    LOD.BuildSettings.bRecomputeTangents=true;
    LOD.BuildSettings.bUseMikkTSpace=true;
    LOD.BuildSettings.bUseFullPrecisionUVs=true;
    LOD.BuildSettings.bUseHighPrecisionTangentBasis=true;
    LOD.BuildSettings.bRemoveDegenerates=true;
    LOD.BuildSettings.ThresholdPosition=0.00002f;
    LOD.BuildSettings.MorphThresholdPosition=.0002f;
    LOD.ReductionSettings.NumOfTrianglesPercentage=1.f;
    LOD.ReductionSettings.NumOfVertPercentage=1.f;
    LOD.ScreenSize.Default=1.f;
    auto& Model=Mesh->GetImportedModel()->LODModels;
    if (!Model.Num()) Model.Add(new FSkeletalMeshLODModel());
    Model[0].NumTexCoords=4;
    if (!Mesh->CreateMeshDescription(0,MoveTemp(Desc)) || !Mesh->CommitMeshDescription(0)) return false;
    if (!Skeleton->MergeAllBonesToBoneTree(Mesh,false)) return false;
    Mesh->InvalidateDeriveDataCacheGUID();
    Mesh->PostEditChange();
    FAssetCompilingManager::Get().FinishAllCompilation();
    UE_LOG(LogAtelier,Display,TEXT("rig %s %d bones %d/%d morphs %d tris from %d, verts=%d"),*Key,NB,Mesh->GetMorphTargets().Num(),NM,
        Model[0].IndexBuffer.Num()/3,Total,Model[0].NumVertices);
    if (Mesh->GetMorphTargets().Num()!=NM || !Model[0].NumVertices) return false;
    return Save(Skeleton) && Save(Mesh);
}
