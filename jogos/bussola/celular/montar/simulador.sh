#!/usr/bin/env bash
# Um comando: compila o Godot 4.8 para simulador arm64, monta o xcframework,
# abre o jogo em Compatibility no iPhone e no iPad simulados.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=comum.sh
source "$AQUI/comum.sh"

exigir_macos
escolher_xcode
preparar_pastas
instalar_editor
instalar_templates
bash "$AQUI/compilar_simulador.sh"

TRABALHO="$SAIDA/sim-trabalho"
rm -rf "$TRABALHO"
mkdir -p "$TRABALHO/origem"
rsync -a --delete \
	--exclude '.godot/' \
	--exclude 'celular/montar/saida/' \
	"$PROJ/" "$TRABALHO/origem/"
importar_projeto "$TRABALHO/origem" "$SAIDA/logs/sim-importar.log"

montar_app() {
	local etiqueta="$1" cena="$2"
	local copia="$TRABALHO/copia-$etiqueta"
	bash "$AQUI/copia_compatibilidade.sh" "$TRABALHO/origem" "$copia" "$cena"
	local xcode="$TRABALHO/xcode-$etiqueta"
	local xcodeproj
	xcodeproj="$(exportar_xcode "$copia" "$xcode" "$SAIDA/logs/sim-exportar-$etiqueta.log")"
	bash "$AQUI/xcframework_simulador.sh" "$xcode"
	local derived="$TRABALHO/derived-$etiqueta"
	compilar_xcode "$xcodeproj" iphonesimulator Release "$derived" "$SAIDA/logs/sim-xcodebuild-$etiqueta.log"
	local app
	app="$(achar_app "$derived" "Release-iphonesimulator")"
	local bin
	bin="$(binario_do_app "$app")"
	lipo -info "$bin" | tee "$SAIDA/logs/sim-lipo-$etiqueta.txt" >&2
	python3 "$AQUI/provar_binario.py" --sdk iphonesimulator "$bin" | tee "$SAIDA/logs/sim-simbolos-$etiqueta.txt" >&2
	APP_MONTADO="$app"
}

# Sem $(): no bash 3.2 do Mac, set -e não vale dentro de $(montar_app).
montar_app abertura ""
APP_ABERTURA="$APP_MONTADO"
montar_app vila "res://mundo/porto.tscn"
APP_VILA="$APP_MONTADO"

# iPhone e iPad presentes na imagem macos-26.
bash "$AQUI/correr_simulador.sh" iphone "iPhone 17" "$APP_ABERTURA" "$APP_VILA"
bash "$AQUI/correr_simulador.sh" ipad "iPad (A16)" "$APP_ABERTURA" "$APP_VILA"

for logf in "$SAIDA"/logs/iphone-*.log "$SAIDA"/logs/ipad-*.log "$SAIDA"/logs/sim-importar.log; do
	[[ -f "$logf" ]] || continue
	if grep -E "SCRIPT ERROR" "$logf"; then
		morrer "SCRIPT ERROR em $logf"
	fi
done

# Confirma outra vez que o repositório não mudou o renderizador.
grep -q 'rendering_method.mobile="mobile"' "$PROJ/project.godot"
grep -q 'renderer/rendering_method="forward_plus"' "$PROJ/project.godot"

# A foto da abertura e da vila tem de mostrar o jogo, não o arranque cinzento.
for foto in iphone-menu.png iphone-vila.png ipad-menu.png ipad-vila.png; do
	caminho="$SAIDA/fotos/$foto"
	[[ -s "$caminho" ]] || morrer "foto em falta: $caminho"
	python3 "$AQUI/foto_jogo.py" jogo "$caminho" || morrer "a foto não mostra o jogo: $foto"
done
for foto in ipad-menu.png ipad-vila.png; do
	python3 "$AQUI/foto_jogo.py" faixa "$SAIDA/fotos/$foto" || morrer "no iPad o jogo ficou numa faixa: $foto"
done

log "Simuladores concluídos. Fotos em $SAIDA/fotos"
ls -la "$SAIDA/fotos"
