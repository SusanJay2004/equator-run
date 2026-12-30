#pragma once
#include "CoreMinimal.h"
#include "ProceduralMeshComponent.h"
#include "QuayMesh.h"
#include "Waterline.h"
#include "WakeTrace.h"

class FJsonObject;
class AIsleDirector;
class UPointLightComponent;
class USpotLightComponent;
struct FSimFrame;

/** One dynamic vertex buffer shared by world-space rain, brake spray,
 * glints on street lights and brief impacts. All positions in cm. */
class FStreetFX
{
public:
    bool Start(AIsleDirector* Host);
    void Update(const FSimFrame& Scene,const FVector& Eye,const FRotator& Lens,
                const FLinearColor& Sky,bool bCut,bool bCab,const FTransform& Hero,TConstArrayView<FTransform> Joints);
    const EquatorWaterline::FFilm& RoadFilm() const {return Film;}
    static double NearCamera(double At,double Eye,double Width)
    {
        return At-Width*FMath::FloorToDouble((At-Eye)/Width+.5);
    }
    static float LampDrive(FLinearColor Sky)
    {
        return FMath::Max(Sky.R,FMath::SmoothStep(.128f,.86f,Sky.B)*.674f);
    }
private:
    struct FSource
    {
        TWeakObjectPtr<UPointLightComponent> Light;
        int64 Id=-1;
        float Power=0.f;
        float Desired=0.f;
        int32 Sequence=-1;
    };
    struct FDrop
    {
        double X,Y,Z;
        float Speed,Length,Tint;
    };
    struct FSpill
    {
        int64 Id;
        FVector Pos;
        FLinearColor Tint;
        float Energy,Radius,Size;
        FRotator Rot{0,0,0};
        float Cone=0,Score=0;
    };
    TWeakObjectPtr<AIsleDirector> Owner;
    TWeakObjectPtr<UProceduralMeshComponent> Spray;
    TArray<FDrop> Rain;
    EquatorWaterline::FFilm Film;
    FWakeTrace Wake;
    TArray<FQuayLamp> Nearby;
    TArray<FSource> Points,Spots;
    TArray<FSpill> Fixtures,Beacons;
    TArray<FVector> Positions;
    TArray<int32> Indices;
    TArray<FVector2D> Mapping,Data;
    TArray<FColor> Tints;
    FVector Camera,Forward,Side,Up,Origin;
    FVector Wind{},PreviousCamera{},Velocity{},Anchor{};
    FLinearColor Weather;
    double T=0.,Prev=-1.,SearchAt=-1.;
    float Dt=.016f,Drive=0.f;
    bool bIndoor=false,bCockpit=false,bSnap=false;
    int32 Emitted=0,Capacity=0,Quality=0,Serial=0,LastDraw=0;
    void Mount(TArray<FSource>& Pool,TArray<FSpill>& List,int32 Budget,bool bCone);
    void Streetlights();
    void Headlamps(const FSimFrame& State);
    void Quad(const FVector& P,const FVector& U,const FVector& V,FColor Tint,float Power,int32 Tag=0);
    void Streak(const FVector& A,const FVector& B,float Width,FColor Tint,float Power);
    void Downpour(const FJsonObject& Meta);
    void Breakup(const FSimFrame& State,const FTransform& Hero,TConstArrayView<FTransform> Joints,bool bShelter);
    void DisplaceWater(const FSimFrame& State,const FTransform& Hero,TConstArrayView<FTransform> Joints);
    void Flash(const FJsonObject& Meta,const FTransform& Hero,TConstArrayView<FTransform> Joints);
    void Send();
};
