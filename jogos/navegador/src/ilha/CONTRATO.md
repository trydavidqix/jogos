# A Minha Ilha: contrato
Página `ilha.html`. O jogador constrói uma ilha de cima e depois desce para andar nela com o menino. Sem dinheiro, sem relógio, sem derrota: tudo se desfaz com um toque. O desafio são os **vizinhos**: cada um chega com pedidos em forma de adivinha, e todos têm de continuar contentes ao mesmo tempo. O prémio são as **peças especiais**, que nascem sozinhas quando se descobre a forma certa.

| Quem | Ficheiros |
|---|---|
| Claude | `ilha.html`, `src/ilha/*` (menos os de baixo), casas, terreno, câmera, ecrãs, passeio a pé, `testes/ilha.test.js` |
| Codex | `src/ilha/regras.js`, `src/ilha/vizinhos.js`, `src/ilha/sons.js`, `testes/ilha-regras.test.js`, `testes/ilha-sons.test.js` |
| Antigravity | `src/ilha/pecas/coisas.js`, `especiais.js`, `moradores.js` (e `base.js`, se precisar) |

## Medidas
Grelha de `N = 20` × 20 células, `CELULA = 2.4` m, andar `ANDAR = 2.2` m, até `TOPO = 6` andares. Célula `c = z * N + x`. Centro da célula no mundo: `((x + .5 - N/2) * CELULA, (z + .5 - N/2) * CELULA)`. Mar em y = 0, terra em y = 0,5. O anel de fora (x ou z igual a 0 ou N-1) é sempre mar. y para cima. Rumo 0 = +z, 1 = +x, 2 = -z, 3 = -x.

## Regras (Codex, sem Three.js nem DOM)
```js
export const N, CELULA, ANDAR, TOPO, CORES = 6
export const COISAS = ['arvore','palmeira','flores','horta','banco','lampiao','banca','barco','fogueira']
export class Ilha {
  constructor({ semente } = {})      // começa com uma ilhota redonda de 12 a 16 células de terra no meio
  terra, alto, cor, coisa            // Uint8Array(N*N); coisa = 0 ou índice em COISAS + 1; cor 0..5
  versao                             // sobe a cada mudança
  praia(c)                           // terra que toca mar (8 vizinhas); derivado
  pode(acao) -> { ok, motivo }       // não muda nada; motivo curto, para o jogador
  fazer(acao) -> { ok, motivo, celulas }   // uma acção = um passo de desfazer
  grupo(fn)                          // tudo o que se fizer dentro de fn conta como um só passo (arrastar)
  desfazer(), refazer() -> celulas mudadas ou null ; podeDesfazer, podeRefazer   // pelo menos 200 passos
  especiais -> [{ id, celulas:[c], rumo, nivel }]   // derivado, guardado por versao
  descobertas: Set                   // ids já vistos; nunca encolhe
  eventos: []                        // { tipo, ... } desde a última chamada a limpar(); 'por','tirar','pintar','nao','descobriu','chegou','mudou','contente','triste','festa'
  estado() / repor(d) -> boolean     // JSON pequeno; repor valida tudo e não muda nada se vier estragado
}
```
Acções `{ tipo, x, z, cor?, qual? }`:
- `terra`: mar vira terra. Uma casa em palafita que já lá esteja fica.
- `casa`: põe um andar, ou mais um, até ao topo. Na terra, tira flores ou horta que lá estejam; recusa com árvore. No mar, só se tocar (4 vizinhas) em terra ou noutra casa: fica em palafitas.
- `pintar`: muda a cor da casa.
- `coisa`: palmeira só na praia; árvore, horta e fogueira só na terra que não é praia; barco só no mar que toque em terra ou casa; o resto em qualquer terra livre. Pôr outra coisa por cima troca.
- `apagar`: tira a coisa; senão um andar; senão a terra. Não apaga a última célula de terra.

### As doze peças especiais (ids e regra exacta)
| id | Nasce quando |
|---|---|
| `passagem` | célula sem casa nem árvore, com casas de 2+ andares em dois lados opostos. `rumo` 0 = une norte e sul, 1 = une oeste e leste; se der nos dois sentidos, 1. `nivel` = 1 |
| `patio` | região de 1 a 6 células de terra sem casa, ligadas em 4, em que todas as vizinhas de 4 de fora são casas. Ganha à passagem. Primeira célula da lista = a mais central |
| `farol` | casa de 5+ andares, sem casas nas 8 vizinhas, com mar em pelo menos uma das 4 |
| `moinho` | casa de exactamente 3 andares, com as 8 vizinhas de terra livre (sem casa nem coisa) |
| `jardim` | casa cujas 4 vizinhas são todas casas mais altas |
| `castelo` | 3 × 3 de casas em que os quatro cantos têm a mesma altura, 3+, e são mais altos do que as outras cinco. Primeira célula = a do meio |
| `lago` | região de 1 a 6 células de mar, ligadas em 4, que não toca no anel de fora e não tem casa |
| `escadaria` | quatro casas em linha com 1, 2, 3 e 4 andares. `rumo` = para onde sobe |
| `rua` | linha de 4+ células de terra sem casa, com casas dos dois lados em todas |
| `cais` | casa em palafita com um barco numa das 4 vizinhas. Celulas: [casa, barco] |
| `festa` | grupo de casas ligadas em 4 que tem as 6 cores |
| `pomar` | 2 × 2 de árvores |

Cada peça tem em `ADIVINHAS[id]` uma frase curta que dá a pista sem dizer a regra, e em `NOMES[id]` o nome. Máximo 60 letras, português do Brasil, para uma criança que lê bem.

### Vizinhos (`vizinhos.js`)
Oito, por ordem: `lontra, coruja, tatu, gaivota, cabra, sapo, gato, urso`. Chega um de cada vez: o seguinte só chega quando todos os que já chegaram têm casa. Cada um ocupa uma casa só (uma célula com casa) e tem 2 a 4 pedidos sobre ela. Pedidos possíveis (parâmetros pela semente): ver o mar ao lado; sem mar a duas casas de distância; casa mais alta do que todas as vizinhas; no máximo/mínimo tantos andares; uma cor; sem nenhuma vizinha da mesma cor; duas árvores encostadas; sem casas encostadas (sossego); três ou mais casas encostadas; lampião encostado; horta ou flores encostadas; morar a até duas células de outro vizinho; morar a seis ou mais células de outro; perto (até 2) de uma peça especial.
- A dificuldade cresce: os primeiros têm pedidos soltos; do quinto em diante, pedidos que mexem com a casa de outro já instalado, para obrigar a rearrumar.
- `ilha.vizinhos -> [{ id, chegou, casa: c ou -1, contente, pedidos: [{ id, texto, certo }] }]`. `certo` é avaliado na casa dele; sem casa, na melhor candidata (a que cumpre mais).
- A escolha de casas é automática e global: procura uma arrumação que contente o maior número, mexendo o menos possível em quem já está bem. Resultado sempre igual para o mesmo estado. Rápido: menos de 4 ms por mudança numa ilha cheia.
- `ilha.dica(id, nivel)` com nivel 1 a 3: 1 repete o pedido que falta por outras palavras; 2 diz que sítio serve quase; 3 devolve também `celula`.
- Quando os oito estão contentes ao mesmo tempo: evento `festa` (uma vez só). O jogo continua livre.
- Tem de haver solução para qualquer semente, e o teste prova-o construindo-a em 30 sementes só com `fazer`.

## Peças (Antigravity): só geometria e cor por vértice, sem rede
Estilo: pintado à mão, formas cheias e arredondadas, cor com variação, nada de caixas lisas. Cada função recebe `T`.
- `coisas.js`: `criarCoisa(T, nome, variante) -> { partes: [{ geo, mat }], altura }`, no máximo 2 partes, para eu desenhar em `InstancedMesh`. Base em y = 0, cabe em 2,2 × 2,2 m (as copas podem sair 0,4 m). Até 2500 triângulos por peça. Nomes de `COISAS`, com variantes: árvore 3, palmeira 2, flores 3, horta 2, banca 2, barco 2, resto 1. O barco flutua: linha de água em y = 0.
- `especiais.js`: `criarEspecial(T, id) -> { grupo, atualizar(t, dt, { noite, calmo }), desligar() }`: `patio` (fonte com água a cair), `farol` (cabeça de farol, com luz que roda, assenta no telhado raso de uma torre de 1,9 × 1,9 m), `moinho` (cabeça com quatro velas de pano), `jardim` (canteiros e pérgola em 1,9 × 1,9 m), `castelo` (bandeira e coroa de ameias para uma torre de canto), `lago` (nenúfares, juncos e dois patos numa célula), `rua` (cordão de bandeirinhas que atravessa 2,4 m em x, a 2,6 m de altura), `cais` (tabuado de 2,4 × 1 m com postes e corda), `festa` (três balões grandes presos por fio), `pomar` (rede entre duas árvores e cesto de maçãs).
- `moradores.js`: `criarMorador(T, id) -> { grupo, atualizar(t, dt, { anda 0..1, fala 0..1, contente 0..1, noite }), desligar() }` para os oito vizinhos, com 0,7 a 1,2 m de altura, em pé, com uma peça de roupa cada (cachecol, óculos, colete...). Frente = +z, pés em y = 0. Até 9000 triângulos cada.

## Sons (Codex)
Mesma API de `src/olhos/sons.js`. Pôr casa sobe de tom com o andar; som próprio para terra, madeira de palafita, planta, tirar, pintar, "não dá", descobrir, vizinho a chegar, vizinho contente, festa. Nada agudo nem de repente; o "não dá" é macio, nunca um castigo.
