#!/usr/bin/env python3
"""Classifica a foto do simulador: ecrã inicial, arranque do Godot, mínimo ou jogo.

O ecrã inicial tem dezenas de milhares de cores. O arranque do Godot é
cinzento, com poucas centenas de cores. O mínimo é um quadrado magenta.
No iPad, uma faixa no meio com barras não conta como ecrã cheio.
A foto de prova tem de estar na horizontal (largura > altura).
A contagem de cores corre na foto inteira: reduzir a 320 px junta tons do chão.
"""
from __future__ import annotations

import struct
import sys
import zlib
from pathlib import Path

CORES_ARRANQUE_MAX = 1200
LUMA_ARRANQUE_MAX = 90.0
CORES_JOGO_MIN = 2000
DIFF_CASA_MEDIA = 12.0
DIFF_CASA_FRACAO = 0.08
PREENCHE_MIN = 0.45
MAGENTA_MIN = 0.04
AZUL_MIN = 0.01
VERDE_MIN = 0.50
AMOSTRA = 3


def _paeth(a: int, b: int, c: int) -> int:
	p = a + b - c
	pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
	if pa <= pb and pa <= pc:
		return a
	if pb <= pc:
		return b
	return c


def ler_png(caminho: Path) -> tuple[int, int, int, list[bytearray]]:
	dados = caminho.read_bytes()
	if dados[:8] != b"\x89PNG\r\n\x1a\n":
		raise SystemExit(f"não é PNG: {caminho}")
	pos = 8
	largura = altura = 0
	cor = 0
	idat = b""
	while pos < len(dados):
		tamanho = struct.unpack(">I", dados[pos : pos + 4])[0]
		tipo = dados[pos + 4 : pos + 8]
		bloco = dados[pos + 8 : pos + 8 + tamanho]
		pos += 12 + tamanho
		if tipo == b"IHDR":
			largura, altura, bit, cor, _c, _f, entrelace = struct.unpack(">IIBBBBB", bloco)
			if bit != 8 or entrelace != 0 or cor not in (2, 6):
				raise SystemExit(f"PNG não suportado ({bit=} {cor=} {entrelace=}): {caminho}")
		elif tipo == b"IDAT":
			idat += bloco
		elif tipo == b"IEND":
			break
	bruto = zlib.decompress(idat)
	bpp = 3 if cor == 2 else 4
	passo = largura * bpp
	linhas: list[bytearray] = []
	i = 0
	anterior = bytearray(passo)
	for _y in range(altura):
		filtro = bruto[i]
		i += 1
		linha = bytearray(bruto[i : i + passo])
		i += passo
		if filtro == 1:
			for x in range(passo):
				esquerda = linha[x - bpp] if x >= bpp else 0
				linha[x] = (linha[x] + esquerda) & 255
		elif filtro == 2:
			for x in range(passo):
				linha[x] = (linha[x] + anterior[x]) & 255
		elif filtro == 3:
			for x in range(passo):
				esquerda = linha[x - bpp] if x >= bpp else 0
				linha[x] = (linha[x] + ((esquerda + anterior[x]) // 2)) & 255
		elif filtro == 4:
			for x in range(passo):
				a = linha[x - bpp] if x >= bpp else 0
				b = anterior[x]
				c = anterior[x - bpp] if x >= bpp else 0
				linha[x] = (linha[x] + _paeth(a, b, c)) & 255
		elif filtro != 0:
			raise SystemExit(f"filtro PNG {filtro} em {caminho}")
		linhas.append(linha)
		anterior = linha
	return largura, altura, bpp, linhas


def _pixel(linhas: list[bytearray], bpp: int, x: int, y: int) -> tuple[int, int, int]:
	i = x * bpp
	linha = linhas[y]
	return linha[i], linha[i + 1], linha[i + 2]


def estatisticas(caminho: Path) -> dict:
	largura, altura, bpp, linhas = ler_png(caminho)
	cores: set[tuple[int, int, int]] = set()
	soma = [0, 0, 0]
	n = 0
	magenta = 0
	azul = 0
	verde = 0
	for y in range(0, altura, AMOSTRA):
		for x in range(0, largura, AMOSTRA):
			r, g, b = _pixel(linhas, bpp, x, y)
			cores.add((r, g, b))
			soma[0] += r
			soma[1] += g
			soma[2] += b
			n += 1
			if r > 180 and b > 180 and g < 80:
				magenta += 1
			if b > 140 and b > r + 40 and b > g + 20:
				azul += 1
			if g > 200 and r < 40 and b < 40:
				verde += 1
	linhas_desenho = 0
	for y in range(0, altura, 2):
		mn, mx = 255, 0
		for x in range(0, largura, 8):
			r, g, b = _pixel(linhas, bpp, x, y)
			luma = (r + g + b) // 3
			mn = min(mn, luma)
			mx = max(mx, luma)
		if mx - mn > 12:
			linhas_desenho += 1
	colunas_desenho = 0
	for x in range(0, largura, 2):
		mn, mx = 255, 0
		for y in range(0, altura, 8):
			r, g, b = _pixel(linhas, bpp, x, y)
			luma = (r + g + b) // 3
			mn = min(mn, luma)
			mx = max(mx, luma)
		if mx - mn > 12:
			colunas_desenho += 1
	amostra_y = max((altura + 1) // 2, 1)
	amostra_x = max((largura + 1) // 2, 1)
	return {
		"w": largura,
		"h": altura,
		"bpp": bpp,
		"linhas": linhas,
		"cores": len(cores),
		"media": (soma[0] / n, soma[1] / n, soma[2] / n),
		"luma": (soma[0] + soma[1] + soma[2]) / (3.0 * n),
		"preenche_y": linhas_desenho / amostra_y,
		"preenche_x": colunas_desenho / amostra_x,
		"magenta": magenta / max(n, 1),
		"azul": azul / max(n, 1),
		"verde": verde / max(n, 1),
		"bytes": caminho.stat().st_size,
	}


def diferenca(a: dict, b: dict) -> tuple[float, float]:
	if a["w"] != b["w"] or a["h"] != b["h"]:
		return 255.0, 1.0
	soma = 0
	mudou = 0
	n = 0
	for y in range(0, a["h"], 4):
		for x in range(0, a["w"], 4):
			pa = _pixel(a["linhas"], a["bpp"], x, y)
			pb = _pixel(b["linhas"], b["bpp"], x, y)
			d = abs(pa[0] - pb[0]) + abs(pa[1] - pb[1]) + abs(pa[2] - pb[2])
			soma += d
			if d > 18:
				mudou += 1
			n += 1
	return soma / max(n, 1) / 3.0, mudou / max(n, 1)


def e_horizontal(st: dict) -> bool:
	return st["w"] > st["h"]


def e_arranque(st: dict) -> bool:
	# O fundo verde da cópia de teste é o arranque, mesmo com a barra de estado.
	if st["verde"] >= VERDE_MIN:
		return True
	return st["cores"] <= CORES_ARRANQUE_MAX and st["luma"] <= LUMA_ARRANQUE_MAX


def e_casa(st: dict, casa: dict | None) -> bool:
	if casa is None:
		return False
	media, fracao = diferenca(casa, st)
	return media < DIFF_CASA_MEDIA and fracao < DIFF_CASA_FRACAO


def e_faixa(st: dict) -> bool:
	return st["preenche_y"] < PREENCHE_MIN or st["preenche_x"] < PREENCHE_MIN


def e_minimo(st: dict, casa: dict | None) -> bool:
	if e_arranque(st) or e_casa(st, casa):
		return False
	return st["magenta"] >= MAGENTA_MIN


def e_jogo(st: dict, casa: dict | None) -> bool:
	if e_arranque(st) or e_casa(st, casa):
		return False
	return st["cores"] >= CORES_JOGO_MIN


def e_cena(st: dict, casa: dict | None) -> bool:
	# A cena 3D de prova é cinzenta e escura; o cubo azul é que a distingue do arranque.
	if e_casa(st, casa):
		return False
	return st["azul"] >= AZUL_MIN


def resumo(st: dict) -> str:
	m = st["media"]
	return (
		f"{st['w']}x{st['h']} cores={st['cores']} "
		f"media=({m[0]:.1f},{m[1]:.1f},{m[2]:.1f}) luma={st['luma']:.1f} "
		f"preenche_x={st['preenche_x']:.2f} preenche_y={st['preenche_y']:.2f} "
		f"magenta={st['magenta']:.3f} azul={st['azul']:.3f} verde={st['verde']:.3f} bytes={st['bytes']}"
	)


def _casa_arg(args: list[str], indice: int) -> dict | None:
	if len(args) > indice:
		return estatisticas(Path(args[indice]))
	return None


def main() -> int:
	args = sys.argv[1:]
	if len(args) < 2:
		print(
			"uso: foto_jogo.py estado|arranque|horizontal|jogo|minimo|faixa <foto.png> [casa.png]\n"
			"     foto_jogo.py casa <foto.png> <casa.png>",
			file=sys.stderr,
		)
		return 2
	cmd = args[0]
	foto = estatisticas(Path(args[1]))
	print(resumo(foto))
	if cmd == "estado":
		return 0
	if cmd == "horizontal":
		return 0 if e_horizontal(foto) else 1
	if cmd == "arranque":
		return 0 if e_arranque(foto) else 1
	casa = _casa_arg(args, 2)
	if cmd == "casa":
		if casa is None:
			print("uso: foto_jogo.py casa <foto.png> <casa.png>", file=sys.stderr)
			return 2
		return 0 if e_casa(foto, casa) else 1
	if cmd == "jogo":
		if casa is None:
			print("uso: foto_jogo.py jogo <foto.png> <casa.png>", file=sys.stderr)
			return 2
		if e_jogo(foto, casa):
			return 0
		if e_casa(foto, casa):
			print("ainda é o ecrã inicial", file=sys.stderr)
		elif e_arranque(foto):
			print("ainda é o arranque do Godot", file=sys.stderr)
		else:
			print("a foto não mostra o jogo", file=sys.stderr)
		return 1
	if cmd == "minimo":
		if casa is None:
			print("uso: foto_jogo.py minimo <foto.png> <casa.png>", file=sys.stderr)
			return 2
		if e_minimo(foto, casa):
			return 0
		if e_casa(foto, casa):
			print("ainda é o ecrã inicial", file=sys.stderr)
		elif e_arranque(foto):
			print("ainda é o arranque do Godot", file=sys.stderr)
		else:
			print("a foto não mostra o quadrado mínimo", file=sys.stderr)
		return 1
	if cmd == "cena":
		if casa is None:
			print("uso: foto_jogo.py cena <foto.png> <casa.png>", file=sys.stderr)
			return 2
		if e_cena(foto, casa):
			return 0
		if e_casa(foto, casa):
			print("ainda é o ecrã inicial", file=sys.stderr)
		elif e_arranque(foto):
			print("ainda é o arranque do Godot", file=sys.stderr)
		else:
			print("a foto não mostra a cena de prova", file=sys.stderr)
		return 1
	if cmd == "faixa":
		return 1 if e_faixa(foto) else 0
	print("comando desconhecido", file=sys.stderr)
	return 2


if __name__ == "__main__":
	raise SystemExit(main())
