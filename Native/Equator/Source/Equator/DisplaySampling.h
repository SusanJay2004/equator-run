#pragma once

namespace EquatorSampling
{
    // TSR history follows the output viewport, independent of the input
    // resolution. Never keep a second upscaled 4K image at 8K, even when
    // the player renders the current frame at a fraction of screen size.
    constexpr int HistoryPercent(int Level,int X,int Y,int DedicatedMiB,bool bD3D12)
    {
        if(Level<3 || !bD3D12 || DedicatedMiB<5120 || X<=0 || Y<=0 || X>=8192 || Y>=8192)return 100;
        const int Limit=DedicatedMiB>=7168 ? 3840*2160 : 2688*1512;
        int Low=100,High=200;
        while(Low<High)
        {
            const int Mid=(Low+High+1)/2;
            const int W=(X*Mid+99)/100,H=(Y*Mid+99)/100;
            if(W<=8192 && H<=8192 && W*H<=Limit) Low=Mid;
            else High=Mid-1;
        }
        return Low;
    }
}
