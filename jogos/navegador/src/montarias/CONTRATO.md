# Vale das Montarias

Página `montarias.html`. Ilha aberta com três ambientes ligados: planície dos gigantes (terra), ruínas gregas no planalto (ar) e lagoa funda (mar). A criança encontra os bichos, ganha a confiança de cada um, monta e usa o dom dele para resolver o que sozinha não consegue. Nada mata nem castiga: errar só mostra uma pista melhor.

## Quem faz o quê
| Ficheiro | Dono |
|---|---|
| `bichos.js`, `criaturas.js`, `sela.js`, `camera.js`, `cenario.js`, `pagina.js`, `public/montarias/`, `montarias.html` | Claude |
| `plano.js`, `regras.js`, `jogo.js`, `testes/montarias*.test.js` | Codex |
| `pecas.js`, `pecas/*`, `paineis.js`, `paineis.css` | Antigravity |

Unidades em metros, y para cima, z negativo é a frente quando o ângulo é PI (igual a `controlo.js`). Lógica sem Three.js. Nomes em português, textos em português do Brasil.

## Bichos (`bichos.js`, dados puros)
`BICHOS = [{ id, nome, grupo, meio, anda, corre, vira, pula, raio, altura, dom, gosta, casa: { x, z } }]`
- `grupo`: `prehistoria`, `grecia`, `dragao`, `mar`. `meio`: `terra`, `ar` (anda e voa), `mar`.
- `dom`: `rugido` (quebra pedras rachadas), `corrida` (salta fendas largas), `forca` (empurra troncos e portões), `alto` (pescoço chega ao alto, serve de ponte), `voo`, `arco` (acerta alvos ao longe), `fogo` (acende piras), `mergulho`, `canto` (abre portas de coral).
- `gosta`: `carne`, `folha`, `fruta`, `peixe` ou `cristal`.

ids: `tirano`, `raptor`, `estego`, `gigante`, `pterano`, `pisto`, `mamute`, `couraca`, `pegaso`, `grifo`, `hipocampo`, `sagitario`, `dragao-longo`, `dragao-bronze`, `riku`, `baleia-mitica`, `jubarte`, `arraia`.

## Regras (Codex)
- `plano.js`: `LADO` (ilha com cerca de 260 m), `piso(x, z)`, `agua` (altura), `fundo(x, z)`, `bloqueia(x, z, raio)`, `ZONAS`, `LUGARES` (casas dos bichos, provas, petiscos, pontos seguros). Contínuo e barato: é chamado para a malha e para a física.
- `regras.js`: `class Montada { constructor(bicho, mundo) ; pos, angulo, inclina, rola, velocidade, vy, estado ('parado'|'anda'|'corre'|'salto'|'voa'|'plana'|'nada'|'mergulha'|'dom') ; passo(dt, e, az) }`. `e = { x, z, correr, saltar, subir, descer, dom }`. Aceleração e curva com peso próprio de cada bicho; terra acompanha a encosta; ar descola com saltar e pousa sozinho em chão seguro; mar não sai da água. Passo fixo de 120 Hz, sem `NaN`, igual a 30, 60 e 144 quadros por segundo.
- `jogo.js`: `class JogoMontarias` com `mov` (menino a pé), `montada` ou `null`, `amigos` (Set), `album`, `petiscos`, `provas`, `perto`, `eventos`, `objetivo`, `passo(dt, e, az)`, `estado()`, `repor(d)`. Amizade: chegar devagar, oferecer o petisco certo (a pista está no comportamento e no desenho do ninho; errar não gasta), depois montar com F e descer com F só onde o menino cabe. Seis provas, uma por dom principal, que obrigam a pensar em qual bicho serve; pelo menos duas têm duas soluções. Sempre dá para chamar o último bicho com Q.
- `ritmo` igual ao das outras fases (ver `src/casa/ritmo.js`).

## Peças (Antigravity)
`criarPecas(T, mats)` devolve funções que criam `Object3D` com `userData.atualizar(dt, t, estado)` quando mexem. Origem no chão, ao centro. Sem luzes novas nem sombras ligadas à mão. Até 6 mil triângulos por peça, geometrias e materiais partilhados.
`sela(id)` (tira, manta e pega, uma por grupo, tamanho 1), `ninho(grupo)`, `ovo(cor)`, `petisco(tipo)`, `feto()`, `cicadacea()`, `araucaria()`, `osso()`, `coluna(partida)`, `templo()`, `estatua()`, `pira()`, `alvo()`, `pedraRachada()`, `tronco()`, `portao()`, `portaCoral()`, `coral(tipo)`, `argola()`, `placa(icone)`.
`criarPaineis(raiz, { aoFechar })` devolve `{ album(amigos, total), balao(tipo, x, y), objetivo(texto, icone), dom(id, pronto), fechar() }`. Desenhos em SVG com `xmlns`; nada tapa o centro nem o canto do Conforto (em cima à esquerda, 200 x 110 px).

## Ficheiros juntos depois
`camera.js`, `sela.js`, `efeitos.js`, `cenario.js`, `sons.js`, `pagina.js`: Claude.
