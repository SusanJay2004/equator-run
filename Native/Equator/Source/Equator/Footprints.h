#pragma once

#include "CoreMinimal.h"
#include "UObject/StrongObjectPtr.h"

class AIsleDirector;
class UDecalComponent;
class FJsonObject;
namespace EquatorWaterline {struct FFilm;}

/** A small pool of downward projections. Soft local contact is independent
 * of sun direction. High steps, missing shoes and airborne vehicles do not
 * leave permanent marks on the surface below them. */
class FFootprints
{
public:
    bool Start(AIsleDirector* Owner);
    void Frame(const FJsonObject& State,TConstArrayView<float> Packet,const FTransform& Hero,TConstArrayView<FTransform> Joints,const EquatorWaterline::FFilm* Film);
private:
    int32 Used=0;
    TStrongObjectPtr<UMaterialInterface> Shade;
    TWeakObjectPtr<AIsleDirector> City;
    TArray<TWeakObjectPtr<UDecalComponent>> Projectors;
    void Draw(FVector Site,const FQuat& Rotation,FVector Span,float Kind,float Strength,float Variant=0.f);
    void Sole(const FTransform& Shoe,double Ground,float Factor,bool bHero);
};
