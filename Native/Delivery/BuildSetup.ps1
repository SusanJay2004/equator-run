[CmdletBinding()]
param(
  [Parameter(Mandatory)][string]$Folder,
  [string]$Version="8.0.0",
  [string]$PublicKey=(Join-Path $PSScriptRoot "ReleaseKey.xml"),
  [switch]$TestMode
)
$ErrorActionPreference="Stop"
if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid version' }
$Folder=(Resolve-Path -LiteralPath $Folder).Path
$Repo=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$Shots=Join-Path $Repo "docs\native"
$Compiler=Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$Output=Join-Path $Folder "EquatorRun-$Version-Setup.exe"
$Catalog=Join-Path $Folder "install.txt"
$VersionLine=Get-Content -LiteralPath $Catalog -Encoding UTF8 -TotalCount 1
if (($VersionLine -split "\x09")[1] -ne $Version) {throw "Unexpected game version"}
$key=(Resolve-Path -LiteralPath $PublicKey).ProviderPath
if(!$TestMode -and $key -ne (Resolve-Path -LiteralPath "$PSScriptRoot\ReleaseKey.xml").ProviderPath){throw 'Unexpected verification key'}
if([IO.File]::ReadAllText($key).Trim() -cnotmatch '^<RSAKeyValue><Modulus>[A-Za-z0-9+/=]+</Modulus><Exponent>[A-Za-z0-9+/=]+</Exponent></RSAKeyValue>$'){throw 'Provide only the public verification key'}
$options=@(
  "/resource:$key,ReleaseKey.xml",
  "/nologo", "/noconfig", "/codepage:65001", "/platform:x64", "/optimize+", "/checked+",
  "/win32icon:$Repo\Native\Equator\Build\Windows\Application.ico",
  "/win32manifest:$PSScriptRoot\EquatorSetup.manifest",
  "/r:System.dll", "/r:System.Core.dll", "/r:System.Drawing.dll", "/r:System.IO.Compression.dll",
  "/r:System.Windows.Forms.dll", "/resource:$Catalog,install.txt", "/resource:$PSScriptRoot\Play.txt,Play.txt",
  "/resource:$Shots\robinson.png,robinson.png", "/resource:$Shots\lan-install.png,lan.png",
  "/resource:$Shots\bay.png,bay.png", "/out:$Output"
)
if($TestMode){$options+="/target:exe","/define:SETUP_QA,UPDATE_QA","$PSScriptRoot\RangeChecks.cs"}else{$options+="/target:winexe"}
$options+="$PSScriptRoot\Start.cs","$PSScriptRoot\Program.cs","$PSScriptRoot\Archive.cs","$PSScriptRoot\Installer.cs","$PSScriptRoot\Window.cs"
$options+="$PSScriptRoot\UpdateChannel.cs","$PSScriptRoot\InstallDelta.cs","$PSScriptRoot\UpdateTransfer.cs"
& $Compiler $options
if ($LASTEXITCODE -ne 0) { throw "Setup compilation failed" }
Get-Item -LiteralPath $Output | Select-Object -Property FullName,Length
