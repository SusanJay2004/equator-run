using UnrealBuildTool;

public class Equator : ModuleRules
{
    public Equator(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] {
            "Core", "CoreUObject", "Engine", "InputCore", "Json", "RenderCore", "RHI",
            "ProceduralMeshComponent", "HairStrandsCore", "Slate", "SlateCore", "ApplicationCore",
            "Projects", "DeveloperSettings", "AudioMixer", "ImageWrapper"
        });
        if (Target.bBuildEditor)
        {
            PrivateDependencyModuleNames.AddRange(new[] {
                "UnrealEd", "AssetTools", "AssetRegistry", "MaterialEditor",
                "MeshDescription", "StaticMeshDescription"
            });
        }
    }
}
