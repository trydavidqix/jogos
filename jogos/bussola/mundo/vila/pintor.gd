extends "res://mundo/vila/oficina.gd"
## Acabamento exclusivo dos edifícios, cais e encosta.
# O alfa é o índice inteiro da camada, sem afetar a cor linear do vitral.
const Atlas:=preload("pintura/atlas.gd")
const PISO:=["dcbb98","f1d4ae","eac59d","d7b093","d1b195","e2be97","f3cd9c","b29079","b9987d","b69477","d0af8d"]
var bordas:=PackedVector2Array()
var metade:=Vector3.ZERO
var fibra:=2
var camada:=-1

static func pintar(shader:Shader) -> ShaderMaterial:
	var m:=ShaderMaterial.new()
	m.shader=shader
	m.set_shader_parameter("tintas",Atlas.obter())
	return m

func tipo(c:String) -> int:
	if c in [CAL,CAL2,"e4b587"]: return 0
	if c in ROCHA or c in ["9c8271","917268","d5b18a","8b7371","aa8e78","9a806f","967263","998377","877167","65524e","594f50","bb9470","692b20"]: return 1
	if c in BARRO or c in ["cb522c","873621","c56033"]: return 3
	if c in PISO: return 4
	if c in [FERRO,OURO,"474153","342536","504757","736770","605764","658572","b9843c","822c25","566688","427887","ffc55b","ffdc83","302332"]: return 5
	if c in [PANO,"d33526","fff3d4","ff4574","ed2058","d8327b","ff779e"]: return 6
	return 2

func _init() -> void:
	mat=pintar(preload("porto.gdshader"))

func cor(c:Variant) -> Color:
	if c is Color: return c
	if not cores.has(c):
		var tinta:=Color(c).srgb_to_linear()
		tinta.a=tipo(c)/255.0
		cores[c]=tinta
	return cores[c]

func variar(c:Variant,k:float) -> Color:
	var a:=cor(c)
	return Color(a.r*k,a.g*k,a.b*k,a.a)

func _canais_extras(a:Array) -> void:
	# Os objetos arrumáveis do sótão são reagrupados por índice, sem preservar UV.
	# Nesse caso a projeção métrica funciona sozinha, sem a máscara das quinas.
	if bordas.size()==v.size(): a[Mesh.ARRAY_TEX_UV]=bordas
	bordas=PackedVector2Array()

func face(pts:Array,c:Variant,guia:=O) -> void:
	var ton:=cor(c)
	if camada>=0: ton.a=camada/255.0
	elif roundi(ton.a*255.0)==2: ton.a=fibra/255.0
	var inicio:=v.size()
	super.face(pts,ton,guia)
	if v.size()==inicio: return
	if metade.x<=0:
		for i in pts.size(): bordas.append(Vector2.ZERO)
		return
	var n:Vector3=origem.basis.transposed()*ns[inicio]
	var lado:=n.abs().max_axis_index()
	for ponto:Vector3 in pts:
		var q:=ponto/metade
		bordas.append(Vector2(q.z,q.y) if lado==0 else (Vector2(q.x,q.z) if lado==1 else Vector2(q.x,q.y)))

func _e_pedra(c:Variant) -> bool:
	return (camada==1 or camada==8 or (c is String and tipo(c)==1)) and camada!=0

func caixa(p:Vector3,t:Vector3,c:Variant,h:=0.0) -> void:
	metade=(t*.5).max(Vector3.ONE*.0001)
	var sentido:Vector3=origem.basis[t.abs().max_axis_index()]
	fibra=[13,2,14][sentido.abs().max_axis_index()]
	super.caixa(p,t,c,h)
	metade=O
	fibra=2

func telha(a:Vector3,b:Vector3,r:float,c:Variant,n:=5) -> void:
	var falha:=sin(a.x*47.7+a.z*139.1+a.y*19.0)
	a+=Vector3(falha*.009,.019*falha,.025*falha)
	r*=1.0+.056*falha
	super.telha(a,b,r,c,n)
