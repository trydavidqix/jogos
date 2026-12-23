#!/bin/sh
# Porta de qualidade: importacao, testes, cena 3D, texturas, capturas e orcamentos. Uso: verificar.sh jogos/base3d
cd "$(dirname "$0")/.." || exit 1
J=${1:-jogos/base3d}; G="sh ferramentas/godot.sh"; L=_downloads/verificar; mkdir -p $L; R=0
falha() { echo "FALHOU: $1"; R=1; }
timeout 200 $G --headless --path $J --import > $L/import.log 2>&1 || falha importacao
timeout 100 $G --headless --fixed-fps 60 --path $J --script res://testes/correr.gd > $L/testes.log 2>&1 & P1=$!
rm -f $L/sistemas.log; P4=; [ -f $J/testes/sistemas.gd ] && { timeout 100 $G --headless --path $J --script res://testes/sistemas.gd > $L/sistemas.log 2>&1 & P4=$!; }
timeout 60 $G --headless --path $J --script "$(cygpath -m "$PWD")/.claude/skills/godot-3d-essentials/assets/check_3d_scene.gd" > $L/cena.log 2>&1 & P2=$!
timeout 100 $G --path $J --script res://testes/captura.gd > $L/captura.log 2>&1 & P3=$!
wait $P1 || falha testes; [ -z "$P4" ] || wait $P4 || falha sistemas; wait $P2; grep -q "3D scene" $L/cena.log || falha "cena 3D nao analisada"; wait $P3 || falha captura
grep -aE '^TESTES|^FALHOU|^VISTA' $L/testes.log $L/captura.log | cut -d: -f2-
# "behind the camera" e normal: o jogador roda 360 graus; "still in use at exit" so aparece ao fechar com som a tocar
grep -aE 'SCRIPT ERROR|^ERROR' $L/*.log | grep -vE 'is behind the camera|resources still in use at exit' && falha "erros no registo"
grep -L 'compress/mode=2' $(find $J/arte -name '*.import' | grep -vE '\.(glb|hdr)\.import$') /dev/null | grep -v /dev/null && falha "texturas sem compressao VRAM"
awk '/^VISTA/ {n++; for(i=1;i<=NF;i++){ if($i=="draw") d=$(i-1); if($i=="mil") t=$(i-1); if($i=="VRAM") v=$(i+1)} if(d>150||t>300||v>300){print "ACIMA DO ORCAMENTO: " $0; e=1}} END{exit (e||n==0)}' $L/captura.log || falha orcamento
[ $R = 0 ] && echo "VERIFICADO: tudo passou" ; exit $R
