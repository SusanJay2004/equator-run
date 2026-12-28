#include "IsleDirector.h"
#include "Equator.h"
#include "Dom/JsonObject.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"

void AIsleDirector::BuildFirmament()
{
    auto* Base=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Zenith.M_Zenith"));
    if (!Base) {UE_LOG(LogEquator,Error,TEXT("Missing the celestial material"));return;}
    StarChart=UMaterialInstanceDynamic::Create(Base,this);
    Firmament=NewObject<UProceduralMeshComponent>(this,TEXT("CelestialSphere"));
    Firmament->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Firmament->SetCanEverAffectNavigation(false);
    Firmament->SetGenerateOverlapEvents(false);
    Firmament->SetCastShadow(false);
    Firmament->SetVisibleInRayTracing(false);
    Firmament->bUseAsOccluder=false;
    Firmament->bVisibleInRealTimeSkyCaptures=true;
    Firmament->bAffectDistanceFieldLighting=false;
    Firmament->bAffectDynamicIndirectLighting=false;
    Firmament->SetVisibility(false);
    Firmament->SetMaterial(0,StarChart);
    // A single infinite sky for all views including rear-view mirrors.
    // It stays still while we drive. The material only uses view direction.
    constexpr int32 Sides=32,Rows=16;
    TArray<FVector> Points;
    TArray<int32> Index;
    for(int32 J=0;J<=Rows;++J)
    {
        const double H=UE_DOUBLE_PI*(double(J)/Rows-.5);
        const double R=FMath::Cos(H);
        for(int32 I=0;I<Sides;++I)
        {
            const double A=2.*UE_DOUBLE_PI*I/Sides;
            Points.Add(FVector(R*FMath::Cos(A),R*FMath::Sin(A),FMath::Sin(H))*13200000.);
            if(J==0) continue;
            const int32 A0=Sides*(J-1)+I,B0=Sides*(J-1)+(I+1)%Sides;
            if(J>1) Index.Append({A0,B0,A0+Sides});
            if(J<Rows) Index.Append({B0,B0+Sides,A0+Sides});
        }
    }
    Firmament->CreateMeshSection(0,Points,Index,TArray<FVector>(),TArray<FVector2D>(),TArray<FColor>(),TArray<FProcMeshTangent>(),false);
    Firmament->RegisterComponent();
}

void AIsleDirector::CelestialFrame(const FJsonObject& Data)
{
    const TArray<TSharedPtr<FJsonValue>>* Values=nullptr;
    if(!StarChart || !Data.TryGetArrayField(TEXT("heavenly"),Values) || !Values || Values->Num()!=27) return;
    float V[27];
    for(int32 J=0;J<27;J++)
    {
        if(!(*Values)[J]) return;
        V[J]=float((*Values)[J]->AsNumber());
        if(!FMath::IsFinite(V[J]))return;
    }
    if (V[3]<.003f || V[3]>.006f) return;
    const FVector ToMoon(V[0],V[1],V[2]);
    if (!ToMoon.IsNormalized()) return;
    Selene=ToMoon;
    LitFraction=V[7];
    auto Pack=[this,&V](FName Name,int I){
        StarChart->SetVectorParameterValue(Name,FLinearColor(V[I],V[I+1],V[I+2],1.f));
    };
    Pack(TEXT("Orb"),0);
    Pack(TEXT("LunarAxis"),4);
    StarChart->SetVectorParameterValue(TEXT("MoonInfo"),FLinearColor(V[3],V[7],V[10],1.f));
    StarChart->SetVectorParameterValue(TEXT("Libration"),FLinearColor(V[8],V[9],V[11],1.f));
    Pack(TEXT("Venus"),12);
    Pack(TEXT("Jupiter"),15);
    Pack(TEXT("Mars"),18);
    Pack(TEXT("Saturn"),21);
    Pack(TEXT("Mercury"),24);
    if(!bCelestial)
    {
        bCelestial=true;
        Firmament->SetVisibility(true);
        SkyClock=-50.f;
    }
}
