using UnrealBuildTool;

public class EquatorEditorTarget : TargetRules
{
    public EquatorEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("Equator");
        ExtraModuleNames.Add("EquatorForge");
    }
}
