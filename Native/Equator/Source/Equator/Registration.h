#pragma once
#include "CoreMinimal.h"

// A fictional 2070 series. Digits, A-Z and a space occupy cells
// 0..36 on a shared type sheet. Pack 3 characters in a precise float.
// Numbers are for in-game continuity only, independent of the paint.
struct FVehicleMark
{
    static FLinearColor Design(int32 Identity,int32 Body)
    {
        const uint32 Code=uint32(Identity)&8191u;
        const uint32 Kind=uint32(Body==17?3:Body==16?1:Body==14||Body==15?0:FMath::Max(0,Body));
        constexpr char Alphabet[]="BCDEFGHJKLMNPRSTUVWXYZ";
        constexpr uint32 N=UE_ARRAY_COUNT(Alphabet)-1;
        auto Letter=[](char V){return V==' '?36:V-'A'+10;};
        char A='S',B='E',C='R',Suffix='R';
        const uint32 Colour=(Code*23+Kind*11+3)%17;
        uint32 Digits=2070;
        if(Code!=8191)
        {
            const uint32 Seed=Code*5897u+Kind*9551u;
            B=Alphabet[(Seed/19)%N];C=Alphabet[(Seed/137+7)%N];
            Suffix=Alphabet[(Seed/1733+11)%N];
            // Odd stride visits every serial once for a given model.
            Digits=1000+((Code*1879u+Kind*37u)&8191u);
        }
        if(Kind==8){B='G';C=' ';}
        else if(Kind==5)B='H';
        else if(Kind==7||Kind==13)A='G';
        else if(Kind==9||Kind==10)A='F';
        const bool bFilm=Colour<9 && Code!=8191;
        return FLinearColor(float((Letter(A)*40+Letter(B))*40+Letter(C)),float(Digits),
                            float(Letter(Suffix)+(bFilm?40:0)),1.f);
    }
};
