#!/bin/sh
# Exporta um APK de teste arm64 da Bússola das Marés.
# Só Godot 4.8 e o SDK oficial do Android. A chave de depuração nasce nesta
# máquina, fica fora do Git e não é impressa.
set -eu

AQUI=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
PROJETO=$(CDPATH= cd -- "$AQUI/../../" && pwd)
RAIZ=$(CDPATH= cd -- "$PROJETO/../.." && pwd)
SAIDA=${1:-"$AQUI/saida/bussola-debug-arm64.apk"}
CACHE=${BUSSOLA_ANDROID_CACHE:-"$HOME/.cache/bussola-android"}
GODOT_VERSAO="4.8.stable"
TEMPLATES_URL="https://github.com/godotengine/godot/releases/download/4.8-stable/Godot_v4.8-stable_export_templates.tpz"
CMDTOOLS_VER="17093898"

morrer() {
	echo "erro: $*" >&2
	exit 1
}

achar_godot() {
	if [ -n "${GODOT:-}" ] && [ -x "$GODOT" ]; then
		return
	fi
	if command -v godot >/dev/null 2>&1; then
		GODOT=$(command -v godot)
		return
	fi
	if [ -x /Applications/Godot.app/Contents/MacOS/Godot ]; then
		GODOT=/Applications/Godot.app/Contents/MacOS/Godot
		return
	fi
	morrer "Godot 4.8 não encontrado. Defina GODOT com o caminho do executável."
}

versao_godot() {
	"$GODOT" --version 2>/dev/null | head -n 1
}

pasta_templates() {
	case $(uname -s) in
		Darwin) echo "$HOME/Library/Application Support/Godot/export_templates/$GODOT_VERSAO" ;;
		*) echo "${XDG_DATA_HOME:-$HOME/.local/share}/godot/export_templates/$GODOT_VERSAO" ;;
	esac
}

pasta_editor() {
	case $(uname -s) in
		Darwin) echo "$HOME/Library/Application Support/Godot" ;;
		*) echo "${XDG_CONFIG_HOME:-$HOME/.config}/godot" ;;
	esac
}

baixar() {
	url=$1
	dest=$2
	mkdir -p "$(dirname "$dest")"
	if [ -f "$dest" ]; then
		return
	fi
	echo "a baixar $url"
	curl -L --fail --retry 4 --retry-delay 4 -o "$dest.parcial" "$url"
	mv "$dest.parcial" "$dest"
}

garantir_templates() {
	dest=$(pasta_templates)
	if [ -f "$dest/android_debug.apk" ] && [ -f "$dest/android_release.apk" ]; then
		return
	fi
	mkdir -p "$CACHE" "$dest"
	tpz="$CACHE/Godot_v${GODOT_VERSAO}_export_templates.tpz"
	baixar "$TEMPLATES_URL" "$tpz"
	rm -rf "$CACHE/templates-unpack"
	mkdir -p "$CACHE/templates-unpack"
	unzip -q "$tpz" -d "$CACHE/templates-unpack"
	# O .tpz oficial traz a pasta templates/.
	if [ -d "$CACHE/templates-unpack/templates" ]; then
		cp -R "$CACHE/templates-unpack/templates/." "$dest/"
	else
		cp -R "$CACHE/templates-unpack/." "$dest/"
	fi
	[ -f "$dest/android_debug.apk" ] || morrer "templates Android em falta depois de extrair"
}

sdk_padrao() {
	if [ -n "${ANDROID_HOME:-}" ]; then
		echo "$ANDROID_HOME"
		return
	fi
	if [ -n "${ANDROID_SDK_ROOT:-}" ]; then
		echo "$ANDROID_SDK_ROOT"
		return
	fi
	case $(uname -s) in
		Darwin) echo "$HOME/Library/Android/sdk" ;;
		*) echo "$HOME/Android/Sdk" ;;
	esac
}

url_cmdtools() {
	os=$(uname -s)
	arch=$(uname -m)
	case $os in
		Darwin)
			case $arch in
				arm64) echo "https://dl.google.com/android/repository/commandlinetools-mac_arm64-${CMDTOOLS_VER}_latest.zip" ;;
				*) echo "https://dl.google.com/android/repository/commandlinetools-mac_x86_64-${CMDTOOLS_VER}_latest.zip" ;;
			esac
			;;
		Linux) echo "https://dl.google.com/android/repository/commandlinetools-linux-${CMDTOOLS_VER}_latest.zip" ;;
		*) morrer "sistema $os sem pacote oficial de command-line tools neste guião" ;;
	esac
}

garantir_sdk() {
	ANDROID_SDK=$(sdk_padrao)
	export ANDROID_HOME="$ANDROID_SDK"
	export ANDROID_SDK_ROOT="$ANDROID_SDK"
	if [ -x "$ANDROID_SDK/platform-tools/adb" ] && [ -d "$ANDROID_SDK/build-tools" ]; then
		return
	fi
	mkdir -p "$CACHE" "$ANDROID_SDK/cmdline-tools"
	zip="$CACHE/commandlinetools.zip"
	baixar "$(url_cmdtools)" "$zip"
	rm -rf "$CACHE/cmdline-unpack" "$ANDROID_SDK/cmdline-tools/latest"
	mkdir -p "$CACHE/cmdline-unpack"
	unzip -q "$zip" -d "$CACHE/cmdline-unpack"
	mv "$CACHE/cmdline-unpack/cmdline-tools" "$ANDROID_SDK/cmdline-tools/latest"
	sdkmanager="$ANDROID_SDK/cmdline-tools/latest/bin/sdkmanager"
	androidcli="$ANDROID_SDK/cmdline-tools/latest/bin/android"
	if [ -x "$androidcli" ]; then
		"$androidcli" --no-metrics sdk install platform-tools "platforms/android-36" "build-tools/36.1.0" || \
			"$androidcli" sdk install platform-tools "platforms/android-36" "build-tools/36.1.0"
	elif [ -x "$sdkmanager" ]; then
		yes | "$sdkmanager" --sdk_root="$ANDROID_SDK" --licenses >/dev/null || true
		"$sdkmanager" --sdk_root="$ANDROID_SDK" "platform-tools" "platforms;android-36" "build-tools;36.1.0"
	else
		morrer "nem android nem sdkmanager no command-line tools"
	fi
	[ -x "$ANDROID_SDK/platform-tools/adb" ] || morrer "SDK Android incompleto em $ANDROID_SDK"
}

java_home() {
	if [ -n "${JAVA_HOME:-}" ] && [ -x "$JAVA_HOME/bin/java" ]; then
		echo "$JAVA_HOME"
		return
	fi
	if [ -x /usr/libexec/java_home ]; then
		/usr/libexec/java_home 2>/dev/null && return
	fi
	if command -v java >/dev/null 2>&1; then
		java_bin=$(command -v java)
		# .../bin/java -> JAVA_HOME
		dir=$(CDPATH= cd -- "$(dirname "$java_bin")/.." && pwd)
		if [ -x "$dir/bin/java" ]; then
			echo "$dir"
			return
		fi
	fi
	morrer "JDK não encontrado. Instale OpenJDK 17 ou mais recente."
}

garantir_chave() {
	CHAVE_DIR="$PROJETO/.godot"
	CHAVE="$CHAVE_DIR/android-debug.keystore"
	mkdir -p "$CHAVE_DIR"
	if [ -f "$CHAVE" ]; then
		return
	fi
	JH=$(java_home)
	# Palavra da chave de depuração do Android, só nesta máquina.
	"$JH/bin/keytool" -genkeypair -keystore "$CHAVE" -alias androiddebugkey \
		-keyalg RSA -keysize 2048 -validity 10000 \
		-storepass android -keypass android \
		-dname "CN=Android Debug,O=Android,C=US" >/dev/null
	[ -f "$CHAVE" ] || morrer "não criou a chave de depuração"
}

escrever_editor() {
	ed=$(pasta_editor)
	mkdir -p "$ed"
	cfg="$ed/editor_settings-4.8.tres"
	JH=$(java_home)
	# Reescreve só as linhas Android; o resto do ficheiro, se existir, mantém-se.
	tmp="$CACHE/editor_settings-4.8.tres"
	mkdir -p "$CACHE"
	if [ -f "$cfg" ]; then
		grep -v -e 'export/android/android_sdk_path' \
			-e 'export/android/java_sdk_path' \
			-e 'export/android/debug_keystore' \
			-e 'export/android/debug_keystore_user' \
			-e 'export/android/debug_keystore_pass' \
			"$cfg" > "$tmp" || true
	else
		printf '%s\n' '[gd_resource type="EditorSettings" format=3]' '' '[resource]' > "$tmp"
	fi
	{
		echo "export/android/android_sdk_path = \"$ANDROID_SDK\""
		echo "export/android/java_sdk_path = \"$JH\""
		echo "export/android/debug_keystore = \"$CHAVE\""
		echo "export/android/debug_keystore_user = \"androiddebugkey\""
		echo "export/android/debug_keystore_pass = \"android\""
	} >> "$tmp"
	mv "$tmp" "$cfg"
}

achar_godot
VER=$(versao_godot)
echo "$VER" | grep -q "4.8" || morrer "precisa do Godot 4.8, achei: $VER"

garantir_templates
garantir_sdk
garantir_chave
escrever_editor

mkdir -p "$(dirname "$SAIDA")"
export GODOT_ANDROID_KEYSTORE_DEBUG_PATH="$CHAVE"
export GODOT_ANDROID_KEYSTORE_DEBUG_USER="androiddebugkey"
export GODOT_ANDROID_KEYSTORE_DEBUG_PASSWORD="android"

# A exportação importa o que faltar. Não correr --import à parte: isso
# regrava .import e texturas do PC.
echo "a exportar $SAIDA"
# --export-debug usa o modelo de teste e a chave de depuração desta máquina.
"$GODOT" --headless --path "$PROJETO" --export-debug "Android" "$SAIDA"

[ -f "$SAIDA" ] || morrer "o APK não foi escrito"
echo "APK $SAIDA"
ls -l "$SAIDA"

if [ -x "$AQUI/verificar.sh" ]; then
	sh "$AQUI/verificar.sh" "$SAIDA"
fi
