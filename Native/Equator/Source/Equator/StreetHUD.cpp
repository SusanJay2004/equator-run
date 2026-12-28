#include "StreetHUD.h"
#include "StreetCanvas.h"
#include "IsleDirector.h"
#include "SimLink.h"
#include "Engine/Canvas.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Framework/Application/SlateApplication.h"
#include "Fonts/FontMeasure.h"
#include "Fonts/FontCache.h"
#include "GameFramework/PlayerController.h"
#include "Rendering/SlateRenderer.h"
#include "TextureResource.h"
#include "Misc/Paths.h"

using namespace EquatorUI;

void AStreetHUD::DrawHUD()
{
    if(!Canvas || Canvas->SizeX<4 || Canvas->SizeY<4) return;
    if(!Scene.IsValid())
        for(TActorIterator<AIsleDirector> It(GetWorld());It;++It){Scene=*It;break;}
    auto* D=Scene.Get();
    if(!D || D->bShooting || (!D->Simulation && D->Problem.IsEmpty()) || (D->bReplay&&!D->bShowTestUI&&!D->bPreviewArrival)) return;
    if(!Painter) Painter=MakeShared<FStreetCanvas>();
    Painter->Paint(Canvas,*D);
    // Offscreen play has no Slate window to commit new glyph pages.
    FSlateApplication::Get().GetRenderer()->GetFontCache()->UpdateCache();
}
FString AStreetHUD::Pick(FVector2D Mouse) const{return Painter?Painter->Pick(Mouse):FString();}
bool AStreetHUD::IsReady() const{return Painter && Painter->Ready();}

FStreetCanvas::FStreetCanvas()
{
    // UE 5.9 FCanvasSimpleTextItem validates the UFont for cache selection
    // even when the glyphs themselves come from a supplied composite.
    RuntimeFont.Reset(NewObject<UFont>());
    RuntimeFont->FontCacheType=EFontCacheType::Runtime;
    const auto Directory=FPaths::ProjectContentDir()/TEXT("IsleData/Type");
    for(const auto* Name:{TEXT("NotoSansCJKsc-Medium.otf"),TEXT("NotoSansCJKsc-Bold.otf"),
        TEXT("BarlowCondensed-SemiBold.ttf"),TEXT("BarlowCondensed-BoldItalic.ttf"),TEXT("BarlowCondensed-ExtraBold.ttf")})
    {
        Fonts.Add(MakeShared<FCompositeFont>(FName(TEXT("Normal")),Directory/Name,
            EFontHinting::AutoLight,EFontLoadingPolicy::LazyLoad));
    }
    Chart.Open();
}

FSlateFontInfo FStreetCanvas::FaceInfo(double Size,Face Font) const
{
    return FSlateFontInfo(Fonts[int(Font)],float(FMath::Max(7.,Size*K*.75)),TEXT("Normal"));
}
FStreetCanvas::P FStreetCanvas::Dim(const FString& Value,double Size,Face Font) const
{
    const auto Measure=FSlateApplication::Get().GetRenderer()->GetFontMeasureService();
    return P(Measure->Measure(Value,FaceInfo(Size,Font)))/K;
}
void FStreetCanvas::Text(double X,double Y,const FString& Value,double Size,Dye C,Face Font,Anchor Align,double Width,bool bShadow) const
{
    if(Value.IsEmpty()||C.A<=.001f) return;
    P D=Dim(Value,Size,Font);
    if(Width>0. && D.X>Width)
    {
        Size*=Width/D.X;
        D=Dim(Value,Size,Font);
    }
    if(Align==Mid) X-=.5*D.X;
    if(Align==Right) X-=D.X;
    const P Pos(FMath::RoundToDouble(X*K),FMath::RoundToDouble((Y-.5*D.Y)*K));
    FCanvasTextStringViewItem Item(Pos,FStringView(Value),FaceInfo(Size,Font),C);
    Item.Font=RuntimeFont.Get();
    if(bShadow) Item.EnableShadow(Fade(Ink,.87f),P(1.,FMath::Max(1.,K*1.37)));
    Panel->DrawItem(Item);
}
void FStreetCanvas::Rect(double X,double Y,double Width,double Height,Dye C) const
{
    if(Width<=0 || Height<=0 || C.A<.001f) return;
    FCanvasTileItem Box(P(X*K,Y*K),P(Width*K,Height*K),C);
    Box.BlendMode=SE_BLEND_Translucent;
    Panel->DrawItem(Box);
}
void FStreetCanvas::Shape(const TArray<FCanvasUVTri>& Tris) const
{
    if(!Tris.Num())return;
    FCanvasTriangleItem Item(Tris,GWhiteTexture);
    Item.BlendMode=SE_BLEND_Translucent;
    Panel->DrawItem(Item);
}
namespace
{
FCanvasUVTri Stroke(P A,P B,P C,Dye CA,Dye CB,Dye CC)
{
    FCanvasUVTri Tri;
    Tri.V0_Pos=A;Tri.V1_Pos=B;Tri.V2_Pos=C;
    Tri.V0_UV=Tri.V1_UV=Tri.V2_UV=P::ZeroVector;
    Tri.V0_Color=CA;Tri.V1_Color=CB;Tri.V2_Color=CC;
    return Tri;
}
}
void FStreetCanvas::Polygon(const TArray<P>& V,Dye C) const
{
    if(V.Num()<3)return;
    TArray<FCanvasUVTri> Tris;
    Tris.Reserve(V.Num()-2);
    for(int Jx=2;Jx<V.Num();Jx++) Tris.Add(Stroke(V[0]*K,V[Jx-1]*K,V[Jx]*K,C,C,C));
    Shape(Tris);
}
void FStreetCanvas::Line(P A,P E,double Weight,Dye C) const
{
    const auto V=E-A;
    const auto D=P(-V.Y,V.X).GetSafeNormal()*(Weight*.5);
    Polygon({A-D,A+D,E+D,E-D},C);
}
void FStreetCanvas::Gradient(double X,double Y,double Width,double Height,Dye From,Dye To,bool Vertical) const
{
    const P A(X*K,Y*K),D((X+Width)*K,(Y+Height)*K),U(D.X,A.Y),V(A.X,D.Y);
    const auto High=Vertical?From:To,Low=Vertical?To:From;
    Shape({Stroke(A,U,D,From,High,To),Stroke(A,D,V,From,To,Low)});
}
void FStreetCanvas::Arc(P Centre,double R,double Start,double End,double Width,Dye C) const
{
    TArray<FCanvasUVTri> Faces;
    const int32 Steps=FMath::Clamp(FMath::CeilToInt(FMath::Abs(End-Start)*R*.236),3,192);
    Faces.Reserve(2*Steps);
    auto Prev=Dir(Start);
    for(int I=1;I<=Steps;I++)
    {
        const auto Cur=Dir(FMath::Lerp(Start,End,double(I)/Steps));
        auto A=(Centre+Prev*(R-Width*.5))*K,U=(Centre+Prev*(R+Width*.5))*K;
        auto V=(Centre+Cur*(R-Width*.5))*K,D=(Centre+Cur*(R+Width*.5))*K;
        Faces.Add(Stroke(A,U,D,C,C,C)); Faces.Add(Stroke(A,D,V,C,C,C));
        Prev=Cur;
    }
    Shape(Faces);
}
void FStreetCanvas::Disc(P Centre,double R,Dye C,int32 Count) const
{
    TArray<P> V;
    V.Reserve(Count);
    for(int I=0;I<Count;++I) V.Add(Centre+Dir(UE_DOUBLE_TWO_PI*I/Count)*R);
    Polygon(V,C);
}
void FStreetCanvas::Star(P Centre,double R,Dye C) const
{
    TArray<FCanvasUVTri> Tris;
    for(int I=0;I<10;I++)
    {
        const auto A=Centre+Dir(I*UE_DOUBLE_PI*.2)*R*(I%2?.47:1.);
        const auto D=Centre+Dir((I+1)*UE_DOUBLE_PI*.2)*R*(I%2?1.:.47);
        Tris.Add(Stroke(Centre*K,A*K,D*K,C,C,C));
    }
    Shape(Tris);
}
void FStreetCanvas::Arrow(P Centre,double Hdg,double R,Dye C) const
{
    const P F=Dir(Hdg)*R,S(-F.Y,F.X);
    const P Aim=Centre+1.32*F,Tail=Centre-.39*F;
    Polygon({Aim,Centre-.83*F-.866*S,Tail},C);
    Polygon({Aim,Tail,Centre-.83*F+.866*S},C);
}
void FStreetCanvas::Legend(P Centre,const FString& Key,Dye C) const
{
    const double A=FMath::Max(12.,Dim(Key,16,Condensed).X*.5+7.);
    const double X=Centre.X,Y=Centre.Y;
    Polygon({P(X-A,Y-11.),P(X+A,Y-11.),P(X+A,Y+6.),P(X+A-5.,Y+11.),P(X-A,Y+11.)},C);
    Text(X,Y-.2,Key,17,Ink,Condensed,Mid);
}
void FStreetCanvas::Logo(P At,double Size,Dye C) const
{
    // The break in the two arcs aligns with the equator line.
    Arc(At,.45*Size,-1.26,1.26,.112*Size,C);
    Arc(At,.45*Size,1.8816,4.4016,.112*Size,C);
    Line(At+P(-.57*Size,0),At+P(.57*Size,0),.087*Size,C);
    Line(At+P(-.273*Size,.327*Size),At+P(.291*Size,-.345*Size),.094*Size,C);
}
void FStreetCanvas::Bind(double X,double Y,double U,double V,const FString& Key)
{
    Zones.Add({FBox2D(P(X,Y)*K,P(X+U,Y+V)*K),Key});
}
FString FStreetCanvas::Pick(P Pixel) const
{
    for(int I=Zones.Num()-1;I>=0;I--)if(Zones[I].Rect.IsInside(Pixel))return Zones[I].Code;
    if(Viewport.IsSet() && Viewport->Contains(Pixel))
    {
        const auto At=Viewport->World(Pixel);
        return FString::Printf(TEXT("Pin,%.1f,%.1f"),At.X,At.Y);
    }
    return {};
}
void FStreetCanvas::Paint(UCanvas* Canvas,AIsleDirector& World)
{
    Panel=Canvas;
    K=FMath::Clamp(FMath::Min(Panel->SizeX/1180.,Panel->SizeY/810.),.46,5.);
    W=double(Panel->SizeX)/K; H=double(Panel->SizeY)/K;
    T=FPlatformTime::Seconds();
    float X=0,Y=0;
    bPointer=false;
    if(auto* PC=World.GetWorld()->GetFirstPlayerController())
    {
        bPointer=PC->bShowMouseCursor && PC->GetMousePosition(X,Y);
        Pointer=P(X,Y)/K;
    }
    Hover=bPointer?Pick(P(X,Y)):FString();
    Zones.Reset(); Viewport.Reset();
    if(!World.Current || !World.Current->Data || !World.Problem.IsEmpty() || World.Arrival.Blocking() || World.bPreviewArrival)
    {
        Boot(World);
        return;
    }
    const auto& Meta=*World.Current->Data;
    const auto* HUD=Child(Meta,TEXT("hud"));
    if(!HUD)return;
    if(const auto* Menu=Child(Meta,TEXT("screen"))) Screen(World,Meta,*HUD,*Menu);
    else if(World.bHud) Pilot(World,Meta,*HUD);
    if(World.Arrival.Visible()) Boot(World,float(World.Arrival.Opacity()));
}


FString AStreetHUD::Delta(FVector2D Pixels) const{return Painter?Painter->Delta(Pixels):FString();}
FString AStreetHUD::Roll(FVector2D At,bool bZoomIn) const{return Painter?Painter->Roll(At,bZoomIn):FString();}
FString FStreetCanvas::Delta(P Pixels) const
{
    if(!Viewport.IsSet())return {};
    const auto A=-Pixels/Viewport->Scale;
    return FString::Printf(TEXT("Pan,%.3f,%.3f"),A.X,A.Y);
}
FString FStreetCanvas::Roll(P Pixel,bool ZoomIn) const
{
    if(!Viewport.IsSet())return {};
    if(!Viewport->Contains(Pixel))return ZoomIn?TEXT("Up"):TEXT("Down");
    const auto A=Viewport->World(Pixel);
    return FString::Printf(TEXT("Zoom,%.3f,%.3f,%d"),A.X,A.Y,ZoomIn?1:-1);
}
