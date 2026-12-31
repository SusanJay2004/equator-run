#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "StreetSound.h"
#include "Dom/JsonObject.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEquatorAcoustics,"Equator.Audio.StreetMixer",
    EAutomationTestFlags_ApplicationContextMask | EAutomationTestFlags::EngineFilter)

bool FEquatorAcoustics::RunTest(const FString& Parameters)
{
    auto Bus=MakeShared<FStreetSoundBus>();
    TestFalse(TEXT("Truncated bank"),Bus->ReadBank({69,81,83,54,128,187,0,0,2,0,0,0}));
    if(!TestTrue(TEXT("Load stereo bank from the installed game"),Bus->Load()))return false;
    TestEqual(TEXT("Number of cues"),Bus->Clips.Num(),69);
    auto Cue=[](const TCHAR* Name,int32 Id,float Gain,float Pan,float Delay)
    {
        TSharedPtr<FJsonValue> V=MakeShared<FJsonValueArray>(TArray<TSharedPtr<FJsonValue>>{
            MakeShared<FJsonValueString>(Name),MakeShared<FJsonValueNumber>(Id),MakeShared<FJsonValueNumber>(Gain),
            MakeShared<FJsonValueNumber>(1.),MakeShared<FJsonValueNumber>(Pan),MakeShared<FJsonValueNumber>(14000.),
            MakeShared<FJsonValueNumber>(Delay),MakeShared<FJsonValueNumber>(.009)});
        return V;
    };
    FJsonObject Data;
    for(const TCHAR* Prefix:{TEXT("ownerm"),TEXT("ownerf")})
    {
        for(int32 I=0;I<8;++I)
        {
            const FString Key=FString::Printf(TEXT("%s%d"),Prefix,I);
            const int32* Index=Bus->Keys.Find(Key);
            if(!TestNotNull(*Key,Index))return false;
            TestFalse(TEXT("Driver protests are one-shots"),Bus->Clips[*Index].bLoop);
            FStreetMixer Speech(Bus,48000);
            Data.SetArrayField(TEXT("mix"),{Cue(*Key,0,.76f,0.f,0.f)});
            Bus->Frame(Data,1.f);
            float Stereo[1024];
            double Energy=0.;
            for(int32 Block=0;Block<48;++Block)
            {
                Speech.OnGenerateAudio(Stereo,UE_ARRAY_COUNT(Stereo));
                for(float Sample:Stereo)Energy+=FMath::Abs(Sample);
            }
            TestTrue(*FString::Printf(TEXT("Audible speech %s"),*Key),Energy>1.);
        }
    }
    for(int32 Rate:{44100,48000,96000})
    {
        FStreetMixer Mixer(Bus,Rate);
        float Samples[1024];
        auto Measure=[&](int32 Blocks)
        {
            FVector2D Level(0.,0.);
            for(int32 B=0;B<Blocks;++B)
            {
                Mixer.OnGenerateAudio(Samples,UE_ARRAY_COUNT(Samples));
                for(int32 K=0;K<1024;++K)
                {
                    if(!FMath::IsFinite(Samples[K]) || FMath::Abs(Samples[K])>1.f)AddError(TEXT("Invalid output sample"));
                    Level[K&1]+=FMath::Abs(Samples[K]);
                }
            }
            return Level;
        };
        TestEqual(TEXT("Silent until first packet"),Measure(1).X,0.);
        Data.SetArrayField(TEXT("mix"),{Cue(TEXT("notInBank"),0,1.f,0.f,0.f),Cue(TEXT("avenue"),17,.74f,-1.f,.066f)});
        Bus->Frame(Data,.8f);
        TestEqual(TEXT("Physical propagation delay"),Measure(3).X,0.);
        auto Level=Measure(39);
        TestTrue(TEXT("Audible on left"),Level.X>1. && Level.Y<Level.X*.04);
        Data.SetArrayField(TEXT("mix"),{Cue(TEXT("avenue"),17,.77f,1.f,0.f)});
        for(int32 I=0;I<22;++I){Bus->Frame(Data,.8f);Measure(1);}
        TestEqual(TEXT("One voice across 22 updates"),Mixer.Playing(),1);
        Level=Measure(11);
        TestTrue(TEXT("Moves to the right"),Level.Y>.6 && Level.X<Level.Y*.04);
        Data.SetArrayField(TEXT("mix"),{});
        Bus->Frame(Data,.6f);
        Measure(79);
        TestEqual(TEXT("Old traffic fades and is reclaimed"),Mixer.Playing(),0);
        Data.SetArrayField(TEXT("mix"),{Cue(TEXT("boot2"),0,.92f,.1f,0.f)});
        Bus->Frame(Data,1.f);
        Data.SetArrayField(TEXT("mix"),{});
        Bus->Frame(Data,1.f);
        TestTrue(TEXT("One shot survives next empty packet"),Measure(38).X>1.);
        Measure(313);
        TestEqual(TEXT("One shot ends"),Mixer.Playing(),0);
        TArray<TSharedPtr<FJsonValue>> Busy;
        for(int K=0;K<46;K++) Busy.Add(Cue(TEXT("diesel"),K+1,8.f,0.f,0.f));
        Data.SetArrayField(TEXT("mix"),Busy);
        Bus->Frame(Data,1.f);
        TestTrue(TEXT("Many signals mixed and limited"),Measure(23).X>1.);
        TestEqual(TEXT("Caps commands per packet"),Mixer.Playing(),32);
        Bus->Frame(Data,0.f);
        Measure(82);
        TestTrue(TEXT("Volume setting mutes all sound"),Measure(4).X<.00001);
        Measure(353);
        TestEqual(TEXT("Disconnected bridge releases channels"),Mixer.Playing(),0);
    }
#if !UE_BUILD_SHIPPING
    {
        FStreetMixer Take(Bus,48000);
        Bus->Recorded=0;
        Bus->Record.SetNumZeroed(48000*2+48);
        Data.SetArrayField(TEXT("mix"),{Cue(TEXT("avenue"),35,1.f,0.f,0.f)});
        for(int I=0;I<61;I++)
        {
            Bus->Frame(Data,1.f);
            Take.TrackStep();
            TestEqual(TEXT("Exactly 800 stereo samples per step and no overflow"),
                Bus->Recorded.Load(),FMath::Min(1600*(I+1),Bus->Record.Num()));
        }
        TestTrue(TEXT("The street is audible"),Bus->Record.ContainsByPredicate([](int16 V){return FMath::Abs(int32(V))>50;}));
        TestEqual(TEXT("Native bank frequency"),Bus->Frequency.Load(),48000);
    }
#endif
    return !HasAnyErrors();
}
#endif
