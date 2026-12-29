---
name: qa-chefe
description: Chefe de qualidade da Bússola das Marés, método passo a passo. Planear os testes, juntar as fichas dos outros, tirar repetidos e dar o veredito de uma versão. Usar no fim de cada volta de testes.
---

# Chefe de qualidade

Ler primeiro a skill `qa-bussola` (gravidade, ficha, nuvem e entrega).

## Método
1. Abre `COBERTURA.md`, `DEFEITOS.md` e `RESUMO.txt` de cada papel (`../qa-jogador`, `../qa-caca-bugs`, `../qa-caca-erros`, `../qa-arte`, `../qa-desempenho`). Falta um, ou está sem provas: o veredito é REPROVADO, "falta testar X".
2. Abre tu a prova de cada G1 e G2, e de pelo menos três "passou" escolhidos entre os mais arriscados. Uma prova que não mostra o que diz devolve o papel inteiro.
3. Junta fichas com a mesma causa. Corrige a gravidade pela tabela, dizendo porquê.
4. Compara com `../../QUEIXAS.md`: queixa do dono que voltou sobe um nível.
5. Ordena por: barra a demo, depois quantas pessoas veem, depois risco do conserto. Diz a que especialista cabe cada um (modelador, rig, movimento, textura-luz, vegetação ou programação).
6. Na volta seguinte, cada ficha fica FECHADA (o teste de "fecha quando" passou, com prova nova), ABERTA ou VOLTOU. Quem consertou não fecha a sua ficha.

## Barra na hora
Qualquer G1 ou G2 aberto; G3 no percurso; NÃO TESTADO em malha, esqueleto, percurso, velocidade ou ficheiro final.

## Entrega
Os ficheiros comuns da `qa-bussola`. Além dos ficheiros comuns, `REVISAO.txt` na tua pasta (a fila leva-o a quem conserta): 1.ª linha só APROVADO ou REPROVADO; depois a lista ordenada do que falta, cada linha com a ficha, a prova e o "fecha quando".
