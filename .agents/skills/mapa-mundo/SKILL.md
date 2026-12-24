---
name: mapa-mundo
description: Mapa 3D do jogo de navegador (jogos/navegador, mundo.html, Mar de Âmbar). Usar ao criar ou melhorar ilhas, montanhas, cavernas, cachoeiras, água, relva, árvores, luz, pontes, plataformas, segredos ou voo, e ao procurar lentidão no mapa.
---

# Mapa do mundo

Dono dos ficheiros: ver `jogos/navegador/CONTRATO.md`. O herói é de outro agente: se ele causar um erro no mapa, escrever o pedido no contrato, não corrigir `heroi.js`.

## Onde está cada coisa (`src/`)
| Ficheiro | Faz |
|---|---|
| `mapa/lugares.js` | **Onde fica tudo:** ilhas, costa, montanhas, construções, grutas, pistas de salto, partidas, nomes e dicas |
| `mapa/relevo.js` | Altura do chão, trilhas e pontes, calculadas a partir do `lugares.js`. Sem Three.js. |
| `sistemas/travessia.js`, `sistemas/asa.js` | Física a pé e em voo sobre o relevo |
| `mapa/arquipelago.js` | Junta o mundo: casas, pontes, cristais, segredos e lotes de peças repetidas |
| `mapa/geologia.js` | Montanhas, paredões, pedras e o interior das grutas |
| `mapa/paisagem.js`, `visual/reflexo.js`, `mapa/cascatas.js` | Céu, mar, névoa e malha do chão; reflexo na água; quedas de água |
| `mapa/campina.js`, `mapa/vegetacao.js`, `mapa/arvores.js`, `mapa/brisa.js` | Relva, plantas, árvores, flores e bandeiras |
| `visual/materiais.js`, `visual/optica.js` | Texturas e luz filtrada; desfoque e raios de sol |
| `sistemas/camera.js`, `sistemas/vista.js` | Câmara a pé, em voo e longe das rochas; vista de cima (M) |
| `sistemas/pesca.js`, `sistemas/textos.js`, `visual/luz.js`, `sistemas/ritmo.js` | Regras da pesca; textos no ecrã; sol e sombra; ciclo, medidas e resolução automática |
| `mundo.js` | Liga as peças, escolhe os gestos do herói e corre `quadro(dt)` |

## Regras da arquitetura
- **O chão vem só do `relevo.js`.** Malha, física, relva e pedras consultam `terreno` e `piso`. Uma altura calculada noutro sítio faz o herói flutuar ou afundar.
- **As posições vivem no `lugares.js`.** Lugar novo entra lá e os outros ficheiros importam-no. Ainda têm posições próprias, a conferir ao mover grutas, quedas ou pistas: as rochas em `geologia.js`, as quedas em `arquipelago.js`, as zonas sem plantas em `vegetacao.js`, as bandeiras em `brisa.js` e os taludes em `relevo.js` (`amostra`) e `apoio`.
- **Peças repetidas entram pelos lotes** (`por(...)` em `arquipelago.js`), não como malhas soltas: cada malha solta custa chamadas na sombra, no reflexo e na imagem.
- Um sistema novo nasce no seu ficheiro e `mundo.js` só o chama.
- Texturas novas: 1K por omissão, 2K só para paredões vistos de perto. Registar em `CREDITOS.md`.

## Desenho do mundo
- Cada região precisa de um marco visível de longe, um caminho claro, um desvio secreto e uma razão para lá ir.
- Desafios de salto: ensinar com um salto fácil, depois variar, depois juntar. Cair devolve à margem, sem castigo longo.
- Medir os saltos com a física real (`travessia.js`), nas 4 idades: cada uma anda a velocidade diferente.
- Variar alturas, silhuetas e larguras. Evitar simetria entre os dois lados do mapa: hoje muita coisa é espelhada com `s = -1, 1`.

## Ordem de trabalho
1. Abrir a região: `/mundo.html?regiao=vale`. Nomes: `prado, praia, vale, cachoeira, clareira, bosque, jardim, moinho, enseada`. `&mapa` mostra tudo de cima; H esconde os textos.
2. Guardar uma imagem de antes, mudar uma coisa, comparar do mesmo sítio.
3. Fechar cada tarefa por inteiro: imagem, testes e resumo. Se algo travar a meio, dizer o que ficou por ver.

## Medir
- `&desempenho` põe no título os quadros por segundo, as chamadas e os triângulos. `&leve` desliga o desfoque e o reflexo.
- **Só com o separador visível e à frente.** Escondido marca perto de 1 quadro por segundo mesmo com a cena vazia: não é defeito do mapa.
- Abaixo de 38 quadros por segundo o jogo baixa a resolução sozinho. Conferir que o último número do título não desceu.
- Limites no `AGENTS.md`.

## Conferir
- `npm test` e `npm run build`.
- As regiões tocadas e as vizinhas, sem erros na consola.
- Atravessar a pé, saltar, cair à água, voar e pousar na zona mudada.
- Pescar continua a funcionar na praia.
- Testar em janela anónima ou repor `localStorage['heroi-xp-v1']` no fim.
