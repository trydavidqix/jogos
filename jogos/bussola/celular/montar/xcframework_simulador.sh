#!/usr/bin/env bash
# Troca a fatia de simulador do xcframework exportado pela .a arm64 compilada.
# O Godot 4.8 renomeia libgodot.ios.release.xcframework para <projeto>.xcframework.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=comum.sh
source "$AQUI/comum.sh"

XCODE_DIR="${1:?pasta com o projeto Xcode exportado}"
CACHE_SIM="$CACHE/godot-sim-arm64"
LIB="$CACHE_SIM/libgodot.ios.template_release.arm64.simulator.a"
CAM="$CACHE_SIM/libgodot_camera.ios.template_release.arm64.simulator.a"
[[ -f "$LIB" ]] || morrer "falta $LIB; corre compilar_simulador.sh primeiro"

juntar_fatia() {
	local fatia="$1" arm64_lib="$2"
	[[ -f "$fatia" ]] || morrer "fatia em falta: $fatia"
	local tmp
	tmp="$(mktemp -d)"
	local oficial_arch
	oficial_arch="$(lipo -archs "$fatia" | tr -d '\n')"
	log "Fatia oficial $fatia : $oficial_arch"
	if [[ "$oficial_arch" == *x86_64* ]]; then
		if lipo -info "$fatia" | grep -q "Non-fat"; then
			cp "$fatia" "$tmp/x86_64.a"
		else
			lipo -thin x86_64 "$fatia" -output "$tmp/x86_64.a"
		fi
		lipo -create "$arm64_lib" "$tmp/x86_64.a" -output "$tmp/fat.a"
	else
		cp "$arm64_lib" "$tmp/fat.a"
	fi
	cp "$tmp/fat.a" "$fatia"
	rm -rf "$tmp"
	log "Fatia nova:"
	lipo -info "$fatia"
	local archs
	archs="$(lipo -archs "$fatia")"
	[[ "$archs" == *arm64* ]] || morrer "a fatia $fatia continua sem arm64"
	nm -arch arm64 -gU "$fatia" | grep " _main$" >/dev/null \
		|| morrer "a fatia $fatia não define _main em arm64"
}

juntar_fatia_camera() {
	local fatia="$1"
	[[ -f "$fatia" ]] || return 0
	local tmp oficial_arch
	tmp="$(mktemp -d)"
	oficial_arch="$(lipo -archs "$fatia" | tr -d '\n')"
	log "Fatia câmara oficial: $oficial_arch"
	if [[ "$oficial_arch" == *x86_64* ]]; then
		if lipo -info "$fatia" | grep -q "Non-fat"; then
			cp "$fatia" "$tmp/x86_64.a"
		else
			lipo -thin x86_64 "$fatia" -output "$tmp/x86_64.a"
		fi
		lipo -create "$CAM" "$tmp/x86_64.a" -output "$tmp/fat.a"
	else
		cp "$CAM" "$tmp/fat.a"
	fi
	cp "$tmp/fat.a" "$fatia"
	rm -rf "$tmp"
	lipo -info "$fatia"
	[[ "$(lipo -archs "$fatia")" == *arm64* ]] || morrer "câmara do simulador sem arm64"
}

log "xcframeworks em $XCODE_DIR:"
find "$XCODE_DIR" -name '*.xcframework' -type d | tee "$SAIDA/logs/sim-xcframeworks.txt" >&2 || true

# Release export: Bussola.xcframework. Debug ou templates crus: libgodot.ios.*.xcframework.
FATIA="$(find "$XCODE_DIR" -path '*/ios-arm64_x86_64-simulator/libgodot.a' -type f | head -1)"
if [[ -z "$FATIA" ]]; then
	FATIA="$(find "$XCODE_DIR" -path '*simulator*/libgodot.a' -type f | grep -v MoltenVK | head -1)"
fi
[[ -n "$FATIA" ]] || morrer "não achei a fatia de simulador de libgodot.a em $XCODE_DIR"
juntar_fatia "$FATIA" "$LIB"

if [[ -f "$CAM" ]]; then
	FATIA_CAM="$(find "$XCODE_DIR" -path '*/ios-arm64_x86_64-simulator/libgodot_camera.a' -type f | head -1)"
	if [[ -n "$FATIA_CAM" ]]; then
		juntar_fatia_camera "$FATIA_CAM"
	fi
fi

log "xcframework do simulador montado: $FATIA"
