#pragma once
#include "CoreMinimal.h"

// Local moisture travels separately from city-wide wet asphalt. A single
// material instance can represent an exposed runner or a dry shop guest.
struct FWear
{
    FLinearColor Skin,Coat,Eye;
    float Hair;
    static FWear Compose(const FLinearColor& Sky,const FLinearColor& Contact)
    {
        const auto Sat=[](float V){return FMath::Clamp(V,0.f,1.f);};
        const float Film=Sat(Contact.R),Cloth=Sat(Contact.G),Warmth=Sat(Contact.B),Direct=Sat(Contact.A);
        return {FLinearColor(Sky.R,Film,Warmth,1.f),
                FLinearColor(Sky.R,Cloth,Direct,1.f),
                FLinearColor(Sky.R,Film,Direct,1.f),
                Sat(.857f*Film+.134f*Cloth+.051f*Warmth)};
    }
    static FWear Resident(const FLinearColor& Sky,bool bSheltered)
    {
        const float Wet=bSheltered?.109f:1.f;
        return Compose(Sky,FLinearColor(Wet*Sky.B*.753f,Wet*(.46f*Sky.G+.437f*Sky.B),0.f,Wet*Sky.B));
    }
};
