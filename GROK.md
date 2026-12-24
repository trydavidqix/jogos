# Instruções para o Grok: modo telemóvel

O David pediu que o Grok faça as atualizações do jogo para iPhone e iPad. Responder em português do Brasil. Ler também `AGENTS.md` (regras comuns) e `jogos/navegador/PLANO.md`, secção 11.

## Onde trabalhar
- Ramo: `grok-ios`. Pasta: `jogos/ios`. Pull request: o que já está aberto a partir desse ramo.
- Antes de começar: `git fetch` e `git merge origin/main`. O ramo está atrasado: faltam-lhe as fases 1 a 5 e o nome novo.
- Não mudar `jogos/navegador`: pertence ao Claude, ao Codex e ao Antigravity. Se for preciso mudar lá alguma coisa, escrever o pedido na descrição do pull request.
- Commits pequenos com o prefixo `ios:` e envio frequente, para nada ficar preso no computador. Nunca `push --force`, nunca apagar ramos. Quem junta em `main` é o Claude ou o David.

## O que fazer
1. **Nome.** No que o jogador vê, o jogo chama-se "Ravi Gael: O Segredo das Oito Ilhas". "Mar de Âmbar" é só o nome do mar na história. Não acrescentar dados pessoais. Não renomear o projeto Xcode sem necessidade.
2. **Abrir as fases.** Além de `mundo.html`, dar acesso a `fase1.html` até `fase5.html`, com um ecrã simples de escolha.
3. **Controles de toque definitivos**, no lugar dos provisórios de `web/toque.js`. Referência de composição: https://x.com/nuvolore/status/2135807630560158092
   - alavanca redonda em baixo à esquerda; arrastar no lado direito roda a câmera
   - botões redondos em baixo à direita: saltar, correr, interagir e a ação da fase
   - atalhos de itens em baixo ao centro
   - vida e nível em cima à esquerda; minimapa redondo em cima à direita, com a missão por baixo
   - mostrar só os botões que a fase usa; respeitar as margens seguras; alvos com pelo menos 44 pontos
4. **Desempenho.** Medir em iPhone e iPad e baixar resolução, sombras e reflexos até ficar fluido, sem mudar o visual aprovado no PC.

A referência serve para a disposição e a sensação de jogo. Ícones, nomes, desenhos e sons são originais: nada é copiado.

## Como entregar
Compilar, jogar cada fase no simulador e, se houver, num aparelho. Na descrição do pull request: imagens, o que foi testado, os números de desempenho e o que falta. Nunca dizer que passou um teste que não correu. Sem chaves, senhas nem perfis de assinatura no Git.
