#pragma once

#include "CoreMinimal.h"
struct FQuayMeshData;

namespace EquatorTide
{
    constexpr int32 Radius=32;
    constexpr double Spacing=12.5;
    constexpr double WaterZ=-137.;
    void Surface(FQuayMeshData& Sea);
}
