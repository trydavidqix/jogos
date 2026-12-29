#!/usr/bin/env bash
# Um comando: exporta, compila iphoneos arm64 Release sem assinatura e empacota o .ipa.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=comum.sh
source "$AQUI/comum.sh"

exigir_macos
escolher_xcode
preparar_pastas
instalar_editor
instalar_templates

TRABALHO="$SAIDA/ipa-trabalho"
rm -rf "$TRABALHO"
mkdir -p "$TRABALHO"
# Cópia de trabalho: o Team ID placeholder não volta ao Git.
rsync -a --delete \
	--exclude '.godot/' \
	--exclude 'celular/montar/saida/' \
	"$PROJ/" "$TRABALHO/projeto/"
injetar_team_placeholder "$TRABALHO/projeto/export_presets.cfg"

# Confirma que o projeto continua no renderizador Mobile no celular.
grep -q 'rendering_method.mobile="mobile"' "$TRABALHO/projeto/project.godot" \
	|| morrer "o project.godot da cópia de trabalho perdeu o renderizador Mobile."
grep -q 'rendering_method.mobile="mobile"' "$PROJ/project.godot" \
	|| morrer "o project.godot do repositório já não pede Mobile no celular."

importar_projeto "$TRABALHO/projeto" "$SAIDA/logs/ipa-importar.log"
XCODEPROJ="$(exportar_xcode "$TRABALHO/projeto" "$TRABALHO/xcode" "$SAIDA/logs/ipa-exportar.log")"
log "Xcode project: $XCODEPROJ"

DERIVED="$TRABALHO/derived"
compilar_xcode "$XCODEPROJ" iphoneos Release "$DERIVED" "$SAIDA/logs/ipa-xcodebuild.log"
if grep -F "Undefined symbols" "$SAIDA/logs/ipa-xcodebuild.log"; then
	morrer "o linker deixou símbolos por resolver"
fi
grep -F "BUILD SUCCEEDED" "$SAIDA/logs/ipa-xcodebuild.log" \
	|| morrer "o xcodebuild não terminou com BUILD SUCCEEDED"
APP="$(achar_app "$DERIVED" "Release-iphoneos")"
BIN="$(binario_do_app "$APP")"
log "App: $APP"
log "Binário: $BIN"

{
	echo "=== lipo -info ==="
	lipo -info "$BIN"
	echo "=== otool -hv ==="
	otool -hv "$BIN"
	echo "=== otool -L ==="
	otool -L "$BIN"
	echo "=== file ==="
	file "$BIN"
} | tee "$SAIDA/logs/ipa-lipo-otool.txt"

python3 "$AQUI/provar_binario.py" --sdk iphoneos "$BIN" | tee "$SAIDA/logs/ipa-simbolos.txt"

PACOTE="$TRABALHO/pacote"
rm -rf "$PACOTE"
mkdir -p "$PACOTE/Payload"
cp -R "$APP" "$PACOTE/Payload/"
IPA="$SAIDA/Bussola-das-Mares-iphoneos-arm64.ipa"
rm -f "$IPA"
( cd "$PACOTE" && zip -qry "$IPA" Payload )
log "IPA: $IPA ($(wc -c < "$IPA") bytes)"

# Segunda leitura a partir do .ipa, para a prova não depender só da pasta DerivedData.
PROVA="$TRABALHO/prova-ipa"
rm -rf "$PROVA"
mkdir -p "$PROVA"
unzip -q "$IPA" -d "$PROVA"
APP_IPA="$(find "$PROVA/Payload" -name '*.app' -type d | head -1)"
BIN_IPA="$(binario_do_app "$APP_IPA")"
python3 "$AQUI/provar_binario.py" --sdk iphoneos "$BIN_IPA" | tee -a "$SAIDA/logs/ipa-simbolos.txt"

if grep -E "SCRIPT ERROR" "$SAIDA/logs/ipa-exportar.log" "$SAIDA/logs/ipa-importar.log"; then
	morrer "a exportação ou a importação registou SCRIPT ERROR"
fi

log "IPA pronto: $IPA"
