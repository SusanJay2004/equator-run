#pragma once
#include "CoreMinimal.h"
#include "QuayMesh.h"
#include "ShopOpening.h"
#include "Async/Future.h"

class FIsleVolume;
struct FIsleEntry
{
    float X, Z;
    float Range[4];
    float Near;
    uint32 Slot;
    uint64 Offset;
    uint32 Compressed;
    uint32 Bytes;

    FVector Origin() const { return FVector(-double(Z)*100., double(X)*100., 0.); }
};
static_assert(sizeof(FIsleEntry) == 48);

class FIsleAtlas
{
public:
    void Init(AActor* Host);
    void Update(const FVector& Eye, int32 Level, const TArray<TObjectPtr<UMaterialInterface>>& Palette);
    void SetOpening(const FShopOpening& Window, const TArray<TObjectPtr<UMaterialInterface>>& Palette);
    void Close();
    int32 Attached() const { return Live.Num(); }
    int32 Waiting() const { return Active.Num() + Queue.Num(); }
    int32 Errors = 0;
    int64 Triangles = 0;
    int64 GeometryBytes = 0;
    bool Ready() const;
    FIntPoint NearProgress() const;
    void LampsInRange(const FVector& P, TArray<FQuayLamp>& Lamps, float Distance=9200) const;
    TFunction<void(int32, const TArray<FQuayInstance>&)> OnPlant;
    TFunction<void(int32)> OnUproot;
    TFunction<void(int32,FVector,const TArray<FQuayInstance>&)> OnFit;
    TFunction<void(int32)> OnStrip;
    TFunction<void(int32,FVector,const TArray<FQuayInstance>&)> OnTurf;
    TFunction<void(int32)> OnMow;
private:
    struct FCell
    {
        FIsleEntry Address;
        int32 File;
        float Bias;
        bool bTree;
        bool bStreet;
        bool bTurf;
    };
    struct FMounted
    {
        TWeakObjectPtr<UQuayMesh> Mesh;
        FQuayBuffer Buffer;
    };
    struct FRequest { int32 Cell; float Rank; };
    struct FJob { int32 Cell; TFuture<FQuayBuffer> Future; };
    FShopOpening Opening;
    bool bShutdown = false;
    int32 Quality = -1;
    FVector Last = FVector::ZeroVector;
    double Since = 0;
    TWeakObjectPtr<AActor> Parent;
    TArray<TSharedPtr<FIsleVolume,ESPMode::ThreadSafe>> Files;
    TArray<FCell> Index;
    TArray<FRequest> Queue;
    TArray<FJob> Active;
    TMap<int32,FMounted> Live;
    TSet<int32> Wanted;
    TSet<int32> Rejected;
    void Plan(const FVector& Point);
    void Mount(int32 Key, FQuayBuffer Buffer, const TArray<TObjectPtr<UMaterialInterface>>& Palette);
    void Unload(int32 Key);
};
