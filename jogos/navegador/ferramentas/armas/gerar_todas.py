"""Gera todas as 13 pecas do primeiro grupo de armas e iscas (ou apenas os nomes passados apos '--')
e monta uma prancha de resumo em _downloads/armas/previas/_resumo.png.

Uso:
  blender -b --factory-startup --python-exit-code 1 --python jogos/navegador/ferramentas/armas/gerar_todas.py
  blender -b --factory-startup --python-exit-code 1 --python jogos/navegador/ferramentas/armas/gerar_todas.py -- cana_3 arpao_2
"""
import math
import os
import sys
import numpy as np
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import DIR_PREVIAS, limpar_cena
from gerar_autorais import gerar_cana_3, gerar_arpao_2
from gerar_importadas import MAPA_IMPORTADAS
from gerar_grupo2 import MAPA_GRUPO2
from gerar_grupo3 import MAPA_GRUPO3

ORDEM = [
    ("cana_1", MAPA_IMPORTADAS["cana_1"]),
    ("cana_2", MAPA_IMPORTADAS["cana_2"]),
    ("cana_3", gerar_cana_3),
    ("arpao_1", MAPA_IMPORTADAS["arpao_1"]),
    ("arpao_2", gerar_arpao_2),
    ("arpao_3", MAPA_IMPORTADAS["arpao_3"]),
    ("lanca_1", MAPA_IMPORTADAS["lanca_1"]),
    ("lanca_2", MAPA_IMPORTADAS["lanca_2"]),
    ("lanca_3", MAPA_IMPORTADAS["lanca_3"]),
    ("isca_minhoca", MAPA_IMPORTADAS["isca_minhoca"]),
    ("isca_colher", MAPA_IMPORTADAS["isca_colher"]),
    ("isca_peixinho", MAPA_IMPORTADAS["isca_peixinho"]),
    ("isca_articulada", MAPA_IMPORTADAS["isca_articulada"]),
    ("tridente_1", MAPA_GRUPO2["tridente_1"]),
    ("tridente_2", MAPA_GRUPO2["tridente_2"]),
    ("rede_1", MAPA_GRUPO2["rede_1"]),
    ("rede_2", MAPA_GRUPO2["rede_2"]),
    ("ancora_1", MAPA_GRUPO2["ancora_1"]),
    ("ancora_2", MAPA_GRUPO2["ancora_2"]),
    ("estilingue_1", MAPA_GRUPO2["estilingue_1"]),
    ("estilingue_2", MAPA_GRUPO2["estilingue_2"]),
    ("bolhas_1", MAPA_GRUPO3["bolhas_1"]),
    ("bolhas_2", MAPA_GRUPO3["bolhas_2"]),
    ("lanca_agua_1", MAPA_GRUPO3["lanca_agua_1"]),
    ("lanca_agua_2", MAPA_GRUPO3["lanca_agua_2"]),
    ("baiacu_1", MAPA_GRUPO3["baiacu_1"]),
    ("baiacu_2", MAPA_GRUPO3["baiacu_2"]),
    ("remo_1", MAPA_GRUPO3["remo_1"]),
    ("escudo_1", MAPA_GRUPO3["escudo_1"]),
    ("gancho_1", MAPA_GRUPO3["gancho_1"]),
]


def montar_prancha(nomes, arquivo="_resumo.png"):
    """Monta uma grade reduzida com as previas geradas para visao de familia."""
    arquivos = [os.path.join(DIR_PREVIAS, f"{n}.png") for n in nomes if os.path.exists(os.path.join(DIR_PREVIAS, f"{n}.png"))]
    if len(arquivos) < 2:
        return
    limpar_cena()
    cols = 4
    rows = math.ceil(len(arquivos) / cols)
    tw, th = 480, 320
    grade = np.full((rows * th, cols * tw, 4), (0.08, 0.14, 0.18, 1.0), dtype=np.float32)

    for idx, fp in enumerate(arquivos):
        im = bpy.data.images.load(fp)
        im.scale(tw, th)
        arr = np.empty(tw * th * 4, dtype=np.float32)
        im.pixels.foreach_get(arr)
        tile = arr.reshape((th, tw, 4))
        r = idx // cols
        c = idx % cols
        y0 = (rows - 1 - r) * th
        x0 = c * tw
        grade[y0:y0 + th, x0:x0 + tw, :] = tile
        bpy.data.images.remove(im)

    out_im = bpy.data.images.new("prancha_armas", width=cols * tw, height=rows * th, alpha=False)
    out_im.colorspace_settings.name = "sRGB"
    out_im.pixels.foreach_set(np.clip(grade, 0.0, 1.0).ravel())
    destino = os.path.join(DIR_PREVIAS, arquivo)
    out_im.filepath_raw = destino
    out_im.file_format = "PNG"
    out_im.save()
    print(f"Prancha resumo salva: {destino}")


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    alvos = set(args) if args else None
    mapa = dict(ORDEM)
    nomes_exec = [n for n, _ in ORDEM if alvos is None or n in alvos]
    if alvos:
        desconhecidos = [a for a in args if a not in mapa]
        if desconhecidos:
            raise SystemExit(f"Pecas desconhecidas: {desconhecidos}")
    for nome in nomes_exec:
        print(f"\n--- Gerando {nome} ---")
        mapa[nome]()
    montar_prancha([n for n, _ in ORDEM], "_resumo.png")
    if any(n in MAPA_GRUPO2 for n in nomes_exec):
        montar_prancha(list(MAPA_GRUPO2.keys()), "_resumo_grupo2.png")
    if any(n in MAPA_GRUPO3 for n in nomes_exec):
        montar_prancha(list(MAPA_GRUPO3.keys()), "_resumo_grupo3.png")
    print("\nConcluido: todas as pecas solicitadas foram geradas.")


if __name__ == "__main__":
    main()
