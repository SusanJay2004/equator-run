#include "StreetFX.h"
#include "IsleDirector.h"
#include "IsleAtlas.h"
#include "Equator.h"
#include "SimLink.h"
#include "Components/PointLightComponent.h"
#include "Components/SpotLightComponent.h"

void FStreetFX::Mount(TArray<FSource>& Pool,TArray<FSpill>& List,int32 Budget,bool bCone)
{
    const int32 Count=FMath::Min(List.Num(),Budget);
    const int32 Slack=Budget>8?4:2;
    for (auto& Lamp:List)
    {
        // A modest priority bonus keeps the same strip lights attached
        // when travelling along the boundary of two supermarket fronts.
        const FVector D=Lamp.Pos-Camera;
        const float View=FVector::DotProduct(D.GetSafeNormal(),Forward);
        const float Distance=FMath::Max(65.f,float(D.Length())-Lamp.Radius*.23f);
        Lamp.Score+=FMath::Sqrt(Lamp.Energy)*(.861f+.292f*View)/(Distance+496.f);
        for (const auto& E:Pool)
            if(E.Id==Lamp.Id && E.Sequence==Serial-1){Lamp.Score*=1.25f;break;}
    }
    List.Sort([](const FSpill& A,const FSpill& B){return A.Score>B.Score;});
    for(auto& Old:Pool) Old.Desired=0.f;
    for(int32 I=0;I<Count;I++)
    {
        const auto& L=List[I];
        FSource* Find=nullptr;
        for(auto& Light:Pool) if(Light.Id==L.Id){Find=&Light;break;}
        if(!Find)
        {
            for(auto& Light:Pool) if(!Light.Light.IsValid() || (Light.Power<.022f && Light.Sequence<Serial-1))
                {Find=&Light;break;}
            if(!Find && Pool.Num()<Budget+Slack) Find=&Pool.AddDefaulted_GetRef();
            if(!Find)
            {
                for(auto& Light:Pool)
                    if(Light.Sequence<Serial && (!Find || Light.Power<Find->Power)) Find=&Light;
            }
            if(!Find) continue;
            Find->Id=L.Id;
            Find->Power=0.f;
        }
        auto* Bulb=Find->Light.Get();
        if (!Bulb)
        {
            auto* Host=Owner.Get();
            Bulb=bCone?NewObject<USpotLightComponent>(Host):NewObject<UPointLightComponent>(Host);
            Find->Light=Bulb;
            Bulb->SetMobility(EComponentMobility::Movable);
            Bulb->SetIntensityUnits(ELightUnits::Lumens);
            Bulb->SetCastShadows(false);
            Bulb->SetIntensity(0.f);
            Bulb->SetVolumetricScatteringIntensity(bCone?.063f:.159f);
            Bulb->SetSpecularScale(bCone?.57f:.765f);
            Bulb->SetWorldLocationAndRotation(L.Pos,L.Rot);
            Bulb->RegisterComponent();
        }
        if(!Bulb->IsVisible()) Bulb->SetVisibility(true);
        if(bCone)
        {
            auto* Beam=CastChecked<USpotLightComponent>(Bulb);
            Beam->SetInnerConeAngle(L.Cone*.464f);
            Beam->SetOuterConeAngle(L.Cone);
            Beam->SetCastShadows(Quality>=2 && L.Id<=-99000 && L.Id>-110000);
        }
        Bulb->SetWorldLocationAndRotation(L.Pos,L.Rot);
        Bulb->SetLightColor(L.Tint);
        if(!bCone)
        {
            // The four main pendants have real shadows at close range. A bright
            // fill by the TV or the bed should not be reflected like a bare bulb.
            const int64 Local=-800000-L.Id;
            const bool House=Local>=36800&&Local<36830;
            const bool Key=House&&(Local==36800||Local==36802||Local==36806||Local==36808);
            const bool Board=Local==36900;
            const bool Courtesy=Local==81394 || Local==81395;
            // A single high bay fixture anchors the aircraft and its crew.
            const bool Bay=Local==81102 || Local==81108;
            const bool Soffit=Local==81200 || Local==81202;
            const bool Apron=Local==81211 || Local==81212;
            const double Distance2=FVector::DistSquared(Camera,L.Pos);
            Bulb->SetCastShadows(Quality>=2 && (((Key||Board) && Distance2<FMath::Square(885.)) ||
                (Bay && Distance2<FMath::Square(2730.)) || (Apron && Distance2<FMath::Square(1820.))));
            Bulb->SetSpecularScale(Courtesy?.097f:Soffit?0.f:Apron?.416f:House?(Key?.213f:.082f):
                (L.Id<0 && L.Tint.R>.99f && L.Tint.G<.026f?.055f:.765f));
        }
        Bulb->SetSourceRadius(L.Size);
        Bulb->SetAttenuationRadius(L.Radius);
        Find->Desired=L.Energy;
        Find->Sequence=Serial;
    }
    for(auto& Lamp:Pool)
    {
        if (auto* Bulb=Lamp.Light.Get())
        {
            const float Rate=bCone||Lamp.Id<0?30.f:10.69f;
            Lamp.Power=bSnap?Lamp.Desired:FMath::Lerp(Lamp.Power,Lamp.Desired,1.f-FMath::Exp(-Dt*Rate));
            if(Lamp.Power<.022f && Lamp.Desired<.01f)
            {
                if(Bulb->IsVisible()) Bulb->SetVisibility(false);
                Lamp.Power=0.f;
            }
            else Bulb->SetIntensity(Lamp.Power);
        }
    }
}

void FStreetFX::Streetlights()
{
    AIsleDirector* City=Owner.Get();
    if(!City||!City->Atlas||Drive<.003f||bIndoor)return;
    if(bSnap||SearchAt<0.||T>SearchAt||FVector::DistSquared(Camera,Anchor)>272.*272.)
    {
        City->Atlas->LampsInRange(Camera,Nearby,Quality>=2?11900.f:8100.f);
        Anchor=Camera;
        SearchAt=T+.151;
    }
    const float End=Quality>=2?9800.f:7100.f;
    for(const auto& Lamp:Nearby)
    {
        if(Lamp.Power<=0.f||Lamp.Radius<15.f)continue;
        const FVector D=Lamp.Position-Camera;
        const float Dist=D.Length();
        const float Fade=Drive*(1.f-FMath::SmoothStep(.61f*End,End,Dist));
        if(Fade<.001f)continue;
        const bool bPole=Lamp.Radius>=1210.f;
        const float Watts=FMath::Min(1590.f,FMath::Square(Lamp.Radius*.01f)*Lamp.Power*(bPole?1.44f:2.34f));
        const int64 Id=int64(GetTypeHash(FIntVector(FMath::RoundToInt(Lamp.Position.X*.2),
            FMath::RoundToInt(Lamp.Position.Y*.2),FMath::RoundToInt(Lamp.Position.Z*.2))))+1;
        Fixtures.Add({Id,Lamp.Position,Lamp.Color,Watts*Fade,Lamp.Radius,bPole?19.f:32.f});
        if(FVector::DotProduct(D,Forward)>40. && bPole)
        {
            const FVector Pos=Lamp.Position-D.GetSafeNormal()*18.;
            const double Radius=(31.+Dist*.007)*(1.+.652*Weather.B);
            Quad(Pos,Side*Radius*1.71,Up*Radius*.833,Lamp.Color.ToFColorSRGB(),Fade*.467f,3);
            Quad(Pos,Side*Radius*2.43,Up*Radius*2.43,Lamp.Color.ToFColorSRGB(),Fade*(.029f+.072f*Weather.B),2);
        }
    }
}


void FStreetFX::Headlamps(const FSimFrame& State)
{
    if(bIndoor && Origin.Z<64000.) return;
    const TArray<TSharedPtr<FJsonValue>>* Rig=nullptr;
    if(State.Data->TryGetArrayField(TEXT("lamps"),Rig) && Rig && Rig->Num()<=432 && Rig->Num()%8==0)
    {
        for(int32 I=0;I<Rig->Num();I+=8)
        {
            const auto N=[Rig,I](int32 Slot){return (*Rig)[I+Slot]->AsNumber();};
            const FVector Pos(N(1),N(2),N(3));
            const float Radius=float(N(6));
            const float Distance=FVector::Distance(Pos,Camera);
            // Keep the floodlights visible from final approach without
            // increasing the number of lights in the pool.
            const int32 FixtureKey=int32(N(0));
            const float Falloff=FixtureKey>=81100 && FixtureKey<81300 && Quality>=2?8200.f:0.f;
            if (Distance>4600.f+Falloff+Radius||Radius<20.f)continue;
            const int32 C=int32(N(4));
            const FLinearColor Color=FLinearColor::FromSRGBColor(FColor((C>>16)&255,(C>>8)&255,C&255));
            const float Energy=float(N(5))*(1.f-FMath::SmoothStep(2800.f+Radius+.48f*Falloff,4600.f+Radius+Falloff,Distance));
            if (Energy<.01f)continue;
            FSpill Local{-800000-int64(N(0)),Pos,Color,Energy,Radius,float(N(7))};
            Local.Score=.113f*FMath::Max(0.f,1.f-Distance/2100.f);
            Fixtures.Add(Local);
        }
    }
    constexpr float Half[]={252,249,217,256,244,246,246,290,616,107,99,95,247,527,246,261,243,249};
    constexpr float Spread[]={76,71,65,75,68,67,67,71,94,0,0,0,67,87,65,73,69,68};
    constexpr float Height[]={59,74,66,55,54,62,62,78,72,87,96,85,65,81,62,67,68,52};
    constexpr FColor White(173,211,255),Red(255,28,11);
    const int32 Count=State.Data->GetIntegerField(TEXT("cars"));
    const float* V=State.Stream.GetData()+195;
    for(int32 I=0;I<Count;I++,V+=24)
    {
        const int32 Model=int32(V[1]);
        if(Model<0||Model>=UE_ARRAY_COUNT(Half)) continue;
        const int32 Key=int32(V[0]);
        const FVector P=Origin+FVector(V[2],V[3],V[4]),D=P-Camera;
        const float Dist=D.Length();
        const float Reach=Quality>=2?7800.f:5500.f;
        if(Key && Dist>Reach) continue;
        const bool bPlayer=Key==0;
        const bool bNarrow=Model==9||Model==10||Model==11;
        const float Fade=bPlayer?1.f:1.f-FMath::SmoothStep(Reach*.576f,Reach,Dist);
        const FQuat Q(V[5],V[6],V[7],V[8]);
        const FVector Face=Q.GetAxisX(),Right=Q.GetAxisY(),High=Q.GetAxisZ();
        const FVector Nose=P+Face*(Half[Model]+5.f)+High*Height[Model];
        const FVector Rear=P-Face*(Half[Model]+3.f)+High*(Height[Model]+8.f);
        const float Look=FVector::DotProduct((-D).GetSafeNormal(),Face);
        const float Lit=bIndoor?0.f:FMath::Max(.01f,(V[12]-.084f)*1.09f)*Fade;
        const float Brake=FMath::Clamp(V[11],0.f,1.f);
        const float Heat=Fade*FMath::Min(1.12f,Lit*.246f+Brake);
        const double Radius=20.+Dist*.007;
        const int64 Code=bPlayer?-100000:-((FMath::Abs(int64(Key))+20000000+(Key<0?99000000:0))*10);
        const bool bNear=FVector::DotProduct(D,Forward)>0. && Dist>229.f;
        if(Lit>.04f)
        {
            const bool bPair=!bNarrow&&bPlayer&&Quality>0;
            const float Angle=bNarrow?23.f:bPair?26.f:32.f;
            const float Intensity=(bPlayer?377.f:218.f)*Lit*(bPair?.721f:1.f);
            const int32 Seq=bPair?2:1;
            for(int32 J=0;J<Seq;J++)
            {
                const int S=bPair?J*2-1:0;
                const FVector A=Nose+Right*(S*Spread[Model]);
                const FRotator Rot=(Face+Right*(S*.054+V[16]*.102)-High*.079).Rotation();
                Beacons.Add({Code-J,A,FLinearColor(.737f,.89f,1.f),Intensity,bPlayer?4380.f:2720.f,9.f,Rot,Angle,bPlayer?1.f:.0f});
            }
        }
        if(Heat>.042f)
        {
            // The tail housings themselves are emissive. Put the reflected
            // spill over the wet road, clear of the paint and licence plate.
            const FVector Spill=Rear-Face*(bNarrow?33.:59.)-High*31.;
            Fixtures.Add({Code-2,Spill,FLinearColor(1.f,.021f,.005f),Heat*(bNarrow?13.f:24.f),335.f,39.f});
        }
        for(int32 S=-1;S<=1;S+=2)
        {
            if(bNarrow&&S>0)break;
            const FVector Offset=Right*(S*Spread[Model]);
            const FVector A=Nose+Offset;
            if(Lit>.028f&&bNear&&Look>.08f)
            {
                const float Shine=FMath::SmoothStep(.028f,.91f,Look)*Lit;
                Quad(A,Side*(Radius*3.91),Up*Radius,White,Shine*1.832f,3);
                Quad(A,Side*(Radius*3.44),Up*(Radius*3.44),White,Shine*(.13f+.223f*Weather.B),2);
            }
            if(Heat>.006f&&bNear&&Look<0.f)
                Quad(Rear+Offset,Side*(Radius*2.66),Up*(Radius*.84),Red,.81f*Heat*(-Look),3);
        }
        if((int32(V[10])&1024) && V[18]>.5f)
        {
            constexpr uint32 Colors[]={0xfff4d8,0x30f5db,0xffbb33,0xff5b20,0xf92f64,0xa99afe,0xc3fa45,0x141822};
            const uint32 C=Colors[int32(V[10])>>5&7];
            auto Neon=FLinearColor::FromSRGBColor(FColor(C>>16,C>>8,C));
            for(int S=-1;S<2;S+=2)
                Fixtures.Add({Code-4+S,P+Right*(S*86.)+High*13.,Neon,7.f*Fade,184.f,37.f});
        }
        if(V[14]>.5f)
        {
            const int S=FMath::Sin(23.*T)>0.?1:-1;
            const FVector Top=P+High*(Model==13?262.:167.)+Right*(S*47.);
            const FColor Dye=S>0?FColor(255,16,7):FColor(3,84,255);
            const float Bright=Fade*(.64f+.36f*FMath::Cos(42.*T));
            Fixtures.Add({Code-6,Top,FLinearColor::FromSRGBColor(Dye),243.f*Bright,1195.f,18.f});
            Quad(Top,Side*(Radius*4.29),Up*(Radius*2.77),Dye,Bright*3.f,3);
        }
    }
}
