#include "Transit.h"
#include "SimLink.h"
#include "Dom/JsonObject.h"
#include "IsleDirector.h"
#include "Equator.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

namespace
{
    struct FAlignment
    {
        char Label[16];
        uint32 Length;
        float Period;
        float Reach;
        uint32 Steps,Cars,UseHour;
    };
    static_assert(sizeof(FAlignment)==40);
}

FTransform FIslandTransit::FLine::Pose(const FEntry& Entry,double Time) const
{
    const double Step=FMath::Fmod(Time,double(Seconds))*Frames/Seconds;
    const int32 Index=FMath::Clamp(int32(Step),0,Frames-1);
    const FTransform3f& A=Entry.Frames[Index];
    const FTransform3f& B=Entry.Frames[Index+1==Frames?0:Index+1];
    FTransform3f Out;
    Out.Blend(A,B,float(Step-Index));
    return FTransform(Out);
}

bool FIslandTransit::Load()
{
    TArray<uint8> Bytes;
    return FFileHelper::LoadFileToArray(Bytes,*(FPaths::ProjectContentDir()/TEXT("IsleData/Transit.ert")))&&Read(Bytes);
}

bool FIslandTransit::Read(TConstArrayView<uint8> Bytes)
{
    Groups.Reset();
    if(Bytes.Num()<8||FMemory::Memcmp(Bytes.GetData(),"ERT6",4))return false;
    uint32 Lines=0;
    FMemory::Memcpy(&Lines,&Bytes[4],4);
    if(!Lines||Lines>256)return false;
    int32 Pos=8,Total=0;
    for(uint32 N=0;N<Lines;++N)
    {
        if(Bytes.Num()-Pos<int32(sizeof(FAlignment)))return false;
        FAlignment Meta;
        FMemory::Memcpy(&Meta,&Bytes[Pos],sizeof(FAlignment));
        Pos+=sizeof(FAlignment);
        if(Meta.Label[15] || !Meta.Length || Meta.Length%4 || Meta.Steps>8192 || Meta.Steps<4
            || !Meta.Cars || Meta.Cars>128 || !(Meta.Period>0.f && Meta.Period<86401.f)
            || !(Meta.Reach>0.f && Meta.Reach<7500.f) || Meta.UseHour>1
            || int64(Meta.Length)+40LL*Meta.Steps*Meta.Cars>Bytes.Num()-Pos)return false;
        auto& Line=Groups.AddDefaulted_GetRef();
        Line.Name=ANSI_TO_TCHAR(Meta.Label);
        Line.Geometry=MakeShared<FQuayMeshData>();
        if(!Line.Geometry->Decode(Bytes.Slice(Pos,Meta.Length),FVector::ZeroVector))return false;
        Pos+=Meta.Length;
        Line.Frames=int32(Meta.Steps);
        Line.Seconds=Meta.Period;
        Line.Radius=Meta.Reach*100.f;
        Line.bLocalTime=Meta.UseHour!=0;
        Line.Entries.SetNum(Meta.Cars);
        for(auto& Car:Line.Entries)
        {
            Car.Frames.Reserve(Line.Frames);
            ++Total;
            for(int32 K=0;K<Line.Frames;++K,Pos+=40)
            {
                const auto* Row=reinterpret_cast<const float*>(&Bytes[Pos]);
                FVector3f Point(Row[0],Row[1],Row[2]),Scale(Row[7],Row[8],Row[9]);
                FQuat4f Bearing(Row[3],Row[4],Row[5],Row[6]);
                if(Point.ContainsNaN()||Scale.ContainsNaN()||Scale.GetMin()<=0
                    || Bearing.ContainsNaN()||!Bearing.IsNormalized())return false;
                Line.Region+=FVector(Point);
                Car.Frames.Emplace(Bearing,Point,Scale);
            }
        }
    }
    UE_LOG(LogEquator,Display,TEXT("Transit | %d service models | %d motions"),Groups.Num(),Total);
    return Pos==Bytes.Num();
}

void FIslandTransit::Frame(AIsleDirector* Owner,const FVector& Eye,const TArray<TObjectPtr<UMaterialInterface>>& Materials,
                          double Now,float LocalHour,int32 Detail)
{
    static constexpr float Ranges[]={.46f,.77f,1.f,1.27f};
    const float Scale=Ranges[FMath::Clamp(Detail,0,3)];
    const TSharedPtr<FJsonObject>* Cable=nullptr;
    if(Owner->Current&&Owner->Current->Data)
        Owner->Current->Data->TryGetObjectField(TEXT("cable"),Cable);
    const auto* Ride=Cable?Cable->Get():nullptr;
    for(auto& Line:Groups)
    {
        const double Dist=Line.Region.ComputeSquaredDistanceToPoint(Eye);
        const double Limit=Line.Radius*Scale;
        const bool bNear=Eye.Z<63000. && Dist<FMath::Square(Limit+12500.);
        if(!bNear&&!Line.bMounted)continue;
        const bool bLift=Line.Name==TEXT("Cable");
        const double Clock=bLift&&Ride?Ride->GetNumberField(TEXT("time")):
            Line.bLocalTime?FMath::Max(0.f,LocalHour):Now;
        const int32 Mounted=(bLift&&Ride&&FMath::Abs(Line.Seconds-Ride->GetNumberField(TEXT("period")))<.001)?
            int32(Ride->GetNumberField(TEXT("id"))):INDEX_NONE;
        int32 Pod=0;
        Line.bMounted=false;
        for(auto& Car:Line.Entries)
        {
            UQuayMesh* Mesh=Car.Part.Get();
            const FTransform Pose=bNear?Line.Pose(Car,Clock):FTransform::Identity;
            const bool bOn=Pod++!=Mounted&&bNear&&FVector::DistSquared(Eye,Pose.GetLocation())<FMath::Square(Limit+(Mesh?8600.:0.));
            if(!bOn)
            {
                if(Mesh){Mesh->DestroyComponent();Car.Part.Reset();}
                continue;
            }
            Line.bMounted=true;
            if(!Mesh)
            {
                Mesh=NewObject<UQuayMesh>(Owner);
                Mesh->SetMobility(EComponentMobility::Movable);
                Mesh->SetWorldTransform(Pose);
                Mesh->Bind(Line.Geometry,Materials);
                Mesh->RegisterComponent();
                Car.Part=Mesh;
            }
            else Mesh->SetWorldTransform(Pose);
        }
    }
}
