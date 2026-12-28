#include "Atelier.h"
#include "GroomAsset.h"
#include "GroomAssetPhysics.h"
#include "HairDescription.h"
#include "HairAttributes.h"
#include "Materials/MaterialInterface.h"

bool Atelier::BuildGroom(FInput& Src)
{
    // Positions and physical widths have already been converted to cm.
    // Root UV controls tint and local density, not a hair-card texture.
    const FString Key=Src.Name();
    const int32 NC=Src.Read<int32>(), NP=Src.Read<int32>();
    if (!Src.bOk || NC<10 || NC>250000 || NP<NC*2 || NP>20000000) return false;
    FHairDescription D;
    D.InitializeStrands(NC);
    D.InitializeVertices(NP);
    using namespace HairAttribute;
    auto& SA=D.StrandAttributes();
    auto& VA=D.VertexAttributes();
    SA.RegisterAttribute<int32>(Strand::VertexCount);
    SA.RegisterAttribute<FVector2f>(Strand::RootUV);
    SA.RegisterAttribute<int32>(Strand::GroupID);
    VA.RegisterAttribute<FVector3f>(Vertex::Position);
    VA.RegisterAttribute<float>(Vertex::Width);
    VA.RegisterAttribute<FVector3f>(Vertex::Color);
    VA.RegisterAttribute<float>(Vertex::Roughness);
    auto Count=SA.GetAttributesRef<int32>(Strand::VertexCount);
    auto UV=SA.GetAttributesRef<FVector2f>(Strand::RootUV);
    auto Group=SA.GetAttributesRef<int32>(Strand::GroupID);
    auto Pos=VA.GetAttributesRef<FVector3f>(Vertex::Position);
    auto Width=VA.GetAttributesRef<float>(Vertex::Width);
    auto Dye=VA.GetAttributesRef<FVector3f>(Vertex::Color);
    auto Rough=VA.GetAttributesRef<float>(Vertex::Roughness);
    // Dye the long swept section towards its tips; a short crop is
    // deliberately retained lower at the temples. Work per point so
    // lowlights can run under and through the raised silver section.
    const bool bAsh=(Key==TEXT("Du"));
    int32 Next=0;
    for (int32 K=0; K<NC; ++K)
    {
        const FStrandID Id(K);
        const int32 Size=Src.Read<int32>();
        if (Size<2 || Size>192 || Next+Size>NP) return false;
        Count[Id]=Size;
        UV[Id]=Src.Read<FVector2f>();
        Group[Id]=0;
        const FVector3f Melanin=Src.Read<FVector3f>();
        const float Sheen=Src.Read<float>();
        for (int32 I=0; I<Size; ++I)
        {
            const FVertexID V(Next++);
            const FVector3f P=Src.Read<FVector3f>();
            const float Diameter=Src.Read<float>();
            if (!Src.bOk || P.ContainsNaN() || !(Diameter>0 && Diameter<.15f)) return false;
            Pos[V]=P;
            Width[V]=Diameter;
            FVector3f Tint=Melanin;
            const float RootFade=FMath::SmoothStep(0.f,.20f,float(I)/float(Size-1));
            if (bAsh)
            {
                float Upper=FMath::SmoothStep(15.8f,21.35f,P.Z);
                const float Spread=.89f+.23f*float((K*347u)%599u)/599.f;
                const float Lighter=.81f*Upper*(1.f-FMath::SmoothStep(.055f,.263f,Melanin.Y));
                Tint=FMath::Lerp(Melanin,FVector3f(.176f,.178f,.191f)*Spread,Lighter);
            }
            Dye[V]=Tint*(.86f+.14f*RootFade);
            Rough[V]=Sheen;
        }
    }
    if (Next!=NP || !D.IsValid() || Src.Ptr!=Src.End) return false;
    UGroomAsset* Asset=NewAsset<UGroomAsset>(TEXT("Cast"),TEXT("G_")+Key);
    Asset->SetNumGroup(1);
    Asset->CommitHairDescription(MoveTemp(D),EHairDescriptionType::Source);
    auto& Quality=Asset->GetHairGroupsInterpolation()[0].InterpolationSettings;
    Quality.HairToGuideDensity=.021f;
    Quality.InterpolationQuality=EHairInterpolationQuality::Low;
    const bool bFlow=Key==TEXT("Lan") || Key==TEXT("Mia");
    if (bFlow)
    {
        // The follicles remain rigid on the skull. Motion from the mass
        // and inertia of the free tips is solved on interpolation guides.
        auto& Model=Asset->GetHairGroupsPhysics()[0];
        Model.SolverSettings.EnableSimulation=true;
        Model.SolverSettings.NiagaraSolver=EGroomNiagaraSolvers::AngularSprings;
        Model.SolverSettings.SubSteps=5;
        Model.SolverSettings.IterationCount=5;
        Model.StrandsParameters.StrandsSize=EGroomStrandsSize::Size8;
        Model.StrandsParameters.StrandsThickness=.0125f;
        Model.ExternalForces.GravityVector=FVector(0,0,-288.);
        Model.ExternalForces.AirDrag=.169f;
        auto& Tissue=Model.MaterialConstraints;
        Tissue.BendConstraint.BendDamping=.029f;
        Tissue.BendConstraint.BendStiffness=Key==TEXT("Lan")?.216f:.139f;
        Tissue.StretchConstraint.StretchStiffness=1.74f;
        Tissue.StretchConstraint.StretchDamping=.018f;
        Tissue.StretchConstraint.ProjectStretch=true;
        Tissue.CollisionConstraint.SolveCollision=false;
        Tissue.CollisionConstraint.ProjectCollision=false;
    }
    auto& Render=Asset->GetHairGroupsRendering()[0];
    Render.GeometrySettings.HairRootScale=1.f;
    Render.GeometrySettings.HairTipScale=.92f;
    Render.ShadowSettings.HairShadowDensity=.83f;
    Render.AdvancedSettings.bUseStableRasterization=false;
    Render.MaterialSlotName=TEXT("Fibres");
    auto& Slots=Asset->GetHairGroupsMaterials();
    Slots.SetNum(1);
    Slots[0].SlotName=Render.MaterialSlotName;
    auto& Steps=Asset->GetHairGroupsLOD()[0].LODs;
    Steps.Reset();
    auto Step=[&](float Size,float Ratio,float Resolution,float WidthScale)
    {
        auto& L=Steps.AddDefaulted_GetRef();
        L.BindingType=EGroomBindingType::Rigid;
        L.Simulation=bFlow && Size>=.1f?EGroomOverrideType::Enable:EGroomOverrideType::Disable;
        L.GlobalInterpolation=EGroomOverrideType::Disable;
        L.CurveDecimation=Ratio;
        L.VertexDecimation=Resolution;
        L.ThicknessScale=WidthScale;
        L.ScreenSize=Size;
    };
    Step(1.f,1.f,1.f,1.f);
    Step(.265f,.59f,.83f,1.17f);
    Step(.103f,.317f,.657f,1.37f);
    Step(.039f,.154f,.546f,1.67f);
    UE_LOG(LogAtelier,Display,TEXT("groom %s %d curves %d points"),*Key,NC,NP);
    if (!Asset->CacheDerivedDatas()) return false;
    Asset->UpdateHairGroupsInfo();
    const auto& Info=Asset->GetHairGroupsInfo()[0];
    UE_LOG(LogAtelier,Display,TEXT("built %s %d curves %d points %d guides"),*Key,Info.NumCurves,Info.NumCurveVertices,Info.NumGuides);
    if (Info.NumCurves<NC*9/10) return false;
    return Save(Asset);
}
