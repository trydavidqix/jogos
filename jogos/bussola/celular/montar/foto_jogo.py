#!/usr/bin/env python3
"""Diz se a foto do simulador ainda é o arranque do Godot ou já é o jogo.

O arranque é cinzento, com poucas cores. O jogo tem muitas cores e muda
em relação à primeira foto. No iPad, uma faixa no meio com barras não
conta como ecrã cheio.
"""
from __future__ import annotations

import struct
import sys
import zlib
from pathlib import Path

CORES_JOGO = 4000
DIFF_MEDIA = 8.0
DIFF_FRACAO = 0.04
PREENCHE_MIN = 0.45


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
	for y in range(0, altura, 2):
		for x in range(0, largura, 2):
			r, g, b = _pixel(linhas, bpp, x, y)
			cores.add((r, g, b))
			soma[0] += r
			soma[1] += g
			soma[2] += b
			n += 1
	linhas_desenho = 0
	for y in range(altura):
		mn, mx = 255, 0
		for x in range(0, largura, 4):
			r, g, b = _pixel(linhas, bpp, x, y)
			luma = (r + g + b) // 3
			mn = min(mn, luma)
			mx = max(mx, luma)
		if mx - mn > 12:
			linhas_desenho += 1
	colunas_desenho = 0
	for x in range(largura):
		mn, mx = 255, 0
		for y in range(0, altura, 4):
			r, g, b = _pixel(linhas, bpp, x, y)
			luma = (r + g + b) // 3
			mn = min(mn, luma)
			mx = max(mx, luma)
		if mx - mn > 12:
			colunas_desenho += 1
	return {
		"w": largura,
		"h": altura,
		"bpp": bpp,
		"linhas": linhas,
		"cores": len(cores),
		"media": (soma[0] / n, soma[1] / n, soma[2] / n),
		"preenche_y": linhas_desenho / max(altura, 1),
		"preenche_x": colunas_desenho / max(largura, 1),
	}


def diferenca(a: dict, b: dict) -> tuple[float, float]:
	if a["w"] != b["w"] or a["h"] != b["h"]:
		return 255.0, 1.0
	bpp = min(a["bpp"], b["bpp"])
	soma = 0
	mudou = 0
	n = 0
	for y in range(0, a["h"], 3):
		for x in range(0, a["w"], 3):
			pa = _pixel(a["linhas"], a["bpp"], x, y)
			pb = _pixel(b["linhas"], b["bpp"], x, y)
			d = abs(pa[0] - pb[0]) + abs(pa[1] - pb[1]) + abs(pa[2] - pb[2])
			soma += d
			if d > 18:
				mudou += 1
			n += 1
	return soma / max(n, 1) / 3.0, mudou / max(n, 1)


def muitas_cores(st: dict) -> bool:
	return st["cores"] >= CORES_JOGO


def saiu_do_arranque(primeira: dict, atual: dict) -> bool:
	if not muitas_cores(atual):
		return False
	if muitas_cores(primeira):
		return True
	media, fracao = diferenca(primeira, atual)
	return media >= DIFF_MEDIA or fracao >= DIFF_FRACAO


def e_faixa(st: dict) -> bool:
	# Faixa: o desenho não chega a metade da largura ou da altura.
	return st["preenche_y"] < PREENCHE_MIN or st["preenche_x"] < PREENCHE_MIN


def resumo(st: dict) -> str:
	m = st["media"]
	return (
		f"{st['w']}x{st['h']} cores={st['cores']} "
		f"media=({m[0]:.1f},{m[1]:.1f},{m[2]:.1f}) "
		f"preenche_x={st['preenche_x']:.2f} preenche_y={st['preenche_y']:.2f}"
	)


def main() -> int:
	args = sys.argv[1:]
	if len(args) < 2:
		print(
			"uso: foto_jogo.py estado|jogo|faixa <foto.png>\n"
			"     foto_jogo.py saiu <primeira.png> <atual.png>",
			file=sys.stderr,
		)
		return 2
	cmd = args[0]
	if cmd == "saiu":
		if len(args) != 3:
			print("uso: foto_jogo.py saiu <primeira.png> <atual.png>", file=sys.stderr)
			return 2
		primeira = estatisticas(Path(args[1]))
		atual = estatisticas(Path(args[2]))
		media, fracao = diferenca(primeira, atual)
		print(
			f"primeira {resumo(primeira)} | atual {resumo(atual)} | "
			f"diff_media={media:.2f} diff_frac={fracao:.3f}"
		)
		return 0 if saiu_do_arranque(primeira, atual) else 1
	foto = estatisticas(Path(args[1]))
	print(resumo(foto))
	if cmd == "estado":
		return 0
	if cmd == "jogo":
		return 0 if muitas_cores(foto) else 1
	if cmd == "faixa":
		# 0 = ecrã cheio; 1 = faixa ou barras grandes
		return 1 if e_faixa(foto) else 0
	print("comando desconhecido", file=sys.stderr)
	return 2


if __name__ == "__main__":
	raise SystemExit(main())
