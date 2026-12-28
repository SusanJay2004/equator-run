#pragma once
#include "CoreMinimal.h"
#include "Components/SynthComponent.h"
#include "Sound/SoundGenerator.h"
#include "Containers/CircularQueue.h"
#include "StreetSound.generated.h"

class FJsonObject;

struct FStreetClip
{
    int32 Frames=0;
    bool bLoop=false;
    const int16* PCM=nullptr;
};

struct FStreetMixCommand
{
    int32 Index=0,Id=0;
    float Gain=0,Rate=1,Pan=0,Cutoff=18000,Delay=0,Slew=.08f;
};

struct FStreetLevels
{
    float Level=0,Reflect=0;
    int32 Count=0;
    FStreetMixCommand Sources[32];
};

/** Immutable sample memory. One producer on the game thread, one consumer in UE audio. */
struct FStreetSoundBus
{
    TArray<uint8> Bank;
    TArray<FStreetClip> Clips;
    TMap<FString,int32> Keys;
    TCircularQueue<FStreetLevels> Messages{17};
    bool Load();
    bool ReadBank(TArray<uint8>&& Bytes);
    void Frame(const FJsonObject& Data,float Volume);
#if !UE_BUILD_SHIPPING
    TArray<int16> Record;
    TAtomic<int32> Recorded{0},Frequency{0};
    void Export() const;
#endif
};

class FStreetMixer final: public ISoundGenerator
{
    struct FChannel
    {
        const FStreetClip* Sample=nullptr;
        int32 Id=0,Wait=0;
        double Playhead=0.;
        float Pitch=1,Speed=1,Glide=.005f,LP=1,Low=1;
        float Left=0,Right=0,L=0,R=0,FilterL=0,FilterR=0;
        bool bHeard=false;
    };
    TSharedPtr<FStreetSoundBus> Bus;
    FChannel Channels[48];
    const float Rate,Ratio,MasterSpeed;
    float Master=0,Target=0,Wet=0,Reflect=0;
    float Room[16384]{};
    int32 Write=0,First=0,Second=0,Age=0;
    void Receive(const FStreetLevels& Levels);
    void Release();
    void Mix(FChannel& V,float* Out,int32 Count);
public:
    FStreetMixer(const TSharedPtr<FStreetSoundBus>& InBus,float SampleRate);
    virtual int32 OnGenerateAudio(float* Out,int32 NumSamples) override;
    virtual int32 GetNumChannels() const override {return 2;}
    int32 Playing() const;
#if !UE_BUILD_SHIPPING
    void TrackStep();
#endif
};

UCLASS(Transient)
class UStreetSound final: public USynthComponent
{
    GENERATED_BODY()
    TSharedPtr<FStreetSoundBus> Bus;
#if !UE_BUILD_SHIPPING
    TSharedPtr<FStreetMixer> Track;
#endif
public:
    UStreetSound(const FObjectInitializer& Initializer);
    bool Open(bool bTrack=false);
    void Frame(const FJsonObject& Data,float Volume);
    void Close();
protected:
    virtual ISoundGeneratorPtr CreateSoundGenerator(const FSoundGeneratorInitParams& Params) override;
};
