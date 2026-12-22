# Estúdio de jogos 3D (iOS e Android)

Regras comuns a Claude e Codex. Responder em português do Brasil. Skills iguais em `.claude/skills` e `.agents/skills`: ao mudar uma, copiar para a outra.

## Stack
- Godot 4.8, GDScript com tipos, renderer Mobile. Sem C#.
- Blender 5.3 para tudo o que é orgânico, texturado, com rig ou animação. MCP `blender`: abrir o Blender primeiro; só um agente ligado de cada vez.
- Sculta (`ferramentas/bin/sculta.exe`) para peças geométricas simples: pilares, tubos, engrenagens, blockout. Não faz rig, animação nem bake.
- Poly Haven (CC0) para céu, materiais e modelos, via `ferramentas/assets.json`.

## Comandos (Git Bash, na raiz)
- Verificar tudo: `sh ferramentas/verificar.sh jogos/base3d`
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
- Um ramo por agente (`claude/...`, `codex/...`). Nunca os dois no mesmo ficheiro.
- Cada `.tscn` tem um só dono de cada vez.
- Claude: arquitetura, cenas, arte, game feel, builds. Codex: sistemas isolados, testes, revisão.
- Só entra em `main` com `verificar.sh` a passar e revisão do outro agente.
- Mudança visual: olhar para `capturas/` antes de dizer que está pronto.

## Nunca
- Pôr no Git keystores, senhas ou o conteúdo de `.segredos/`.
- Usar assets sem licença comercial clara. Registar cada fonte em `CREDITOS.md`.
- Correr `gerar_patio.gd` depois de editar `patio.tscn` à mão: substitui a cena.
