#pragma once
#include "CoreMinimal.h"
#include "HAL/PlatformProcess.h"
#include "HAL/Runnable.h"

class FJsonObject;
struct FSimFrame
{
    TSharedPtr<FJsonObject> Data;
    TArray<float> Stream;
    TSharedPtr<struct FQuayMeshData,ESPMode::ThreadSafe> Shop;
    FString Failure;
    double ReceivedAt=0.;
};
using FSimPtr=TSharedPtr<FSimFrame,ESPMode::ThreadSafe>;

/** One outstanding step keeps input latency bounded. Dedicated receive
 * work drains arbitrary-sized pipe fragments, including on map changes.
 * No sockets, ports, WebViews or networking are involved in the link. */
class FSimLink final : private FRunnable
{
public:
    FSimLink()=default;
    virtual ~FSimLink() override;
    bool Start(bool bTest);
    void UpdatePlaySpeed(bool bActive,bool bPaused);
    bool Send(const FString& Text);
    FSimPtr Take();
    void Finish();
    bool bWaiting=false;
    FString Failure;
    double RoundTrip=0.;
private:
    virtual uint32 Run() override;
    virtual void Stop() override;
    FProcHandle Process;
#if PLATFORM_WINDOWS && !WITH_EDITOR
    double NextPowerCheck=0.;
    bool bMains=false,bRequested=false,bOwnClient=false,bOwnCity=false;
#endif
    void* Input=nullptr;
    void* Output=nullptr;
    void* Diagnostic=nullptr;
    FCriticalSection Locker;
    FSimPtr Latest;
    FRunnableThread* Reader=nullptr;
    TAtomic<bool> bRun{true};
    double PostedAt=0.;
    bool bFinished=false;
    void Decode(const uint8* Data,int32 Length,int32 JsonBytes);
    void Reject(const TCHAR* Why);
};
