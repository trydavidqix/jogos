# Fase 1 no nível do CRITTERZ (MVP, `fase1.html`)
Pedido do David em 24/12/2026: só a primeira fase, numa página separada, para ele validar. Nada aqui muda `mundo.html`. Nada do CRITTERZ é copiado: nem ficheiros, nem a aldeia, nem os personagens. Só o nível: luz baixa e dourada, sombra fria, neblina que separa planos, chão tapado de plantas, musgo, muito detalhe perto da câmera.

**O que se joga (3 a 5 min):** o menino e a raposa saem do Porto das Velas (aldeia na mata, à beira-mar), atravessam o riacho pelas pedras, passam entre árvores gigantes, escalam a parede de raízes, chegam ao Jardim das Marés e tocam o cristal: a boia tem marcas de dentes (P0 e P1 da `HISTORIA.md`). Depois abrem a asa no mirante e planam de volta até à praça, com argolas opcionais.

`plano.js` é a fonte única das posições e da altura do chão. **Não mudar**: pedir ao Claude.

| Quem | Ficheiros |
|---|---|
| Claude | `fase1.html`, `src/fase1/{plano,pagina,luz,chao,mata,materiais,camera}.js`, `public/fase1/`, integração e comparação |
| Codex | `src/fase1/jogo.js` (regras e física), `src/fase1/hud.js`, `src/fase1/hud.css`, `src/fase1/agua.js`, `testes/fase1.test.js` |
| Antigravity | `src/fase1/aldeia.js` e, se quiser dividir, `src/fase1/aldeia/*.js` |

## Codex
```js
// jogo.js — sem Three.js nem DOM
export class JogoFase1 { constructor({ colisores = [], andar, correr }) }
// jogo.mov: estende Movimento (../heroi/controlo.js), sem mudar esse ficheiro. Mantém pos, vx/vy/vz, angulo, velocidade, noChao, saltos, fracaoSalto, impacto, derrapa, acelera, embalo
// jogo.passo(dt, entrada, anguloCamera) ; entrada = ligarEntradas().ler() + { agir }
// jogo.modo: 'pe' | 'escalar' | 'planar' | 'agua'
// jogo.objetivo: { id, texto, x, y, z } ; jogo.eventos: array que a página esvazia [{ tipo, ... }]
// jogo.mov.piso(x, z, y) -> altura onde se pisa (chão, pedras, topo dos colisores) ; jogo.mov.bloqueado(x, z, y) -> bool
// jogo.terminada, jogo.tempo, jogo.argolas (Set), jogo.reiniciar()
```
- Colisor: `{ x, z, r, y0, y1 }` (cilindro) ou `{ x, z, hx, hz, rot, y0, y1 }` (caixa rodada). Bloqueia de lado; o topo `y1` pisa-se. Juntar os do plano: `GIGANTES`, `PALCO`, `PEDRAS`.
- Declive forte bloqueia; a parede em `RAIZES` escala-se (encostar e andar para a frente), com passagem suave para o planalto. Riacho raso: anda-se devagar dentro dele. Mar fundo: volta à margem. Asa: Espaço no ar abre e fecha, desce devagar, `VENTO` levanta, perto do chão pousa.
- Ninguém fica preso: nada de cantos sem saída; R volta ao último ponto seguro.
- `hud.js`: `criarHud(raiz) -> { atualizar(jogo, dt, anguloCamera), desligar() }`. Mínimo e bonito, pouco texto: bússola fina no topo com o objetivo e a distância, falas curtas em papel, teclas só quando servem, cartão final. O desenho é nosso (linha de pesca, boia, papel), não a bússola de galho do CRITTERZ.
- `agua.js`: `criarAgua(T, { sol, corSol, corSombra }) -> { grupo, atualizar(t, camera) }`. Riacho que corre pela linha, com leito visível, reflexo do céu, espuma nas margens e nas `PEDRAS`; cascata com espuma e borrifo; mar com brilho do sol baixo até ao horizonte. WebGL2 (three 0.188), com nevoeiro da cena (`fog: true` ou os chunks). Até 150 mil triângulos e 12 chamadas.

## Antigravity
```js
// aldeia.js
export function criarAldeia(T, mats, pecas) // -> { grupo, colisores, luzes: [{ x, y, z, cor, forca }], atualizar(t, dt) }
```
- `mats` (MeshStandardMaterial prontos, UV em metros: 1 unidade de UV = 1 m): `galho, palha, madeira, tabua, casca, musgo, folha (recorte alfa, dois lados), pano, corda, barro, papelAceso (emissivo), metal, escuro`.
- `pecas` (Object3D prontos, em metros, base em y = 0, clonar): `lanterna, cesto, cestoAlto, barril, vaso, tronco, toco`. Qualquer uma pode vir `undefined`: seguir sem ela.
- Cabanas de `CABANAS` em estilo nosso: **casas de pescador feitas de casco de barco virado, galhos trançados e palha**, com musgo e trepadeiras a cair, porta redonda, janelas acesas, chaminé, redes e boias penduradas. Cada uma diferente. Palco = toco gigante com anéis e degraus. Barraca de peixe e fruta, varais com bandeirinhas de vela, postes com lanternas, cestos, barris, remos, bote virado, passadeira de tábuas até à trilha, cerca baixa.
- Muito detalhe perto do chão e à altura da câmera (1 a 3 m). Nada de caixas e cilindros lisos: bordas irregulares, tábuas tortas, galhos de verdade (tubos finos trançados).
- Juntar geometrias por material (`BufferGeometryUtils.mergeGeometries`) ou `InstancedMesh`: até 45 chamadas e 450 mil triângulos no total. Tudo pousa em `altura(x, z)`.
- Porta de cada cabana: `rumo` do plano (0 = +z). `y` das luzes em coordenadas do mundo.

## Regras
Comentários curtos, português do Brasil. Sem dependências novas. Não tocar em `vite.config.js`: o Claude acrescenta a página. Sorteio sempre com semente fixa.
