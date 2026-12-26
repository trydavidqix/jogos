# Olhos de bicho: contrato
Página `olhos.html?bicho=abelha|esquilo|peixe`. Primeira pessoa: vê-se o mundo pelos olhos do bicho, com um pouco do corpo dele à frente. Cada bicho tem um sentido próprio (segurar V) e um quebra-cabeça que só esse sentido resolve. Sem relógio, sem vidas e sem morte: errar ensina e devolve a um ponto seguro.

| Quem | Ficheiros |
|---|---|
| Claude | `olhos.html`, `src/olhos/*` (menos os de baixo), `testes/olhos*.test.js` |
| Antigravity | `src/olhos/pecas/*` |
| Codex | `src/olhos/sons.js`, `peixe.js`, `mundo-peixe.js`, `testes/olhos-sons.test.js`, `testes/olhos-peixe.test.js` |

## Os três
**Abelha, Bosque de Âmbar** (mata da fase 2). Uma irmã dança na colmeia: o ângulo da dança, medido a partir de "para cima", é o ângulo do voo medido a partir do sol; o número de abanos é a distância (1 perto, 2 médio, 3 longe). Só as flores do canteiro certo têm néctar, e só com olhos de abelha (ultravioleta) se vê o alvo. Três danças para ler; na quarta é o jogador que dança para ensinar.

**Esquilo, Floresta dos Antigos** (peças da fase 7). Esconder cinco bolotas à escolha, sem o gaio estar a olhar (o que ele vê, ele rouba). Depois as folhas caem e cobrem tudo: lembrar onde ficaram. O faro (V) só mostra o cheiro de muito perto.

**Peixe, Catedral de Nácar** (fundo da fase 3). Sentir as ondas (V): o que mexe faz anéis, o que está parado some. Cada bicho tem o seu ritmo; os amigos fazem "dois toques e uma pausa". Juntar cinco ao cardume. O peixe-lanterna também sente ondas: quem fica parado, ou dentro do cardume, não é notado.

## Peças (Antigravity): uma função por ficheiro, sem carregar nada da rede
Medidas em metros, y para cima, frente = +z no corpo dos bichos e **-z nas peças coladas à câmera** (o que a câmera vê). Todas devolvem `{ grupo, atualizar(t, dt, estado), desligar() }`, com `T` recebido por parâmetro.
