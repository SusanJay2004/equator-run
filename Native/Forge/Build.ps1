param(
 [string]$Engine = "$env:USERPROFILE\Epic Games\UE_5.9",
 [string]$Studio = "D:\EquatorStudio",
 [ValidateSet('Editor','Game','Ship','Sync','Cook','Release','Run','Import','Play','Audit')][string]$Task='Editor',
 [string]$Python='',
 [string[]]$Extra=@(),
 [int]$Parallel=4
)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$Source = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\Equator'))
$Project = Join-Path $Studio Equator
$Game = Join-Path $Project Equator.uproject
$Ue = Join-Path $Engine Engine
$Editor = Join-Path $Ue 'Binaries\Win64\UnrealEditor-Cmd.exe'
$Work = Join-Path $Studio Work
$Shipping = $Task -in @('Ship','Release')
$Cfg = if($Shipping){'Shipping'}else{'Development'}
$Log = Join-Path $Studio Logs
$env:EQUATOR_WORK = $Work
$env:EQUATOR_CONTENT = Join-Path $Project Content
$env:EQUATOR_REPO = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$env:DOTNET_CLI_TELEMETRY_OPTOUT='1'
$env:DOTNET_NOLOGO = '1'
$env:TEMP = Join-Path $Studio Temp
$env:TMP = $env:TEMP
[Environment]::SetEnvironmentVariable("UE-LocalDataCachePath", (Join-Path $Studio 'DDC'), 'Process')
foreach($Folder in @($Project, $Work, $Log, $env:TEMP, "$Studio\DDC", "$Project\Content\Generated", "$Project\Content\IsleData","$Project\Content\Runtime")){
 [IO.Directory]::CreateDirectory($Folder) | Out-Null
}
if($Task -in @('Sync','Editor','Game','Ship','Release','Cook')){
 if($Source -ne $Project){
  foreach($Path in @('Source','Config','Content\Splash','Build\Windows','Equator.uproject')){
   Get-ChildItem -LiteralPath (Join-Path $Source $Path) -File -Recurse | ForEach-Object {
    $target = Join-Path $Project $_.FullName.Substring($Source.Length + 1)
    $update = -not [IO.File]::Exists($target)
    if(!$update){$update = ((Get-FileHash -LiteralPath $target).Hash -ne (Get-FileHash -LiteralPath $_.FullName).Hash)}
    if($update){
     [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target)) | Out-Null
     Copy-Item -LiteralPath $_.FullName -Destination $target -Force
    }
   }
  }
 }
}
if($Task -eq 'Sync'){exit 0}
if(!(Test-Path -LiteralPath $Game)){throw "Sync the project first"}
if($Task -in @('Play','Cook','Release')){
 & node (Join-Path $PSScriptRoot 'compile.mjs') runtime
 if($LASTEXITCODE -ne 0){throw "Building the simulation failed"}
}
if($Task -in @('Editor','Game','Ship')){
 $Name=if($Task -eq 'Editor'){'EquatorEditor'}else{'Equator'}
 & "$Ue\Build\BatchFiles\Build.bat" $Name Win64 $Cfg "-Project=$Game" -WaitMutex -NoHotReloadFromIDE "-MaxParallelActions=$Parallel" -NoUBA "-Log=$Log\$Name-$Cfg.log" @Extra
 exit $LASTEXITCODE
}
$common=@('-unattended','-NoSound','-NoSplash','-NoP4','-NoCrashDialog','-NoLiveCoding','-UTF8Output','-stdout','-FullStdOutLogOutput','-NoScreenMessages','-NoVerifyGC','-NoAnalytics',"-abslog=$Log\UE-$Task.log","-LocalDataCachePath=$Studio\DDC")
if($Task -eq 'Cook' -or $Task -eq 'Release'){
 $Output=Join-Path $Studio $(if($Shipping){'Shipment'}else{'Builds'})
 $ShaderFailures = [Collections.Generic.HashSet[string]]::new()
 & "$Ue\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$Game" -nop4 -utf8output -platform=Win64 "-clientconfig=$Cfg" -nocompileeditor -skipbuildeditor -skipbuild -cook -map=/Engine/Maps/Entry -stage -pak -iostore -compressed -archive "-archivedirectory=$Output" -unattended -CrashReporter=false -nodebuginfo @Extra | ForEach-Object {
  if($_ -match 'Failed to compile Material|Default Material will be used in game|/Engine/Generated/Material\.ush[(:].*error'){[void]$ShaderFailures.Add([string]$_)}
  Write-Output $_
 }
 $CookResult = $LASTEXITCODE
 if($ShaderFailures.Count -gt 0){
  $ShaderFailures | Select-Object -First 5 | Write-Output
  throw "Unreal substituted a fallback material during cook. Do not distribute this package."
 }
 if($CookResult -eq 0){
  $Bin = Join-Path $Output Windows
  foreach($document in @('THIRD_PARTY_NOTICES.md','Native\Delivery\Play.txt')){
   Copy-Item -LiteralPath (Join-Path $env:EQUATOR_REPO $document) -Destination $Bin -Force
  }
  foreach($relative in @('Equator\Content\Runtime\LICENSE','Equator\Content\IsleData\Type\Noto-OFL.txt','Equator\Content\IsleData\Type\Barlow-OFL.txt','THIRD_PARTY_NOTICES.md','Play.txt')){
   if(!(Test-Path -LiteralPath (Join-Path $Bin $relative) -PathType Leaf)){throw "Incomplete notices, missing $relative"}
  }
 }
 exit $CookResult
}
if($Task -eq 'Import'){
 if(!$Python){throw "Missing import recipe"}
 $File = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot $Python)).Path.Replace('\','/')
 & $Editor $Game @common -NullRHI -run=pythonscript "-script=$File" @Extra
 exit $LASTEXITCODE
}
if($Task -eq 'Run' -or $Task -eq 'Audit'){
 & $Editor $Game @common @Extra
 exit $LASTEXITCODE
}
if($Task -eq 'Play'){
 & $Editor $Game -game @common -windowed -ResX=1440 -ResY=810 -ForceRes -NoVsync @Extra
 exit $LASTEXITCODE
}
