# Run the actual player build with a new, disposable user directory.
# All input comes from the fixed, local game replay. No window automation.
[CmdletBinding()]
param(
 [Parameter(Mandatory)][string]$Client,
 [ValidateSet('dx11','dx12')][string]$Api='dx12',
 [ValidateRange(0,3)][int]$Quality=2,
 [ValidateRange(960,3840)][int]$Width=1600,
 [ValidateRange(540,2160)][int]$Height=900,
 [string]$Output=[IO.Path]::GetTempPath()
)
$ErrorActionPreference='Stop'
$exe=Join-Path (Resolve-Path -LiteralPath $Client).Path 'Equator\Binaries\Win64\Equator-Win64-Shipping.exe'
if(!(Test-Path -LiteralPath $exe -PathType Leaf)){throw 'Expected an installed Windows game'}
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
 $p=Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe) -ArgumentList $flags -WindowStyle Hidden -PassThru
}finally{$env:EQUATOR_RENDER_CHECK=$prior}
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
 $digest=(Get-FileHash -LiteralPath $pic.FullName -Algorithm SHA256).Hash
 if($seen.ContainsKey($digest)){throw "Repeated image $pic"}
 $seen[$digest]=$true
 [pscustomobject]@{Scene=$gallery[$i];File=$pic.Name;Width=$w;Height=$h;Bytes=$bytes.Length;SHA256=$digest}
}
$options=@{}
if($PSVersionTable.PSVersion.Major -lt 6){$options.NoTypeInformation=$true}
$list|Export-Csv -LiteralPath "$root\capture.csv" -Encoding UTF8 @options
Write-Output "$Api $Width x $Height quality $Quality | $($list.Count) distinct pictures | exit $($p.ExitCode)"
