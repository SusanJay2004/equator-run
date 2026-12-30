#pragma once
#include "CoreMinimal.h"

/** Metres in the simulation's east/south frame. Retain fixed-time samples
 * so a bend in the trail and a handprint survive a change in frame rate. */
class FWakeTrace
{
public:
    struct FPoint
    {
        FVector2D P{};
        double T=-10.;
        float Energy=0.f;
    };
    FPoint Impact[6];
    FPoint Release[2];
    FVector2D Outflow[2]{};
    // Horizontal entry velocity (m/s) and normalised impact energy.
    FVector Splash(int32 Index) const;
    int32 Kind=0;
    double Span() const {return Kind==2?.286:.347;}
    void Step(double T,int32 Mode,int32 Actor,FVector2D P,float Energy,bool bCut);
    void Touch(int32 Limb,FVector Tip);
    FPoint Sample(int32 Index) const;
private:
    FVector2D Entry[6]{};
    FPoint History[32];
    FPoint Head;
    double Next=0.,Last=-1.;
    int32 Subject=0,Slot=0,Palm=0,Heel=0;
    struct FLimb
    {
        FVector Point{};
        double Hit=-10.;
        bool bAbove=false,bSubmerged=false;
    } Limbs[4];
    static FPoint Between(const FPoint& A,const FPoint& B,double T);
};
