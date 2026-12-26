extends Node3D
## Peça autônoma. A mesma malha da captura, sem movimento, recebe cor de fritura.
const TIPOS=preload("res://pesca/lance.gd").TIPOS
const Louca=preload("louca.gd")
@export_enum("pescada","tucunare","tambaqui","dourada","peixe-lua-das-mares") var especie:=0
var peixe:=MeshInstance3D.new()
var crosta:=ShaderMaterial.new()
var travessa:MeshInstance3D
var panela:MeshInstance3D
var pa:MeshInstance3D
var colher:MeshInstance3D
var cone:MeshInstance3D
var graos:MeshInstance3D
var volta:MeshInstance3D
var oleo:MeshInstance3D
var pitada:MeshInstance3D

func _ready() -> void:
	Louca.new().montar(self)
	crosta.shader=preload("fritura.gdshader")
	peixe.material_override=crosta
	peixe.name="Peixe"
	peixe.scale=Vector3.ONE*.422
	add_child(peixe)
	escolher(TIPOS[especie])

func escolher(tipo:StringName) -> void:
	especie=maxi(0,TIPOS.find(tipo))
	peixe.mesh=preload("res://pesca/peixes.gd").new().criar(especie)
	animar(3,1.)

func animar(gesto:int,t:float) -> void:
	var a:=clampf(t,0.,1.)
	var p:=Louca.PEIXE
	var l:float=[.044,.051,.059,.038,.066][especie]
	var h:=.026+l
	panela.visible=gesto==0
	travessa.visible=not panela.visible
	colher.visible=gesto==1
	cone.visible=gesto==2
	graos.visible=cone.visible and a>0. and a<.97
	oleo.visible=panela.visible and a>.32
	oleo.position=p+Vector3.UP*(.034+.009*absf(sin(a*42.)))
	oleo.rotation.y=a*.38
	pitada.visible=gesto==3 or (gesto==2 and a>.44)
	pitada.position.y=h-.076+l-.011
	pitada.rotation.y=.36
	var queda:=1.-smoothstep(.0,.38,a) if panela.visible else 0.
	peixe.position=p+Vector3(-.011*queda,h+.164*queda,-.016*queda)
	peixe.rotation=Vector3(-PI*.5,.36,.15*queda)
	pa.visible=panela.visible and a<.35
	if pa.visible:
		pa.rotation=Vector3(-.15*queda,.36,.02)
		pa.position=peixe.position-Vector3.UP*(l+.007)+Vector3(.194,.018,.382)*smoothstep(.0,.32,a)
		pa.scale=Vector3.ONE*maxf(.001,1.-smoothstep(.16,.35,a))
	crosta.set_shader_parameter("dourado",smoothstep(.35,.91,a) if panela.visible else 1.)
	var r:=a*TAU*1.72
	volta.rotation.y=-r if colher.visible else 0.
	colher.position=Louca.ACAI+Vector3(.072*cos(r),.126,.072*sin(r))
	colher.rotation=Vector3(.28*sin(r),-r,-.35*cos(r))
	var q:=Vector3(.085*sin(a*8.),.0,.024*sin(a*13.))
	cone.position=p+q+Vector3.UP*.243
	cone.rotation.z=-.42
	graos.position=p+q+Vector3.UP*(.089+.009*cos(a*89.))
