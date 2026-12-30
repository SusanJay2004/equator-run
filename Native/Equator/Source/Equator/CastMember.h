#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "ClothFollow.h"
#include "Locket.h"
#include "GroomCover.h"
#include "CastMember.generated.h"

class USkeletalMeshComponent;
class UPoseableMeshComponent;
class UGroomComponent;
class UMaterialInstanceDynamic;

/** Native playable cast. Eye motion and expression use independent curves
 * so a character can glance and blink while holding a pose. */
UCLASS(Transient)
class EQUATOR_API ACastMember final : public AActor
{
    GENERATED_BODY()
public:
    ACastMember();
    bool Choose(int32 Id, const FLinearColor& Sky, bool bHero=true, int32 Look=0);
    void Expression(float Blink, float Open, float Smile, float Focus, FVector2D Gaze);
    void Environment(const FLinearColor& Sky);
    void Weathering(const FLinearColor& Sky,const FLinearColor& Contact);
    void Reflection(const FVector& EyeAxis);
    FLinearColor PrevWet=FLinearColor(-2,-2,-2,-2);
    float PrevNight=-2.f;
    float BaseSheen=.023f,BaseGlint=.113f;
    static FString Alias(int32 Id);
    static float HeightScale(int32 Id);
    void Pose(TConstArrayView<FTransform> Bones,double Delta,bool bCut);
    FClothFollow Drape;
    FLocket Earring;
    void Carry(float Draw,float Recoil,float Guard,bool bRotary,float Barrel,const FLinearColor& Weather);
    void Headgear(bool bHelmet, bool bInterior, UMaterialInterface* Paint);
    UPROPERTY(Transient) TObjectPtr<class UStaticMeshComponent> Helmet;
    UPROPERTY(Transient) TObjectPtr<UPoseableMeshComponent> Body;
    UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> Coat;
    UPROPERTY(Transient) TObjectPtr<USkeletalMeshComponent> Face;
    UPROPERTY(Transient) TObjectPtr<UGroomComponent> Cut;
    UPROPERTY(Transient) TObjectPtr<UStaticMeshComponent> Crop;
    UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> Ribbon;
    bool bPreferStrands=false;
    FGroomCover Cover;
    bool bUsingStrands=false;
    UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> Fibres;
    UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> Skin;
    UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> Cornea;
    UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> Filament;
    UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> Trim;
    UPROPERTY(Transient) TArray<TObjectPtr<UStaticMeshComponent>> Props;
    float PerformanceTime=0.f;
    int32 Grip=0;
    int32 Subject=INDEX_NONE;
    int32 Garment=0;
};
