#!/bin/bash
# Corre um trabalho inteiro numa maquina do Colab ou do GitHub. uso: tarefa.sh casas|falesias|serras pasta
set -e; cd "$(dirname "$0")/oficina"; export SAIDA="$2"; mkdir -p "$SAIDA"; V=5.3.1; B=$HOME/blender/blender
if [ "$1" != serras ] && [ ! -x "$B" ]; then
  apt-get update -qq >/dev/null; apt-get install -y -qq libxi6 libxxf86vm1 libxfixes3 libxrender1 libgl1 libegl1 libsm6 libxkbcommon0 >/dev/null
  mkdir -p ~/blender; curl -fsSL https://download.blender.org/release/Blender5.3/blender-$V-linux-x64.tar.xz | tar xJ -C ~/blender --strip-components=1
fi
P=$(( $(nproc) / 2 )); [ $P -lt 1 ] && P=1; date +%T
roda(){ $B -b -t 2 --factory-startup --python-exit-code 1 --python $1 -- $2 2>&1 | grep -E "FALESIA|casa_|Error|Traceback" | cut -c1-200; }; export -f roda; export B
case $1 in
 casas) printf '%s\n' verde vinho ocre | xargs -P $P -I{} bash -c 'roda novas_casas.py {}';;
 falesias) seq 1 24 | xargs -P $P -I{} bash -c 'roda falesias.py {}';;
 serras) python3 serras.py "$SAIDA" 2048 60;;
esac
date +%T; ls "$SAIDA" | wc -l; du -sh "$SAIDA"
