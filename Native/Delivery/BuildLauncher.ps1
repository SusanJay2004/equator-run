[CmdletBinding()]
param(
 [Parameter(Mandatory)][string]$Output,
 [string]$PublicKey=(Join-Path $PSScriptRoot 'ReleaseKey.xml'),
 [switch]$TestMode
)
$ErrorActionPreference="Stop"
$repo=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).ProviderPath
$compiler=Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$key=(Resolve-Path -LiteralPath $PublicKey).ProviderPath
if(!$TestMode -and $key -ne (Resolve-Path -LiteralPath "$PSScriptRoot\ReleaseKey.xml").ProviderPath){throw 'Unexpected verification key'}
if([IO.File]::ReadAllText($key).Trim() -cnotmatch '^<RSAKeyValue><Modulus>[A-Za-z0-9+/=]+</Modulus><Exponent>[A-Za-z0-9+/=]+</Exponent></RSAKeyValue>$'){throw 'Provide only the public verification key'}
if(Test-Path -LiteralPath $Output){throw 'Build to a new file'}
$options=@(
 '/nologo','/noconfig','/codepage:65001','/platform:x64','/optimize+','/checked+','/warnaserror+',
 "/win32icon:$repo\Native\Equator\Build\Windows\Application.ico",
 "/win32manifest:$PSScriptRoot\EquatorLaunch.manifest",
 '/r:System.dll','/r:System.Core.dll','/r:System.Drawing.dll','/r:System.IO.Compression.dll',
 '/r:System.Windows.Forms.dll',"/resource:$key,ReleaseKey.xml","/out:$Output"
)
if($TestMode){$options+='/target:exe','/define:LAUNCHER,UPDATE_QA'}else{$options+='/target:winexe','/define:LAUNCHER'}
foreach($unit in @('Start','Archive','Installer','UpdateChannel','InstallDelta','UpdateTransfer','GameStart')){
 $options+=Join-Path $PSScriptRoot "$unit.cs"
}
& $compiler @options
if($LASTEXITCODE -ne 0){throw 'Launcher compiler failed'}
Get-Item -LiteralPath $Output | Select-Object Name,Length
