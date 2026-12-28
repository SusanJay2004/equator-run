#include "StreetWildlife.h"
#include "IsleDirector.h"
#include "Components/PoseableMeshComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Materials/MaterialInstanceDynamic.h"

bool FStreetWildlife::Ready() const
{
    for(int32 J=0;J<Count;++J)
    {
        const auto* P=Performers[J].Skin.Get();
        if(!P || !P->IsRegistered() || !P->IsRenderStateCreated())return false;
    }
    return true;
}

bool FStreetWildlife::Apply(AIsleDirector* World,TConstArrayView<float> Frames,FLinearColor Sky,bool bCut)
{
    const int32 N=Frames.Num()/Stride;
    if(N>MaxAnimals || Frames.Num()!=N*Stride)return false;
    if(N&&!Coat)Coat.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Fauna.M_Fauna")));
    if(N&&!Coat)return false;
    for(int32 J=0;J<N;++J)
    {
        const float* In=Frames.GetData()+J*Stride;
        const int32 Kind=int32(In[0]),Bones=int32(In[1]);
        if(Kind<0 || Kind>=8 || Bones<1 || Bones>28)return false;
        if(!Species[Kind])
        {
            const FString Path=FString::Printf(TEXT("/Game/Generated/Cast/SK_Fauna%d.SK_Fauna%d"),Kind,Kind);
            Species[Kind].Reset(LoadObject<USkeletalMesh>(nullptr,*Path));
            if(!Species[Kind])return false;
        }
        const FQuat Q(In[5],In[6],In[7],In[8]);
        const FVector Location(In[2],In[3],In[4]);
        if(!Q.IsNormalized() || Location.ContainsNaN() || !(In[9]>.001f && In[9]<30.f))return false;
        const FTransform Frame(Q,Location,FVector(In[9]));
        FSlot& Actor=Performers[J];
        auto* Mesh=Actor.Skin.Get();
        const bool bNewBody=Actor.Species!=Kind || !Mesh || J>=Count;
        if(!Mesh)
        {
            Mesh=NewObject<UPoseableMeshComponent>(World);
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetCanEverAffectNavigation(false);
            Mesh->SetGenerateOverlapEvents(false);
            Mesh->SetReceivesDecals(false);
            Mesh->SetLightingChannels(true,true,false);
            Mesh->SetCastShadow(true);
            Mesh->bComponentUseFixedSkelBounds=true;
            Mesh->SetBoundsScale(1.85f);
            Mesh->VisibilityBasedAnimTickOption=EVisibilityBasedAnimTickOption::AlwaysTickPoseAndRefreshBones;
            Mesh->AddTickPrerequisiteActor(World);
            Actor.Skin=Mesh;
            Actor.Dye=UMaterialInstanceDynamic::Create(Coat.Get(),Mesh);
        }
        if(bNewBody)
        {
            Mesh->SetSkinnedAssetAndUpdate(Species[Kind].Get());
            Mesh->SetMaterial(0,Actor.Dye.Get());
            Actor.Species=Kind;
            Mesh->SetVisibility(true);
        }
        Mesh->SetWorldTransform(Frame,false,nullptr,bCut||bNewBody?ETeleportType::TeleportPhysics:ETeleportType::None);
        if(!Mesh->IsRegistered())Mesh->RegisterComponent();
        if(Mesh->BoneSpaceTransforms.Num()!=Bones)return false;
        const int32 Flags=int32(In[11]);
        Actor.Dye->SetVectorParameterValue(TEXT("Features"),FLinearColor(In[10],float(Flags&1),float((Flags>>1)&1),In[9]));
        Actor.Dye->SetVectorParameterValue(TEXT("SkyState"),Sky);
        for(int32 K=0;K<Bones;++K)
        {
            const float* D=In+12+K*10;
            const FQuat R(D[3],D[4],D[5],D[6]);
            const FVector V(D[0],D[1],D[2]),Scale(D[7],D[8],D[9]);
            if(!R.IsNormalized() || V.ContainsNaN() || Scale.ContainsNaN())return false;
            Mesh->BoneSpaceTransforms[K]=FTransform(R,V,Scale);
        }
        Mesh->MarkRefreshTransformDirty();
    }
    for(int32 J=N;J<Count;J++)if(Performers[J].Skin.IsValid())Performers[J].Skin->SetVisibility(false);
    Count=N;
    return true;
}
