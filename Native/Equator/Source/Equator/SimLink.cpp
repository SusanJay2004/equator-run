#include "SimLink.h"
#include "Equator.h"
#include "PlayPacing.h"
#include "QuayMesh.h"
#include "HAL/RunnableThread.h"
#include "HAL/FileManager.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Misc/Paths.h"
#if PLATFORM_WINDOWS
#include "Windows/WindowsHWrapper.h"
#endif

namespace
{
constexpr uint32 EQR6=0x36525145;
constexpr int32 MaxPacket=33554432;

bool OpenFramePipe(void*& Local,void*& Child)
{
#if PLATFORM_WINDOWS
    // Even a medium street produces ~40kB of bones. A default anonymous
    // pipe holds only a fraction of one frame on Windows.
    SECURITY_ATTRIBUTES Permissions={sizeof(SECURITY_ATTRIBUTES),nullptr,true};
    return ::CreatePipe(&Local,&Child,&Permissions,256*1024)!=0
        && ::SetHandleInformation(Local,HANDLE_FLAG_INHERIT,0)!=0;
#else
    return FPlatformProcess::CreatePipe(Local,Child);
#endif
}
}

#if PLATFORM_WINDOWS && !WITH_EDITOR
namespace
{
// Both sides of the pipe are on the input path. A hidden city process can
// otherwise run at background speed even when the player is driving.
void SetPlaySpeed(HANDLE Handle,bool bRequest,bool& bOwned)
{
    if (!Handle || (!bRequest && !bOwned)) return;
    static_assert(FPlayPacing::Speed==PROCESS_POWER_THROTTLING_EXECUTION_SPEED);
    PROCESS_POWER_THROTTLING_STATE Policy{};
    Policy.Version=PROCESS_POWER_THROTTLING_CURRENT_VERSION;
    if (!::GetProcessInformation(Handle,ProcessPowerThrottling,&Policy,sizeof(Policy))) return;
    const auto Next=FPlayPacing::Control(bRequest,bOwned,Policy.ControlMask,Policy.StateMask);
    if (Next==Policy.ControlMask)
    {
        if (!bRequest || (Policy.StateMask & FPlayPacing::Speed)) bOwned=false;
        return;
    }
    Policy.ControlMask=Next;
    if (::SetProcessInformation(Handle,ProcessPowerThrottling,&Policy,sizeof(Policy)))
        bOwned=bRequest;
}
}
#endif

void FSimLink::UpdatePlaySpeed(bool bActive,bool bPaused)
{
#if PLATFORM_WINDOWS && !WITH_EDITOR
    if (!Process.IsValid()) return;
    const double Now=FPlatformTime::Seconds();
    if (Now>=NextPowerCheck)
    {
        SYSTEM_POWER_STATUS Power{};
        bMains=::GetSystemPowerStatus(&Power) && Power.ACLineStatus==1 && !Power.SystemStatusFlag;
        NextPowerCheck=Now+1.;
    }
    const bool bRequest=FPlayPacing::Request(bActive,bPaused,bMains);
    if (bRequest==bRequested) return;
    bRequested=bRequest;
    SetPlaySpeed(::GetCurrentProcess(),bRequest,bOwnClient);
    SetPlaySpeed(Process.Get(),bRequest,bOwnCity);
    UE_LOG(LogEquator,Verbose,TEXT("Active play request=%d client=%d city=%d"),int(bRequest),int(bOwnClient),int(bOwnCity));
#endif
}

FSimLink::~FSimLink(){Finish();}
bool FSimLink::Start(bool bTest)
{
    const FString Bundle=FPaths::ConvertRelativePathToFull(FPaths::ProjectContentDir()/TEXT("Runtime"));
    const FString Program=Bundle/TEXT("node.exe");
    const FString Source=Bundle/TEXT("equator.cjs");
    const FString SaveRoot=FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/TEXT("SaveGames"));
    if (!IFileManager::Get().FileExists(*Program) || !IFileManager::Get().FileExists(*Source))
    {
        Failure=TEXT("Missing Runtime/node.exe or equator.cjs");
        return false;
    }
    void *ChildInput=nullptr,*ChildOutput=nullptr,*ChildDiagnostic=nullptr;
    const bool Created=OpenFramePipe(Output,ChildOutput)
        && FPlatformProcess::CreatePipe(ChildInput,Input,true)
        && FPlatformProcess::CreatePipe(Diagnostic,ChildDiagnostic);
    if (Created)
    {
        const FString Flags=FString::Printf(TEXT("--max-old-space-size=1872 \"%s\" \"%s\"%s"),*Source,*SaveRoot,
            bTest?TEXT(" --studio"):TEXT(""));
        // This foreground client depends on one simulation thread. Avoid
        // starving it behind background geometry and shader workers.
        Process=FPlatformProcess::CreateProc(*Program,*Flags,false,true,true,nullptr,1,
            *Bundle,ChildOutput,ChildInput,ChildDiagnostic);
    }
    FPlatformProcess::ClosePipe(ChildInput,ChildOutput);
    FPlatformProcess::ClosePipe(nullptr,ChildDiagnostic);
    if (!Process.IsValid())
    {
        Failure=TEXT("Could not start the local city simulation");
        Finish();
        return false;
    }
    Reader=FRunnableThread::Create(this,TEXT("Equator.Simulation"),0,TPri_AboveNormal);
    if (!Reader)
    {
        Failure=TEXT("Could not start simulation reader");
        Finish();
        return false;
    }
    UE_LOG(LogEquator,Display,TEXT("Simulation | local pipes established, studio=%d"),int(bTest));
    return true;
}

bool FSimLink::Send(const FString& Text)
{
    if (bWaiting || bFinished || !Input || !Failure.IsEmpty()) return false;
    if (Text.Len()>3100 || !FPlatformProcess::WritePipe(Input,Text))
    {
        Failure=TEXT("Simulation request failed");
        return false;
    }
    PostedAt=FPlatformTime::Seconds();
    bWaiting=true;
    return true;
}
FSimPtr FSimLink::Take()
{
    FSimPtr Result;
    if (!Process.IsValid()) return Result;
    const FString DiagnosticText=FPlatformProcess::ReadPipe(Diagnostic).TrimStartAndEnd();
    if (!DiagnosticText.IsEmpty()) UE_LOG(LogEquator,Display,TEXT("Simulation | %s"),*DiagnosticText);
    {
        FScopeLock Guard(&Locker);
        Result=MoveTemp(Latest);
    }
    if (Result)
    {
        bWaiting=false;
        RoundTrip=(Result->ReceivedAt-PostedAt)*1000.;
        if (!Result->Failure.IsEmpty()) Failure=Result->Failure;
    }
    else if (Failure.IsEmpty() && !FPlatformProcess::IsProcRunning(Process))
        Failure=TEXT("City simulation closed unexpectedly");
    else if (bWaiting && FPlatformTime::Seconds()-PostedAt>90.)
        Failure=TEXT("City simulation timed out");
    return Result;
}
void FSimLink::Reject(const TCHAR* Why)
{
    FSimPtr Frame=MakeShared<FSimFrame,ESPMode::ThreadSafe>();
    Frame->Failure=Why;
    FScopeLock Guard(&Locker);
    Latest=MoveTemp(Frame);
    bRun.Store(false);
}
void FSimLink::Decode(const uint8* Data,int32 Length,int32 JsonBytes)
{
    const int32 Skip=(JsonBytes+3)&~3;
    if (JsonBytes<=0 || JsonBytes>Length || Length<Skip || (Length-Skip)%4)
        return Reject(TEXT("Invalid simulation offsets"));
    const FUTF8ToTCHAR Text(reinterpret_cast<const UTF8CHAR*>(Data),JsonBytes);
    auto InputJson=TJsonReaderFactory<>::Create(FString(Text.Length(),Text.Get()));
    FSimPtr Frame=MakeShared<FSimFrame,ESPMode::ThreadSafe>();
    if (!FJsonSerializer::Deserialize(InputJson,Frame->Data) || !Frame->Data)
        return Reject(TEXT("Malformed simulation metadata"));
    if (Frame->Data->TryGetStringField(TEXT("error"),Frame->Failure)) return Reject(*Frame->Failure);
    int32 RoomBytes=0;
    const TSharedPtr<FJsonObject>* Room=nullptr;
    if (Frame->Data->TryGetObjectField(TEXT("room"),Room) &&
        (!(*Room)->TryGetNumberField(TEXT("length"),RoomBytes) || RoomBytes<0 || RoomBytes%4 || RoomBytes>Length-Skip))
        return Reject(TEXT("Invalid interior size"));
    const int32 Poses=Length-Skip-RoomBytes;
    if (Poses<195*4) return Reject(TEXT("Missing player pose"));
    if (RoomBytes>0)
    {
        Frame->Shop=MakeShared<FQuayMeshData,ESPMode::ThreadSafe>();
        if (!Frame->Shop->Decode(MakeArrayView(Data+Length-RoomBytes,RoomBytes),FVector::ZeroVector))
            return Reject(TEXT("Invalid interior geometry"));
    }
    Frame->Stream.SetNumUninitialized(Poses/4);
    FMemory::Memcpy(Frame->Stream.GetData(),Data+Skip,Poses);
    Frame->ReceivedAt=FPlatformTime::Seconds();
    FScopeLock Guard(&Locker);
    Latest=MoveTemp(Frame);
}
uint32 FSimLink::Run()
{
    TArray<uint8> Bytes,Chunk;
    Bytes.Reserve(128*1024);
#if PLATFORM_WINDOWS
    // The parent owns the read end only. Closing input and joining the
    // simulation in Finish closes the writer and releases this wait.
    Chunk.SetNumUninitialized(128*1024);
#endif
    while (bRun.Load())
    {
#if PLATFORM_WINDOWS
        DWORD ReadBytes=0;
        if (!::ReadFile(Output,Chunk.GetData(),DWORD(Chunk.Num()),&ReadBytes,nullptr) || ReadBytes==0) break;
        Bytes.Append(Chunk.GetData(),int32(ReadBytes));
#else
        if (!FPlatformProcess::ReadPipeToArray(Output,Chunk))
        {
            FPlatformProcess::SleepNoStats(.0006f);
            continue;
        }
        Bytes.Append(Chunk);
#endif
        if (Bytes.Num()<12) continue;
        uint32 Prefix[3];
        FMemory::Memcpy(Prefix,Bytes.GetData(),12);
        if (Prefix[0]!=EQR6 || Prefix[1]>uint32(MaxPacket) || Prefix[2]>Prefix[1])
        {
            Reject(TEXT("Unrecognized simulation packet"));
            break;
        }
        const int32 End=12+int32(Prefix[1]);
        if (Bytes.Num()<End) continue;
        if (Bytes.Num()!=End)
        {
            Reject(TEXT("Out-of-sequence simulation packet"));
            break;
        }
        Decode(Bytes.GetData()+12,int32(Prefix[1]),int32(Prefix[2]));
        Bytes.Reset();
    }
    return 0;
}
void FSimLink::Stop(){bRun.Store(false);}
void FSimLink::Finish()
{
    if (bFinished) return;
    UpdatePlaySpeed(false,true);
    bFinished=true;
    if (Process.IsValid())
    {
        if (Input) FPlatformProcess::ClosePipe(nullptr,Input);
        Input=nullptr;
        const double Until=FPlatformTime::Seconds()+3.;
        while (FPlatformProcess::IsProcRunning(Process) && FPlatformTime::Seconds()<Until)
            FPlatformProcess::SleepNoStats(.01f);
        if (FPlatformProcess::IsProcRunning(Process)) FPlatformProcess::TerminateProc(Process);
        FPlatformProcess::CloseProc(Process);
    }
    Stop();
    if (Reader)
    {
        Reader->WaitForCompletion();
        delete Reader;
        Reader=nullptr;
    }
    FPlatformProcess::ClosePipe(Output,Input);
    FPlatformProcess::ClosePipe(Diagnostic,nullptr);
    Input=Output=Diagnostic=nullptr;
}
