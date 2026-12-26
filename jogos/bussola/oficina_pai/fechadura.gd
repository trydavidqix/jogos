extends "res://mundo/vila/oficina.gd"
## Sobrebatente móvel. A porta da rua continua na malha original atrás do vão escuro.
const PE:=Vector3(14.23,1.98,.241)
var base:=Node3D.new()
var folha:=Node3D.new()
var chave:=Node3D.new()
var lingueta:=Node3D.new()
var camera:=Camera3D.new()
var espia:SubViewport
var visor:MeshInstance3D
var interior:Camera3D

func montar(raiz:Node3D) -> void:
	raiz.add_child(base)
	base.name="Entrada"
	base.position=PE
	base.add_child(camera)
	camera.near=.04
	base.add_child(folha)
	folha.position=X*.713
	folha.add_child(chave)
	folha.add_child(lingueta)
	batente(AZ)
	caixa(Vector3(.0,1.06,-.035),Vector3(1.45,2.127,.029),"180f19")
	for lado in [-1,1]:
		caixa(Vector3(.795*lado,1.064,-.09),Vector3(.158,2.126,.285),AZ,.01)
		caixa(Vector3(.784*lado,.154,.095),Vector3(.181,.312,.107),ANIL,.021)
	caixa(Vector3(0,2.214,-.089),Vector3(1.87,.163,.216),AZ)
	juntar(base,"Aro")
	# A face atrás da folha recebe uma vista real da oficina, renderizada só ao abrir.
	visor=MeshInstance3D.new()
	visor.position=Vector3(0,1.062,-.014)
	visor.mesh=QuadMesh.new()
	visor.mesh.size=Vector2(1.43,2.117)
	visor.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	visor.hide()
	base.add_child(visor)
	local(-X*.713+Z*.047)
	porta("a3402c")
	for a in [.29,1.87]:
		caixa(Vector3(.0,a,.074),Vector3(1.41,.138,.059),FERRO,.015)
		for i in 6: bola(Vector3((i-2.5)*.229,a,.109),Vector3.ONE*.021,OURO,6)
		tubo(Vector3(.709,a-.113,.057),Vector3(.709,a+.113,.057),.048,FERRO)
	caixa(Vector3(-.356,1.041,.059),Vector3(.66,.129,.072),FERRO,.017)
	caixa(Vector3(-.413,.924,.108),Vector3(.32,.357,.071),FERRO,.043)
	for i in [-1,1]:
		for j in [-1,1]: bola(Vector3(-.413+i*.114,.924+j*.125,.153),Vector3.ONE*.018,OURO,6)
		caixa(Vector3(-.413+.197*i,1.048,.173),Vector3(.093,.18,.116),"484455",.013)
	aro(Vector3(-.413,.892,.154),.062,.017)
	tubo(Vector3(-.413,.892,.144),Vector3(-.413,.892,.176),.052,"161927")
	volta()
	juntar(folha,"Tabuas")
	tubo(-X*.38,X*.25,.042,"9b8790",10)
	bola(X*.25,Vector3.ONE*.065,OURO)
	juntar(lingueta,"Ferrolho")
	tubo(-Z*.065,Z*.194,.024,OURO,9)
	# Chave de latão com cabeça em trevo, dentes e dois anéis de reforço.
	for a in [.028,.16]: tubo(Z*a,Z*(a+.028),.039,"ffd37b",9)
	aro(Vector3(0,.0,.259),.089,.016)
	for i in [-1,1]:
		bola(Vector3(.092*i,0,.259),Vector3(.028,.024,.027),"c48331",10)
	bola(Vector3(0,.091,.259),Vector3(.024,.024,.023),"c48331",10)
	for i in [-1,1]:
		viga(Vector3(0,0,.174),Vector3(.071*i,-.041,.259),.022,"c58332",.019)
	for i in 2: caixa(Vector3(0,-.038,-.049+i*.038),Vector3(.018,.056,.022),OURO)
	juntar(chave,"Chave")
	animar(0.)

func aro(p:Vector3,r:float,l:float) -> void:
	var ultimo:Array=[]
	for i in 25:
		var fora:=Vector3(cos(i*TAU/24),sin(i*TAU/24),0)
		var fatia:Array=[]
		for j in 8:
			var u:=TAU*j/8
			fatia.append(p+fora*(r+l*cos(u))+Z*l*sin(u))
		if i>0:
			for j in 8:
				var k:=(j+1)%8
				var u:=TAU*(j+.5)/8
				face([ultimo[j],fatia[j],fatia[k],ultimo[k]],"d08c38" if j in [3,4,5] else "f6c361",fora*cos(u)+Z*sin(u))
		ultimo=fatia

func ver_sala(sala:Node3D) -> void:
	if DisplayServer.get_name()=="headless": return
	if not espia:
		espia=SubViewport.new()
		espia.size=Vector2i(416,616)
		espia.render_target_update_mode=SubViewport.UPDATE_DISABLED
		base.add_child(espia)
		interior=Camera3D.new()
		interior.fov=65.
		interior.near=.04
		interior.far=27.
		interior.environment=sala.ambiente
		espia.add_child(interior)
		var m:=StandardMaterial3D.new()
		m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_texture=espia.get_texture()
		m.albedo_color=Color(.67,.61,.58)
		visor.material_override=m
	interior.position=sala.to_global(Vector3(3.21,1.353,3.239))
	interior.look_at(sala.to_global(Vector3(2.146,1.102,-2.628)))
	interior.current=true
	interior.reset_physics_interpolation()
	visor.show()
	espia.render_target_update_mode=SubViewport.UPDATE_ONCE

func animar(t:float) -> void:
	if t<=0.: visor.hide()
	var entra:=smoothstep(.18,.736,t)
	var gira:=smoothstep(.74,1.371,t)
	var abre:=smoothstep(1.58,3.54,t)
	chave.position=Vector3(-1.126,.939,.224+(1.-entra)*.41)
	chave.rotation.z=lerpf(-.36,0.,entra)-gira*PI*.52
	chave.visible=t>.12 and t<1.712
	chave.scale=Vector3.ONE*maxf(.001,smoothstep(.12,.336,t)*(1.-smoothstep(1.443,1.712,t)))
	lingueta.position=Vector3(-1.126+.23*smoothstep(1.18,1.57,t),1.048,.229)
	folha.rotation.y=1.589*abre

func enquadrar(t:float) -> void:
	var aberto:=smoothstep(1.39,3.647,t)
	var foco:=Vector3(-.45,.971,.357).lerp(Vector3(-.086,1.,.08),aberto)
	var olho:=Vector3(-1.153,1.195,1.269).lerp(Vector3(-.79,1.61,4.244),aberto)
	camera.position=olho
	camera.look_at(base.to_global(foco))
	camera.fov=lerpf(38.,43.,aberto)
