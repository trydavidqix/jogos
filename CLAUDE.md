# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

As regras, comandos e arquitetura são comuns a todos os agentes e vivem no `AGENTS.md`. Mudar lá, não aqui.

@AGENTS.md

## Só para Claude
- Ver o jogo de navegador: `preview_start` com o nome `navegador-claude` na pasta do Claude (porta 5181) ou `navegador` em `E:/Jogos` (definidos em `.claude/launch.json`). O separador já aberto pode estar a ser usado pelo utilizador: testar num separador próprio e repor `localStorage['heroi-xp-v1']` no fim.
- Com o separador escondido o jogo não anima. Em desenvolvimento existe `window.jogo`: avançar à mão com `jogo.quadro(1/60)` e enviar teclas com `KeyboardEvent` em `window`.
- O utilizador não usa o Blender: mostrar o resultado no navegador ou em imagens.
