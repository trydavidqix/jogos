# Fase 4 no nível das fases 1 a 3 (`fase4.html`)
O David aprovou as fases 1, 2 e 3. Mesmo nível de imagem e acabamento. Tudo original, CC0 ou já creditado no repositório; nada é copiado de outros jogos. As fases anteriores não mudam de aspeto nem de comportamento.

**Alto do Moinho → cozinha do moinho → Enseada da Lua** (P7 e P8 da `HISTORIA.md`), 6 a 8 minutos. A luz vai do sol dourado da tarde à noite de lua.
1. Subir a colina pelo trilho. As pás do moinho estão paradas. F na `PORTA_SUL`.
2. **Brincadeira 4a:** o menino dá corda a um aviãozinho e, na imaginação dele, a cozinha fica dez vezes maior. Ele voa ao leme do avião; a raposa conduz o trenzinho que leva três engrenagens de bronze à engrenagem-mãe. Traças de corda pousam nos vagões e travam o comboio. F ou o rato lança rolhas de cortiça que as derrubam (caem a girar, sem sangue nem explosão).
3. Três engrenagens entregues: as pás giram, a porta norte abre e o vento sopra. Saltar do `MIRANTE` e planar (G ou Espaço no ar, como na fase 1) até à praia. Anoitece durante o voo.
4. **Brincadeira 4b:** F apanha a pá. Andar com F ou o rato carregado cava um canal na areia. A água da `NASCENTE` corre pelo que foi cavado, desvia-se das `ROCHAS` e enche três `CONCHAS`; por onde passa, a praia floresce e brilha.
5. Com as três cheias, a roda do farol gira. F na `VIGILIA`: o farol acende, o facho roda e cruza o céu. Fim.

`plano.js` é a fonte única das posições e da altura do chão. **Só o Claude muda.** Se algo não der para jogar, pedir.

| Quem | Ficheiros |
|---|---|
| Claude | `fase4.html`, `src/fase4/{plano,pagina,luz4,mata4,brinquedos}.js` (luz, chão, plantas, flores da praia, avião, trenzinho, traças, rolhas), fases 1 a 3, integração e prova final |
| Codex | `src/fase4/{jogo,canais,areia,hud}.js`, `testes/fase4*.test.js` e os sons novos |
| Antigravity | `src/fase4/lugares.js` e `src/fase4/lugares/*.js` |

## Codex
```js
// jogo.js, sem Three.js nem DOM
export class JogoFase4 { constructor({ colisores = [], andar, correr }) }
// Interface das fases anteriores: mov, passo(dt, entrada, az), modo, objetivo, eventos, ouvir(fn), feitos, terminada, tempo, reiniciar()
// entrada: a de sempre + agir (F ou rato, contínuo), subir (Espaço, contínuo), planar (toque em G), mira: { x, y, z, dx, dy, dz } (raio da câmera)
// modo: 'pe' | 'planar' | 'aviao' | 'cavar'
// pas: velocidade das pás 0..1 ; porta: 0..1 (norte) ; noite: 0..1 ; cataventos: Set ; argolas: Set
// aviao: { x, y, z, rumo, inclina (nariz, rad), rola (rad), velocidade, helice }
// trem: { s: 0..1 na volta, velocidade: 0..1, carros: [{ x, y, z, rumo, inclina }] (locomotiva + 3 vagões), entregues: 0..3, para: 0..1 }
// tracas: [{ id, x, y, z, rumo, estado: 'voa'|'pousa'|'cai', carro, t }] ; rolhas: [{ x, y, z, dx, dy, dz }] ; torroes: Set
// canais: Canais ; conchas: [0..1, 0..1, 0..1] ; farol: 0..1 (luz) ; facho: ângulo em radianos
// eventos: inicio, catavento{indice}, aviao, rolha, traca{indice}, pousou{carro}, entrega{indice}, cozinha, argola{indice}, praia, pa, cava, concha{indice}, roda, farol, voltar, fim
// canais.js, sem DOM
export class Canais { constructor(plano) } // cava, agua, flor: Float32Array(n*n) ; versao ; cavar(x, z, raio, forca) ; passo(dt) ; fundo(x, z) ; nivel(x, z)
```
- **A pé e a planar:** as regras da fase 1 (`src/fase1/jogo.js`), importadas sem mudar o que ela faz. Colunas de `VENTO` levantam quem plana. Quem cair da falésia sem planar chega à praia sem castigo. R volta ao último ponto seguro.
- **Avião:** o jogador é uma criança. W e S baixam e sobem o nariz, A e D viram com inclinação, Espaço sobe, Shift acelera; voa sempre em frente, 9 a 16 m/s, e endireita sozinho. Tocar em paredes, teto ou `MOVEIS` desvia e balança, nunca parte. Nunca fica preso num canto. Passar por baixo da mesa e do banco tem de dar gosto.
- **Mira:** rolhas com ajuda generosa: num cone de uns 14 graus à frente, escolhem sozinhas a traça mais perto. Segurar dispara 4 por segundo.
- **Comboio:** segue `TRILHO` (curva fechada de Catmull-Rom, passo constante; exportar `pontoTrilho(s) -> { x, y, z, rumo, inclina }`, que o Claude usa para desenhar os carris). Uma volta sem traças dura uns 30 s. Cada traça pousada trava 30%; com três para, e volta a andar quando se tiram. Não há derrota nem relógio. Três voltas, com 2, 3 e 4 traças por vaga, e 70 a 120 s ao todo para quem joga bem.
- **Canais:** quadrícula `AREAL`. Cavar baixa a areia com borda macia e deixa um pequeno rebordo dos lados. A água procura o mais baixo, tem inércia visível, não atravessa areia por cavar nem `ROCHAS`, não some nem inunda a praia. Avança a cerca de 2 m/s por um canal aberto. `flor` sobe onde houve água, até uns 1,4 m dos lados, e não volta atrás. `passo` a 60 Hz abaixo de 1,5 ms. Quem anda desce ao fundo do canal e molha os pés, sem ficar preso. As três conchas têm de se poder encher por qualquer ordem e desenho razoável; cavar tudo mal também se resolve cavando mais.
- `areia.js`: `criarAreia(T, mats) -> { grupo, atualizar(t, dt, jogo, camera) }`: a malha do areal inteiro (o Claude deixa um buraco no chão, com 0,3 m de sobreposição por baixo) com ondinhas de vento, areia molhada mais escura, paredes do canal com grão a escorrer, água com corrente, espuma na frente que avança, reflexo da lua e fundo visível; grãos a saltar da pá e a nascente a borbulhar. É a estrela da segunda metade: tem de dar gosto. Também o mar da enseada até ao horizonte, com rebentação mansa. Até 120 mil triângulos e 8 chamadas. A neblina vem dos chunks `fog` do three. Sem brilhos chapados nem texturas esticadas.
- `hud.js`: mesma linguagem das fases 1 a 3, textos da `HISTORIA.md` (P7, P8 e a inscrição do Moinho). Teclas novas aparecem quando servem. Mostrar as três engrenagens, seta para a traça pousada fora do ecrã, as três conchas a encher. Sons ligados ali: moinho, vento, hélice, comboio, rolha, traça, engrenagem, pá na areia, água a correr, concha, farol. Os que faltarem fazem-se por síntese no próprio código.
- Testes: percurso completo por teclas, sem atalhos; avião 60 s contra os cantos sem prender; água que chega às três conchas por um canal e não atravessa areia por cavar.

## Antigravity
```js
// lugares.js
export function criarLugares(T, mats, pecas) // -> { grupo, cozinha, colisores, luzes, atualizar(t, dt, jogo) }
```
`grupo` tem o que é de fora; `cozinha` é um grupo à parte, para se esconder um quando se vê o outro. Mesmos `mats`, `pecas`, colisores e luzes das fases anteriores. Reaproveitar `src/fase2/lugares/base2.js` e `src/fase3/lugares/base3.js` importando, sem os mudar.
- **Moinho** (`MOINHO`): torre redonda de pedra e cal gasta, com barriga e remendos, janelinhas com luz, porta de tábuas com arco, varanda de madeira, chapéu de telha de ripas. Quatro pás de treliça com pano remendado, viradas a sul, a girar com `jogo.pas`. Porta norte abre com `jogo.porta`. Em volta: sacos, carroça partida, mó velha encostada, muro baixo de pedra, varal.
- **Farol** (`FAROL`): torre branca e azul descascada, janelas, varanda de ferro, lanterna de vidro com lente em gomos, no rochedo. Roda de água na base que gira quando as três `jogo.conchas` chegam a 1. A lente acende com `jogo.farol`; o facho de luz é do Claude. `VIGILIA`: bancos de tronco, manta, lampião apagado que acende com o farol.
- **Conchas** (`CONCHAS`): vieiras grandes de pedra e nácar enterradas até à borda, com água que sobe com `jogo.conchas[i]` e pérola que acende quando cheia. **Rochas** (`ROCHAS`) com cracas. **Pá** (`PA`), que some da areia em `feitos.has('pa')`.
- **Cata-ventos** (`CATAVENTOS`) de papel, somem em `jogo.cataventos.has(i)`. **Argolas** (`ARGOLAS`) de luz fina, só depois da cozinha.
- **Cozinha** (`COZINHA`, `MOVEIS`, `JANELA`, `RELOGIO`, `ENGRENAGEM`): é a imagem da primeira metade. Tudo dez vezes maior, visto de dentro, com o avião a passar a um palmo. Cozinha de moleiro, vivida: tábuas gastas no chão, reboco com pedra à vista, traves no teto, azulejo pintado por trás da bancada. Na mesa: pão, queijo, faca, tigela, chávena, farinha espalhada, livro aberto. Na bancada: pia de pedra, frascos, colheres num pote, vasos de ervas. Fogão de ferro com brasa e panela; armário com louça; cestos e réstias de alho pendurados; cortina de renda na janela; relógio de cuco a andar; engrenagem-mãe de bronze com três encaixes que se preenchem com `jogo.trem.entregues` e que roda no fim. Rampas de livros, régua e palitos por baixo do `TRILHO` a segurá-lo (os carris são do Claude; não tapar 3,2 m acima dele). Cantos boleados e gasto visível: a esta escala nota-se tudo. As posições de `MOVEIS` são a física: não sair delas, salvo objetos em cima até 3 m.
- Até 90 chamadas e 700 mil triângulos fora, 60 chamadas e 900 mil dentro. Nada de caixas e cilindros lisos, brilho chapado, faixas soltas nem texturas esticadas (medir o UV em metros).

`jogo` pode vir `undefined` em `atualizar`: mostrar tudo no estado inicial.

## Regras
Comentários curtos, português do Brasil. Sem dependências novas. Não tocar em `vite.config.js`, `PLANO.md`, nas fases 1 a 3 nem em `plano.js`. Sorteio sempre com semente fixa. Dizer só o que foi mesmo testado.
