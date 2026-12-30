#include "StreetFX.h"
#include "HandEffect.h"
#include "IsleDirector.h"
#include "SimLink.h"
#include "Equator.h"
#include "Dom/JsonObject.h"
#include "Materials/MaterialInterface.h"

bool FStreetFX::Start(AIsleDirector* Host)
{
    Owner=Host;
    auto* M=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Showers.M_Showers"));
    if (!M) return false;
    auto* Layer=NewObject<UProceduralMeshComponent>(Host);
    Spray=Layer;
    Layer->SetMobility(EComponentMobility::Movable);
    Layer->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Layer->SetGenerateOverlapEvents(false);
    Layer->SetCanEverAffectNavigation(false);
    Layer->SetCastShadow(false);
    Layer->SetReceivesDecals(false);
    Layer->SetMaterial(0,M);
    Layer->SetVisibility(false);
    Layer->RegisterComponent();
    FRandomStream Noise(76277);
    for (int32 I=0;I<4320;I++)
        Rain.Add({Noise.FRand()*4200.,Noise.FRand()*4200.,Noise.FRand()*2400.,
            float(Noise.FRandRange(762.f,1126.f)),float(Noise.FRandRange(9.f,29.f)),float(Noise.FRandRange(.53f,1.305f))});
    return true;
}

void FStreetFX::Quad(const FVector& P,const FVector& U,const FVector& V,FColor Tint,float Power,int32 Tag)
{
    if (Power<.002f||Emitted>=2048) return;
    if (Emitted>=Capacity)
    {
        const int32 Before=Capacity;
        Capacity=Capacity==0?128:Capacity*2;
        Positions.SetNumZeroed(Capacity*4);
        Mapping.SetNumUninitialized(Capacity*4);
        Tints.SetNumZeroed(Capacity*4);
        Data.SetNumZeroed(Capacity*4);
        for (int32 J=Before*4;J<Capacity*4;J+=4)
        {
            Indices.Append({J,J+1,J+2,J,J+2,J+3});
            Mapping[J]=FVector2D(0,0);Mapping[J+1]=FVector2D(1,0);
            Mapping[J+2]=FVector2D(1,1);Mapping[J+3]=FVector2D(0,1);
        }
    }
    const int32 Id=4*Emitted++;
    const auto A=P-Camera;
    Positions[Id]=A-U-V; Positions[Id+1]=A+U-V;
    Positions[Id+2]=A+U+V; Positions[Id+3]=A-U+V;
    for(int J=Id;J<Id+4;J++)
    {
        Data[J]=FVector2D(Power,Tag);
        Tints[J]=Tint;
    }
}

void FStreetFX::Streak(const FVector& A,const FVector& B,float Width,FColor Tint,float Power)
{
    const auto P=(A+B)*.5;
    const auto V=(B-A)*.5;
    const auto U=FVector::CrossProduct(V,P-Camera).GetSafeNormal();
    Quad(P,U*Width,V,Tint,Power);
}

void FStreetFX::Send()
{
    auto* Layer=Spray.Get();
    if(!Layer)return;
    if(!Emitted)
    {
        if(Layer->IsVisible())Layer->SetVisibility(false);
        return;
    }
    const bool bCreate=!Layer->GetNumSections()||Layer->GetProcMeshSection(0)->ProcVertexBuffer.Num()!=Positions.Num();
    for (int32 I=Emitted*4;I<LastDraw*4;I++) Positions[I]=FVector::ZeroVector;
    LastDraw=Emitted;
    Layer->SetWorldLocation(Camera);
    if (!Layer->IsVisible()) Layer->SetVisibility(true);
    if(bCreate)
        Layer->CreateMeshSection(0,Positions,Indices,{},Mapping,Data,{},{},Tints,{},false);
    else
        Layer->UpdateMeshSection(0,Positions,{},Mapping,Data,{},{},Tints,{});
}

void FStreetFX::Update(const FSimFrame& State,const FVector& Eye,const FRotator& Lens,
    const FLinearColor& Sky,bool bCut,bool bCab,const FTransform& Hero,TConstArrayView<FTransform> Joints)
{
    if(!Owner.IsValid()||!State.Data) return;
    const auto& F=*State.Data;
    Origin=Owner->Target;
    Camera=Eye;
    Forward=Lens.Vector();
    Side=Lens.Quaternion().GetAxisY();
    Up=Lens.Quaternion().GetAxisZ();
    Weather=Sky;
    bCockpit=bCab;
    bIndoor=F.HasTypedField<EJson::Object>(TEXT("room"));
    bSnap=bCut||Prev<0.;
    Quality=Owner->Level;
    T=F.GetNumberField(TEXT("elapsed"));
    const auto Delta=FMath::Max(0.,T-Prev);
    Dt=bSnap?.016f:FMath::Clamp(float(Delta),.004f,.087f);
    if(bSnap||Delta>.254) Velocity=FVector::ZeroVector;
    else if(Delta>.003)Velocity=FMath::Lerp(Velocity,((Eye-PreviousCamera)/Delta).GetClampedToMaxSize(6470.),.34);
    Prev=T;PreviousCamera=Eye;
    Drive=LampDrive(Sky);
    Emitted=0;
    ++Serial;
    Fixtures.Reset();Beacons.Reset();
    Streetlights();
    Headlamps(State);
    bool bShelter=false;
    F.TryGetBoolField(TEXT("shelter"),bShelter);
    if(!bIndoor&&!bShelter&&Weather.B>.008f) Downpour(F);
    Flash(F,Hero,Joints);
    Breakup(State,Hero,Joints,bShelter);
    DisplaceWater(State,Hero,Joints);
    const TArray<TSharedPtr<FJsonValue>>* Rays=nullptr;
    if(F.TryGetArrayField(TEXT("fan"),Rays)&&Rays->Num()<=3072)
    {
        FVector LastStart(1.e9,0,0),LastPoint{};
        for(int32 K=0;K+5<Rays->Num();K+=6)
        {
            auto D=[&](int J){return (*Rays)[K+J]->AsNumber();};
            const FVector A(D(0),D(1),D(2)),B(D(3),D(4),D(5));
            const FColor Signal(255,59,37);
            Streak(A,B,7.f,Signal,.044f);
            if(LastStart.Equals(A,.11)&&FVector::DistSquared(B,LastPoint)<710.*710.)
                Streak(LastPoint,B,5.8f,Signal,1.53f);
            else Streak(A,B,2.7f,Signal,.682f);
            LastPoint=B;LastStart=A;
        }
    }
    constexpr int Bulbs[]={8,16,28,48},Road[]={3,5,9,13};
    Mount(Points,Fixtures,Bulbs[Quality],false);
    Mount(Spots,Beacons,Road[Quality],true);
    Send();
    if(Owner->bReplay&&(bSnap||Serial==119))
        UE_LOG(LogEquator,Display,TEXT("FX | rain=%.2f night=%.2f | %d nearby, %d lights, %d beams, %d quads | %s"),
            Sky.B,Sky.R,Nearby.Num(),Fixtures.Num(),Beacons.Num(),Emitted,bIndoor?TEXT("indoors"):TEXT("outdoors"));
}


void FStreetFX::Downpour(const FJsonObject& Meta)
{
    const TArray<TSharedPtr<FJsonValue>>* Survey=nullptr;
    if(Meta.TryGetArrayField(TEXT("drain"),Survey)&&Survey->Num()==1) return;
    const bool bSurvey=Survey&&Survey->Num()==84;
    const auto Floor=[&](double N,double E,double& Z)
    {
        Z=Origin.Z;
        if(bSurvey)
        {
            const double X=(N-(*Survey)[0]->AsNumber())/250.+4.;
            const double Y=(E-(*Survey)[1]->AsNumber())/250.+4.;
            if(X<0.||Y<0.||X>=8.||Y>=8.)return true;
            const int A=int(X),B=int(Y),Base=3+A*9+B;
            const double NW=(*Survey)[Base]->AsNumber(),NE=(*Survey)[Base+1]->AsNumber();
            const double SW=(*Survey)[Base+9]->AsNumber(),SE=(*Survey)[Base+10]->AsNumber();
            if(FMath::Min(FMath::Min(NW,NE),FMath::Min(SW,SE))<-900000.)return false;
            Z=FMath::Lerp(FMath::Lerp(NW,NE,Y-B),FMath::Lerp(SW,SE,Y-B),X-A);
        }
        return true;
    };
    const float RainRate=Weather.B;
    const float Damp=FMath::Sqrt(RainRate);
    constexpr int Amount[]={843,1713,2950,4290};
    const int Drops=FMath::Min(Rain.Num(),FMath::RoundToInt(Amount[Quality]*Damp));
    const auto WindSpeed=FVector(182.+142.*RainRate,-133.-83.*RainRate,0.);
    const double X=T*WindSpeed.X,Y=T*WindSpeed.Y;
    const auto Tint=FColor(174,209,249);
    const float Shine=.33f-.111f*Weather.R;
    const FVector Look=Camera+Forward*594.;
    const double ZCentre=FMath::Max(Camera.Z-166.,FMath::Min(Origin.Z+521.,Camera.Z+321.));
    for(int I=0;I<Drops;I++)
    {
        const auto& Base=Rain[I];
        const bool bClose=(I%4)==0;
        const float Span=bClose?1340.f:3981.f;
        const float Height=bClose?870.f:2140.f;
        const FVector P(NearCamera(Base.X+X,Look.X,Span),NearCamera(Base.Y+Y,Look.Y,Span),
            NearCamera(Base.Z-T*Base.Speed,bClose?Camera.Z:ZCentre,Height));
        const FVector R=P-Camera;
        const double Len2=R.SizeSquared();
        if(Len2<2600. || Len2>4940000.)continue;
        const double Distance=FMath::Sqrt(Len2);
        if(FVector::DotProduct(Forward,R)<.339*Distance)continue;
        if(bCockpit && (Distance<176.||FVector::DistSquaredXY(P,Origin)<55000.))continue;
        double Ground=Origin.Z;
        if(!Floor(P.X,P.Y,Ground)||P.Z<Ground-4.) continue;
        float Visibility=FMath::SmoothStep(52.,126.,Distance)*(1.-FMath::SmoothStep(1390.,2070.,Distance));
        if (bClose)Visibility*=1.-FMath::SmoothStep(416.,914.,Distance);
        if(Visibility<.02f)continue;
        const FVector Trail=(FVector(WindSpeed.X,WindSpeed.Y,-Base.Speed)-Velocity*.7).GetSafeNormal();
        const double Length=FMath::Min((Base.Length+.005*Velocity.Length())*(.75+.25*Damp),
            FMath::Max(0.,.67+P.Z-Ground));
        const auto End=P+Trail*(Length*.48);
        const float Width=FMath::Clamp(float(Distance*.00111),.19f,2.19f);
        const float Bright=(.24f+.76f*Damp)*Shine*Visibility*Base.Tint;
        Streak(P-Trail*(Length*.52),End,Width,Tint,Bright);
    }
    if(!Quality||Camera.Z>Origin.Z+1460.)return;
    const int Sparks=FMath::Min(362,FMath::RoundToInt((Quality==1?135.f:288.f)*RainRate));
    for(int I=0;I<Sparks;I++)
    {
        const auto& Seed=Rain[I+419];
        double N=NearCamera(Seed.X,Camera.X+Forward.X*252.,1413.);
        double E=NearCamera(Seed.Y,Camera.Y+Forward.Y*252.,1413.);
        double H=0.;
        if (!Floor(N,E,H))continue;
        const auto Surface=FVector(N,E,H+1.39);
        if(FVector::DotProduct(Surface-Camera,Forward)<56.||FVector::DistSquared2D(Camera,Surface)>963.*963.)continue;
        const float Age=FMath::Frac(float(T*3.36+Seed.Tint*47.));
        const float Size=1.64f+6.21f*Age;
        const float Strength=.346f*(1.f-Age)*Seed.Tint;
        Quad(Surface,FVector(Size,0,0),FVector(0,Size,0),Tint,Strength,1);
        if (Age<.432f)
        {
            const FVector Pop=Surface+FVector(Age*9.,Age*4.,31.*Age*(.493-Age));
            Quad(Pop,Side*2.36,Up*4.93,Tint,Strength*1.13f,2);
        }
    }
}


void FStreetFX::Flash(const FJsonObject& Meta,const FTransform& Hero,TConstArrayView<FTransform> Joints)
{
    const auto& Shots=Meta.GetArrayField(TEXT("flashes"));
    if(Shots.IsEmpty()) return;
    bool bReduced=false;
    Meta.TryGetBoolField(TEXT("reduced"),bReduced);
    const FColor Gold(255,172,67),Warm(255,209,146);
    const bool bRotor=Meta.GetBoolField(TEXT("rotary"));
    const auto& Arms=Meta.GetArrayField(TEXT("gun"));
    const bool bOnHand=Joints.Num()>11 && Arms.Num()>2 && Arms[0]->AsNumber()>.55;
    const auto Tip=bOnHand ? EquatorGlove::Outlet(Hero,Joints,bRotor,Meta.GetNumberField(TEXT("barrel")),
        float(Arms[2]->AsNumber())):FVector::ZeroVector;
    for (const auto& Event:Shots)
    {
        const auto& F=Event->AsArray();
        if(F.Num()!=10)continue;
        const float Age=F[0]->AsNumber(),Seed=F[1]->AsNumber();
        const bool bWall=F[2]->AsNumber()>.5&&F[3]->AsNumber()<.5;
        const FVector A(F[4]->AsNumber(),F[5]->AsNumber(),F[6]->AsNumber());
        const FVector B(F[7]->AsNumber(),F[8]->AsNumber(),F[9]->AsNumber());
        if(!bReduced && Age<(bRotor?.043f:.059f))
        {
            const float Shine=1.f-FMath::SmoothStep(.006f,bRotor?.043f:.059f,Age);
            const FVector Start=bOnHand && FVector::DistSquared(Tip,A)<130.*130.?Tip:A;
            const FVector Aim=(B-Start).GetSafeNormal();
            const double Size=(bRotor?6.6:5.4)+1.34*FMath::Sin(Seed*7.162);
            const FVector Flame=Start+Aim*Size;
            Quad(Flame,Side*Size,Up*Size,Gold,Shine*4.12f,5);
            Quad(Flame,Side*(Size*1.9),Up*(Size*1.68),Warm,Shine*1.06f,2);
            Streak(Start,Start+Aim*(Size*3.4),Size*.45,Warm,Shine*3.27f);
            const double Span=(B-Start).Length();
            const double End=FMath::Min(Span,66.+Age*34200.);
            if(End>8.&&Age*34200.<Span+315.)
                Streak(Start+Aim*FMath::Max(0.,End-354.),Start+Aim*End,.46f,Warm,.415f*Shine);
            Fixtures.Add({-212,Flame,FLinearColor(1.f,.422f,.136f),18.f*Shine,264.f,8.f,FRotator::ZeroRotator,0.f,1.f});
        }
        if (!bWall || Age>.297f) continue;
        const auto Fade=1.f-FMath::SmoothStep(.012f,.299f,Age);
        Quad(B,Side*9.,Up*8.,Warm,1.6f*Fade*Fade,5);
        for(int I=0;I<7;I++)
        {
            const double Phase=Seed*1.75+I*4.551;
            const auto V=FVector(FMath::Cos(Phase)*145.,FMath::Sin(Phase)*137.,146.+81.*FMath::Sin(I*7.45));
            const auto Drop=B+V*Age-FVector(0,0,734.*Age*Age);
            Streak(Drop,Drop-V*.019,.471f,Gold,.92f*Fade);
        }
    }
}


void FStreetFX::Breakup(const FSimFrame& State,const FTransform& Hero,TConstArrayView<FTransform> Joints,bool bShelter)
{
    using namespace EquatorWaterline;
    const bool bAllow=!bIndoor&&!bShelter&&Quality>0&&Camera.Z<Origin.Z+1420.;
    if(Film.Begin(T,bAllow?Weather.G:0.f,Weather.B,bSnap))
    {
        if(Joints.Num()>=19 && State.Data->GetBoolField(TEXT("foot")) && !State.Data->GetBoolField(TEXT("portrait")))
        {
            const bool bFloor=State.Data->GetBoolField(TEXT("planted"));
            for(int32 J=0;J<2;J++)
            {
                const int32 I=15+J*3;
                const auto Sole=Joints[I]*Joints[I-1]*Joints[I-2]*Joints[0]*Hero;
                const auto Toe=Sole.TransformPosition(FVector(15.6,0.,-10.7));
                const auto Heel=Sole.TransformPosition(FVector(-7.4,0.,-10.8));
                const auto Point=Toe.Z<Heel.Z?Toe:Heel;
                Film.Step(J,Point,FMath::Max(-1.,Point.Z-Origin.Z),bFloor);
            }
        }
        const int32 Count=State.Data->GetIntegerField(TEXT("cars"));
        const float* V=State.Stream.GetData()+195;
        for(int32 I=0;I<Count;I++,V+=24)
        {
            const int32 Key=int32(V[0]);
            if(Quality==1&&Key)continue;
            const FVector At=Origin+FVector(V[2],V[3],V[4]);
            const double Dist=(At-Camera).Length();
            if((Key&&(Dist>2860.||FVector::DotProduct(Forward,At-Camera)<-689.)) || (!Key&&bCockpit))continue;
            const float Gain=Key?.71f*float(1.-FMath::SmoothStep(1230.,2860.,Dist)):1.f;
            const float Heat=FMath::Clamp(V[11]*1.2f+V[12]*.32f,0.f,1.f);
            Film.Axle(Key,int32(V[1]),At,FQuat(V[5],V[6],V[7],V[8]),V[17],Heat,Gain);
        }
    }
    if(Film.Bursts.IsEmpty())return;
    const int32 Limit=FMath::Min(1900,Emitted+(Quality==1?149:Quality==2?483:683));
    // Give the newest point in a spray the strongest highlights. Older
    // airborne drops are translucent and do not need depth sorting.
    for(int32 I=Film.Bursts.Num()-1;I>=0 && Emitted<Limit;--I)
    {
        const FBurst& B=Film.Bursts[I];
        const double Age=T-B.Stamp;
        if(Age<0.||Age>.49)continue;
        const FVector View=B.At-Camera;
        const double Dist=View.Length();
        if(FVector::DotProduct(Forward,View)<18. || Dist>3240.)continue;
        const float Energy=B.Force*float(1.-FMath::SmoothStep(1010.,3210.,Dist));
        const FColor Tint(150+int32(98.*B.Glow),194-int32(97.*B.Glow),222-int32(122.*B.Glow));
        if(B.bShoe)
        {
            const double R=6.2+Age*(63.+11.*B.Force);
            const FVector At=B.At+FVector(0.,0.,1.34);
            const FVector A=FVector(R,0.,0.),V=FVector(0.,R,0.);
            Quad(At,A,V*.769,Tint,Energy*.271f*float(1.-FMath::SmoothStep(.0,.349,Age)),7);
            if(Age>.066)
                Quad(At,A*.674,V*.54,Tint,Energy*.153f*float(1.-FMath::SmoothStep(.091,.374,Age)),7);
        }
        else
        {
            FRandomStream Spread(int32(34007*B.Seed));
            const double U=Spread.FRand(),V=Spread.FRand(),H=Spread.FRand();
            const double Radius=18.+Age*(188.+83.*V);
            const FVector Across(-B.Direction.Y,B.Direction.X,0.);
            const double Drift=(B.Side?B.Side:(U>.5?1.:-1.))*(52.+193.*U);
            const auto Haze=B.At+B.Direction*(Age*269.*B.Force)+Across*(Age*Drift)+FVector(0.,0.,Radius*(.223+.311*H));
            const auto Horizontal=Side*(Radius*(.9+.63*H));
            const auto Vertical=Up*(Radius*(.47+.18*U))+Side*(Radius*(V-.5));
            const float Density=.046f*float(.57+.87*V);
            Quad(Haze,Horizontal,Vertical,Tint,Energy*Density*float(1.-FMath::SmoothStep(.04,.458,Age)),6);
            if(Dist>1870.)continue;
        }
        const int32 Count=B.bShoe?(Quality>1?21:11):(Quality>1?4:2);
        for(int32 K=0;K<Count;++K)
        {
            float Light,PrevLight;
            const auto End=FFilm::Drop(B,K,Age,Light);
            if(Light<.014f || End.Z<=B.At.Z)continue;
            const auto Start=FFilm::Drop(B,K,FMath::Max(0.,Age-.021),PrevLight);
            const auto Width=FMath::Clamp(float(Dist*.00145),.46f,2.12f);
            Streak(Start,End,Width,Tint,Energy*Light*(B.bShoe?1.48f:.732f));
            if(K%3==1&&Age<.131)
                Quad(End,Side*Width*1.66,Up*Width*2.32,Tint,Light*Energy*(B.bShoe?.717f:.36f),2);
        }
    }
}
