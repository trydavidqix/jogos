# Fase 7 • Floresta dos Antigos

Página independente, fase7.html. Codex integra a fase e o módulo de batalha. Antigravity fornece pecas.js e pecas/*.js com criarPecas(T, mats). Cada fábrica entrega grupo e atualizar(t, dt, estado), exceto bichinho, que fornece geometrias e materiais para instâncias. Todas as peças olham para +Z, com base em zero.

## Caminho

- A pé, WASD ou setas, Shift e Espaço. F junto ao furgão. O Cervo pede cuidado com o salgueiro.
- Correio na chuva. Segure F para enrolar a mola, W para acelerar, S para frear ou recuar, A/D para virar. Três entregas automáticas. Reduza nas curvas e poças. F recupera a caixa caída. R volta à última parada com as entregas preservadas.
- O salgueiro encolhe o menino. Cinco cogumelos sobre o riacho. A queda devolve ao último apoio. F no topo desperta a árvore.
- A ponte leva à clareira da árvore-mãe. Golpes J, K, L e I ou botões no losango. Cada bichinho solta luz e folhas. A carga do especial vem dos acertos. As centenas e a sequência contam contatos, sem punição pela pausa.
- Depois de iluminar uma parte da árvore, a multidão dá passagem ao Cervo. Desvie do aviso, pule no Cervo abaixado. Três pisadas alternadas com três ondas. As mãos, a Semente do tempo e o arco para o Coração Vulcânico aparecem. F conclui.

## Reutilização e validação

plano.js concentra medidas em metros. jogo.js cuida do percurso e dos pontos de retorno. O módulo src/batalha não conhece a fase, a história ou as peças do Cervo. As regras e a grade espacial rodam sem DOM nem Three.js. O desenho recebe geometrias compartilhadas e posições, sem criar um objeto de cena por bichinho. A página liga as regras de conforto, as mesas e a retomada por meio de viagem.js. A gravação é local, em conforto-v1 para as escolhas e floresta-v1 para esta fase.

## Conforto e ritmo

O abre o painel. Tab ou setas mudam o foco e Enter confirma. Os números de 1 a 9 selecionam peças. As mesas da mesma dupla conservam os encaixes quando se troca de atividade. A bifurcação fica depois da primeira entrega. O cantinho interrompe a simulação, F pesca e Esc retorna. No combate, J varre folhas, K alcança bolotas e L alcança frutos. A flor aberta permite usar F para combinar os golpes. O modo calmo limita a quantidade da onda e reduz os efeitos.

Validar no Chrome em 1920 × 905, aba visível, incluindo 300 ou mais bichinhos no enquadramento, 60 fps, até 700 chamadas e 8,5 milhões de triângulos. Testar recuperação e caminho completo por comandos. Guardar as pranchas e as referências apenas em _validacao_fase7, fora do Git.
