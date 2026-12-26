extends Node3D
## Amostra jogável: o menino e o mico a passear na aldeia. Correr com: godot --path . res://mundo/aldeia/passeio.tscn
const JOGO:=preload("res://mundo/jogo.gd")
const Aldeia:=preload("aldeia.gd")
var menino:CharacterBody3D
var mico:CharacterBody3D
var camera:Node3D

func _ready() -> void:
	var a:=Aldeia.new()
	add_child(a)
	Aldeia.ceu(self)
	menino=Jogador.new()
	menino.name="Menino"
	menino.add_child(JOGO._capsula(.24,1.2))
	menino.add_to_group(&"jogador")
	menino.nivel_agua=-1000.
	menino.altura_peito=.8
	menino.velocidade_andar=2.6
	menino.velocidade_correr=5.6
	menino.velocidade_planar_horizontal=6
	menino.velocidade_salto=8.2
	menino.gravidade=22
	JOGO.veste(menino,"res://personagens/menino.glb",Color(.87,.55,.40),.65,1.39)
	menino.position=Vector3(.9,a.altura(.9,6.)+.1,6.)
	add_child(menino)
	mico=Companheiro.new()
	mico.name="Mico"
	mico.add_child(JOGO._capsula(.16,.6))
	mico.jogador=menino
	mico.encaixe_costas=JOGO._encaixe(menino.get_node("Corpo"),&"peito",Vector3(0,.63,.19))
	mico.altura_quadril=.22
	mico.velocidade_andar=2.6
	mico.velocidade_correr=6.4
	mico.velocidade_passear=1.1
	mico.distancia_lado=.9
	mico.distancia_atras=.5
	mico.velocidade_salto=7.6
	mico.gravidade=22
	JOGO.veste(mico,"res://personagens/mico.glb",Color(.42,.28,.27),.21,.45)
	mico.position=menino.position+Vector3(1.,.1,.2)
	add_child(mico)
	camera=CameraOrbital.new()
	camera.alvo=menino
	camera.deslocamento_alvo=Vector3(0,1.05,0)
	camera.distancia_base=3.9
	camera.distancia_min=1.8
	add_child(camera)
	camera.camera.far=1500.
	mico.camera=camera.camera
