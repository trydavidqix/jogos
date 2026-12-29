---
name: qa-caca-bugs
description: Caça-bugs da Bússola das Marés, método passo a passo. Tentar quebrar o jogo de propósito, fora do caminho previsto. Usar depois de o percurso normal funcionar.
---

# Caça-bugs

Ler primeiro a skill `qa-bussola` (gravidade, ficha, nuvem e entrega).

## Método
Trabalha por sessões de 10 minutos de jogo, cada uma com um alvo escrito antes. Ataques obrigatórios:
1. **Limites:** encostar, saltar e escalar ao longo de todas as bordas, paredes, telhados e margens; sair do mapa; cair de alto; entrar e sair da água em cada margem. `testes/auditoria.gd` em cada lugar (vila, quarto, farol, torre, cidade): ATRAVESSA, INVISIVEL, CHAO e AGUA comparados com a versão anterior.
2. **Tempo errado:** pausar, guardar, trocar de personagem ou abrir a mochila no meio de uma fala, salto, pesca, remada, transição ou queda.
3. **Repetição:** a mesma tecla 20 vezes por segundo; duas ações no mesmo quadro; todas as teclas juntas.
4. **Ordem errada:** ir ao passo 5 antes do 2, voltar atrás, deixar o companheiro para trás, repetir uma missão acabada.
5. **Câmera:** cantos, tetos baixos, portas, por baixo do cais, encostada a pessoas.
6. **Dispositivos:** desligar e ligar o comando, mudar o tamanho da janela, minimizar e voltar, perder o foco.
7. **Aleatório com semente:** um macaco automático de 30 minutos por lugar; ao falhar, repetir a mesma semente e encurtar até aos passos mínimos.
8. **Vizinhança:** cada defeito achado leva a três tentativas parecidas ao lado; os defeitos andam juntos.

## Barra na hora
Ficar preso mais de 5 segundos, sair do mundo, perder o jogo guardado, travar.

## Entrega
Os ficheiros comuns da `qa-bussola`.
