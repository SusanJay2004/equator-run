#pragma once
#include "CoreMinimal.h"

// Motor uses the spare traffic seat channels for this private cockpit.
// Read the aircraft axes, not the head camera, so free look has no effect.
struct FFlightPanel
{
    static FLinearColor Read(const FQuat& Frame,double HeightCm)
    {
        const double Pitch=FMath::Asin(FMath::Clamp(Frame.GetAxisX().Z,-1.,1.));
        const double Bank=FMath::Atan2(Frame.GetAxisY().Z,Frame.GetAxisZ().Z);
        constexpr double SeaCm=-137.; // src/sg/coastline.ts
        const int32 Metres=FMath::Clamp(FMath::RoundToInt((HeightCm-SeaCm)*.01),0,999);
        return FLinearColor(float(Pitch),float(Bank),float(1+Metres));
    }
};
