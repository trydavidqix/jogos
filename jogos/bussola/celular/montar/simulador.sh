#!/usr/bin/env bash
# Um comando: compila o Godot 4.8 para simulador arm64, monta o xcframework,
# abre o mínimo e o jogo em Compatibility no iPhone e no iPad simulados.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=comum.sh
source "$AQUI/comum.sh"

exigir_macos
escolher_xcode
preparar_pastas

agora() { date +%s; }
tempo() {
	local etiqueta="$1" inicio="$2"
	log "TEMPO ${etiqueta}: $(( $(agora) - inicio )) s"
}

T_TOTAL="$(agora)"
T="$(agora)"
instalar_editor
tempo "editor" "$T"
T="$(agora)"
instalar_templates
tempo "templates" "$T"
T="$(agora)"
bash "$AQUI/compilar_simulador.sh"
tempo "compilar-simulador" "$T"

TRABALHO="$SAIDA/sim-trabalho"
rm -rf "$TRABALHO"
mkdir -p "$TRABALHO/origem"
rsync -a --delete \
	--exclude '.godot/' \
	--exclude 'celular/montar/saida/' \
	"$PROJ/" "$TRABALHO/origem/"
T="$(agora)"
importar_projeto "$TRABALHO/origem" "$SAIDA/logs/sim-importar.log"
tempo "importar-jogo" "$T"

montar_app() {
	local etiqueta="$1" cena="$2"
	local copia="$TRABALHO/copia-$etiqueta"
	bash "$AQUI/copia_compatibilidade.sh" "$TRABALHO/origem" "$copia" "$cena"
	local xcode="$TRABALHO/xcode-$etiqueta"
	local xcodeproj
	local t
	t="$(agora)"
	xcodeproj="$(exportar_xcode "$copia" "$xcode" "$SAIDA/logs/sim-exportar-$etiqueta.log")"
	tempo "exportar-$etiqueta" "$t"
	bash "$AQUI/xcframework_simulador.sh" "$xcode"
	local derived="$TRABALHO/derived-$etiqueta"
	t="$(agora)"
	compilar_xcode "$xcodeproj" iphonesimulator Release "$derived" "$SAIDA/logs/sim-xcodebuild-$etiqueta.log"
	tempo "xcodebuild-$etiqueta" "$t"
	local app
	app="$(achar_app "$derived" "Release-iphonesimulator")"
	local bin
	bin="$(binario_do_app "$app")"
	lipo -info "$bin" | tee "$SAIDA/logs/sim-lipo-$etiqueta.txt" >&2
	python3 "$AQUI/provar_binario.py" --sdk iphonesimulator "$bin" | tee "$SAIDA/logs/sim-simbolos-$etiqueta.txt" >&2
	APP_MONTADO="$app"
}

montar_minimo() {
	local origem="$TRABALHO/minimo-origem"
	rm -rf "$origem"
	mkdir -p "$origem"
	rsync -a "$AQUI/minimo/" "$origem/"
	cp "$PROJ/celular/icones/icone_1024.png" "$origem/icon.png"
	injetar_team_placeholder "$origem/export_presets.cfg"
	local t
	t="$(agora)"
	importar_projeto "$origem" "$SAIDA/logs/sim-importar-minimo.log"
	tempo "importar-minimo" "$t"
	local xcode="$TRABALHO/xcode-minimo"
	local xcodeproj
	t="$(agora)"
	xcodeproj="$(exportar_xcode "$origem" "$xcode" "$SAIDA/logs/sim-exportar-minimo.log")"
	tempo "exportar-minimo" "$t"
	bash "$AQUI/xcframework_simulador.sh" "$xcode"
	local derived="$TRABALHO/derived-minimo"
	t="$(agora)"
	compilar_xcode "$xcodeproj" iphonesimulator Release "$derived" "$SAIDA/logs/sim-xcodebuild-minimo.log"
	tempo "xcodebuild-minimo" "$t"
	local app
	app="$(achar_app "$derived" "Release-iphonesimulator")"
	local bin
	bin="$(binario_do_app "$app")"
	lipo -info "$bin" | tee "$SAIDA/logs/sim-lipo-minimo.txt" >&2
	python3 "$AQUI/provar_binario.py" --sdk iphonesimulator "$bin" | tee "$SAIDA/logs/sim-simbolos-minimo.txt" >&2
	APP_MONTADO="$app"
}

# Sem $(): no bash 3.2 do Mac, set -e não vale dentro de $(montar_app).
montar_minimo
APP_MINIMO="$APP_MONTADO"
montar_app meio "res://celular/prova_meio.tscn"
APP_MEIO="$APP_MONTADO"
montar_app abertura ""
APP_ABERTURA="$APP_MONTADO"
montar_app vila "res://mundo/porto.tscn"
APP_VILA="$APP_MONTADO"

FALHOU=0
T="$(agora)"
if ! bash "$AQUI/correr_simulador.sh" iphone "iPhone 17" "$APP_MINIMO" "$APP_MEIO" "$APP_ABERTURA" "$APP_VILA"; then
	FALHOU=1
fi
tempo "iphone" "$T"
T="$(agora)"
if ! bash "$AQUI/correr_simulador.sh" ipad "iPad (A16)" "$APP_MINIMO" "$APP_MEIO" "$APP_ABERTURA" "$APP_VILA"; then
	FALHOU=1
fi
tempo "ipad" "$T"

for logf in "$SAIDA"/logs/iphone-*.log "$SAIDA"/logs/ipad-*.log "$SAIDA"/logs/sim-importar.log "$SAIDA"/logs/sim-importar-minimo.log; do
	[[ -f "$logf" ]] || continue
	log "===== $logf ====="
	cat "$logf" >&2 || true
	if grep -E "SCRIPT ERROR" "$logf"; then
		FALHOU=1
		log "SCRIPT ERROR em $logf"
	fi
done

# Confirma outra vez que o repositório não mudou o renderizador.
grep -q 'rendering_method.mobile="mobile"' "$PROJ/project.godot"
grep -q 'renderer/rendering_method="forward_plus"' "$PROJ/project.godot"

# A foto da abertura e da vila tem de mostrar o jogo na horizontal.
for foto in iphone-menu.png iphone-vila.png ipad-menu.png ipad-vila.png iphone-minimo.png ipad-minimo.png iphone-meio.png ipad-meio.png; do
	caminho="$SAIDA/fotos/$foto"
	if [[ ! -s "$caminho" ]]; then
		log "foto em falta: $foto"
		FALHOU=1
	fi
done

tempo "total" "$T_TOTAL"
log "Simuladores concluídos. Fotos em $SAIDA/fotos"
ls -la "$SAIDA/fotos"

if (( FALHOU != 0 )); then
	morrer "a prova do simulador falhou"
fi
