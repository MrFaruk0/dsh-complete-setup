[CmdletBinding()]
param([string]$Destination = (Join-Path $env:LOCALAPPDATA 'DSH-Complete'), [switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$stage = 'preflight'
try {
    if ($env:OS -ne 'Windows_NT') { throw 'Windows required' }
    if (-not [IO.Path]::IsPathRooted($Destination)) { throw 'absolute path required' }
    if (Test-Path -LiteralPath $Destination) {
        Write-Host 'Destination exists. Nothing overwritten. Use the existing launcher or choose a new -Destination.'
        exit 2
    }
    function HasTool($id) {
        switch ($id) {
            'OpenJS.NodeJS.24' { return [bool](Get-Command node.exe -ErrorAction SilentlyContinue) }
            'Python.Python.3.14' { return [bool](Get-Command py.exe -ErrorAction SilentlyContinue) }
            'OpenAI.Codex' { return [bool](Get-Command codex -ErrorAction SilentlyContinue) }
            'Google.AntigravityCLI' { return [bool](Get-Command agy -ErrorAction SilentlyContinue) }
            'Obsidian.Obsidian' {
                if ((Test-Path "$env:LOCALAPPDATA\Obsidian\Obsidian.exe") -or (Test-Path "$env:ProgramFiles\Obsidian\Obsidian.exe") -or (Test-Path 'Registry::HKEY_CLASSES_ROOT\obsidian\shell\open\command')) { return $true }
                return $false
            }
        }
    }
    foreach ($id in 'OpenJS.NodeJS.24','Python.Python.3.14','Obsidian.Obsidian','OpenAI.Codex','Google.AntigravityCLI') {
        $stage = $id
        if (HasTool $id) { Write-Host "Found $id"; continue }
        Write-Host "Missing: $id"
        if ($CheckOnly) { continue }
        & winget install --exact --id $id --source winget --no-upgrade
        if ($LASTEXITCODE -ne 0) { throw 'dependency failed' }
        $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:Path
        if (-not (HasTool $id)) { throw 'restart shell and check dependency' }
    }
    if ($CheckOnly) { exit 0 }
    $stage = 'Node 24 and Python 3.12+ (use a fresh shell after installing tools)'
    if ((node.exe -p 'process.versions.node.split(String.fromCharCode(46))[0]') -ne '24') { throw 'node version' }
    & py.exe -3 -I -c 'import sys;sys.exit(sys.version_info < (3,12))'
    if ($LASTEXITCODE -ne 0) { throw 'python version' }
    $stage = 'isolated system'
    & py.exe -3 -I (Join-Path $PSScriptRoot 'setup.py') $Destination
    if ($LASTEXITCODE -ne 0) { exit 1 }
    Write-Host 'Opening the new vault in Obsidian. If asked, confirm the folder in Obsidian.'
    $stage = 'Obsidian handoff (open the new vault folder manually if necessary)'
    Start-Process ('obsidian://open?path=' + [Uri]::EscapeDataString((Join-Path $Destination 'vault')))
} catch {
    Write-Host "Stopped at $stage. Check prerequisites and approval prompts. No automatic cleanup was performed."
    exit 1
}
