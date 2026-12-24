# Fase 5 no nível das fases 1 a 4 (`fase5.html`)
O David aprovou as fases 1 a 4. Mesmo nível de imagem e acabamento. Tudo original, CC0 ou já creditado no repositório; nada é copiado de outros jogos. As fases anteriores não mudam de aspeto nem de comportamento.

**Forte da Ressaca** (R1 da `HISTORIA.md`), 5 a 7 minutos, ao fim da tarde, com nuvens carregadas, vento e sol baixo por baixo delas.
1. **Vila do cais**, a pé: casas de pescadores, redes, a baía em ferradura e o forte do outro lado. No meio da água, uma sombra enorme dorme. F no `MOLINETE`.
2. O molinete dá meia volta, a corrente estica e puxa a boia onde o **polvo gigante** dormia. Ele acorda assustado: abre os olhos, sobe, e a corrente presa num tentáculo puxa-o atrás do menino. Uns 5 s de cena, que se saltam com Espaço.
3. **A fuga** (a brincadeira forte da fase): corre-se sozinho em frente pelo cais, pelos navios, pela rampa e pela muralha. O jogador desvia, salta e desliza, com o polvo a nadar ao lado e atrás e os tentáculos a bater no caminho. Nos trechos com câmera `frente` vê-se a cara do menino e o polvo por trás dele.
4. **Torre do cais:** F acende a `LANTERNA`. O Tenaz, um caranguejo gigante, tem a pinça fechada sobre a corrente. A pinça desce, com a sombra a avisar, bate e fica presa: cair em cima dela. Três pisadas e abre.
5. A corrente solta-se do tentáculo. O polvo não era mau, estava preso: acalma, muda de cor, acena e mergulha. O sol rompe as nuvens. O arco abre e aparece a ficha de frete de Valdora. F no `ARCO`: fim.

Sem sangue, sem morte e sem castigo. Ser apanhado = o tentáculo levanta o menino, abana-o e pousa-o na última `VOLTAS`, em menos de 2,5 s.

`plano.js` é a fonte única das posições e da altura do chão. **Só o Claude muda.** Se algo não der para jogar, pedir. A fuga mede-se em metros ao longo do caminho: `fuga(s, lado) -> { x, y, z, rumo, inclina }`; `lado` positivo é a direita de quem corre.

| Quem | Ficheiros |
|---|---|
| Claude | `fase5.html`, `src/fase5/{plano,pagina,camera5,luz5,mata5,polvo,tenaz}.js` (luz, céu, terreno e plantas, câmera da fuga, polvo com tentáculos, caranguejo, corrente), fases 1 a 4, integração e prova final |
| Codex | `src/fase5/{jogo,mar,hud}.js`, `testes/fase5*.test.js` e os sons novos |
| Antigravity | `src/fase5/lugares.js` e `src/fase5/lugares/*.js` |

## Codex
```js
// jogo.js, sem Three.js nem DOM
export class JogoFase5 { constructor({ colisores = [], andar, correr }) }
// Interface das fases anteriores: mov, passo(dt, entrada, az), modo, objetivo, eventos, ouvir(fn), feitos, terminada, tempo, reiniciar()
// entrada: a de sempre + agir (F), deslizar (Shift ou C, contínuo)
// modo: 'pe' | 'cena' | 'fuga' | 'apanhado'
// corrida: { s, lado, velocidade, trecho, desliza: 0..1, tropeca: 0..1, volta } ; mov.pos, mov.angulo, mov.vy, mov.noChao e mov.fracaoSalto valem também na fuga
// polvo: { x, y, z, rumo, desperto: 0..1, calmo: 0..1, distancia, humor: 'dorme'|'acorda'|'persegue'|'agarra'|'calmo' }
// tentaculos: [{ id, s, lado, x, y, z, t: 0..1, fase: 'aviso'|'bate'|'preso'|'recolhe' }] ; agarrado: null | { x, y, z, t }
// pinca: { i, x, z, t: 0..1, fase: 'descansa'|'aviso'|'bate'|'presa'|'sobe' } ; pisadas: 0..3
// lanterna: 0..1 ; solta: 0..1 ; sol: 0..1 (o sol rompe) ; arco: 0..1 ; conchinhas: Set ; tesouros: Set ; partidos: Set (obstáculos e tábuas já partidos)
// eventos: inicio, conchinha{indice}, tesouro{indice}, molinete, acorda, corre, salto, desliza, golpe{indice}, tropeca, agarra, volta{indice}, trecho{id}, partiu{s}, torre, lanterna, pinca, pisada{total}, solta, arco, voltar, fim
export const apoio = (s) => altura // o chão da fuga, ou null num vão
```
- **A pé:** regras da fase 1 (`src/fase1/jogo.js`) importadas sem mudar o que ela faz, sem planar. Nesta fase, Espaço no ar dá o **salto duplo**. Cais, ponte e praça (`TORRE`) são chão firme com beira: não se cai ao mar a pé.
- **Fuga:** corre sozinho a uns 6 m/s, até 7,2 na muralha. A e D movem para o lado como se vê no ecrã (nos trechos de câmera `frente`, A leva à esquerda do ecrã), com aceleração macia, dentro de `MEIA`. Espaço salta e, no ar, dá o segundo salto; Shift ou C desliza 0,7 s e passa por baixo. Tolerância de criança: salto aceite 0,15 s antes de pousar e 0,12 s depois da beira, e caixas de colisão menores do que o desenho.
- **Erros:** bater num obstáculo = tropeça, perde velocidade um instante e o polvo aproxima-se; falhar um vão, levar com um tentáculo ou o segundo tropeço em 4 s = `apanhado`, e volta à última `VOLTAS`. À terceira vez no mesmo trecho, esse trecho fica mais lento e os avisos mais longos, sem o dizer.
- **Polvo:** nada no lado de dentro da ferradura, a 14 a 24 m do caminho e sempre uns metros atrás do menino. Nunca atravessa navios nem o forte. Tentáculos: `GOLPES`, com sombra 1,1 s antes, batem à frente do menino no tempo certo, ficam 0,5 s presos e recolhem.
- **Torre:** a pinça escolhe o ponto de `PINCA` mais perto do menino, avisa 1,3 s, bate e fica presa 3,2 s. Cair em cima conta uma pisada; encostar de lado só empurra. Quem não pisar tem quantas tentativas quiser.
- `mar.js`: `criarMar(T, mats) -> { grupo, atualizar(t, dt, jogo, camera), evento(e, jogo) }`: mar de ressaca até ao horizonte, com a mesma `onda` do plano, verde-escuro com luz a passar na crista, espuma em volta do cais, das estacas, dos cascos, das rochas e do polvo, rasto do polvo a nadar, repuxo quando um tentáculo sai ou entra, borrifos no caminho e poças. Reflexo do sol baixo. Até 100 mil triângulos e 6 chamadas. A neblina vem dos chunks `fog` do three e a cor do ar de `corAr` (ver `src/fase4/areia.js`). Sem brilhos chapados nem texturas esticadas.
- `hud.js`: mesma linguagem das fases 1 a 4, textos da `HISTORIA.md` (R1, com as falas do Tenaz). Teclas novas aparecem antes do primeiro obstáculo de cada tipo. Na fuga: linha fina com o caminho, o menino e o polvo atrás; setas de aviso para tentáculos fora do ecrã. Sons ligados ali: vento e gaivotas, molinete, corrente, rugido grave e curioso (nada assustador), madeira a partir, repuxo, tentáculo, passos no convés, deslizar, pinça, lanterna, nó solto e uma batida de tambor que cresce com a fuga. Os que faltarem fazem-se por síntese no próprio código.
- Testes: percurso completo por teclas, sem atalhos; a fuga sem errar e outra a errar tudo, que também acaba; nenhum obstáculo, vão ou golpe impossível a 240 Hz e a 30 quadros por segundo.

## Antigravity
```js
// lugares.js
export function criarLugares(T, mats, pecas) // -> { grupo, colisores, luzes, atualizar(t, dt, jogo) }
```
Mesmos `mats`, `pecas`, colisores e luzes das fases anteriores. Reaproveitar `src/fase4/lugares/base4.js`, `src/fase3/lugares/base3.js` e `src/fase2/lugares/base2.js` importando, sem os mudar. Tudo o que se pisa na fuga segue `fuga(s, lado)`, com meia largura de 2,9 m (0,6 m além de `MEIA`) e o topo exatamente em `fuga(s).y`. Nos `VAOS` não há chão. Os `colisores` da fuga não contam: a física é do jogo; só devolver os da vila e da praça.
- **Vila** (`ILHOTA`, `CASAS`, `MOLINETE`, `CONCHINHAS`): quatro casas de pescadores tortas, de madeira pintada e gasta, com telhado de ripas, janelas com luz, redes a secar, covos, boias, remos, barcos virados na areia. Molinete grande de ferro e madeira com corrente grossa, que roda com `feitos.has('molinete')`.
- **Cais e passadiço** (`TRECHOS`): cais de pedra com argolas, cabeços e lampiões; passadiço de tábuas desiguais sobre estacas com cracas, com tábuas que caem quando `jogo.partidos` as inclui.
- **Navios:** escuna, galeão encalhado e chata de barris, atravessados pelo caminho ao longo do convés: casco com cavername e tábuas curvas, borda aberta à entrada e à saída, mastros e velas rasgadas a abanar fora do caminho, cordame, escotilhas, lanternas. Balançam menos de 2 cm no convés. Depois, jangadas e pedaços de casco. São a imagem da fase: cascos bem curvados e com gasto, nada de caixas.
- **Forte:** rampa de pedra, muralha com ameias, torreões, canhões velhos, bandeiras compridas, ponte levadiça com correntes; por fora, paredão alto de blocos até à água. **Torre** (`TORRE`): praça redonda de lajes com parapeito, abertura do lado do `TENAZ`, `LANTERNA` de ferro e vidro que acende com `jogo.lanterna`, `ARCO` de pedra com luz quando `jogo.arco` chega a 1, e a ficha de frete no chão à frente dele.
- **Obstáculos** (`OBSTACULOS`), variados conforme o trecho e legíveis de longe: saltar (caixotes baixos, cabos esticados, pedra caída, até 0,75 m), deslizar (verga, arco de madeira, rede pendurada, com 0,95 m livres por baixo), desviar (pilha de barris, guincho, mastro caído, com 1,2 m ou mais de altura). **Conchinhas** e **tesouros** somem em `jogo.conchinhas.has(i)` e `jogo.tesouros.has(i)`.
- Só se vê um pedaço de cada vez: juntar geometria por material e por trecho (um grupo por trecho, com esfera envolvente certa). Até 160 chamadas e 1,6 milhões de triângulos no total. Nada de caixas e cilindros lisos, brilho chapado, faixas soltas nem texturas esticadas (medir o UV em metros).

`jogo` pode vir `undefined` em `atualizar`: mostrar tudo no estado inicial.

## Regras
Comentários curtos, português do Brasil. Sem dependências novas. Não tocar em `vite.config.js`, `PLANO.md`, nas fases 1 a 4 nem em `plano.js`. Sorteio sempre com semente fixa. Dizer só o que foi mesmo testado.
