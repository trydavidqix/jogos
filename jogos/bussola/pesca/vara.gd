extends Node3D
const Oficina := preload("res://mundo/vila/oficina.gd")
const Z := Vector3.BACK
const Y := Vector3.UP
const X := Vector3.RIGHT
var bambu: MeshInstance3D
var boia: MeshInstance3D
var fio: MeshInstance3D
var verniz := ShaderMaterial.new()
var seda := ShaderMaterial.new()
var comprimento: float
var curva := .05
var ponta: Vector3

func montar(grande: bool) -> void:
	var o := Oficina.new()
	comprimento = 2.19 if grande else 1.68
	var cabo := "794023" if grande else "9e4228"
	var fita := "135165" if grande else "b73022"
	for i in 12:
		var a := i/12.0
		var b := (i+1)/12.0
		var grossura := lerpf(.022,.008,a)
		var base := Z*a*comprimento
		o.tubo(base, Z*b*comprimento, grossura, "ce8436" if i%2 else "edac47",9,grossura-.001)
		o.tubo(base,base+Z*.013,grossura+.003,"764324",9)
		o.tubo(base+Z*.013,base+Z*.022,grossura+.004,"ffdf74",9)
	o.tubo(-Z*.203,Z*.113,.026,cabo,10)
	for i in 16:
		var a := (-.197+.019*i)*Z
		o.tubo(a,a+Z*.012,.027,fita if i in [0,1,13,14,15] else "c5783b",9)
	for c: float in [-.203,.104,comprimento-.056]:
		o.tubo(Z*c,Z*(c+.023),.029 if c<1. else .015,"f9c459",10)
	o.tubo(Z*(comprimento-.033),Z*comprimento,.014,fita,8)
	bambu = o.juntar(self,"Bambu")
	verniz.shader = preload("bambu.gdshader")
	verniz.set_shader_parameter("comprimento",comprimento)
	bambu.material_override = verniz
	bambu.extra_cull_margin = 2.4
	# Boia de cortiça pintada e anzol de latão.
	o.torno(Vector3.ZERO,[-.103,.02,-.033,.067,.017,.066,.06,.053,.085,.023],"fff4c4",12)
	o.torno(Vector3.ZERO,[.012,.07,.058,.056,.091,.022],"ffa721" if grande else "fc3818",12)
	o.tubo(-Y*.108,Y*.196,.012,"633125",8)
	o.bola(Y*.19,Vector3.ONE*.031,"ffca32")
	o.tubo(-Y*.35,-Y*.105,.003,"b29864",5)
	o.fio([-Y*.35,-Y*.397,Vector3(.013,-.407,0),Vector3(.032,-.396,0),Vector3(.03,-.378,0)],.004,"664134",6)
	o.tubo(Vector3(.03,-.378,0),Vector3(.021,-.389,0),.005,"563621",5,.0005)
	boia=o.juntar(self,"Cortica",0,false)
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 25:
		for j in 2:
			s.set_uv(Vector2(i/24.0,j))
			s.add_vertex(Vector3(i/24.0,j,0))
		if i<24:
			for k in [0,1,2,2,1,3]: s.add_index(2*i+k)
	fio = MeshInstance3D.new()
	fio.mesh = s.commit()
	fio.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	fio.extra_cull_margin = 14
	seda.shader = preload("linha.gdshader")
	seda.set_shader_parameter("grossura",.005 if grande else .008)
	fio.material_override = seda
	add_child(fio)

func inclinar(p: Vector3, angulo: float, rumo: float, arco: float) -> void:
	curva = maxf(arco,.012)
	bambu.transform = Transform3D(Basis(Y,rumo)*Basis(X,-angulo),p)
	verniz.set_shader_parameter("curva",curva)
	ponta = bambu.transform * (Vector3(0,cos(curva)-1,sin(curva))*(comprimento/curva))

func estender(pos: Vector3, tensao: float, frouxa: float) -> void:
	boia.position = pos
	boia.rotation.z = .085*sin(pos.z*3.4+pos.y*3.0)
	fio.position = ponta
	seda.set_shader_parameter("fim",pos+Y*.165-ponta)
	seda.set_shader_parameter("tensao",tensao)
	seda.set_shader_parameter("folga",frouxa)
