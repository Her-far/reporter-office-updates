param([Parameter(Mandatory=$true)][string]$InstallDir)
$ErrorActionPreference = 'Stop'
$resources = Join-Path $InstallDir 'resources'
$application = Join-Path $InstallDir 'Electimes Office.exe'
$versionPath = Join-Path $resources 'electimes-version.json'
$backup = Join-Path $resources ('.update125-' + [guid]::NewGuid().ToString('N'))
$changed = New-Object System.Collections.Stack
$keepBackup = $false
$handle = $null
$code = 4
function Sha256Hex($file) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try {
        $stream = [IO.File]::OpenRead($file)
        try {
            return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '')
        } finally { $stream.Dispose() }
    } finally { $sha.Dispose() }
}
try {
    if (!(Test-Path -LiteralPath $application) -or !(Test-Path -LiteralPath (Join-Path $resources 'app.asar'))) {
        throw 'Office installation not found'
    }
    $code = 5
    # Serialize patch runs independently of antivirus and Explorer reads of the EXE.
    $lock = Join-Path $resources '.electimes-update.lock'
    # Use explicit enum types for the Windows PowerShell 5.1 .NET overloads.
    $handle = [IO.FileStream]::new([string]$lock, [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None, [int]4096, [IO.FileOptions]::DeleteOnClose)
    function RunningOffice {
        Get-Process -Name 'Electimes Office' -ErrorAction SilentlyContinue |
            Where-Object { $_.Path -eq $application }
    }
    for ($attempt = 0; $attempt -lt 40 -and (RunningOffice); $attempt++) {
        Start-Sleep -Milliseconds 250
    }
    if (RunningOffice) { throw 'Office is still running' }
    $code = 4
    $version = Get-Content -LiteralPath $versionPath -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($version.build -notin 118,119,120,121,122,123,124,125 -or $version.version -ne ('1.0.' + ([int]$version.build - 100))) {
        throw 'Unsupported Office build'
    }
    $code = 6
    $manifest = Get-Content -Raw -LiteralPath "$PSScriptRoot\release.json" -Encoding UTF8 | ConvertFrom-Json
    if ($manifest[-1].path -ne 'electimes-version.json') { throw 'Invalid installation order' }
    [IO.Directory]::CreateDirectory($backup) | Out-Null
    # Stage and verify on the target volume before replacing any file.
    $items = foreach ($entry in $manifest) {
        $dest = Join-Path $resources $entry.path
        $source = Join-Path "$PSScriptRoot\payload" $entry.path
        $temp = Join-Path $backup ([guid]::NewGuid().ToString('N'))
        [IO.File]::Copy($source, $temp)
        if ((Sha256Hex $temp) -ne $entry.sha256) {
            throw "Invalid payload: $($entry.path)"
        }
        [pscustomobject]@{ dest=$dest; temp=$temp; old="$temp.bak"; exists=[IO.File]::Exists($dest) }
    }
    if (RunningOffice) {
        $code = 5
        throw 'Close Office before applying the update'
    }
    foreach ($item in $items) {
        if ($item.exists) {
            [IO.File]::Replace($item.temp, $item.dest, $item.old)
        } else {
            [IO.File]::Move($item.temp, $item.dest)
        }
        $changed.Push($item)
    }
    $code = 0
} catch {
    $message = $_.Exception.Message
    while ($changed.Count) {
        $item = $changed.Pop()
        try {
            if ($item.exists) {
                [IO.File]::Replace($item.old, $item.dest, $item.temp)
            } else { [IO.File]::Delete($item.dest) }
        } catch {
            $keepBackup = $true
            $message += " Rollback: $($_.Exception.Message) $backup"
        }
    }
    $message | Out-File -Encoding UTF8 -LiteralPath "$env:TEMP\ElectimesOffice-Update-125.log"
} finally {
    if ($handle) { $handle.Dispose() }
    if (!$keepBackup -and (Test-Path -LiteralPath $backup)) {
        Remove-Item -LiteralPath $backup -Recurse -Force -ErrorAction SilentlyContinue
    }
}
exit $code
