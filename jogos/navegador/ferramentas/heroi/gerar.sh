#!/bin/sh
# Forma + desenhos -> heroi no jogo. uso: sh gerar.sh idade forma.glb [cabeca.glb]   (cache e desenhos em _downloads)
cd "$(dirname "$0")/../../../.." || exit 1; H=jogos/navegador/ferramentas/heroi; G=_downloads/gr; P="$PWD"; command -v cygpath >/dev/null && P=$(cygpath -m "$P")
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; PY=$G/local/Scripts/python.exe; O=$P/$G/saida/h$1; export PYTHONDONTWRITEBYTECODE=1; C=$P/_downloads/conceito
[ -n "$3" ] && $PY $H/funde.py $1 $C
CX=$($PY $H/caixa.py $1 $C) || exit 1
[ -n "$3" ] && EXTRA="$3 $($PY $H/caixa.py i$1 $C) $($PY $H/caixa.py 2 $C)"
"$B" -b --python-exit-code 1 --python $P/$H/malha.py -- $1 $2 $O.npz $CX $EXTRA 2>&1 | grep -E "PECAS|SOBREPOSTAS|ALISADO|MALHA|CABECA|Error|line "
$PY $H/pinta.py $1 $O.npz $C $O || exit 1
"$B" -b --python-exit-code 1 --python $P/$H/monta.py -- $1 $O 2>&1 | grep -E "^mao|^sem peso|^HEROI|Error|line "
$PY -c "
from PIL import Image
A='$P/jogos/navegador/public/heroi/heroi$1'; Image.open('${O}_cor.png').convert('RGB').save(A+'_cor.webp',quality=90,method=6); Image.open('${O}_parte.png').resize((1024,1024),0).convert('RGB').save(A+'_parte.webp',lossless=True)"
# idade 3: cavas do colete redesenhadas (le de uma pasta e grava em public/heroi)
if [ "$1" = 3 ]; then mkdir -p $G/../cava && cp jogos/navegador/public/heroi/heroi3_cor.webp jogos/navegador/public/heroi/heroi3_parte.webp $G/../cava/ && $PY $H/cava.py $P/_downloads/cava; fi
