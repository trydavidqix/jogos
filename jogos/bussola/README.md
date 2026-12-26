# Bússola das Marés

Aventura marítima 3D em terceira pessoa, original, para PC (Steam), Android e iPhone. Sem multijogador.

## Base
- Godot 4.8, GDScript. Forward+ no PC e renderizador Mobile no celular (definido em `project.godot`).
- Blender 5.3 para personagens e peças, exportados em GLB.
- Android gera-se no Windows. iPhone precisa de um Mac com Xcode.

## Estilo
Cel shading suave no espírito das grandes aventuras de mundo aberto, com identidade própria: nada copiado de outros jogos.
- Uma só luz para tudo: `arte/shaders/toon.gdshaderinc` (dois tons de borda macia, sombra azulada, contorno de luz).
- Cor chapada e pintada, sem fotografia nem textura realista. Detalhe na silhueta, não na superfície.
- Vento visível na erva, neblina azul ao longe, mar com faixas de espuma.

## Ordem de produção
1. **Dupla**: o menino e o mico, parados e andando na praia de teste.
2. **Movimento**: andar, correr, saltar, escalar, planar, nadar, barco.
3. **Vila**: casa, taverna, forja e porto.
4. **Prólogo jogável** de 10 minutos, do acordar à partida de barco. É a primeira versão para mostrar.
5. Resto do elenco e ato 1. Os atos 2 a 4 só depois de o prólogo estar aprovado.

## Metas
| | PC | Celular |
|---|---|---|
| Quadros por segundo | 60 | 30 no médio, 60 no bom |
| Triângulos por quadro | 2 milhões | 500 mil |
| Personagem principal | 40 mil | 15 mil |

São metas de partida: no celular ainda nada foi medido.

## Comandos (na raiz do repositório)
- Abrir: `sh ferramentas/godot.sh --path jogos/bussola`
- Fotos do estilo: `sh ferramentas/godot.sh --path jogos/bussola --script res://testes/foto.gd -- <pasta>`
- Quadros por segundo: `sh ferramentas/godot.sh --path jogos/bussola --script res://testes/ritmo.gd`

## Quem faz o quê
Codex: desenho dos personagens e cenários. Antigravity: movimento, câmera e sistemas. Claude: estilo, modelos 3D, integração e verificação.
O roteiro é privado e não entra no repositório.
