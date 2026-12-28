#pragma once

#include "CoreMinimal.h"

DECLARE_LOG_CATEGORY_EXTERN(LogAtelier, Log, All);

namespace Atelier
{
    inline constexpr EObjectFlags OutputFlags = RF_Public|RF_Standalone|RF_Transactional;
    bool Save(UObject* Asset);
    template<class T> T* NewAsset(const FString& Sub, const FString& Name)
    {
        UPackage* Package = CreatePackage(*(TEXT("/Game/Generated/")+Sub+TEXT("/")+Name));
        Package->FullyLoad();
        T* Obj = NewObject<T>(Package,FName(*Name),OutputFlags);
        return Obj;
    }
    // Binary data is produced locally in the authoring workspace. Reject
    // inconsistent lengths before allocating render or import resources.
    struct FInput
    {
        const uint8* Ptr;
        const uint8* End;
        bool bOk = true;
        explicit FInput(const TArray<uint8>& Bytes): Ptr(Bytes.GetData()), End(Ptr+Bytes.Num()) {}
        template<class T> T Read()
        {
            T V{};
            if (End-Ptr < int64(sizeof(T))) { bOk=false; return V; }
            FMemory::Memcpy(&V,Ptr,sizeof(T));
            Ptr+=sizeof(T);
            return V;
        }
        bool Copy(void* Dest, int64 Count)
        {
            if (Count < 0 || End-Ptr < Count) { bOk=false; return false; }
            FMemory::Memcpy(Dest,Ptr,Count);
            Ptr+=Count;
            return true;
        }
        FString Name()
        {
            int32 Size=Read<int32>();
            if (Size<1 || Size>88 || Size>End-Ptr) { bOk=false; return {}; }
            FString S; S.Reserve(Size);
            for (int32 K=0; K<Size; ++K)
            {
                const TCHAR C=TCHAR(*Ptr++);
                if (!FChar::IsAlnum(C) && C!=TEXT('_')) { bOk=false; return {}; }
                S.AppendChar(C);
            }
            return S;
        }
    };
    bool BuildRig(FInput& Src);
    bool BuildProp(FInput& Src);
    bool BuildGroom(FInput& Src);
}
