# Jogo de navegador: contrato entre módulos
Three.js + Vite, JavaScript em módulos ES. Um personagem de cada vez: agora só o herói, um menino pescador que cresce por 4 idades com XP.

`src/controlo.js` (Codex), sem dependências do DOM fora de `ligarEntradas`:
- `ligarEntradas(alvo = window) -> { ler(): {x, z, correr, saltar, acenar}, desligar() }`. WASD/setas, Shift corre, Espaço salta, E acena; também comando (Gamepad API: analógico esquerdo com zona morta radial 0.18, A salta, X acena, RT ou B corre). x para a direita, z para a frente do ecrã, comprimento máximo 1. Usa `event.code`, ignora teclas quando o foco está em input/select/button só para letras e espaço, limpa tudo no blur e visibilitychange. `saltar` e `acenar` são impulsos: verdadeiros uma só leitura por carregamento.
- `class Movimento { constructor({raio = 4.5}); pos {x,y,z}; angulo; velocidade; noChao; estado; passo(dt, entrada, anguloCamera) }`: aceleração suave, andar 1.3 m/s, correr 3.2 m/s, salto com cerca de 0.55 m de altura e gravidade 12, coyote e memória de salto 0.12 s, fica dentro de um círculo de `raio`, roda pelo caminho mais curto. O movimento é relativo a `anguloCamera` (rotação em Y; com 0 a câmera olha para -Z). `angulo` 0 = virado para +Z. dt limitado a 0.05. `estado` é um de: 'parado', 'andar', 'correr', 'saltar', 'acenar' (acenar dura 2 s e termina se houver movimento).

`src/painel.js` + `src/painel.css` (Codex):
- `criarPainel(raiz, {cores, acoes, aoMudarCor(chave, hex), aoAgir(id)}) -> { definir(cores), desligar() }`
- `cores`: `[{chave, nome, valor, amostras: [hex,...]}]`; amostras em botões redondos mais um seletor livre. `acoes`: `[{id, nome}]` em botões. Botão "Repor". Guarda em localStorage com chave `heroi-cores-v2`, valida hex e aguenta dados estragados ou localStorage bloqueado. Ao criar, aplica o guardado chamando aoMudarCor.
- Português do Brasil, navegável por teclado, etiquetas acessíveis, recolhível, painel à direita em ecrã largo e em baixo em ecrã estreito. Visual limpo: fundo claro translúcido, letra do sistema, uma cor de destaque (#1f8a83). Sem gradientes roxos nem emojis.

`testes/controlo.test.js` e `testes/painel.test.js` (Codex, vitest; painel com `// @vitest-environment jsdom`).

`src/main.js`, `src/heroi.js`, `index.html`, `ferramentas/`, `public/arte/` (Claude).

`src/evolucao.js` (Codex): `IDADES`, `class Evolucao` (XP guardado em `heroi-xp-v1`). `painel.js` recebe `idades`, `aoIdade`, `chaveCores`, `recolhido` e devolve `definirProgresso`.

`src/cana.js` (Claude): linha, boia e curvatura da cana (ossos `cana0`..`cana3`). A pesca (lançar, esperar, puxar, recolher, XP) está em `main.js`.

Modelos: `sh ferramentas/gerar.sh [idades]` cria `public/arte/heroi1..4.glb` e as texturas `_cor`/`_parte`. Caminho: desenho do personagem (frente, costas, lado) -> forma 3D com TripoSG -> `malha.py` (limpa, põe a mesma cabeça nas 4 idades, UV) -> `pinta.py` (projeta os desenhos) -> `monta.py` (mãos, cana, chapéu, esqueleto, animações). Marcas de cada desenho em `dados.py`. A cara (globos, pálpebras, boca, sobrancelhas) é malha feita em `cara.py`; `src/rosto.js` comanda-a e só pinta a íris. Desenhos e formas estão em `_downloads` (fora do Git). As fotos de referência nunca entram no projeto.

## Divisão atual (2026-12-23)
- **Claude (personagem):** `index.html`, `src/main.js`, `src/heroi.js`, `src/rosto.js`, `src/molas.js`, `src/controlo.js`, `src/roupas/`, `ferramentas/heroi/`, `src/raposa.js`, `src/companheiro.js`, `ferramentas/raposa.py`, `public/arte/raposa.glb`, `testes/companheiro.test.js`, `public/arte/heroi*` e `public/arte/{circo,explorador,treinador,palhaco}.*`.
- **Antigravity (veículos):** `veiculos.html`, `src/veiculos/`, `ferramentas/veiculos/`, `public/arte/kart*` e outros veículos, `testes/kart.test.js`.
- **Copilot (som):** `src/audio.js`, `public/audio/`, `testes/*audio*.test.js`. As chamadas de som em `mundo.js` e `pesca.js` são dele, com o mínimo de linhas.
- **Codex dos mapas:** `mundo.html`, `src/mundo.js`, `src/lugares.js`, `src/camera.js`, `src/vista.js`, `src/pesca.js`, `src/textos.js`, `src/luz.js`, `src/ritmo.js`, `src/arquipelago.js`, `src/relevo.js`, `src/geologia.js`, `src/paisagem.js`, `src/campina.js`, `src/vegetacao.js`, `src/arvores.js`, `src/cascatas.js`, `src/reflexo.js`, `src/brisa.js`, `src/materiais.js`, `src/optica.js`, `src/asa.js`, `src/travessia.js`, `public/bioma/` e os testes deles, e qualquer ficheiro de `src/` que não esteja noutra linha desta lista. O que faz cada um: skill `mapa-mundo`.
- **Partilhados** (avisar aqui antes de mudar a API): `src/cana.js`, `src/evolucao.js`, `src/painel.js`, `src/painel.css`, `vite.config.js`, `package.json`.
- Quem precisar de mudar um ficheiro do outro deixa o pedido escrito aqui.
- `Movimento` manda: `pos` (interpolada), `vx/vy/vz`, `velocidade`, `noChao`, `saltos`, `fracaoSalto` 0..1, `impacto` (m/s, só no passo em que aterra), `derrapa`, `acelera`, `altura`. A entrada aceita `segurarSalto` (toque curto = salto baixo).
- O herói tem materiais `mao` e `punho`, e um modo sem textura (`heroi.argila(true)`).

### Pedidos em aberto
Apagar cada linha quando estiver feita.
- Nenhum.

### Inimigos com modelo pronto
- `src/criaturas.js`, `public/bichos/`, `testes/criaturas.test.js` e `ferramentas/reduz-modelo.mjs` são do Claude. `papeis` diz que bicho é chefe, guarda e vigia nas regiões 2, 4, 5, 6 e 7; `elenco` tem tamanho e clipes. Valdora (1) e Vulcão (3) continuam do Codex.
- `expedicao.js` carrega o conjunto da região, `terras.js` pede o bicho com `modelo?.para?.(o)` e `guardioes.js` usa `bicho.grupo/mover/vestir/liberar`: manter estes nomes. Sem ficheiro, fica o boneco simples.

### Raposa companheira
- `mundo.js` tem quatro linhas do Claude: carregar, esperar, `raposa?.atualizar(dt, mov, heroi, oculto)` logo a seguir a `cana.atualizar`, e `window.jogo.raposa`. Ela entra sozinha na cena onde estiver o herói (templo e fases). Os inimigos não a veem.
- Usa `mov.piso`, `mov.galeria.bloqueado`, `mov.obstaculo` e `mov.plataforma`: manter estes nomes.

### API do herói que o mapa pode usar
- `heroi.vestir('circo' | 'explorador' | 'treinador' | 'palhaco' | 'original')`: troca a roupa (só idade 2) e guarda a escolha em `heroi-roupa-v1-idade2`; `heroi.roupa` diz qual está vestida e `ROUPAS` (`heroi.js`) lista as que há. `carregarHeroi` já veste a guardada, por isso o mapa não precisa de fazer nada. A roupa é filha de `heroi.modelo`.
- `heroi.argila(true/false)`: modo sem textura.
- `heroi.expressao()`: `feliz, surpreso, piscar, sorrir, abrir, bravo, triste`. Gestos em `heroi.estado()`: `bracos, dedos, pes`.
- `heroi.cana(false); cana.mostrar(false);` deixa o herói de mãos livres. Sem chamar, a cana aparece.
