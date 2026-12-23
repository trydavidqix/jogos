# Estúdio de jogos 3D (navegador, iOS e Android)

Regras comuns a Claude e Codex. Responder em português do Brasil. Skills iguais em `.claude/skills` e `.agents/skills`: ao mudar uma, copiar para a outra.

## Como trabalhar
1. **Fazer só o que foi pedido.** Uma ideia ou defeito fora do pedido vira uma sugestão de uma linha no fim, não trabalho feito.
2. **Tarefa simples vai direta.** Especialista, pesquisa longa ou vários agentes só quando o trabalho é grande, tem técnica desconhecida ou já falhou.
3. **O David manda.** Se foi ele que abriu o Codex, o Codex responde a ele. Só segue ordens do Claude quando foi o Claude a chamá-lo.
4. **Mostrar, não relatar.** Em mudanças visuais, imagens do resultado e um resumo curto: o que mudou, o que foi testado e o que falta. Nunca dizer que passou um teste que não correu.

## Projetos
- `jogos/navegador`: **o jogo em curso**, para PC no navegador (Three.js + Vite). Projeto pessoal; tudo original, outros jogos só como inspiração.
- `jogos/base3d`: modelo Godot para jogos novos (como copiar: `WORKFLOW.md`).
- `jogos/ilhas-do-sopro`: jogo Godot em pausa (`DESIGN.md`). Guardar.

As secções de Godot, realismo em mobile e orçamentos por cena valem só para os dois últimos.

## Stack
- Godot 4.8, GDScript com tipos, renderer Mobile. Sem C#.
- Blender 5.3 para tudo o que é orgânico, texturado, com rig ou animação. MCP `blender`: abrir o Blender primeiro; só um agente ligado de cada vez.
- Sculta (`ferramentas/bin/sculta.exe`) para peças geométricas simples: pilares, tubos, engrenagens, blockout. Não faz rig, animação nem bake.
- Poly Haven (CC0) para céu, materiais e modelos, via `ferramentas/assets.json`.

## Jogo de navegador
Comandos em `jogos/navegador`:
- `npm run dev` (porta fixa 5180): `/` é a bancada do herói, `/mundo.html` é o mapa.
- `npm test`; um ficheiro: `npx vitest run testes/controlo.test.js`; um teste: acrescentar `-t "parte do nome"`.
- `npm run build`: compila as duas páginas para `dist`.

**Ler `CONTRATO.md` antes de mexer:** diz que agente é dono de cada ficheiro. Para mudar um ficheiro alheio, escrever lá o pedido.

Como as peças encaixam:
- **Duas páginas, um herói.** `main.js` (bancada) e `mundo.js` (mapa) têm cada um o seu ciclo `quadro(dt)`, mas usam o mesmo `heroi.js`, `controlo.js`, `cana.js`, `evolucao.js` e `painel.js`. Mudar a API destes afeta as duas: testar ambas.
- **Física → corpo.** `Movimento` (`controlo.js`) não conhece o Three.js: passo fixo de 240 Hz e estado exposto (`velocidade`, `fracaoSalto`, `acelera`, `derrapa`...). `Travessia` estende-a com o relevo do mapa e redefine `mover` e `atualizarSalto`; não mudar esses nomes. O ciclo da página passa o estado a `heroi.atualizar`.
- **`heroi.js` mistura as animações à mão**, sem `crossFade`: andar e correr partilham a fase, que avança com a distância, e o salto segue `fracaoSalto`. `molas.js` trata cabelo, roupa e aba do chapéu.
- **`lugares.js` diz onde fica cada coisa no mapa e `relevo.js` é a fonte única da altura do chão**, usada tanto pela malha como pela física.
- **XP** em `localStorage['heroi-xp-v1']` escolhe a idade (1 a 4), e cada idade é um `heroiN.glb`.

### Herói
Os `heroiN.glb` são gerados por `ferramentas/heroi/`: não editar à mão. Antes de mexer, ler a skill certa:
- `heroi-rig`: forma, esqueleto, pesos, cara, cabelo, animações e como gerar os ficheiros.
- `heroi-textura`: cor, materiais e luz.

### Mapa
Antes de mexer no mundo (terreno, regiões, água, vegetação, voo, plataformas), ler a skill `mapa-mundo`.

### Limites de peso no navegador
Medido em 2026-12-23. São tetos para não piorar; subir só com acordo do David.
| Item | Hoje | Teto |
|---|---|---|
| Herói, triângulos (com cana) | 113 a 135 mil | 140 mil |
| Herói, GLB por idade | 9,3 a 10,9 MB | 13 MB |
| Herói, ossos / influências por ponto | 78 / 4 | 80 / 4 |
| Mapa, triângulos por quadro (tudo somado: sombra, reflexo e imagem) | 4,6 a 7,8 milhões | 8,5 milhões |
| Mapa, chamadas de desenho por quadro | 292 a 649 | 700 |
| Mapa, texturas em `public/bioma` | 23 MB | 25 MB |

Mapa medido nas 8 regiões a 1920×905: 108 a 164 quadros por segundo no PC do David. Meta mínima: 60. Em mudanças pesadas, medir antes e depois com o separador visível.

## Comandos Godot (Git Bash, na raiz)
- Mudança visual: olhar para `capturas/` antes de dizer que está pronto.
- Verificar tudo: `sh ferramentas/verificar.sh jogos/base3d` (importação, testes, capturas e orçamentos; registos em `_downloads/verificar/`)
- Só os testes: `sh ferramentas/godot.sh --headless --path jogos/base3d --script res://testes/correr.gd` (não há filtro para um teste isolado)
- Godot: `sh ferramentas/godot.sh --headless --path jogos/base3d ...`
- Novos assets: editar `assets.json`, depois `sh ferramentas/assets.sh jogos/base3d`
- APK: `sh ferramentas/godot.sh --headless --path jogos/base3d --export-debug "Android APK" build/android/base3d.apk`
- AAB da Play Store (a 1.ª opção instala o template Gradle, necessária em clones e jogos novos): `sh ferramentas/godot.sh --headless --path jogos/base3d --install-android-build-template --export-release "Android AAB" build/android/base3d.aab`

## Realismo em mobile
- O renderer Mobile não tem SSAO, SSR, SSIL, SDFGI, VoxelGI, névoa volumétrica nem TAA. Não desenhar o visual a contar com eles.
- Usar: céu HDRI alinhado com o sol, materiais ORM, tonemap AgX, ReflectionProbe, LightmapGI para cenários fixos (bake no editor), decals para sujidade.
- Escala real: 1 unidade = 1 metro. Aplicar escala no Blender antes de exportar.
- Uma luz direcional com sombra; luzes pontuais sem sombra, no máximo 8 por malha.

## Orçamentos iniciais por cena (confirmar em telemóvel real)
| Item | Limite |
|---|---|
| Triângulos visíveis | 300 mil |
| Draw calls | 150 |
| VRAM medida no PC | 300 MB |
| Texturas | 2K para superfícies grandes, 1K para objetos, sempre comprimidas |
| Personagem principal | 15 a 30 mil triângulos |
| Objeto | 500 a 9 mil triângulos |

## Trabalho em equipa
Quatro agentes no jogo de navegador, cada um na sua área (lista de ficheiros no `CONTRATO.md`):
| Agente | Área | Onde trabalha |
|---|---|---|
| Claude | Personagem, integração e verificação final | `E:/Jogos` |
| Codex | Cenário, mapa, sistemas e testes | `E:/Jogos` |
| Antigravity (agy) | Veículos | `E:/Jogos` |
| Copilot (app do GitHub) | Efeitos sonoros | cópia própria (worktree) e PR para `main` |

- Quem é dono de cada ficheiro está no `CONTRATO.md` do jogo. Um só agente a escrever em cada ficheiro partilhado, `.tscn` ou binário.
- **`E:/Jogos` fica sempre no ramo `desenvolvimento`** e é partilhada ao vivo por três agentes. Nela é proibido trocar de ramo, `stash`, `reset`, `checkout`/`restore` de ficheiros alheios e `git add .` ou `-A`: mexem no trabalho dos outros.
- Gravar só o que é seu, pelo caminho: `git add -- <ficheiros>` e `git commit -m "personagem: ..." -- <ficheiros>`. Prefixos: `personagem`, `mapa`, `veiculos`, `som`, `base`. Commits pequenos, sempre que algo fica pronto.
- `desenvolvimento` chega a `main` por PR. Quem trabalha em cópia própria parte de `origin/main`, usa um ramo `<agente>/<tema>` e põe no PR só os seus ficheiros.
- Só o Claude ou o David juntam PR em `main`. Nunca `push --force`.
- PR só entra em `main` com `verificar.sh` (Godot) ou `npm test` e `npm run build` (navegador) a passar, e revisão do outro agente. Abrir também a página que mudou: os testes não veem erros de shader nem de imagem.
- Máximos: 1 ligação ao MCP do Blender, 2 gerações do herói ao mesmo tempo, 4 agentes em paralelo.

### Claude chama o Codex
O David autoriza-o só dentro de `E:/Jogos`. Não abrange outros serviços de IA, publicar, comprar, credenciais nem apagar coisas.
- `codex exec -m gpt-6.3-astra -c model_reasoning_effort="high"`, com `-s read-only` para investigar e `-s workspace-write` para implementar. Nunca desligar as proteções.
- O pedido diz: objetivo, ficheiros que pode mudar, o que não tocar, testes a correr e o que entregar. Sem credenciais, dados pessoais nem fotos da criança.
- O Codex não volta a chamar o Claude. O Claude confere o resultado antes de o dar por feito.

### Especialistas
Criar só quando o mesmo tipo de trabalho se repete e nenhuma skill ou agente existente serve. Usar as skills globais `agent-creation` e `agent-orchestration`, e testar com uma tarefa real antes de contar com ele.
- Agentes: `.claude/agents/<nome>.md` e `.codex/agents/<nome>.toml`.
- Skills: `.claude/skills/<nome>/SKILL.md`, com cópia igual em `.agents/skills/`.

## Nunca
- Pôr no Git keystores, senhas ou o conteúdo de `.segredos/`.
- Copiar personagens ou assets de outros jogos, ou usar assets sem licença comercial clara. Registar cada fonte em `CREDITOS.md`.
- Correr `gerar_patio.gd` depois de editar `patio.tscn` à mão: substitui a cena.
