"""Sintetiza os sons de Ilhas do Sopro. Requer apenas NumPy e a biblioteca padrão."""

import wave
from pathlib import Path

import numpy as np

HZ = 22050
TAU = 2 * np.pi
DESTINO = Path(__file__).resolve().parents[1] / "sons"


def tempo(segundos):
	return np.arange(round(segundos * HZ)) / HZ


def bordas(sinal, ataque=0.005, cauda=0.025):
	for lado, duracao in ((sinal, ataque), (sinal[::-1], cauda)):
		n = min(round(duracao * HZ), len(lado))
		lado[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2
	return sinal


def salvar(nome, sinal, pico=-4.5):
	sinal = bordas(sinal, 0.004, 0.004)
	ganho = 10 ** (pico / 20) / np.max(np.abs(sinal))
	pcm = np.rint(sinal * ganho * 32767).astype("<i2")
	with wave.open(str(DESTINO / (nome + ".wav")), "wb") as arquivo:
		arquivo.setparams((1, 2, HZ, len(pcm), "NONE", ""))
		arquivo.writeframes(pcm.tobytes())


def hz(nota):
	return 440 * 2 ** ((nota - 69) / 12)


def lamina(nota, sino=False):
	t = tempo(2.4 if sino else 1.65)
	fase = TAU * hz(nota) * t
	if sino:
		parciais = [(1, 1, 2.2), (2.006, .36, 3.8), (2.72, .21, 6), (4.12, .09, 10)]
	else:
		parciais = [(1, 1, 3.4), (2, .14, 7), (3.04, .16, 16), (5.89, .22, 38)]
	onda = sum(a * np.sin(fase * f) * np.exp(-k * t) for f, a, k in parciais)
	return bordas(onda, .003 if sino else .005, .08)


def baixo(nota):
	t = tempo(1.65)
	fase = TAU * hz(nota) * t
	onda = np.sin(fase) + .32 * np.sin(2 * fase) + .1 * np.sin(3 * fase)
	return bordas(onda * np.exp(-2.2 * t), .032, .25)


def deslize(inicio, fim, duracao, queda=2):
	t = tempo(duracao)
	x = t / duracao
	fase = TAU * t * (inicio + .5 * (fim - inicio) * x)
	return bordas((np.sin(fase) + .18 * np.sin(2 * fase)) * np.exp(-queda * x))


def ar(rng, duracao, largura, ataque):
	t = tempo(duracao)
	ruido = rng.standard_normal(len(t))
	janela = np.hanning(largura)
	sopro = np.convolve(ruido, janela / np.linalg.norm(janela), mode="same")
	return bordas(sopro * np.exp(-3 * t / duracao), ataque, duracao * .3)


def somar(faixa, segundo, onda, ganho=1.0):
	# A ressonância de uma nota pode atravessar a emenda do compasso final.
	i = round(segundo * HZ) % len(faixa)
	n = min(len(onda), len(faixa) - i)
	faixa[i:i + n] += ganho * onda[:n]
	faixa[:len(onda) - n] += ganho * onda[n:]


def acorde(notas, intervalo, sino=False):
	faixa = np.zeros(round(HZ * (intervalo * (len(notas) - 1) + (2.4 if sino else 1.65))))
	for i, nota in enumerate(notas):
		somar(faixa, i * intervalo, lamina(nota, sino), .87 ** i)
	return faixa


def efeitos(rng):
	salvar("salto", deslize(286, 654, .245, 1.5))
	salvar("girar", ar(rng, .42, 19, .13) + .24 * deslize(380, 126, .42, 4))
	salvar("semente", acorde([83, 90], .083)[:round(.73 * HZ)])
	salvar("sino", lamina(74, True))
	salvar("farol", acorde([50, 57, 64, 69, 78], .175, True))
	salvar("ferir", deslize(340, 97, .35) + .43 * deslize(254, 88, .35))
	salvar("poof", ar(rng, .32, 48, .019) + .83 * deslize(192, 52, .32, 5))
	salvar("flor", deslize(190, 877, .39) + .34 * deslize(570, 1200, .39, 3))
	salvar("planar", ar(rng, 1.3, 32, .32) + .15 * bordas(deslize(522, 593, 1.3), .25, .6), -9)
	salvar("ferramenta", acorde([66, 73, 71, 81, 85], .117))
	salvar("passo", ar(rng, .132, 13, .008) + 1.4 * deslize(142, 60, .132, 4), -12)
	salvar("fala", deslize(410, 515, .101) + .37 * deslize(815, 743, .101), -9)
	salvar("final", acorde([57, 66, 74, 73, 78, 81, 83, 86], .21, True))


def musica(rng):
	# "Brisa de concha", 16 compassos em 4/4 a 80 bpm. Posições em colcheias.
	pulso = 60 / 80 / 2
	voz = [
		[(0, 78), (1.5, 76), (3, 81), (5, 78), (6.5, 74)],
		[(1, 71), (3, 74), (4.5, 76)],
		[(0, 73), (1.5, 76), (3, 81), (5.5, 83), (6.5, 81)],
		[(0, 78), (3, 74), (6, 73)],
		[(0, 71), (2, 78), (3, 76), (4.5, 74), (7, 71)],
		[(0.5, 69), (2, 73), (4, 76), (5.5, 78)],
		[(0, 79), (2.5, 83), (4, 78), (6, 76)],
		[(1, 73), (3, 69), (6, 76), (7, 79)],
		[(0, 78), (1.5, 76), (3, 81), (5, 78), (6.5, 74)],
		[(1, 71), (3, 74), (4.5, 76), (6, 79), (7, 81)],
		[(0, 85), (2.5, 81), (4, 76), (5, 73), (6.5, 76)],
		[(0, 78), (3, 83), (5.5, 81)],
		[(0, 79), (1.5, 78), (3, 74), (6, 71)],
		[(0.5, 73), (2, 76), (4, 81), (5.5, 78), (7, 76)],
		[(0, 74), (2.5, 69), (4, 71), (5.5, 78)],
		[(0, 76), (2, 73), (3.5, 69), (5, 76)],
	]
	# Baixo, quinta e duas vozes de acompanhamento.
	d = (38, 45, 62, 66)
	g = (43, 50, 59, 66)
	a = (45, 52, 61, 64)
	bm = (35, 42, 62, 66)
	em = (40, 47, 62, 67)
	fsm = (42, 49, 61, 69)
	harmonia = [d, g, a, bm, g, fsm, em, a, d, g, a, bm, em, a, d, a]
	faixa = np.zeros(round(16 * 8 * pulso * HZ))
	for i, (frase, notas) in enumerate(zip(voz, harmonia, strict=True)):
		base = i * 8 * pulso
		raiz, quinta, grave, aguda = notas
		somar(faixa, base, baixo(raiz), .56)
		somar(faixa, base + 4.1 * pulso, baixo(quinta), .33)
		for p, nota in [(0.08, grave), (2.1, aguda), (4.06, grave), (5.12, aguda)]:
			somar(faixa, base + p * pulso, lamina(nota), rng.uniform(.19, .28))
		for p, nota in frase:
			atraso = .024 if p % 2 == 1 else 0
			somar(faixa, base + p * pulso + atraso, lamina(nota), rng.uniform(.65, .8))
		if i in (3, 7, 11, 14):
			somar(faixa, base, lamina(frase[0][1] + 12, True), .115)
	# Reflexões circulares preservam o ambiente entre voltas.
	mix = faixa.copy()
	for atraso, ganho in [(.053, .084), (.091, .056), (.375, .11), (.75, .045)]:
		mix += ganho * np.roll(faixa, round(atraso * HZ))
	salvar("musica", mix, -5)


if __name__ == "__main__":
	DESTINO.mkdir(exist_ok=True)
	gerador = np.random.default_rng(81273)
	efeitos(gerador)
	musica(gerador)
