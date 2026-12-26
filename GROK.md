# Instruções para o Grok: iPhone e iPad

O David pediu que o Grok faça a versão de iPhone e iPad. Responder em português do Brasil. Ler também `AGENTS.md` e `jogos/bussola/README.md`.

O jogo atual é **"Bússola das Marés"** (`jogos/bussola`, Godot 4.8). O jogo de navegador e `jogos/ios` ficam guardados: não apagar nem continuar.

## Onde trabalhar
- O jogo de PC está no ramo `bussola-das-mares`. É do Claude: ler dele, nunca enviar para ele.
- O Grok trabalha no ramo `grok-ios`. Antes de cada sessão: `git fetch` e `git merge origin/bussola-das-mares`.
- Não mudar `historia/`, `mundo/`, `personagens/` nem o visual: se for preciso, escrever o pedido na descrição do pull request. O que é só de celular fica em `jogos/bussola/celular/` (pasta nova) e nas opções `.mobile` e `.ios` de `project.godot`.
- Commits pequenos com o prefixo `ios:`. Nunca `push --force`, nunca apagar ramos.

## O que fazer
1. **Abrir e jogar** o projeto no Godot 4.8 (primeiro importar) e criar a exportação de iOS. Chaves, equipe e perfis de assinatura ficam fora do Git.
2. **Controles de toque**: alavanca em baixo à esquerda, câmera a arrastar no lado direito, botões em baixo à direita (pular, correr, agir, trocar menino/mico) só quando a cena os usa. Enviar as mesmas ações que `jogador/entradas.gd` já lê. Alvos com pelo menos 44 pontos e margens seguras respeitadas.
3. **Avisos de botão**: no toque, mostrar o botão da tela em vez de tecla ou controle.
4. **Desempenho**: o PC usa Forward+ e o celular o renderizador Mobile. Medir num aparelho e baixar resolução, sombras, vegetação e malha do mar até 30 quadros por segundo no médio e 60 no bom, sem mudar o visual.

## Estado do jogo
- Jogável do começo: abertura, vila, pesca, festa, volta para casa e oficina.
- Pronto por partes, ainda não ligado do começo ao fim: noite, travessia, farol, barco, recife, cidade, ferraria, preparativos e baleia. Cada parte tem o seu teste em `jogos/bussola/testes/`. Faltam peças e estas partes ainda vão mudar: começar pela vila.
- Nenhuma parte foi medida num celular.

## Como entregar
Pull request de `grok-ios` com imagens, aparelho usado, quadros por segundo medidos e o que falta. Nunca dizer que passou um teste que não correu. Nada de dados pessoais, chaves ou senhas. O roteiro é privado e não está no repositório: não inventar história.
