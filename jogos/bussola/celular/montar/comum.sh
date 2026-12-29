#!/usr/bin/env bash
# Funções comuns à montagem do .ipa e do simulador. Não grava Team ID no Git.
set -euo pipefail

MONTAR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJ="$(cd "$MONTAR/../.." && pwd)"
RAIZ="$(cd "$PROJ/../.." && pwd)"
GODOT_TAG="4.8-stable"
GODOT_PASTA_TEMPLATES="4.8.stable"
CACHE="${BUSSOLA_IOS_CACHE:-$HOME/.cache/bussola-ios}"
SAIDA="${BUSSOLA_IOS_SAIDA:-$MONTAR/saida}"
# O exportador 4.8 recusa Team ID vazio. Este valor só entra na cópia de trabalho.
# A compilação corre com CODE_SIGNING_ALLOWED=NO; não é uma equipe real.
PLACEHOLDER_TEAM="XXXXXXXXXX"
BUNDLE_ID="org.bussola.mares"

log() { printf '%s\n' "$*" >&2; }
morrer() { printf 'ERRO: %s\n' "$*" >&2; exit 1; }

exigir_macos() {
	[[ "$(uname -s)" == "Darwin" ]] || morrer "esta montagem precisa de um Mac com Xcode."
	command -v xcodebuild >/dev/null || morrer "xcodebuild não está no PATH."
	command -v xcrun >/dev/null || morrer "xcrun não está no PATH."
}

escolher_xcode() {
	# Xcode 27 pode fechar a app no arranque (godot 118161 / 124919). Preferir 26.x.
	local candidato
	for candidato in \
		/Applications/Xcode_26.6.app \
		/Applications/Xcode_26.5.app \
		/Applications/Xcode_26.4.1.app \
		/Applications/Xcode_26.4.app \
		/Applications/Xcode.app
	do
		if [[ -d "$candidato" ]]; then
			local versao
			versao="$("$candidato/Contents/Developer/usr/bin/xcodebuild" -version 2>/dev/null | head -1 || true)"
			if [[ "$versao" == Xcode\ 27* ]]; then
				log "A saltar $candidato ($versao): o Swift desta versão pode fechar a app no arranque."
				continue
			fi
			sudo xcode-select -s "$candidato/Contents/Developer"
			log "Xcode: $versao ($candidato)"
			xcodebuild -version
			return 0
		fi
	done
	morrer "não encontrei Xcode 26.x. Xcode 27 fica de fora de propósito."
}

preparar_pastas() {
	mkdir -p "$CACHE" "$SAIDA" "$SAIDA/logs" "$SAIDA/fotos"
}

baixar() {
	local url="$1" dest="$2"
	if [[ -f "$dest" ]]; then
		log "Já está em cache: $dest"
		return 0
	fi
	log "A descarregar $url"
	mkdir -p "$(dirname "$dest")"
	curl -fL --retry 4 --retry-delay 4 -o "$dest.parcial" "$url"
	mv "$dest.parcial" "$dest"
}

instalar_editor() {
	local zip="$CACHE/Godot_v${GODOT_TAG}_macos.arm64.zip"
	local app="$CACHE/Godot.app"
	local bin="$app/Contents/MacOS/Godot"
	if [[ ! -x "$bin" ]]; then
		baixar "https://github.com/godotengine/godot/releases/download/${GODOT_TAG}/Godot_v${GODOT_TAG}_macos.arm64.zip" "$zip"
		rm -rf "$CACHE/godot-editor"
		mkdir -p "$CACHE/godot-editor"
		unzip -q -o "$zip" -d "$CACHE/godot-editor"
		local achado
		achado="$(find "$CACHE/godot-editor" -name Godot -type f | head -1)"
		[[ -n "$achado" ]] || morrer "o zip oficial do editor não trouxe o binário Godot."
		rm -rf "$app"
		# O zip traz Godot.app
		if [[ -d "$CACHE/godot-editor/Godot.app" ]]; then
			mv "$CACHE/godot-editor/Godot.app" "$app"
		else
			mkdir -p "$app/Contents/MacOS"
			cp "$achado" "$bin"
		fi
		xattr -dr com.apple.quarantine "$app" 2>/dev/null || true
		chmod +x "$bin"
	fi
	GODOT="$bin"
	[[ -x "$GODOT" ]] || morrer "editor Godot oficial em falta."
	"$GODOT" --version | tee "$SAIDA/logs/godot-versao.txt"
}

instalar_templates() {
	local dest="$HOME/Library/Application Support/Godot/export_templates/${GODOT_PASTA_TEMPLATES}"
	local marca="$dest/ios.zip"
	if [[ -f "$marca" && -f "$dest/version.txt" ]]; then
		log "Templates oficiais já instalados em $dest"
		return 0
	fi
	local tpz="$CACHE/Godot_v${GODOT_TAG}_export_templates.tpz"
	baixar "https://github.com/godotengine/godot/releases/download/${GODOT_TAG}/Godot_v${GODOT_TAG}_export_templates.tpz" "$tpz"
	local tmp="$CACHE/templates-extract"
	rm -rf "$tmp"
	mkdir -p "$tmp" "$dest"
	# O .tpz é um zip; só precisamos do ios.zip e do version.txt.
	unzip -q -o "$tpz" "templates/ios.zip" "templates/version.txt" -d "$tmp"
	cp "$tmp/templates/ios.zip" "$dest/ios.zip"
	cp "$tmp/templates/version.txt" "$dest/version.txt"
	rm -rf "$tmp"
	log "Templates iOS oficiais em $dest"
}

importar_projeto() {
	local projeto="$1"
	local logf="$2"
	log "A importar $projeto"
	"$GODOT" --headless --path "$projeto" --import >"$logf" 2>&1 || {
		tail -80 "$logf" >&2
		morrer "a importação do projeto falhou. Ver $logf"
	}
}

injetar_team_placeholder() {
	local presets="$1"
	python3 - "$presets" "$PLACEHOLDER_TEAM" <<'PY'
import pathlib, sys
p = pathlib.Path(sys.argv[1])
team = sys.argv[2]
texto = p.read_text()
velho = 'application/app_store_team_id=""'
novo = f'application/app_store_team_id="{team}"'
if velho not in texto:
    raise SystemExit("não achei application/app_store_team_id vazio no preset")
p.write_text(texto.replace(velho, novo, 1))
PY
}

exportar_xcode() {
	local projeto="$1" destino_dir="$2" logf="$3"
	mkdir -p "$destino_dir"
	# Godot exige que a pasta do caminho de saída exista.
	local alvo="$destino_dir/Bussola.ipa"
	log "A exportar o projeto Xcode para $destino_dir"
	set +e
	"$GODOT" --headless --path "$projeto" --export-release "iOS" "$alvo" >"$logf" 2>&1
	local codigo=$?
	set -e
	if [[ $codigo -ne 0 ]]; then
		tail -80 "$logf" >&2
		morrer "a exportação iOS falhou (código $codigo). Ver $logf"
	fi
	local proj
	proj="$(find "$destino_dir" -name '*.xcodeproj' -maxdepth 2 | head -1)"
	[[ -n "$proj" ]] || morrer "a exportação não gerou .xcodeproj em $destino_dir"
	printf '%s\n' "$proj"
}

achar_esquema() {
	local xcodeproj="$1"
	basename "$xcodeproj" .xcodeproj
}

compilar_xcode() {
	local xcodeproj="$1" sdk="$2" config="$3" derived="$4" logf="$5"
	local esquema
	esquema="$(achar_esquema "$xcodeproj")"
	local destino
	if [[ "$sdk" == "iphoneos" ]]; then
		destino="generic/platform=iOS"
	else
		destino="generic/platform=iOS Simulator"
	fi
	log "xcodebuild sdk=$sdk config=$config esquema=$esquema"
	set +e
	xcodebuild \
		-project "$xcodeproj" \
		-scheme "$esquema" \
		-sdk "$sdk" \
		-configuration "$config" \
		-destination "$destino" \
		-derivedDataPath "$derived" \
		ARCHS=arm64 \
		ONLY_ACTIVE_ARCH=YES \
		CODE_SIGNING_ALLOWED=NO \
		CODE_SIGNING_REQUIRED=NO \
		CODE_SIGN_IDENTITY="" \
		DEVELOPMENT_TEAM="" \
		PROVISIONING_PROFILE_SPECIFIER="" \
		COMPILER_INDEX_STORE_ENABLE=NO \
		>"$logf" 2>&1
	local codigo=$?
	set -e
	if [[ $codigo -ne 0 ]]; then
		tail -120 "$logf" >&2
		morrer "xcodebuild falhou (código $codigo). Ver $logf"
	fi
	if grep -E "error:" "$logf" | grep -v "export" >/dev/null; then
		# xcodebuild às vezes imprime "error:" em avisos; o código de saída manda.
		:
	fi
	tail -5 "$logf"
}

achar_app() {
	local derived="$1" sdk_sufixo="$2"
	local app
	app="$(find "$derived/Build/Products" -name '*.app' -type d | grep "$sdk_sufixo" | head -1)"
	[[ -n "$app" ]] || morrer "não achei o .app em $derived ($sdk_sufixo)"
	printf '%s\n' "$app"
}

binario_do_app() {
	local app="$1"
	local nome
	nome="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$app/Info.plist")"
	printf '%s\n' "$app/$nome"
}
