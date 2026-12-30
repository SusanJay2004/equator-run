#pragma once
#if !UE_BUILD_SHIPPING
#include "CoreMinimal.h"

// Offscreen replay only. The normal screenshot path still provides
// the final PNG. Store each video frame as a contiguous BGRA8 plane.
struct FStripLayout
{
    int32 Width=0,Height=0,Count=0;
    bool Append(FArchive& Sink,int32 Index,int32 X,int32 Y,const TArray<FColor>& Pixels)
    {
        static_assert(sizeof(FColor)==4);
        if (Index!=Count || X<=0 || Y<=0 || int64(X)*Y!=Pixels.Num() ||
            (Count && (X!=Width || Y!=Height)) || !Sink.IsSaving() || Sink.IsError()) return false;
        const int64 Bytes=int64(Pixels.Num())*sizeof(FColor);
        if (Sink.Tell()!=int64(Count)*Bytes) return false;
        Sink.Serialize(const_cast<FColor*>(Pixels.GetData()),Bytes);
        if (Sink.IsError() || Sink.Tell()!=int64(Count+1)*Bytes) return false;
        Width=X;
        Height=Y;
        ++Count;
        return true;
    }
};

struct FStripCapture
{
    TUniquePtr<FArchive> Sink;
    FStripLayout Layout;
    FDelegateHandle Handle;
};
#endif
