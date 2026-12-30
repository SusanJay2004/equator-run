# Recreate the short road tests in docs/testing.md. Uses Development, never
# the player's save folder. A fresh directory keeps old screenshots out.
[CmdletBinding(DefaultParameterSetName='Run')]
param(
 [Parameter(Mandatory,ParameterSetName='Run')][string]$Client,
 [Parameter(ParameterSetName='Run')][string]$Output=[IO.Path]::GetTempPath(),
 [Parameter(Mandatory,ParameterSetName='Read')][string]$Report
)
$ErrorActionPreference='Stop'
$run=$PSCmdlet.ParameterSetName -eq 'Run'
if($run){
 $exe=Join-Path (Resolve-Path -LiteralPath $Client).Path 'Equator\Binaries\Win64\Equator.exe'
 if(!(Test-Path -LiteralPath $exe -PathType Leaf)){throw 'Expected the cooked Development client'}
 $root=Join-Path (Resolve-Path -LiteralPath $Output).Path ('EquatorPacing-'+[guid]::NewGuid().ToString('N'))
 if(Test-Path -LiteralPath $root){throw 'Expected a fresh results folder'}
}else{
 $root=(Resolve-Path -LiteralPath $Report).Path
}
Write-Host "Results $root"

function Read-EquatorTiming([string]$Trace,[string]$Name,[int]$Replay){
 $rows=@(Import-Csv -LiteralPath $Trace)
 if($rows.Count -ne 664){throw "Incomplete trace $Trace"}
 $times=for($i=0;$i -lt $rows.Count;$i++){
  $row=$rows[$i]
  if([int]$row.frame -ne ($i+1) -or $row.errors -ne '0'){throw "Frame $($i+1) failed in $Trace"}
  $ms=[double]::Parse($row.ms,[Globalization.CultureInfo]::InvariantCulture)
  if($ms -le 0 -or [double]::IsNaN($ms) -or [double]::IsInfinity($ms)){throw "Bad frame time in $Trace"}
  if($i -ge 80){$ms}
 }
 $times=@($times|Sort-Object)
 $sum=($times|Measure-Object -Sum).Sum
 [pscustomobject]@{
  Mode=$Name
  Route=$Replay
  Frames=$times.Count
  FPS=[math]::Round(1000*$times.Count/$sum,2)
  P95ms=[math]::Round($times[[int][math]::Ceiling(.95*$times.Count)-1],2,[MidpointRounding]::AwayFromZero)
  MaxMs=$times[-1]
  Over33ms=@($times|Where-Object {$_ -gt 1000/30}).Count
 }
}

foreach($height in 1440,1080){
 $width=if($height -eq 1440){2560}else{1920}
 $scale=if($height -eq 1440){0}else{100}
 $folder=Join-Path $root "pace$height"
 if($run){[void][IO.Directory]::CreateDirectory($folder)}
 foreach($route in 760,761,762,766){
  $base=Join-Path $folder $route
  if($run){
   $flags=@("-EqReplay=$route",('-EqShot="{0}.png"' -f $base),'-EqQuality=2',
    ('-UserDir="{0}/Profile-{1}/"' -f $folder,$route),'-RenderOffscreen','-windowed','-ForceRes',
    '-NoSound','-NoAnalytics','-NoSplash','-NoP4','-unattended','-NoVsync',
    "-ResX=$width","-ResY=$height",'-dx12',('-abslog="{0}.log"' -f $base),
    '-EqTrace=664',"-EqScale=$scale",'-EqHud','-LogCmds="LogEquator Verbose"')
   $p=Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe) -ArgumentList $flags -PassThru -WindowStyle Hidden
   if(!$p.WaitForExit(390000)){
    if(!$p.HasExited -and $p.Path -eq $exe){$p.Kill()}
    throw "Timeout on $base"
   }
   if($p.ExitCode -ne 0){throw "Exit $($p.ExitCode) on $base"}
  }
  if(!(Test-Path -LiteralPath "$base.png" -PathType Leaf) -or
   !(Select-String -LiteralPath "$base.log" -SimpleMatch 'STUDIO capture ' -Quiet)){
   throw "Missing end of route $base"
  }
  Read-EquatorTiming "$base.csv" "$width x $height ($scale)" $route
 }
}
