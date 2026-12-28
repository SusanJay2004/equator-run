#include "Promenade.h"
#include "IsleDirector.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/Paths.h"
#include "Misc/FileHelper.h"
#include "Equator.h"

namespace
{
    struct FNozzle
    {
        float X,Y,Z;
        float U,V,W;
        float Phase,Seconds,Bow,Size;
    };
    static_assert(sizeof(FNozzle)==40);
    struct FKit
    {
        float X,Y,Z;
        uint32 Count;
        FVector Position() const {return FVector(-Z,X,Y)*100.;}
    };
    struct FSpring
    {
        float X,Z;
        uint32 Count;
    };

    void AddDroplet(FQuayMeshData& Data,const FNozzle& Jet,const FVector& Pivot,uint8 Mode=0)
    {
        const FVector3f At=FVector3f(FVector(-Jet.Z,Jet.X,Jet.Y)*100.-Pivot);
        const FVector3f Run=FVector3f(-Jet.W,Jet.U,Jet.V);
        Data.Bounds+=FVector(At);
        Data.Bounds+=FVector(At+Run*100.f);
        Data.Bounds+=FVector(At+Run*50.f+FVector3f(0,0,Jet.Bow*25.f));
        const int32 Start=Data.Vertices.Num();
        // Centre and vector use centimetres and metres respectively.
        // The GPU expands all four corners in the current camera basis.
        const FColor Ink(uint8(FMath::Clamp(FMath::RoundToInt(FMath::Abs(Jet.Size)*1.6f),1,255)),
                         Jet.Size<0?255:0,Mode,255);
        for(int32 Corner=0;Corner<4;++Corner)
        {
            const FVector2f UV(float(Corner&1),float((Corner>>1)&1));
            FDynamicMeshVertex Vertex(At,UV,Ink);
            Vertex.SetTangents(FVector3f::XAxisVector,FVector3f::YAxisVector,FVector3f::ZAxisVector);
            Vertex.TextureCoordinate[1]=FVector2f(Jet.Phase,Jet.Seconds);
            Vertex.TextureCoordinate[2]=FVector2f(Run.X,Run.Y);
            Vertex.TextureCoordinate[3]=FVector2f(Run.Z,Jet.Bow);
            Data.Vertices.Add(Vertex);
        }
        for(const uint32 I:{0u,2u,1u,1u,2u,3u})Data.Indices.Add(Start+I);
    }
    void FinishField(FPromenade::FPiece& Spring)
    {
        auto& Data=*Spring.Data;
        Data.Coordinates=4;
        Data.Bounds=Data.Bounds.ExpandBy(210.f);
        Data.Sections.Add({ESurface::Nozzle,0,uint32(Data.Indices.Num())});
        Spring.Particles=Data.Vertices.Num()/4;
        Spring.Extent=Data.Bounds.GetSize().Size2D()*.61;
    }
    void Drop(TWeakObjectPtr<UQuayMesh>& Component)
    {
        if(auto* C=Component.Get())C->DestroyComponent();
        Component.Reset();
    }
}


bool FPromenade::Read(TConstArrayView<uint8> Packet)
{
    if(Packet.Num()<12||FMemory::Memcmp(Packet.GetData(),"EAM6",4))return false;
    const uint32* H=reinterpret_cast<const uint32*>(Packet.GetData());
    if(!H[1] || H[1]>96 || H[2]!=3)return false;
    int32 Cursor=12;
    Springs.Reset();
    for(auto& Part:Rigs)
    {
        if(Cursor+int32(sizeof(FKit))>Packet.Num())return false;
        FKit Header;
        FMemory::Memcpy(&Header,&Packet[Cursor],sizeof(FKit));
        Cursor+=sizeof(FKit);
        if(Header.Count>uint32(Packet.Num()-Cursor)||Header.Count%4||Header.Position().ContainsNaN())return false;
        Part.Data=MakeShared<FQuayMeshData>();
        Part.Pivot=Header.Position();
        if(!Part.Data->Decode(Packet.Slice(Cursor,Header.Count),Part.Pivot))return false;
        Cursor+=Header.Count;
    }
    for(uint32 I=0;I<H[1];++I)
    {
        if(Cursor+int32(sizeof(FSpring))>Packet.Num())return false;
        FSpring Header;
        FMemory::Memcpy(&Header,&Packet[Cursor],sizeof(FSpring));
        Cursor+=sizeof(FSpring);
        if(Header.Count>100000||!Header.Count||int64(Header.Count)*40>Packet.Num()-Cursor)return false;
        auto& Piece=Springs.AddDefaulted_GetRef();
        Piece.Pivot=FVector(-Header.Z,Header.X,0)*100.;
        if(Piece.Pivot.ContainsNaN())return false;
        Piece.Data=MakeShared<FQuayMeshData>();
        Piece.Data->Vertices.Reserve(Header.Count*4);
        Piece.Data->Indices.Reserve(Header.Count*6);
        const auto* Sprays=reinterpret_cast<const FNozzle*>(&Packet[Cursor]);
        for(uint32 K=0;K<Header.Count;++K)
        {
            const auto& S=Sprays[K];
            if(!FMath::IsFinite(S.X+S.Y+S.Z+S.U+S.V+S.W+S.Phase+S.Seconds+S.Bow+S.Size)||S.Seconds<=0)return false;
            AddDroplet(*Piece.Data,S,Piece.Pivot);
        }
        FinishField(Piece);
        Cursor+=Header.Count*sizeof(FNozzle);
    }
    return Cursor==Packet.Num();
}

FQuat FPromenade::Wheel(double Angle)
{
    static const FVector Axis(FMath::Cos(-.6628),FMath::Sin(-.6628),0.);
    return FQuat(Axis,Angle);
}

FTransform FPromenade::Cabin(int32 Number,double Seconds) const
{
    const double Theta=UE_DOUBLE_TWO_PI*(Number/28.+FMath::Fmod(Seconds,1800.)/1800.);
    // The exported metres are 32-bit floats. A capsule centre rounded
    // independently of the hub can drift along the axle, so form the
    // radius in the surveyed wheel plane before rotating it.
    const double Radius=FVector::Distance(Rigs[1].Pivot,Rigs[0].Pivot);
    static const FVector Equator(-FMath::Sin(-.6628),FMath::Cos(-.6628),0.);
    const FVector Offset=Wheel(Theta).RotateVector(Equator*Radius);
    return FTransform(FQuat::Identity,Rigs[0].Pivot+Offset);
}


void FPromenade::Basin()
{
    // Our own arrangement for the night fountain. The nozzles form a
    // wide crescent off the old south apron, in front of the hotels.
    auto& Fountain=Springs.AddDefaulted_GetRef();
    Fountain.Data=MakeShared<FQuayMeshData>();
    Fountain.Pivot=FVector(-64.,526.,0.)*100.;
    FRandomStream Random(2541981);
    const FVector2D Along(.9119,.4104),Across(-Along.Y,Along.X);
    for(int32 I=-24;I<=24;++I)
    {
        const double S=I/24.;
        const auto P=FVector2D(526.,64.)+Across*(109.*S)+Along*(S*S*23.);
        const bool bTall=I%4==0;
        const int32 Span=bTall?240:126;
        const float H=(bTall?27.f:9.f)*(1.f-.423f*FMath::Abs(S));
        for(int32 J=0;J<Span;++J)
        {
            const double Curl=.157*J;
            const double Sweep=FMath::Sin(I*2.331)*17.+(J%2?-4.36:4.36);
            const auto D=Across*(bTall?.16*Sweep:Sweep)+Along*(bTall?7.:4.)+
                FVector2D(Random.FRandRange(-.89f,.89f),Random.FRandRange(-.89f,.89f))*(bTall?2.71:1.7);
            const float Height=H*Random.FRandRange(.79f,1.14f);
            const FNozzle Nozzle={float(P.X+.18*FMath::Cos(Curl)),-1.41f,float(P.Y+.18*FMath::Sin(Curl)),
                float(D.X),0.f,float(D.Y),float(J)/float(Span),FMath::Sqrt(8.f*Height/9.81f),4.f*Height,
                Random.FRandRange(32.f,bTall?153.f:117.f)};
            AddDroplet(*Fountain.Data,Nozzle,Fountain.Pivot,uint8(20+4*(I+24)));
        }
    }
    FinishField(Fountain);
    Fountain.Extent=120000.;
}

bool FPromenade::Start(AIsleDirector* Host,TArray<TObjectPtr<UMaterialInterface>>& Palette)
{
    TArray<uint8> Data;
    if(!FFileHelper::LoadFileToArray(Data,*(FPaths::ProjectContentDir()/TEXT("IsleData/Promenade.eam")))||!Read(Data))return false;
    auto* Source=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Fountain.M_Fountain"));
    if(!Source)return false;
    Parent=Host;
    auto* Mat=UMaterialInstanceDynamic::Create(Source,Host);
    Palette[int32(ESurface::Nozzle)]=Mat;
    int32 Total=0;
    for(const auto& Site:Springs)Total+=Site.Particles;
    Basin();
    UE_LOG(LogEquator,Display,TEXT("Harbour in motion | %d water fields, %d paths + %d show jets"),Springs.Num()-1,Total,Springs.Last().Particles);
    return true;
}

UQuayMesh* FPromenade::Make(const FPiece& Geo,const TArray<TObjectPtr<UMaterialInterface>>& Palette,
                          const FTransform& Initial,bool bRain)
{
    auto* Mesh=NewObject<UQuayMesh>(Parent.Get());
    Mesh->SetMobility(EComponentMobility::Movable);
    Mesh->SetWorldTransform(Initial);
    Mesh->SetCastShadow(!bRain);
    if(bRain)Mesh->SetTranslucentSortPriority(7);
    Mesh->Bind(Geo.Data,Palette);
    Mesh->RegisterComponent();
    return Mesh;
}

void FPromenade::Step(const FVector& At,const TArray<TObjectPtr<UMaterialInterface>>& Palette,
                       double Time,float Hour,int32 Level)
{
    if(!Parent.IsValid())return;
    static constexpr double Gain[]={.69,.88,1.,1.19};
    const double Range=Gain[FMath::Clamp(Level,0,3)];
    const bool bCanSee=At.Z<63000.;
    const auto InRange=[&](const FPiece& P,double R)
    {
        return bCanSee && FVector::DistSquared2D(P.Pivot,At)<R*R;
    };
    if(InRange(Rigs[0],376000.*Range))
    {
        const FTransform Ring(Wheel(FMath::Fmod(Time,1800.)*UE_DOUBLE_TWO_PI/1800.),Rigs[0].Pivot);
        if(!bWheel)
        {
            Rigs[0].Mesh=Make(Rigs[0],Palette,Ring);
            for(int32 I=0;I<28;++I)Gondolas[I]=Make(Rigs[1],Palette,Cabin(I,Time));
            bWheel=true;
        }
        else
        {
            Rigs[0].Mesh->SetWorldTransform(Ring);
            for(int32 I=0;I<28;++I)Gondolas[I]->SetWorldTransform(Cabin(I,Time));
        }
    }
    else if(bWheel)
    {
        Drop(Rigs[0].Mesh);
        for(auto& Pod:Gondolas)Drop(Pod);
        bWheel=false;
    }
    if(InRange(Rigs[2],72300.*Range))
    {
        const FTransform Earth(FQuat(FVector::UpVector,-FMath::Fmod(Time,109.)*UE_DOUBLE_TWO_PI/109.),Rigs[2].Pivot);
        if(!bGlobe){Rigs[2].Mesh=Make(Rigs[2],Palette,Earth);bGlobe=true;}
        else Rigs[2].Mesh->SetWorldTransform(Earth);
    }
    else if(bGlobe){Drop(Rigs[2].Mesh);bGlobe=false;}
    for(int32 I=0;I<Springs.Num();++I)
    {
        auto& P=Springs[I];
        const bool bPerformance=I+1==Springs.Num();
        const bool bNear=InRange(P,P.Extent+(P.Mesh.IsValid()?25400.:23100.));
        if(bNear && (!bPerformance || Hour>=19.28f || Hour<5.84f))
        {
            if(!P.Mesh.IsValid())P.Mesh=Make(P,Palette,FTransform(P.Pivot),true);
        }
        else if(P.Mesh.IsValid()) Drop(P.Mesh);
    }
}
