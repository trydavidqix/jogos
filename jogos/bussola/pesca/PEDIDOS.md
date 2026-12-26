# Integração no Porto

A cena para jogar com F6 é `res://pesca/pesca.tscn`. Ela já traz o Porto completo.
Para a história usar a pesca no Porto existente, adicione só o controlador
`preload("res://pesca/pesca.gd").new()` como filho de Porto após o carregamento
da família. Evite instanciar o Porto duas vezes. A cena de início do jogo foi preservada.

- O píer oferece a ação automaticamente. Para iniciar por uma fala, use
  `comecar(porto.vila.menino, porto.vila.get_node("pier"))` com o menino no píer.
- `objetivo(quantos)` define a meta por saída. O padrão é um peixe.
- `pescou(peixe, tamanho)` envia o identificador da espécie e centímetros
  ao mostrar a captura. `terminou(quantos)` dispara ao completar a meta ou ao
  sair. O número inclui apenas os peixes dessa saída.
- `efeito(nome)` sinaliza as transições, incluindo `lanca`, `espera` (boia na água),
  `morde`, `luta`, `voltou`, `salto`, `mostra`, `cesto`, `guardado` e `caderno`.
  O controlador não reproduz áudio.
- O caderno em `user://pesca.cfg` registra o total e o maior exemplar de cada espécie.
  A tecla C ou Tab, o botão de cima do controle e o ícone de livro abrem e fecham.
  Esc ou o botão da direita do controle sai. A ação usa E, F, clique, toque ou o botão da esquerda.

Para conferir, execute `--headless --fixed-fps 60 --script res://testes/correr_pesca.gd`.
Para as fotos, execute `--resolution 1920x1080 --fixed-fps 60 --script res://pesca/fotos.gd -- <pasta> tudo`.
Para medir em tempo real, retire `--fixed-fps 60` e troque `tudo` por `medir`.
