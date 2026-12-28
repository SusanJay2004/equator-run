#include "Meadow.h"
#include "IsleAtlas.h"
#include "Equator.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/DecalComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInterface.h"

void FMeadow::Start(AActor* Owner,FIsleAtlas& Atlas,UMaterialInterface* Leaves)
{
    Parent=Owner;
    Green=Leaves;
    Ground.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Soil.M_Soil")));
    if (!Ground.IsValid()) UE_LOG(LogEquator,Error,TEXT("Missing soil decal"));
    for (int32 I=0;I<4;I++)
    {
        const FString Path=FString::Printf(TEXT("/Game/Generated/Prop/SM_Turf%d.SM_Turf%d"),I,I);
        Varieties[I].Reset(LoadObject<UStaticMesh>(nullptr,*Path));
        if (!Varieties[I].IsValid()) UE_LOG(LogEquator,Error,TEXT("Missing %s"),*Path);
    }
    Atlas.OnTurf=[this](int32 Key,FVector Origin,const TArray<FQuayInstance>& List){Plant(Key,Origin,List);};
    Atlas.OnMow=[this](int32 Key){Remove(Key);};
}

bool FMeadow::FrameOf(const FQuayInstance& P,const FVector& Pivot,FTransform& Out)
{
    // The last two floats carry slopes along east and south. The loader
    // converts the second to degrees because the record shares a layout
    // with props. In Unreal north is X and east is Y.
    const double East=P.Scale,South=FMath::DegreesToRadians(double(P.Yaw));
    if (P.Kind>=8 || P.Position.ContainsNaN() || !FMath::IsFinite(East+South)
        || FMath::Abs(East)>.320001 || FMath::Abs(South)>.320001) return false;
    const double Direction=(P.Kind>=4 ? -1. : 1.);
    const FVector X=FVector(1.,0.,-South)*Direction;
    const FVector Y=FVector(0.,1.,East)*Direction;
    const FVector N=FVector::CrossProduct(X,Y).GetSafeNormal();
    const FQuat Basis=FRotationMatrix::MakeFromZX(N,X).ToQuat();
    Out=FTransform(Basis,P.Position-Pivot,FVector(X.Size(),Y.Size(),1.));
    return true;
}

void FMeadow::Plant(int32 Key,FVector Pivot,const TArray<FQuayInstance>& List)
{
    if (!Parent.IsValid() || List.IsEmpty()) return;
    auto& Tile=Active.Add(Key);
    TArray<FTransform> Bands[4];
    for (auto& P:List)
    {
        if (P.Kind==8 || P.Kind==9)
        {
            if (!P.Position.ContainsNaN() && FMath::IsFinite(P.Scale+P.Yaw) && P.Scale>.1f && P.Scale<4.f)
                Tile.Roots.Add(P);
            continue;
        }
        FTransform Patch;
        if (FrameOf(P,Pivot,Patch)) Bands[P.Kind%4].Add(Patch);
    }
    if (!Tile.Roots.IsEmpty()) bMoved=true;
    for (int32 I=0;I<4;I++)
    {
        if (Bands[I].IsEmpty() || !Varieties[I].IsValid()) continue;
        auto* Part=NewObject<UInstancedStaticMeshComponent>(Parent.Get());
        Part->SetMobility(EComponentMobility::Static);
        Part->SetCanEverAffectNavigation(false);
        Part->SetGenerateOverlapEvents(false);
        Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Part->SetWorldLocation(Pivot);
        Part->SetStaticMesh(Varieties[I].Get());
        Part->SetMaterial(0,Green.Get());
        Part->SetCastShadow(false);
        Part->SetAffectDistanceFieldLighting(false);
        Part->SetReceivesDecals(false);
        Part->SetCullDistances(3460,5380);
        Part->AddInstances(Bands[I],false,false,false);
        Part->RegisterComponent();
        Tile.Parts.Add(Part);
        Tile.Count+=Bands[I].Num();
    }
    Plots+=Tile.Count;
}

void FMeadow::Remove(int32 Key)
{
    FSlice Tile;
    if (!Active.RemoveAndCopyValue(Key,Tile)) return;
    Plots-=Tile.Count;
    if (!Tile.Roots.IsEmpty()) bMoved=true;
    for (auto& Part:Tile.Parts)
        if (Part.IsValid()) Part->DestroyComponent();
}

FTransform FMeadow::Projection(const FQuayInstance& P)
{
    // The root is 1.1 cm above the ground triangles. A hard casting
    // must not continue onto a parallel, raised kerb. Leaves can
    // follow the terrain over a broader range on a sloping lawn.
    const double R=FMath::Clamp(100.*double(P.Scale),59.,312.);
    const FQuat Down=FRotator(-90.,P.Yaw,0.).Quaternion();
    return FTransform(Down,P.Position-FVector(0.,0.,1.1),FVector(P.Kind==9?46.:9.8,R,R));
}

void FMeadow::Update(FVector Eye,int32 Level,float Wet)
{
    if (!Ground.IsValid() || !Parent.IsValid()) return;
    if (!bMoved && Level==Quality && FMath::Abs(Damp-Wet)<.053f && FVector::DistSquared(Eye,Previous)<FMath::Square(109.)) return;
    Quality=Level; Damp=Wet; bMoved=false; Previous=Eye;
    struct FCandidate {double Distance; const FQuayInstance* Pit;};
    TArray<FCandidate,TInlineAllocator<96>> Near;
    const double Radius=Level==0 ? 1570. : Level==1 ? 2200. : 3160.;
    for (const auto& Item:Active)
        for (const auto& P:Item.Value.Roots)
        {
            const double D=FVector::DistSquared(Eye,P.Position);
            if (D<Radius*Radius) Near.Add({D,&P});
        }
    Near.Sort([](const FCandidate& A,const FCandidate& B){return A.Distance<B.Distance;});
    const int32 Max=FMath::Min(Near.Num(),Level<=0?10:Level==1?21:48);
    for (int32 I=0;I<Max;I++)
    {
        auto& P=*Near[I].Pit;
        const bool bSoft=P.Kind==9;
        const FTransform Here=Projection(P);
        auto* D=Pool.IsValidIndex(I)?Pool[I].Get():nullptr;
        if (!D)
        {
            D=NewObject<UDecalComponent>(Parent.Get());
            D->SetDecalMaterial(Ground.Get());
            D->DecalSize=FVector(1.);
            D->SetWorldTransform(Here);
            D->SetFadeScreenSize(.0008f);
            D->SetSortOrder(-28);
            D->RegisterComponent();
            if (I==Pool.Num()) Pool.Add(D);
            else Pool[I]=D;
        }
        else
        {
            if (!D->GetComponentTransform().Equals(Here,.001)) D->SetWorldTransform(Here);
            if (!D->IsVisible()) D->SetVisibility(true);
        }
        const float Fade=float(FMath::Clamp((1.-FMath::Sqrt(Near[I].Distance)/Radius)*3.45,0.,1.));
        const FLinearColor Data((bSoft?.625f:0.f)+Wet*.318f,Fade,FMath::Frac(FMath::Abs(P.Yaw)*.01543f),1.f);
        if (!D->DecalColor.Equals(Data,.013f)) D->SetDecalColor(Data);
    }
    for (int32 I=Max;I<VisibleRoots;I++)
        if (Pool[I].IsValid()) Pool[I]->SetVisibility(false);
    VisibleRoots=Max;
}
