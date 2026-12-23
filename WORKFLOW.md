# Workflow: jogo 3D no navegador

Regras, comandos e limites de peso: `AGENTS.md`. Dono de cada ficheiro: `jogos/navegador/CONTRATO.md`.

## Ciclo de cada tarefa
1. Atualizar a pasta do agente: `git fetch` e `git merge origin/main`.
2. Uma frase com o que muda e como se vê que funciona.
3. Fazer, só nos ficheiros da sua área.
4. `npm test`, `npm run build` e abrir a página no navegador.
5. Commit, push do ramo e PR para `main`.
6. O Claude ou o David conferem e juntam.

## Blender ou Sculta?
| Precisas de | Usa |
|---|---|
| Pilar, tubo, engrenagem, porta, blockout | Sculta |
| Personagem, rocha, planta, tecido | Blender |
| Rig, animação, bake de texturas | Blender |
| Objeto realista já pronto | Poly Haven |

## GitHub Actions
`navegador.yml` corre os testes e a compilação em cada PR e em cada junção no `main` que mexa em `jogos/navegador`, em Linux. O repositório é privado e usa a quota mensal da conta; sem cartão associado, ao acabar a quota os testes param e não há cobrança.

## Noutro PC
1. Node 26, Git, Blender 5.3, Python e `uv`.
2. `sculta.exe` v0.4.7 (releases do GitHub) em `ferramentas/bin`.
3. `ferramentas/instalar.ps1` instala o addon MCP do Blender, que só funciona com o Blender aberto.
4. Criar a pasta de cada agente: `git worktree add _agentes/<nome> <nome>` e `npm ci` em `jogos/navegador`.
