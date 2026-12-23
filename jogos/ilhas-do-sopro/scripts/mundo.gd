extends Node3D
## Liga as pecas do mapa: objetivos, falas, puzzle, final.

const Arte := preload("res://scripts/arte.gd")
const T := preload("res://scripts/terreno.gd")
const INICIO := Vector3(0, 3.1, 114)
const LARGO := Vector3(0, 12, 10)

var _conversa := 0.0
var _visita := 0
var _pensar := 0.0

@onready var heroi: CharacterBody3D = $Heroi
@onready var camera: Camera3D = $Camera
@onready var lumi: Node3D = $Lumi
@onready var brisa: Node3D = $DonaBrisa
@onready var puzzle: Node = $Puzzle


## Antes do _ready dos filhos, para os farois ja lerem o progresso.
func _enter_tree() -> void:
	if Jogo.gravar_ativo:
		Jogo.carregar()


func _ready() -> void:
	add_to_group("mundo")
	$Hud.heroi = heroi
	$Sementes.heroi = heroi
	$Hud.definir_total($Sementes.total())
	camera.heroi = heroi
	heroi.camera = camera
	lumi.heroi = heroi
	brisa.add_child(Arte.modelo("dona_brisa"))
	var sinos: Array[Node3D] = []
	for s in $Sinos.get_children():
		s.puzzle = puzzle
		sinos.append(s)
	puzzle.registar(sinos)
	puzzle.resolvido.connect(_puzzle_feito)
	if not Jogo.cata_vento:
		$FarolTerraco.trancado = "Os sinos guardam este farol. Ouve a melodia e repete com o giro."
	for f: Node in [$FarolBaia, $FarolTerraco, $FarolAgulhas, $FarolGrande]:
		f.acendeu.connect(_farol)
	$Escuta.body_entered.connect(func(b: Node3D) -> void:
		if b == heroi and not Jogo.cata_vento:
			puzzle.mostrar_melodia())
	heroi.ir_para(Jogo.ponto if Jogo.tem_ponto else INICIO)
	camera.colar()
	lumi.global_position = heroi.global_position + Vector3(1, 2, 0)
	Som.musica(true)
	if not Jogo.tem_ponto:
		Jogo.dizer("Lumi", "Nilo, acorda! O vento parou em todas as ilhas.")
		Jogo.dizer("Lumi", "Vamos falar com a Dona Brisa. Segue a minha luz!")


func objetivo() -> Vector3:
	if not Jogo.farois.has("baia"):
		return $FarolBaia.global_position
	if not Jogo.farois.has("terraco"):
		return $FarolTerraco.global_position
	if not Jogo.farois.has("agulhas"):
		return $FarolAgulhas.global_position
	return $FarolGrande.global_position


## Para onde a Lumi voa: flor de regresso, caminho ou, no fim, a semente mais proxima.
func guia() -> Vector3:
	var p := heroi.global_position
	if Jogo.final_feito:
		var melhor := p
		var d := INF
		var todas: PackedVector3Array = $Sementes.posicoes
		for i in todas.size():
			if not Jogo.sementes.has(i) and p.distance_to(todas[i]) < d:
				d = p.distance_to(todas[i])
				melhor = todas[i]
		return melhor
	if p.x < -72.0:
		return Vector3(-125, 9, 20.5) if Jogo.farois.has("baia") else $FarolBaia.global_position
	if p.z < -95.0:
		return Vector3(9.5, 7, -143) if Jogo.farois.has("agulhas") else $FarolAgulhas.global_position
	var destino := 0
	if not Jogo.farois.has("baia"):
		destino = 1
	elif not Jogo.farois.has("terraco"):
		destino = 2
	elif not Jogo.farois.has("agulhas"):
		destino = 3
	var aqui := Vector2(p.x, p.z)
	if aqui.distance_to(Vector2(LARGO.x, LARGO.z)) < 9.0:
		return T.CAMINHOS[destino][1] if destino else objetivo()
	var perto := INF
	var alvo := objetivo()
	for c in T.CAMINHOS.size():
		var pts: Array = T.CAMINHOS[c]
		for i in pts.size() - 1:
			var a := Vector2(pts[i].x, pts[i].z)
			var b := Vector2(pts[i + 1].x, pts[i + 1].z)
			var t := clampf((aqui - a).dot(b - a) / (b - a).length_squared(), 0, 1)
			var d := aqui.distance_to(a.lerp(b, t))
			if d < perto:
				perto = d
				# O caminho 0 acaba no largo; os outros comecam nele.
				var frente := c == 0 or c == destino
				var k := i + 1 if frente else i
				if aqui.distance_to(Vector2(pts[k].x, pts[k].z)) < 4.0:
					k += 1 if frente else -1
				alvo = pts[k] if k >= 0 and k < pts.size() else (objetivo() if c == destino else LARGO)
	return alvo


func _puzzle_feito() -> void:
	Jogo.dar_cata_vento()
	Som.tocar("ferramenta")
	$FarolTerraco.trancado = ""
	$Hud.calar()
	Jogo.definir_ponto(Vector3(86, 15.2, -8))
	Jogo.dizer("Lumi", "Um cata-vento! Segura o botão de saltar no ar para planar.")
	Jogo.dizer("Lumi", "O farol abriu. Gira o cachecol ao pé dele!")


func _farol(id: String) -> void:
	nuvem(heroi.global_position + Vector3.UP)
	# Ponto fixo em frente a porta: o heroi pode ter acendido a meio de uma queda.
	for f: Node3D in [$FarolBaia, $FarolTerraco, $FarolAgulhas, $FarolGrande]:
		if f.id == id:
			Jogo.definir_ponto(f.global_position + Vector3(0, 0.2, 4.3 * f.scale.x))
	if id == "grande":
		Jogo.final_feito = true
		Jogo.gravar()
		Som.tocar("final")
		Jogo.dizer("Dona Brisa", "O vento voltou! E foste tu que o trouxeste, Nilo.")
		Jogo.dizer("Lumi", "Ainda há sementes de luz escondidas. Vamos explorar?")
		for i in 12:
			get_tree().create_timer(i * 0.35).timeout.connect(func() -> void:
				nuvem($FarolGrande.global_position + Vector3(randf_range(-8, 8), randf_range(6, 14), randf_range(-3, 8))))
	elif Jogo.todos_acesos():
		Jogo.dizer("Lumi", "Os três faróis brilham! Agora o Grande Farol, no centro.")
	else:
		Jogo.dizer("Lumi", "Já sinto uma brisa! Faltam %d." % (3 - Jogo.farois.size()))


func nuvem(p: Vector3) -> void:
	var c := CPUParticles3D.new()
	c.one_shot = true
	c.amount = 18
	c.lifetime = 0.8
	c.explosiveness = 0.95
	c.direction = Vector3.UP
	c.spread = 180.0
	c.initial_velocity_min = 2.0
	c.initial_velocity_max = 5.0
	c.gravity = Vector3(0, -3, 0)
	var m := SphereMesh.new()
	m.radius = 0.11
	m.height = 0.22
	m.radial_segments = 8
	m.rings = 4
	m.material = Arte.brilho([Color("ffd23f"), Color("ff8a5b"), Color("5fd6c4"), Color("ffc9ec")].pick_random(), 1.2)
	c.mesh = m
	add_child(c)
	c.global_position = p
	c.emitting = true
	c.finished.connect(c.queue_free)


func _process(delta: float) -> void:
	_pensar -= delta
	if _pensar <= 0.0:
		_pensar = 0.3
		lumi.alvo = guia()
	_conversa -= delta
	if _conversa <= 0.0 and heroi.global_position.distance_to(brisa.global_position) < 3.2:
		_conversa = 14.0
		var falas := ["Os três faróis apagaram-se. Baía a oeste, Terraço a leste, Agulhas a norte.",
			"Gira o cachecol para afastar os Resmungos. Eles só precisam de um abanão!",
			"Se caíres na água, a Lumi traz-te de volta. Explora sem medo."]
		if Jogo.final_feito:
			falas = ["Ouves? É o vento a dizer obrigado."]
		Jogo.dizer("Dona Brisa", falas[_visita % falas.size()])
		_visita += 1
