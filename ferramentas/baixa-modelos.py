"""Baixa do Sketchfab os modelos numerados em _downloads/modelos/LISTA.md.

  python ferramentas/baixa-modelos.py --ver        só mostra o que falta
  python ferramentas/baixa-modelos.py              baixa tudo o que falta
  python ferramentas/baixa-modelos.py 68 70-75     só estes números

Precisa da chave da conta (sketchfab.com > Settings > Password & API), guardada
pelo dono em .segredos/sketchfab.txt. Um de cada vez; pode parar e continuar.
"""
import json, re, sys, time, unicodedata, urllib.error, urllib.request
from pathlib import Path

RAIZ = Path('E:/Jogos')
MODELOS = RAIZ / '_downloads/modelos'
CHAVE = RAIZ / '.segredos/sketchfab.txt'
PASTAS = {'heroi': 'heroi', 'bichos': 'bichos', 'mapa': 'cenarios', 'cenarios': 'cenarios', 'veiculos': 'veiculos'}


def ler_lista():
    lista = {}
    for linha in (MODELOS / 'LISTA.md').read_text(encoding='utf8').splitlines():
        m = re.match(r'\| (\d+) \| ([^|]+) \| \[(.+)\]\(https://sketchfab\.com/3d-models/[\w-]*?([0-9a-f]{32})\)(?: \(NoAI\))? \|.*?([\d.]+) \|$', linha)
        if m:
            n, grupo, nome, uid, mb = m.groups()
            limpo = unicodedata.normalize('NFKD', nome).encode('ascii', 'ignore').decode().lower()
            limpo = re.sub(r'[^a-z0-9]+', '-', limpo).strip('-')[:50] or 'modelo'
            lista[int(n)] = dict(nome=nome, uid=uid, mb=float(mb), destino=MODELOS / PASTAS.get(grupo.strip(), 'armas') / f'{int(n):03d}-{limpo}')
    return lista


def pronto(m):
    return any(f.stat().st_size > 100 for f in m['destino'].glob('modelo.*') if f.suffix in ('.glb', '.zip'))


def pedir(uid, chave):
    pedido = urllib.request.Request(f'https://api.sketchfab.com/v3/models/{uid}/download', headers={'Authorization': 'Token ' + chave})
    for espera in (30, 90, 300, None):
        try:
            with urllib.request.urlopen(pedido, timeout=40) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                raise SystemExit(f'A conta recusou o pedido ({e.code}). Conferir a chave em {CHAVE}.')
            if e.code != 429 or espera is None:
                raise
            print(f'  o site pediu para esperar {espera} s', flush=True)
            time.sleep(espera)


def baixar(m, chave):
    links = pedir(m['uid'], chave)
    tipo, ext, marca = ('glb', '.glb', b'glTF') if links.get('glb') else ('gltf', '.zip', b'PK')
    m['destino'].mkdir(parents=True, exist_ok=True)
    parcial = m['destino'] / 'modelo.parcial'
    # O endereço é temporário e já vem assinado: a chave não vai nele.
    with urllib.request.urlopen(links[tipo]['url'], timeout=60) as r, open(parcial, 'wb') as f:
        while bloco := r.read(1 << 20):
            f.write(bloco)
    tamanho, certo = parcial.stat().st_size, links[tipo].get('size')
    with open(parcial, 'rb') as f:
        inteiro = f.read(len(marca)) == marca
    if not inteiro or (certo and tamanho != certo):
        parcial.unlink()
        raise ValueError('ficheiro incompleto')
    parcial.replace(m['destino'] / ('modelo' + ext))
    return tamanho / 1e6


def main():
    args = sys.argv[1:]
    so_ver = '--ver' in args
    quero = set()
    for a in args:
        if re.fullmatch(r'\d+(-\d+)?', a):
            de, _, ate = a.partition('-')
            quero |= set(range(int(de), int(ate or de) + 1))
        elif a != '--ver':
            raise SystemExit(__doc__)
    lista = ler_lista()
    falta = {n: m for n, m in sorted(lista.items()) if (not quero or n in quero) and not pronto(m)}
    print(f'{len(lista)} na lista, {len(falta)} por baixar, {sum(m["mb"] for m in falta.values()):.0f} MB')
    if so_ver:
        for n, m in falta.items():
            print(f'{n:3d} {m["mb"]:6.1f} MB  {m["destino"].relative_to(MODELOS).as_posix()}')
        return
    if not falta:
        return
    if not CHAVE.exists():
        raise SystemExit(f'Falta a chave da conta em {CHAVE}.')
    chave = CHAVE.read_text(encoding='utf-8-sig').strip()
    falhas = []
    for n, m in falta.items():
        try:
            print(f'{n:3d} {baixar(m, chave):6.1f} MB  {m["nome"]}', flush=True)
        except (OSError, ValueError, KeyError) as e:
            falhas.append(n)
            print(f'{n:3d} FALHOU  {m["nome"]}: {e}', flush=True)
        time.sleep(2)
    print('Falharam: ' + ' '.join(map(str, falhas)) if falhas else 'Tudo baixado.')
    sys.exit(bool(falhas))


main()
