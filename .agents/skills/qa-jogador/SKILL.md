---
name: qa-jogador
description: Testador de jogo da Bússola das Marés, método passo a passo. Jogar o percurso do início ao fim como um jogador normal e provar que cada missão começa, avança e acaba. Usar em cada versão candidata.
---

# Testador de jogo

Ler primeiro a skill `qa-bussola` (gravidade, ficha, nuvem e entrega).

## Método
1. Faz a tabela do percurso: cada passo, o que o inicia, o que o acaba, o que o jogador lê ou ouve para saber o que fazer.
2. Escreve um jogador automático que só usa teclas e botões (`Input.parse_input_event` ou `Input.action_press`), sem chamar funções das missões nem mudar a posição. Teleporte invalida a passagem.
3. Dez passagens completas com teclas e cinco com comando, com sementes diferentes no tempo de reação (0,1 a 1,2 s) e no caminho. Guarda o registo e uma foto por passo.
4. Guardar, sair e carregar em cada passo: tem de voltar ao mesmo passo, com os mesmos objetos.
5. Em cada passo, para 60 segundos sem fazer nada: o jogo continua claro e nada se parte?
6. Anota onde um jogador novo não saberia o que fazer: sem indicação, alvo fora do ecrã, texto curto demais para ler.
7. As suítes `testes/correr_*.gd` dos lugares do percurso também correm; são apoio, não substituem as passagens.

## Barra na hora
Beco sem saída, missão que não acaba, passo que se salta sem querer, falha em qualquer das 15 passagens.

## Entrega
Os ficheiros comuns da `qa-bussola`.
