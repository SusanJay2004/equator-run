#include "IsleDirector.h"
#include "StreetCanvas.h"
#include "StreetHUD.h"
#include "SimLink.h"
#include "StreetViewport.h"
#include "StreetInterior.h"
#include "InputCoreTypes.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/GameUserSettings.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Engine/World.h"
#include "RHI.h"
#include "DynamicRHI.h"
#include "RHIGlobals.h"
#include "DisplaySampling.h"
#include "UnrealClient.h"
#include "Engine/GameViewportClient.h"
#include "Misc/Paths.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformApplicationMisc.h"
#include "Framework/Application/SlateApplication.h"
#include "HAL/IConsoleManager.h"

using namespace EquatorUI;
namespace
{
struct FAction
{
    FKey Key;
    const TCHAR* Token;
};
float Range(float Value)
{
    return FMath::Sign(Value)*FMath::Clamp((FMath::Abs(Value)-.169f)/.831f,0.f,1.f);
}
}

void AIsleDirector::ReadKeys()
{
    auto* PC=GetWorld()->GetFirstPlayerController();
    if (!PC) return;
    int32 W=0,H=0;
    PC->GetViewportSize(W,H);
    if (W>0 && H>0) Aspect=FMath::Clamp(float(W)/H,.64f,3.56f);
    const auto Down=[PC](const FKey& Key){return PC->IsInputKeyDown(Key);};
    const auto Tap=[PC](const FKey& Key){return PC->WasInputKeyJustPressed(Key);};
    const auto Key=[this](const FString& Token){
        if(!Token.IsEmpty()&&Token.Len()<=48&&Taps.Num()<44) Taps.Add(Token);
    };
    Held=0;AxisX=AxisY=0.f;
    if(!Current||!Current->Data)return;
    const auto& Frame=*Current->Data;
    const auto* Menu=Child(Frame,TEXT("screen"));
    const auto Page=Menu?S(*Menu,TEXT("key")):FString();
    const bool bMap=Page==TEXT("map"),bPhoto=Page==TEXT("photo");
    const bool bStudio=Page==TEXT("cast")||Page==TEXT("garage");
    const bool bFocus=bMap&&B(*Menu,TEXT("focus"));
    auto* View=Cast<UStreetViewport>(GetWorld()->GetGameViewport());
    auto* UI=Cast<AStreetHUD>(PC->GetHUD());
    bPause=Menu!=nullptr;
    if (View)
    {
        View->bSearch=bFocus;
        if(bFocus&&!View->Typed.IsEmpty())Key(TEXT("Text,")+View->Typed);
        View->Typed.Reset();
    }
    if(!bPause && Tap(EKeys::O))bPointerFree=!bPointerFree;
    const bool Pointer=bPause?!bPhoto:bPointerFree;
    if(PC->bShowMouseCursor!=Pointer)
    {
        if(Pointer)
        {
            PC->SetInputMode(FInputModeGameAndUI()
                .SetHideCursorDuringCapture(false)
                .SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock));
        }
        else PC->SetInputMode(FInputModeGameOnly().SetConsumeCaptureMouseDown(false));
        PC->bShowMouseCursor=Pointer;
        bPressed=false; bDragged=false; bWaitUp=true;
        DragX=DragY=Wheel=0.f;
    }
    if(bWaitUp&&!Down(EKeys::LeftMouseButton)&&!Down(EKeys::RightMouseButton))bWaitUp=false;
    if(!FSlateApplication::Get().IsActive()&&!FApp::IsUnattended())
    {
        bPressed=false; bDragged=false;
        return;
    }
    if(!bFocus && Tap(EKeys::F3))Key(TEXT("F3"));
    if(!bFocus && Tap(EKeys::F9))Key(TEXT("F9"));
    if(Tap(EKeys::Escape)||Tap(EKeys::Gamepad_FaceButton_Right)&&bPause) Key(TEXT("Escape"));
    else if(Tap(EKeys::BackSpace))Key(TEXT("Backspace"));
    else if(Tap(EKeys::Enter)||Tap(EKeys::Gamepad_FaceButton_Bottom)&&bPause)Key(TEXT("Enter"));
    if(Tap(EKeys::Gamepad_Special_Right)||Tap(EKeys::Tab))Key(TEXT("Tab"));
    const auto Delta=FMath::Clamp(GetWorld()->GetDeltaSeconds(),.0001f,.068f);
    const float LX=Range(PC->GetInputAnalogKeyState(EKeys::Gamepad_LeftX));
    const float LY=Range(PC->GetInputAnalogKeyState(EKeys::Gamepad_LeftY));
    const float RX=Range(PC->GetInputAnalogKeyState(EKeys::Gamepad_RightX));
    const float RY=Range(PC->GetInputAnalogKeyState(EKeys::Gamepad_RightY));
    const float LT=PC->GetInputAnalogKeyState(EKeys::Gamepad_LeftTriggerAxis);
    const float RT=PC->GetInputAnalogKeyState(EKeys::Gamepad_RightTriggerAxis);
    if(bPause && !bPhoto)
    {
        float X=0,Y=0;
        if(UI&&PC->GetMousePosition(X,Y))
        {
            const P Mouse(X,Y);
            if(Tap(EKeys::LeftMouseButton))
            {
                bPressed=true;bDragged=false;
                LastPointer=ClickAt=Mouse;
            }
            if(bPressed)
            {
                const auto Shift=Mouse-LastPointer;
                bDragged|=(Mouse-ClickAt).SizeSquared()>21.;
                if(bDragged && !Shift.IsNearlyZero())
                {
                    if(bMap&&UI->Pick(ClickAt).StartsWith(TEXT("Pin,")))Key(UI->Delta(Shift));
                    if(bStudio)
                    {
                        DragX+=Shift.X*.0094;
                        DragY+=Shift.Y*.0031;
                    }
                }
                LastPointer=Mouse;
                if(PC->WasInputKeyJustReleased(EKeys::LeftMouseButton)||!Down(EKeys::LeftMouseButton))
                {
                    if(!bDragged)Key(UI->Pick(Mouse));
                    bPressed=false;
                }
            }
            if(bMap&&(Tap(EKeys::MouseScrollUp)||Tap(EKeys::MouseScrollDown)))
                Key(UI->Roll(Mouse,Tap(EKeys::MouseScrollUp)));
        }
        if(!bMap)
        {
            if(Tap(EKeys::MouseScrollUp))Wheel-=120;
            if(Tap(EKeys::MouseScrollDown))Wheel+=120;
        }
        if(Tap(EKeys::RightMouseButton))Key(TEXT("Back"));
        if(bFocus)
        {
            if(Tap(EKeys::Delete))Key(TEXT("Clear"));
            if(Tap(EKeys::V) && (Down(EKeys::LeftControl)||Down(EKeys::RightControl)))
            {
                FString Clip;
                FPlatformApplicationMisc::ClipboardPaste(Clip);
                const FString Value=UStreetViewport::MapPaste(Clip);
                if(!Value.IsEmpty())Key(TEXT("Paste,")+Value);
            }
            else if(!View)
            {
                for(const auto& K:{EKeys::A,EKeys::B,EKeys::C,EKeys::D,EKeys::E,EKeys::F,EKeys::G,EKeys::H,EKeys::I,EKeys::J,
                     EKeys::K,EKeys::L,EKeys::M,EKeys::N,EKeys::O,EKeys::P,EKeys::Q,EKeys::R,EKeys::S,EKeys::T,EKeys::U,EKeys::V,
                     EKeys::W,EKeys::X,EKeys::Y,EKeys::Z})
                    if(Tap(K))Key(TEXT("Text,")+K.GetFName().ToString().ToLower());
                if(Tap(EKeys::SpaceBar))Key(TEXT("Text, "));
            }
            if(Tap(EKeys::Up))Key(TEXT("Up"));
            if(Tap(EKeys::Down))Key(TEXT("Down"));
            return;
        }
        const double Now=FPlatformTime::Seconds();
        FString Direction;
        if(Down(EKeys::Up)||Down(EKeys::W)||Down(EKeys::Gamepad_DPad_Up)||LY>.57f)Direction=TEXT("Up");
        else if(Down(EKeys::Down)||Down(EKeys::S)||Down(EKeys::Gamepad_DPad_Down)||LY<-.57f)Direction=TEXT("Down");
        else if(Down(EKeys::Left)||Down(EKeys::A)||Down(EKeys::Gamepad_DPad_Left)||LX<-.57f)Direction=TEXT("Left");
        else if(Down(EKeys::Right)||Down(EKeys::D)||Down(EKeys::Gamepad_DPad_Right)||LX>.57f)Direction=TEXT("Right");
        if(!Direction.IsEmpty()&&(Direction!=Repeat||Now>RepeatAt))
        {
            Key(Direction);
            RepeatAt=Now+(Direction==Repeat?.095:.371);
        }
        Repeat=Direction;
        static const FAction MenuActions[]={
            {EKeys::One,TEXT("1")},{EKeys::Two,TEXT("2")},{EKeys::Three,TEXT("3")},{EKeys::Four,TEXT("4")},
            {EKeys::V,TEXT("V")},{EKeys::SpaceBar,TEXT("Space")},{EKeys::E,TEXT("E")},{EKeys::F,TEXT("F")},
            {EKeys::L,TEXT("L")},{EKeys::R,TEXT("R")},{EKeys::T,TEXT("T")},{EKeys::G,TEXT("G")},{EKeys::M,TEXT("M")},
            {EKeys::Y,TEXT("Y")},{EKeys::C,TEXT("C")},{EKeys::P,TEXT("P")},{EKeys::Slash,TEXT("/")},
            {EKeys::PageUp,TEXT("PageUp")},{EKeys::PageDown,TEXT("PageDown")},
            {EKeys::Home,TEXT("Home")},{EKeys::End,TEXT("End")},
            {EKeys::Add,TEXT("Plus")},{EKeys::Equals,TEXT("Plus")},{EKeys::Hyphen,TEXT("Minus")},{EKeys::Subtract,TEXT("Minus")},
            {EKeys::Gamepad_FaceButton_Left,TEXT("E")},{EKeys::Gamepad_FaceButton_Top,TEXT("Space")},
            {EKeys::Gamepad_LeftShoulder,TEXT("Minus")},{EKeys::Gamepad_RightShoulder,TEXT("Plus")}
        };
        for(const auto& A:MenuActions)if(Tap(A.Key))Key(A.Token);
        if(bStudio)
        {
            DragX+=RX*Delta*2.3f; DragY-=RY*Delta*.931f;
            Wheel+=(LT-RT)*Delta*577.f;
        }
        return;
    }
    Repeat.Reset();
    const bool OnFoot=B(Frame,TEXT("foot"));
    const bool Heli=S(Frame,TEXT("mode"))==TEXT("heli")||S(Frame,TEXT("mode"))==TEXT("plane");
    auto Set=[this](int32 Flag,bool Value){if(Value)Held|=Flag;};
    const bool bSplitKeys=!bPhoto && B(Frame,TEXT("split"));
    Set(1,Down(EKeys::W)||(!bSplitKeys&&Down(EKeys::Up)));
    Set(2,Down(EKeys::S)||(!bSplitKeys&&Down(EKeys::Down)));
    Set(4,Down(EKeys::A)||(!bPhoto&&!bSplitKeys&&Down(EKeys::Left)));
    Set(8,Down(EKeys::D)||(!bPhoto&&!bSplitKeys&&Down(EKeys::Right)));
    Set(65536,bSplitKeys&&Down(EKeys::Up));
    Set(131072,bSplitKeys&&Down(EKeys::Down));
    Set(262144,bSplitKeys&&Down(EKeys::Left));
    Set(524288,bSplitKeys&&Down(EKeys::Right));
    Set(16,Down(EKeys::LeftShift)||Down(EKeys::RightShift)||Down(EKeys::Gamepad_LeftThumbstick));
    Set(32,Down(EKeys::SpaceBar)||Down(EKeys::Gamepad_FaceButton_Bottom));
    Set(64,Down(EKeys::K));
    Set(128,Down(EKeys::X)||Heli&&Down(EKeys::Gamepad_FaceButton_Top));
    Set(256,Down(EKeys::J)||Heli&&Down(EKeys::Gamepad_LeftShoulder));
    Set(512,Down(EKeys::L)||Heli&&Down(EKeys::Gamepad_RightShoulder));
    Set(1024,Down(EKeys::Z)||(!Heli&&Down(EKeys::Gamepad_LeftShoulder)));
    Set(2048,(!Pointer&&!bWaitUp&&(Down(EKeys::LeftMouseButton)||Tap(EKeys::LeftMouseButton)))||Down(EKeys::U)||(OnFoot&&RT>.2f));
    Set(4096,(!Pointer&&!bWaitUp&&Down(EKeys::RightMouseButton))||Down(EKeys::I)||(OnFoot&&LT>.2f));
    Set(8192,Down(EKeys::B));
    Set(16384,Down(EKeys::Q));
    AxisX=LX;
    AxisY=OnFoot?LY:(RT-LT);
    static const FAction PlayActions[]={
        {EKeys::Five,TEXT("5")},{EKeys::Six,TEXT("6")},{EKeys::Seven,TEXT("7")},{EKeys::Eight,TEXT("8")},
        {EKeys::One,TEXT("1")},{EKeys::Two,TEXT("2")},{EKeys::Three,TEXT("3")},{EKeys::Four,TEXT("4")},
        {EKeys::B,TEXT("B")},{EKeys::F,TEXT("F")},{EKeys::R,TEXT("R")},{EKeys::Q,TEXT("Q")},
        {EKeys::E,TEXT("E")},{EKeys::X,TEXT("X")},{EKeys::V,TEXT("V")},{EKeys::J,TEXT("J")},
        {EKeys::T,TEXT("T")},{EKeys::C,TEXT("C")},{EKeys::G,TEXT("G")},{EKeys::M,TEXT("M")},
        {EKeys::P,TEXT("P")},{EKeys::Slash,TEXT("/")},{EKeys::H,TEXT("H")},{EKeys::Y,TEXT("Y")},
        {EKeys::Gamepad_FaceButton_Right,TEXT("F")},{EKeys::Gamepad_FaceButton_Left,TEXT("E")},
        {EKeys::Gamepad_RightThumbstick,TEXT("V")},{EKeys::Gamepad_Special_Left,TEXT("M")}
    };
    if(!Heli&&Tap(EKeys::L))Key(TEXT("L"));
    for(const auto& A:PlayActions)if((!bPhoto||!A.Key.IsGamepadKey())&&Tap(A.Key))Key(A.Token);
    if(OnFoot&&!bPhoto&&Tap(EKeys::Gamepad_FaceButton_Top))Key(TEXT("Q"));
    if(!bPhoto && B(Frame,TEXT("venue")))
    {
        // Deck terminals and other rhythm inputs need press edges as well
        // as the regular held-state sent for continuous movement.
        if(Tap(EKeys::LeftShift)||Tap(EKeys::RightShift))Key(TEXT("Shift"));
        static const FAction VenueActions[]={
            {EKeys::NumPadOne,TEXT("1")},{EKeys::NumPadTwo,TEXT("2")},{EKeys::NumPadThree,TEXT("3")},
            {EKeys::NumPadFour,TEXT("4")},{EKeys::NumPadFive,TEXT("5")},{EKeys::NumPadSix,TEXT("6")},
            {EKeys::NumPadSeven,TEXT("7")},{EKeys::NumPadEight,TEXT("8")},{EKeys::NumPadNine,TEXT("9")},{EKeys::Nine,TEXT("9")},
            {EKeys::W,TEXT("W")},{EKeys::A,TEXT("A")},{EKeys::S,TEXT("S")},{EKeys::D,TEXT("D")},
            {EKeys::Up,TEXT("Up")},{EKeys::Left,TEXT("Left")},{EKeys::Down,TEXT("Down")},{EKeys::Right,TEXT("Right")},
            {EKeys::SpaceBar,TEXT("Space")},{EKeys::Enter,TEXT("Enter")},{EKeys::U,TEXT("U")},{EKeys::K,TEXT("K")},
            {EKeys::Gamepad_FaceButton_Bottom,TEXT("Space")},{EKeys::Gamepad_DPad_Up,TEXT("Up")},
            {EKeys::Gamepad_DPad_Down,TEXT("Down")},{EKeys::Gamepad_DPad_Left,TEXT("Left")},{EKeys::Gamepad_DPad_Right,TEXT("Right")}
        };
        for(const auto& A:VenueActions)if(Tap(A.Key))Key(A.Token);
    }
    if(bPhoto)
    {
        if(Tap(EKeys::SpaceBar))Key(TEXT("Space"));
        if(Tap(EKeys::Gamepad_FaceButton_Left))Key(TEXT("F"));
        if(Tap(EKeys::Gamepad_FaceButton_Top))Key(TEXT("H"));
        if(Tap(EKeys::Gamepad_DPad_Left))Key(TEXT("1"));
        if(Tap(EKeys::Gamepad_DPad_Up))Key(TEXT("2"));
        if(Tap(EKeys::Gamepad_DPad_Right))Key(TEXT("3"));
        if(Tap(EKeys::Gamepad_DPad_Down))Key(TEXT("R"));
        Set(1,LY>.16f); Set(2,LY<-.16f);
        Set(8,LX>.16f); Set(4,LX<-.16f);
        Set(256,Down(EKeys::Gamepad_LeftShoulder)); Set(512,Down(EKeys::Gamepad_RightShoulder));
        Wheel+=(LT-RT)*Delta*775.f;
        if(Tap(EKeys::Left))Key(TEXT("Left"));
        if(Tap(EKeys::Right))Key(TEXT("Right"));
    }
    if(OnFoot&&!bPause&&!bSplitKeys&&Tap(EKeys::Gamepad_DPad_Down))Key(TEXT("Switch"));
    if(!Pointer&&!bWaitUp)
    {
        float X=0,Y=0;
        PC->GetInputMouseDelta(X,Y);
        // Preserve the precision of the photo camera and the stick curve.
        const float Scale=bPhoto?1.f:OnFoot?1.58f:1.24f;
        DragX+=X*.0031f*Scale;
        DragY-=Y*.00274f*Scale;
    }
    DragX+=RX*Delta*2.57f;
    DragY-=RY*Delta*1.61f;
    if(Tap(EKeys::MouseScrollUp))Wheel-=120;
    if(Tap(EKeys::MouseScrollDown))Wheel+=120;
}


void AIsleDirector::ApplyControls(const FJsonObject& Data)
{
    const auto* Options=Child(Data,TEXT("prefs"));
    if(!Options)return;
    const int32 Serial=int32(N(*Options,TEXT("shot")));
    bShooting=false;
    if(!bReplay&&Serial!=ShotId)
    {
        ShotId=Serial;
        bShooting=true;
        FScreenshotRequest::RequestScreenshot(false,true);
    }
    int64 Film=0;
    if(!bReplay && Options->TryGetNumberField(TEXT("film"),Film) && Film>0 && Film!=TravelFrame)
    {
        TravelFrame=Film;
        bShooting=true;
        const FString Dir=FPaths::ConvertRelativePathToFull(FPaths::ScreenShotDir());
        IFileManager::Get().MakeDirectory(*Dir,true);
        const FString Path=Dir / FString::Printf(TEXT("EQR_%lld.png"),static_cast<long long>(Film));
        FScreenshotRequest::RequestScreenshot(Path,false,false);
    }
    if(B(*Options,TEXT("exit"))&&!bReplay)
    {
        FPlatformMisc::RequestExit(false);
        return;
    }
    const int32 Revision=int32(N(*Options,TEXT("rev")));
    const auto* Client=GetWorld()->GetGameViewport();
    const FIntPoint Size=Client && Client->Viewport ? Client->Viewport->GetSizeXY() : FIntPoint::ZeroValue;
    if(Revision==SettingsRevision && Size==SamplingViewport)return;

    const int32 Prev=Level;
    if(!bReplay && Revision!=SettingsRevision)
        Level=FMath::Clamp(int(N(*Options,TEXT("level"),2.)),0,3);

    // A window resize or monitor change does not revise the saved preferences.
    // Base the history on the actual display size, never the dynamic input scale.
    if(SamplingViewport!=Size || Prev!=Level || SettingsRevision==INDEX_NONE)
    {
        SamplingViewport=Size;
        const bool bModern=RHIGetInterfaceType()==ERHIInterfaceType::D3D12;
        const int32 MiB=int32(GRHIGlobals.GpuInfo.DedicatedVideoMemory>>20);
        const int32 Scale=EquatorSampling::HistoryPercent(Level,Size.X,Size.Y,MiB,bModern);
        if(auto* History=IConsoleManager::Get().FindConsoleVariable(TEXT("r.TSR.History.ScreenPercentage")))
        {
            History->Set(float(Scale),ECVF_SetByCode);
            UE_LOG(LogTemp,Display,TEXT("Equator sampling %dx%d level=%d dedicated=%d MiB history=%.0f"),
                Size.X,Size.Y,Level,MiB,History->GetFloat());
        }
    }
    if(Revision==SettingsRevision)return;
    SettingsRevision=Revision;
    bHud=B(*Options,TEXT("hud"));
    bCounter=B(*Options,TEXT("counter"));
    MixLevel=float(N(*Options,TEXT("volume"),.7));
    Compensation=FMath::Log2(FMath::Max(.25f,float(N(*Options,TEXT("exposure"),1.))));
    Saturation=float(N(*Options,TEXT("saturation"),1.));
    auto& FX=Lens->GetCameraComponent()->PostProcessSettings;
    FX.bOverride_ColorSaturation=1;
    FX.ColorSaturation=FVector4(1,1,1,Saturation);
    FX.AutoExposureBias=.63f+Compensation;
    float Percent=float(N(*Options,TEXT("resolution"),1.)*100.);
#if !UE_BUILD_SHIPPING
    if(bReplay)
    {
        // Explicitly opt a replay into the user's renderer path, without
        // changing monitor mode or writing preferences.
        int32 Ratio=0;
        if(!FParse::Value(FCommandLine::Get(),TEXT("EqScale="),Ratio))return;
        Percent=float(Ratio);
        UE_LOG(LogTemp,Display,TEXT("Equator benchmark level=%d scale=%.1f"), Level,Percent);
    }
#endif
    auto* OptionsPC=UGameUserSettings::GetGameUserSettings();
    if(!OptionsPC)return;
    const auto Desktop=OptionsPC->GetDesktopResolution();
    const bool bFull=B(*Options,TEXT("fullscreen"));
    const auto Screen=bFull?EWindowMode::WindowedFullscreen:EWindowMode::Windowed;
    const auto Res=bFull?Desktop:FIntPoint(FMath::Min(1600,Desktop.X-96),FMath::Min(900,Desktop.Y-132));
    if(!bReplay && !GetWorld()->IsPlayInEditor()&&Desktop.X>959&&Desktop.Y>600&&
       (OptionsPC->GetFullscreenMode()!=Screen || (bFull&&OptionsPC->GetScreenResolution()!=Res)))
    {
        OptionsPC->SetFullscreenMode(Screen);
        OptionsPC->SetScreenResolution(Res);
        OptionsPC->ApplyResolutionSettings(false);
        OptionsPC->ConfirmVideoMode();
    }
    if(!Revision||Prev!=Level)
    {
        const int32 Detail=FMath::Min(Level+1,3);
        OptionsPC->SetViewDistanceQuality(Detail);
        OptionsPC->SetPostProcessingQuality(Detail);
        OptionsPC->SetAntiAliasingQuality(Detail);
        OptionsPC->SetReflectionQuality(Detail);
        OptionsPC->SetGlobalIlluminationQuality(Detail);
        OptionsPC->SetShadowQuality(Detail);
        OptionsPC->SetTextureQuality(Detail);
        OptionsPC->SetVisualEffectQuality(Detail);
    }
    const bool bAuto=Percent<.5f;
    OptionsPC->SetDynamicResolutionEnabled(bAuto && GRHISupportsDynamicResolution);
    // Fixed fallback on RHIs without GPU timers. 1080p remains native
    // on the compatibility renderer. The HUD is always at output size.
    if(bAuto)
    {
        FIntPoint Pixels=Res;
        if(bReplay && GetWorld()->GetGameViewport() && GetWorld()->GetGameViewport()->Viewport)
            Pixels=GetWorld()->GetGameViewport()->Viewport->GetSizeXY();
        Percent=FMath::Clamp(108000.f/FMath::Max(Pixels.Y,1),55.f,100.f);
    }
    OptionsPC->SetVSyncEnabled(B(*Options,TEXT("vsync")));
    OptionsPC->ApplyNonResolutionSettings();
    if(auto* Scale=IConsoleManager::Get().FindConsoleVariable(TEXT("r.ScreenPercentage")))
        Scale->Set(FMath::Clamp(Percent,50.f,125.f),ECVF_SetByCode);
    if(auto* Sharp=IConsoleManager::Get().FindConsoleVariable(TEXT("r.Tonemapper.Sharpen")))
        Sharp->Set(.484f,ECVF_SetByCode);
}
