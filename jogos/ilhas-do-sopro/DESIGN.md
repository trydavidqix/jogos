# Ilhas do Sopro

Jogo 3D original, pessoal, para uma criança. Nome, personagens, mapa, visual e música são próprios.
Não usar nomes, personagens, objetos, melodias, sons, níveis ou interfaces de jogos existentes, nem versões parecidas.

**História:** o vento parou. Nilo, menino de capa amarela e cachecol comprido, e Lumi, lagartixa-mariposa que brilha, reacendem três faróis e depois o Grande Farol.

**Ações:** andar, saltar, girar o cachecol (afasta Resmungos, toca sinos, acende faróis) e, com o cata-vento, planar.

| Região | Diversão |
|---|---|
| Vila da Concha (sul) | Começo calmo, conversa com Dona Brisa |
| Baía dos Ecos (oeste) | Plataformas vistas de lado, flores que lançam |
| Terraço dos Sinos (leste) | Repetir uma melodia de sinos; dá o cata-vento |
| Agulhas (norte) | Ilhotas altas, só se chega a planar |
| Grande Farol (centro) | Final, com os três faróis acesos |

**Para criança:** sem fim de jogo, cair na água devolve ao último chão seguro, 4 corações-folha, textos curtos.

## Contrato entre scripts (Godot 4.8, GDScript com tipos, sem class_name)

Autoload `Jogo` (scripts/jogo.gd), Codex:
- sinais: `mudou`, `farol_aceso(id: String)`, `ferramenta_obtida`, `fala(nome: String, texto: String)`, `vida_mudou(vida: int)`
- `const VIDA_MAX := 4`, `const FAROIS := ["baia", "terraco", "agulhas"]`
- `var vida`, `var sementes: Dictionary` (indice int -> true), `var farois: Dictionary` (id -> true), `var cata_vento: bool`, `var final_feito: bool`, `var ponto: Vector3`, `var tem_ponto: bool`, `var gravar_ativo := true`, `var caminho := "user://progresso.json"`
- `apanhar(indice: int) -> bool` (false se já apanhada), `acender(id: String) -> bool`, `todos_acesos() -> bool`, `dar_cata_vento()`, `ferir(n := 1) -> bool` (true se a vida chegou a 0), `curar(n := 1)`, `dizer(nome, texto)`, `definir_ponto(p: Vector3)`, `gravar()`, `carregar() -> bool`, `reiniciar()`
- gravação atómica (ficheiro temporário e rename), com `versao`, resistente a ficheiro estragado ou tipos errados. Agrupa gravações: no máximo uma por segundo.

Autoload `Som` (scripts/som.gd), Codex:
- `tocar(nome: String, tom := 1.0)`, `tocar_em(nome: String, pos: Vector3, tom := 1.0)`, `musica(ligada: bool)`; grupo fixo de leitores; nome desconhecido só gera `push_warning`.
- nomes: salto, girar, semente, sino, farol, ferir, poof, flor, planar, ferramenta, passo, fala, final

`scripts/sementes.gd` (MultiMeshInstance3D), Codex:
- `@export var posicoes: PackedVector3Array`, `@export var malha: Mesh`, `var heroi: Node3D`
- um só MultiMesh; roda e flutua (com pouco custo por quadro); apanha a menos de 1.1 m do heroi (+0.7 m em Y); esconde as já apanhadas em `Jogo.sementes`; toca "semente" com tom a subir quando apanhadas em sequência.
- `func total() -> int`; reage a `Jogo.reiniciar()` pelo sinal `mudou`.

`scripts/puzzle_sinos.gd` (Node3D), Codex:
- `signal resolvido`; `@export var ordem: PackedInt32Array = [0, 2, 1, 3]`; `var sinos: Array[Node3D]` preenchido por `registar(sinos)`; cada sino tem `func soar(certo: bool) -> void` e `var indice: int`
- `bater(indice: int)`: certo avança, errado recomeça (se o errado for o primeiro da ordem, conta como primeiro); depois de 2 erros dá pista fazendo soar o próximo sino; `mostrar_melodia()` toca a ordem, 0.6 s entre notas, e ignora batidas enquanto toca; se `Jogo.cata_vento` já for true começa resolvido e não volta a emitir.
- tons por índice: 1.0, 1.125, 1.25, 1.5
