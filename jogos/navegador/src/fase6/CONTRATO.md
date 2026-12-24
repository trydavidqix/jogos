# Fase 6 • Reino de Valdora

A página fase6.html usa a idade 2, a raposa e os materiais das fases anteriores. Não grava progresso. O relógio das decisões espera pela criança. O eixo +Z aponta para a entrada, +X para a direita. O piso da feira está em y=0.

## Divisão

Codex integra a página, as regras, o tabuleiro, a muralha, a iluminação, os sons, o HUD e os testes. plano.js concentra medidas e posições. jogo.js não depende do DOM nem de Three.js.

Antigravity fornece pecas.js e pecas/*.js. criarPecas(T, mats) oferece rival, cavaleiro, gatos, mira, cenoura, banca e casa. As fábricas devolvem objetos na origem voltados a +Z, em metros. A página chama atualizar(t, dt, estado) quando disponível. A página usa as peças definitivas, com casa para as lajes e feira.glb para as fachadas.

## Percurso

1. WASD ou setas, Shift e Espaço na rua. F em Mira entrega o amuleto opcional e o recibo. F no sino inicia a partida.
2. As casas são numeradas de 0 a 24, em linhas a partir do alto à esquerda. Setas movem o cursor. Espaço ou clique confirma um L válido. O rival anuncia seu próximo salto antes de cada decisão. A casa ameaçada devolve o menino à largada sem perder cenouras. Com três, caia na casa do rival para empurrá-lo para fora e tocar o sino.
3. Na banca, F abre três caixas. Selecione um gato, gire com Q e encaixe com Espaço ou clique. E faz carinho. H sugere um encaixe possível. R rearruma a caixa atual. A última abre a grade.
4. Na praça de bronze, desvie da investida anunciada e pise três vezes no elmo abaixado. O amuleto absorve uma investida. O nó se desfaz, ficam as botas, a coroa e o arco para a Floresta dos Antigos. F junto ao arco conclui.

R a pé retorna ao último trecho. As falhas não apagam vitórias nem entregam o amuleto duas vezes. A validação inclui entrada por teclas, ponteiro, erros e recuperação, telas de 1366×768 e 1920×905, contagem de chamadas e triângulos, testes e build.
