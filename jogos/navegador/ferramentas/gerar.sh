#!/bin/sh
# Refaz as texturas e o heroi. Uso: sh ferramentas/gerar.sh [idades]   (sem nada: 1 2 3 4)
# As formas (TripoSG) e os desenhos ficam em _downloads (fora do Git).
cd "$(dirname "$0")/.." || exit 1; F=../../_downloads/gr/saida; P=$(cd $F && pwd); command -v cygpath >/dev/null && P=$(cygpath -m "$P")
[ $# = 0 ] && python ferramentas/texturas.py | tail -1 && set -- 1 2 3 4
faz() { case $1 in 1) f="i1_s42.glb $P/b_s42.glb";; 2) f=b_s42.glb;; 3) f="i3_s42.glb $P/b_s42.glb";; 4) f="i4_s42.glb $P/b_s42.glb";; esac; sh ferramentas/heroi/gerar.sh $1 $P/$f 2>&1 | grep -E "^HEROI|Error|line [0-9]"; }
for i in "$@"; do faz $i & done; wait
