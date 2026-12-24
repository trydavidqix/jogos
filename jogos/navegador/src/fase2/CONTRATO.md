# Fase 2 no nível da fase 1 (`fase2.html`)
O David aprovou a fase 1 e pediu o jogo todo assim, uma fase de cada vez. Mesmo nível de imagem e de acabamento, com lugar, cor e brincadeiras próprias. Tudo original ou CC0; nada do CRITTERZ é copiado. A fase 1 não pode mudar de aspeto nem de comportamento.

**Bosque de Âmbar → Gruta das Correntes** (P2 e P3 da `HISTORIA.md`), 4 a 6 minutos:
1. Clareira com o acampamento abandonado dos vigias. A raposa fareja. F acende três lanternas, em qualquer ordem; a última aponta para a água.
2. Lagoa: saltar de nenúfar em nenúfar. Alguns afundam devagar com peso.
3. Cogumelos que lançam para cima até ao toco do salgueiro. Lá está o cristal, com o remo amarrado em pano de vela (P2).
4. Pedras do poço, passagem por trás da cascata e entrada na gruta.
5. Segurar F na roda: a ponte baixa sobre a fenda. Atravessar.
6. Varanda sobre o mar: fim (P3). Bolhas de resina brilhante pelo caminho são opcionais.

Cor: fim de tarde âmbar, folhas douradas entre o verde, resina a escorrer nos troncos e a brilhar; a gruta é fresca e azul-esverdeada, com cristais e lanternas a contrastar.

`plano.js` é a fonte única das posições e da altura do chão. **Só o Claude muda.** Se algo não der para jogar, pedir.

| Quem | Ficheiros |
|---|---|
| Claude | `fase2.html`, `src/fase2/{plano,pagina,mata2,luz2}.js`, `src/fase1/{pagina,mata,chao,luz,materiais,camera,verde}.js`, integração, comparação e prova final |
| Codex | `src/fase2/{jogo,hud,agua}.js`, `testes/fase2.test.js`, e os sons novos |
| Antigravity | `src/fase2/lugares.js` e `src/fase2/lugares/*.js` |

## Codex
```js
export class JogoFase2 { constructor({ colisores = [], andar, correr }) }
// Mesma interface de JogoFase1: mov, passo(dt, entrada, az), modo, objetivo, eventos, ouvir(fn), feitos, terminada, tempo, reiniciar()
// entrada.agir = F carregado neste instante (booleano contínuo); o jogo deteta o toque e o segurar
// modo: 'pe' | 'agua' | 'agir'
// lanternas: Set ; resinas: Set ; nenufares: [{ y }] (altura atual) ; cogumelos: [{ aperto }] 0..1 ; roda: 0..1 ; ponte: 0 levantada .. 1 deitada
// eventos: inicio, lanterna{indice}, lanternas, nenufar{indice}, lagoa, cogumelo{indice}, cristal, cascata, roda, ponte, resina{indice}, voltar, fim
```
- Aproveitar as regras da fase 1 (`src/fase1/jogo.js`): pode exportar ou separar a base, desde que `testes/fase1.test.js` passe sem mudanças. O mesmo cuidado com quem joga de teclado: ajuda leve no ar para o nenúfar e o cogumelo seguintes, oito direções chegam para tudo.
- Água funda (`funda`) devolve ao último ponto seguro com suavidade, sem castigo. Raso anda-se devagar. Na fenda, idem.
- Cogumelo: cair em cima lança; o salto seguinte chega sempre ao próximo, e do terceiro ao `TOCO`. Descer do toco é livre.
- Roda: largar F não perde progresso. Cerca de 3 s no total. A ponte só se pisa depois de deitada.
- Teto da gruta: `GRUTA.teto`. O salto não o alcança. As paredes são o declive de `altura`.
- Limites em `LIMITES`. Nada de cantos sem saída; R volta ao último ponto seguro.
- `hud.js`: mesma linguagem da fase 1 (papel, boia, linha fina no topo), textos curtos da `HISTORIA.md`. Dica "F" só perto do que se usa. Sons ligados ali, como na fase 1.
- `agua.js`: `criarAgua(T, { sol, corSol, corSombra }) -> { grupo, atualizar(t, camera) }`: lagoa escura com reflexo, riacho, poço, cascata atrás da qual se passa (`CASCATA`, vista dos dois lados), correnteza na fenda, mar. Até 150 mil triângulos e 14 chamadas.

## Antigravity
```js
// lugares.js
export function criarLugares(T, mats, pecas) // -> { grupo, colisores, luzes, atualizar(t, dt, jogo) }
```
Mesmos `mats`, `pecas`, colisores e luzes da fase 1 (`src/fase1/CONTRATO.md`). Reaproveitar `src/fase1/aldeia/base.js` importando; se uma função depender do plano da fase 1, escrever a versão local em `lugares/`.
- **Acampamento** (`CLAREIRA`): três barracas de vela remendada, fogueira apagada com panela, mesa com mapa e corda, caixotes, remos, varal, bandeirolas. Vivido e abandonado há anos: musgo, trepadeira, ferrugem.
- **Lanternas** (`LANTERNAS`): três postes tortos de ferro e madeira, cada um diferente. Apagadas; acendem quando `jogo.lanternas.has(i)`. A luz de cada uma entra em `luzes` com `ligada: () => boolean`.
- **Nenúfares e cogumelos** (`NENUFARES`, `COGUMELOS`): grandes e bonitos, com nervuras, bordas irregulares e flores. Seguem `jogo.nenufares[i].y` e `jogo.cogumelos[i].aperto`.
- **Toco do salgueiro** (`TOCO`): casca grossa, raízes, anéis e resina âmbar a escorrer. Em cima, o cristal com o remo amarrado em pano de vela (`CRISTAL`), que acende em `feitos.has('cristal')`.
- **Gruta** (`GRUTA`, `naGruta`, `larguraGruta`): paredes e teto de rocha irregular que tapam o corredor desde a boca, em `z = -42`, até à varanda, com estalactites, raízes penduradas, cristais verde-azulados e fungos que brilham. O teto fica acima de `GRUTA.teto` no meio. Sem buracos para o céu nem faces à frente da câmera: só o lado de dentro. A boca fica atrás da cascata e leva o ribeiro por cima.
- **Roda e ponte** (`RODA`, `PONTE`): roda de leme velha com correntes e contrapeso; roda com `jogo.roda`, ponte com `jogo.ponte`. O Codex trata da física da ponte: não a pôr nos colisores.
- **Varanda** (`MIRANTE`): parapeito de pedra partido, bancos, um molinete velho virado para o mar.
- **Resinas** (`RESINAS`): gotas de âmbar a flutuar, somem em `jogo.resinas.has(i)`.
- Até 60 chamadas e 600 mil triângulos. Nada de caixas e cilindros lisos. Material `pano` não tem UV nem textura: a cor vem dos vértices.

`jogo` pode vir `undefined` em `atualizar`: mostrar tudo no estado inicial.

## Regras
Comentários curtos, português do Brasil. Sem dependências novas. Não tocar em `vite.config.js`, `PLANO.md` nem na fase 1 fora do que está dito acima. Sorteio sempre com semente fixa.
