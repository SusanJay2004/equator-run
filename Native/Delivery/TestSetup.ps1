# Windows only. Creates one unique temporary folder. No network, no game launch.
[CmdletBinding()]
param([string]$Python="python",[string]$Scratch=[IO.Path]::GetTempPath())
$ErrorActionPreference="Stop"
$PSNativeCommandUseErrorActionPreference=$false
$Id="eq-setup-test-"+[Guid]::NewGuid().ToString('N')
$Scratch=(Resolve-Path -LiteralPath $Scratch).Path
$Qa=Join-Path $Scratch $Id
if(Test-Path -LiteralPath $Qa){throw "Temporary name collision"}
$Origin=Join-Path $Qa 'Win64'
$Images=Join-Path $Qa 'Release Files'
$Dest=Join-Path $Qa ("2070 "+[char]0x8d64+[char]0x9053)
$Exe=Join-Path $Images 'EquatorRun-7.0.0-Setup.exe'
function Test-SetupProcess([string]$Op,[string]$Target,[int]$Expected) {
    $report=Join-Path $Qa 'failure.txt'
    $process=Start-Process -FilePath $Exe -ArgumentList @($Op,('"{0}"' -f $Target)) -RedirectStandardError $report -PassThru -Wait -WindowStyle Hidden
    if ($process.ExitCode -ne $Expected) { throw ("{0} exit {1} {2}" -f $Op,$process.ExitCode,(Get-Content -LiteralPath $report -Raw)) }
    Write-Output ("OK {0} exit {1}" -f $Op,$process.ExitCode)
}
try {
    $Scene=Join-Path $Origin ("Equator\Content\"+[char]0x5730+[char]0x56fe+".dat")
    New-Item -ItemType Directory -Path (Split-Path -Path $Scene -Parent) | Out-Null
    [IO.File]::WriteAllText((Join-Path $Origin 'Equator.exe'),"offline test asset")
    $Runtime=Join-Path $Origin 'Equator\Content\Runtime'
    New-Item -ItemType Directory -Path $Runtime | Out-Null
    [IO.File]::WriteAllText((Join-Path $Runtime 'equator.cjs'),"7.0.0")
    $Bytes=New-Object byte[] (2600003)
    ([Random]::new(2070)).NextBytes($Bytes)
    [IO.File]::WriteAllBytes($Scene,$Bytes)
    & $Python (Join-Path $PSScriptRoot 'pack.py') $Origin $Images --version 7.0.0 --mib 1
    if ($LASTEXITCODE) {throw 'pack failed'}
    & (Join-Path $PSScriptRoot 'BuildSetup.ps1') -Folder $Images
    # Complete, Chinese paths, re-check without writing, altered installed file.
    Test-SetupProcess --unpack $Dest 0
    Test-SetupProcess --unpack $Dest 0
    Test-SetupProcess --verify $Dest 0
    [IO.File]::AppendAllText((Join-Path $Dest 'Equator.exe'),"extra")
    Test-SetupProcess --verify $Dest 1
    Test-SetupProcess --unpack $Dest 1
    # Non-empty unrelated folder and an existing empty one.
    $Used=Join-Path $Qa 'My games'
    New-Item -ItemType Directory -Path $Used | Out-Null
    $Note=Join-Path $Used 'notes.txt'
    [IO.File]::WriteAllText($Note,'preserve')
    Test-SetupProcess --unpack $Used 1
    if ([IO.File]::ReadAllText($Note) -ne 'preserve'){throw "Unrelated file changed"}
    $Empty=Join-Path $Qa 'New Folder'
    New-Item -ItemType Directory -Path $Empty | Out-Null
    Test-SetupProcess --unpack $Empty 0
    # The same unattended mode as the GUI, without any network access.
    $Mixed=Join-Path $Qa 'Mixed'
    $Local=Join-Path $Qa 'All offline'
    Test-SetupProcess --install $Local 0
    Test-SetupProcess --verify $Local 0
    $Part=Join-Path $Images 'EquatorRun-7.0.0-Windows.zip.002'
    $Cache=Join-Path $Qa '.equator-download-7.0.0'
    $Cached=Join-Path $Cache 'EquatorRun-7.0.0-Windows.zip.002.partial'
    New-Item -Path $Cache -ItemType Directory | Out-Null
    $Other=Join-Path $Cache 'unrelated.bin'
    [IO.File]::WriteAllText($Other,'untouched')
    $Archive=[IO.File]::ReadAllBytes($Part)
    [IO.File]::WriteAllBytes($Cached,$Archive)
    Remove-Item -LiteralPath $Part
    Test-SetupProcess --install $Mixed 0
    Test-SetupProcess --verify $Mixed 0
    if (Test-Path -LiteralPath $Cached) { throw 'Completed cache remains' }
    if ([IO.File]::ReadAllText($Other) -ne 'untouched') { throw 'Another cache file changed' }
    [IO.File]::WriteAllBytes($Part,$Archive)
    # Missing, same-length corrupted & short parts never create a game folder.
    $Corrupt=Join-Path $Qa 'Should not exist'
    $Data=[IO.File]::ReadAllBytes($Part)
    $Data[401]=$Data[401] -bxor 1
    [IO.File]::WriteAllBytes($Part,$Data)
    Test-SetupProcess --unpack $Corrupt 1
    [IO.File]::WriteAllBytes($Part,$Data[0..1000])
    Test-SetupProcess --unpack $Corrupt 1
    Remove-Item -LiteralPath $Part
    Test-SetupProcess --unpack $Corrupt 1
    if (Test-Path -LiteralPath $Corrupt) {throw 'Incomplete installation published'}
    & (Join-Path $PSScriptRoot 'BuildSetup.ps1') -Folder $Images -TestMode
    Test-SetupProcess --range-checks $Qa 0
    Write-Output "14 installer checks, version-aware paths and Content-Range tests passed"
} finally {
    if (Test-Path -LiteralPath $Qa) {
        $Absolute=(Resolve-Path -LiteralPath $Qa).Path
        if ((Split-Path -Path $Absolute -Parent).TrimEnd('\') -eq $Scratch.TrimEnd('\') -and (Split-Path -Path $Absolute -Leaf) -eq $Id -and
            !(Get-Item -LiteralPath $Absolute).LinkType) {
            Remove-Item -LiteralPath $Absolute -Recurse -Force
        } else {throw 'Unexpected test path'}
    }
}
