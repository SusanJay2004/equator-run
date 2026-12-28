#include "Verge.h"
#include "Equator.h"
#include "IsleAtlas.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"

void FVerge::Start(AActor* World,FIsleAtlas& Atlas,UMaterialInterface* Leaves)
{
    Parent=World;
    Green=Leaves;
    auto* Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Verge.M_Verge"));
    if (!Mat)
    {
        UE_LOG(LogEquator,Error,TEXT("Missing street furniture material"));
        return;
    }
    Finish.Reset(UMaterialInstanceDynamic::Create(Mat,World));
    for (int32 I=0;I<Total;I++)
    {
        const FString Path=FString::Printf(TEXT("/Game/Generated/Prop/SM_Verge%d.SM_Verge%d"),I,I);
        Meshes[I].Reset(LoadObject<UStaticMesh>(nullptr,*Path));
        if (!Meshes[I].IsValid()) UE_LOG(LogEquator,Error,TEXT("Missing %s"),*Path);
    }
    Atlas.OnFit=[this](int32 Key,FVector Pivot,const TArray<FQuayInstance>& List){Fill(Key,Pivot,List);};
    Atlas.OnStrip=[this](int32 Key){Clear(Key);};
}

void FVerge::Weather(FLinearColor Sky)
{
    if (auto* M=Finish.Get()) M->SetVectorParameterValue(TEXT("SkyState"),Sky);
}

bool FVerge::Local(const FQuayInstance& P,const FVector& Origin,FTransform& Out)
{
    if (P.Kind>=Total || P.Position.ContainsNaN() || !FMath::IsFinite(P.Scale+P.Yaw) ||
        P.Scale<.5f || P.Scale>1.6f) return false;
    Out=FTransform(FRotator(0.,P.Yaw,0.),P.Position-Origin,FVector(1.,P.Scale,1.));
    return true;
}

void FVerge::Fill(int32 Key,const FVector& Origin,const TArray<FQuayInstance>& Instances)
{
    if (Instances.IsEmpty() || !Parent.IsValid()) return;
    TArray<FTransform> Groups[Total];
    for (const auto& P : Instances)
    {
        FTransform X;
        if (Local(P,Origin,X)) Groups[P.Kind].Add(X);
    }
    auto& Block=Blocks.Add(Key);
    for (int32 I=0;I<Total;I++)
    {
        auto& Items=Groups[I];
        if (Items.IsEmpty() || !Meshes[I].IsValid()) continue;
        auto* Part=NewObject<UInstancedStaticMeshComponent>(Parent.Get());
        Part->SetMobility(EComponentMobility::Static);
        Part->SetCanEverAffectNavigation(false);
        Part->SetGenerateOverlapEvents(false);
        Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Part->SetWorldLocation(Origin);
        Part->SetStaticMesh(Meshes[I].Get());
        Part->SetMaterial(0,Finish.Get());
        if (I>=2 && I<=5) Part->SetMaterial(1,Green.Get());
        Part->SetCastShadow(true);
        Part->SetCastContactShadow(true);
        Part->SetAffectDistanceFieldLighting(false);
        Part->SetReceivesDecals(false);
        // Original silhouette remains in the parcel at longer range.
        const bool bStreetLight=I==6 || I==7 || I==11;
        Part->SetCullDistances(bStreetLight?8800:5200,bStreetLight?10800:7600);
        Part->AddInstances(Items,false,false,false);
        Part->RegisterComponent();
        Block.Draws.Add(Part);
        Block.Count+=Items.Num();
    }
    Count+=Block.Count;
}

void FVerge::Clear(int32 Key)
{
    FBlock Block;
    if (!Blocks.RemoveAndCopyValue(Key,Block)) return;
    Count-=Block.Count;
    for (auto& Part:Block.Draws)
        if (Part.IsValid()) Part->DestroyComponent();
}
