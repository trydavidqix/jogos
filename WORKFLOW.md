# Workflow: jogos 3D realistas para iOS e Android

## O que está instalado
| Ferramenta | Versão | Uso |
|---|---|---|
| Godot + templates | 4.8 | Motor e exportação |
| Blender + MCP | 5.3.1 / 2.7.0 | Modelos, rig, animação. Modo seguro ligado, telemetria desligada |
| Sculta | 0.4.7 | Peças geométricas em milissegundos |
| Android SDK | API 36, NDK 29 | Builds Android |
| Skills | 45 | Iguais para Claude e Codex |

## Ciclo de cada funcionalidade
1. **Ideia:** uma frase, com o que o jogador faz e como se sabe que funciona.
2. **Blockout:** caixas no Godot ou Sculta. Só avança se for divertido sem arte.
3. **Arte:** escolher em `assets.json` e correr `assets.sh`; peças próprias no Blender.
4. **Luz:** céu HDRI, sol alinhado, sonda de reflexos e, em cenários fixos, bake do LightmapGI no editor.
5. **Código e testes:** cada sistema novo ganha um teste em `testes/correr.gd`.
6. **Verificar:** `sh ferramentas/verificar.sh jogos/base3d` e olhar para as imagens em `capturas/`.
7. **Telemóvel:** instalar o APK e medir a fluidez no aparelho real.
8. **Revisão cruzada:** o agente que não escreveu o código revê o ramo.

## Blender ou Sculta?
| Precisas de | Usa |
|---|---|
| Pilar, tubo, engrenagem, porta, blockout | Sculta |
| Personagem, rocha, planta, tecido | Blender |
| Rig, animação, bake de texturas | Blender |
| Objeto realista já pronto | Poly Haven e `assets.sh` |

## Novo jogo
Copiar `jogos/base3d` para `jogos/<nome>` sem as pastas `.godot`, `android` e `build`. Mudar o nome em `project.godot` e, em `export_presets.cfg`, o identificador `com.example.base3d` e os caminhos de saída.

## Primeira utilização
- **Claude:** abrir uma sessão em `E:\Jogos` e aprovar o servidor MCP `blender`.
- **Codex:** abrir em `E:\Jogos` e confiar na pasta, para carregar `.codex/config.toml`.
- **Blender:** tem de estar aberto para o MCP funcionar.

## Publicar
- **Android:** comando AAB em `AGENTS.md`. Falta criares a keystore de lançamento; guarda cópia fora do PC. Passa-a pelas variáveis `GODOT_ANDROID_KEYSTORE_RELEASE_*`.
- **iOS:** workflow "iOS" no GitHub Actions: compila num Mac do GitHub, sem assinatura. Para instalar num iPhone ou enviar ao TestFlight falta a conta Apple Developer e a assinatura.

## GitHub Actions (repositório privado)
| Workflow | Quando corre | Máquina |
|---|---|---|
| Android | Testes em cada push a `main` que mexa em `jogos/`; APK só a pedido | Linux, 0,006 USD/min |
| iOS | Só a pedido | macOS, 0,062 USD/min |

Lançar à mão: `gh workflow run ios.yml -f jogo=base3d` ou `gh workflow run android.yml -f jogo=base3d`.
Quota mensal incluída, partilhada por todos os repositórios privados: 12 USD no plano Free, 18 USD no Pro. Sem cartão associado, ao acabar a quota os builds param; não há cobrança.

## Noutro PC
1. Pelo winget: Godot 4.8, Blender 5.3, JDK 17 (com `JAVA_HOME`), Python e `uv`.
2. Pelo `sdkmanager`: `platform-tools`, `platforms;android-36`, `build-tools;36.1.0`, `ndk;29.0.14206865`, `cmake;3.22.1`.
3. `Godot_v4.8-stable_export_templates.tpz` em `_downloads/godot-templates`.
4. `sculta.exe` v0.4.7 (releases do GitHub) em `ferramentas/bin`.
5. Correr `ferramentas/instalar.ps1`. Para se faltar algum requisito.
