#!/usr/bin/env bash
# Instala, abre, espera o jogo sair do arranque, fotografa, toca e roda.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=comum.sh
source "$AQUI/comum.sh"

NOME="${1:?nome visível, p.ex. iphone}"
APARELHO="${2:?nome do simulador, p.ex. iPhone 17}"
APP_ABERTURA="${3:?caminho do .app da abertura}"
APP_VILA="${4:?caminho do .app da vila}"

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

# 8 minutos por arranque; foto a cada 10 s.
ESPERA_MAX=480
INTERVALO=10

log "Simulador $APARELHO ($NOME) udid=$UDID"
xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b
open -a Simulator --args -CurrentDeviceUDID "$UDID" || true
sleep 2

provar_log() {
	local logf="$1"
	if grep -E "SCRIPT ERROR" "$logf"; then
		morrer "SCRIPT ERROR no registo $logf"
	fi
	# Aviso do runtime do simulador e o marcador de restoration não são o jogo.
	if grep -E "ERROR|USER ERROR|Parse Error|SCRIPT ERROR" "$logf" | grep -v "UIAccessibilityLoaderWebShared" | grep -v "restoration in progress"; then
		log "O jogo escreveu erro depois do arranque em $logf"
		morrer "erro no registo $logf"
	fi
}

foto() {
	local ficheiro="$1"
	xcrun simctl io "$UDID" screenshot "$ficheiro"
	[[ -s "$ficheiro" ]] || morrer "screenshot vazio: $ficheiro"
	log "Foto $ficheiro"
}

provar_foto_jogo() {
	local ficheiro="$1"
	if ! python3 "$AQUI/foto_jogo.py" jogo "$ficheiro"; then
		morrer "a foto não mostra o jogo: $ficheiro"
	fi
	if [[ "$NOME" == ipad ]]; then
		if ! python3 "$AQUI/foto_jogo.py" faixa "$ficheiro"; then
			python3 "$AQUI/foto_jogo.py" estado "$ficheiro" >&2 || true
			morrer "no iPad o jogo ficou numa faixa, não no ecrã todo: $ficheiro"
		fi
		log "iPad ocupa o ecrã todo: $ficheiro"
	fi
}

abrir() {
	local app="$1" logf="$2"
	xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
	xcrun simctl uninstall "$UDID" "$BUNDLE_ID" 2>/dev/null || true
	xcrun simctl install "$UDID" "$app"
	# --console-pty prende o processo; corre em fundo e o pid fica no ficheiro.
	xcrun simctl launch --console-pty --terminate-running-process "$UDID" "$BUNDLE_ID" >"$logf" 2>&1 &
	echo $! >"$logf.pid"
}

esperar_jogo() {
	local logf="$1" dest="$2" etiqueta="$3"
	local pasta="$SAIDA/fotos/arranque-${NOME}-${etiqueta}"
	mkdir -p "$pasta"
	local primeira="$pasta/t000.png"
	local ultima="$primeira"
	foto "$primeira"
	python3 "$AQUI/foto_jogo.py" estado "$primeira" || true
	local inicio
	inicio="$(date +%s)"
	local n=0
	while true; do
		if python3 "$AQUI/foto_jogo.py" saiu "$primeira" "$ultima"; then
			cp "$ultima" "$dest"
			log "Saiu do arranque em ${etiqueta} após $(( $(date +%s) - inicio )) s"
			provar_foto_jogo "$dest"
			provar_log "$logf"
			return 0
		fi
		local agora
		agora="$(date +%s)"
		if (( agora - inicio >= ESPERA_MAX )); then
			cp "$ultima" "$dest"
			cp "$ultima" "$SAIDA/fotos/${NOME}-${etiqueta}-ultima.png"
			cp "$logf" "$SAIDA/logs/${NOME}-${etiqueta}-arranque-falhou.log" 2>/dev/null || true
			log "Última foto e registo guardados após ${ESPERA_MAX}s"
			tail -40 "$logf" >&2 || true
			morrer "o jogo não saiu do arranque em 8 minutos (${NOME} ${etiqueta})"
		fi
		sleep "$INTERVALO"
		n=$((n + 1))
		ultima="$pasta/t$(printf '%03d' "$n").png"
		foto "$ultima"
	done
}

# --- Abertura (ecrã inicial; o jogo não tem menu à parte) ---
LOG_ABRE="$SAIDA/logs/${NOME}-abertura.log"
abrir "$APP_ABERTURA" "$LOG_ABRE"
esperar_jogo "$LOG_ABRE" "$SAIDA/fotos/${NOME}-menu.png" "abertura"
# Saltar a abertura: Escape, e também pressão na faixa de baixo à direita.
python3 "$AQUI/toque_simulador.py" escape || true
python3 "$AQUI/toque_simulador.py" tocar 0.88 0.92 1.6 || true
sleep 3
foto "$SAIDA/fotos/${NOME}-depois-de-saltar.png"
python3 "$AQUI/toque_simulador.py" tocar 0.22 0.82 0.2 || true
sleep 1
foto "$SAIDA/fotos/${NOME}-toque-abertura.png"
python3 "$AQUI/toque_simulador.py" rodar || true
sleep 2
foto "$SAIDA/fotos/${NOME}-abertura-rodada.png"
xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
sleep 1
provar_log "$LOG_ABRE"

# --- Vila ---
LOG_VILA="$SAIDA/logs/${NOME}-vila.log"
abrir "$APP_VILA" "$LOG_VILA"
esperar_jogo "$LOG_VILA" "$SAIDA/fotos/${NOME}-vila.png" "vila"
# Alavanca em baixo à esquerda, botão Pular em baixo à direita.
python3 "$AQUI/toque_simulador.py" tocar 0.18 0.82 0.25 || true
sleep 0.6
foto "$SAIDA/fotos/${NOME}-vila-toque.png"
python3 "$AQUI/toque_simulador.py" tocar 0.88 0.84 0.15 || true
sleep 0.8
foto "$SAIDA/fotos/${NOME}-vila-pular.png"
python3 "$AQUI/toque_simulador.py" rodar || true
sleep 2
foto "$SAIDA/fotos/${NOME}-vila-rodada.png"
xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
provar_log "$LOG_VILA"

log "Simulador $NOME concluído"
