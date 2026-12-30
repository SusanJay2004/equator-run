#pragma once

#include "CoreMinimal.h"

namespace EquatorUI
{
// The font and available width belong to the canvas. Return actual line
// positions here so the following ticket rows use the very same layout.
template <class Measure, class Draw>
int32 FlowCopy(const FString& Value,double Width,Measure SizeOf,Draw Emit)
{
    const int32 N=Value.Len();
    const auto Gap=[](TCHAR C){return C==' '||C=='\t'||C==0x3000||C==0x00a0;};
    const auto Inline=[](TCHAR C){
        return (C>='0'&&C<='9')||(C>='A'&&C<='Z')||(C>='a'&&C<='z')||
            C=='$'||C==','||C=='.'||C=='-'||C=='/'||C==':'||C=='\''||C=='%';
    };
    const auto Newline=[](TCHAR C){return C=='\r'||C=='\n';};
    int32 Start=0,Lines=0;
    while(Start<N)
    {
        while(Start<N&&Gap(Value[Start]))++Start;
        if(Start==N)break;
        int32 End=Start;
        while(End<N&&!Newline(Value[End]))
        {
            if(End>Start&&SizeOf(Value.Mid(Start,End-Start+1))>Width)break;
            ++End;
        }
        if(End<N&&!Newline(Value[End]))
        {
            // Keep units such as 2070, S$1,580 and AK-47 together. A run
            // wider than a whole column still makes forward progress.
            int32 Break=End;
            if(Inline(Value[End]))while(Break>Start&&Inline(Value[Break-1]))--Break;
            if(Break>Start)End=Break;
            if(End>Start+1&&FCString::Strchr(TEXT("（「《『【“‘"),Value[End-1]))--End;
            if(Gap(Value[End])&&End>Start+1&&Value[End-1]>='A'&&Value[End-1]<='Z'
               &&Gap(Value[End-2]))--End;
            if(FCString::Strchr(TEXT("。，？！、」』）》】”；：…"),Value[End]))++End;
        }
        int32 Trim=End;
        while(Trim>Start&&Gap(Value[Trim-1]))--Trim;
        Emit(Value.Mid(Start,Trim-Start),Lines++);
        Start=End;
        while(Start<N&&Gap(Value[Start]))++Start;
        if(Start<N&&Newline(Value[Start]))
        {
            if(Value[Start++]=='\r'&&Start<N&&Value[Start]=='\n')++Start;
        }
    }
    return Lines;
}
}
