#include "StreetCanvas.h"
#include "IsleDirector.h"
#include "Engine/Canvas.h"

using namespace EquatorUI;
namespace
{
FString RowId(int32 Index){return FString::Printf(TEXT("Row%d"),Index);}
}

void FStreetCanvas::Button(double X,double Y,double U,double V,const FString& Name,const FString& Key,bool bSelected)
{
    const bool bOn=Key==Hover;
    const Dye Fill=bOn?(bSelected?Snow:Ice):bSelected?Lime:Fade(Sea,.93f);
    const Dye Fore=bOn||bSelected?Ink:Snow;
    const double Cut=FMath::Min(V*.222,U*.33);
    Polygon({P(X,Y),P(X+U,Y),P(X+U,Y+V-Cut),P(X+U-Cut,Y+V),P(X,Y+V)},Fill);
    if(!bOn&&!bSelected)Rect(X,Y+V-1.,U-Cut,1.,Fade(Ice,.36f));
    Text(X+U*.5,Y+V*.5-.7,Name,15.,Fore,Heavy,Mid,U-10.);
    Bind(X,Y,U,V,Key);
}

int32 FStreetCanvas::Wrap(double X,double Y,double U,const FString& Value,double Size,Dye Color,double Spacing)
{
    if(Value.IsEmpty())return 0;
    int32 Lines=0,Start=0;
    for(int32 Jx=0;Jx<Value.Len();++Jx)
    {
        const bool bBreak=Value[Jx]==TCHAR(10);
        if(!bBreak && Dim(Value.Mid(Start,Jx-Start+1),Size,Book).X<=U)continue;
        if(!bBreak && FString(TEXT("。，？！、」』）")).Contains(Value.Mid(Jx,1)))++Jx;
        Text(X,Y+Lines++*Spacing,Value.Mid(Start,Jx-Start),Size,Color,Book,Left,U+12.);
        Start=Jx+int(bBreak);
    }
    if(Value.Len()>Start)Text(X,Y+Lines++*Spacing,Value.Mid(Start),Size,Color,Book,Left,U+12.);
    return Lines;
}

void FStreetCanvas::Screen(AIsleDirector&,const J&,const J& HUD,const J& Menu)
{
    const FString Key=S(Menu,TEXT("key"));
    if(Key!=FocusPage)
    {
        FocusPage=Key;
        LastFocus=T;
    }
    const auto Blend=FMath::Clamp(1.-(T-LastFocus)*5.6,0.,1.);
    if(Key==TEXT("title"))Start(Menu,HUD);
    else if(Key==TEXT("map"))Browse(Menu,HUD);
    else if(Key==TEXT("photo"))Shoot(Menu,HUD);
    else Pause(Menu,HUD);
    if(Blend>0.)Rect(0,0,W,H,Fade(Ink,float(.53*Blend*Blend)));
    const auto Error=S(Menu,TEXT("error"));
    if(!Error.IsEmpty())
    {
        const double Width=FMath::Min(W-31.,Dim(Error,17.,Heavy).X+64.);
        Rect(.5*(W-Width),H-142.,Width,48.,Ink);
        Rect(.5*(W-Width),H-142.,4.,48.,Flare);
        Text(.5*W,H-119.,Error,17.,Snow,Heavy,Mid,Width-16.);
    }
}

void FStreetCanvas::Start(const J& Menu,const J& HUD)
{
    const auto& Rows=Values(Menu,TEXT("rows"));
    const int Picked=int(N(Menu,TEXT("pick")));
    const double X=W*.061,V=H*.5-237;
    Gradient(0,0,W*.664,H,Fade(Ink,.938f),Fade(Ink,0.f));
    Gradient(0,H*.63,W,H*.37,Fade(Ink,0.f),Fade(Ink,.879f),true);
    Gradient(0,0,W,130.,Fade(Ink,.542f),Fade(Ink,0.f),true);

    Logo(P(X+15,58),31.,Lime);
    Text(X+52,57.,TEXT("E Q U A T O R    R U N"),18.,Snow,Wide,Left,212.,true);
    Rect(X+245,51.,25.,1.,Fade(Snow,.641f));
    Text(X+283,57.,TEXT("01° 17' N"),14.,Soft,Condensed,Left,85.,true);
    Text(W-X,57.,S(HUD,TEXT("time")),30.,Snow,Condensed,Right,107.,true);
    Text(W-X-76.,57.,S(HUD,TEXT("climate")),15.,Snow,Heavy,Right,123.,true);

    const double LeftSide=X-6;
    Text(LeftSide,V+8.,TEXT("赤道"),101.,Snow,Heavy,Left,253.,true);
    Text(LeftSide+217,V+9.,TEXT("2070"),119.,Lime,Italic,Left,243.,true);
    Line(P(X,V+76),P(X+385.,V+76),1.3,Fade(Snow,.376f));
    Rect(X,V+75.,83.,3.,Lime);
    Text(X,V+102.,TEXT("S I N G A P O R E"),22.,Snow,Condensed,Left,210.,true);
    Text(X+385.,V+103.,TEXT("新  加  坡"),14.,Ice,Book,Right,124.,true);
    const double Step=48.,Top=V+174.;
    for(int32 Index=0;Index<Rows.Num();++Index)
    {
        const J& Row=*Rows[Index]->AsObject();
        const FString Cmd=RowId(Index);
        const bool bActive=Picked==Index,bHover=Cmd==Hover;
        const double Y=Top+Step*Index,U=342.,A=X-6;
        const double Content=X+16.+(bActive||bHover?10.:0.);
        if(bActive||bHover)
        {
            const Dye Accent=bActive?Lime:Ice;
            Polygon({P(A+6,Y-21),P(A+U+6,Y-21),P(A+U-7,Y+21),P(A-7,Y+21)},Accent);
            Line(P(A+U+15,Y-21),P(A+U+2,Y+21),3.,Accent);
        }
        Bind(A-5.,Y-23,U+13.,46.,Cmd);
        Text(Content,Y-.8,S(Row,TEXT("head")),bActive?21.5:18.5,bActive||bHover?Ink:Snow,
            Heavy,Left,205.,!bActive&&!bHover);
        Text(A+U-23,Y,S(Row,TEXT("tag")),14.,bActive||bHover?Ink:Soft,Heavy,Right,114.,!bActive&&!bHover);
    }
    Line(P(X,H-73),P(W-X,H-73),1.,Fade(Soft,.32f));
    Text(X,H-41.,TEXT("WIN64      /      06.00"),15.,Soft,Condensed);
    Text(W-X,H-41.,S(HUD,TEXT("road")).ToUpper(),18.,Snow,Condensed,Right,331.);
    Disc(P(W-X-Dim(S(HUD,TEXT("road")).ToUpper(),18.,Condensed).X-14.,H-39.),3.,Lime,13);
}

void FStreetCanvas::Pause(const J& Menu,const J& HUD)
{
    const FString Key=S(Menu,TEXT("key"));
    const bool bHelp=Key==TEXT("help"),bSettings=Key==TEXT("settings"),bWeather=Key==TEXT("weather");
    const bool bAppearance=Key==TEXT("cast")||Key==TEXT("garage");
    const auto& Rows=Values(Menu,TEXT("rows"));
    const int Picked=int(N(Menu,TEXT("pick")));
    const double X=60.,U=bHelp?519.:bSettings?431.:397.;
    const double Y0=H*.5-354.;
    const bool bLong=Rows.Num()>=8;
    const bool bMotor=Key==TEXT("garage");
    Gradient(0,0,U+361.,H,Fade(Ink,.985f),Fade(Ink,0.f));
    Gradient(0,0,U+129.,H,Fade(Ink,.847f),Fade(Ink,0.f));
    Gradient(0,H-120.,W,120.,Fade(Ink,0.f),Fade(Ink,.841f),true);
    Logo(P(X+13,Y0+12),25.,Lime);
    Text(X+45,Y0+12,S(Menu,TEXT("latin")),19.,Ice,Condensed,Left,U-129.);
    if(!bAppearance&&!bWeather)
    {
        Text(X+U,Y0+11,S(HUD,TEXT("time")),21.,Snow,Condensed,Right,83.);
        Text(X+U,Y0+56,FString::Printf(TEXT("S$ %d"),int32(N(HUD,TEXT("cash")))),17.,Soft,Condensed,Right,93.);
    }
    Text(X-2,Y0+59,S(Menu,TEXT("title")),35.,Snow,Heavy,Left,U-94.,true);
    Line(P(X,Y0+101),P(X+U,Y0+101),1.,Fade(Snow,.34f));
    Rect(X,Y0+99.7,46.,3.,Lime);
    const auto TextInfo=S(Menu,TEXT("detail"));
    const auto Desc=Wrap(X+1,Y0+132,U-12.,TextInfo,17.,Snow,28.);
    double Top=Y0+119.+(Desc?Desc*28.+33.:0.);
    const bool bNote=!bSettings&&!bMotor&&Rows.ContainsByPredicate([](const auto& Row){return !S(*Row->AsObject(),TEXT("note")).IsEmpty();});
    const double Cell=bAppearance?(bMotor?45.:58.):bNote?61.:bLong?49.:55.;
    const int Max=FMath::Max(1,FMath::FloorToInt((Y0+623-Top)/Cell));
    const int First=FMath::Clamp(Picked-Max/2,0,FMath::Max(0,Rows.Num()-Max));
    const int End=FMath::Min(First+Max,Rows.Num());
    if(End-First<Rows.Num())
    {
        const double Steps=(End-First)*Cell;
        Rect(X-15.,Top,2.,Steps,Fade(Snow,.27f));
        Rect(X-15.,Top+Steps*First/Rows.Num(),2.3,Steps*(End-First)/Rows.Num(),Lime);
    }
    for(int Index=First;Index<End;Index++)
    {
        const J& Row=*Rows[Index]->AsObject();
        const auto Cmd=RowId(Index);
        const bool bPicked=Picked==Index,bHover=Cmd==Hover,bLit=bHover||bPicked;
        const double Y=Top+(Index-First)*Cell,Height=Cell-5.,Centre=Y+.5*Height;
        const Dye C=bPicked?Lime:bHover?Ice:Fade(Sea,.68f);
        const Dye Fore=bLit?Ink:Snow;
        Polygon({P(X,Y),P(X+U,Y),P(X+U,Y+Height-10),P(X+U-10,Y+Height),P(X,Y+Height)},C);
        const FString TextLabel=S(Row,TEXT("head")),Extra=S(Row,TEXT("note")),Mark=S(Row,TEXT("tag"));
        const double Span=bHelp?122.:Mark.IsEmpty()?13.:FMath::Clamp(Dim(Mark,15.,Heavy).X+38.,61.,163.);
        const bool bNoteRow=!Extra.IsEmpty()&&!bSettings&&!bMotor;
        const double Paint=N(Row,TEXT("swatch"),-1.);
        const double Side=Paint>=0.?48.:16.;
        if(Paint>=0.)Disc(P(X+24.,Centre),10.,Hex(uint32(Paint)),24);
        const double Bar=N(Row,TEXT("bar"),-1.);
        const double TextLimit=Bar>=0.?U-Span-137.:U-Span-Side;
        Text(X+Side,Centre-(bNoteRow?10.:.8),TextLabel,bHelp?16.:17.5,Fore,Heavy,Left,TextLimit);
        if(bNoteRow)Text(X+Side,Centre+12.,Extra,12.5,bLit?Sea:Soft,Book,Left,U-Span-Side);
        if(Bar>=0.)
        {
            Rect(X+U-222.,Centre-1.7,111.,3.,Fade(Fore,.24f));
            Rect(X+U-222.,Centre-1.7,111.*Bar,3.,bLit?Ink:Ice);
        }
        if(bLit && (bSettings||bWeather||bAppearance) && !Mark.IsEmpty())
            Text(X+U-16.,Centre-.75,TEXT("‹   ")+Mark+TEXT("   ›"),15.,Fore,Heavy,Right,FMath::Max(119.,Span));
        else Text(X+U-18.,Centre-.75,Mark,14.5,bLit?Ink:Ice,Heavy,Right,Span-16.);
        Bind(X,Y,U,Cell,Cmd);
        if(bSettings||bWeather||bAppearance)
        {
            Bind(X+U-109,Y,54.,Cell,TEXT("Dec")+FString::FromInt(Index));
            Bind(X+U-55,Y,55.,Cell,TEXT("Inc")+FString::FromInt(Index));
        }
    }
    Text(X,Y0+645,S(Menu,TEXT("tip")),14.,Ice,Book,Left,U+51.,true);
    if(Key!=TEXT("choice")&&Key!=TEXT("retry"))
        Button(X,Y0+673,131.,39.,TEXT("Esc    返回"),TEXT("Back"));
    Button(X+U-187,Y0+673,187.,39.,TEXT("Enter      ")+S(Menu,TEXT("action"),TEXT("确认")),TEXT("Accept"),true);
    if(Key==TEXT("credits"))
    {
        const double V=W-60., L=V-535., Base=Y0+710.;
        Gradient(L-184.,Base-292.,V-L+244.,H-Base+292.,Fade(Ink,0.f),Fade(Ink,.986f));
        Gradient(L-107.,Base-316.,V-L+167.,H-Base+316.,Fade(Ink,0.f),Fade(Ink,.879f),true);
        Text(V,Base-223.,TEXT("SINGAPORE    /    01°17′ N    103°51′ E"),22.,Lime,Condensed,Right,509.,true);
        Line(P(L,Base-198.),P(V,Base-198.),1.,Fade(Snow,.47f));
        Text(V,Base-170.,TEXT("地图 © OpenStreetMap contributors   ·   ODbL 1.0"),16.,Snow,Book,Right,532.,true);
        Text(V,Base-145.,TEXT("气象  NEA  ·  MSS     /     地表  ESA WorldCover  ·  Copernicus"),15.,Snow,Book,Right,532.,true);
        Text(V,Base-109.,TEXT("Equator Run uses Unreal® Engine. Unreal® is a trademark or registered"),14.5,Ice,Book,Right,532.,true);
        Text(V,Base-86.,TEXT("trademark of Epic Games, Inc. in the United States of America and elsewhere."),14.5,Ice,Book,Right,532.,true);
        Text(V,Base-63.,TEXT("Unreal® Engine, Copyright 1998 – 2026, Epic Games, Inc. All rights reserved."),14.5,Ice,Book,Right,532.,true);
        Text(V,Base-13.,TEXT("完整署名见游戏目录中的 THIRD_PARTY_NOTICES.md"),14.5,Soft,Book,Right,532.,true);
    }
    if(bWeather)
    {
        const double V=W-53.;
        Gradient(W-470,H-218.,470,218,Fade(Ink,0.f),Fade(Ink,.77f));
        Text(V,H-171.,S(HUD,TEXT("time")),93.,Snow,Italic,Right,274.,true);
        Text(V,H-105.,S(HUD,TEXT("zone"))+TEXT("     /     ")+S(HUD,TEXT("climate")),24.,Lime,Heavy,Right,356.,true);
        Text(V,H-64.,S(HUD,TEXT("origin"))+TEXT("    ")+S(HUD,TEXT("area")),16.,Snow,Book,Right,384.,true);
    }
    if(bAppearance)
    {
        const double SwatchY=Top+(End-First)*Cell+24.;
        const auto& Chips=Values(Menu,TEXT("swatches"));
        const double Pitch=FMath::Min(48.,U/FMath::Max(Chips.Num(),1));
        for(int Jx=0;Jx<Chips.Num();Jx++)
        {
            const auto At=P(X+Pitch*(.5+Jx),SwatchY);
            const double R=Pitch*.322;
            const FString Cmd=FString::Printf(TEXT("Hue%d"),Jx);
            const bool bActive=Jx==int(N(Menu,TEXT("current")));
            Disc(At,R,Hex(uint32(Chips[Jx]->AsNumber())),24);
            if(bActive||Hover==Cmd)Arc(At,R+3.5,0,UE_DOUBLE_TWO_PI,2.,bActive?Lime:Ice);
            Bind(At.X-.5*Pitch,At.Y-.5*Pitch,Pitch,Pitch,Cmd);
        }
        const auto& Names=Values(Menu,TEXT("names"));
        const int32 Index=N(Menu,TEXT("selected"));
        const int32 FirstName=FMath::Max(0,FMath::Min(Index-1,Names.Num()-4));
        const double Spacing=U*.25;
        for(int Jx=FirstName;Jx<FMath::Min(FirstName+4,Names.Num());Jx++)
        {
            const auto Name=Names[Jx]->AsString();
            const auto Cmd=FString::Printf(TEXT("Pick%d"),Jx);
            Button(X+Spacing*(Jx-FirstName),SwatchY+32.,Spacing-5.,34.,Name,Cmd,Index==Jx);
        }
        if(!bMotor)
        {
            Text(X,SwatchY+117.,TEXT("0")+FString::FromInt(1+int(N(Menu,TEXT("current"))))+TEXT("     /     08"),16.,Ice,Condensed);
            Text(X,SwatchY+156.,S(Menu,TEXT("outfit")),30.,Snow,Heavy);
        }
        const double Header=W-54.;
        Text(Header,53.,FString::Printf(TEXT("%02d     /     %02d"),Index+1,Names.Num()),23.,Snow,Condensed,Right,148.,true);
        Text(X+U,Y0+11.,FString::Printf(TEXT("S$  %d"),int(N(HUD,TEXT("cash")))),18.,B(Menu,TEXT("locked"))?Flare:Snow,Condensed,Right,192.);
        const double Display=H-108.;
        Gradient(W-523,H-184.,523.,184.,Fade(Ink,0.f),Fade(Ink,.815f));
        Text(Header,Display,S(Menu,TEXT("name")),42.,Snow,Heavy,Right,W-671.,true);
        Text(Header,Display+52.,S(Menu,TEXT("subtitle")).ToUpper(),28.,Ice,Condensed,Right,W-671.,true);
        const auto& Stats=Values(Menu,TEXT("stats"));
        if(Stats.Num()>=3)
        {
            const TCHAR* Labels[]={TEXT("加速"),TEXT("极速"),TEXT("抓地")};
            for(int I=0;I<3;I++)
            {
                const double X0=U+134.,Y=H-105.+23.*I;
                Text(X0,Y,Labels[I],13.,Snow,Book,Left,44.,true);
                for(int Q=0;Q<14;Q++)Rect(X0+48.+Q*8.,Y-2.,6.4,4.,Q<Stats[I]->AsNumber()*14.?Lime:Fade(Snow,.29f));
            }
        }
    }
}


void FStreetCanvas::Shoot(const J& Menu,const J& HUD)
{
    const int32 Serial=int32(N(Menu,TEXT("shot")));
    if(Serial!=LastShot){ShotAt=T;LastShot=Serial;}
    if(B(Menu,TEXT("hidden")))return;
    const double X=.071*W,Y=.085*H;
    const Dye A=Fade(Snow,.92f);
    for(int I=0;I<4;++I)
    {
        const double L=I&1?W-X:X,R=I&2?H-Y:Y;
        Line(P(L,R),P(L+(I&1?-30:30),R),2.,A);
        Line(P(L,R),P(L,R+(I&2?-30:30)),2.,A);
    }
    for(double R:{.33333,.66667})
    {
        Line(P(W*R,Y),P(W*R,H-Y),.75,Fade(Snow,.305f));
        Line(P(X,H*R),P(W-X,H*R),.75,Fade(Snow,.305f));
    }
    Arc(P(W*.5,H*.5),11.,0.,UE_DOUBLE_TWO_PI,1.4,A);
    Disc(P(W*.5,H*.5),1.6,Lime);
    Text(X+46.,Y,S(HUD,TEXT("road")).ToUpper(),19.,Snow,Condensed,Left,334.,true);
    const double Fov=FMath::Clamp(N(Menu,TEXT("fov")),2.,120.);
    const double Focal=18.*H/W/FMath::Tan(Fov*UE_DOUBLE_PI/360.);
    const double Stop=N(Menu,TEXT("fStop")),Distance=N(Menu,TEXT("focusM"));
    const FString Optics=Stop>0.?FString::Printf(TEXT("  ·  F/%.1f   %.2f m"),Stop,Distance):FString();
    Text(W-X-46.,Y,FString::Printf(TEXT("%.0f mm%s   /   %s"),Focal,*Optics,*S(HUD,TEXT("time"))),20.,
         Stop>0.?Lime:Snow,Condensed,Right,334.,true);
    Gradient(0,H-172.,W,172.,Fade(Ink,0.f),Fade(Ink,.86f),true);
    if(B(Menu,TEXT("compose")))
        Text(W*.5,H-84,TEXT("1 / 2 / 3    切换构图       F    光圈       ← →    倾斜       K    慢移"),
             16.,Stop>0.?Lime:Ice,Heavy,Mid,W-126,true);
    Text(W*.5,H-44,TEXT("WASD 移动     J / L 升降     滚轮 变焦     R 复位     H 隐藏     空格 拍照     Esc 离开"),16.,Snow,Heavy,Mid,W-123,true);
    if(T-ShotAt<2.)Text(W*.5,H-137,TEXT("照片已存入 Screenshots"),19.,Lime,Heavy,Mid,364.,true);
}

void FStreetCanvas::Browse(const J& Menu,const J& HUD)
{
    const double U=368.,X=29.,LeftEdge=U+2.*X,Top=77.,Height=H-157.;
    const double Width=W-LeftEdge;
    const double Fit=FMath::Min((Width-56.)/55100.,(Height-54.)/32640.);
    const double Size=Fit*N(Menu,TEXT("scale"),1.);
    const auto Origin=P(N(Menu,TEXT("x")),N(Menu,TEXT("z")));
    const auto Radius=P(Width,Height)*.5;
    const auto MidPoint=P(LeftEdge,Top)+Radius;
    Viewport.Emplace(Origin,MidPoint*K,Radius*K,Size*K,0.,false);
    const auto& Map=*Viewport;
    Rect(0,0,W,H,Sea);
    Rect(LeftEdge,Top,Width,Height,Hex(0x092737));
    Chart.Draw(Panel,Map,1.f);
    const double Grid=Size<.074?10000.:Size<.346?1000.:Size<1.16?250.:50.;
    const P Ref=Map.Project(P(0,0))/K;
    const double Gap=Size*Grid;
    for(double A=FMath::Fmod(Ref.X-LeftEdge,Gap);A<Width;A+=Gap)
        if(A>0)Rect(LeftEdge+A,Top,1.,Height,Fade(Ice,.038f));
    for(double A=FMath::Fmod(Ref.Y-Top,Gap);A<Height;A+=Gap)
        if(A>0)Rect(LeftEdge,Top+A,Width,1.,Fade(Ice,.038f));
    const auto* Dest=Child(Menu,TEXT("dest"));
    const int32 Picked=int32(N(Menu,TEXT("pick"),-1));
    const auto& Marks=Values(Menu,TEXT("marks"));
    TArray<FBox2D> Labels;
    auto Reserve=[&Labels](P Center,double HalfX,double HalfY)
    {
        const P SizeXY(HalfX,HalfY);
        Labels.Emplace(Center-SizeXY,Center+SizeXY);
    };
    auto Free=[&Labels,&Map,this](P Centre,double HalfX,double HalfY)
    {
        const P SizeXY(HalfX,HalfY);
        if(!Map.Contains((Centre-SizeXY)*K,7*K)||!Map.Contains((Centre+SizeXY)*K,7*K))return false;
        const FBox2D Area(Centre-SizeXY,Centre+SizeXY);
        return !Labels.ContainsByPredicate([&](const FBox2D& R){return Area.Intersect(R);});
    };
    if(Dest)
    {
        const auto Dot=Map.Project(P(N(*Dest,TEXT("x")),N(*Dest,TEXT("z"))))/K;
        Reserve(Dot,19.,19.);
        Reserve(Dot+P(0,Dot.Y<Top+64.?36.:-38.),FMath::Min(137.,Dim(S(*Dest,TEXT("title")),15.,Heavy).X*.5+16.),19.);
    }
    Reserve(Map.Project(P(N(HUD,TEXT("x")),N(HUD,TEXT("z"))))/K,17.,17.);
    TArray<P> Shown;
    for(int I=0;I+1<Marks.Num();I+=2)
    {
        const auto Loc=Map.Project(P(Marks[I]->AsNumber(),Marks[I+1]->AsNumber()));
        if(I/2==Picked || !Map.Contains(Loc,9.*K))continue;
        const auto At=Loc/K;
        if(Shown.ContainsByPredicate([At](P D){return (At-D).SizeSquared()<209.;}))continue;
        Shown.Add(At);
        Reserve(At,8.,8.);
        const auto Key=RowId(I/2);
        Disc(At,5.85,Ink,13); Disc(At,Hover==Key?6.:3.4,Hover==Key?Lime:Ice,13);
        Bind(At.X-9.,At.Y-9.,18.,18.,Key);
    }
    for(const auto& D:Chart.Names)
    {
        const P Location=Map.Project(D.At);
        if(!Map.Contains(Location))continue;
        const double Span=FMath::Min(68.,.5*FMath::Max(Dim(D.Local,13.5,Heavy).X,Dim(D.Latin,12.,Condensed).X))+5.;
        for(const P Shift:{P(0,0),P(0,-28),P(0,28),P(Span+6,-22),P(-Span-6,-22),P(0,-49),P(0,49)})
        {
            const auto At=Location/K+Shift;
            if(!Free(At,Span,17.))continue;
            Reserve(At,Span,17.);
            Text(At.X,At.Y-6,D.Local,13.5,Snow,Heavy,Mid,139.,true);
            Text(At.X,At.Y+9,D.Latin,12.,Soft,Condensed,Mid,139.,true);
            break;
        }
    }
    for(const auto& Value:Values(Menu,TEXT("streets")))
    {
        const auto& Rd=*Value->AsObject();
        P At=Map.Project(P(N(Rd,TEXT("x")),N(Rd,TEXT("z"))))/K;
        const auto Name=S(Rd,TEXT("name"));
        const bool bMajor=B(Rd,TEXT("major"));
        if(!Map.Contains(At*K))continue;
        const double HeightText=bMajor?15.5:14.;
        const double WideText=FMath::Min(172.,Dim(Name,HeightText,Condensed).X);
        const double Span=WideText*.5+14.;
        if(!Free(At,Span,15.))continue;
        Reserve(At,Span,15.);
        Rect(At.X-Span+7,At.Y-10,WideText+14,20,Fade(Sea,.749f));
        Text(At.X,At.Y-.6,Name,HeightText,bMajor?Hex(0xffdc99):Snow,Condensed,Mid,WideText+1.,true);
    }
    Tracks(HUD,Map,true);
    if(Dest)
    {
        auto TargetLoc=Map.Project(P(N(*Dest,TEXT("x")),N(*Dest,TEXT("z"))));
        const bool bIn=Map.Contains(TargetLoc,K*11.);
        const auto At=Map.Clamp(TargetLoc,K*16.)/K;
        const auto Txt=S(*Dest,TEXT("title"));
        if(!bIn)Arrow(At,FMath::Atan2(TargetLoc.X-Map.Pin.X,Map.Pin.Y-TargetLoc.Y),9.,Lime);
        else
        {
            Arc(At,14.+FMath::Sin(T*4.)*1.5,0.,UE_DOUBLE_TWO_PI,1.62,Lime);
            Disc(At,9.,Ink); Disc(At,7.,Lime); Disc(At,3.1,Ink);
            const auto Span=FMath::Min(257.,Dim(Txt,15.,Heavy).X+28.);
            const double Start=FMath::Clamp(At.X-Span*.5,LeftEdge+12.,W-Span-12.);
            const double Base=At.Y<Top+64.?At.Y+21.:At.Y-54.;
            Rect(Start,Base,Span,32.,Lime);
            Text(Start+Span*.5,Base+15.,Txt,15.,Ink,Heavy,Mid,Span-15.);
            Bind(Start,Base,Span,32.,TEXT("V"));
        }
    }
    // The left rail remains opaque while the other layers stream.
    Rect(0,0,LeftEdge,H,Ink);
    const int32 Count=int32(N(Menu,TEXT("count")));
    const auto& Rows=Values(Menu,TEXT("rows"));
    Logo(P(X+14,40),26.,Lime);
    Text(X+43,39,TEXT("全岛地图"),25.,Snow,Heavy);
    Text(X+U,39,TEXT("SINGAPORE     /     SG"),16.,Soft,Condensed,Right);
    const bool bFocus=B(Menu,TEXT("focus"));
    const FString Q=S(Menu,TEXT("query"));
    Rect(X,Top,U,43.,Hex(0x20343d));
    Rect(X,Top+41.,U,2.,bFocus?Lime:Fade(Ice,.38f));
    Legend(P(X+21,Top+21.),TEXT("F"),bFocus?Lime:Soft);
    const auto Filter=Q.IsEmpty()?FString(bFocus?TEXT("输入或粘贴  Ctrl+V"):TEXT("地标、英文路名或经纬度")):Q+(bFocus&&FMath::Sin(T*6)>0?TEXT(" |"):TEXT(""));
    Text(X+44.,Top+20.,Filter,15.,Q.IsEmpty()?Soft:Snow,Book,Left,U-92.);
    Bind(X,Top,U,42.,TEXT("F"));
    if(!Q.IsEmpty())
    {
        Text(X+U-18,Top+21.,TEXT("×"),20.,Snow,Heavy,Mid);
        Bind(X+U-36.,Top,36.,42.,TEXT("Clear"));
    }
    const int32 First=int32(N(Menu,TEXT("start")));
    const double Prev=Top+56.,Step=(H-281.)/8;
    Button(X,Prev,39.,35.,TEXT("‹"),TEXT("Left"));
    Button(X+U-39.,Prev,39.,35.,TEXT("›"),TEXT("Right"));
    Text(X+U*.5,Prev+17.,S(Menu,TEXT("group"))+FString::Printf(TEXT("    /    %d"),Count),15.,Ice,Heavy,Mid,U-110.);
    for(int32 Index=0;Index<Rows.Num();++Index)
    {
        const auto& Item=*Rows[Index]->AsObject();
        const auto Key=RowId(Index+First);
        const bool bChosen=Picked==Index+First,bLit=bChosen||Key==Hover;
        const double Y=Top+103.+Index*Step;
        const auto C=bLit?Ink:Snow;
        if(bLit)Rect(X,Y,U,Step-5.,bChosen?Lime:Ice);
        else Rect(X,Y+Step-5.,U,1.,Fade(Snow,.137f));
        Text(X+14.,Y+Step*.5-13.,S(Item,TEXT("head")),17.,C,Heavy,Left,U-103.);
        Text(X+14.,Y+Step*.5+10.,S(Item,TEXT("note")),13.,bLit?Sea:Soft,Book,Left,U-99.);
        Text(X+U-12.,Y+Step*.5-4.,S(Item,TEXT("tag")),16.5,bLit?Ink:Ice,Condensed,Right,70.);
        Bind(X,Y,U,Step,Key);
    }
    if(!Count)Text(X,244.,TEXT("未找到结果，换个路名试试。"),16.,Soft);
    if(Count>8)
    {
        const double Start=Top+103.;
        Rect(LeftEdge-13,Start,2.,Step*8.,Fade(Snow,.14f));
        Rect(LeftEdge-13,Start+First*Step*8./Count,2.,FMath::Max(9.,Step*64./Count),Lime);
    }
    Button(X,H-73.,112.,38.,TEXT("Esc  返回"),TEXT("Back"));
    Text(X+U,H-54.,TEXT("上下选择    左右分组"),14.,Soft,Book,Right,U-128.);
    Text(LeftEdge+31.,30.,Dest?S(*Dest,TEXT("title")):TEXT("在地图上选点"),21.,Snow,Heavy,Left,Width-539.);
    if(Dest)Text(LeftEdge+31.,54.,S(*Dest,TEXT("coords")),13.,Soft,Book,Left,Width-534.);
    Button(W-462,20.,147.,37.,TEXT("Space   全岛"),TEXT("Space"));
    Button(W-301,20.,150.,37.,TEXT("R   我的位置"),TEXT("R"));
    Button(W-135,20.,43.,37.,TEXT("−"),TEXT("Minus"));
    Button(W-78,20.,43.,37.,TEXT("+"),TEXT("Plus"));
    const double Scale=Size<.023?5000:Size<.053?2000:Size<.1?1000:Size<.26?500:Size<.53?200:Size<1.1?100:Size<2.45?50:25;
    const double X0=LeftEdge+24,Y0=H-108.,V=Scale*Size;
    Rect(X0-9.,Y0-29.,V+19.,39.,Fade(Ink,.75f));
    Line(P(X0,Y0),P(X0+V,Y0),1.8,Snow);
    Rect(X0,Y0-5,1.77,6.,Snow);Rect(X0+V-1.8,Y0-5,1.77,6.,Snow);
    Text(X0+V*.5,Y0-17,FString::Printf(TEXT("%d %s"),int(Scale>=1000?Scale/1000:Scale),Scale>=1000?TEXT("km"):TEXT("m")),12.,Snow,Condensed,Mid,V+13.);
    Text(W-21.,H-98.,TEXT("© OpenStreetMap contributors"),13.,Snow,Book,Right,270.,true);
    Text(X0,H-38.,TEXT("拖动平移     滚轮缩放      V  定位"),14.,Soft,Book,Left,Width-467.);
    if(Dest)
    {
        Text(W-408,H-39,S(*Dest,TEXT("mode"))+TEXT("   ")+S(*Dest,TEXT("d")),16.,Snow,Heavy,Right,139.);
        Button(W-382,H-60,168.,43.,B(Menu,TEXT("guiding"))?TEXT("E    取消导航"):TEXT("E    导航"),TEXT("E"));
        Button(W-199,H-60,168.,43.,TEXT("Enter    前往"),TEXT("Accept"),true);
    }
}
