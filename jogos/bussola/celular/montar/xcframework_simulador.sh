#!/usr/bin/env bash
# Troca a fatia de simulador do xcframework exportado pela .a arm64 compilada.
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

# O export copia os xcframeworks para dentro do projeto.
GODOT_XCF="$(find "$XCODE_DIR" -name 'libgodot.ios.release.xcframework' -type d | head -1)"
CAM_XCF="$(find "$XCODE_DIR" -name 'libgodot_camera.ios.release.xcframework' -type d | head -1)"
[[ -n "$GODOT_XCF" ]] || morrer "o projeto exportado não tem libgodot.ios.release.xcframework"

FATIA="$GODOT_XCF/ios-arm64_x86_64-simulator/libgodot.a"
juntar_fatia "$FATIA" "$LIB"

if [[ -n "$CAM_XCF" && -f "$CAM" ]]; then
	FATIA_CAM="$CAM_XCF/ios-arm64_x86_64-simulator/libgodot_camera.a"
	if [[ -f "$FATIA_CAM" ]]; then
		# A câmara pode não exportar _main; só juntamos arm64.
		tmp="$(mktemp -d)"
		oficial_arch="$(lipo -archs "$FATIA_CAM" | tr -d '\n')"
		log "Fatia câmara oficial: $oficial_arch"
		if [[ "$oficial_arch" == *x86_64* ]]; then
			if lipo -info "$FATIA_CAM" | grep -q "Non-fat"; then
				cp "$FATIA_CAM" "$tmp/x86_64.a"
			else
				lipo -thin x86_64 "$FATIA_CAM" -output "$tmp/x86_64.a"
			fi
			lipo -create "$CAM" "$tmp/x86_64.a" -output "$tmp/fat.a"
		else
			cp "$CAM" "$tmp/fat.a"
		fi
		cp "$tmp/fat.a" "$FATIA_CAM"
		rm -rf "$tmp"
		lipo -info "$FATIA_CAM"
		[[ "$(lipo -archs "$FATIA_CAM")" == *arm64* ]] || morrer "câmara do simulador sem arm64"
	fi
fi

log "xcframework do simulador montado em $GODOT_XCF"
