#!/usr/bin/env bash
# Compila o Godot 4.8-stable para simulador arm64 e guarda as .a em cache.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=comum.sh
source "$AQUI/comum.sh"

exigir_macos
escolher_xcode
preparar_pastas

DEST="$CACHE/godot-sim-arm64"
LIB="$DEST/libgodot.ios.template_release.arm64.simulator.a"
CAM="$DEST/libgodot_camera.ios.template_release.arm64.simulator.a"
if [[ -f "$LIB" && -f "$CAM" ]]; then
	log "Bibliotecas do simulador já compiladas em $DEST"
	lipo -info "$LIB"
	exit 0
fi

FONTE_TAR="$CACHE/godot-4.8-stable.tar.xz"
baixar "https://github.com/godotengine/godot/releases/download/${GODOT_TAG}/godot-4.8-stable.tar.xz" "$FONTE_TAR"
FONTE="$CACHE/godot-4.8-stable"
if [[ ! -f "$FONTE/SConstruct" ]]; then
	rm -rf "$FONTE"
	mkdir -p "$CACHE/fonte-tmp"
	tar -xJf "$FONTE_TAR" -C "$CACHE/fonte-tmp"
	mv "$CACHE/fonte-tmp"/godot-* "$FONTE"
	rm -rf "$CACHE/fonte-tmp"
fi

# O Python do Mac das Actions recusa pip no sistema (PEP 668). Venv no cache.
VENV="$CACHE/venv-scons"
if [[ ! -x "$VENV/bin/scons" ]]; then
	python3 -m venv "$VENV"
	"$VENV/bin/pip" install -q 'scons>=4.4'
fi
export PATH="$VENV/bin:$PATH"
command -v scons >/dev/null || morrer "SCons não instalou no venv."
SCONS=(scons)

(
	cd "$FONTE"
	python3 misc/scripts/install_accesskit.py
)

NCPU="$(sysctl -n hw.ncpu)"
# 7 GB de RAM no Mac das Actions: não abrir mais trabalhos do que núcleos.
if [[ "$NCPU" -gt 3 ]]; then
	NCPU=3
fi

LOG="$SAIDA/logs/godot-sim-scons.log"
log "A compilar Godot ${GODOT_TAG} para simulador arm64 (jobs=$NCPU)"
set +e
(
	cd "$FONTE"
	"${SCONS[@]}" platform=ios target=template_release arch=arm64 ios_simulator=yes -j"$NCPU"
) >"$LOG" 2>&1
codigo=$?
set -e
if [[ $codigo -ne 0 ]]; then
	tail -80 "$LOG" >&2
	morrer "a compilação do Godot para simulador falhou. Ver $LOG"
fi

achar_lib() {
	local padrao="$1"
	local achado
	achado="$(find "$FONTE/bin" -name "$padrao" | head -1)"
	[[ -n "$achado" ]] || morrer "não achei $padrao em $FONTE/bin"
	printf '%s\n' "$achado"
}

mkdir -p "$DEST"
cp "$(achar_lib 'libgodot.ios.template_release.arm64*simulator*.a')" "$LIB"
cp "$(achar_lib 'libgodot_camera.ios.template_release.arm64*simulator*.a')" "$CAM"

lipo -info "$LIB" | tee "$SAIDA/logs/godot-sim-lipo.txt"
lipo -info "$CAM" | tee -a "$SAIDA/logs/godot-sim-lipo.txt"
# O objeto Swift de arranque tem de ser de simulador e definir _main.
nm -gU "$LIB" | grep " _main$" | tee -a "$SAIDA/logs/godot-sim-lipo.txt" \
	|| morrer "a biblioteca do simulador não define _main"

log "Simulador compilado: $LIB"
