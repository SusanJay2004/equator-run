#pragma once

#include "CoreMinimal.h"
#include "GroomCover.h"
#include "UObject/StrongObjectPtr.h"

class AIsleDirector;
class UPoseableMeshComponent;
class USkeletalMeshComponent;
class UStaticMeshComponent;
class USkeletalMesh;
class UMaterialInstanceDynamic;
class UTexture2D;
class UGroomComponent;
struct FStreamableHandle;

/** Shared wardrobes and facial atlases. The key follows a person, not
 * their index in the sorted visibility list, even while falling. */
class FStreetPeople final
{
public:
    FStreetPeople();
    ~FStreetPeople();
    bool Start(AIsleDirector* Owner);
    bool Frame(TConstArrayView<float> Data,int32 Count,const FVector& Origin,const FVector& Camera,const FLinearColor& Weather,bool bCut);
    bool Ready() const;
    int32 Visible() const { return Live.Num(); }
private:
    struct FEntry
    {
        uint32 Stamp=0;
        int32 Model=-1,FaceId=-1,Flags=-1;
        TWeakObjectPtr<UPoseableMeshComponent> Body;
        TWeakObjectPtr<USkeletalMeshComponent> Face,Uniform;
        TWeakObjectPtr<UStaticMeshComponent> Hand,Cameo,Helmet;
        TWeakObjectPtr<UGroomComponent> Cut;
        FGroomCover Cover;
        bool bFibreVisible=false;
        int32 HeadWait=0;
        TWeakObjectPtr<UMaterialInstanceDynamic> Wardrobe,Skin,Eye,Fibre;
        FLinearColor Weather=FLinearColor(-2,-2,-2);
        void Release();
    };
    TWeakObjectPtr<AIsleDirector> Parent;
    TStrongObjectPtr<UMaterialInterface> Clothes,Epidermis,Cornea,Feature,Strands;
    TSharedPtr<FStreamableHandle> Barbers[16];
    bool bFibreEnabled=false;
    TStrongObjectPtr<USkeletalMesh> Wardrobe[49];
    TStrongObjectPtr<USkeletalMesh> Heads[16];
    TStrongObjectPtr<UStaticMesh> Cameos[16];
#if !UE_BUILD_SHIPPING
    int32 DetailOverride=INDEX_NONE;
#endif
    TStrongObjectPtr<UTexture2D> Portraits[4];
    TStrongObjectPtr<UStaticMesh> Carry[2],JetShell;
    TMap<int32,FEntry> Live;
    uint32 Stamp=0;
    USkeletalMesh* Suit(int32 Id);
    bool Dress(FEntry& Person,const float* D,const FTransform& Pose);
    bool Head(FEntry& Person,const float* D);
    bool Distant(FEntry& Person,const float* D);
    bool Accessories(FEntry& Person,int32 Flags);
    bool Coiffure(FEntry& Person,const float* Data);
    void Express(FEntry& Person,const float* D,const FLinearColor& Sky);
};
