#pragma once
#include "CoreMinimal.h"

namespace EquatorShadows
{
    // Only fill the gap between nearby surfaces and their shadow maps.
    // A world-space trace keeps the radius constant in a close-up.
    constexpr float ContactLength(int32 Level)
    {
        return Level>=3 ? 6.5f : 0.f;
    }

    // Scene distances are centimetres. Keep the street budget for a person
    // at a rooftop window. Use stable splits in flight, with enough overlap
    // that pitching the chase camera cannot keep switching the cascades.
    inline float Range(bool bFlying,double CameraZ,int32 Level,float Previous)
    {
        constexpr float Street=20200.f;
        if(!bFlying || Level<=0)return Street;
        const float Low=Level==1 ? 46100.f : Level==2 ? 58700.f : 73600.f;
        const float High=Level==1 ? 79200.f : Level==2 ? 110400.f : 148000.f;
        if(CameraZ>(Previous>=High?13700.:17300.))return High;
        if(CameraZ>(Previous>Street?3550.:6100.))return Low;
        return Street;
    }
}
