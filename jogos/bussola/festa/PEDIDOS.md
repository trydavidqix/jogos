# Entrada pela taverna

Para jogar direto, abra `res://festa/festa.tscn` com F6. Ela já inclui o Porto. 
Para integrar na história, use só o controlador. Na cena do Porto já pronta, 
depois de criar os quatro moradores, instancie uma vez:

```gdscript
var aniversario = preload("res://festa/festa.gd").new()
add_child(aniversario)
```

Na ação do arco central da taverna, com o menino no cais, chame 
`aniversario.entrar(self)` em Porto. Use `vila.get_node("taverna")` como referência.
Condição da interação no ensaio:

```gdscript
if aniversario.modo == "fora" and not vila.dentro and vila.menino.global_position.distance_to(vila.get_node("taverna").global_position) < 2.43 and Input.is_action_just_pressed(&"agir"):
	aniversario.entrar(self)
```

Deixe a pesca livre e o caderno fechado antes de entrar. Reserve as interações
da praça enquanto `aniversario.modo != "fora"`. O botão na porta interna
chama `sair()` e devolve a dupla à frente do arco.

- Na captura da pesca, atribua `aniversario.peixe_da_vez = peixe` com o ID recebido
  em `pescou`. O fogão oferece os três gestos com essa espécie. Para começar por
  uma fala em vez de ir ao fogão, use `aniversario.cozinhar(peixe)`.
- `prato_pronto` dispara depois da farinha. A próxima ação serve o prato e
  chama `comemorar()`. A história também pode chamar diretamente.
- `velas_apagadas` dispara no sopro. `festa_acabou` dispara depois das palmas,
  com os controles devolvidos. Pular conclui os sinais que faltam uma única vez.
  A sala permanece decorada. Para alternar a arrumação fora da cena use `festa(bool)`.
- `efeito(nome)` emite porta, panela, mexer, farinha, prato, parabens, sopro e fim.
  Não há reprodução de som.

Ação com E ou F, botão esquerdo do grupo frontal do controle ou toque no convite.
Esc ou botão direito desse grupo para voltar da cozinha ou pular o aniversário.
No computador também é possível clicar nos convites.

## Conferência

- `--headless --fixed-fps 60 --script res://testes/correr_festa.gd`
- `--resolution 1920x1080 --fixed-fps 60 --script res://festa/fotos.gd -- <pasta>`
- `--resolution 1920x1080 --script res://festa/fotos.gd -- <pasta> medir` (tempo real)
