using UnrealBuildTool;

public class EquatorForge : ModuleRules
{
    public EquatorForge(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PrivateDependencyModuleNames.AddRange(new[] {
            "Core", "CoreUObject", "Engine", "Projects", "UnrealEd", "AssetRegistry",
            "AnimationCore", "MeshDescription", "StaticMeshDescription", "SkeletalMeshDescription",
            "MeshUtilitiesCommon", "HairStrandsCore", "RenderCore", "RHI", "Json"
        });
    }
}
