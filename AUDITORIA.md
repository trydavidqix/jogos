# Auditoria: jogos para iOS e Android com Claude + Codex

Data: 2026-12-22. Fotografia de antes da instalação; o estado atual está em [WORKFLOW.md](WORKFLOW.md).

## Decisão

**Godot 4.8 com GDScript** como motor principal, 2D e 3D.

- Exporta para Android e iOS a partir do mesmo projeto. Licença MIT.
- Cenas e scripts são texto, o que permite a Claude e Codex editar, rever e testar por linha de comandos.
- Usar GDScript, não C#: a documentação trata C# em mobile como experimental.
- Já há skills de Godot prontas para os dois agentes.

**Alternativa:** jogo web (Phaser ou Three.js) empacotado com Capacitor. Só compensa se o jogo também tiver de correr no browser. O Capacitor 9 exige Android Studio 2026.1.4+ e Xcode 27+.

## Os 24 repositórios

### Usar já
| Repo | Para quê | Nota |
|---|---|---|
| godotengine/godot | Motor | 4.8 estável, 10/12/2026 |
| gamedev-skills/awesome-gamedev-agent-skills | Skills para Claude e Codex | Apache-2.0. Instalar só as de Godot, disciplinas e géneros, não as 82 |
| blender/blender | Modelos e animação 3D | 5.3.1 no winget |
| ahujasid/mcp-for-blender | Claude/Codex a controlar o Blender | Ver "Segurança" |

### Usar quando houver necessidade
| Repo | Quando | Nota |
|---|---|---|
| wrong-nebula/sculta (acrescentado depois) | Peças geométricas rápidas | 4,7 MB no Windows contra ~1 GB do Blender. Tem UVs e decimação; não tem rig, animação nem bake. Projeto com 3 semanas |
| arjun988/blender-skills | Jogo 3D | 95 skills (vêm duplicadas em `.claude` e `.cursor`). Interessam `godot-export`, `lod-pipeline`, `retopology`, `export-pipeline` |
| Poly-Haven/polyhavenassets | Texturas e modelos para o Blender | O MCP do Blender já integra o Poly Haven |
| Arminando/GameRig | Rig de personagens | README indica Blender 4.5.4 e 5.0; 5.3 não confirmado |
| Stability-AI/stable-fast-3d | Imagem para 3D | ~6 GB de VRAM, cabe na tua GPU. Windows experimental. Grátis até 1 M USD/ano de receita. Sem commits desde jan/2025 |
| VAST-AI-Research/TripoSG | Imagem para 3D | Pede 8 GB ou mais; tens 8151 MiB, fica no limite. Sem commits desde abr/2025 |
| remotion-dev/remotion | Trailers e anúncios | Já tens as skills. Grátis para indivíduos e empresas até 3 pessoas |
| HKUDS/Game-Anything | Protótipos web rápidos | MIT, criado há 16 dias. Foco em jogos educativos de browser |

### Só na rota web
| Repo | Nota |
|---|---|
| mrdoob/three.js, pmndrs/react-three-fiber, pmndrs/drei | 3D web; os dois últimos só com React |
| BabylonJS/Babylon.js, playcanvas/engine | Alternativas ao Three.js; não acumular |
| pixijs/pixijs | Renderizador 2D, não é motor de jogo completo |
| dimforge/rapier | Física para web/Rust. O Godot já traz física |
| Tonejs/Tone.js | Áudio web. O Godot já traz áudio |

### Pôr de lado
| Repo | Motivo |
|---|---|
| nothgm/save-garage | Não cria jogos: é um editor de saves do GTA VI |
| bevyengine/bevy | Ainda em 0.20, sem editor visual oficial, em Rust: mais lento para lançar em mobile |
| nexu-io/OpenGame | Os templates são HTML5/Three.js e a publicação listada é web e anúncios, não App Store/Google Play. Ver "Segurança" |
| remi-kailli/blender-procedural-animation-skill | Feito para curtas 3D em Cycles, não para jogos em tempo real |
| google-ai-edge/mediapipe | Só se o jogo usar câmara, mãos ou rosto |

## Segurança

Procurei padrões perigosos em 5 repos clonados e li ficheiros-chave dos restantes que instalam skills ou hooks. Não foi uma revisão linha a linha.

- **awesome-gamedev-agent-skills:** os resultados suspeitos eram testes e exemplos inofensivos.
- **mcp-for-blender:** executa Python arbitrário dentro do Blender. Usar `BLENDER_MCP_SAFE_MODE=1` e `DISABLE_TELEMETRY=true` (por defeito envia um registo anónimo de uso). Manter em `localhost`.
- **blender-skills:** o `.mcp.json` aponta para o pacote `blender-mcp`, na mesma porta 9876. Copiar só as skills, sem esse ficheiro.
- **OpenGame:** o repositório traz hooks que correm no arranque da sessão e antes de cada comando, com poder para bloquear. Não abrir como projeto sem rever.

## A tua máquina

| Item | Estado |
|---|---|
| CPU, RAM, GPU | Ryzen 7 260, 15 GB, RTX 5050 8 GB: suficiente |
| Disco | E: 700 GB livres, C: 114 GB |
| JDK 17 | OK, é a versão recomendada pelo Godot |
| Node 26, Python 3.13, Rust, Git, gh, ffmpeg | OK |
| Codex 0.177.4 | OK, com sessão iniciada |
| Android: adb, emulador, imagem API 35 | OK, mas o emulador tem 2 GB de RAM e GPU desligada: fraco para testar jogos |
| **Android: platform 36, build-tools 36.1.0, NDK 29.0.14206865, CMake 3.22.1** | **Falta** |
| **Godot 4.8 e export templates** | **Falta** |
| **Blender** | **Falta** (só para 3D) |
| Mac com Xcode | Não há; ver iOS |

## iOS sem Mac

O Godot só exporta para iOS a partir de macOS com Xcode. Já tens uma saída: o teu repositório AppCam-iOS compila no GitHub Actions em `macos-26` com Xcode 26.6, e as 3 execuções mais recentes (18/12) passaram. O mesmo modelo serve para o jogo.

Por provar: export do Godot nesse runner, assinatura e envio para o TestFlight. O workflow do AppCam que li não mostra assinatura nem envio.

## Lojas

| | Google Play | App Store |
|---|---|---|
| Requisito técnico | AAB, target API 36 | Xcode 26+ com SDK iOS 26; mínimo iOS 13 |
| Conta | Pessoal criada após 13/11/2023: 12 testers durante 14 dias seguidos antes da produção | 99 USD por ano |

Recruta os 12 testers cedo: é o prazo que mais atrasa um primeiro lançamento.

## Claude + Codex

| Claude | Codex |
|---|---|
| Design, arquitetura, cenas principais, integração | Sistemas isolados com especificação fechada (save, inventário, economia) |
| Game feel, UI, Blender | Testes GDScript headless |
| Builds Android/iOS e lojas | Revisão independente do código do Claude |

Regras:
1. Um repositório Git, um ramo por agente, nunca os dois no mesmo ficheiro.
2. Um `AGENTS.md` com as regras do projeto; o `CLAUDE.md` importa-o com `@AGENTS.md`.
3. Só entra em `main` o que passar nos testes headless e no build Android.
4. Cenas `.tscn` têm um único dono de cada vez, porque os conflitos de merge são difíceis de resolver.

## Próximos passos

1. Instalar Godot 4.8, export templates e os pacotes Android em falta.
2. Criar o projeto com Git, `AGENTS.md` e as skills de Godot escolhidas.
3. Pôr um jogo mínimo, com um toque e uma pontuação, a correr no Android.
4. Compilar esse mesmo jogo para iOS no GitHub Actions.
5. Só depois desenvolver o jogo a sério, e instalar o Blender se for 3D.

## Fontes

- Godot 4.8: [Android](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_android.html), [iOS](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html)
- [Google Play: target API](https://developer.android.com/google/play/requirements/target-sdk), [testes obrigatórios](https://support.google.com/googleplay/android-developer/answer/14151465)
- Apple: [requisitos](https://developer.apple.com/news/upcoming-requirements/), [programa](https://developer.apple.com/programs/)
- [Capacitor 9](https://capacitorjs.com/docs/getting-started/environment-setup)
- [GitHub: runner macOS 26](https://github.blog/changelog/2026-02-26-macos-26-is-now-generally-available-for-github-hosted-runners/)
- API do GitHub, READMEs e licenças dos 24 repositórios
