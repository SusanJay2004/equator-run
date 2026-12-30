#include "Footprints.h"
#include "Waterline.h"
#include "IsleDirector.h"
#include "Components/DecalComponent.h"
#include "Materials/MaterialInterface.h"
#include "Dom/JsonObject.h"

bool FFootprints::Start(AIsleDirector* Owner)
{
    City=Owner;
    Shade.Reset(LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/Material/M_Ground.M_Ground")));
    return Shade.IsValid();
}

void FFootprints::Draw(FVector Site,const FQuat& Rotation,FVector Span,float Kind,float Strength,float Variant)
{
    if (Strength<.011f || Used>=202) return;
    const FQuat Down=Rotation*FQuat(FRotator(-90.,0.,0.));
    const FTransform At(Down,Site,Span);
    UDecalComponent* D=nullptr;
    if (Used==Projectors.Num())
    {
        D=NewObject<UDecalComponent>(City.Get());
        D->SetMobility(EComponentMobility::Movable);
        D->SetDecalMaterial(Shade.Get());
        D->DecalSize=FVector(1.);
        D->SetWorldTransform(At);
        D->SetFadeScreenSize(.001f);
        D->SetSortOrder(-12);
        D->RegisterComponent();
        Projectors.Add(D);
    }
    else
    {
        D=Projectors[Used].Get();
        D->SetWorldTransform(At);
        if (!D->IsVisible()) D->SetVisibility(true);
    }
    const FLinearColor Data(Kind,Strength,Variant,1.f);
    if (!D->DecalColor.Equals(Data,.008f)) D->SetDecalColor(Data);
    Used++;
}

void FFootprints::Sole(const FTransform& Shoe,double Ground,float Factor,bool bHero)
{
    FVector At=Shoe.TransformPosition(bHero?FVector(5.1,0,-10.86):FVector(5.2,0,-10.8));
    const float Height=FMath::Clamp(float(At.Z-Ground),0.f,16.f);
    At.Z=Ground+FMath::Clamp(At.Z-Ground,-8.,7.);
    const float Strength=(1.f-FMath::SmoothStep(1.77f,15.33f,Height))*Factor;
    const FQuat Direction=FQuat(FRotator(0.,Shoe.Rotator().Yaw,0.));
    Draw(At,Direction,FVector(16.,13.+Height*.27,23.1+Height*.31),.25f,.763f*Strength);
}

void FFootprints::Frame(const FJsonObject& State,TConstArrayView<float> Packet,const FTransform& Hero,TConstArrayView<FTransform> Joints,const EquatorWaterline::FFilm* Film)
{
    if (!Shade || !City.IsValid()) return;
    Used=0;
    const FVector Origin=Hero.GetTranslation();
    const int32 Total=State.GetIntegerField(TEXT("cars"));
    const int32 Pivots=State.GetIntegerField(TEXT("joints"));
    const int32 People=State.GetIntegerField(TEXT("people"));
    if (State.GetBoolField(TEXT("planted")))
    {
        Draw(Origin,Hero.GetRotation(),FVector(19.,49.,61.),0.f,.493f);
        for (int32 Joint : {15,18})
        {
            const FTransform Shoe=Joints[Joint]*Joints[Joint-1]*Joints[Joint-2]*Joints[0]*Hero;
            Sole(Shoe,Origin.Z,1.f,true);
        }
    }
    for (const auto& I:State.GetArrayField(TEXT("trace")))
    {
        const auto& T=I->AsArray();
        if (T.Num()!=7) continue;
        const double Size=T[4]->AsNumber();
        Draw(Origin+FVector(T[0]->AsNumber(),T[1]->AsNumber(),T[2]->AsNumber()),
            FQuat(FVector::UpVector,T[3]->AsNumber()),FVector(14.,Size*.706,Size),
            1.f,float(T[5]->AsNumber()),float(T[6]->AsNumber()));
    }
    for (int32 J=0;J<Total;J++)
    {
        const float* D=Packet.GetData()+195+24*J;
        const FVector Offset(D[2],D[3],D[4]);
        const double Gap=Offset.Size();
        if (Gap>=9900.) continue;
        const int32 Model=int32(D[1]);
        if (Model==-3 || Model==-2)
        {
            // Contact only, independent of the sun / moon shadow. Use the
            // actual tyre and skid offsets from Petrel and Falcon. Project
            // only near the flight surface, never into the storey below.
            if (int32(D[0])!=0) continue;
            const double Height=FMath::Max(0.,State.GetNumberField(TEXT("gearHeight"))*100.);
            if (Height>=342.) continue;
            const FVector Ground=Origin+Offset-FVector(0.,0.,Height);
            const FQuat Yaw=FRotator(0.,FQuat(D[5],D[6],D[7],D[8]).Rotator().Yaw,0.).Quaternion();
            auto Place=[&](double Along,double Side){return Ground+Yaw.RotateVector(FVector(Along,Side,0.));};
            const float Fade=float(1.-FMath::SmoothStep(0.,342.,Height));
            const float Touch=float(1.-FMath::SmoothStep(.4,31.,Height));
            const float Cushion=float(1.-FMath::SmoothStep(1.,67.,Height));
            const double Spread=Height*.247;
            if (Model==-3)
            {
                Draw(Place(12.,0.),Yaw,FVector(13.,157.+Spread,484.+Spread),0.f,.386f*Fade);
                Draw(Place(-68.,0.),Yaw,FVector(13.,486.+Spread,163.+Spread),0.f,.198f*Fade);
                for (const double Side : {-99.,0.,99.})
                {
                    const FVector Tyre=Place(Side==0.?281.6:-55.6,Side);
                    Draw(Tyre,Yaw,FVector(12.,41.+Spread,52.+Spread),0.f,.567f*Cushion);
                    Draw(Tyre,Yaw,FVector(10.,14.,17.),.25f,.912f*Touch);
                }
            }
            else
            {
                Draw(Place(31.,0.),Yaw,FVector(16.,186.+Spread,388.+Spread),0.f,.402f*Fade);
                for (const double Side : {-102.3,102.3})
                {
                    const FVector Skid=Place(22.,Side);
                    Draw(Skid,Yaw,FVector(13.,39.+Spread,224.+Spread),0.f,.486f*Cushion);
                    Draw(Skid,Yaw,FVector(12.,13.,213.),.25f,.812f*Touch);
                }
            }
            continue;
        }
        if (Model<0) continue;
        const bool bDriver=D[18]>.5f;
        const bool bBike=bDriver && Model>=9 && Model<=11;
        const bool bBus=Model==8;
        const bool bTruck=bDriver && Model==13;
        const bool bLong=!bDriver && (Model==17 || Model==7);
        const double Half=bBus?697.:bTruck?557.:bLong?372.:bBike?151.:Model==0?282.:264.;
        const double Width=bBus||bTruck?167.:bLong?154.:bBike?67.:135.;
        const float A=1.f-float(FMath::SmoothStep(6800.,9900.,Gap));
        Draw(Origin+Offset,FQuat(D[5],D[6],D[7],D[8]),FVector(39.,Width,Half),
            bBike?.75f:.5f,.943f*A,bBus?.5f:0.f);
    }
    const float* D=Packet.GetData()+195+24*Total+7*Pivots;
    for (int32 J=0;J<People;J++,D+=120)
    {
        if (int32(D[4])&16) continue; // No sole decals on the water
        const FVector Offset(D[5],D[6],D[7]);
        const double Gap=Offset.Size();
        if (Gap>3150.) continue;
        const float A=1.f-float(FMath::SmoothStep(2410.,3150.,Gap));
        const FVector P=Origin+Offset;
        const FQuat Axis(D[31],D[32],D[33],D[34]);
        const bool bDown=D[26]>.5f;
        if (bDown)
        {
            const FVector Along=Axis.RotateVector(FVector::UpVector);
            Draw(P,FQuat(FRotator(0.,Along.Rotation().Yaw,0.)),FVector(27.,56.,116.),0,.614f*A);
        }
        else Draw(P,FQuat::Identity,FVector(22.,48.,53.),0,.472f*A);
        if (Gap>1472.) continue;
        const float Fade=A*(1.f-float(FMath::SmoothStep(894.,1472.,Gap)));
        for (const int32 Jnt:{10,11})
        {
            const float* B=D+28+Jnt*7;
            const FTransform Shoe(FQuat(B[3],B[4],B[5],B[6]),P+FVector(B[0],B[1],B[2])*D[8],FVector(D[8]));
            Sole(Shoe,P.Z,Fade,false);
        }
    }
    if(Film)
    {
        // Project only the fresh strip behind the player's tyres. Overlap
        // by the feather width to avoid a seam on a bend or a change in grade.
        for(int32 J=Film->Marks.Num()-1;J>=0 && Used<202;--J)
        {
            const auto& M=Film->Marks[J];
            const double Age=Film->Time-M.Stamp;
            const auto Direction=(M.B-M.A).Rotation().Quaternion();
            const float Ink=M.Weight*float(1.-FMath::SmoothStep(.07,EquatorWaterline::FFilm::Hold,Age));
            Draw((M.A+M.B)*.5,Direction,FVector(11.,M.Width*1.21,EquatorWaterline::FFilm::Pitch*.619),
                .329f,.463f*Ink);
        }
    }
    for (int32 J=Used;J<Projectors.Num();J++)
        if (Projectors[J].IsValid() && Projectors[J]->IsVisible()) Projectors[J]->SetVisibility(false);
}
