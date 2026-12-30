#pragma once
#include "CoreMinimal.h"
class UGroomComponent;

// The fitted hairstyle stays in place while the render thread requests
// strand pages. A scene proxy can exist many frames before those arrive.
class FGroomCover
{
public:
    bool Ready(UGroomComponent* Hair);
    void Reset() { Probe.Reset(); }
private:
    TSharedPtr<TAtomic<int32>,ESPMode::ThreadSafe> Probe;
};
