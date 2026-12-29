# Estúdio de jogos 3D para navegador

Só navegador de PC, por agora: não criar nada para iOS nem Android. Exceção: o Grok faz iPhone e iPad da Bússola das Marés, no ramo `grok-ios` (`GROK.md`). Regras comuns a Claude, Codex e Antigravity. Responder em português do Brasil. Skills iguais em `.claude/skills` e `.agents/skills`: ao mudar uma, copiar para a outra.

## Como trabalhar
1. **Fazer só o que foi pedido.** Uma ideia ou defeito fora do pedido vira uma sugestão de uma linha no fim, não trabalho feito.
2. **Tarefa simples vai direta.** Especialista, pesquisa longa ou vários agentes só quando o trabalho é grande, tem técnica desconhecida ou já falhou.
3. **O David manda.** Se foi ele que abriu o Codex, o Codex responde a ele. Só segue ordens do Claude quando foi o Claude a chamá-lo.
4. **Mostrar, não relatar.** Em mudanças visuais, imagens do resultado e um resumo curto: o que mudou, o que foi testado e o que falta. Nunca dizer que passou um teste que não correu.
5. **"Pronto" tem prova, "aprovado" só o David diz.** Antes de lhe mostrar: abrir a foto grande e de perto, procurar o defeito, comparar com a versão anterior. Teste com modelo emprestado conta como "falta o modelo". Ver o defeito e entregar na mesma é o pior erro.
6. **Bússola, tudo no Colab:** Godot, Blender, testes e fotos correm na fila da nuvem, nunca no PC do David. No PC só o jogo aberto para ele. Depois de mexer em cenário, colisão ou água, correr `testes/auditoria.gd` em cada lugar (vila, quarto, farol, torre, cidade) e olhar o lugar no modo dev (`mundo/dev.tscn`). Medidas: menino 1,25 m, mesa até 0,76, assento até 0,45, porta até 2,15.
7. **Bússola, como se entrega** (lições de 2026-12-28): os critérios ficam escritos antes de começar (`ACEITE.txt`) e só eles decidem; o defeito apontado é um exemplo, conserta-se a causa e prova-se em casos ao acaso com semente escrita; a primeira revisão lista tudo de uma vez; a peça que passa entra sem esperar pelas outras; prova-se sobre a base atual, com os ficheiros que vão ser entregues.
7. **Falhou duas vezes do mesmo jeito:** trocar de método ou ferramenta.

## Projetos
- `jogos/bussola`: **o jogo atual** desde 2026-12-26, "Bússola das Marés" (Godot 4.8; PC, Android e iPhone). Ler o `README.md` dele. Ramo `bussola-das-mares`, pedido pelo David além dos cinco. O roteiro e o nome do protagonista são privados: nunca no Git.
- `jogos/navegador`: parado desde 2026-12-26, guardar, para PC no navegador (Three.js + Vite). Projeto pessoal; tudo original, outros jogos só como inspiração.
- `jogos/base3d`: modelo Godot, em pausa. Guardar.
- `jogos/ilhas-do-sopro`: jogo Godot em pausa (`DESIGN.md`). Guardar.

A secção de Godot (mais abaixo) vale só para `base3d` e `ilhas-do-sopro`; a Bússola segue a regra 6 e a 7.

## Stack
- Three.js + Vite, JavaScript em módulos ES.
- Godot 4.8 com GDScript na Bússola e nos dois projetos Godot em pausa.
- Blender 5.3 para tudo o que é orgânico, texturado, com rig ou animação. MCP `blender`: abrir o Blender primeiro; só um agente ligado de cada vez.
- Sculta (`ferramentas/bin/sculta.exe`) para peças geométricas simples: pilares, tubos, engrenagens, blockout. Não faz rig, animação nem bake.
- Poly Haven (CC0) para céu, materiais e modelos, via `ferramentas/assets.json`.

## Jogo de navegador
Comandos em `jogos/navegador`:
- `npm ci` uma vez em cada pasta nova.
- `npm run dev`: `/` é a bancada do herói, `/mundo.html` é o mapa, `/veiculos.html` são os veículos. A porta depende da pasta: `E:/Jogos` 5180, claude 5181, codex 5182, antigravity 5184.
- `npm test`; um ficheiro: `npx vitest run testes/controlo.test.js`; um teste: acrescentar `-t "parte do nome"`.
- `npm run build`: compila as duas páginas para `dist`.

**Ler `CONTRATO.md` antes de mexer:** diz que agente é dono de cada ficheiro. Para mudar um ficheiro alheio, escrever lá o pedido.

Pastas de `src/` e `public/`: tabela no `CONTRATO.md`. Ficheiro novo entra na pasta do seu assunto.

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
| Mapa, texturas em `public/mapa/materiais` | 23 MB | 25 MB |

Mapa medido nas 8 regiões a 1920×905: 108 a 164 quadros por segundo no PC do David. Meta mínima: 60. Em mudanças pesadas, medir antes e depois com o separador visível.

## Godot (projetos em pausa; Git Bash, na raiz)
- Verificar tudo: `sh ferramentas/verificar.sh jogos/base3d` (importação, testes, capturas e orçamentos; registos em `_downloads/verificar/`)
- Só os testes: `sh ferramentas/godot.sh --headless --path jogos/base3d --script res://testes/correr.gd`

## Trabalho em equipa
Três agentes no jogo de navegador, cada um na sua área (lista de ficheiros no `CONTRATO.md`):
| Agente | Área | Ramo | Pasta | Prefixo do commit |
|---|---|---|---|---|
| Claude | Personagem, integração e verificação final | `claude` | `E:/Jogos/_agentes/claude` | `personagem` |
| Codex | Cenário, mapa, sistemas, testes e efeitos sonoros (som desde 2026-12-24) | `codex` | `E:/Jogos/_agentes/codex` | `mapa` |
| Antigravity (agy) | Veículos | `antigravity` | `E:/Jogos/_agentes/antigravity` | `veiculos` |

- **Ramos fixos: `main`, um por agente, `bussola-das-mares` (o jogo atual, Godot) e `grok-ios`.** Não criar outros. `E:/Jogos` fica em `main`, para o David jogar a versão junta: ninguém edita lá.
- Cada agente trabalha só na sua pasta, no seu ramo e nos seus ficheiros (`CONTRATO.md`). Não trocar de ramo, não entrar na pasta de outro e não usar `git stash` (é partilhado por todas as pastas).
- Antes de começar: `git fetch` e `git merge origin/main`. Commits pequenos, sempre que algo fica pronto, e `git push origin <ramo>`.
- Entregar: PR do ramo para `main` com `npm test` e `npm run build` a passar. Abrir também a página que mudou: os testes não veem erros de shader nem de imagem.
- Só o Claude ou o David juntam PR em `main`, com "Create a merge commit", sem apagar o ramo. Nunca `push --force`.
- `_downloads/` (fontes do herói e intermédios) existe só em `E:/Jogos/_downloads` e não vai para o Git.
- Máximos: 1 ligação ao MCP do Blender, 2 gerações do herói ao mesmo tempo, 4 agentes em paralelo.

### Claude fala com o Codex e o Antigravity
O David autoriza os dois só dentro de `E:/Jogos`. Não abrange outros serviços de IA, publicar, comprar, credenciais nem apagar coisas.
- `bash ferramentas/falar.sh codex|agy "mensagem"`: só lê e responde. Continua a última conversa; `--nova` começa outra.
- Com `--editar` muda ficheiros na pasta dele, sem commit nem push: o Claude confere, testa e guarda no ramo desse agente. Nunca desligar as proteções.
- O Codex usa `gpt-6.3-astra` em esforço `high` (`ESFORCO=` muda). Não o chamar enquanto o David o tiver aberto na mesma pasta.
- O pedido diz: objetivo, ficheiros que pode mudar, o que não tocar, testes a correr e o que entregar. Sem credenciais, dados pessoais nem fotos da criança.
- Eles não voltam a chamar o Claude nem outros agentes. O Claude confere o resultado antes de o dar por feito.

### Especialistas
Criar só quando o mesmo tipo de trabalho se repete e nenhuma skill ou agente existente serve. Usar as skills globais `agent-creation` e `agent-orchestration`, e testar com uma tarefa real antes de contar com ele.
- Agentes: `.claude/agents/<nome>.md` e `.codex/agents/<nome>.toml`.
- Skills: `.claude/skills/<nome>/SKILL.md`, com cópia igual em `.agents/skills/`.

## Nunca
- Pôr no Git keystores, senhas ou o conteúdo de `.segredos/`.
- Copiar personagens ou assets de outros jogos, ou usar assets sem licença comercial clara. Registar cada fonte em `CREDITOS.md`.
- Correr `gerar_patio.gd` depois de editar `patio.tscn` à mão: substitui a cena.
