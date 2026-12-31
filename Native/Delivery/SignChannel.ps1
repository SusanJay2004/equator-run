[CmdletBinding(DefaultParameterSetName='Sign')]
param(
 [Parameter(Mandatory)][string]$KeyFolder,
 [Parameter(Mandatory,ParameterSetName='Init')][switch]$Initialize,
 [Parameter(Mandatory,ParameterSetName='Sign')][string]$Folder,
 [string]$PublicKey=(Join-Path $PSScriptRoot 'ReleaseKey.xml')
)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Security
$base=[IO.Path]::GetFullPath($KeyFolder).TrimEnd('\')+'\'
$repo=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).ProviderPath.TrimEnd('\')+'\'
if($base.StartsWith($repo,[StringComparison]::OrdinalIgnoreCase)){throw 'Store the signing key outside the repository'}
$key=Join-Path $base 'channel-v1.dpapi'
$scope=[Security.Cryptography.DataProtectionScope]::CurrentUser
$purpose=[Text.Encoding]::UTF8.GetBytes('Equator Run / Windows releases / v1')
$csp=[Security.Cryptography.CspParameters]::new(24)
$csp.Flags=[Security.Cryptography.CspProviderFlags]::CreateEphemeralKey
$rsa=[Security.Cryptography.RSACryptoServiceProvider]::new(3072,$csp)
$rsa.PersistKeyInCsp=$false
$raw=$null
try{
 if($Initialize){
  if([IO.File]::Exists($key) -or [IO.File]::Exists($PublicKey)){throw 'Release key already exists'}
  [void][IO.Directory]::CreateDirectory($base)
  $raw=$rsa.ExportCspBlob($true)
  $encoded=[Security.Cryptography.ProtectedData]::Protect($raw,$purpose,$scope)
  $stream=[IO.File]::Open($key,'CreateNew','Write','None')
  try{$stream.Write($encoded,0,$encoded.Length);$stream.Flush($true)}finally{$stream.Dispose()}
  [IO.File]::WriteAllText($PublicKey,$rsa.ToXmlString($false),[Text.Encoding]::ASCII)
  Write-Output 'Created public verification key. Signing material is protected for this Windows account.'
  return
 }
 $raw=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($key),$purpose,$scope)
 $rsa.ImportCspBlob($raw)
 if($rsa.ToXmlString($false) -cne [IO.File]::ReadAllText($PublicKey).Trim()){throw 'Signing key does not match launcher'}
 $path=Join-Path $Folder 'EquatorRun-Windows.channel'
 $body=[IO.File]::ReadAllBytes("$path.unsigned")
 $text=[Text.Encoding]::ASCII.GetString($body)
 if(!$text.StartsWith("EQR1" + [char]9) -or !$text.EndsWith([char]10) -or $text.Contains([char]13) -or $body.Length -gt 245760){throw 'Unexpected channel format'}
 $parts=0
 foreach($row in ($text -split "\n")){
  if(!$row.StartsWith("part" + [char]9)){continue}
  $fields=$row -split "\t"
  if($fields.Length -ne 4 -or $fields[3] -cnotmatch '^EquatorRun-[0-9.]+-from-[0-9.]+\.eqd\.[0-9]{3}$'){throw 'Invalid patch name'}
  $p=Join-Path $Folder $fields[3]
  $digest=[Security.Cryptography.SHA256]::Create()
  $inputFile=[IO.File]::OpenRead($p)
  try{
   $actual=[BitConverter]::ToString($digest.ComputeHash($inputFile)).Replace('-','')
   if($inputFile.Length -ne [long]$fields[1] -or $actual -ne $fields[2]){throw "Patch differs from channel $p"}
  }finally{$inputFile.Dispose();$digest.Dispose()}
  $parts++
 }
 if(!$parts){throw 'No parts to sign'}
 $sha=[Security.Cryptography.CryptoConfig]::MapNameToOID('SHA256')
 $signature=$rsa.SignData($body,$sha)
 if(!$rsa.VerifyData($body,$sha,$signature)){throw 'Channel self-check failed'}
 $line=[Text.Encoding]::ASCII.GetBytes("signature" + [char]9 + [Convert]::ToBase64String($signature) + [char]10)
 $stream=[IO.File]::Open($path,'CreateNew','Write','None')
 try{
  $stream.Write($body,0,$body.Length);$stream.Write($line,0,$line.Length);$stream.Flush($true)
 }finally{$stream.Dispose()}
 Write-Output "Signed channel with $parts verified parts"
}finally{
 if($null -ne $raw){[Array]::Clear($raw,0,$raw.Length)}
 $rsa.Dispose()
}
