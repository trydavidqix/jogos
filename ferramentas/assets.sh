#!/bin/sh
# Descarrega, otimiza no Blender (3 de cada vez) e importa no Godot. Uso: assets.sh jogos/base3d [modelo ...]
set -e
J=$1; shift; cd "$(dirname "$0")/.."
BL="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
python -X utf8 -I ferramentas/baixar_assets.py "$J"
M=${*:-$(python -X utf8 -I -c "import json;print(*json.load(open('ferramentas/assets.json'))['modelos'])")}
mkdir -p _downloads
printf '%s\n' $M | tr -d '\r' | BL="$BL" J="$J" xargs -P3 -I{} sh -c '"$BL" -b --factory-startup --python-exit-code 1 --python ferramentas/blender_exportar.py -- "$J" {} > _downloads/bl_{}.log 2>&1; r=$?; grep -E "EXPORT|rror:" _downloads/bl_{}.log; exit $r'
sh ferramentas/godot.sh --headless --path "$J" --import > _downloads/import.log 2>&1
python -X utf8 -I ferramentas/otimizar_texturas.py "$J"
sh ferramentas/godot.sh --headless --path "$J" --import > _downloads/import.log 2>&1
echo "ASSETS OK"
