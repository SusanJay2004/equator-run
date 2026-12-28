#include "StreetTiming.h"
#include "PartyStream.h"
#include "Dom/JsonObject.h"

namespace EquatorTiming
{
using FArray=TArray<TSharedPtr<FJsonValue>>;
constexpr int32 Body=195,Car=24,Guest=120;
void Match(TArray<int32>& Indices,const float* A,const float* B,int32 OffsetA,int32 OffsetB,int32 CountA,int32 CountB,int32 Stride)
{
    TMap<int32,int32> Keys;
    Keys.Reserve(CountA);
    for (int32 I=0;I<CountA;I++,OffsetA+=Stride)
        Keys.Add(int32(A[OffsetA]),OffsetA);
    for (int32 I=0;I<CountB;I++,OffsetB+=Stride)
    {
        const int32* Found=Keys.Find(int32(B[OffsetB]));
        Indices.Add(Found && A[*Found+1]==B[OffsetB+1]?*Found:INDEX_NONE);
    }
}
void Lerp3(float* Now,const float* Old,float T)
{
    for (int32 K=0;K<3;K++) Now[K]=FMath::Lerp(Old[K],Now[K],T);
}
void BlendRotation(float* Now,const float* Old,float T)
{
    const FQuat4f P(Old[0],Old[1],Old[2],Old[3]),Q(Now[0],Now[1],Now[2],Now[3]);
    const float Cos=P|Q;
    // A fast spinning wheel can already have passed half a revolution.
    // Keep the sampled orientation when the shortest arc is ambiguous.
    if (T>1 && FMath::Abs(Cos)<.533f) return;
    const FQuat4f Unit=FQuat4f::FastLerp(P,Q,T).GetNormalized();
    Now[0]=Unit.X;Now[1]=Unit.Y;Now[2]=Unit.Z;Now[3]=Unit.W;
}
void BlendBones(float* Now,const float* Then,int32 Count,float T)
{
    for (int32 J=0;J<Count;J++,Now+=7,Then+=7)
    {
        Lerp3(Now,Then,T);
        BlendRotation(Now+3,Then+3,T);
    }
}
void Field(FJsonObject& Out,const FJsonObject& Previous,const TCHAR* Key,double T,bool bCamera)
{
    const auto& A=Previous.GetArrayField(Key);
    const auto& B=Out.GetArrayField(Key);
    FArray Array;
    Array.Reserve(B.Num());
    auto Push=[&](double V){Array.Add(MakeShared<FJsonValueNumber>(V));};
    for(int32 J=0;J<3;J++) Push(FMath::Lerp(A[J]->AsNumber(),B[J]->AsNumber(),T));
    if (bCamera)
    {
        for(int32 J=3;J<=5;J++)
        {
            const double Start=A[J]->AsNumber();
            const double Diff=FMath::UnwindRadians(B[J]->AsNumber()-Start);
            Push(Start+Diff*T);
        }
        Push(FMath::Lerp(A[6]->AsNumber(),B[6]->AsNumber(),T));
    }
    else
    {
        const FQuat QA(A[3]->AsNumber(),A[4]->AsNumber(),A[5]->AsNumber(),A[6]->AsNumber());
        const FQuat QB(B[3]->AsNumber(),B[4]->AsNumber(),B[5]->AsNumber(),B[6]->AsNumber());
        const FQuat Axis=FQuat::FastLerp(QA,QB,T).GetNormalized();
        Push(Axis.X); Push(Axis.Y); Push(Axis.Z); Push(Axis.W);
        Array.Add(B[7]);
    }
    Out.SetArrayField(Key,MoveTemp(Array));
}

// A passenger camera can move 2.4 m in one display interval. Use the
// exact camera timestamp for every persistent carriage and sliding leaf.
// Never extrapolate a newly arrived model, a replaced LOD or a teleport.
void Props(FJsonObject& Out,const FJsonObject& Prev,double T)
{
    constexpr int32 Stride=12;
    const FArray *A=nullptr,*B=nullptr;
    if(!Prev.TryGetArrayField(TEXT("sets"),A)||!Out.TryGetArrayField(TEXT("sets"),B)||
        A->IsEmpty()||B->IsEmpty()||A->Num()%Stride||B->Num()%Stride||
        A->Num()>Stride*640||B->Num()>Stride*640) return;
    TMap<int32,int32> Last;
    Last.Reserve(A->Num()/Stride);
    for(int32 J=0;J<A->Num();J+=Stride) Last.Add(int32((*A)[J]->AsNumber()),J);
    FArray Frames=*B;
    bool bMoved=false;
    for(int32 J=0;J<B->Num();J+=Stride)
    {
        const int32* L=Last.Find(int32((*B)[J]->AsNumber()));
        if(!L||(*A)[*L+1]->AsNumber()!=(*B)[J+1]->AsNumber()) continue;
        auto Before=[&](int32 I){return (*A)[*L+I]->AsNumber();};
        auto Now=[&](int32 I){return (*B)[J+I]->AsNumber();};
        if(FMath::Abs(Before(2)-Now(2))>1500.||FMath::Abs(Before(3)-Now(3))>1500.||
           FMath::Abs(Before(4)-Now(4))>1500.) continue;
        for(int32 I=2;I<8;I++)
        {
            const double Start=Before(I),End=Now(I);
            if(Start==End) continue;
            Frames[J+I]=MakeShared<FJsonValueNumber>(Start+(I<5?End-Start:FMath::UnwindDegrees(End-Start))*T);
            bMoved=true;
        }
    }
    if(bMoved) Out.SetArrayField(TEXT("sets"),MoveTemp(Frames));
}

bool Compatible(const FJsonObject& A,const FJsonObject& B)
{
    for (const TCHAR* Flag:{TEXT("warp"),TEXT("actor"),TEXT("joints")})
        if (A.GetIntegerField(Flag)!=B.GetIntegerField(Flag)) return false;
    for (const TCHAR* Flag:{TEXT("foot"),TEXT("cockpit")})
        if (A.GetBoolField(Flag)!=B.GetBoolField(Flag)) return false;
    for (const TCHAR* Key:{TEXT("place"),TEXT("lens")})
    {
        const auto& Start=A.GetArrayField(Key);
        const auto& End=B.GetArrayField(Key);
        if (Start.Num()!=End.Num() || End.Num()!=(Key[0]=='p'?8:7)) return false;
        for (int32 J=0;J<3;J++)
            if (FMath::Abs(Start[J]->AsNumber()-End[J]->AsNumber())>1300.) return false;
        if (Key[0]=='l' && FMath::Abs(FMath::UnwindRadians(Start[3]->AsNumber()-End[3]->AsNumber()))>1.32) return false;
    }
    return true;
}
}

void FStreetTiming::Push(FSimPtr Sample,double Seconds)
{
    using namespace EquatorTiming;
    Before=MoveTemp(After);
    After=MoveTemp(Sample);
    Span=Seconds-At;
    At=Seconds;
    Matches.Reset();
    if (!Before || !After || !Before->Data || !After->Data || Span<.003 || Span>.102 ||
        !Compatible(*Before->Data,*After->Data))
    {
        Before.Reset();
        return;
    }
    Cars=After->Data->GetIntegerField(TEXT("cars"));
    Joints=After->Data->GetIntegerField(TEXT("joints"));
    People=After->Data->GetIntegerField(TEXT("people"));
    const int32 Then=Before->Data->GetIntegerField(TEXT("cars"));
    const int32 Crowd=Before->Data->GetIntegerField(TEXT("people"));
    auto Valid=[&](int32 M,int32 N,int32 Length)
    {
        return M>=0 && M<=280 && N>=0 && N<=272 && Joints>=0 && Joints<=160 && Length>=Body+M*Car+Joints*7+N*Guest;
    };
    if (!Valid(Then,Crowd,Before->Stream.Num()) || !Valid(Cars,People,After->Stream.Num()))
    {
        Before.Reset(); return;
    }
    const float* A=Before->Stream.GetData();
    const float* B=After->Stream.GetData();
    Match(Matches,A,B,Body,Body,Then,Cars,Car);
    Match(Matches,A,B,Body+Then*Car+Joints*7,Body+Cars*Car+Joints*7,Crowd,People,Guest);
}

FSimPtr FStreetTiming::Present(double Seconds) const
{
    using namespace EquatorTiming;
    if (!Before || !After) return After;
    const double Ratio=1.+FMath::Clamp((Seconds-At)/Span,-1.,FMath::Min(1.13,.029/Span));
    if (FMath::IsNearlyEqual(Ratio,1.,.001)) return After;
    FSimPtr P=MakeShared<FSimFrame,ESPMode::ThreadSafe>();
    P->Data=MakeShared<FJsonObject>();
    // Keep event lists and HUD fields discrete. No new event is emitted
    // when filling a GPU frame.
    P->Data->Values=After->Data->Values;
    P->Shop=After->Shop;
    Field(*P->Data,*Before->Data,TEXT("place"),Ratio,false);
    Field(*P->Data,*Before->Data,TEXT("lens"),Ratio,true);
    Props(*P->Data,*Before->Data,Ratio);
    P->Stream=After->Stream;
    P->ReceivedAt=After->ReceivedAt;
    const float T=float(Ratio);
    const float Pose=FMath::Min(T,1.66f);
    const float* A=Before->Stream.GetData();
    float* B=P->Stream.GetData();
    BlendBones(B,A,27,Pose);
    for (int32 I=0;I<Cars;I++)
    {
        const int32 Index=Matches[I];
        if (Index==INDEX_NONE) continue;
        const float* Old=A+Index;
        float* Now=B+Body+I*Car;
        if (Old[18]!=Now[18] && !FPartyStream::Driver(int(Now[0]))) continue;
        if (FPartyStream::Driver(int(Now[0])) && FVector3f::DistSquared(FVector3f(Old[2],Old[3],Old[4]),FVector3f(Now[2],Now[3],Now[4]))>1.44e6f) continue;
        Lerp3(Now+2,Old+2,T);
        BlendRotation(Now+5,Old+5,T);
        Now[15]=Old[15]+T*FMath::UnwindRadians(Now[15]-Old[15]);
        Now[16]=FMath::Lerp(Old[16],Now[16],Pose);
    }
    if (Joints && Cars>0 && Matches[0]==Body)
    {
        const int32 Then=Before->Data->GetIntegerField(TEXT("cars"));
        BlendBones(B+Body+Cars*Car,A+Body+Then*Car,Joints,Pose);
    }
    for (int32 I=0;I<People;I++)
    {
        const int32 Index=Matches[Cars+I];
        if (Index==INDEX_NONE) continue;
        const float* Old=A+Index;
        float* Now=B+Body+Cars*Car+Joints*7+I*Guest;
        Lerp3(Now+5,Old+5,T);
        // Crossing a hair detail boundary does not alter the pose or
        // held prop. Preserve the same interpolated body during the swap.
        if (Now[26]!=Old[26] || ((int32(Now[4])^int32(Old[4]))&7)!=0) continue;
        BlendBones(Now+28,Old+28,13,Pose);
    }
    const FArray* OldParty=nullptr;
    const FArray* NewParty=nullptr;
    if(After->Data->TryGetArrayField(TEXT("party"),NewParty) && NewParty && !NewParty->IsEmpty() &&
        Before->Data->TryGetArrayField(TEXT("party"),OldParty) && OldParty && !OldParty->IsEmpty())
    {
        const int32 PrevBase=Body+Before->Data->GetIntegerField(TEXT("cars"))*Car+Joints*7+Before->Data->GetIntegerField(TEXT("people"))*Guest;
        const int32 NextBase=Body+Cars*Car+Joints*7+People*Guest;
        for(const auto& Raw:*NewParty)
        {
            const auto& Entry=*Raw->AsObject();
            const int32 Peer=Entry.GetIntegerField(TEXT("id"));
            const auto New=FPartyStream::Read(P->Stream,NextBase+Entry.GetIntegerField(TEXT("at")));
            if(New.IsEmpty()) continue;
            for(const auto& Was:*OldParty)
            {
                const auto& Past=*Was->AsObject();
                if(Past.GetIntegerField(TEXT("id"))!=Peer || Past.GetIntegerField(TEXT("actor"))!=Entry.GetIntegerField(TEXT("actor"))
                    || Past.GetIntegerField(TEXT("model"))!=Entry.GetIntegerField(TEXT("model"))) continue;
                const auto Old=FPartyStream::Read(Before->Stream,PrevBase+Past.GetIntegerField(TEXT("at")));
                if (Old.Num()!=New.Num() || FMath::Abs(New[0]-Old[0])>1200.f ||
                    FMath::Abs(New[1]-Old[1])>1200.f || FMath::Abs(New[2]-Old[2])>1200.f)break;
                float* Out=B+NextBase+Entry.GetIntegerField(TEXT("at"));
                BlendBones(Out,Old.GetData(),1,T);
                BlendBones(Out+FPartyStream::Rig,Old.GetData()+FPartyStream::Rig,27,Pose);
                BlendBones(Out+FPartyStream::Values,Old.GetData()+FPartyStream::Values,int32(Old[FPartyStream::Count]),Pose);
                break;
            }
        }
    }
    return P;
}
