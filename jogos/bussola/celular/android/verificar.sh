#!/bin/sh
# Confere arquitetura, tamanho, assinatura e permissões do APK de teste.
set -eu

APK=${1:-}
[ -n "$APK" ] && [ -f "$APK" ] || {
	echo "uso: verificar.sh <ficheiro.apk>" >&2
	exit 1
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

SDK=$(sdk_padrao)
AAPT=""
APKSIGNER=""
if [ -d "$SDK/build-tools" ]; then
	BT=$(ls -1 "$SDK/build-tools" | sort | tail -n 1)
	[ -x "$SDK/build-tools/$BT/aapt" ] && AAPT="$SDK/build-tools/$BT/aapt"
	[ -x "$SDK/build-tools/$BT/apksigner" ] && APKSIGNER="$SDK/build-tools/$BT/apksigner"
fi

falhou=0
TAM=$(wc -c < "$APK" | tr -d ' ')
echo "tamanho_bytes $TAM"
if [ "$TAM" -lt 1000000 ]; then
	echo "falhou: APK demasiado pequeno"
	falhou=1
fi

echo "arquiteturas:"
LIBS=$(unzip -l "$APK" | awk '{print $4}' | grep '^lib/' || true)
echo "$LIBS"
echo "$LIBS" | grep -q 'lib/arm64-v8a/' || {
	echo "falhou: falta lib/arm64-v8a"
	falhou=1
}
for outra in armeabi-v7a x86 x86_64 armeabi; do
	if echo "$LIBS" | grep -q "lib/$outra/"; then
		echo "falhou: o APK de teste não deve trazer $outra"
		falhou=1
	fi
done

if [ -n "$APKSIGNER" ]; then
	if "$APKSIGNER" verify --verbose "$APK" >/tmp/bussola-apksigner.txt 2>&1; then
		echo "assinatura ok"
	else
		echo "falhou: assinatura"
		cat /tmp/bussola-apksigner.txt
		falhou=1
	fi
else
	echo "aviso: apksigner em falta; assinatura não conferida"
fi

PERMS=""
if [ -n "$AAPT" ]; then
	echo "pacote:"
	"$AAPT" dump badging "$APK" | grep -E "package:|sdkVersion:|native-code:|application-label:"
	PERMS=$("$AAPT" dump permissions "$APK" || true)
	echo "permissoes:"
	echo "$PERMS"
	if echo "$PERMS" | grep -qi "INTERNET"; then
		echo "falhou: o APK pede INTERNET"
		falhou=1
	fi
	if echo "$PERMS" | grep -E "uses-permission: name='android.permission\\." | grep -v "uses-permission: name='android.permission.VIBRATE'" | grep -q .; then
		echo "falhou: permissão além do mínimo"
		falhou=1
	fi
else
	echo "aviso: aapt em falta; permissões não conferidas"
	falhou=1
fi

if [ "$falhou" -ne 0 ]; then
	echo "VERIFICAR falhou"
	exit 1
fi
echo "VERIFICAR ok"
