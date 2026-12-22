"""Descarrega do Poly Haven (CC0) o que estiver em assets.json, com verificacao MD5.
Uso: python ferramentas/baixar_assets.py jogos/base3d"""
import hashlib, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
JOGO = Path(sys.argv[1]).resolve()
UA = {"User-Agent": "game-asset-fetcher/1.0"}

def ler(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()

def baixar(tarefa):
    url, md5, destino = tarefa
    if destino.exists() and hashlib.md5(destino.read_bytes()).hexdigest() == md5:
        return 0
    dados = ler(url)
    if hashlib.md5(dados).hexdigest() != md5:
        raise RuntimeError(f"MD5 errado: {url}")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(dados)
    return len(dados)

def info(nome):
    return json.loads(ler(f"https://api.polyhaven.com/files/{nome}"))

cfg = json.loads((RAIZ / "ferramentas/assets.json").read_text(encoding="utf-8"))
tarefas = []
for n in cfg["ceu"]:
    f = info(n)["hdri"]["2k"]["hdr"]
    tarefas.append((f["url"], f["md5"], JOGO / "arte/ceu" / f"{n}.hdr"))
for n in cfg["texturas"]:
    d = info(n)
    for mapa in ("Diffuse", "nor_gl", "arm"):
        f = d[mapa]["2k"]["jpg"]
        tarefas.append((f["url"], f["md5"], JOGO / "arte/texturas" / f"{n}_{mapa.lower()}.jpg"))
for n in cfg["modelos"]:
    g = info(n)["gltf"]["1k"]["gltf"]
    base = RAIZ / "arte_origem" / n
    tarefas.append((g["url"], g["md5"], base / f"{n}.gltf"))
    for rel, f in g["include"].items():
        alvo = (base / rel).resolve()
        if base.resolve() not in alvo.parents:
            raise RuntimeError(f"Caminho invalido: {rel}")
        tarefas.append((f["url"], f["md5"], alvo))
with ThreadPoolExecutor(8) as ex:
    total = sum(ex.map(baixar, tarefas))
print(f"OK {len(tarefas)} ficheiros, {total/1e6:.1f} MB novos")
