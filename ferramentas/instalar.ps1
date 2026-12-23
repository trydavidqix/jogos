# Instala o addon MCP do Blender. Pode correr mais de uma vez.
# Requisitos: ver 'Noutro PC' em WORKFLOW.md.
$ErrorActionPreference = 'Stop'
$codigo = 0
$log = Join-Path $PSScriptRoot '..\_downloads\instalar.log'
Start-Transcript -Path $log -Force | Out-Null
try {
    if (-not (Get-Command uvx -ErrorAction SilentlyContinue)) { throw 'uvx em falta: instalar o uv' }
    # Addon do Blender
    $env:DISABLE_TELEMETRY = 'true'
    $ErrorActionPreference = 'Continue'
    $addons = Join-Path $env:APPDATA 'Blender Foundation\Blender\5.3\scripts\addons'
    New-Item -ItemType Directory -Force $addons | Out-Null
    uvx 'mcp-for-blender==2.7.0' install-addon --addons-dir $addons
    if ($LASTEXITCODE) { throw 'instalacao do addon falhou' }
    & 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' --background --python-exit-code 1 --python (Join-Path $PSScriptRoot 'ativar_addon.py')
    if ($LASTEXITCODE) { throw 'ativacao do addon falhou' }
    'FIM_OK'
} catch { "FIM_ERRO $_"; $codigo = 1 } finally { Stop-Transcript | Out-Null }
exit $codigo
