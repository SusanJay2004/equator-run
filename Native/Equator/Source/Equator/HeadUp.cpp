#include "StreetCanvas.h"
#include "IsleDirector.h"
#include "SimLink.h"
#include "CastMember.h"
#include "IsleAtlas.h"
#include "Engine/Canvas.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "TextureResource.h"
#include "GameFramework/PlayerController.h"

using namespace EquatorUI;

void FStreetCanvas::Tracks(const J& HUD,const FChartView& Map,bool bLarge)
{
    const P Spot(N(HUD,TEXT("x")),N(HUD,TEXT("z")));
    if(const auto* Guide=Child(HUD,TEXT("nav")))
    {
        const auto& Path=Values(*Guide,TEXT("path"));
        auto Prev=Map.Project(Spot);
        for(int32 I=0;I+1<Path.Num();I+=2)
        {
            const auto Next=Map.Project(P(Path[I]->AsNumber(),Path[I+1]->AsNumber()));
            P A=Prev,End=Next;
            if(Map.Crop(A,End,2.*K))
            {
                Line(A/K,End/K,bLarge?7.:5.5,Fade(Sea,.81f));
                Line(A/K,End/K,bLarge?4.2:3.3,Lime);
                Disc(End/K,bLarge?2.1:1.65,Lime,9);
            }
            Prev=Next;
        }
        const auto Mark=Map.Project(P(N(*Guide,TEXT("x")),N(*Guide,TEXT("z"))));
        if(!bLarge || Map.Contains(Mark,9.*K))
        {
            const auto Dot=Map.Clamp(Mark,5.*K)/K;
            Disc(Dot,8.5,Ink); Disc(Dot,6.3,Lime); Disc(Dot,2.94,Ink);
        }
    }
    const auto& Marks=Values(HUD,TEXT("marks"));
    for(int I=0;I+2<Marks.Num();I+=3)
    {
        const int Kind=int(Marks[I+2]->AsNumber());
        const P Mark=Map.Project(P(Marks[I]->AsNumber(),Marks[I+1]->AsNumber()));
        if(!Map.Contains(Mark,K*4.) && (bLarge || Kind==2))continue;
        const auto Dot=Map.Clamp(Mark,K*4.)/K;
        if(Kind==1)
        {
            const auto Siren=FMath::Sin(T*12.+I)>0?Rose:Hex(0x5f92ff);
            Disc(Dot,7.,Fade(Siren,.44f),12);
            Disc(Dot,4.,Snow,12);
            Disc(Dot,3.1,Siren,12);
        }
        else if(Kind==2)
        {
            Polygon({Dot+P(0,-5),Dot+P(5,0),Dot+P(0,5),Dot-P(5,0)},Ice);
            Disc(Dot,1.9,Sea,8);
        }
        else if (Kind==4)
        {
            Disc(Dot,7.,Fade(Ice,.24f),12);
            Disc(Dot,4.6,Sea,12);
            Disc(Dot,3.2,Ice,12);
        }
        else {Disc(Dot,5.,Sea);Disc(Dot,3.6,Flare);}
    }
    const auto Place=Map.Project(Spot);
    if(Map.Contains(Place,6.*K))
    {
        const auto At=Place/K;
        const double Cam=N(HUD,TEXT("heading"))-FMath::Atan2(Map.Sin,Map.Cos);
        const double Angle=N(HUD,TEXT("yaw"))-FMath::Atan2(Map.Sin,Map.Cos);
        if(!bLarge)
        {
            TArray<FCanvasUVTri> Triangles;
            for(int I=0;I<21;++I)
            {
                FCanvasUVTri Tri;
                Tri.V0_Pos=Place;
                Tri.V1_Pos=Place+Dir(Cam-.66+I*.063)*(K*59.);
                Tri.V2_Pos=Place+Dir(Cam-.66+(I+1)*.063)*(K*59.);
                Tri.V0_UV=Tri.V1_UV=Tri.V2_UV=P::ZeroVector;
                Tri.V0_Color=Fade(Ice,.51f);
                Tri.V1_Color=Tri.V2_Color=Fade(Ice,.0f);
                Triangles.Add(Tri);
            }
            Shape(Triangles);
        }
        Arrow(At,Angle,11.,Ink);
        Arrow(At,Angle,8.4,Snow);
    }
}

void FStreetCanvas::Radar(const J& HUD,const FString& Mode)
{
    const bool Foot=Mode==TEXT("foot"), Air=Mode==TEXT("heli")||Mode==TEXT("plane")||Mode==TEXT("boat");
    const double R=82.,Yaw=N(HUD,TEXT("heading"));
    const double Speed=N(HUD,TEXT("speed"));
    const double Zoom=(Air?.31:Foot?1.31:.714)/(1.+FMath::Clamp((Speed-40.)*.003,0.,.62));
    Magnify=Magnify>0.?FMath::Lerp(Magnify,Zoom,.108):Zoom;
    const P C(118.,H-122.);
    const auto At=P(N(HUD,TEXT("x")),N(HUD,TEXT("z")))+Dir(Yaw)*(10./Magnify);
    FChartView V(At,C*K,P(R,R)*K,Magnify*K,Yaw,true);
    Disc(C,R+3,Fade(Ink,.917f),72);
    Chart.Draw(Panel,V,.954f);
    Tracks(HUD,V,false);
    const float Heat=float(N(HUD,TEXT("heat")));
    const auto Pulse=FMath::Sin(T*8.)>0.?Rose:Hex(0x589fff);
    Arc(C,R+.4,0.,UE_DOUBLE_TWO_PI,1.36,Heat>0.?Pulse:Fade(Snow,.48f));
    Arc(C,R+2.,-.296,.296,2.,Heat>0.?Pulse:Lime);
    Arrow(C+P(0,-R+4.),UE_DOUBLE_PI,3.81,Heat>0.?Pulse:Lime);
    const P North=C+Dir(-Yaw)*(R-10.5);
    Disc(North,8.,Fade(Sea,.9f),18);
    Text(North.X,North.Y,TEXT("N"),13.,Snow,Wide,Mid);
    for(int I=1;I<12;++I)
    {
        const auto D=Dir(UE_DOUBLE_PI*I/6.-Yaw);
        Line(C+D*(R-1.),C+D*(R-(I%3?4.:7.)),1.12,Fade(Snow,.575f));
    }
    const FString Name=S(HUD,TEXT("road"));
    const double X=209.,Y=H-67.;
    Gradient(X-17.,Y-26.,257.,51.,Fade(Ink,.653f),Fade(Ink,0.f));
    Text(X,Y-11.,S(HUD,TEXT("bearing"))+TEXT("    /    SINGAPORE"),11.,Ice,Heavy,Left,198.,true);
    Text(X,Y+9.,Name,17.5,Snow,Heavy,Left,227.,true);
    Text(36,H-17.,TEXT("© OpenStreetMap contributors"),11.,Fade(Snow,.89f),Book,Left,203.,true);
}

void FStreetCanvas::Instruments(const J& HUD,const FString& Mode)
{
    if(Mode==TEXT("foot"))
    {
        if(!B(HUD,TEXT("armed")))return;
        const P At(W*.5,H*.5);
        const bool bAim=B(HUD,TEXT("aim"));
        const double Gap=bAim?4.7:9.6;
        for(int Jx=0;Jx<4;Jx++)
        {
            const P D=Dir(Jx*UE_DOUBLE_HALF_PI);
            Line(At+Gap*D,At+(Gap+6)*D,2.83,Fade(Ink,.74f));
            Line(At+Gap*D,At+(Gap+5.6)*D,1.25,Snow);
        }
        Disc(At,1.63,Lime,10);
        Gradient(W-278,H-100,278.,75.,Fade(Ink,0.f),Fade(Ink,.66f));
        const bool bRotary=B(HUD,TEXT("rotary"));
        Text(W-43,H-74,bRotary?TEXT("加特林"):TEXT("AK-47"),24.,Snow,bRotary?Heavy:Italic,Right,180.,true);
        Text(W-43,H-48,bRotary?TEXT("5  AK-47      Q  收起"):TEXT("6  加特林      Q  收起"),13.,Ice,Heavy,Right,205.,true);
        if(bRotary)Line(P(W-170,H-29),P(W-170+127*N(HUD,TEXT("spin")),H-29),2.5,Lime);
        return;
    }
    const auto Boost=B(HUD,TEXT("boosting"));
    const double Speed=N(HUD,TEXT("speed"));
    const float Condition=float(N(HUD,TEXT("hp")));
    const double RPM=N(HUD,TEXT("rpm")),Energy=FMath::Clamp(N(HUD,TEXT("boost"))/100.,0.,1.);
    const P At(W-136.,H-111.);
    Gradient(W-365,H-209.,365.,209.,Fade(Ink,0.f),Fade(Ink,.62f));
    const double X=W-248.,Y=H-66.;
    const Dye Active=Boost?Ice:Snow;
    const FString Value=FString::Printf(TEXT("%03d"),FMath::RoundToInt32(Speed));
    Text(At.X-12.,At.Y-7.,Value,76.,Active,Italic,Mid,143.,true);
    Text(At.X+56.,At.Y-7.,TEXT("KM/H"),16.,Active,Condensed,Left,56.,true);
    const double Gx=X+13.;
    Polygon({P(Gx-12,At.Y-18),P(Gx+18,At.Y-18),P(Gx+12,At.Y+9),P(Gx-18,At.Y+9)},Boost?Ice:Lime);
    Text(Gx,At.Y-5.,S(HUD,TEXT("gear")),23.,Ink,Italic,Mid);
    for(int I=0;I<33;I++)
    {
        const double U=I*6.42+X,V=Y-5.;
        const bool Red=I>=26;
        const double Bar=I%4?6.:10.;
        const Dye C=I<=RPM*32.?(Red?Flare:Active):Fade(Red?Flare:Snow,.271f);
        Polygon({P(U,V),P(U+4.55,V),P(U+4.55+Bar*.257,V-Bar),P(U+Bar*.257,V-Bar)},C);
    }
    Rect(X,Y,210.,2.77,Fade(Ink,.87f)); Rect(X,Y,Energy*210.,2.77,Boost?Snow:Ice);
    Text(X,Y+18.,S(HUD,TEXT("vehicle")).ToUpper(),17.5,Snow,Condensed,Left,148.,true);
    const FString Info=(Mode==TEXT("heli")||Mode==TEXT("plane"))?FString::Printf(TEXT("%.0f M"),N(HUD,TEXT("height"))):FString::Printf(TEXT("%.0f%%"),Condition);
    Text(X+210.,Y+18.,Info,16.,Condition<40?Rose:Soft,Condensed,Right,57.,true);
}


void FStreetCanvas::Pilot(AIsleDirector& World,const J& Meta,const J& HUD)
{
    const auto* Room=Child(Meta,TEXT("room"));
    if(!World.Guests.IsEmpty() && !Room)
    {
        constexpr uint32 Colors[]={0xff885f,0x5cefc8,0xd5a4ff,0x66c6ff,0xffce62,0xfa95b6,0xbcf270,0xe0eafd};
        TArray<FBox2D,TInlineAllocator<8>> Occupied;
        auto* PC=World.GetWorld()->GetFirstPlayerController();
        for(const auto& It:Values(Meta,TEXT("party")))
        {
            const auto& Item=*It->AsObject();
            if(S(Item,TEXT("name")).IsEmpty())continue;
            const int Id=int(N(Item,TEXT("id")));
            if(!PC||!World.Guests.IsValidIndex(Id)||Id>=8||!World.Guests[Id])continue;
            const auto Place=World.Guests[Id]->GetActorLocation();
            const double D=FVector::Dist(Place,World.Target);
            if (D>13100.) continue;
            P Anchor;
            if(!PC->ProjectWorldLocationToScreen(Place+FVector(0,0,N(Item,TEXT("y"))),Anchor,true))continue;
            Anchor/=K;
            if (Anchor.X<65.||Anchor.Y<51.||Anchor.X>W-65.||Anchor.Y>H-23.) continue;
            const FString Tag=(B(Item,TEXT("wave"))?TEXT("你好   "):TEXT(""))+S(Item,TEXT("name"));
            const double U=Dim(Tag,14.,Heavy).X+32.;
            const P Original=Anchor;
            for(int Try=0;Try<4;++Try)
            {
                const FBox2D Area(Anchor+P(-U*.5,-26.),Anchor+P(U*.5,1.));
                if(!Occupied.ContainsByPredicate([&](const FBox2D& Box){return Box.Intersect(Area);}))
                {
                    Occupied.Add(Area);
                    break;
                }
                Anchor.Y-=29.;
            }
            const auto Color=Hex(Colors[Id]);
            Line(Original,Anchor-P(0,3.),1.6,Color);
            Rect(Anchor.X-U*.5,Anchor.Y-26.,U,24.,Fade(Ink,.78f));
            Disc(Anchor+P(10-U*.5,-14.),3.4,Color,12);
            Text(Anchor.X+5.,Anchor.Y-14.,Tag,14.,Snow,Heavy,Mid);
        }
    }
    if(const auto* Card=Child(HUD,TEXT("scorecard")))Scorecard(*Card);
    const auto* Nav=Child(HUD,TEXT("nav"));
    const auto* Task=Child(HUD,TEXT("task"));
    const FString Mode=S(Meta,TEXT("mode"));
    const bool Armed=B(HUD,TEXT("armed"));
    const double Money=N(HUD,TEXT("cash"));
    const int Heat=FMath::Clamp(int(N(HUD,TEXT("heat"))),0,5);
    const double R=W-38;
    Gradient(W-349.,0.,349.,Heat?154.:115.,Fade(Ink,0.f),Fade(Ink,.61f));
    Text(R,41.,S(HUD,TEXT("time")),32,Snow,Condensed,Right,86,true);
    Text(R-72.,38.,S(HUD,TEXT("climate")),15.,Snow,Heavy,Right,145,true);
    Text(R,67.,S(HUD,TEXT("zone"))+TEXT("   /   ")+S(HUD,TEXT("origin")),11.6,Ice,Book,Right,190.,true);
    if(Heat>0)
    {
        const Dye C=FMath::Sin(T*8.)>0?Rose:Hex(0x7fbcff);
        for(int I=0;I<5;I++)
        {
            const P Centre(R-122.+I*28.,95.);
            Star(Centre,13.,Fade(Ink,.69f));
            Star(Centre,10.7,I<Heat?C:Fade(Soft,.46f));
        }
    }
    else if(Money>0)
        Text(R,91.,FString::Printf(TEXT("S$   %.0f"),Money),17.,Snow,Condensed,Right,188.,true);
    if(Room)
    {
        const auto Level=int(N(*Room,TEXT("floor")));
        const auto Name=S(*Room,TEXT("title"));
        const auto Desc=S(*Room,TEXT("label"))+FString::Printf(TEXT("     /     L%02d"),Level);
        Gradient(0,0,439,122,Fade(Ink,.855f),Fade(Ink,0.f));
        Rect(39,33,3,54,Lime);
        Text(55,42,Desc,12.,Ice,Heavy,Left,324,true);
        Text(54,71,Name,25.,Snow,Heavy,Left,332,true);
        Gradient(0,H-92.,305.,92.,Fade(Sea,.66f),Fade(Sea,0.f));
        Legend(P(55,H-48),TEXT("Esc"),Snow);
        Text(80,H-48.,TEXT("回街上"),14.,Snow,Heavy,Left,90.,true);
        Legend(P(159,H-48),TEXT("V"),Snow);
        Text(179,H-48.,B(*Room,TEXT("inside"))?TEXT("肩后视角"):TEXT("第一人称"),14.,Snow,Heavy,Left,88.,true);
    }
    else
    {
        if(!B(HUD,TEXT("quietRadar"))) Radar(HUD,Mode);
        else Text(36,H-17.,TEXT("© OpenStreetMap contributors"),11.,Fade(Snow,.86f),Book,Left,203.,true);
        Instruments(HUD,Mode);
        if(Nav)
        {
            const double X=34.,Y=H-280.;
            Gradient(X-8,Y-5,274,64,Fade(Ink,.91f),Fade(Ink,.11f));
            Disc(P(X+23,Y+26),19,Lime);
            Arrow(P(X+23,Y+26),N(*Nav,TEXT("turn")),10.,Ink);
            Text(X+56,Y+13,S(*Nav,TEXT("desc")),18.,Snow,Heavy,Left,193.,true);
            Text(X+56,Y+37,S(*Nav,TEXT("sub")),13.,Ice,Book,Left,193.,true);
            const double Angle=FMath::UnwindRadians(N(*Nav,TEXT("angle")));
            const double F=W*(.5+.29*FMath::Clamp(Angle/1.07,-1.,1.));
            const P Marker(F,94.);
            Disc(Marker,14.,Fade(Ink,.86f),24);
            Arrow(Marker,Angle,8.6,Lime);
            Text(F,68.,S(*Nav,TEXT("distance")),17.,Lime,Condensed,Mid,120.,true);
        }
    }
    if(Task&&!S(*Task,TEXT("header")).IsEmpty())
    {
        const Dye C=Heat?Rose:Lime;
        Gradient(0,19.,497.,108.,Fade(Ink,.84f),Fade(Ink,0.f));
        Rect(38.,33.,3.,77.,C);
        Text(55,40,S(*Task,TEXT("header")),13.,C,Heavy,Left,350,true);
        Text(54,68,S(*Task,TEXT("label")),21.,Snow,Heavy,Left,392,true);
        Text(54,96,S(*Task,TEXT("detail")),13.5,Soft,Book,Left,398,true);
        const double Meter=N(*Task,TEXT("meter"),-1.);
        if(Meter>=0.)
        {
            Rect(55,115,274.,3.,Fade(Snow,.27f));
            Rect(55,115,274.*FMath::Clamp(Meter,0.,1.),3.,C);
        }
    }
    const FString Use=S(HUD,TEXT("use"));
    if(!Use.IsEmpty()&&!Armed)
    {
        const FString HotKey=S(HUD,TEXT("key"));
        const double Pad=HotKey.IsEmpty()?17.:HotKey.Len()>2?69.:49.;
        const double Len=FMath::Min(420.,Dim(Use,15.,Heavy).X)+Pad+20.;
        const double X=W*.5-Len*.5,Y=H-113.;
        Polygon({P(X,Y-21),P(X+Len,Y-21),P(X+Len,Y+13),P(X+Len-8,Y+21),P(X,Y+21)},Fade(Ink,.866f));
        if(HotKey.Len()>2)Text(X+30.,Y,HotKey,14.,Lime,Heavy,Mid,50.);
        else if(!HotKey.IsEmpty())Legend(P(X+26.,Y),HotKey,Lime);
        Text(X+Pad,Y,Use,15.,Snow,Heavy,Left,Len-Pad-9.);
    }
    FString Hint=S(HUD,TEXT("hint"));
    if(Hint.IsEmpty()&&Task) Hint=S(*Task,TEXT("body"));
    if(!Hint.IsEmpty())
    {
        const double L=FMath::Min(W-679.,Dim(Hint,16.,Heavy).X)+37.;
        Rect(W*.5-L*.5,H-75.,L,39.,Fade(Ink,.85f));
        Text(W*.5,H-56.,Hint,16.,Snow,Heavy,Mid,L-20.);
    }
    else if(!Room&&!Armed&&!Nav&&N(Meta,TEXT("elapsed"))<20.)
    {
        Text(W*.5,H-30.,TEXT("M  地图       C  角色       G  车库       T  天气       Tab  菜单       /  操作"),13.,Snow,Heavy,Mid,W-743.,true);
    }
    if(World.bCounter)
    {
        const double Ms=World.GetWorld()->GetDeltaSeconds()*1000.;
        Text(37.,H-309.,FString::Printf(TEXT("%.0f FPS   %.1f MS"),1000./FMath::Max(1.,Ms),Ms),17.,Snow,Condensed,Left,167.,true);
    }
}

void FStreetCanvas::ReadSplash()
{
    // Identical image on the Windows bootstrap and on the game canvas.
    // Accept only the known, uncompressed 24-bit asset from launchArt.
    bTriedSplash=true;
    constexpr int32 U=1152,V=648;
    TArray<uint8> File,Pixels;
    if(!FFileHelper::LoadFileToArray(File,*(FPaths::ProjectContentDir()/TEXT("Splash/Splash.bmp"))) ||
       File.Num()!=54+3*U*V || File[0]!='B' || File[1]!='M' || File[28]!=24 || File[30]!=0)return;
    auto Field=[&](int32 Offset){
        int32 Value=0;
        FMemory::Memcpy(&Value,File.GetData()+Offset,4);
        return Value;
    };
    if(Field(10)!=54 || Field(18)!=U || Field(22)!=V || Field(30)!=0)return;
    Pixels.SetNumUninitialized(U*V*4);
    for(int32 I=0;I<V;I++)
    {
        const uint8* Src=File.GetData()+54+3*U*(V-I-1);
        uint8* Dest=Pixels.GetData()+I*U*4;
        for(int32 JX=0;JX<U;JX++,Src+=3,Dest+=4)
        {
            Dest[0]=Src[0]; Dest[1]=Src[1]; Dest[2]=Src[2]; Dest[3]=255;
        }
    }
    auto* Card=UTexture2D::CreateTransient(U,V,PF_B8G8R8A8,NAME_None,MakeArrayView(Pixels));
    if(!Card)return;
    Card->SRGB=true;
    Card->NeverStream=true;
    Card->AddressX=Card->AddressY=TA_Clamp;
    Card->Filter=TF_Bilinear;
    Card->UpdateResource();
    Prologue.Reset(Card);
}

void FStreetCanvas::Boot(AIsleDirector& World,float Alpha)
{
    if(!bTriedSplash) ReadSplash();
    const double Size=FMath::Min(W/1152.,H/648.);
    const P Corner((W-1152.*Size)*.5,(H-648.*Size)*.5);
    auto At=[&](double X,double Y){return Corner+P(X,Y)*Size;};
    const auto& Arrival=World.Arrival;
    if(Prologue && Prologue->GetResource())
    {
        if(Corner.Y>.001)
        {
            Rect(0.,0.,W,Corner.Y,Fade(Ink,Alpha));
            Rect(0.,H-Corner.Y,W,Corner.Y,Fade(Ink,Alpha));
        }
        if(Corner.X>.001)
        {
            Rect(0.,0.,Corner.X,H,Fade(Ink,Alpha));
            Rect(W-Corner.X,0.,Corner.X,H,Fade(Ink,Alpha));
        }
        FCanvasTileItem Tile(Corner*K,Prologue->GetResource(),P(1152.,648.)*(K*Size),Dye(1.f,1.f,1.f,Alpha));
        Tile.BlendMode=SE_BLEND_Translucent;
        Panel->DrawItem(Tile);
        const P Bay=At(894.8,395.4);
        const double Pulse=FMath::Frac(T*.741);
        Arc(Bay,(16.+Pulse*109.)*Size,0.,2.*UE_DOUBLE_PI,1.41,Fade(Lime,float((1.-Pulse)*.651)*Alpha));
        Arc(Bay,99.*Size,T*.841,T*.841+.385,1.31,Fade(Ice,Alpha));
    }
    else
    {
        Rect(0,0,W,H,Fade(Ink,Alpha));
        Logo(At(126,275),88.*Size,Fade(Lime,Alpha));
        Text(At(201,257).X,At(201,257).Y,TEXT("EQUATOR  RUN      /      2070"),27.*Size,Fade(Snow,Alpha),Condensed);
    }
    const P Info=At(71.,478.);
    if(World.Problem.IsEmpty())
    {
        const int32 Total=Arrival.Total;
        FString Label=Arrival.First()?TEXT("正在载入新加坡"):TEXT("正在前往目的地");
        if(!Arrival.First() && World.Current && World.Current->Data)
        {
            if(const auto* Data=Child(*World.Current->Data,TEXT("hud")))
            {
                const FString District=S(*Data,TEXT("zone"));
                if(!District.IsEmpty())Label=FString(TEXT("正在前往  "))+District;
            }
        }
        Text(Info.X,Info.Y,Label,15.*Size,Fade(Snow,Alpha),Book,Left,217.*Size);
        const P Track=At(71.,509.);
        Rect(Track.X,Track.Y,316.*Size,2.5,Fade(Soft,.21f*Alpha));
        if(Total>0)
        {
            const auto Count=FString::Printf(TEXT("%d  /  %d"),Arrival.Current,Total);
            Text(Track.X+316.*Size,Info.Y-1.,Count,18.*Size,Fade(Ice,Alpha),Condensed,Right);
            Rect(Track.X,Track.Y,316.*Arrival.Fraction()*Size,2.5,Fade(Ice,Alpha));
        }
        else
        {
            const double Start=129.*(1.+FMath::Sin(4.13*T));
            Rect(Track.X+Start*Size,Track.Y,58.*Size,2.5,Fade(Ice,Alpha));
        }
    }
    else
    {
        Rect(0.,Info.Y-19.,W,83.*Size,Fade(Ink,.89f));
        Text(Info.X,Info.Y,TEXT("加载失败，请检查游戏文件是否齐全　Esc 退出"),17.*Size,Flare,Book);
        Text(Info.X,Info.Y+26.*Size,World.Problem.Left(115),15.*Size,Soft,Book,Left,W-171);
    }
}


void FStreetCanvas::Scorecard(const J& Card)
{
    const auto Type=S(Card,TEXT("type"));
    if (Type==TEXT("rain"))
    {
        const double X=57.,Base=H-167.,Run=FMath::Clamp(H-357.,165.,422.);
        const TCHAR* Key[]={TEXT("D"),TEXT("F"),TEXT("J"),TEXT("K")};
        const uint32 Fills[]={0x38e8fe,0x81f3a0,0xffd36c,0xff6f9e};
        const auto& Blips=Values(Card,TEXT("blips"));
        Gradient(X-12.,Base-Run-37.,286.,Run+104.,Fade(Ink,0.f),Fade(Ink,.89f),true);
        for(int I=0;I<4;++I)
        {
            const double U=X+I*66.;
            const Dye Tone=Hex(Fills[I]);
            const float Strike=Blips.IsValidIndex(I)?float(Blips[I]->AsNumber()):0.f;
            Gradient(U,Base-Run-19.,62.,Run+71.,Fade(Tone,.02f),Fade(Tone,.13f+Strike*.55f),true);
            Rect(U,Base-3.,62.,6.,Tone);
            Text(U+31.,Base+28.,Key[I],22.,Snow,Condensed,Mid,0,true);
        }
        for(const auto& Value:Values(Card,TEXT("notes")))
        {
            const auto& Entry=Value->AsArray();
            if(Entry.Num()!=2)continue;
            const auto Lane=FMath::Clamp(int(Entry[0]->AsNumber()),0,3);
            const double U=X+Lane*66.+31.,Y=Base-Run*Entry[1]->AsNumber()/1.8;
            const Dye Colour=Hex(Fills[Lane]);
            Disc(P(U,Y),17.,Ink,18);
            Disc(P(U,Y),14.,Colour);
            Disc(P(U-2.4,Y-3.5),6.2,Snow,16);
            Line(P(U-22.,Y),P(U+22.,Y),3.,Colour);
        }
        const auto Combo=N(Card,TEXT("score"));
        if(Combo>1.)Text(X+129.,Base-Run-39.,FString::Printf(TEXT("%.0f   COMBO"),Combo),20.,Snow,Condensed,Mid,205.,true);
        const auto Tag=S(Card,TEXT("text"));
        Text(X+129.,Base-Run-11.,Tag,23.,Tag==TEXT("MISS")?Rose:Lime,Heavy,Mid,239.,true);
    }
    if (Type==TEXT("picture"))
    {
        const double X=W*.5,Y=H-116.;
        const double Aim=N(Card,TEXT("aim")),Goal=N(Card,TEXT("goal"));
        const double Slack=N(Card,TEXT("slack")),Seconds=N(Card,TEXT("seconds")),Hold=N(Card,TEXT("wait"));
        const bool Ready=B(Card,TEXT("ready"));
        const double Size=FMath::Min(198.,W*.189);
        const auto C=Ready?Lime:Hex(0xffbe62);
        const auto Action=S(Card,TEXT("action"))+TEXT("  ")+S(Card,TEXT("key"));
        Rect(X-Size-25.,Y-56.,Size*2.+50.,80.,Fade(Sea,.85f));
        Text(X-Size,Y-34.,S(Card,TEXT("cue")),17.,Snow,Heavy);
        Text(X,Y-34.,Action,15.,C,Heavy,Mid);
        Text(X+Size,Y-34.,FString::Printf(TEXT("%.2f s"),FMath::Max(0.,Seconds)),18.,Ice,Condensed,Right);
        Rect(X-Size,Y-1.5,Size*2.,3.,Fade(Snow,.43f));
        const double Target=FMath::Max(-1.,Goal-Slack),End=FMath::Min(1.,Goal+Slack);
        Rect(X+Size*Target,Y-8.,Size*(End-Target),16.,Fade(C,.52f));
        Rect(X+Size*Goal-1.,Y-9.,2.,18.,C);
        Disc(P(X+Size*Aim,Y),9.,Snow);
        Disc(P(X+Size*Aim,Y),5.,Ink);
        const double Fraction=Hold>0?N(Card,TEXT("held")):1.-Seconds/2.;
        Rect(X-Size-25.,Y+22.,(Size*2.+50.)*FMath::Clamp(Fraction,0.,1.),3.,C);
    }
    if (Type==TEXT("quay"))
    {
        const auto& Colours=Values(Card,TEXT("colors"));
        const auto A=int(N(Card,TEXT("a"))),BIndex=int(N(Card,TEXT("b")));
        const auto Cue=int(N(Card,TEXT("cue")));
        if(Colours.Num()!=9||!Colours.IsValidIndex(A)||!Colours.IsValidIndex(BIndex))return;
        const double X=W*.5-265.,Y=H-155.;
        const auto Tone=[&](int I){return Hex(uint32(Colours[I]->AsNumber()));};
        Rect(X-23.,Y-39.,576.,100.,Fade(Ink,.87f));
        Text(X+4.,Y-16.,TEXT("A"),17.,Tone(A),Condensed,Mid);
        Text(X+526.,Y-16.,TEXT("D"),17.,Tone(BIndex),Condensed,Mid);
        Rect(X+34.,Y-18.,462.,3.,Fade(Soft,.47f));
        const double Slider=N(Card,TEXT("slider"))/16.;
        Rect(X+34.,Y-18.,Slider*462.,3.,Tone(A));
        Rect(X+34.+Slider*462.,Y-18.,(1.-Slider)*462.,3.,Tone(BIndex));
        Rect(X+30.+Slider*462.,Y-28.,8.,23.,Snow);
        for(int I=0;I<9;++I)
        {
            const double U=X+5.+59.*I;
            const Dye DyeI=Tone(I);
            Rect(U,Y,48.,31.,Fade(DyeI,Cue==I?1.f:I==A||I==BIndex?.57f:.20f));
            Text(U+24.,Y+15.,FString::FromInt(I+1),18.,Cue==I?Ink:Snow,Condensed,Mid);
            if(I==A||I==BIndex)Rect(U,Y+29.,48.,2.,DyeI);
        }
        for(int I=0;I<16;++I)
        {
            const bool Hit=int(N(Card,TEXT("phase")))==I;
            Rect(X+5.+32.8*I,Y+45.,27.,Hit?7.:3.,Hit?Snow:I<8?Soft:B(Card,TEXT("bonus"))?Lime:Ice);
        }
    }
}
