#include "StreetCastCommandlet.h"
#include "Atelier.h"
#include "AssetCompilingManager.h"
#include "AssetRegistry/AssetRegistryModule.h"
#include "UObject/SavePackage.h"
#include "Misc/PackageName.h"
#include "Modules/ModuleManager.h"

IMPLEMENT_MODULE(FDefaultModuleImpl, EquatorForge);
DEFINE_LOG_CATEGORY(LogAtelier);

bool Atelier::Save(UObject* Obj)
{
    FAssetCompilingManager::Get().FinishAllCompilation();
    UPackage* Package=Obj->GetOutermost();
    FAssetRegistryModule::AssetCreated(Obj);
    Package->MarkPackageDirty();
    const FString File=FPackageName::LongPackageNameToFilename(Package->GetName(),FPackageName::GetAssetPackageExtension());
    FSavePackageArgs SaveArgs;
    SaveArgs.TopLevelFlags=RF_Public|RF_Standalone;
    SaveArgs.SaveFlags=SAVE_NoError;
    const bool bOk=UPackage::SavePackage(Package,Obj,*File,SaveArgs);
    UE_LOG(LogAtelier,Display,TEXT("%s %s"),bOk?TEXT("saved"):TEXT("failed"),*Obj->GetPathName());
    return bOk;
}

UStreetCastCommandlet::UStreetCastCommandlet()
{
    IsClient=false;
    IsServer=false;
    IsEditor=true;
    LogToConsole=true;
}
int32 UStreetCastCommandlet::Main(const FString& Args)
{
    FString Files;
    if (!FParse::Value(*Args,TEXT("From="),Files,false)) return 2;
    TArray<FString> Parts;
    Files.ParseIntoArray(Parts,TEXT("+"),true);
    if (!Parts.Num()) return 3;
    const FString Dir=FPlatformMisc::GetEnvironmentVariable(TEXT("EQUATOR_WORK"))/TEXT("Cast");
    for (const FString& File: Parts)
    {
        if (File!=FPaths::GetCleanFilename(File)) return 4;
        TArray<uint8> Bytes;
        if (!FFileHelper::LoadFileToArray(Bytes,*(Dir/File))) return 5;
        UE_LOG(LogAtelier,Display,TEXT("opening %s bytes=%d"),*File,Bytes.Num());
        Atelier::FInput Src(Bytes);
        const uint32 Type=Src.Read<uint32>();
        bool bSaved=false;
        if (Type==0x36524145u) bSaved=Atelier::BuildRig(Src);
        if (Type==0x36534145u) bSaved=Atelier::BuildProp(Src);
        if (Type==0x36474145u) bSaved=Atelier::BuildGroom(Src);
        if (!Src.bOk || Src.Ptr!=Src.End || !bSaved)
        {
            UE_LOG(LogAtelier,Error,TEXT("failed %s at %lld / %d"),*File,int64(Src.Ptr-Bytes.GetData()),Bytes.Num());
            return 6;
        }
        CollectGarbage(RF_NoFlags);
    }
    return 0;
}
