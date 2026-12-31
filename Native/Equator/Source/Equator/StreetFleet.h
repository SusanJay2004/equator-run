#pragma once

#include "CoreMinimal.h"
#include "UObject/StrongObjectPtr.h"

class UPoseableMeshComponent;
class UStaticMeshComponent;
class UMeshComponent;
class USkeletalMesh;
class UMaterialInstanceDynamic;
class AIsleDirector;

/** Each visible traffic ID retains its component through LOD changes,
 * letting the renderer keep the previous transform and velocity. */
class FStreetFleet
{
public:
    FStreetFleet();
    ~FStreetFleet();
    bool Start(AIsleDirector* Owner);
    bool Frame(TConstArrayView<float> Data,int32 Count,int32 Joints,const FVector& Origin,
        const FLinearColor& Sky,bool bCut,bool bCockpit,TConstArrayView<float> Crew={},TConstArrayView<float> Windows={});
    static constexpr int32 WindowRecord=19;
    UMaterialInterface* PlayerFinish(int32 Key=0) const;
    int32 Visible() const { return Live.Num(); }
    bool Ready() const;
private:
    struct FEntry
    {
        int32 Model=INDEX_NONE;
        bool bRigid=false;
        bool bMarked=false;
        uint32 Stamp=0;
        TWeakObjectPtr<UMeshComponent> Shell;
        TWeakObjectPtr<UMaterialInstanceDynamic> Paint;
        TWeakObjectPtr<UMaterialInstanceDynamic> Glass;
        int32 Tint=INDEX_NONE;
        int32 Recipe=INDEX_NONE;
        FLinearColor Weather=FLinearColor(-2,-2,-2);
    };
    TWeakObjectPtr<AIsleDirector> Parent;
    TStrongObjectPtr<UMaterialInterface> Traffic,Machine,Window;
    TStrongObjectPtr<USkeletalMesh> Rigs[21];
    TStrongObjectPtr<UStaticMesh> Autos[18];
    TMap<int32,FEntry> Live;
    TStrongObjectPtr<class UTextureRenderTarget2D> RearSource;
    TStrongObjectPtr<UMaterialInstanceDynamic> RearDisplay;
    TWeakObjectPtr<class USceneCaptureComponent2D> RearCamera;
    TWeakObjectPtr<UStaticMeshComponent> Panels;
    int32 PanelModel=INDEX_NONE;
    double NextSample=0;
    void Dash(bool bInside,bool bRefresh);
    uint32 Stamp=0;
    bool Make(FEntry& Item,int32 Model,bool bRigid,const FTransform& At);
    void Shade(FEntry& Item,const float* State,const FLinearColor& Sky,bool bInterior);
};
