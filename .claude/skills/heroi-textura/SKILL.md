---
name: heroi-textura
description: Cor, texturas, materiais e luz do herói do jogo de navegador (jogos/navegador). Usar quando a pele, o cabelo ou a roupa do herói parecerem feios, manchados, esticados, sem detalhe ou com a cor errada.
---

# Herói: textura e materiais

Dono dos ficheiros: ver `jogos/navegador/CONTRATO.md`. Para gerar os GLB, ver a skill `heroi-rig`.

## Como está montado
- `ferramentas/heroi/pinta.py` projeta os desenhos e grava `public/heroi/heroiN_cor.webp` (cor) e `heroiN_parte.webp` (que zona é cada pixel: pele, cabelo, roupa...).
- `src/heroi/heroi.js` multiplica a cor pela tinta do painel e junta o relevo de tricô, ganga e couro no shader. A cara é malha própria, comandada por `rosto.js`.
- `_parte` é lida com filtro `Nearest`: comprimir com perdas ou criar mipmaps troca as zonas.

## Ordem de trabalho
1. Descobrir a causa antes de pintar: desenho de origem, UV esticado ou costura, espaço de cor (só a cor é sRGB), material, luz, forma, filtro, compressão ou shader. Comparar com e sem textura ajuda a separar forma de cor.
2. Mudar a etapa que causa o defeito. Nunca pintar o GLB nem as texturas geradas à mão; guardar os originais.
3. Considerar cor base, normal, rugosidade, oclusão, densidade de texel e costuras. Só acrescentar mapas que se notem no jogo.
4. No máximo 2 idades a pintar ao mesmo tempo: a pintura esgota a RAM.

## Conferir
- Antes e depois com a mesma câmara e luz, nas 4 idades, na bancada e no mapa.
- Sem riscos na cara, à volta dos olhos e da boca, nem mudanças de cor nas costuras.
- As cores do painel continuam a funcionar.
- Tamanho dos ficheiros e quadros por segundo antes e depois.
- Fontes novas registadas em `CREDITOS.md`.
- Pontinhos claros no contorno da pele: a luz suave (`luzPele` em `heroi.js`) entrava também no reflexo, que no contorno chegava a 700, e a lente espalhava-o. Ela só pode mexer na cor difusa.
- Colete dos 12 anos: o desenho não mostra a axila e a borda ficava aos dentes com o braço levantado. `ferramentas/heroi/cava.py` redesenha a cava; correr sempre a partir da pintura sem cava (`_downloads/cava`), nunca duas vezes por cima.
