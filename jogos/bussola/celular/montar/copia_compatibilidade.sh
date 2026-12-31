#!/usr/bin/env bash
# Cópia de teste: Compatibility só aqui. O project.godot do repositório não muda.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=comum.sh
source "$AQUI/comum.sh"

ORIGEM="${1:?projeto já importado}"
DESTINO="${2:?pasta da cópia}"
CENA="${3:-}" # vazio = cena principal do jogo

rm -rf "$DESTINO"
mkdir -p "$DESTINO"
rsync -a --delete \
	--exclude 'celular/montar/saida/' \
	"$ORIGEM/" "$DESTINO/"

python3 - "$DESTINO/project.godot" "$CENA" <<'PY'
import pathlib, sys
p = pathlib.Path(sys.argv[1])
cena = sys.argv[2]
texto = p.read_text()
texto = texto.replace('renderer/rendering_method="forward_plus"', 'renderer/rendering_method="gl_compatibility"')
texto = texto.replace('renderer/rendering_method.mobile="mobile"', 'renderer/rendering_method.mobile="gl_compatibility"')
if 'gl_compatibility' not in texto:
    raise SystemExit("não consegui pôr gl_compatibility na cópia de teste")
if cena:
    import re
    texto2, n = re.subn(r'run/main_scene="[^"]+"', f'run/main_scene="{cena}"', texto, count=1)
    if n != 1:
        raise SystemExit("não achei run/main_scene na cópia de teste")
    texto = texto2
if "ProvaIos=" not in texto:
    if "[autoload]" not in texto:
        raise SystemExit("não achei [autoload] na cópia de teste")
    texto = texto.replace("[autoload]\n", '[autoload]\n\nProvaIos="*res://celular/prova_ios.gd"\n', 1)
if "file_logging/enable_file_logging" not in texto:
    texto += "\n[debug]\n\nfile_logging/enable_file_logging=true\n"
# Só na cópia: o simulador usa Compatibility. Sombra e MSAA baixos já
# tinham sido medidos; o céu desligado também. A prova agora liga a vila
# por grupos, só nesta cópia.
if "anti_aliasing/quality/msaa_3d" in texto:
    texto = texto.replace("anti_aliasing/quality/msaa_3d=2", "anti_aliasing/quality/msaa_3d=0")
if "lights_and_shadows/directional_shadow/size=4096" in texto:
    texto = texto.replace("lights_and_shadows/directional_shadow/size=4096", "lights_and_shadows/directional_shadow/size=512")
if "lights_and_shadows/directional_shadow/size.mobile=2048" in texto:
    texto = texto.replace("lights_and_shadows/directional_shadow/size.mobile=2048", "lights_and_shadows/directional_shadow/size.mobile=512")
# Só na cópia: o arranque cinzento do Godot tapa o primeiro quadro no simulador.
if "boot_splash/show_image" not in texto:
    texto = texto.replace(
        "[application]\n",
        "[application]\n\nboot_splash/show_image=false\nboot_splash/bg_color=Color(0, 1, 0, 1)\n",
        1,
    )
p.write_text(texto)
PY
cp "$AQUI/prova_ios.gd" "$DESTINO/celular/prova_ios.gd"
cp "$AQUI/prova_meio.gd" "$DESTINO/celular/prova_meio.gd"
cp "$AQUI/prova_meio.tscn" "$DESTINO/celular/prova_meio.tscn"

# O repositório não pode ter mudado.
grep -q 'rendering_method.mobile="mobile"' "$PROJ/project.godot" \
	|| morrer "o project.godot do repositório foi alterado; a troca Compatibility só pode viver na cópia."
grep -q 'renderer/rendering_method="forward_plus"' "$PROJ/project.godot" \
	|| morrer "o project.godot do repositório perdeu Forward+ no PC."

injetar_team_placeholder "$DESTINO/export_presets.cfg"
log "Cópia Compatibility em $DESTINO (cena=${CENA:-principal})"
