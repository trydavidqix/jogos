#!/bin/sh
# Encontra o Godot de consola: ferramentas/godot.sh --headless --path jogos/base3d ...
G=$(ls "$(cygpath -u "$LOCALAPPDATA")"/Microsoft/WinGet/Packages/GodotEngine*/*_console.exe 2>/dev/null | head -1)
[ -n "$G" ] || { echo "Godot nao encontrado" >&2; exit 127; }
exec "$G" "$@"
