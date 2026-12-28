# Convert Development -logPSO recordings into stable material and vertex-factory keys.
# The next Cook/Release remaps these to the final shader library.
[CmdletBinding()]
param(
  [string]$Studio='D:\EquatorStudio',
  [string]$Engine="$env:USERPROFILE\Epic Games\UE_5.9",
  [ValidateSet('SM5','SM6')][string]$Format='SM6'
)
$ErrorActionPreference='Stop'
$Project=Join-Path $Studio 'Equator'
$Keys=Join-Path $Project 'Saved\Cooked\Windows\Equator\Metadata\PipelineCaches'
$Record=Join-Path $Studio 'Builds\Windows\Equator\Saved\CollectedPSOs'
$Target=Join-Path $Project 'Build\Windows\PipelineCaches'
$Pattern="*Equator_PCD3D_$Format*.rec.upipelinecache"
$Traces=Get-ChildItem -LiteralPath $Record -File -Filter $Pattern
if(!$Traces) {throw "Run a cooked Development build with -logPSO first ($Format)."}
$Signature="*PCD3D_$Format.shk"
if((Get-ChildItem -LiteralPath $Keys -File -Filter $Signature | Measure-Object).Count -lt 2){throw 'Cook with NeedsShaderStableKeys first'}
[IO.Directory]::CreateDirectory($Target)|Out-Null
$Packed=Join-Path $Target "EquatorRun-Equator_PCD3D_$Format.spc"
$When=[datetime]::UtcNow
Write-Output ("Read {0} runs" -f ($Traces|Measure-Object).Count)
$Flags=@('-NullRHI','-run=ShaderPipelineCacheTools','expand',(Join-Path $Record $Pattern),(Join-Path $Keys $Signature),$Packed)
& (Join-Path $PSScriptRoot 'Build.ps1') -Engine $Engine -Studio $Studio -Task Audit -Extra $Flags
if($LASTEXITCODE -ne 0) {throw "Pipeline conversion failed"}
$Output=Get-Item -LiteralPath $Packed
if(!$Output.Length -or $Output.LastWriteTimeUtc -lt $When.AddSeconds(-1)){throw 'Stable pipeline cache was not written'}
$Output | Select-Object FullName,Length
