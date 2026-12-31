[CmdletBinding()]
param(
 [Parameter(Mandatory)][string]$Client,
 [Parameter(Mandatory)][string]$Art,
 [string]$Studio='D:\EquatorStudio',
 [string]$Engine="$env:USERPROFILE\Epic Games\UE_5.9",
 [ValidatePattern('^[a-fA-F0-9]{64}$')][string]$Digest,
 [switch]$PrepareOnly,
 [switch]$Resume
)
# The release already includes the streamed island. Reuse that exact
# data with the separately distributed artist inputs and a local UE install.
$ErrorActionPreference='Stop'
$Repo=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$Project=Join-Path $Studio 'Equator'
$Work=Join-Path $Studio 'Work'
$Build=Join-Path $PSScriptRoot 'Build.ps1'
$Art=(Resolve-Path -LiteralPath $Art).Path
$Client=(Resolve-Path -LiteralPath $Client).Path
$Content=Join-Path $Client 'Equator\Content'
if(!$Digest){
 $Lock=Get-Content -LiteralPath "$Repo\Native\Art\Studio.json" -Encoding UTF8 -Raw | ConvertFrom-Json
 $Digest=$Lock.sha256
}
if(!(Test-Path -LiteralPath "$Repo\node_modules\esbuild\package.json")){throw 'Run npm ci at repository root first'}
foreach($File in @('Runtime\node.exe','Runtime\LICENSE','IsleData\Promenade.eam','IsleData\Fleet.json','IsleData\Foley.eqs','IsleData\Regions','IsleData\Survey')){
 if(!(Test-Path -LiteralPath (Join-Path $Content $File))){throw "Missing $File. Select the installed game directory."}
}
if(!(Test-Path -LiteralPath "$Engine\Engine\Binaries\Win64\UnrealEditor-Cmd.exe")){throw "UE 5.9 editor is required"}
if(($Digest -notmatch '^[a-fA-F0-9]{64}$') -or ((Get-FileHash -LiteralPath $Art -Algorithm SHA256).Hash -ne $Digest)){throw 'Art kit checksum mismatch'}
$Marker=Join-Path $Work 'Studio-SHA256.txt'
if($Resume){
 if(!(Test-Path -LiteralPath $Marker) -or (Get-Content -LiteralPath $Marker -Raw).Trim() -ne $Digest){throw 'No matching staged project'}
}elseif((Test-Path -LiteralPath $Studio) -and (Get-ChildItem -LiteralPath $Studio -Force | Select-Object -First 1)){
 throw 'Choose an empty Studio path, or use -Resume on an existing staged kit'
}
$ArgsUE=@{Studio=$Studio;Engine=$Engine}
function Invoke-EquatorBuild([string]$Task,[hashtable]$Options=@{}){
 & $Build @ArgsUE -Task $Task @Options
 if($LASTEXITCODE -ne 0){throw "$Task failed with code $LASTEXITCODE"}
}
Push-Location -LiteralPath $Repo
try{
 if(!$Resume){
  [void][IO.Directory]::CreateDirectory($Studio)
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [IO.Compression.ZipFile]::ExtractToDirectory($Art,$Work)
  [void][IO.Directory]::CreateDirectory("$Project\Content")
  [void][IO.Directory]::CreateDirectory("$Studio\Node24")
  foreach($File in @('node.exe','LICENSE')){
   Copy-Item -LiteralPath "$Content\Runtime\$File" -Destination "$Studio\Node24"
  }
  Copy-Item -LiteralPath "$Content\IsleData" -Destination "$Project\Content\IsleData" -Recurse
  [IO.File]::WriteAllText($Marker,$Digest)
 }
 Invoke-EquatorBuild 'Sync'
 $env:EQUATOR_WORK=$Work
 $env:EQUATOR_CONTENT="$Project\Content"
 $env:EQUATOR_NODE="$Studio\Node24"
 $env:EQUATOR_ONLY=''
 $env:EQUATOR_REBUILD=''
 $env:EQUATOR_TEXTURES='Art/manifest.json'
 $env:EQUATOR_TEXTURE_FOLDER='Surface'
 & node Native/Forge/compile.mjs runtime
 if($LASTEXITCODE -ne 0){throw 'Runtime build failed'}
 $ArtTypes=Get-ChildItem -LiteralPath "$Work\Cast" -File | Where-Object {$_.Extension -in @('.eas','.eag','.era')} | Sort-Object Name
 if($ArtTypes.Count -lt 277 -or $ArtTypes.Name -notcontains 'StreetHelmet.eas'){throw 'Incomplete studio kit'}
 Write-Host "Staged $($ArtTypes.Count) models at $Project"
 if(!$PrepareOnly){
  Invoke-EquatorBuild 'Editor'
  Invoke-EquatorBuild 'Import' @{Python='textures.py'}
  $env:EQUATOR_TEXTURES='Cast/manifest.json'
  $env:EQUATOR_TEXTURE_FOLDER='Faces'
  Invoke-EquatorBuild 'Import' @{Python='textures.py'}
  $env:EQUATOR_TEXTURES='Art/manifest.json'
  $env:EQUATOR_TEXTURE_FOLDER='Surface'
  Invoke-EquatorBuild 'Import' @{Python='materials.py'}
  Invoke-EquatorBuild 'Import' @{Python='weather.py'}
  $Step=40
  for($i=0;$i -lt $ArtTypes.Count;$i+=$Step){
   $List=($ArtTypes | Select-Object -Skip $i -First $Step -ExpandProperty Name) -join '+'
   Invoke-EquatorBuild 'Audit' @{Extra=@('-NullRHI','-run=StreetCast',"-From=$List")}
  }
  Invoke-EquatorBuild 'Game'
  Invoke-EquatorBuild 'Cook'
  Write-Host "Client ready at $Studio\Builds\Windows\Equator.exe"
 }
}finally{Pop-Location}
