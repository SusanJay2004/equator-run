#include "Canopy.h"
#include "IsleAtlas.h"
#include "Equator.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Engine/StaticMesh.h"

void FCanopy::Start(AActor* City,FIsleAtlas& Atlas,UMaterialInterface* Leaves)
{
    Parent=City;
    Green=Leaves;
    auto* Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Bark.M_Bark"));
    if (Mat) Bark.Reset(UMaterialInstanceDynamic::Create(Mat,City));
    for (int32 I=0; I<Total; ++I)
    {
        const FString Name=FString::Printf(TEXT("/Game/Generated/Prop/SM_Tree%d.SM_Tree%d"),I,I);
        Species[I].Reset(LoadObject<UStaticMesh>(nullptr,*Name));
        if (!Species[I].IsValid()) UE_LOG(LogEquator,Error,TEXT("Missing %s"),*Name);
    }
    Atlas.OnPlant=[this](int32 Id,const TArray<FQuayInstance>& Trees){ Install(Id,Trees); };
    Atlas.OnUproot=[this](int32 Id){ Remove(Id); };
}
void FCanopy::Weather(FLinearColor Sky)
{
    if (auto* Material=Bark.Get()) Material->SetVectorParameterValue(TEXT("SkyState"),Sky);
}
void FCanopy::Install(int32 Key,const TArray<FQuayInstance>& Trees)
{
    if (Trees.IsEmpty() || !Parent.IsValid()) return;
    FStand& Stand=Planted.Add(Key);
    TArray<FTransform> Groups[Total];
    const FVector Pivot(Trees[0].Position.X,Trees[0].Position.Y,4.);
    for (const auto& Tree:Trees)
    {
        if (Tree.Kind>=4 || Tree.Scale<=0 || Tree.Position.ContainsNaN()) continue;
        // Survey yaw rotates east towards south, and the pavement
        // collider is buried four centimetres below the terrain.
        // Use absolute coordinates, independent of the order in which
        // sectors arrive. grow.ts stores the extra forms after the palm.
        const uint32 Variant=Tree.Kind==3 ? 0u : HashCombineFast(
            ::GetTypeHash(FMath::RoundToInt(Tree.Position.X)),
            ::GetTypeHash(FMath::RoundToInt(Tree.Position.Y))) % 3u;
        const int32 Index=Variant==0 ? Tree.Kind : 4+Tree.Kind+3*int32(Variant-1);
        Groups[Index].Emplace(FRotator(0,Tree.Yaw,0),Tree.Position-Pivot,FVector(Tree.Scale));
    }
    for (int32 Kind=0;Kind<Total; ++Kind)
    {
        const auto& Row=Groups[Kind];
        if (Row.IsEmpty() || !Species[Kind].IsValid()) continue;
        auto* Part=NewObject<UInstancedStaticMeshComponent>(Parent.Get());
        Part->SetMobility(EComponentMobility::Static);
        Part->SetCanEverAffectNavigation(false);
        Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Part->SetGenerateOverlapEvents(false);
        Part->SetCastShadow(true);
        Part->SetCastContactShadow(true);
        Part->SetReceivesDecals(false);
        Part->SetAffectDistanceFieldLighting(false);
        Part->SetWorldLocation(FVector(Pivot.X,Pivot.Y,0));
        Part->SetStaticMesh(Species[Kind].Get());
        Part->SetMaterial(0,Bark.Get());
        Part->SetMaterial(1,Green.Get());
        Part->SetCullDistances(71500,78600);
        Part->AddInstances(Row,false,false,false);
        Part->RegisterComponent();
        Stand.Rows.Add(Part);
        Stand.Trees+=Row.Num();
    }
    Count+=Stand.Trees;
}
void FCanopy::Remove(int32 Key)
{
    FStand Stand;
    if (!Planted.RemoveAndCopyValue(Key,Stand)) return;
    Count-=Stand.Trees;
    for (const auto& Part:Stand.Rows)
        if (Part.IsValid()) Part->DestroyComponent();
}
