#!/usr/bin/env bash
# Instala, abre, espera o mínimo e o jogo, fotografa na horizontal.
# O jogo só conta como aberto com a linha no registo E foto que não é
# ecrã inicial nem arranque. 8 minutos por arranque; senão sai != 0.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=comum.sh
source "$AQUI/comum.sh"

NOME="${1:?nome visível, p.ex. iphone}"
APARELHO="${2:?nome do simulador, p.ex. iPhone 17}"
APP_MINIMO="${3:?caminho do .app mínimo}"
APP_MEIO="${4:?caminho do .app da cena 3D de prova}"
APP_ABERTURA="${5:?caminho do .app da abertura}"
APP_VILA="${6:?caminho do .app da vila}"

UDID="$(xcrun simctl list devices available -j | python3 -c '
import json,sys
nome=sys.argv[1]
dados=json.load(sys.stdin)
for runtime, aparelhos in dados.get("devices", {}).items():
    if "iOS" not in runtime:
        continue
    for d in aparelhos:
        if d.get("name") == nome and d.get("isAvailable", True):
            print(d["udid"])
            raise SystemExit(0)
raise SystemExit("simulador não encontrado: " + nome)
' "$APARELHO")"

ESPERA_MAX=480
INTERVALO=10
FALHAS=0
CASA=""
LOG_STREAM_PID=""

marcar_falha() {
	FALHAS=$((FALHAS + 1))
	log "FALHA: $*"
}

agora() { date +%s; }

tempo() {
	local etiqueta="$1" inicio="$2"
	log "TEMPO ${NOME} ${etiqueta}: $(( $(agora) - inicio )) s"
}

reduzir() {
	local origem="$1" destino="$2"
	if command -v sips >/dev/null; then
		sips -Z 320 "$origem" --out "$destino" >/dev/null
	else
		cp "$origem" "$destino"
	fi
}

foto() {
	local ficheiro="$1"
	xcrun simctl io "$UDID" screenshot "$ficheiro"
	[[ -s "$ficheiro" ]] || morrer "screenshot vazio: $ficheiro"
	log "Foto $ficheiro"
}

foto_reduzida() {
	local origem="$1"
	local dest="${origem%.png}.prova.png"
	reduzir "$origem" "$dest"
	printf '%s\n' "$dest"
}

mostrar_godot() {
	local logf="$1"
	log "----- Godot $logf -----"
	if [[ -f "$logf" ]]; then
		cat "$logf" >&2 || true
	else
		log "(registo em falta: $logf)"
	fi
	if [[ -f "$logf.godot" ]]; then
		log "----- godot.log $logf.godot -----"
		cat "$logf.godot" >&2 || true
	fi
	if [[ -f "$logf.oslog" ]]; then
		log "----- oslog $logf.oslog (últimas 80) -----"
		tail -80 "$logf.oslog" >&2 || true
	fi
	log "----- fim Godot -----"
}

colher_contentor() {
	local bundle="$1" logf="$2"
	local dados
	dados="$(xcrun simctl get_app_container "$UDID" "$bundle" data 2>/dev/null || true)"
	[[ -n "$dados" ]] || return 0
	: >"$logf.godot"
	while IFS= read -r f; do
		[[ -f "$f" ]] || continue
		printf '=== %s ===\n' "$f" >>"$logf.godot"
		cat "$f" >>"$logf.godot" || true
	done < <(find "$dados" \( -name 'godot.log' -o -name '*.log' -o -name 'minimo_pronto.txt' -o -name 'meio_pronto.txt' -o -name 'ciclo.txt' -o -name 'prova.txt' \) 2>/dev/null || true)
}

colher_oslog() {
	local processo="$1" logf="$2"
	xcrun simctl spawn "$UDID" log show --last 10m --style compact \
		--predicate "process == \"Bussola\" OR process == \"$processo\"" >"$logf.oslog" 2>/dev/null || true
}

juntar_marcas() {
	local logf="$1"
	local junto="$logf.junto"
	{
		[[ -f "$logf" ]] && cat "$logf"
		[[ -f "$logf.godot" ]] && cat "$logf.godot"
		[[ -f "$logf.oslog" ]] && cat "$logf.oslog"
		[[ -f "$logf.stream" ]] && cat "$logf.stream"
	} >"$junto"
	printf '%s\n' "$junto"
}

tem_marca() {
	local logf="$1" marca="$2"
	local junto
	junto="$(juntar_marcas "$logf")"
	grep -F "$marca" "$junto" >/dev/null
}

parar_stream() {
	if [[ -n "${LOG_STREAM_PID}" ]]; then
		kill "$LOG_STREAM_PID" 2>/dev/null || true
		wait "$LOG_STREAM_PID" 2>/dev/null || true
		LOG_STREAM_PID=""
	fi
}

abrir() {
	local app="$1" logf="$2" bundle="$3" processo="$4"
	parar_stream
	xcrun simctl terminate "$UDID" "$bundle" 2>/dev/null || true
	xcrun simctl uninstall "$UDID" "$bundle" 2>/dev/null || true
	xcrun simctl install "$UDID" "$app"
	: >"$logf"
	# O mínimo e o jogo aparecem os dois como processo Bussola no simulador.
	xcrun simctl spawn "$UDID" log stream --level debug --style compact \
		--predicate "process == \"Bussola\" OR process == \"$processo\"" >"$logf.stream" 2>&1 &
	LOG_STREAM_PID=$!
	# --console-pty e --verbose: print, erros e versão do motor no registo.
	xcrun simctl launch --console-pty --terminate-running-process \
		"$UDID" "$bundle" --verbose >"$logf" 2>&1 &
	echo $! >"$logf.pid"
	sleep 2
	log "Processos no simulador depois de abrir $bundle:"
	xcrun simctl spawn "$UDID" launchctl list 2>/dev/null | grep -i -E 'bussola|minimo|godot' || true
}

horizontal() {
	local tentativa foto_atual reduzida
	for tentativa in 1 2 3 4 5 6; do
		foto_atual="$SAIDA/fotos/${NOME}-orientacao-${tentativa}.png"
		foto "$foto_atual"
		reduzida="$(foto_reduzida "$foto_atual")"
		if python3 "$AQUI/foto_jogo.py" horizontal "$reduzida"; then
			log "Simulador $NOME na horizontal"
			return 0
		fi
		if ! python3 "$AQUI/toque_simulador.py" rodar; then
			log "rodar falhou na tentativa $tentativa"
		fi
		sleep 2
	done
	log "O simulador $NOME ficou em pé. No iOS 26 a captura do simctl sai em pé."
	return 0
}

foto_passa() {
	local ficheiro="$1" modo="$2"
	local reduzida casa_red=""
	reduzida="$(foto_reduzida "$ficheiro")"
	python3 "$AQUI/foto_jogo.py" estado "$reduzida" || true
	if python3 "$AQUI/foto_jogo.py" horizontal "$reduzida"; then
		log "foto na horizontal: $ficheiro"
	else
		log "foto em pé: $ficheiro"
	fi
	if [[ -n "$CASA" ]]; then
		casa_red="$(foto_reduzida "$CASA")"
		if python3 "$AQUI/foto_jogo.py" casa "$reduzida" "$casa_red"; then
			log "a foto ainda é o ecrã inicial: $ficheiro"
			return 1
		fi
	fi
	# A cena 3D de prova é cinzenta: o cubo azul é que a separa do arranque.
	if [[ "$modo" != cena ]] && python3 "$AQUI/foto_jogo.py" arranque "$reduzida"; then
		log "a foto ainda é o arranque do Godot: $ficheiro"
		return 1
	fi
	if ! python3 "$AQUI/foto_jogo.py" "$modo" "$reduzida" ${casa_red:+"$casa_red"}; then
		log "a foto não passou em $modo: $ficheiro"
		return 1
	fi
	if [[ "$NOME" == ipad && "$modo" == jogo ]]; then
		if ! python3 "$AQUI/foto_jogo.py" faixa "$reduzida"; then
			log "no iPad o jogo ficou numa faixa: $ficheiro"
			return 1
		fi
		log "iPad ocupa o ecrã todo: $ficheiro"
	fi
	return 0
}

esperar_prova() {
	local logf="$1" dest="$2" etiqueta="$3" marca="$4" modo="$5" bundle="$6" processo="$7"
	local pasta="$SAIDA/fotos/arranque-${NOME}-${etiqueta}"
	mkdir -p "$pasta"
	local inicio ultima n agora_s
	inicio="$(agora)"
	n=0
	ultima=""
	while true; do
		colher_contentor "$bundle" "$logf"
		n=$((n + 1))
		ultima="$pasta/t$(printf '%03d' "$n").png"
		foto "$ultima"
		local marca_ok=0 foto_ok=0
		if tem_marca "$logf" "$marca"; then
			marca_ok=1
		fi
		if foto_passa "$ultima" "$modo"; then
			foto_ok=1
		fi
		if (( marca_ok == 1 && foto_ok == 1 )); then
			cp "$ultima" "$dest"
			colher_oslog "$processo" "$logf"
			if [[ -f "$logf.stream" ]]; then
				cat "$logf.stream" >>"$logf.oslog" || true
			fi
			mostrar_godot "$logf"
			tempo "espera-${etiqueta}" "$inicio"
			log "Aberto ${etiqueta}: marca '$marca' e foto válida após $(( $(agora) - inicio )) s"
			return 0
		fi
		agora_s="$(agora)"
		if (( agora_s - inicio >= ESPERA_MAX )); then
			cp "$ultima" "$dest"
			cp "$ultima" "$SAIDA/fotos/${NOME}-${etiqueta}-ultima.png"
			colher_oslog "$processo" "$logf"
			if [[ -f "$logf.stream" ]]; then
				cat "$logf.stream" >>"$logf.oslog" || true
			fi
			mostrar_godot "$logf"
			tempo "espera-${etiqueta}-falhou" "$inicio"
			marcar_falha "não abriu ${NOME} ${etiqueta} em 8 minutos (marca='$marca' vista=${marca_ok})"
			return 1
		fi
		log "À espera de ${etiqueta}: marca=${marca_ok} foto=${foto_ok} t=$(( agora_s - inicio ))s"
		sleep "$INTERVALO"
	done
}

fotografar_grupos() {
	local logf="$1" bundle="$2" processo="$3" marca="$4" foto_final="$5" etiqueta="$6"
	local grupos=(vazio chao casas plantas agua personagens ceu sombras efeitos tudo)
	local inicio marca_vila=0 ciclo_antes="" ciclo_agora="" grupo dest
	inicio="$(agora)"
	while true; do
		colher_contentor "$bundle" "$logf"
		if tem_marca "$logf" "$marca"; then
			marca_vila=1
			break
		fi
		if (( $(agora) - inicio >= 180 )); then
			foto "$SAIDA/fotos/${NOME}-${foto_final}.png"
			mostrar_godot "$logf"
			marcar_falha "${etiqueta} ${NOME}: ${marca} não apareceu em 180 s"
			return 1
		fi
		sleep 3
	done
	log "${marca} vista em ${NOME}; a fotografar grupos"
	for grupo in "${grupos[@]}"; do
		local tgrupo espera_g=0 ciclo_visto="" ciclo_parado_desde=0
		tgrupo="$(agora)"
		while true; do
			colher_contentor "$bundle" "$logf"
			if tem_marca "$logf" "GRUPO ${grupo} PRONTO"; then
				break
			fi
			ciclo_agora="$(grep -A1 'ciclo.txt' "$logf.godot" | tail -1 || true)"
			if [[ -n "$ciclo_agora" && "$ciclo_agora" == "$ciclo_visto" ]]; then
				if (( ciclo_parado_desde == 0 )); then
					ciclo_parado_desde="$(agora)"
				elif (( $(agora) - ciclo_parado_desde >= 180 )); then
					log "GRUPO ${grupo}: ciclo parado 180 s em '${ciclo_agora}'"
					break
				fi
			else
				ciclo_visto="$ciclo_agora"
				ciclo_parado_desde=0
			fi
			if (( $(agora) - tgrupo >= 1200 )); then
				log "GRUPO ${grupo} sem PRONTO em 1200 s"
				break
			fi
			sleep 2
			espera_g=$((espera_g + 1))
		done
		dest="$SAIDA/fotos/${NOME}-${etiqueta}-grupo-${grupo}.png"
		foto "$dest"
		python3 "$AQUI/foto_jogo.py" estado "$(foto_reduzida "$dest")" || true
		ciclo_agora="$(grep -A1 'ciclo.txt' "$logf.godot" | tail -1 || true)"
		log "CICLO ${NOME} ${etiqueta} grupo=${grupo} ficheiro='${ciclo_agora}' antes='${ciclo_antes}'"
		if foto_passa "$dest" jogo; then
			log "Foto de ${etiqueta} passou no grupo ${grupo}: $dest"
			cp "$dest" "$SAIDA/fotos/${NOME}-${foto_final}.png"
		fi
		if [[ -n "$ciclo_antes" && "$ciclo_agora" == "$ciclo_antes" ]]; then
			log "CICLO PARADO ${NOME} no grupo ${grupo}"
			print_ciclo_parado=1
		fi
		ciclo_antes="$ciclo_agora"
		if tem_marca "$logf" "GRUPOS FIM"; then
			break
		fi
		if ! tem_marca "$logf" "GRUPO ${grupo} PRONTO"; then
			log "A parar grupos: o ciclo não fechou ${grupo}"
			break
		fi
	done
	if [[ ! -s "$SAIDA/fotos/${NOME}-${foto_final}.png" ]]; then
		foto "$SAIDA/fotos/${NOME}-${foto_final}.png"
	fi
	if [[ "$etiqueta" == vila ]]; then
		foto "$SAIDA/fotos/${NOME}-vila-toque.png"
		foto "$SAIDA/fotos/${NOME}-vila-pular.png"
	fi
	colher_oslog "$processo" "$logf"
	if [[ -f "$logf.stream" ]]; then
		cat "$logf.stream" >>"$logf.oslog" || true
	fi
	mostrar_godot "$logf"
	tempo "espera-${etiqueta}-grupos" "$inicio"
	if foto_passa "$SAIDA/fotos/${NOME}-${foto_final}.png" jogo && tem_marca "$logf" "$marca"; then
		log "Aberto ${etiqueta}: marca e foto válida"
		return 0
	fi
	marcar_falha "não abriu ${NOME} ${etiqueta}: grupos fotografados, foto ainda não é o jogo (marca vista=${marca_vila})"
	return 1
}

log "Simulador $APARELHO ($NOME) udid=$UDID"
T0="$(agora)"
xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b
tempo "boot" "$T0"
open -a Simulator --args -CurrentDeviceUDID "$UDID" || true
sleep 2
horizontal || true

CASA="$SAIDA/fotos/${NOME}-casa.png"
foto "$CASA"
python3 "$AQUI/foto_jogo.py" estado "$(foto_reduzida "$CASA")" || true

# --- Mínimo: quadrado magenta e print. Se isto parar, a culpa é do simulador. ---
LOG_MIN="$SAIDA/logs/${NOME}-minimo.log"
T1="$(agora)"
abrir "$APP_MINIMO" "$LOG_MIN" "org.bussola.minimo" "Bussola"
tempo "abrir-minimo" "$T1"
if esperar_prova "$LOG_MIN" "$SAIDA/fotos/${NOME}-minimo.png" "minimo" "MINIMO PRONTO" "minimo" "org.bussola.minimo" "Bussola"; then
	log "Mínimo aberto em $NOME"
else
	log "Mínimo NÃO abriu em $NOME"
fi
xcrun simctl terminate "$UDID" "org.bussola.minimo" 2>/dev/null || true
parar_stream

# --- Metade: cena 3D mínima no projeto do jogo, sem a vila. ---
LOG_MEIO="$SAIDA/logs/${NOME}-meio.log"
TMEIO="$(agora)"
abrir "$APP_MEIO" "$LOG_MEIO" "$BUNDLE_ID" "Bussola"
tempo "abrir-meio" "$TMEIO"
if esperar_prova "$LOG_MEIO" "$SAIDA/fotos/${NOME}-meio.png" "meio" "MEIO PRONTO" "cena" "$BUNDLE_ID" "Bussola"; then
	log "Cena 3D de prova aberta em $NOME"
else
	log "Cena 3D de prova NÃO abriu em $NOME"
fi
xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
parar_stream

# --- Abertura: a corrida 52944304998 gastou o tempo aqui e não chegou à vila. ---
LOG_ABRE="$SAIDA/logs/${NOME}-abertura.log"
T2="$(agora)"
abrir "$APP_ABERTURA" "$LOG_ABRE" "$BUNDLE_ID" "Bussola"
tempo "abrir-abertura" "$T2"
ESPERA_MAX=180
if esperar_prova "$LOG_ABRE" "$SAIDA/fotos/${NOME}-menu.png" "abertura" "MENU PRONTO" "jogo" "$BUNDLE_ID" "Bussola"; then
	log "Abertura com foto em $NOME"
else
	log "Abertura sem foto de jogo em $NOME"
fi
ESPERA_MAX=480
foto "$SAIDA/fotos/${NOME}-depois-de-saltar.png"
foto "$SAIDA/fotos/${NOME}-toque-abertura.png"
xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
parar_stream
sleep 1

# --- Vila: uma corrida liga os grupos e fotografa cada um. ---
LOG_VILA="$SAIDA/logs/${NOME}-vila.log"
T3="$(agora)"
abrir "$APP_VILA" "$LOG_VILA" "$BUNDLE_ID" "Bussola"
tempo "abrir-vila" "$T3"
if ! fotografar_grupos "$LOG_VILA" "$BUNDLE_ID" "Bussola" "VILA PRONTA" "vila" "vila"; then
	log "Vila sem foto de jogo em $NOME"
fi
xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
parar_stream

# Fotos finais na horizontal, mesmo se o arranque falhou.
foto "$SAIDA/fotos/${NOME}-final.png"

if (( FALHAS > 0 )); then
	log "Simulador $NOME terminou com $FALHAS falha(s)"
	exit 1
fi
log "Simulador $NOME concluído"
