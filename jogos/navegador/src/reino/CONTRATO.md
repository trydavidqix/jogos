# O Reino da ilha: contrato
Página `reino.html`, modo à parte de A Minha Ilha (que não muda). Vista de cima. O jogador junta recursos, chama ajudantes, abre cinco terras novas e ergue o Grande Farol. Sem dinheiro, sem relógio, sem derrota. O desafio é **pensar**: cada terra abre com uma adivinha e tem um segredo de encaixe, e só há dois poços e duas fogueiras por terra. Errar não custa nada: tudo se muda de lugar de graça e tirar devolve o custo todo.

| Quem | Ficheiros |
|---|---|
| Claude | `reino.html`, `src/reino/*` (menos os de baixo), `testes/reino.test.js` |
| Codex | `src/reino/regras.js`, `src/reino/sons.js`, `testes/reino-regras.test.js`, `testes/reino-sons.test.js`, `public/mapa/sons/reino-*.mp3` |
| Antigravity | `src/ilha/pecas/recursos.js`, `ajudantes.js`, `biomas.js`, `construcoes.js` |

## Mapa
Mesma grelha de `src/ilha/regras.js` (`N` 20, `CELULA` 2.4, célula `c = z * N + x`, rumos iguais); importar `N` e `CELULA` de lá. Seis terras de 6 × 6, em x e z de 1 a 18:

| | x 1–6 | x 7–12 | x 13–18 |
|---|---|---|---|
| z 1–6 | mar | `neve` | `cristal` |
| z 7–12 | `outono` | `prado` | `deserto` |
| z 13–18 | mar | `vulcao` | mar |

Célula de canto de uma terra que só toca mar dos dois lados é sempre mar. `prado` já vem aberto. `neve`, `outono` e `deserto` abrem em qualquer ordem que as adivinhas permitam; `vulcao` pede três terras abertas (contando o prado); `cristal` pede `neve` e `deserto`. O Grande Farol ocupa as 4 células do meio do prado (x e z 9–10), desde o início.

## Recursos e fontes
`RECURSOS = ['madeira','pedra','fruta','peixe','trigo','brasa','cristal']`. Prado: 4 fontes de madeira e 3 de pedra, sempre acordadas. Cada outra terra: 4 fontes da sua (`outono` fruta, `neve` peixe, `deserto` trigo, `vulcao` brasa, `cristal` cristal) mais 1 a 2 de madeira ou pedra acordadas e 3 a 5 enfeites que ocupam a célula. As 4 fontes da terra estão **adormecidas** até o segredo dela se cumprir em cada uma:

| Terra | A fonte acorda quando |
|---|---|
| `neve` | há uma fogueira a até 2 células (distância de rei) |
| `outono` | há um poço numa das 8 vizinhas e nenhuma cabana nem armazém nas 8 vizinhas |
| `deserto` | há um poço na mesma linha ou coluna, dentro da terra, sem nada entre os dois (caminho não conta) |
| `vulcao` | há um poço numa das 4 vizinhas e nenhuma fogueira a até 3 células |
| `cristal` | há uma fogueira na mesma linha e outra na mesma coluna, dentro da terra, sem nada entre elas e a fonte |

A disposição vem da semente e **tem sempre solução** com 2 poços e 2 fogueiras por terra que acorde as 4 fontes ao mesmo tempo, deixando sítio para 1 armazém e 2 cabanas a que se chega a pé. Gerar já com a solução plantada. Não pode ser óbvia: no máximo 12% das colocações possíveis resolvem tudo (medir por força bruta; no `outono` e `vulcao` só com poços). Provar em 40 sementes.
Uma fonte apanhada volta em 18 s. Fonte que volta a adormecer não se perde.

## Construções
`poco` 4 pedra; `fogueira` 4 madeira; `caminho` 1 pedra; `armazem` 6 madeira + 4 pedra; `cabana` 6 madeira + 2 pedra (a 3.ª e a 4.ª pedem também 4 fruta; da 5.ª em diante, 4 trigo e 4 peixe). Começa com 1 armazém e 1 cabana de lenhador no prado, 6 madeira e 4 pedra. Limites: 2 poços e 2 fogueiras por terra, 3 armazéns no prado e 2 nas outras, 8 cabanas ao todo. Nada em cima de fonte, enfeite ou outra construção. Recusar o que fechasse o acesso a uma construção, ajudante ou fonte: tudo tem de ficar ligado a pé.
Cada armazém guarda 15 de cada recurso; o total é partilhado. Tirar um armazém nunca deita fora o que já há, só não entra mais. Nunca se pode ficar preso: há sempre madeira e pedra no prado e apanhar à mão não depende de nada.

## Ajudantes
Uma cabana = um ajudante. Ofícios: `lenhador` madeira; `pedreiro` pedra, brasa, cristal; `agricultor` fruta, trigo; `pescador` peixe. Trocar de ofício é grátis. Cada um escolhe a fonte pronta mais perto que ainda ninguém escolheu (e cujo recurso ainda cabe), anda até uma vizinha dela, trabalha 3 s, leva 1 fardo ao armazém mais perto e volta a escolher. Sem trabalho, passeia perto da cabana e tem `motivo` (ex.: `cheio`, `sem-fonte`). Anda a 1,7 m/s; em caminho, ×1,8. Contorna fontes, enfeites e construções; não corta cantos; o caminho escolhido é o mais rápido, contando os caminhos. Entre passos fixos a posição é contínua, sem saltos, mesmo quando algo muda de lugar.

## Adivinhas das terras
Cada terra pede 2 tipos de recurso, 8 de cada (`vulcao` e `cristal`: 3 tipos, 10 de cada). Mostra-se a adivinha e o número de tipos, **não** os recursos. Errada: nada se gasta e diz-se quantos tipos estão certos. Só recursos que já se podem ter.
`outono`: madeira e pedra. `neve`: madeira e fruta. `deserto`: pedra e peixe. `vulcao`: trigo, fruta e peixe. `cristal`: brasa, madeira e trigo. (Se isto prender alguma ordem, corrigir e dizer-me.)
Texto para uma criança que lê bem, português do Brasil, até 110 letras, com imagens e sem dizer o nome do recurso. O mesmo para o segredo de cada terra: `segredo` (pista) e `dicas` com 3 níveis, a última quase a dizer a regra, nunca a célula.

## Melhorias
Seis pares, um por terra aberta. De cada par só uma está ligada; trocar é grátis depois de paga, e as duas do par custam o mesmo. São escolhas a sério, nunca uma sempre melhor:
`prado` passos (anda +35%) ou braços (carrega 2, anda −15%); `outono` pomar (fontes voltam em 11 s) ou colheita (apanhar à mão rende 3); `neve` porão (armazém +15) ou trenó (caminho ×2,6); `deserto` madrugar (trabalha em 1,5 s) ou mutirão (dois na mesma cabana, limite 6 cabanas); `vulcao` forja (construir custa metade) ou calor (fogueira alcança +1); `cristal` eco (1 em cada 4 fardos vale 2, contado, sem sorte) ou prisma (fontes de cristal dão 2). Se trocar uma melhoria quebrar um limite, recusar com motivo.

## O Grande Farol
Seis etapas, cada uma pede 3 recursos (6 a 14 de cada) e a etapa k só com k terras abertas. A 6.ª pede cristal. Ao fazer a 6.ª: evento `festa`, uma vez. O jogo continua livre.
Duração pretendida até ao fim: 30 a 45 minutos para quem pensa bem; provar com um jogador automático simples no teste (tempo de jogo entre 18 e 60 min) em 3 sementes.

## API (sem Three.js nem DOM)
```js
export const TERRAS = ['prado','outono','neve','deserto','vulcao','cristal'], RECURSOS, CONSTRUCOES, OFICIOS, MELHORIAS, ETAPAS
export const TEXTOS   // { terras: { [id]: { nome, adivinha, segredo, dicas:[3] } }, melhorias: { [id]: { nome, efeito } }, motivos }
export class Reino {
  constructor({ semente } = {})
  terra            // Uint8Array(N*N): 1 = chão de terra já aberta
  dono             // Int8Array(N*N): índice em TERRAS ou -1 (também das fechadas)
  abertas: Set ; versao         // versao sobe quando muda algo no mapa (não com os ajudantes nem com fontes a voltar)
  tem: { [recurso]: n } ; limite   // quanto cabe de cada um
  fontes: [{ c, recurso, acordada, pronta, volta 0..1 }]
  enfeites: [{ c, terra, qual }]                // qual 0..2
  construcoes: [{ id, tipo, c, oficio? }]       // id estável, também ao mudar de lugar
  ajudantes: [{ id, casa, oficio, x, z, rumo, anda 0..1, trabalha 0..1, carrega: recurso|null, contente 0..1, motivo }]  // metros; rumo em radianos
  farol                         // etapas feitas, 0..6
  pode(acao) -> { ok, motivo, celulas? } ; fazer(acao) -> igual
  custo(acao) -> { [recurso]: n }
  efeito(acao) -> { acorda:[c], adormece:[c] }  // sem mudar nada, para mostrar ao passar o rato
  alcance(tipo, c) -> [c]                       // células que um poço ou fogueira ali toca, pela regra da terra
  atualizar(dt)                 // passo fixo por dentro; dt grande é cortado; mesma entrada, mesmo resultado
  dica(terra) -> { nivel, texto }               // sobe um nível de cada vez que se pede
  objetivo() -> { tipo, texto, terra? }         // o passo útil seguinte, em uma frase, sem dar a solução
  eventos: [] ; limpar()        // 'apanhou','guardou','por','mudou','tirou','nao','acordou','adormeceu','cheio','errada','abriu','melhorou','etapa','festa','chegou' com { c, x, z, recurso... }
  estado() / repor(d) -> boolean                // JSON; valida tudo e não muda nada se vier estragado
}
```
Ações: `{tipo:'apanhar',c}`, `{tipo:'por',qual,c,oficio?}`, `{tipo:'mudar',de,c}`, `{tipo:'tirar',c}`, `{tipo:'oficio',c,oficio}`, `{tipo:'abrir',terra,recursos:[...]}`, `{tipo:'melhorar',id}`, `{tipo:'etapa'}`. `atualizar` com 8 ajudantes: menos de 0,5 ms por quadro em média.

## Peças (Antigravity)
As de `recursos.js`, `ajudantes.js` e `biomas.js`, mais `construcoes.js`: `criarConstrucao(T, tipo, variante) -> { partes: [{ geo, mat }], altura }` com `armazem`, `poco`, `cabana` (variante 0..3, um ofício cada), `caminho` (uma célula de pedras redondas, rasa, 3 variantes), `placa` (letreiro da terra fechada); e `criarFarol(T) -> { grupo, etapa(n), atualizar(t, dt, { noite, calmo }), desligar() }`, 4,4 × 4,4 m, que cresce em 6 etapas.

## Sons (Codex)
Mesma forma de `src/ilha/sons.js`. Um som por recurso apanhado, guardar no armazém, pôr, mudar, tirar, "não dá" macio, fonte a acordar (o mais bonito), adormecer, resposta errada, terra a abrir, melhoria, etapa do farol, festa. Ajudantes ao longe baixinho e com limite, nunca uma chuva de sons.

## Formatos
- OFICIOS = { lenhador: ['madeira'], pedreiro: ['pedra','brasa','cristal'], agricultor: [...], pescador: [...] }
- MELHORIAS = { prado: ['passos','bracos'], outono: ['pomar','colheita'], neve: ['porao','treno'], deserto: ['madrugar','mutirao'], vulcao: ['forja','calor'], cristal: ['eco','prisma'] }
- reino.pagas: Set de terras com o par pago; reino.ligadas: { [terra]: id }
- ETAPAS = [{ recurso: quantidade, ... } x 6]
- PEDIDOS = { [terra]: { tipos: 2 ou 3, cada: 8 ou 10 } } (sem dizer quais)
- fazer({tipo:'abrir'}) errada devolve { ok:false, motivo, certos: n }
- objetivo().tipo é um destes: 'juntar','cabana','abrir','acordar','melhorar','etapa','livre'
- evento 'por' traz { oque: tipo da construção }; 'apanhou'/'guardou' trazem { quem: id do ajudante ou null quando foi à mão, recurso, n }
