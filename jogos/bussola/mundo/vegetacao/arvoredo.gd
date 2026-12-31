extends RefCounted

const Solo:=preload("solo_aldeia.gd")
const Mascara:=preload("mascara.gd")
const PORTE:={"trilha":Vector2(1.85,INF),"inclinacao":Vector2(0.,37.),"casa":Vector2(1.15,INF)}
const RAIZ := "res://mundo/vegetacao/"
const ESPECIES := ["cajueiro","amendoeira","coqueiro"]
const MODELOS := RAIZ+"modelos/"
# x,z, espécie, variação, tamanho, giro. Abertura para o farol no eixo da trilha.
const GRUPOS := [
	[-5.65,.61,0,0,.99,-.48],[9.2,-6.3,1,0,.92,-1.85],
	[-8.2,-15.5,1,1,1.18,.46],[-18.6,.24,0,1,1.11,1.08],
	[16.9,-19.8,0,1,.99,-.92],[-14.,-31.,1,1,1.02,0.],
	[15.75,-38.,0,0,1.09,-2.],[-30.,-10.,1,0,1.2,2.],
	[31.,-26.,2,1,1.03,.7],[-27.,-38.,0,1,1.15,-1.6],
	[24.,-46.,1,0,1.,.51],[-3.,-54.,1,1,1.33,1.4],
	[36.,-40.,2,1,.96,-1.],[-38.,-30.,2,0,1.3,.5],
	[-21.,-4.,2,0,1.18,1.],[-22.3,-4.8,2,1,.89,-.77],
	[17.9,-10.4,2,0,1.15,2.8],[20.7,-9.6,2,1,.97,.85],
	[11.3,-22.,0,0,.78,.9],
	[29.2,-4.7,1,0,.87,-.2],[-21.,-29.,0,0,1.2,1.],
	[30.,-21.1,2,0,1.4,1.35],[-28.,-24.,1,1,1.15,2.],
	[22.5,6.1,0,0,1.07,-1.65],[-10.6,9.3,1,0,.89,2.4],
	[-15.,12.,2,1,.97,.75],[-13.,14.,2,0,1.03,1.3],
	[10.,14.,0,1,.87,.94],[15.2,22.,1,1,1.05,.8],
	[-34.,8.,1,1,1.18,.48],[-29.,6.,0,0,.87,-.65],
	[35.,-14.,1,1,1.22,1.3],[-33.,-37.,0,0,.96,2.47],
	[-24.,-52.,1,0,1.3,2.8],[8.,-52.,0,0,1.22,1.5],
	[26.,-49.,2,1,1.26,-1.4],[30.,-47.,2,0,1.2,.3],
	[38.,-33.,1,0,1.22,0.],[-8.,-59.,0,1,1.31,-.3],
	[49.,-20.,0,0,1.35,2.],[41.,9.,2,0,1.32,-1.],
	[-45.,-8.,1,0,1.35,-1.4],[-44.,-17.,2,1,1.62,1.],
	[-42.,-16.,2,0,1.38,1.2],[-32.,-44.,2,1,1.31,.32],
]
var _casca: Array[ShaderMaterial] = []
var _copa := ShaderMaterial.new()
var _solta := ShaderMaterial.new()
var _lotes := {}
var _limites := {}

func plantar(aldeia:Node3D) -> void:
	var bosque := Node3D.new()
	bosque.name="Arvoredo"
	aldeia.add_child(bosque)
	var solo:=Solo.new(aldeia)
	for q:Array in GRUPOS:
		if not Mascara.aceita(solo.mascara.medir(Vector2(q[0],q[1])),PORTE): continue
		arvore(bosque,q[2],q[3],Vector3(q[0],aldeia.altura(q[0],q[1])-.065,q[1]),q[4],q[5],aldeia.altura)

func _tintas() -> void:
	_copa.shader=load(RAIZ+"copa.gdshader")
	_copa.set_shader_parameter("pincel", ImageTexture.create_from_image(preload("modelos/folhagem.res")))
	_solta.shader=load(RAIZ+"solta.gdshader")
	for tipo in 2:
		var casca := ShaderMaterial.new()
		casca.shader=load(RAIZ+"casca.gdshader")
		casca.set_shader_parameter("casca", ImageTexture.create_from_image(preload("res://mundo/vila/casca.res") if tipo==0 else preload("res://mundo/vila/fibra.res")))
		casca.set_shader_parameter("tintas",preload("res://mundo/vila/pintura/atlas.gd").obter())
		casca.set_shader_parameter("palma",tipo==1)
		_casca.append(casca)

## Uma arvore em qualquer lugar. altura(x,z) diz onde as folhas soltas pousam.
func arvore(bosque:Node3D, especie:int, variante:int, lugar:Vector3, esc:float, giro:float, altura:Callable, fisica:=true) -> StaticBody3D:
	if _casca.is_empty(): _tintas()
	var nome: String = ESPECIES[especie]+str(variante)
	var arv := StaticBody3D.new()
	arv.name=nome
	arv.position=lugar
	arv.rotation.y=giro
	bosque.add_child(arv,true)
	var chave := nome+"_lod0_copa"
	for lod in 3:
		for parte: String in ["casca","copa"]:
			var id := nome+"_lod%d_"%lod+parte
			if not _lotes.has(id): _lotes[id]=load(MODELOS+id+".res")
			var m := MeshInstance3D.new()
			m.name=parte+"LOD"+str(lod)
			m.mesh=_lotes[id]
			m.scale=Vector3.ONE*esc
			m.material_override = _copa if parte=="copa" else _casca[int(especie==2)]
			# Centro comum de visibilidade, sem defasar casca e folhas.
			if not _limites.has(nome):
				var copa: ArrayMesh = load(MODELOS+chave+".res")
				_limites[nome]=copa.get_aabb().merge(m.mesh.get_aabb()).grow(.58)
			m.custom_aabb=_limites[nome]
			m.visibility_range_begin = [0.,20.,40.][lod]*esc
			m.visibility_range_end = [20.,40.,0.][lod]*esc
			arv.add_child(m)
	if fisica: _colisao(arv,especie,variante,esc)
	if especie!=2 and fisica: _queda(arv,_lotes[chave],esc,altura)
	return arv

func _colisao(arv: StaticBody3D, especie: int, variante: int, esc: float) -> void:
	var ponta := Vector3(.26,2.23,-.32)
	if especie==2:
		var t:=2.23/(8.15 if variante==0 else 6.27)
		var d:=(t*t*.65+sin(t*2.52))*(1.15+variante*.92)
		ponta=Vector3(d*cos(.51+variante),2.23,-d*sin(.51+variante))
	else:
		ponta=Vector3(.26*(1.+.48*variante),2.23,-.314).rotated(Vector3.UP,.2+variante*2.7)
	var f:=CollisionShape3D.new()
	var forma:=CapsuleShape3D.new()
	forma.radius=(.25 if especie==2 else .405)*esc
	forma.height=ponta.length()*esc+forma.radius*1.8
	f.shape=forma
	f.position=ponta*.5*esc
	f.basis=Basis(Quaternion(Vector3.UP,ponta.normalized()))
	arv.add_child(f)

func _queda(arv: StaticBody3D, copa: ArrayMesh, esc: float, altura: Callable) -> void:
	var pts: PackedVector3Array = copa.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
	var folhas := MultiMesh.new()
	folhas.transform_format=MultiMesh.TRANSFORM_3D
	folhas.use_custom_data=true
	folhas.mesh=preload("modelos/solta.res")
	folhas.instance_count=13
	for i in folhas.instance_count:
		var p := pts[(i*383+int(absf(arv.position.x)*81.))%pts.size()]*esc
		var q := arv.transform*p
		folhas.set_instance_transform(i,Transform3D(Basis.IDENTITY,p))
		folhas.set_instance_custom_data(i,Color(fposmod(p.x*7.9,.999),q.y-altura.call(q.x,q.z),0.))
	var mi:=MultiMeshInstance3D.new()
	mi.name="FolhasSoltas"
	mi.multimesh=folhas
	mi.material_override=_solta
	mi.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.visibility_range_end=30.
	mi.extra_cull_margin=6.
	arv.add_child(mi)
