#pragma once

#include "CoreMinimal.h"

namespace EquatorWaterline
{
struct FBurst
{
    FVector At,Direction;
    double Stamp;
    float Force,Glow;
    int32 Side;
    uint32 Seed;
    bool bShoe;
};
struct FMark
{
    FVector A,B;
    double Stamp;
    float Weight,Width;
};
struct FToe
{
    FVector At{};
    double Height=0.,Stamp=-1.;
    bool bRaised=false;
};
struct FTrack
{
    FVector At{};
    FVector Mark{};
    double Stamp=-1.,Next=0.;
    int32 Model=-1;
};
struct FVehicle
{
    FTrack Tracks[2];
    double Seen=0.;
};

// Store impulses in street space with a time of contact. Never reattach a
// burst to a moving tyre, an animated joint or the current camera origin.
struct FFilm
{
    static constexpr int32 MaxBursts=136;
    static constexpr int32 MaxMarks=58;
    static constexpr double Pitch=93.;
    static constexpr double Hold=1.41;
    TArray<FBurst> Bursts;
    TArray<FMark> Marks;
    TMap<int32,FVehicle> History;
    FToe Shoe[2];
    double Time=-1.;
    float Wet=0.f;
    int32 Spawned=0;
    uint32 Index=0;
    bool Begin(double Now,float Road,float Rain,bool bCut);
    void Step(int32 Side,FVector At,double Height,bool bOnFloor);
    void Axle(int32 Key,int32 Model,FVector Base,FQuat Q,float Speed,float Brake,float Gain);
    static FVector Drop(const FBurst& B,int32 K,double Age,float& Light);
private:
    void Add(const FBurst& Burst);
    void Trace(FTrack& Track,int32 Model,FVector End,FVector Axis,float Force,float Glow,int32 Side,bool Hero);
};
}
