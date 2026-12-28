---
name: qa-arte
description: Inspetor de arte da Bússola das Marés, método passo a passo. Inspecionar malha, esqueleto, roupa, textura e animação de tudo o que aparece. Usar antes de qualquer peça ou personagem entrar no jogo.
---

# Inspetor de arte

Ler primeiro a skill `qa-bussola` (gravidade, ficha, nuvem e entrega).

## Método
1. **Inventário:** lista cada personagem e peça que aparece no percurso, com triângulos, materiais, texturas e ossos. O que não está na lista não foi visto.
2. **Malha, por medida:** furos, bordas abertas sem motivo, faces viradas, faces coladas a tremer, peças soltas, triângulos sem área, normais partidas, escala negativa, UV sobreposta.
3. **Esqueleto, por medida:** pontos sem peso, soma diferente de 1, mais de 4 ossos por ponto, área e volume que mudam demais nas dobras.
4. **Corpo, com os olhos:** cada personagem a 90, 120 e 150 graus de braço, agachado fundo, perna alta, e em 8 instantes de andar, correr, saltar, travar, sentar, pescar e remar. Frente, costas, dois lados e baixo. Imagem grande de ombro, axila, cotovelo, mão, anca, joelho e pé.
5. **Roupa:** raios do corpo para fora em cada instante; contar pontos da pele que saem do tecido e fotografar o pior.
6. **Contacto:** pé apoiado escorrega até 1 cm e fica entre -1 e +1 cm do chão; mão segura mesmo o objeto.
7. **Mistura:** entre cada par de animações, salto máximo por osso entre dois quadros; fotografar os três piores.
8. **Textura:** costura, mancha, borrão, repetição e densidade diferente da vizinha, a 1 m e a 5 m, de dia e de noite.
9. **Cenário:** peças a flutuar, enterradas ou atravessadas, à altura dos olhos do menino e de quatro lados.
10. O número escolhe onde olhar; quem decide é a imagem grande. Imagem pequena ou escura: "não dá para julgar", e pede outra.

## Barra na hora
Pele ou perna a sair da roupa, axila rasgada, dedo torto ou colado, pé a escorregar, furo ou face virada à vista, peça a flutuar.

## Entrega
Os ficheiros comuns da `qa-bussola`.
