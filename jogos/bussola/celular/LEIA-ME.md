# Camada de toque

A pasta `celular/` liga alavanca, botões, avisos e o perfil leve só no celular. O PC, sem o argumento `toque` e sem iOS, não cria estes filhos.

Para levar a uma versão mais nova do jogo, conferir cada nome abaixo. O teste `res://testes/correr_toque_elos.gd` falha com o ficheiro e a linha se algum desaparecer.

## Botões (nomes na camada)

| Nome | Onde nasce | O que envia |
|---|---|---|
| `Pular` | `celular/toque.gd` linha 55 | ação `saltar` (`toque.gd` linha 783) |
| `Correr` | `celular/toque.gd` linha 55 | ação `correr` (`toque.gd` linha 783) |
| `Agir` | `celular/toque.gd` linha 55 | ação `agir` (`toque.gd` linha 783) |
| `Trocar` | `celular/toque.gd` linha 55 | ação `trocar` (`toque.gd` linha 783) |
| `Voltar` | `celular/toque.gd` linha 55 | tecla Escape (`toque.gd` linhas 774-776) |
| `Caderno` | `celular/toque.gd` linha 55 | tecla C (`toque.gd` linhas 779-781) |
| `PularCena` | `celular/toque.gd` linha 55 | tecla Escape na abertura (`toque.gd` linhas 770-772) |
| `DicaPular` | `celular/toque.gd` linha 58 | texto `Segure para pular` |
| `Alavanca` | `celular/toque.gd` linha 50 | eixos de andar |

## Ações e teclas de fora

| Nome | Ficheiro | Linha |
|---|---|---|
| `mover_esquerda` | `jogador/entradas.gd` | 39 |
| `mover_direita` | `jogador/entradas.gd` | 43 |
| `mover_frente` | `jogador/entradas.gd` | 47 |
| `mover_tras` | `jogador/entradas.gd` | 51 |
| `saltar` | `jogador/entradas.gd` | 55 |
| `correr` | `jogador/entradas.gd` | 58 |
| `agir` | `jogador/entradas.gd` | 61 |
| `trocar` | `dupla/dupla.gd` | 65 |
| tecla C do caderno | `pesca/pesca.gd` | 112 |
| `Entradas.garantir_acoes` | `jogador/entradas.gd` | 38 |

## Sinais de fora

A camada não liga estes sinais; o percurso da história usa-os. Se o nome mudar, o teste avisa.

| Sinal | Ficheiro | Linha |
|---|---|---|
| `cena_acabou` | `historia/abertura.gd` | 3 |
| `chegou_taverna` | `historia/abertura.gd` | 4 |
| `festa_feita` | `historia/abertura.gd` | 5 |
| `tem_peixe` | `historia/abertura.gd` | 6 |
| `saltou` | `jogador/jogador.gd` | 17 |
| `pousou` | `jogador/jogador.gd` | 18 |
| `mudou_estado` | `jogador/jogador.gd` | 19 |
| `camera_arrastada` | `jogador/entradas.gd` | 4 |

## Nós, grupos e campos de fora

| Nome | Ficheiro | Linha |
|---|---|---|
| autoload `Celular` | `project.godot` | 13 |
| grupo `entradas` | `jogador/entradas.gd` | 113 |
| grupo `jogador` | `mundo/vila/vila.gd` | 93 |
| nó `ControlesToque` | `jogador/entradas.gd` | 143 |
| `forcar_toque` | `jogador/entradas.gd` | 6 |
| `_arrasto_camera` | `jogador/entradas.gd` | 15 |
| `em_cena` | `historia/abertura.gd` | 21 |
| `pulou` | `historia/abertura.gd` | 22 |
| `vila` | `historia/abertura.gd` | 12 |
| `festa` | `historia/abertura.gd` | 27 |
| `Jogador.Estado.NADANDO` | `jogador/jogador.gd` | 13 |
| `Jogador.Estado.ESCALANDO` | `jogador/jogador.gd` | 14 |
| `Dupla.ativa` | `dupla/dupla.gd` | 12 |
| `Dupla.trocar` | `dupla/dupla.gd` | 135 |
| `pesca.lance` | `pesca/pesca.gd` | 11 |
| `pesca.aberto` | `pesca/pesca.gd` | 17 |
| `pesca.painel` | `pesca/pesca.gd` | 27 |
| `pesca.perto` | `pesca/pesca.gd` | 61 |
| `pesca.comecar` | `pesca/pesca.gd` | 66 |
| `barco.piloto` | `barco/barco.gd` | 60 |
| `barco.preso_a_bordo` | `barco/barco.gd` | 62 |
| `barco.embarcar` | `barco/barco.gd` | 123 |
| `pista()` | `festa/festa.gd` | 159 |

Uso na camada: `toque.gd` linhas 4, 97, 108, 120, 701, 753-754, 783; `avisos.gd` linhas 36, 41, 43; `celular.gd` linhas 8-15.
