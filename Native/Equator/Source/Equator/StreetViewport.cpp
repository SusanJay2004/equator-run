#include "StreetViewport.h"

bool UStreetViewport::Accept(TCHAR C)
{
    return FChar::IsAlnum(C) || (C>=0x3400 && C<=0x9fff) || C==TCHAR('=')
        || C==TCHAR(' ') || C==TCHAR('-') || C==TCHAR('.') || C==TCHAR(',')
        || C==0xFF0C || C==TCHAR('\'') || C==0x2019;
}

FString UStreetViewport::MapPaste(const FString& Raw)
{
    if(Raw.Len()>80)return {};
    FString Value=Raw.TrimStartAndEnd();
    if(Value.Len()>40)return {};
    for(TCHAR C:Value)if(!Accept(C))return {};
    return Value;
}

bool UStreetViewport::InputChar(FViewport* View,int32 ControllerId,TCHAR Character)
{
    if(!bSearch)return Super::InputChar(View,ControllerId,Character);
    if(Typed.Len()<40 && Accept(Character))Typed.AppendChar(Character);
    return true;
}
