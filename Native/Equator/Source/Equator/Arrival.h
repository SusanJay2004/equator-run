#pragma once
#include "CoreMinimal.h"

// Only the initial spawn and a long jump in world space use a cover.
// A cut to a mirror or a portrait must not interrupt driving.
struct FEquatorArrival
{
    void Visit(const FVector& Destination,double Now)
    {
        const bool bFar=!bKnown || FVector::DistSquared2D(Last,Destination)>FMath::Square(22000.);
        Last=Destination;
        if(!bFar)return;
        bFirst=!bKnown;
        bKnown=true;
        bWaiting=true;
        Began=Advanced=Now;
        Revealed=0.;
        Alpha=1.;
        Current=Total=Settled=0;
    }
    void Step(double Now,int32 Loaded,int32 Requested,bool bReady)
    {
        if(bWaiting)
        {
            if (Loaded>Current && Requested>0) Advanced=Now;
            Total=FMath::Max(0,Requested);
            Current=FMath::Clamp(Loaded,0,Total);
            Settled=(Total>0 && Current==Total && bReady)?Settled+1:0;
            // A populated destination may still be decoding its deck after
            // a cold island crossing. Keep the short empty-ocean timeout.
            // Slow but progressing reads get time to finish the deck underfoot.
            // A stalled mount, empty water or an unreadable tile cannot trap the player.
            const bool Progressing=Now-Advanced<1.65 && Current>0;
            const double Limit=Total<=0 ? 2.8 : Progressing ? 14.0 : 7.75;
            if(Settled<3 && Now-Began<Limit)return;
            bWaiting=false;
            Revealed=Now;
        }
        if(Alpha>0.) Alpha=1.-FMath::SmoothStep(0.,bFirst?.354:.237,Now-Revealed);
    }
    bool First()const{return bFirst;}
    double Fraction()const{return Total>0?double(Current)/Total:0.;}
    double Opacity()const{return Alpha;}
    bool Blocking()const{return bWaiting;}
    bool Visible()const{return Alpha>0.;}
    int32 Current=0,Total=0;
private:
    bool bKnown=false,bFirst=true,bWaiting=false;
    int32 Settled=0;
    FVector Last=FVector::ZeroVector;
    double Began=0.,Advanced=0.,Revealed=0.,Alpha=0.;
};
