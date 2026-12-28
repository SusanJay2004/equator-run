#pragma once
#include "CoreMinimal.h"
#include "QuayMesh.h"

class AIsleDirector;

/** Moving pieces of the original landmark survey. The wheel and passenger
 * cars share the same pivot, but only the wheel inherits the rotation. */
class FPromenade
{
public:
    struct FPiece
    {
        FVector Pivot=FVector::ZeroVector;
        FQuayBuffer Data;
        TWeakObjectPtr<UQuayMesh> Mesh;
        int32 Particles=0;
        double Extent=0;
    };
    FPiece Rigs[3];
    TArray<FPiece> Springs;
    bool Read(TConstArrayView<uint8> Packet);
    bool Start(AIsleDirector* Host,TArray<TObjectPtr<UMaterialInterface>>& Palette);
    void Step(const FVector& At,const TArray<TObjectPtr<UMaterialInterface>>& Palette,
              double Time,float Hour,int32 Level);
    FTransform Cabin(int32 Number,double Seconds) const;
private:
    TWeakObjectPtr<AIsleDirector> Parent;
    TWeakObjectPtr<UQuayMesh> Gondolas[28];
    static FQuat Wheel(double Angle);
    void Basin();
    bool bWheel=false,bGlobe=false;
    UQuayMesh* Make(const FPiece& Geo,const TArray<TObjectPtr<UMaterialInterface>>& Palette,
                    const FTransform& Initial,bool bRain=false);
};
