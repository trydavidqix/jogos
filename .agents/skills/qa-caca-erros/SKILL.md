---
name: qa-caca-erros
description: Caça-erros da Bússola das Marés, método passo a passo. Ler registos e código à procura de erros, avisos, fugas de memória e regressões escondidas. Usar em cada versão, antes dos testes longos.
---

# Caça-erros

Ler primeiro a skill `qa-bussola` (gravidade, ficha, nuvem e entrega).

## Método
1. **Registo limpo:** importar e abrir cada cena do percurso; juntar todos os `ERROR`, `WARNING`, `SCRIPT ERROR`, `SHADER ERROR`, "Leaked instance", "Orphan". Agrupar por causa, com a primeira linha da pilha. A meta é zero erros; cada aviso que fica tem explicação.
2. **Referências:** todo `res://` em `.gd`, `.tscn`, `.tres` e shaders existe e com a mesma caixa das letras (no Windows passa, no ficheiro exportado falha).
3. **Código, à procura do que rebenta em jogo:** nó usado depois de `queue_free`; `await` que continua com o nó já fora da árvore; sinal ligado duas vezes; `get_node` que pode dar nulo; índice fora da lista; divisão por zero; conta que depende dos quadros em `_process` sem `delta`; estado global que não volta ao início ao recomeçar; `Resource` partilhado e alterado.
4. **Fugas:** entrar e sair de cada lugar 20 vezes; objetos, nós órfãos e memória têm de estabilizar (`Performance.get_monitor`).
5. **Regressão:** todas as `testes/correr_*.gd` na versão anterior e na nova, lado a lado. Falha nova é defeito; falha antiga fica dita como antiga, com prova.
6. **Teste que mente:** para cada suíte crítica, estraga de propósito o que ela vigia, na tua cópia. Se continuar a passar, a suíte é o defeito.
7. Suspeita lida no código vira ficha só depois de um teste mínimo a provar; sem isso vai para a lista SUSPEITAS, à parte.

## Barra na hora
`SCRIPT ERROR` ou erro de shader no percurso, ficheiro em falta, fuga que cresce sempre, suíte nova a falhar.

## Entrega
Os ficheiros comuns da `qa-bussola`.
