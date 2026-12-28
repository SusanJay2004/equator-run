#pragma once
#include "CoreMinimal.h"

/** Local centimetres, quaternion, uniform scale, a 27-joint body, six
 * expression channels, then a count and the optional articulated vehicle. */
struct FPartyStream
{
    static constexpr int Max=7, Rig=8, Face=Rig+27*7, Count=Face+6, Values=Count+1;
    static constexpr int DriverKey=8223000;
    static bool Driver(int Key){return Key>=DriverKey && Key<DriverKey+8;}
    static TConstArrayView<float> Read(TConstArrayView<float> Raw,int At)
    {
        if(At<0 || At>Raw.Num()-Values)return {};
        const float Size=Raw[At+Count];
        if(!FMath::IsFinite(Size) || Size<0 || Size>160 || Size!=float(int(Size)))return {};
        const int Span=Values+7*int(Size);
        if(Span>Raw.Num()-At)return {};
        return Raw.Slice(At,Span);
    }
};
