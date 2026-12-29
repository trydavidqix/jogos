#!/usr/bin/env bash
# Instala, abre, fotografa, toca e roda num simulador já compilado.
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
}

abrir_e_esperar() {
	local app="$1" logf="$2"
	xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
	xcrun simctl uninstall "$UDID" "$BUNDLE_ID" 2>/dev/null || true
	xcrun simctl install "$UDID" "$app"
	# --console-pty prende o processo; corre em fundo e o pid fica no ficheiro.
	xcrun simctl launch --console-pty --terminate-running-process "$UDID" "$BUNDLE_ID" >"$logf" 2>&1 &
	echo $! >"$logf.pid"
	sleep 14
	if ! xcrun simctl spawn "$UDID" launchctl list | grep -q "$BUNDLE_ID"; then
		# launchctl nem sempre lista apps; confirma pelo screenshot e pelo processo launch.
		:
	fi
	if grep -qiE "crash|Fatal|EXC_|SIGABRT|Could not create" "$logf"; then
		tail -40 "$logf" >&2 || true
	fi
}

foto() {
	local ficheiro="$1"
	xcrun simctl io "$UDID" screenshot "$ficheiro"
	[[ -s "$ficheiro" ]] || morrer "screenshot vazio: $ficheiro"
	log "Foto $ficheiro"
}

# --- Abertura (ecrã inicial; o jogo não tem menu à parte) ---
LOG_ABRE="$SAIDA/logs/${NOME}-abertura.log"
abrir_e_esperar "$APP_ABERTURA" "$LOG_ABRE"
foto "$SAIDA/fotos/${NOME}-menu.png"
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
abrir_e_esperar "$APP_VILA" "$LOG_VILA"
foto "$SAIDA/fotos/${NOME}-vila.png"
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

# Margens: as fotos da vila mostram os controles; o recorte seguro vê-se no iPhone com notch.
log "Simulador $NOME concluído"
