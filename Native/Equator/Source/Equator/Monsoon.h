#pragma once
#include "CoreMinimal.h"

/** The simulation supplies the local solar angles. One common response
 * drives the sky, wet street, headlamps and neon; no day/night switch. */
struct FEquatorSky
{
    FRotator Direct{},Satellite{};
    FLinearColor Daylight{},Air{},SkyLight{},CloudTint{},Atmosphere{};
    float Solar=0,Lunar=0,Day=0,Night=0,Density=0,Storm=0,Sunset=0,Flash=0,Haze=0,Cloud=0;
    void Moonlight(const FVector& Direction,float Illuminated);
    static FEquatorSky Calculate(float Elevation,float Azimuth,float Cover,float Haze,float Rain,float Whiteout);
};
