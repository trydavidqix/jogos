# Prepara os templates e definicoes do Godot e o addon MCP do Blender. Pode correr mais de uma vez.
# Requisitos: ver 'Noutro PC' em WORKFLOW.md.
$ErrorActionPreference = 'Stop'
$codigo = 0
$log = Join-Path $PSScriptRoot '..\_downloads\instalar.log'
Start-Transcript -Path $log -Force | Out-Null
try {
    if (-not $env:JAVA_HOME) { throw 'JAVA_HOME em falta: instalar o JDK 17' }
    if (-not (Get-Command uvx -ErrorAction SilentlyContinue)) { throw 'uvx em falta: instalar o uv' }
    if (-not (Test-Path "$env:LOCALAPPDATA\Android\Sdk\platforms\android-36")) { throw 'Android SDK API 36 em falta' }
    $raiz = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
    # 1. Export templates
    $dest = Join-Path $env:APPDATA 'Godot\export_templates\4.8.stable'
    New-Item -ItemType Directory -Force $dest | Out-Null
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $tpz = Join-Path $raiz '_downloads\godot-templates\Godot_v4.8-stable_export_templates.tpz'
    $quero = '^templates/(android_.*|ios\.zip|icudt_godot\.dat|version\.txt|windows_(debug|release)_x86_64.*|web_nothreads_.*)$'
    $zip = [IO.Compression.ZipFile]::OpenRead($tpz)
    foreach ($e in $zip.Entries) {
        if ($e.FullName -match $quero) {
            $f = Join-Path $dest $e.Name
            if (-not (Test-Path $f) -or (Get-Item $f).Length -ne $e.Length) {
                [IO.Compression.ZipFileExtensions]::ExtractToFile($e, $f, $true)
            }
        }
    }
    $zip.Dispose()
    "TEMPLATES " + (Get-ChildItem $dest).Count + " versao " + (Get-Content (Join-Path $dest 'version.txt'))
    # 2. Keystore de debug (senha publica padrao do Android, so para testes)
    $seg = Join-Path $raiz '.segredos'
    New-Item -ItemType Directory -Force $seg | Out-Null
    $ks = Join-Path $seg 'debug.keystore'
    if (-not (Test-Path $ks)) {
        & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -keystore $ks -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Android Debug,O=Android,C=US'
        if ($LASTEXITCODE) { throw 'keytool falhou' }
    }
    # 3. Definicoes do editor (so cria se ainda nao existirem)
    $es = Join-Path $env:APPDATA 'Godot\editor_settings-4.8.tres'
    if (-not (Test-Path $es)) {
        $j = $env:JAVA_HOME.TrimEnd('\') -replace '\\','/'
        $a = "$env:LOCALAPPDATA/Android/Sdk" -replace '\\','/'
        $k = $ks -replace '\\','/'
        $t = "[gd_resource type=`"EditorSettings`" format=3]`n`n[resource]`nexport/android/java_sdk_path = `"$j`"`nexport/android/android_sdk_path = `"$a`"`nexport/android/debug_keystore = `"$k`"`nexport/android/debug_keystore_user = `"androiddebugkey`"`nexport/android/debug_keystore_pass = `"android`"`n"
        [IO.File]::WriteAllText($es, $t)
        'EDITOR_SETTINGS criado'
    } else { 'EDITOR_SETTINGS ja existia, nao alterado' }
    # 4. Addon do Blender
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
