[CmdletBinding()]
param([switch]$CheckOnly)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$ProgressPreference = 'SilentlyContinue'

if ($env:OS -ne 'Windows_NT') {
    throw 'Video Tools onboarding requires Windows.'
}

$repo = Split-Path -Parent $PSScriptRoot
$issues = [System.Collections.Generic.List[string]]::new()

function Test-Command([string]$Executable, [string[]]$Arguments) {
    $command = Get-Command $Executable -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($command) {
        & $command.Source @Arguments *> $null
        return $LASTEXITCODE -eq 0
    }
    return $false
}

function Invoke-Installer([string]$Executable, [string[]]$Arguments) {
    & $Executable @Arguments | Out-Host
    if ($LASTEXITCODE -ne 0) {
        throw "$Executable exited with code $LASTEXITCODE."
    }
}

function Add-Issue([string]$Name, [string]$Reason) {
    $issues.Add($Name)
    Write-Host "[!] $Name - $Reason"
}

function Test-Probe([scriptblock]$Probe) {
    try { return (& $Probe) }
    catch { return $false }
}

function Confirm-Tool([string]$Name, [scriptblock]$Probe, [scriptblock]$Install) {
    if (Test-Probe $Probe) {
        Write-Host "[OK] $Name"
        return $true
    }
    if ($CheckOnly) {
        Add-Issue $Name 'missing or failed its check'
        return $false
    }

    Write-Host "[Install] $Name"
    try {
        $failure = 'still unavailable after installation'
        & $Install
    } catch {
        $failure = $_.Exception.Message
    }
    if (Test-Probe $Probe) {
        Write-Host "[OK] $Name"
        return $true
    }
    Add-Issue $Name $failure
    return $false
}

function Install-WinGetPackage([string]$Id) {
    if (-not (Get-Command winget.exe -ErrorAction SilentlyContinue)) {
        throw "WinGet (Windows App Installer) is required to install $Id."
    }
    Invoke-Installer winget.exe @('install', '--exact', '--id', $Id, '--source', 'winget',
        '--silent', '--disable-interactivity', '--accept-source-agreements', '--accept-package-agreements')

    # WinGet can register executables and portable links after this shell has started.
    $pathEntries = @($env:Path, [Environment]::GetEnvironmentVariable('Path', 'Machine'),
        [Environment]::GetEnvironmentVariable('Path', 'User'), "$env:LOCALAPPDATA\Microsoft\WinGet\Links")
    $env:Path = (($pathEntries -split ';' | Where-Object { $_ } | Select-Object -Unique) -join ';')
}

function Test-Node {
    return (Test-Command node.exe @('-e', "process.exit(Number(process.versions.node.split('.')[0]) < 22 ? 1 : 0)")) -and
        (Test-Command npm.cmd @('--version'))
}

function Test-ArtCraft([string]$Product) {
    $cli = Join-Path $env:ProgramFiles "ArtCraft/$Product/$($Product.ToLowerInvariant())-cli.exe"
    return Test-Command $cli @('--version')
}

function Install-ArtCraft([string]$Product) {
    $slug = $Product.ToLowerInvariant()
    $architecture = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString().ToLowerInvariant()
    $page = Invoke-WebRequest -UseBasicParsing "https://getartcraft.com/apps/$slug" -TimeoutSec 30
    $release = "https://github.com/storytold/$slug/releases/download/"
    $pattern = '^' + [regex]::Escape($release) + 'v[0-9.]+/' + "$slug-[0-9.]+-windows-$architecture\.msi" + '$'
    $asset = $page.Links.href | Where-Object { $_ -cmatch $pattern } | Select-Object -First 1
    if (-not $asset) { throw "No official $Product installer found for Windows $architecture." }

    $assetName = ([uri]$asset).Segments[-1]
    $checksumUrl = $asset.Substring(0, $asset.LastIndexOf('/') + 1) + 'SHA256SUMS.txt'
    $sums = (Invoke-WebRequest -UseBasicParsing $checksumUrl -TimeoutSec 30).Content
    if ($sums -is [byte[]]) { $sums = [Text.Encoding]::UTF8.GetString($sums) }
    $sumPattern = '(?m)^([A-Fa-f0-9]{64})\s+\*?' + [regex]::Escape($assetName) + '\r?$'
    if ($sums -notmatch $sumPattern) { throw "The release checksum for $assetName is unavailable." }
    $expectedHash = $Matches[1]
    $installer = Join-Path ([IO.Path]::GetTempPath()) ("video-tools-" + [guid]::NewGuid() + '.msi')
    try {
        Invoke-WebRequest -UseBasicParsing $asset -OutFile $installer -TimeoutSec 600
        if ((Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash -ne $expectedHash) {
            throw "SHA256 verification failed for $assetName."
        }
        $msi = Start-Process -FilePath msiexec.exe -ArgumentList "/i `"$installer`" /qn /norestart" -WindowStyle Hidden -Wait -PassThru
        if ($msi.ExitCode -eq 3010) { throw "$Product requires a Windows restart." }
        if ($msi.ExitCode -ne 0) { throw "$Product installer exited with code $($msi.ExitCode)." }
    } finally {
        if (Test-Path -LiteralPath $installer) { Remove-Item -LiteralPath $installer }
    }
}

function Initialize-NodeTools {
    $npmReady = Confirm-Tool 'Project npm dependencies' { Test-Command npm.cmd @('ls', '--depth=0', '--offline') } {
        Invoke-Installer npm.cmd @('install', '--no-save', '--no-audit', '--no-fund')
    }
    if (-not $npmReady) {
        Add-Issue 'Render browsers' 'requires project npm dependencies'
        return
    }

    $null = Confirm-Tool 'Playwright Chromium' {
        Test-Command node.exe @('-e', "const { chromium } = require('playwright'); chromium.launch().then(b => b.close()).catch(() => process.exit(1))")
    } {
        Invoke-Installer node.exe @('node_modules/playwright/cli.js', 'install', 'chromium', '--only-shell', '--force', '--no-remove')
    }
    $remotion = 'node_modules/@remotion/cli/remotion-cli.js'
    # Remotion's browser ensure command can download, so probe its pinned renderer's cache directly.
    $remotionBrowserProbe = @'
const path = require('node:path');
const renderer = path.dirname(require.resolve('@remotion/renderer'));
const { getRevisionInfo } = require(path.join(renderer, 'browser/BrowserFetcher.js'));
const status = getRevisionInfo({ chromeMode: 'headless-shell', version: null });
process.exit(status.local ? 0 : 1);
'@
    $null = Confirm-Tool 'Remotion CLI and browser' {
        (Test-Command node.exe @($remotion, 'versions')) -and
            (Test-Command node.exe @('-e', $remotionBrowserProbe))
    } {
        Invoke-Installer node.exe @($remotion, 'browser', 'ensure')
    }
    $hyperframes = 'node_modules/hyperframes/bin/hyperframes.mjs'
    $null = Confirm-Tool 'HyperFrames CLI and browser' {
        $browser = & node.exe $hyperframes browser path 2>$null
        ($LASTEXITCODE -eq 0) -and ($browser -is [string]) -and (Test-Path -LiteralPath $browser -PathType Leaf)
    } {
        Invoke-Installer node.exe @($hyperframes, 'browser', 'ensure')
    }
}

function Initialize-PythonTools {
    $audioPython = Join-Path $repo '.venv-audio/Scripts/python.exe'
    $venvReady = Confirm-Tool 'Audio Python environment' { Test-Command $audioPython @('--version') } {
        Invoke-Installer py.exe @('-3.11', '-m', 'venv', '.venv-audio')
    }
    if ($venvReady) {
        $null = Confirm-Tool 'Audio analysis packages' {
            Test-Command $audioPython @('-B', '-c', "import librosa, numpy; assert librosa.__version__ == '0.11.0'")
        } {
            Invoke-Installer $audioPython @('-m', 'pip', 'install', '-r', 'requirements-audio.txt')
        }
    }

    $pipReady = Confirm-Tool 'pip for Python 3.11' { Test-Command py.exe @('-3.11', '-m', 'pip', '--version') } {
        Invoke-Installer py.exe @('-3.11', '-m', 'ensurepip')
    }
    if (-not $pipReady) {
        Add-Issue 'Python media packages' 'requires pip for Python 3.11'
        return
    }
    $null = Confirm-Tool 'yt-dlp and YouTube challenge scripts' {
        (Test-Command py.exe @('-3.11', '-m', 'yt_dlp', '--version')) -and
            (Test-Command py.exe @('-3.11', '-B', '-c', 'import yt_dlp_ejs'))
    } {
        Invoke-Installer py.exe @('-3.11', '-m', 'pip', 'install', 'yt-dlp[default]')
    }
    $mediaPackages = [ordered]@{
        'faster-whisper' = 'faster_whisper'
        'opencv-python-headless' = 'cv2'
        'rembg[cpu]' = 'rembg'
        'scipy' = 'scipy.signal'
        'Pillow' = 'PIL.Image'
        'playwright' = 'playwright.sync_api'
    }
    foreach ($package in $mediaPackages.Keys) {
        $module = $mediaPackages[$package]
        $null = Confirm-Tool $package { Test-Command py.exe @('-3.11', '-B', '-c', "import $module") } {
            Invoke-Installer py.exe @('-3.11', '-m', 'pip', 'install', $package)
        }
    }

    $posterBrowserProbe = @'
import sys
sys.path.insert(0, '.agents/skills/design-poster/scripts')
from render_html import launch
from playwright.sync_api import sync_playwright
with sync_playwright() as playwright:
    browser = launch(playwright)
    if browser is None:
        sys.exit(1)
    browser.close()
'@
    $null = Confirm-Tool 'Poster rendering browser' { Test-Command py.exe @('-3.11', '-B', '-c', $posterBrowserProbe) } {
        Invoke-Installer py.exe @('-3.11', '-m', 'playwright', 'install', 'chromium')
    }
}

$installLock = $null
Push-Location -LiteralPath $repo
try {
    if (-not $CheckOnly) {
        $installLock = [System.Threading.Mutex]::new($false, 'Local\VideoTools.Onboarding')
        try { $ownsLock = $installLock.WaitOne(0) }
        catch [System.Threading.AbandonedMutexException] { $ownsLock = $true }
        if (-not $ownsLock) { throw 'Video Tools onboarding is already running in another process.' }
    }

    $nodeReady = Confirm-Tool 'Node.js 22+ and npm' { Test-Node } {
        Install-WinGetPackage 'OpenJS.NodeJS.22'
        if (-not (Test-Node)) { $env:Path = "$env:ProgramFiles\nodejs;$env:Path" }
    }
    $pythonReady = Confirm-Tool 'Python 3.11 and Windows Python launcher' { Test-Command py.exe @('-3.11', '--version') } {
        Install-WinGetPackage 'Python.Python.3.11'
    }
    $null = Confirm-Tool 'FFmpeg and FFprobe' {
        (Test-Command ffmpeg.exe @('-version')) -and (Test-Command ffprobe.exe @('-version'))
    } {
        Install-WinGetPackage 'Gyan.FFmpeg'
    }

    if ($nodeReady) {
        $blenderProbe = "const { spawnSync } = require('node:child_process'); const b = require('./src/blender-runner').findBlender(); process.exit(b && spawnSync(b, ['--version']).status === 0 ? 0 : 1);"
        $null = Confirm-Tool 'Blender' { Test-Command node.exe @('-e', $blenderProbe) } {
            Install-WinGetPackage 'BlenderFoundation.Blender'
        }
        Initialize-NodeTools
    } else {
        Add-Issue 'Blender and Node render tools' 'requires Node.js 22+ and npm'
    }

    if ($pythonReady) { Initialize-PythonTools }
    else { Add-Issue 'Audio and Python media tools' 'requires Python 3.11' }

    foreach ($product in @('FigCraft', 'EffectCraft', 'FilmCraft')) {
        $null = Confirm-Tool $product { Test-ArtCraft $product } { Install-ArtCraft $product }
    }
} finally {
    if ($installLock) {
        if ($ownsLock) { $installLock.ReleaseMutex() }
        $installLock.Dispose()
    }
    Pop-Location
}

if ($issues.Count -gt 0) {
    Write-Host "Video Tools needs attention: $($issues -join ', ')"
    exit 1
}
Write-Host 'Video Tools is ready.'
exit 0
