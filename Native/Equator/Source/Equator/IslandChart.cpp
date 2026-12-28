#include "IslandChart.h"
#include "Equator.h"
#include "CanvasItem.h"
#include "Engine/Canvas.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/Compression.h"

FChartView::FChartView(const FVector2D& At,const FVector2D& Screen,const FVector2D& Radius,double PixelsPerMetre,double Yaw,bool Round)
 : Centre(At),Pin(Screen),Half(Radius),Scale(PixelsPerMetre),Cos(FMath::Cos(Yaw)),Sin(FMath::Sin(Yaw)),bCircle(Round) {}

FVector2D FChartView::Project(const FVector2D& Point) const
{
    const auto D=(Point-Centre)*Scale;
    return Pin+FVector2D(D.X*Cos+D.Y*Sin,D.Y*Cos-D.X*Sin);
}
FVector2D FChartView::World(const FVector2D& Pixel) const
{
    const auto D=(Pixel-Pin)/Scale;
    return Centre+FVector2D(D.X*Cos-D.Y*Sin,D.Y*Cos+D.X*Sin);
}
bool FChartView::Contains(const FVector2D& Pixel,double Margin) const
{
    const auto D=Pixel-Pin;
    if(bCircle) return D.SizeSquared()<=FMath::Square(Half.X-Margin);
    return FMath::Abs(D.X)<=Half.X-Margin && FMath::Abs(D.Y)<=Half.Y-Margin;
}
FVector2D FChartView::Clamp(const FVector2D& Pixel,double Margin) const
{
    const auto D=Pixel-Pin;
    const double Factor=bCircle?D.Size()/(Half.X-Margin):
        FMath::Max(FMath::Abs(D.X)/(Half.X-Margin),FMath::Abs(D.Y)/(Half.Y-Margin));
    return Pin+D/FMath::Max(1.,Factor);
}

bool FChartView::Crop(FVector2D& A,FVector2D& B,double Margin) const
{
    const auto O=A-Pin,V=B-A;
    if(V.SizeSquared()<1.e-10) return false;
    double T=0.,U=1.;
    if(bCircle)
    {
        const double L=V.SizeSquared(),D=O|V;
        const double Disc=D*D-L*(O.SizeSquared()-FMath::Square(Half.X-Margin));
        if(Disc<=0.) return false;
        const double S=FMath::Sqrt(Disc);
        T=FMath::Max(0.,(-D-S)/L);
        U=FMath::Min(1.,(-D+S)/L);
    }
    else
    {
        for(int K=0;K<2;K++)
        {
            const double Range=Half[K]-Margin;
            if(FMath::Abs(V[K])<1.e-6)
            {
                if(FMath::Abs(O[K])>Range) return false;
                continue;
            }
            const double X=(-Range-O[K])/V[K],Y=(Range-O[K])/V[K];
            T=FMath::Max(T,FMath::Min(X,Y));
            U=FMath::Min(U,FMath::Max(X,Y));
        }
    }
    if(T>=U) return false;
    B=A+U*V;
    A+=T*V;
    return true;
}

namespace
{
constexpr int32 ChartSide=1024;
constexpr int32 ChartBytes=ChartSide*ChartSide*4;
constexpr double ChartSpan[5]={512.,1024.,4096.,16384.,65536.};
const FVector2D ChartOrigin(-28672.,-21504.);
const FIntVector Overview(0,0,4);

TArray<uint8> LoadChart(const FString& File)
{
    TArray<uint8> Packet,Data;
    if(!FFileHelper::LoadFileToArray(Packet,*File) || Packet.IsEmpty() || Packet.Num()>ChartBytes*2) return Data;
    Data.SetNumUninitialized(ChartBytes);
    if(!FCompression::UncompressMemory(NAME_Zlib,Data.GetData(),Data.Num(),Packet.GetData(),Packet.Num())) return {};
    return Data;
}

using FBorder=TArray<FVector2D,TInlineAllocator<76>>;

void Trim(FBorder& Polygon,const FVector2D& At,double Size)
{
    FBorder Next;
    for(int I=0;I<4 && Polygon.Num()>=3;I++)
    {
        const int Axis=I/2;
        const double Edge=At[Axis]+(I%2)*Size;
        const double Dir=I%2?-1.:1.;
        Next.Reset();
        auto Prev=Polygon.Last();
        double S=(Prev[Axis]-Edge)*Dir;
        for(const auto& P:Polygon)
        {
            const double E=(P[Axis]-Edge)*Dir;
            if((S<0.)!=(E<0.)) Next.Add(FMath::Lerp(Prev,P,S/(S-E)));
            if(E>=0.) Next.Add(P);
            S=E; Prev=P;
        }
        Polygon=Next;
    }
}

void Plot(UCanvas* Canvas,const FChartView& View,const FBorder& Polygon,const FVector2D& At,double Span,UTexture2D* Tile,float Alpha)
{
    if(!Tile || !Tile->GetResource() || Polygon.Num()<3) return;
    const FLinearColor Tint(.98f,1.f,1.f,Alpha);
    TArray<FCanvasUVTri> Faces;
    Faces.Reserve(Polygon.Num()-2);
    for(int I=2;I<Polygon.Num();I++)
    {
        auto& F=Faces.AddDefaulted_GetRef();
        F.V0_Pos=View.Project(Polygon[0]); F.V0_UV=(Polygon[0]-At)/Span;
        F.V1_Pos=View.Project(Polygon[I-1]); F.V1_UV=(Polygon[I-1]-At)/Span;
        F.V2_Pos=View.Project(Polygon[I]); F.V2_UV=(Polygon[I]-At)/Span;
        F.V0_Color=F.V1_Color=F.V2_Color=Tint;
    }
    FCanvasTriangleItem Item(Faces,Tile->GetResource());
    Item.BlendMode=SE_BLEND_Translucent;
    Canvas->DrawItem(Item);
}
}

void FIslandChart::Open()
{
    Root=FPaths::ProjectContentDir()/TEXT("IsleData/Chart");
    FString Text;
    TSharedPtr<FJsonObject> Object;
    if(FFileHelper::LoadFileToString(Text,*(Root/TEXT("chart.json"))))
    {
        auto JSON=TJsonReaderFactory<>::Create(Text);
        if(FJsonSerializer::Deserialize(JSON,Object) && Object)
        {
            for(const auto& Entry:Object->GetArrayField(TEXT("districts")))
            {
                const auto& Group=Entry->AsArray();
                if(Group.Num()==4) Names.Add({FVector2D(Group[0]->AsNumber(),Group[1]->AsNumber()),Group[2]->AsString(),Group[3]->AsString()});
            }
        }
    }
    if(Names.IsEmpty()) UE_LOG(LogEquator,Error,TEXT("Chart district index unavailable"));
    Page(Overview);
}

void FIslandChart::Install(FIntVector K,const TArray<uint8>& Pixels)
{
    if(Pixels.Num()!=ChartBytes)
    {
        Absent.Add(K);
        if(K.Z>0) UE_LOG(LogEquator,Warning,TEXT("Chart page failed %d %d %d"),K.X,K.Y,K.Z);
        return;
    }
    auto* T=UTexture2D::CreateTransient(ChartSide,ChartSide,PF_R8G8B8A8,NAME_None,MakeArrayView(Pixels));
    if(!T) return;
    T->SRGB=true;
    T->NeverStream=true;
    T->AddressX=T->AddressY=TA_Clamp;
    T->Filter=TF_Bilinear;
    T->UpdateResource();
    FPlate& Record=Plates.FindOrAdd(K);
    Record.Map.Reset(T);
    Record.Touch=Serial;
}
void FIslandChart::BeginFrame()
{
    ++Serial;
    Opened=0;
    int32 Count=0;
    for(auto It=Pending.CreateIterator();It;++It)
    {
        if(!It.Value().IsReady()) continue;
        Install(It.Key(),It.Value().Get());
        It.RemoveCurrent();
        if(++Count>=3) break;
    }
    while(Plates.Num()>19)
    {
        uint64 Age=Serial;
        FIntVector Old=Overview;
        for(const auto& Pair:Plates)
            if(Pair.Key!=Overview && Pair.Value.Touch<Age){Age=Pair.Value.Touch;Old=Pair.Key;}
        if(Old==Overview || Serial-Age<=2) break;
        Plates.Remove(Old);
    }
}
UTexture2D* FIslandChart::Page(FIntVector K)
{
    if(auto* Found=Plates.Find(K))
    {
        Found->Touch=Serial;
        return Found->Map.Get();
    }
    if(K.X<0||K.Y<0||K.Z<0||K.Z>4||K.X*ChartSpan[K.Z]>=55272.||K.Y*ChartSpan[K.Z]>=32554.||
       Absent.Contains(K) || Pending.Contains(K) || Opened>=5 || Pending.Num()>=9) return nullptr;
    const FString File=Root/FString::Printf(TEXT("%d_%d_%d.eqz"),K.Z,K.X,K.Y);
    if(K.Z==0&&!FPaths::FileExists(File)){Absent.Add(K);return nullptr;}
    ++Opened;
    Pending.Add(K,Async(EAsyncExecution::ThreadPool,[File](){return LoadChart(File);}));
    return nullptr;
}
void FIslandChart::Draw(UCanvas* Canvas,const FChartView& View,float Opacity)
{
    BeginFrame();
    FBorder Border;
    if(View.bCircle)
    {
        for(int J=0;J<64;J++)
        {
            const double A=UE_DOUBLE_PI*J/32.;
            Border.Add(View.World(View.Pin+View.Half*FVector2D(FMath::Cos(A),FMath::Sin(A))));
        }
    }
    else for(const auto D:{FVector2D(-1,-1),FVector2D(1,-1),FVector2D(1,1),FVector2D(-1,1)})
        Border.Add(View.World(View.Pin+View.Half*D));
    auto* Base=Page(Overview);
    int L=View.Scale>.97?0:View.Scale>.28?1:View.Scale>.067?2:View.Scale>.0169?3:4;
    FBox2D Range(ForceInit);
    for(auto P:Border) Range+=P;
    while(L<4 && Range.GetSize().GetMax()>ChartSpan[L]*3.62) ++L;
    const double Span=ChartSpan[L];
    const auto P0=(Range.Min-ChartOrigin)/Span,P1=(Range.Max-ChartOrigin)/Span;
    for(int Y=FMath::FloorToInt(P0.Y);Y<=FMath::FloorToInt(P1.Y);Y++)
        for(int X=FMath::FloorToInt(P0.X);X<=FMath::FloorToInt(P1.X);X++)
        {
            const auto Origin=ChartOrigin+FVector2D(X,Y)*Span;
            FBorder Shape=Border;
            Trim(Shape,Origin,Span);
            if(Shape.Num()<3) continue;
            auto* T=Page(FIntVector(X,Y,L));
            auto Loc=Origin;
            double Unit=Span;
            if(!T && !L)
            {
                T=Page(FIntVector(X>>1,Y>>1,1));
                Loc=ChartOrigin+FVector2D(X>>1,Y>>1)*ChartSpan[1];
                Unit=ChartSpan[1];
            }
            if(!T){T=Base; Loc=ChartOrigin; Unit=ChartSpan[4];}
            Plot(Canvas,View,Shape,Loc,Unit,T,Opacity);
        }
}
