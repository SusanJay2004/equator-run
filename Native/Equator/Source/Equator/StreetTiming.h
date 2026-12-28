#pragma once

#include "CoreMinimal.h"
#include "SimLink.h"

/** Samples are time-stamped when the input was sent, so a late response
 * does not turn into a pause and a burst. Never extrapolate past one short
 * display interval. Collision and game logic always use unmodified samples. */
class FStreetTiming
{
public:
    void Push(FSimPtr Sample,double Seconds);
    FSimPtr Present(double Seconds) const;
    // Schedule from the previous deadline. Advancing from a late frame
    // loses a full render interval every time the GPU runs a little early.
    static bool SampleMirror(double Now,double& Next,double Rate,bool bCut)
    {
        const double Period=1./Rate;
        if(!bCut && Now+Period*.12<Next)return false;
        Next=(bCut||Now>Next+Period*.81?Now:Next)+Period;
        return true;
    }
    int32 Filled=0;
private:
    FSimPtr Before,After;
    double Span=0.,At=0.;
    TArray<int32> Matches;
    int32 Cars=0,Joints=0,People=0;
};
