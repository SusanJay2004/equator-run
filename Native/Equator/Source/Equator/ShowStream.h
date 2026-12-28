#pragma once
#include "CoreMinimal.h"

/** Each luminous point carries a world location (cm), packed RGB, radiant power and width. */
namespace EquatorShow
{
constexpr int32 Stride=6;
constexpr int32 MaxLights=16384;
inline bool Tail(int32 Total,int32 Before,int32 Fauna,int32 Points,int32& End)
{
    if(Points<0||Points>MaxLights||Fauna<0||Before<0||Total<Before)return false;
    End=Total-Stride*Points;
    return End>=Before && Fauna<=End-Before;
}
inline bool PrintId(int64 Value)
{
    return Value>=1000000000000LL && Value<=9999999999999LL;
}
}
