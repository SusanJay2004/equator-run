#include "StreetSound.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/CommandLine.h"
#include "Equator.h"

namespace
{
    uint32 U32(const uint8* P)
    {
        return uint32(P[0])|(uint32(P[1])<<8)|(uint32(P[2])<<16)|(uint32(P[3])<<24);
    }
    float SoftLimit(float X)
    {
        const float V=FMath::Abs(X);
        if(V<.78f)return X;
        const float Head=V-.78f;
        return FMath::Sign(X)*(.78f+.22f*Head/(Head+.22f));
    }
}

bool FStreetSoundBus::Load()
{
    TArray<uint8> File;
    if(!FFileHelper::LoadFileToArray(File,*(FPaths::ProjectContentDir()/TEXT("IsleData/Foley.eqs"))))return false;
    return ReadBank(MoveTemp(File));
}

bool FStreetSoundBus::ReadBank(TArray<uint8>&& Bytes)
{
    if(Bytes.Num()<12||FMemory::Memcmp(Bytes.GetData(),"EQS6",4)!=0||U32(&Bytes[4])!=48000)return false;
    const uint32 Count=U32(&Bytes[8]);
    if(!Count||Count>128)return false;
    TArray<FStreetClip> Cache;
    TMap<FString,int32> Names;
    int32 Pos=12;
    for(uint32 I=0;I<Count;++I)
    {
        if(Pos>Bytes.Num()-24)return false;
        const uint8* P=&Bytes[Pos];
        if(!*P||P[15]!=0)return false;
        FString Name;
        for(int32 K=0;P[K];++K)
        {
            if((P[K]<'a'||P[K]>'z')&&(P[K]<'0'||P[K]>'9'))return false;
            Name.AppendChar(TCHAR(P[K]));
        }
        uint32 Frames=U32(P+16),Repeat=U32(P+20);
        Pos+=24;
        if(Frames<2||Frames>1000000||Repeat>1||Bytes.Num()-Pos<int32(Frames)*4||Names.Contains(Name))return false;
        FStreetClip Clip;
        Clip.Frames=int32(Frames);
        Clip.bLoop=Repeat!=0;
        Clip.PCM=reinterpret_cast<const int16*>(&Bytes[Pos]);
        Names.Add(Name,Cache.Add(Clip));
        Pos+=Frames*4;
    }
    if(Pos!=Bytes.Num())return false;
    Bank=MoveTemp(Bytes);
    Clips=MoveTemp(Cache);
    Keys=MoveTemp(Names);
    return true;
}

void FStreetSoundBus::Frame(const FJsonObject& Data,float Volume)
{
    FStreetLevels Request;
    Request.Level=FMath::Clamp(Volume,0.f,1.f);
    Request.Reflect=Data.HasTypedField<EJson::Object>(TEXT("room"))?.163f:0.f;
    const TArray<TSharedPtr<FJsonValue>>* List=nullptr;
    if(Data.TryGetArrayField(TEXT("mix"),List))
    {
        for(const auto& A:*List)
        {
            if(!A||A->Type!=EJson::Array)continue;
            const auto& V=A->AsArray();
            if(V.Num()!=8||!V[0]||V[0]->Type!=EJson::String)continue;
            const auto* Key=Keys.Find(V[0]->AsString());
            if(!Key) continue;
            auto Value=[&V](int32 K,double Low,double High,double Fallback)
            {
                double D=0;
                return float(V[K]&&V[K]->TryGetNumber(D)&&FMath::IsFinite(D)?FMath::Clamp(D,Low,High):Fallback);
            };
            FStreetMixCommand& C=Request.Sources[Request.Count];
            C.Index=*Key;
            C.Id=int32(Value(1,0.,16000000.,0.));
            C.Gain=Value(2,0.,1.5,0.);
            C.Rate=Value(3,.125,4.,1.);
            C.Pan=Value(4,-1.,1.,0.);
            C.Cutoff=Value(5,75.,20500.,18000.);
            C.Delay=Value(6,0.,2.,0.);
            C.Slew=Value(7,.003,.86,.053);
            if(C.Gain>0 && ++Request.Count==UE_ARRAY_COUNT(Request.Sources))break;
        }
    }
    Messages.Enqueue(Request);
}

FStreetMixer::FStreetMixer(const TSharedPtr<FStreetSoundBus>& InBus,float SampleRate)
    : Bus(InBus),Rate(FMath::Clamp(SampleRate,8000.f,192000.f)),Ratio(48000.f/Rate),
      MasterSpeed(1.f-FMath::Exp(-1.f/(.011f*Rate)))
{
    First=FMath::RoundToInt(.01357f*Rate)*2;
    Second=FMath::RoundToInt(.03624f*Rate)*2;
#if !UE_BUILD_SHIPPING
    Bus->Frequency.Store(FMath::RoundToInt(Rate));
#endif
}

int32 FStreetMixer::Playing() const
{
    int32 Count=0;
    for(const auto& C:Channels)if(C.Sample)++Count;
    return Count;
}

void FStreetMixer::Release()
{
    for(auto& V:Channels)
    {
        if(!V.Sample||!V.Id||V.bHeard)continue;
        V.L=V.R=0.f;
        V.Glide=1.f-FMath::Exp(-1.f/(Rate*.038f));
    }
}

void FStreetMixer::Receive(const FStreetLevels& Levels)
{
    Target=Levels.Level;
    Reflect=Levels.Reflect;
    Age=0;
    for(auto& C:Channels)C.bHeard=false;
    for(int32 I=0;I<Levels.Count;++I)
    {
        const auto& D=Levels.Sources[I];
        const auto* Sample=&Bus->Clips[D.Index];
        FChannel* Voice=nullptr;
        FChannel* Idle=nullptr;
        for(auto& C:Channels)
        {
            if(!C.Sample){if(!Idle) Idle=&C;continue;}
            if(D.Id && C.Id==D.Id && C.Sample==Sample){Voice=&C;break;}
        }
        if(!Voice)
        {
            if(!Idle)continue;
            Voice=Idle;
            *Voice=FChannel{};
            Voice->Sample=Sample;
            Voice->Id=D.Id;
            Voice->Pitch=D.Rate*Ratio;
            Voice->Wait=int32(D.Delay*Rate);
            // Avoid comb filtering when several instances of the same engine start together.
            if(D.Id && Sample->bLoop)
                Voice->Playhead=double((uint32(D.Id)*2654435761u)%uint32(Sample->Frames));
        }
        Voice->bHeard=true;
        Voice->Speed=D.Rate*Ratio;
        Voice->Glide=1.f-FMath::Exp(-2.7f/(Rate*D.Slew));
        Voice->L=FMath::Sqrt(1.f-FMath::Max(0.f,D.Pan))*D.Gain;
        Voice->R=FMath::Sqrt(1.f+FMath::Min(0.f,D.Pan))*D.Gain;
        Voice->Low=1.f-FMath::Exp(-2.f*PI*D.Cutoff/Rate);
    }
    Release();
}


void FStreetMixer::Mix(FChannel& V,float* Out,int32 Count)
{
    if(!V.Sample)return;
    const int32 Skip=FMath::Min(V.Wait,Count/2);
    V.Wait-=Skip;
    const FStreetClip& Wave=*V.Sample;
    const bool bRepeat=V.Id!=0 && Wave.bLoop;
    const int16* PCM=Wave.PCM;
    for(int32 I=Skip*2;I<Count;I+=2)
    {
        const int32 A=int32(V.Playhead);
        const int32 B=A+1<Wave.Frames?A+1:(bRepeat?0:A);
        const float T=float(V.Playhead-A);
        const float L=FMath::Lerp(float(PCM[2*A]),float(PCM[2*B]),T)/32768.f;
        const float R=FMath::Lerp(float(PCM[2*A+1]),float(PCM[2*B+1]),T)/32768.f;
        V.Left+=V.Glide*(V.L-V.Left);
        V.Right+=V.Glide*(V.R-V.Right);
        V.Pitch+=V.Glide*(V.Speed-V.Pitch);
        V.LP+=V.Glide*(V.Low-V.LP);
        V.FilterL+=V.LP*(L-V.FilterL);
        V.FilterR+=V.LP*(R-V.FilterR);
        Out[I]+=V.Left*V.FilterL;
        Out[I+1]+=V.Right*V.FilterR;
        V.Playhead+=V.Pitch;
        if(V.Playhead>=Wave.Frames)
        {
            if(!bRepeat){V.Sample=nullptr;return;}
            do{V.Playhead-=Wave.Frames;}while(V.Playhead>=Wave.Frames);
        }
    }
    if(!V.L&&!V.R&&V.Left+V.Right<.00003f)V.Sample=nullptr;
}

int32 FStreetMixer::OnGenerateAudio(float* Out,int32 NumSamples)
{
    FMemory::Memzero(Out,NumSamples*sizeof(float));
    FStreetLevels Levels;
    while(Bus->Messages.Dequeue(Levels))Receive(Levels);
    const int32 Count=NumSamples&~1;
    if(Age<int32(Rate*1.37f))
    {
        Age+=Count/2;
        if(Age>=int32(Rate*1.37f))
        {
            Target=0;
            for(auto& C:Channels)C.bHeard=false;
            Release();
        }
    }
    for(auto& V:Channels)Mix(V,Out,Count);
    for(int32 I=0;I<Count;I+=2)
    {
        Master+=MasterSpeed*(Target-Master);
        Wet+=MasterSpeed*(Reflect-Wet);
        const float L=Out[I],R=Out[I+1];
        const int32 A=(Write-First)&16383,B=(Write-Second)&16383;
        const float EchoL=Room[A+1]+.41f*Room[B];
        const float EchoR=Room[B]+.51f*Room[A+1];
        Room[Write]=L+EchoR*.124f;
        Room[Write+1]=R+EchoL*.153f;
        Write=(Write+2)&16383;
        Out[I]=SoftLimit((L+Wet*EchoL)*Master);
        Out[I+1]=SoftLimit((R+Wet*EchoR)*Master);
    }
#if !UE_BUILD_SHIPPING
    const int32 Offset=Bus->Recorded.Load();
    const int32 Keep=FMath::Min(Count,Bus->Record.Num()-Offset);
    if(Keep>0)
    {
        for(int32 I=0;I<Keep;++I)Bus->Record[Offset+I]=int16(Out[I]*32767.f);
        Bus->Recorded.Store(Offset+Keep);
    }
#endif
    return NumSamples;
}

#if !UE_BUILD_SHIPPING
void FStreetMixer::TrackStep()
{
    // One set of two 48 kHz channels per fixed 60 Hz simulation step.
    // No audio hardware or wall clock is involved in a replay export.
    check(Rate==48000.f);
    float Block[2*800];
    OnGenerateAudio(Block,UE_ARRAY_COUNT(Block));
}

void FStreetSoundBus::Export() const
{
    FString File;
    if(!FParse::Value(FCommandLine::Get(),TEXT("EqShot="),File))return;
    File=FPaths::ChangeExtension(File,TEXT("wav"));
    const int32 Bytes=Recorded.Load()*2,Rate=Frequency.Load();
    if(!Rate||!Bytes)return;
    TArray<uint8> Wav;
    Wav.Reserve(44+Bytes);
    auto Tag=[&](const char* T){Wav.Append(reinterpret_cast<const uint8*>(T),4);};
    auto Put=[&](int32 N,int32 Size=4){Wav.Append(reinterpret_cast<uint8*>(&N),Size);};
    Tag("RIFF"); Put(Bytes+36); Tag("WAVE"); Tag("fmt "); Put(16); Put(1,2); Put(2,2);
    Put(Rate); Put(4*Rate); Put(4,2); Put(16,2); Tag("data"); Put(Bytes);
    Wav.Append(reinterpret_cast<const uint8*>(Record.GetData()),Bytes);
    if(FFileHelper::SaveArrayToFile(Wav,*File))
        UE_LOG(LogEquator,Display,TEXT("Sound test %d stereo frames %d Hz"),Bytes/4,Rate);
}
#endif

UStreetSound::UStreetSound(const FObjectInitializer& Initializer):Super(Initializer)
{
    NumChannels=2;
    bAutoActivate=false;
    bAllowSpatialization=false;
    bStopWhenOwnerDestroyed=true;
}

bool UStreetSound::Open(bool bTrack)
{
    Bus=MakeShared<FStreetSoundBus>();
    if(!Bus->Load()){Bus.Reset();return false;}
#if !UE_BUILD_SHIPPING
    if(bTrack || FParse::Param(FCommandLine::Get(),TEXT("EqListen")))Bus->Record.SetNumUninitialized(48000*2*45);
    if(bTrack)
    {
        Track=MakeShared<FStreetMixer>(Bus,48000.f);
        return true;
    }
#endif
    RegisterComponent();
    Start();
    return true;
}

void UStreetSound::Frame(const FJsonObject& Data,float Volume)
{
    if(Bus)Bus->Frame(Data,Volume);
#if !UE_BUILD_SHIPPING
    if(Track)Track->TrackStep();
#endif
}

void UStreetSound::Close()
{
    if(IsRegistered())Stop();
#if !UE_BUILD_SHIPPING
    Track.Reset();
    if(Bus && !Bus->Record.IsEmpty())Bus->Export();
#endif
    Bus.Reset();
}

ISoundGeneratorPtr UStreetSound::CreateSoundGenerator(const FSoundGeneratorInitParams& Params)
{
    if(!Bus)return nullptr;
    UE_LOG(LogEquator,Display,TEXT("Street acoustics %d voices loaded, stereo device %.0fHz"),Bus->Clips.Num(),Params.SampleRate);
    return MakeShared<FStreetMixer>(Bus,Params.SampleRate);
}
