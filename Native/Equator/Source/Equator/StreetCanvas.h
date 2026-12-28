#pragma once
#include "CoreMinimal.h"
#include "CanvasItem.h"
#include "Fonts/CompositeFont.h"
#include "Fonts/SlateFontInfo.h"
#include "IslandChart.h"
#include "Dom/JsonObject.h"

class AIsleDirector;
class UCanvas;

namespace EquatorUI
{
    using P=FVector2D;
    using Dye=FLinearColor;
    using J=FJsonObject;
    using List=TArray<TSharedPtr<FJsonValue>>;
    enum Face {Book,Heavy,Condensed,Italic,Wide};
    enum Anchor {Left,Mid,Right};
    inline Dye Hex(uint32 V,float A=1.f)
    {
        Dye C=Dye::FromSRGBColor(FColor(V>>16,(V>>8)&255,V&255));
        C.A=A;return C;
    }
    inline Dye Fade(Dye C,float Alpha){C.A*=Alpha;return C;}
    inline const Dye Snow=Hex(0xf5f8f2);
    inline const Dye Soft=Hex(0xb9ccd0);
    inline const Dye Sea=Hex(0x0b141a);
    inline const Dye Ink=Hex(0x050d12);
    inline const Dye Lime=Hex(0xcaff46);
    inline const Dye Ice=Hex(0x6cf3e2);
    inline const Dye Flare=Hex(0xff7246);
    inline const Dye Rose=Hex(0xff5361);
    inline P Dir(double Angle){return P(FMath::Sin(Angle),-FMath::Cos(Angle));}
    inline FString S(const J& O,const TCHAR* Field,const TCHAR* Default=TEXT(""))
    {
        FString T;
        if(O.TryGetStringField(Field,T))return T;
        return Default;
    }
    inline double N(const J& O,const TCHAR* Field,double Default=0.)
    {
        double D;return O.TryGetNumberField(Field,D)?D:Default;
    }
    inline bool B(const J& O,const TCHAR* Field)
    {
        bool V=false;O.TryGetBoolField(Field,V);return V;
    }
    inline const J* Child(const J& O,const TCHAR* Field)
    {
        const TSharedPtr<J>* Out=nullptr;
        return O.TryGetObjectField(Field,Out)?Out->Get():nullptr;
    }
    inline const List& Values(const J& O,const TCHAR* Field)
    {
        const List* V=nullptr;
        static const List Blank;
        return O.TryGetArrayField(Field,V)?*V:Blank;
    }
}

class FStreetCanvas
{
public:
    using P=EquatorUI::P;
    using Dye=EquatorUI::Dye;
    using J=EquatorUI::J;
    using Face=EquatorUI::Face;
    using Anchor=EquatorUI::Anchor;
    FStreetCanvas();
    void Paint(UCanvas* Canvas,AIsleDirector& World);
    FString Pick(P Pixel) const;
    FString Delta(P Pixels) const;
    FString Roll(P Pixel,bool ZoomIn) const;
    bool Ready() const {return Chart.Ready();}
private:
    struct FRegion { FBox2D Rect; FString Code; };
    UCanvas* Panel=nullptr;
    TStrongObjectPtr<UFont> RuntimeFont;
    TArray<TSharedPtr<FCompositeFont>> Fonts;
    FIslandChart Chart;
    TStrongObjectPtr<UTexture2D> Prologue;
    bool bTriedSplash=false;
    void ReadSplash();
    TArray<FRegion> Zones;
    double W=1440,H=810,K=1,T=0;
    double Magnify=0;
    P Pointer{};
    bool bPointer=false;
    int32 LastShot=0;
    double ShotAt=-90.;
    FString FocusPage;
    double LastFocus=0.;
    TOptional<FChartView> Viewport;
    FString Hover;
    void Text(double X,double Y,const FString& Value,double Size,Dye Colour,
              Face Font=EquatorUI::Book,Anchor Align=EquatorUI::Left,double Width=0,bool bShadow=false) const;
    P Dim(const FString& Value,double Size,Face Font) const;
    FSlateFontInfo FaceInfo(double Size,Face Font) const;
    void Rect(double X,double Y,double U,double V,Dye C) const;
    void Polygon(const TArray<P>& V,Dye C) const;
    void Shape(const TArray<FCanvasUVTri>& Tris) const;
    void Line(P A,P B,double Weight,Dye C) const;
    void Gradient(double X,double Y,double Width,double Height,Dye From,Dye To,bool Vertical=false) const;
    void Arc(P Centre,double R,double Start,double End,double Width,Dye C) const;
    void Disc(P Centre,double R,Dye C,int32 Count=32) const;
    void Star(P Centre,double R,Dye C) const;
    void Arrow(P Centre,double Heading,double R,Dye C) const;
    void Legend(P Centre,const FString& Key,Dye C) const;
    void Logo(P At,double Size,Dye Colour) const;
    void Bind(double X,double Y,double Width,double Height,const FString& Key);
    void Scorecard(const J& Card);
    void Pilot(AIsleDirector& World,const J& Meta,const J& HUD);
    void Radar(const J& HUD,const FString& Mode);
    void Tracks(const J& HUD,const FChartView& Map,bool bLarge);
    void Instruments(const J& HUD,const FString& Mode);
    void Boot(AIsleDirector& World,float Alpha=1.f);
    void Button(double X,double Y,double U,double V,const FString& Name,const FString& Key,bool bSelected=false);
    int32 Wrap(double X,double Y,double U,const FString& Value,double Size,Dye Color,double Spacing);
    void Start(const J& Menu,const J& HUD);
    void Browse(const J& Menu,const J& HUD);
    void Pause(const J& Menu,const J& HUD);
    void Shoot(const J& Menu,const J& HUD);
    void Screen(AIsleDirector& World,const J& Meta,const J& HUD,const J& Menu);
};
