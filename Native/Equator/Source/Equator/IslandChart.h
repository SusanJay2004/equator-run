#pragma once
#include "CoreMinimal.h"
#include "Async/Future.h"
#include "UObject/StrongObjectPtr.h"
#include "Engine/Texture2D.h"

class UCanvas;
struct FChartView
{
    FVector2D Centre, Pin, Half;
    double Scale, Cos, Sin;
    bool bCircle;
    FChartView(const FVector2D& World,const FVector2D& Screen,const FVector2D& Radius,
               double PixelsPerMetre,double Yaw,bool Round);
    FVector2D Project(const FVector2D& Point) const;
    FVector2D World(const FVector2D& Screen) const;
    bool Crop(FVector2D& A,FVector2D& B,double Margin=0.) const;
    bool Contains(const FVector2D& Pixel,double Margin=0.) const;
    FVector2D Clamp(const FVector2D& Pixel,double Margin) const;
};

class FIslandChart
{
public:
    struct FDistrict {FVector2D At; FString Local; FString Latin;};
    TArray<FDistrict> Names;
    void Draw(UCanvas* Canvas,const FChartView& View,float Opacity);
    bool Ready() const {return Pending.IsEmpty();}
    void Open();
private:
    struct FPlate
    {
        TStrongObjectPtr<UTexture2D> Map;
        uint64 Touch=0;
    };
    TMap<FIntVector,FPlate> Plates;
    TMap<FIntVector,TFuture<TArray<uint8>>> Pending;
    TSet<FIntVector> Absent;
    uint64 Serial=0;
    FString Root;
    int32 Opened=0;
    void BeginFrame();
    UTexture2D* Page(FIntVector Key);
    void Install(FIntVector Key,const TArray<uint8>& Pixels);
};
