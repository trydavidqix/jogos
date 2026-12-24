# Fase 3 no nível das fases 1 e 2 (`fase3.html`)
O David aprovou as fases 1 e 2. Mesmo nível de imagem e acabamento, agora debaixo de água. Tudo original, CC0 ou já creditado no repositório; nada é copiado de outros jogos. As fases 1 e 2 não mudam de aspeto nem de comportamento.

**Catedral de Nácar → Fenda das Medusas → Santuário da Guardiã** (P4, P5 e P6 da `HISTORIA.md`), 5 a 7 minutos. A raposa espera lá em cima.
1. Recife ao sol: descer a nadar até à nave de arcos de nácar.
2. Concha gigante que abre e fecha: tocar a pérola de nácar quando está aberta.
3. Fenda: passar entre medusas que sobem e descem, com correntes que ajudam, até à pérola de fogo.
4. As duas pérolas abrem o portão do templo. Lá dentro há ar: sai-se da água por uma rampa.
5. **Brincadeira nova:** F pega na mangueira da bomba de bronze. Segurar o rato ou F lança um jato que lava o lodo de três mosaicos. O desenho limpo conta a história.
6. Com os três limpos, a raia acorda no tanque. No altar, F três vezes quando o anel passa na faixa dourada, em voltas separadas. Fim.

Cor: azul-turquesa com sol a entrar em feixes no recife; violeta e ciano na fenda, medusas a brilhar; ouro quente e bronze na sala seca.

`plano.js` é a fonte única das posições e da altura do chão. **Só o Claude muda.** Se algo não der para jogar, pedir.

| Quem | Ficheiros |
|---|---|
| Claude | `fase3.html`, `src/fase3/{plano,pagina,luz3,fundo3}.js` (luz, cáusticas, chão, corais, algas, cardumes), `src/fase1/*`, `src/fase2/*`, integração e prova final |
| Codex | `src/fase3/{jogo,hud,agua,lavar}.js`, `testes/fase3.test.js` e os sons novos |
| Antigravity | `src/fase3/lugares.js` e `src/fase3/lugares/*.js` |

## Codex
```js
// jogo.js, sem Three.js nem DOM
export class JogoFase3 { constructor({ colisores = [], andar, correr }) }
// Interface das fases 1 e 2: mov, passo(dt, entrada, az), modo, objetivo, eventos, ouvir(fn), feitos, terminada, tempo, reiniciar()
// entrada: a de sempre + agir (F ou rato, contínuo), subir (Espaço, contínuo), descer (Q, contínuo), mira: { x, y, z, dx, dy, dz } (raio da câmera, só para o jato)
// modo: 'nadar' | 'pe' | 'jato' | 'altar'
// mov.nadando: booleano ; mov.vy vale também a nadar ; mov.inclina: subida ou descida do corpo em radianos
// concha: 0..1 ; portao: 0..1 ; miudas: Set ; perolas: Set('nacar','fogo') ; medusas: [{ y, toque: 0..1 }]
// jato: null | { ax, ay, az, bx, by, bz, mosaico: indice ou -1, u, v } ; limpeza: [0..1, 0..1, 0..1]
// altar: { ativo, angulo: 0..2PI, faixa: [a, b], voltas: 0..3 }
// eventos: inicio, nacar, medusa{indice}, fogo, portao, ar, agua, bomba, mosaico{indice}, raia, pulso{certo,indice}, miuda{indice}, voltar, fim
```
- **Nado:** W segue a direção horizontal da câmera, Espaço sobe, Q desce, Shift dá um impulso. Inércia macia, para bem quando se larga, 3 a 4 m/s. Um leve empurrão vertical ajuda na direção do objetivo quando só se usa WASD. Sem ar a acabar e sem dano. O chão e as paredes vêm de `altura`; o teto é `TETO_NADO` no mar e a superfície dentro da sala. Teto da fenda: não sobe acima de `FENDA.topo - 1`, para ninguém saltar a fenda por cima, mas sem parede invisível brusca.
- **Entrar e sair da água na sala:** ao passar o portão nada-se até à rampa; com pé e cabeça fora, passa a `pe`. Voltar à água volta a nadar. Sem saltos nem tremor na passagem.
- Portão fechado é sólido. Ninguém fica preso; R volta ao último ponto seguro.
- **Jato:** com a mangueira anda-se devagar. O raio vem de `entrada.mira`; `lavar.js` recebe onde bate. Mosaico conta como limpo aos 88% e o resto limpa sozinho com brilho. Perdoar a mira: pincel largo. Cada mosaico deve levar 12 a 20 s.
- **Altar:** a faixa dourada tem 70 graus, uma volta a cada 3,2 s. Errar não tira pontos. Três acertos em voltas separadas. Não pode bastar segurar ou martelar F.
- `lavar.js`: `criarLavar(T) -> { grupo, atualizar(t, dt, jogo, camera) }`. Três mosaicos desenhados em código com pastilhas de vidro, pedra e ouro (os temas estão em `MOSAICOS`; sem mostrar que foi a raposa a salvar o menino, porque isso só se descobre no fim do jogo), a camada de lodo com relevo que sai por uma máscara, água a escorrer pela parede, jato com espessura, respingos e névoa. É a estrela da fase: tem de dar gosto. Exportar também a regra da máscara sem DOM para o jogo e os testes.
- `agua.js`: `criarAgua(T, { sol, corSol }) -> { grupo, atualizar(t, camera) }`: superfície do mar vista de baixo (janela de luz, ondas) e a água da sala, do portão e do tanque vista dos dois lados. Até 80 mil triângulos e 6 chamadas. A neblina vem dos chunks `fog` do three, que o Claude troca em `luz3.js`.
- `hud.js`: mesma linguagem das fases 1 e 2, textos da `HISTORIA.md` (P4 a P6). Teclas novas aparecem quando servem. Mostrar a limpeza de cada mosaico e o anel do altar. Sons ligados ali: nado, bolhas, pérola, medusa, portão, jato, mosaico limpo, raia.

## Antigravity
```js
// lugares.js
export function criarLugares(T, mats, pecas) // -> { grupo, colisores, luzes, atualizar(t, dt, jogo) }
```
Mesmos `mats`, `pecas`, colisores e luzes das fases 1 e 2. Reaproveitar `src/fase2/lugares/base2.js` importando (`BancoCor`, `envelhecer`, `brilhoVivo`...), sem o mudar.
- **Catedral** (`CATEDRAL`, `ARCOS`): seis pares de arcos altos como costelas de concha, nácar com brilho que muda de cor conforme o ângulo, estrias, bordas gastas, cracas, esponjas e corais agarrados ao pé. Os dois últimos partidos, com pedaços no chão. Rosácea de madrepérola ao fundo. Corredor livre: |x| < 6.
- **Concha** (`CONCHA`): duas valvas com nervuras, manto ondulado com pintas, pérola dentro. Abre com `jogo.concha`; a pérola some com `perolas.has('nacar')`.
- **Medusas** (`MEDUSAS`): sino transparente que pulsa, órgãos a brilhar, braços de renda e tentáculos longos que seguem atrás do movimento. Violeta, ciano e rosa. Altura de `jogo.medusas[i].y`; brilham mais com `toque`. É a imagem da fase: têm de ser lindas.
- **Pérola de fogo** (`PEROLA_FOGO`): num ninho de coral negro e âmbar.
- **Fachada e portão** (`PORTAO`): templo de pedra clara gasta encaixado no recife, colunas, dois encaixes para as pérolas que acendem, portão de bronze em leque que abre com `jogo.portao`.
- **Sala** (`SALA`): paredes, cúpula por dentro com nervuras e um óculo por onde entra luz, colunas junto às paredes, piso de lajes com lodo nas juntas, passeios, rampa, borda do tanque. Só o lado de dentro: nada à frente da câmera, sem buracos. Deixar livres as paredes dos `MOSAICOS` (moldura de bronze em volta, sim; o desenho é do Codex).
- **Bomba e mangueira** (`BOMBA`): bomba de bronze com manivela, manómetro e mangueira enrolada; a mangueira liga a bomba à mão do menino em `modo === 'jato'` e o bico aponta para `jogo.jato`.
- **Altar e raia** (`ALTAR`, `TANQUE`): disco de pedra com anel, faixa dourada e ponteiro que segue `jogo.altar`. Carregar `/mapa/acervo/raia.glb` (já creditada), que nada em círculos no tanque depois dos três mosaicos e sobe a cada `voltas`.
- **Pérolas miúdas** (`MIUDAS`): bolha com uma pérola; somem em `jogo.miudas.has(i)`.
- Até 70 chamadas e 900 mil triângulos. Nada de caixas e cilindros lisos, brilho chapado, faixas soltas nem texturas esticadas: foram os defeitos corrigidos na fase 2.

`jogo` pode vir `undefined` em `atualizar`: mostrar tudo no estado inicial.

## Regras
Comentários curtos, português do Brasil. Sem dependências novas. Não tocar em `vite.config.js`, `PLANO.md`, nas fases 1 e 2 nem em `plano.js`. Sorteio sempre com semente fixa. Dizer só o que foi mesmo testado.
