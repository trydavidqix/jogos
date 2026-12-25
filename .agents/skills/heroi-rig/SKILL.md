---
name: heroi-rig
description: Forma, esqueleto, pesos, cara, cabelo, mãos, animações e geração dos GLB do herói do jogo de navegador (jogos/navegador). Usar ao refinar o modelo 3D, corrigir deformações, expressões, dedos, pés, salto ou balanço do cabelo, ou ao gerar heroiN.glb.
---

# Herói: modelo, rig e movimento

Dono dos ficheiros: ver `jogos/navegador/CONTRATO.md`. O modo sem textura (`heroi.argila(true)`) mostra melhor a forma.

## Gerar
Os GLB são gerados: não editar à mão. Desenhos → TripoSG → `malha.py` → `pinta.py` (cor) → `monta.py` (mãos, cana, esqueleto, pesos, animações, GLB).
- Fontes e formas intermédias estão em `_downloads/`, fora do Git: num clone novo não dá para regenerar.
- Tudo, uma idade: `sh ferramentas/gerar.sh 2`. No máximo 2 idades ao mesmo tempo, porque a pintura esgota a RAM.
- Só rig ou animação, sem repintar (~75 s com duas idades ao mesmo tempo), na raiz: `"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --python-exit-code 1 --python jogos/navegador/ferramentas/heroi/monta.py -- 2 E:/Jogos/_downloads/gr/saida/h2`. Com `HEROI_SAIDA=<pasta>` o GLB não vai para o jogo; o `.blend` ao lado do prefixo é sempre reescrito.
- `monta.py` corre `cana.py` e `animacoes.py` por `exec` no mesmo espaço de nomes: uma variável global nova pode tapar outra.
- `cara.py` (chamado por `monta.py`) refaz a pele da cara e cria as formas de expressão, os globos (ossos `olhoE/D`), a boca, os dentes, as sobrancelhas e as pestanas. `rosto.js` comanda tudo isto no jogo; a cara já não é desenhada por cima da pele.
- Ossos da cara no jogo: `mandibula` (leva `dentesBaixo` e `linguaA/B`; `rosto.js` roda-a com a forma `abrir`; `ABRE` tem de ser igual em `cara.py` e `rosto.js`), `dentesCima` e `mola_orelhaE/D` (física em `molas.js`). A pele da cara continua a mexer por formas.
- Cabelo: `cabelo.py` (chamado por `monta.py`) tira a cabeleira da forma original, fecha o crânio e modela orelhas, lados curtos (`Cabelo_curto`) e cachos (`Cabelo`, com ossos `mola_cabelo*`). Segue as fotos: curto dos lados, testa e orelhas à mostra, cachos caindo para a esquerda do menino. `LINHA` é a linha do cabelo. Aos 17 anos só se veem os cachos fora do chapéu.
- Rig mestre para o Blender: `mestre.py` lê o `hN.blend` e grava `_downloads/rig-mestre/heroiN.blend`, com 155 ossos (lábios, pálpebras, sobrancelhas, bochechas, nariz, IK) e a física gravada nos clipes. Correr depois de cada `monta.py`. Abrir com `_downloads/rig-mestre/Abrir rig.bat`, que carrega o painel de botões (`painel.py`). O jogo não usa este ficheiro.
- Cada clipe normal leva a cana na mão direita; o par `<nome>_livre` só tem o braço direito solto e `heroi.js` junta os dois. `heroi.cana(false)` esconde a cana e solta a mão (por omissão a cana está visível).
- Ombros: o osso `giroE/D` só levanta (a torção fica no `braco`), e seis formas `ombro{Lado,Frente,Cima}{E,D}` corrigem a axila. `heroi.js` calcula ambos em cada quadro; sem isso a manga não acompanha o braço.
- Ver deformações: `ver_rig.py` tira poses de esforço a partir do `.blend`.
- O exportador acrescenta sufixos a materiais repetidos (`mao.001`); `heroi.js` retira-os ao procurar o material.

## Roupas (idade 2)
- `ferramentas/heroi/circo.py` modela as peças sobre o `h2.blend` e escreve `public/heroi/roupas/circo.glb` e `circo.json`; `src/heroi/roupas/circo.js` veste, esconde o que fica tapado e simula o casaco. Correr de novo depois de cada `monta.py` da idade 2.
- `explorador.py` e `src/heroi/roupas/explorador.js` seguem o mesmo esquema, sem simulação. O comum está em `roupa_base.py` (malha, pesos, calça, bota, exportação) e `src/heroi/roupas/base.js` (tecidos, vestir, esconder, despir). Cada módulo de roupa exporta `carregar()` e `vestir(M, pecas, mats)`; `heroi.js` despe a antiga antes de vestir a nova, porque cada roupa esconde partes do corpo.
- Pespontos e botões têm de se mover inteiros (`segue`): com pesos ponto a ponto esticam em fios na axila. Braço à mostra: perto do pulso copia os pesos da malha da mão, senão abre uma aba quando a mão dobra.
- `camisa.py` tem a camisa de manga curta, a gola, os braços e os pespontos, usados por `explorador.py` e `treinador.py`. Ao mexer nele ou em `roupa_base.py`, gerar as roupas já aprovadas e confirmar com `cmp` que os GLB saem iguais.
- Barra comprida: não prender à coxa por pesos, fica torta até parado. `barraNaCoxa` (`base.js`) empurra-a para cima da coxa no shader, só quando a perna sobe. Em `esconder`, `cs` positivo é para trás.
- `palhaco.py`: pano com desenho precisa de um número inteiro de repetições à volta e de `fecha(peça, período)`, senão o desenho borra na costura. A peruca substitui o cabelo (`esconder(null)`) e usa as molas `mola_cabelo*`; mais cachos sobem depressa os triângulos (cerca de 230 cada).
- O pano é calculado quando a cena atualiza as matrizes, não em `heroi.atualizar`: o mapa ainda muda a pose depois disso (nado).
- O teto de 140 mil triângulos conta com roupa e cana juntas.

## Ordem de trabalho
1. Ver primeiro o defeito de perto no jogo, sem textura, nas idades afetadas: cara, mãos, pés, axilas, nuca, e em movimento.
2. Procurar a causa na etapa certa: forma (`malha.py`, `mao.py`, `cara.py`), pesos e ossos (`monta.py`), clipes (`animacoes.py`), jogo (`heroi.js`, `rosto.js`, `molas.js`).
3. Guardar cópia do script e do GLB em `_downloads/` antes de mudar.
4. Gerar uma idade, comparar com a mesma câmara e luz, e só depois gerar as 4.

## Conferir
- Passada: na bancada, `ferramentas/heroi/medir-passo.js` mede o deslize do pé e desenha a tira de poses. Ao parar, `assentar.js` dá o último passo.
- Nenhum vértice sem peso, soma 1, no máximo 4 ossos por vértice.
- Braços ao lado, à frente e em cima; dedos abertos e em punho; bicos dos pés; salto completo; correr e travar.
- Boca aberta, sorriso, surpresa e piscar, de frente e de lado.
- Solas no chão em `parado` e `andar`; ciclos sem salto na emenda.
- Com cana (pescar) e de mãos livres.
- `/` e `/mundo.html` sem erros na consola, `npm test` e `npm run build`.
- Repor `localStorage['heroi-xp-v1']` no fim.

## O que já falhou
- Pregas na axila com o braço aberto: a correção devolvia o vinco da roupa que existe com o braço em baixo. `vinco` em `_corrige` retira-o. Alargar a zona corrigida derrete as alças e a gola dos 3 anos: ver sempre essa idade de frente e de trás.
- Suavizar com Laplaciano simples come o volume das bochechas: usar Taubin.
- Formas corretivas do ombro rasgavam a axila porque o braço torcia logo no ombro: foi preciso o osso `giro`.
- Só corrigir a posição na axila deixava uma mancha clara: a normal também tem de ser corrigida (fim de `monta.py`).
- Triângulos novos da cara atravessavam pedaços do mapa de cor e criavam riscos escuros: `_so_pele` em `monta.py` trata disso. Conferir sempre também com cor.
- Madeixas curtas entram em ressonância com o passo: `inercia` em `molas.js` reduz isso.
- Remendar a emenda entre a cara e os lados deixava vincos e furos: `lisa()` em `cabelo.py` troca toda a pele da cabeça por uma superfície única ajustada, e `cara.py` lê a mesma superfície. A nuca tapada pelo cabelo não tem pele: medir a cabeça pelo cabelo.
- Roupa por cima do corpo TripoSG parece derretida: modelar cada peça à parte, com malha em anéis, e esconder o corpo por baixo. Manga e calça começam numa cabeça esférica centrada na articulação, e assim não rasgam.
- Antes de entregar: pôr as nossas imagens ao lado das referências (corpo, cara, roupa, movimento) e corrigir primeiro.
- Rosto: o alvo é o desenho `_downloads/conceito/b/conceito.png`, medido em píxeis (as unidades de `cara.py`). Sem ele, olhos, nariz e sobrancelhas ficavam pequenos e o queixo largo.
- O olho não é uma esfera: `tela()` segue a curva da cara e o olhar desloca a textura da íris (`rosto.js`). Com esferas, ficava um buraco escuro à volta e o olho chapado de perfil. `mestre.py` ainda conta com globos que rodam: rever antes de gerar um novo rig para o Blender.
- Mão a entrar no casaco do circo: os gestos foram feitos para o corpo sem casaco. `afastarBracos` em `circo.js` abre o ombro só o que falta; `reporBracos` desfaz antes do mixer, senão acumula a cada quadro. Empurrar o pano em vez do braço espremia o casaco.
