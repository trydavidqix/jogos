# Virar bicho no mapa: contrato
No mapa aberto (`mundo.html`) o menino vira urso, raposa, golfinho ou falcão. O falcão faz o voo rasante: descer, passar rente ao mar e deixar rasto na água. Doze marcas escondidas (três por bicho) dão razão para usar cada corpo. Sem relógio, sem castigo, sem derrota. O desafio é **pensar que bicho serve ali**. Nada do que o mapa já tem muda: asa-delta (G), nado, armas, pesca e fases ficam iguais.

| Quem | Ficheiros |
|---|---|
| Claude | `src/mundo.js` (ligação), `src/formas/{corpos,voo,hud}.js`, `hud.css`, `testes/formas-mapa.test.js`, teclas, câmera, registo e catálogo de sons |
| Codex | `src/formas/regras.js`, `src/formas/lugares.js`, `src/formas/sons.js`, `testes/formas-{regras,lugares,sons}.test.js`, `public/mapa/sons/forma-*.mp3` |
| Antigravity | `src/formas/pecas.js`, `src/formas/rasto.js` |

Ninguém muda ficheiros existentes além destes. Falta alguma coisa fora da lista: escrever no resumo final.

## Trocar (tecla Tab, decidida pelo lugar)
- No chão: menino → urso → raposa → menino.
- Na água: menino → golfinho → menino. Sair da água devolve o menino.
- No ar (salto ou asa-delta): falcão. Pousar devolve o menino. No ar o falcão pode voltar a menino, que cai.
- Não troca no templo, nas fases, em veículo, a pescar, a mirar, no meio de um golpe nem dentro de gruta (falcão). Diz porquê numa frase curta.
- 0,33 s por troca. Tab durante a troca não conta.

## Marcas (`MARCAS`, 12)
| Bicho | O que se faz | Regra |
|---|---|---|
| urso | partir pedra rachada | `F` a menos de 1,6 m, como urso. Três patadas; outro corpo só ouve "é pesada demais" |
| raposa | cavar | Nada se vê. O faro (0 a 1) sobe ao chegar perto, a partir de 14 m; `F` a menos de 1,1 m, como raposa. Cavar no sítio errado não gasta nada e diz se está mais quente ou mais frio do que na tentativa anterior |
| golfinho | saltar por dentro de um arco de luz | arco fora da água, centro entre 0,7 e 1,2 m acima do mar, raio 0,85; conta ao atravessar o plano como golfinho fora da água |
| falcao | rasante | fila de 8 penas a 0,75 m do mar, 5 a 6 m entre elas; tem de se apanhar todas numa passada, sem subir acima de 3 m entre a primeira e a última. Falhar: as penas voltam ao fim de 1,5 s |

Lugares: fora das trilhas, das pontes, das provas, das pistas de salto, dos aros, das casas, da vigília, dos veículos e das margens de pesca; nunca a tapar uma passagem. Urso e raposa em chão firme e quase plano, a que se chega a pé. Golfinho com 1,5 m de fundo ou mais em 3 m para cada lado do arco. Falcão com a linha inteira sobre água livre, 3 m de folga para terra, rocha e pontes, dentro do limite do voo (`hypot(x,(z+27)*.94) < 50`). Provar com `relevo.js` e `lugares.js` do mapa.

Cada marca: `{id, forma, x, y, z, giro, adivinha, dicas:[3]}`; as do falcão têm também `penas:[{x,y,z}×8]`. A adivinha diz o lugar por imagens, até 110 letras, para uma criança que lê bem, sem dizer o nome do bicho nem o do lugar. A terceira dica quase diz onde é, sem coordenadas.

## Totens
Quatro, à volta do Porto das Velas (`TOTENS:[{forma,x,z,giro}]`), fora das passagens. Cada um tem três luzes que acendem com as marcas do seu bicho. Junto de um totem, `F` mostra a adivinha da próxima marca desse bicho; cada `F` seguinte dá a dica seguinte. As três marcas de um bicho dão-lhe a **pelagem dourada** (só visual). As doze: evento `festa`, uma vez.

## API de `regras.js` (sem Three.js nem DOM)
```js
export const FORMAS   // { urso:{nome,frase}, raposa, golfinho, falcao }
export const TEXTOS   // recusas por motivo e avisos
export {MARCAS, TOTENS} from './lugares.js'
export class Formas {
  constructor(dados = globalThis.localStorage)   // chave 'formas-mapa-v1'; aguenta dados estragados e armazenamento bloqueado
  forma                 // 'menino' | 'urso' | 'raposa' | 'golfinho' | 'falcao'
  troca                 // 0..1, 1 = pronta
  feitas                // Set de ids
  dourada(forma)        // três marcas feitas
  faro                  // 0..1, só raposa
  penas                 // { id, apanhadas:Set } da passada em curso, ou null
  golpes(id)            // 0..3 patadas já dadas
  perto                 // { tipo:'totem'|'pedra', forma, id? , dica } ou null
  trocar(estado)        // -> { ok, forma, motivo? }
  soltar()              // volta a menino sem perguntar (fases, templo, reposição)
  agir(estado)          // F -> { usou:boolean, eventos:[...] }
  passo(dt, estado)     // -> eventos
}
// estado = { x,y,z, noChao, nadando, voando, velocidade, galeria, gruta, ocupado }
// eventos = [{tipo, forma, id, n?, texto?}], tipo: 'virou','voltou','recusa','patada','partiu','cavou','quente','frio','achou','arco','pena','passada','falhou','marca','dourada','adivinha','festa'
```
`marca` sai sempre que uma marca nova se cumpre, uma vez por gravação. `passo` devolve o menino quando o corpo deixa de servir (golfinho no chão, falcão pousado, urso na água, raposa na água).

## API de `sons.js`
`criarSonsFormas(criar = url => new Audio(url)) -> { eventos(lista, volume), passo(dt, {forma, velocidade, rasante, faro}), definirPausa(b) }` e `SONS` com `{id, arquivo, nome, quando, volume}` para o catálogo. Originais, com o plugin de sons: virar, voltar, patada, partir, cavar, arco, pena (sobe de tom a cada pena), rasante em ciclo, marca, festa. Até 60 KB cada, 44,1 kHz, pico até −3 dB. Registar em `CREDITOS.md`.

## API de `pecas.js` (Three.js)
`criarPecas(cena, {MARCAS, TOTENS, altura(x,z)}) -> { atualizar(dt, tempo, formas, pos, longe) , desligar() }`
- pedra rachada: rachas brilham em âmbar conforme `golpes(id)`; ao partir, cacos caem e somem em 1,2 s, e fica uma pegada de luz no chão;
- monte de terra depois de cavado, com pegada de luz; antes, nada se vê;
- arco de luz e gotas sobre a água; feito, fica dourado e calmo;
- oito penas de luz por passada, com `InstancedMesh`; apanhadas somem com um brilho curto;
- totens de madeira pintada com a cabeça do bicho, três luzes, cor de cada bicho (urso 0xd98a3d, raposa 0xff7a3a, golfinho 0x46d3e6, falcao 0xffd25e).
Esculpido e redondo, estilo pintado do Mar de Âmbar, vértices com cor, nada de caixas à vista. No total: até 45 mil triângulos, 14 chamadas, sem luzes pontuais, sem criar objetos por quadro. O que está a mais de 45 m não se desenha.

## API de `rasto.js` (Three.js)
`criarRasto(cena) -> { atualizar(dt, {ativo, x, z, rumo, altura, velocidade}), desligar() }`. Rasto do rasante: sulco em V de espuma que abre e se desfaz em 1,6 s, gotas levantadas atrás das asas, mais fortes quanto mais baixo (`altura` 0,2 a 1,4). Serve também para o golfinho à superfície. Até 6 mil triângulos, 2 chamadas, um só buffer reaproveitado. Com `prefers-reduced-motion`, só o sulco.
