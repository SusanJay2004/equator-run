# Run the actual player build with a new, disposable user directory.
# All input comes from the fixed, local game replay. No window automation.
[CmdletBinding()]
param(
 [Parameter(Mandatory)][string]$Client,
 [ValidateSet('dx11','dx12')][string]$Api='dx12',
 [ValidateRange(0,3)][int]$Quality=2,
 [ValidateRange(960,3840)][int]$Width=1600,
 [ValidateRange(540,2160)][int]$Height=900,
 [string]$Output=[IO.Path]::GetTempPath(),
 [switch]$Launcher
)
$ErrorActionPreference='Stop'
$exe=Join-Path (Resolve-Path -LiteralPath $Client).Path 'Equator\Binaries\Win64\Equator-Win64-Shipping.exe'
if(!(Test-Path -LiteralPath $exe -PathType Leaf)){throw 'Expected an installed Windows game'}
# Optional end-to-end run through the public entry point. This can check
# for and install signed updates. Use a disposable, verified installation.
$entry=$exe
if($Launcher){
 $entry=Join-Path (Resolve-Path -LiteralPath $Client).Path 'Equator.exe'
 if(!(Test-Path -LiteralPath $entry -PathType Leaf)){throw 'Missing launcher'}
 if(Get-Process -Name 'Equator-Win64-Shipping' -ErrorAction SilentlyContinue | Where-Object Path -eq $exe){
  throw 'A game is already running from this folder'
 }
}
$code=[Guid]::NewGuid().ToString("N")
$root=Join-Path (Resolve-Path -LiteralPath $Output).Path "EquatorRender-$code"
if(Test-Path -LiteralPath $root){throw 'Expected a fresh profile'}
$profile=Join-Path $root 'Saved\SaveGames'
[void][IO.Directory]::CreateDirectory($profile)
$display=@{clock='hold';hour=16.75;weather='after';level=$Quality;volume=0;fullscreen=$false;resolution=1}
[IO.File]::WriteAllText("$profile\Display.json",($display|ConvertTo-Json -Compress),[Text.UTF8Encoding]::new($false))
Write-Output "Profile $root"
$flags=@(('-UserDir="{0}/"' -f $root),'-NoSound','-NoAnalytics','-NoSplash','-NoP4','-unattended','-RenderOffscreen','-windowed','-ForceRes','-NoVsync',("-"+$Api),"-ResX=$Width","-ResY=$Height")
$prior=$env:EQUATOR_RENDER_CHECK
try{
 $env:EQUATOR_RENDER_CHECK=$code
 $p=Start-Process -FilePath $entry -WorkingDirectory (Split-Path $entry) -ArgumentList $flags -WindowStyle Hidden -PassThru
}finally{$env:EQUATOR_RENDER_CHECK=$prior}
if($Launcher){
 if(!$p.WaitForExit(900000)){throw 'Launcher still busy'}
 if($p.ExitCode -ne 0){throw "Launcher returned $($p.ExitCode)"}
 $parent=$p.Id
 # At process creation WMI may not expose the image path and command line yet.
 # Match the installation and the fresh profile before claiming a process.
 $clock=[Diagnostics.Stopwatch]::StartNew()
 $attempts=0
 do {
  $attempts++
  $children=@(Get-CimInstance Win32_Process -Filter "Name = 'Equator-Win64-Shipping.exe'" |
   Where-Object { $_.ExecutablePath -eq $exe -and $_.CommandLine -and $_.CommandLine.Contains($code) })
  if($children.Count){break}
  Start-Sleep -Milliseconds 175
 }while($clock.Elapsed.TotalSeconds -lt 20)
 if($children.Count -ne 1){throw "Expected one game process with the isolated profile, found $($children.Count) for launcher $parent in $attempts checks"}
 if($children[0].ParentProcessId -ne $parent){throw "Unexpected parent $($children[0].ParentProcessId) for launcher $parent"}
 Write-Output "Matched isolated player on check $attempts"
 $p=Get-Process -Id $children[0].ProcessId
 if($p.Path -ne $exe){throw 'Unexpected game path'}
 $null=$p.Handle
 Write-Output "Launcher $parent -> player $($p.Id)"
}
if(!$p.WaitForExit(430000)){
 if(!$p.HasExited -and $p.Path -eq $exe){$p.Kill()}
 throw 'Player did not finish its route within the test limit'
}
if($p.ExitCode -ne 0){throw "Shipping exited with code $($p.ExitCode)"}
if(!(Test-Path -LiteralPath "$profile\Journey.json")){throw 'Missing journey'}
$gallery=@('menu','street','portrait1','portrait2','portrait3','portrait4','sprint','saddle','chase','driving','map','merlion',
           'sands','nus','ntu','sentosa','uss','chinatown','inside','outside','chapter')
$photos=@(Get-ChildItem -LiteralPath "$root\Saved\Screenshots" -Recurse -File -Filter 'EQR_*.png'|Sort-Object Name)
if($photos.Count -ne $gallery.Count){throw "Expected $($gallery.Count) captures, received $($photos.Count)"}
$seen=@{}
$list=for($i=0;$i -lt $photos.Count;$i++){
 $pic=$photos[$i]
 $bytes=[IO.File]::ReadAllBytes($pic.FullName)
 if($bytes.Length -lt 16384 -or [BitConverter]::ToString($bytes,0,8) -ne '89-50-4E-47-0D-0A-1A-0A' -or
   [BitConverter]::ToString($bytes,$bytes.Length-8,8) -ne '49-45-4E-44-AE-42-60-82'){throw "Incomplete PNG $pic"}
 $w=[Net.IPAddress]::NetworkToHostOrder([BitConverter]::ToInt32($bytes,16))
 $h=[Net.IPAddress]::NetworkToHostOrder([BitConverter]::ToInt32($bytes,20))
 if($w -ne $Width -or $h -ne $Height){throw "Unexpected $w x $h"}
 # Hash exactly the bytes checked above, including on Windows PowerShell
 # when its script-based Get-FileHash command is unavailable.
 $hasher=[Security.Cryptography.SHA256]::Create()
 try{$digest=[BitConverter]::ToString($hasher.ComputeHash($bytes)).Replace('-','')}
 finally{$hasher.Dispose()}
 if($seen.ContainsKey($digest)){throw "Repeated image $pic"}
 $seen[$digest]=$true
 [pscustomobject]@{Scene=$gallery[$i];File=$pic.Name;Width=$w;Height=$h;Bytes=$bytes.Length;SHA256=$digest}
}
$options=@{}
if($PSVersionTable.PSVersion.Major -lt 6){$options.NoTypeInformation=$true}
$list|Export-Csv -LiteralPath "$root\capture.csv" -Encoding UTF8 @options
# The player still obeys collisions and police stops during the input replay.
# Preserve each original PNG and label the intended stops for visual review.
$cards=for($i=0;$i -lt $list.Count;$i++){
 $relative=$photos[$i].FullName.Substring($root.Length+1).Replace('\','/')
 if($relative -notmatch '^Saved/Screenshots/[A-Za-z0-9_-]+/EQR_[0-9]+\.png$'){throw 'Unexpected screenshot path'}
 $label='{0:00} / {1}' -f ($i+1),$gallery[$i]
 '<a href="{0}"><img loading="lazy" src="{0}" alt="{1}" width="{2}" height="{3}"><span>{1}</span></a>' -f $relative,$label,$Width,$Height
}
$sheet=@"
<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Equator Run / $Api / $Width x $Height</title>
<style>
body{background:#0c1720;color:#f2f5ef;font:16px/1.5 system-ui;margin:3vw}h1{font-size:1.35em}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:1.2rem}
a{display:block;color:inherit;background:#162834;text-decoration:none}a:hover,a:focus-visible{outline:2px solid #71ead2}
img{display:block;width:100%;height:auto}span{display:block;padding:.5rem 1rem}
</style>
<h1>Equator Run &middot; $Api &middot; $Width &times; $Height &middot; Q$Quality</h1>
<p>Planned stops in input order. Traffic and arrests can change the route. Open each image to check the actual scene.</p>
<main>$($cards -join [Environment]::NewLine)</main></html>
"@
[IO.File]::WriteAllText("$root\review.html",$sheet,[Text.UTF8Encoding]::new($false))
Write-Output "Review $root\review.html"
Write-Output "$Api $Width x $Height quality $Quality | $($list.Count) distinct pictures | exit $($p.ExitCode)"
