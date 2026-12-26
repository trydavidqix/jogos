extends Node3D
## Pivô na linha d'água. A proa aponta para +X local.
## O controlador pode tomar a raiz e desativar a oscilação de atracação.
@export var atracado:=true
@export var simples:=false
@export var fase:=0.0
var casco:=Node3D.new()

func _ready() -> void:
	casco.name="Casco"
	add_child(casco)
	preload("estaleiro.gd").new().equipar(casco,simples)
	set_process(atracado)

func _process(dt:float) -> void:
	if not atracado:
		casco.transform=Transform3D.IDENTITY
		set_process(false)
		return
	fase+=dt
	casco.position.y=.065*sin(fase*1.1)+.027*sin(fase*2.35)
	casco.rotation.x=.047*cos(fase*1.192)
	casco.rotation.z=.024*sin(fase*1.44)
