#pragma once

// Only the execution-speed flag belongs to the gameplay request. The caller
// re-reads the system policy before changing it, including on focus loss.
struct FPlayPacing
{
    static constexpr unsigned Speed=1;
    static constexpr bool Request(bool bActive,bool bPaused,bool bMains)
    {
        return bActive && !bPaused && bMains;
    }
    static constexpr unsigned Control(bool bRequest,bool bOwned,unsigned Mask,unsigned State)
    {
        if (State & Speed) return Mask;
        if (bRequest) return Mask | Speed;
        return bOwned ? Mask & ~Speed : Mask;
    }
};
