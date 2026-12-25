# Jogo de navegador: contrato entre módulos
Three.js + Vite, JavaScript em módulos ES. Um personagem de cada vez: agora só o herói, um menino pescador que cresce por 4 idades com XP.

`src/heroi/controlo.js` (Codex), sem dependências do DOM fora de `ligarEntradas`:
- `ligarEntradas(alvo = window) -> { ler(): {x, z, correr, saltar, acenar}, desligar() }`. WASD/setas, Shift corre, Espaço salta, E acena; também comando (Gamepad API: analógico esquerdo com zona morta radial 0.18, A salta, X acena, RT ou B corre). x para a direita, z para a frente do ecrã, comprimento máximo 1. Usa `event.code`, ignora teclas quando o foco está em input/select/button só para letras e espaço, limpa tudo no blur e visibilitychange. `saltar` e `acenar` são impulsos: verdadeiros uma só leitura por carregamento.
- `class Movimento { constructor({raio = 4.5}); pos {x,y,z}; angulo; velocidade; noChao; estado; passo(dt, entrada, anguloCamera) }`: aceleração suave, andar 1.3 m/s, correr 3.2 m/s, salto com cerca de 0.55 m de altura e gravidade 12, coyote e memória de salto 0.12 s, fica dentro de um círculo de `raio`, roda pelo caminho mais curto. O movimento é relativo a `anguloCamera` (rotação em Y; com 0 a câmera olha para -Z). `angulo` 0 = virado para +Z. dt limitado a 0.05. `estado` é um de: 'parado', 'andar', 'correr', 'saltar', 'acenar' (acenar dura 2 s e termina se houver movimento).

`src/sistemas/painel.js` + `src/sistemas/painel.css` (Codex):
- `criarPainel(raiz, {cores, acoes, aoMudarCor(chave, hex), aoAgir(id)}) -> { definir(cores), desligar() }`
- `cores`: `[{chave, nome, valor, amostras: [hex,...]}]`; amostras em botões redondos mais um seletor livre. `acoes`: `[{id, nome}]` em botões. Botão "Repor". Guarda em localStorage com chave `heroi-cores-v2`, valida hex e aguenta dados estragados ou localStorage bloqueado. Ao criar, aplica o guardado chamando aoMudarCor.
- Português do Brasil, navegável por teclado, etiquetas acessíveis, recolhível, painel à direita em ecrã largo e em baixo em ecrã estreito. Visual limpo: fundo claro translúcido, letra do sistema, uma cor de destaque (#1f8a83). Sem gradientes roxos nem emojis.

`testes/controlo.test.js` e `testes/painel.test.js` (Codex, vitest; painel com `// @vitest-environment jsdom`).

`src/main.js`, `src/heroi/heroi.js`, `index.html`, `ferramentas/`, `public/heroi/` (Claude).

`src/heroi/evolucao.js` (Codex): `IDADES`, `class Evolucao` (XP guardado em `heroi-xp-v1`). `painel.js` recebe `idades`, `aoIdade`, `chaveCores`, `recolhido` e devolve `definirProgresso`.

`src/mochila/`: `painel.js`, `painel.css`, `pecas.js` (Antigravity); `regras.js`, `lugares.js`, `ligar.js`, `sons.js` (Codex). A fase chama `ligarMochila({ fase, cena, jogo, plano, guia, tela, save, retomou })` e começa `quadro` com `if (mochila.passo(dt)) return`. Os itens vão para a `Mochila` de `src/casa/regras.js` (`mochila-v1`).

`src/brinquedo/`: `cena-*.js`, `cenario.js`, `pedras.js` (Antigravity); `jogo.js`, `camera.js`, `hud.js`, `sons.js`, `pagina.js`, `provisorio.js` (Codex); `plano.js` diz onde fica cada coisa. A passagem entre as fases 6 e 7 é a `TRAVESSIA` de `src/jogo/lugares.js` (Claude): não conta como fase.

`src/heroi/cana.js` (Claude): linha, boia e curvatura da cana (ossos `cana0`..`cana3`). A pesca (lançar, esperar, puxar, recolher, XP) está em `main.js`.

Modelos: `sh ferramentas/gerar.sh [idades]` cria `public/heroi/heroi1..4.glb` e as texturas `_cor`/`_parte`. Caminho: desenho do personagem (frente, costas, lado) -> forma 3D com TripoSG -> `malha.py` (limpa, põe a mesma cabeça nas 4 idades, UV) -> `pinta.py` (projeta os desenhos) -> `monta.py` (mãos, cana, chapéu, esqueleto, animações). Marcas de cada desenho em `dados.py`. A cara (globos, pálpebras, boca, sobrancelhas) é malha feita em `cara.py`; `src/heroi/rosto.js` comanda-a e só pinta a íris. Desenhos e formas estão em `_downloads` (fora do Git). As fotos de referência nunca entram no projeto.

## Pastas (desde 2026-12-23)
Na raiz de `src/` ficam só as entradas `main.js` (bancada) e `mundo.js` (mapa). Ficheiro novo entra na pasta do seu assunto; não criar soltos.
| `src/` | O que tem |
|---|---|
| `heroi/` (e `heroi/roupas/`) | corpo, rosto, cabelo, cana, física, nado e idades |
| `companheiro/` | a raposa |
| `mapa/` | chão, ilhas, vegetação, água, templo e abismo |
| `campanha/` | regiões, combate, inimigos e chefes |
| `fauna/` | peixes, animais do mar e recife |
| `sistemas/` | câmara, voo, pesca, som, textos e painel |
| `visual/` | materiais, luz, reflexo e efeitos de lente |
| `veiculos/`, `bancada/` | veículos e a vitrine deles; cenário da bancada do herói |

| `public/` | O que tem |
|---|---|
| `heroi/` | as 4 idades; `roupas/` e `tecidos/` |
| `bichos/` | raposa, inimigos e chefes |
| `mapa/` | `materiais/` (texturas do chão e rochas) e `valdora/` |
| `veiculos/`, `audio/` | modelos dos veículos e acervo sonoro antigo |
| `mapa/sons/`, `mapa/acoes/` | ambientes e efeitos originais do mapa. No build, `vite.config.js` omite de `audio/` os MP3 já substituídos em `mapa/acoes/`. Os originais continuam na pasta de desenvolvimento. |

## Divisão atual (2026-12-23)
- **Claude (personagem):** `index.html`, `src/main.js`, `src/heroi/heroi.js`, `src/heroi/rosto.js`, `src/heroi/molas.js`, `src/heroi/controlo.js`, `src/heroi/roupas/`, `ferramentas/heroi/`, `src/companheiro/raposa.js`, `src/companheiro/companheiro.js`, `ferramentas/raposa.py`, `public/bichos/raposa.glb`, `testes/companheiro.test.js`, `public/heroi/heroi*` e `public/heroi/roupas/`.
- **Fase 1 (MVP, página separada):** `fase1.html`, `src/fase1/`, `public/fase1/`, `ferramentas/fase1/`. Claude: página, luz, câmera, mata, cristal e escalada. Codex: `jogo.js`, `hud.js`, `agua.js` e `testes/fase1.test.js`. Antigravity: `aldeia/`. Não muda o jogo atual. `ritmo.js` em `src/fase1` a `src/fase6` (Claude) descrevem a ajuda por degrau e as descobertas; a parte comum está em `src/conforto/guia.js`, `ligar.js` e `audio.js` (Claude).
- **Fase 2:** `fase2.html` e `src/fase2/`; donos em `src/fase2/CONTRATO.md`.
- **Antigravity (veículos):** `veiculos.html`, `src/veiculos/`, `ferramentas/veiculos/`, `public/veiculos/`, `testes/kart.test.js`.
- **Fase 11:** `fase11.html` e `src/fase11/`. Claude: página, cenário, chão, céu, tornado, câmera, ecrã, caderno e `mandibula.js`. Codex: `jogo.js`, `enigmas.js`, `viagem.js`, `sons.js` e `testes/fase11.test.js`. Antigravity: `pecas/` e `vida.js`.
- **Fase 12:** `fase12.html` e `src/fase12/`. Claude: página, plano, estilos de pintura, luz, paisagem, lousa, abismo, câmera, ecrã e caderno. Codex: `jogo.js`, `enigmas.js`, `viagem.js`, `sons.js` e `testes/fase12.test.js`. Antigravity: `pecas/`.
- **Olhos de bicho:** `olhos.html` e `src/olhos/` (Claude; peixe e sons do Codex, peças do Antigravity). Regras em `src/olhos/CONTRATO.md`.
- **Página de sons:** `sons.html` e `src/sons/` (página do Claude; `catalogo.js` e `public/mapa/novos` do Codex). Ferramenta para ouvir e votar; os sons em `novos` não tocam no jogo até o David os escolher.
- **A Minha Ilha:** `ilha.html` e `src/ilha/` (Claude; regras, vizinhos e sons do Codex, peças do Antigravity). Regras em `src/ilha/CONTRATO.md`.
- **O Reino:** `reino.html` e `src/reino/` (Claude; `regras.js` e `sons.js` do Codex; peças `recursos`, `ajudantes`, `biomas` e `construcoes` em `src/ilha/pecas/` do Antigravity). Regras em `src/reino/CONTRATO.md`.
- **Virar bicho no mapa:** `src/formas/` (Claude: `bichos.js`, `corpos.js`, `voo.js`, `hud.js`; Codex: `regras.js`, `lugares.js`, `sons.js`; Antigravity: `pecas.js`, `rasto.js`). Regras em `src/formas/CONTRATO.md`. `mundo.js` só chama `criarBichos`; `voo` passa a ser quem está no ar (asa-delta ou falcão). `Travessia` ganhou `nadoVezes` e `saltoMar`, 1 no menino.
- **Jogo único:** `jogo.html` e `src/jogo/` (Claude). Ilha-maquete, registo comum (`oito-ilhas-v1`) e passagem entre fases, ligada pelo painel de conforto. Fase nova entra em `src/jogo/lugares.js`; chave de gravação nova entra em `CHAVES` de `registo.js`.
- **Final no Porto:** `final.html` e `src/final/`. Claude: página, plano, porto, cenário, guardiões, luz, câmera, ecrã e caderno. Codex: `jogo.js`, `enigmas.js`, `viagem.js`, `sons.js` e `testes/final.test.js`. Antigravity: `pecas.js` e `pecas/`.
- **Codex (som, desde 2026-12-24):** `src/sistemas/audio.js`, `public/audio/`, `testes/*audio*.test.js`. As chamadas de som em `mundo.js` e `pesca.js` também, com o mínimo de linhas.
- **Um só som por página:** quem precisa de Web Audio pede `pedirSom()` a `src/sistemas/contexto-som.js` e devolve com `largarSom()`. Nunca `new AudioContext()` durante o jogo: trava perto de meio segundo.
- **Codex dos mapas:** `mundo.html`, `src/mundo.js`, `src/mapa/lugares.js`, `src/sistemas/camera.js`, `src/sistemas/vista.js`, `src/sistemas/pesca.js`, `src/sistemas/textos.js`, `src/visual/luz.js`, `src/sistemas/ritmo.js`, `src/mapa/arquipelago.js`, `src/mapa/relevo.js`, `src/mapa/geologia.js`, `src/mapa/paisagem.js`, `src/mapa/campina.js`, `src/mapa/vegetacao.js`, `src/mapa/arvores.js`, `src/mapa/cascatas.js`, `src/visual/reflexo.js`, `src/mapa/brisa.js`, `src/visual/materiais.js`, `src/visual/optica.js`, `src/sistemas/asa.js`, `src/sistemas/travessia.js`, `public/mapa/materiais/` e os testes deles, e qualquer ficheiro de `src/` que não esteja noutra linha desta lista. O que faz cada um: skill `mapa-mundo`.
- **Partilhados** (avisar aqui antes de mudar a API): `src/heroi/cana.js`, `src/heroi/evolucao.js`, `src/sistemas/painel.js`, `src/sistemas/painel.css`, `vite.config.js`, `package.json`.
- Quem precisar de mudar um ficheiro do outro deixa o pedido escrito aqui.
- `Movimento` manda: `pos` (interpolada), `vx/vy/vz`, `velocidade`, `noChao`, `saltos`, `fracaoSalto` 0..1, `impacto` (m/s, só no passo em que aterra), `derrapa`, `acelera`, `altura`. A entrada aceita `segurarSalto` (toque curto = salto baixo).
- O herói tem materiais `mao` e `punho`, e um modo sem textura (`heroi.argila(true)`).

### Pedidos em aberto
Apagar cada linha quando estiver feita.
- Nenhum.

### Inimigos com modelo pronto
- `src/campanha/criaturas.js`, `public/bichos/`, `testes/criaturas.test.js` e `ferramentas/reduz-modelo.mjs` são do Claude. `papeis` diz que bicho é chefe, guarda e vigia nas regiões 2, 4, 5, 6 e 7; `elenco` tem tamanho e clipes. Valdora (1) e Vulcão (3) continuam do Codex.
- `expedicao.js` carrega o conjunto da região, `terras.js` pede o bicho com `modelo?.para?.(o)` e `guardioes.js` usa `bicho.grupo/mover/vestir/liberar`: manter estes nomes. Sem ficheiro, fica o boneco simples.

### Raposa companheira
- `mundo.js` tem quatro linhas do Claude: carregar, esperar, `raposa?.atualizar(dt, mov, heroi, oculto)` logo a seguir a `cana.atualizar`, e `window.jogo.raposa`. Ela entra sozinha na cena onde estiver o herói (templo e fases). Os inimigos não a veem.
- Usa `mov.piso`, `mov.galeria.bloqueado`, `mov.obstaculo` e `mov.plataforma`: manter estes nomes.

### API do herói que o mapa pode usar
- `heroi.vestir('circo' | 'explorador' | 'treinador' | 'palhaco' | 'original')`: troca a roupa (só idade 2) e guarda a escolha em `heroi-roupa-v1-idade2`; `heroi.roupa` diz qual está vestida e `ROUPAS` (`heroi.js`) lista as que há. `carregarHeroi` já veste a guardada, por isso o mapa não precisa de fazer nada. A roupa é filha de `heroi.modelo`.
- `heroi.argila(true/false)`: modo sem textura.
- `heroi.expressao()`: `feliz, surpreso, piscar, sorrir, abrir, bravo, triste`. Gestos em `heroi.estado()`: `bracos, dedos, pes`.
- `heroi.cana(false); cana.mostrar(false);` deixa o herói de mãos livres. Sem chamar, a cana aparece.
