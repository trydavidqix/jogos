extends RefCounted

const PLANTAS := {
	"arbusto": preload("modelos/arbusto.res"), "feto": preload("modelos/feto.res"),
	"flor": preload("modelos/flor.res"), "coral": preload("modelos/coral.res"),
	"trepadeira": preload("modelos/trepadeira.res"), "beiral": preload("modelos/beiral.res"),
	"junco": preload("modelos/junco.res")
}
# Clareiras entre os canteiros preservam o contorno da trilha.
const CANTEIROS := [
	[-2.64,4.2,1.52,10],[3.55,3.8,1.32,8],[-1.42,.84,.72,5],
	[4.18,-2.,1.62,13],[-5.42,-.75,.98,8],[6.4,6.83,1.2,7],
	[-4.8,6.82,1.,7],[-8.,2.55,1.41,12],[2.67,-7.3,1.2,7],
	[2.26,-12.1,1.1,6],[-4.6,-11.8,1.56,13],[10.5,-8.13,1.4,12],
	[-7.6,-17.,1.25,8],[.93,-21.6,1.68,12],[6.77,-25.,1.4,9],
	[13.,-25.3,1.67,9],[1.,-32.62,1.16,7],[-9.,-39.,1.36,9],
	[-18.,-36.,1.7,11],[21.,-12.,1.3,8],[-12.,-14.,1.23,7],
	[-3.26,9.3,1.28,8],[4.,10.4,.84,4],[-12.,6.1,1.31,7]
]
const MACICOS := [
	[-6.3,1.66,1.06],[-11.8,2.38,.86],[5.91,2.3,.93],[7.38,-2.62,.73],
	[13.,-4.81,1.23],[15.,-1.6,.89],[-7.4,-12.,1.13],[-10.,-14.9,1.06],
	[-14.28,-2.69,1.14],[-15.,-10.4,.9],[14.5,-10.55,1.13],[19.,-8.3,1.22],
	[5.7,-18.95,.94],[18.,-19.,1.1],[-3.42,-20.4,1.1],[12.,-22.,1.31],
	[-20.,-13.,1.46],[-14.,-29.,1.54],[11.,-36.5,1.2],[17.7,-33.,1.2],
	[-8.12,-32.21,1.3],[-13.,-34.,1.63],[8.,13.4,1.3],[-11.,9.2,1.],
	[7.7,5.67,.67],[-17.,1.,.88],[22.,-3.85,1.2]
]
const Solo:=preload("solo_aldeia.gd")
const Mascara:=preload("mascara.gd")
const TERRESTRE:={"trilha":Vector2(1.23,INF),"casa":Vector2(.41,INF),"inclinacao":Vector2(0.,31.)}
var _solo: Solo
var _r := RandomNumberGenerator.new()
var _grupos := {}
var _materiais := {}

func plantar(aldeia: Node3D, terreno: Solo) -> void:
	_solo=terreno
	_r.seed=2935
	var jardim := Node3D.new()
	jardim.name="Jardim"
	aldeia.add_child(jardim)
	for i in CANTEIROS.size():
		var c: Array = CANTEIROS[i]
		var flor := "coral" if i%4==1 else "flor"
		for j in c[3]:
			_ponto(c,flor,c[2],_r.randf_range(.66,1.16))
	for c:Array in MACICOS:
		_ponto(c,"arbusto",.21,c[2])
		_ponto(c,"arbusto",1.24,c[2]*.74)
		for j in 4: _ponto(c,"feto",1.6,_r.randf_range(.73,1.21))
	for i in [0,1,3,5]: _fachada(aldeia,aldeia.CASAS[i])
	_finalizar(jardim)

# A margem é optativa. Usar em um terreno com água e o nível no mesmo referencial da altura.
func juncos(pai:Node3D,mascara:Mascara,area:Rect2,nivel:float,quantidade:int=90) -> int:
	_r.seed=31021
	var faixa:={"altura":Vector2(nivel-.12,nivel+.23),"inclinacao":Vector2(0.,18.),
		"casa":Vector2(.55,INF),"trilha":Vector2(1.32,INF),"espacamento":.36}
	var pontos:=mascara.espalhar(area,quantidade,faixa,7231)
	for p in pontos:
		_instanciar(p,"junco",_r.randf_range(.66,1.21))
	_finalizar(pai)
	return pontos.size()

func _ponto(c: Array,tipo: String,raio: float,esc: float) -> void:
	var p:=Vector2(c[0],c[1])+Vector2.from_angle(_r.randf()*TAU)*sqrt(_r.randf())*raio
	var solo:=_solo.amostra(p.x,p.y)
	if not Mascara.aceita(solo,TERRESTRE) or _solo.borda.x>.09: return
	if _solo.borda.y<1.5 and Solo.pedras(p)<.44*esc: return
	_instanciar(Vector3(p.x,solo.x-.023,p.y),tipo,esc)

func _instanciar(p:Vector3,tipo:String,esc:float) -> void:
	var xf:=Transform3D(Basis(Vector3.UP,_r.randf()*TAU).scaled(Vector3.ONE*esc),p)
	_agrupar(tipo,xf)

func _fachada(a:Node3D,c:Array) -> void:
	var casa:=Transform3D(Basis(Vector3.UP,c[2]),Vector3(c[0],a.altura(c[0],c[1])-.05,c[1]))
	var altura: float=c[5]-.52
	var x: float=-c[3]*.5+.81
	var parede:=Transform3D(Basis.from_scale(Vector3(1.,altura/2.1,1.)),Vector3(x,0.,c[4]*.5+.15))
	var telha:=Transform3D(Basis.IDENTITY,Vector3(x+.41,altura+.005,c[4]*.5+1.01))
	_agrupar("trepadeira",casa*parede)
	_agrupar("beiral",casa*telha)

func _agrupar(tipo:String,xf:Transform3D) -> void:
	var celula:=Vector2i(floori(xf.origin.x/22.),floori(xf.origin.z/22.))
	if not _grupos.has(celula): _grupos[celula]={}
	var setor:Dictionary=_grupos[celula]
	if not setor.has(tipo): setor[tipo]=[]
	setor[tipo].append(xf)

func _finalizar(pai:Node3D) -> void:
	for setor:Dictionary in _grupos.values():
		for tipo:String in setor:
			var trepa := tipo in ["trepadeira","beiral"]
			var flor := tipo in ["flor","coral"]
			var d:=35. if flor or tipo=="feto" else 44.
			if not _materiais.has(tipo):
				var m:=ShaderMaterial.new()
				m.shader=load("res://mundo/vegetacao/jardim.gdshader")
				m.set_shader_parameter("flexao",.014 if trepa else (.48 if flor else .18))
				m.set_shader_parameter("ate",d)
				_materiais[tipo]=m
			var mm:=MultiMesh.new()
			mm.transform_format=MultiMesh.TRANSFORM_3D
			mm.mesh=PLANTAS[tipo]
			mm.instance_count=setor[tipo].size()
			for i in mm.instance_count: mm.set_instance_transform(i,setor[tipo][i])
			var mi:=MultiMeshInstance3D.new()
			mi.multimesh=mm
			mi.name=tipo
			mi.material_override=_materiais[tipo]
			mi.extra_cull_margin=.44
			if not trepa: mi.visibility_range_end=d+16.
			if tipo!="arbusto": mi.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			pai.add_child(mi,true)
	_grupos.clear()
