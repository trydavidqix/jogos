extends SkeletonModifier3D
## Contato medido depois da mistura do AnimationPlayer. Um apoio guarda o ponto
## do solo, a direção do calçado e o plano da superfície até o fim da carga.
const CICLOS := {
	"andar":Vector3(.10,.60,.38), "levar":Vector3(.10,.60,.38),
	"trotar":Vector3(.04,.54,.14), "correr":Vector3(.05,.60,.13)
}
var motor: Node
var pernas: Array[Dictionary] = []
var quadril: int
var anterior := ""
var lugar := Vector3.INF
var recuo := 0.
var freio := -1.
var andando := false
var pouso:Animation
var tronco:Dictionary={}

func ligar(a: Node) -> void:
	motor=a
	var s:=get_skeleton()
	quadril=OssosBussola.id(s,"quadril")
	if motor.reprodutor.has_animation("pousar"):
		pouso=motor.reprodutor.get_animation("pousar")
		var coluna:=OssosBussola.id(s,"coluna")
		for i in pouso.get_track_count():
			if pouso.track_get_type(i)!=Animation.TYPE_ROTATION_3D:continue
			var caminho:=pouso.track_get_path(i)
			if not caminho.get_subname_count():continue
			var osso:=s.find_bone(caminho.get_subname(0))
			var pai:=osso
			while pai>=0 and pai!=coluna:pai=s.get_bone_parent(pai)
			if pai==coluna:tronco[i]=osso
	for l in ["E","D"]:
		var ponta:=OssosBussola.id(s,"bico"+l)
		var r:=s.get_bone_global_rest(ponta)
		var pe:=OssosBussola.id(s,"pe"+l)
		var base:=s.get_bone_global_rest(pe)
		var piso:=r.origin-Vector3.UP*r.origin.y
		pernas.append({a=OssosBussola.id(s,"coxa"+l),b=OssosBussola.id(s,"canela"+l),
			c=pe,d=ponta,sola=r.affine_inverse()*piso,offset=base.affine_inverse()*piso,
			repo=base.basis.orthonormalized(),ativo=false,guardado=false,p=Vector3.ZERO,n=Vector3.UP,
			base=Basis.IDENTITY,lado=1. if l=="E" else -1.})

func _solo(p:Vector3) -> Dictionary:
	var ator:CharacterBody3D=motor.personagem
	var ray:=PhysicsRayQueryParameters3D.create(p+Vector3.UP*.27,p-Vector3.UP*.45,ator.collision_mask,[ator.get_rid()])
	var hit:=ator.get_world_3d().direct_space_state.intersect_ray(ray)
	if hit and hit.normal.y>.65: return hit
	return {"position":Vector3(p.x,ator.global_position.y,p.z),"normal":Vector3.UP}

func _process_modification_with_delta(dt:float) -> void:
	if not is_instance_valid(motor) or dt<=0.:return
	var s:=get_skeleton()
	var ap:AnimationPlayer=motor.reprodutor
	var nome:=ap.current_animation
	var corpo:CharacterBody3D=motor.personagem
	var espaco:=s.global_transform
	var longe:=lugar.distance_to(corpo.global_position)>.42
	var parar:bool=corpo is Jogador and corpo.get_meta(&"freia",false)==true and (nome in ["correr","trotar","andar","parado"])
	if longe or not parar:
		freio=-1.
	elif andando and freio<0. and corpo.velocidade_plana<3.9:
		freio=0.
		if pernas[0].has("ultimo") and pernas[1].has("ultimo"):
			pernas[0].frente=espaco.basis.z.dot(pernas[0].ultimo-pernas[1].ultimo)>0.
			pernas[1].frente=not pernas[0].frente
	if freio>=0.: freio+=dt
	andando=nome in ["correr","trotar","andar"]
	if nome!=anterior or longe:
		for p in pernas:
			p.ativo=false
			p.guardado=false
		anterior=nome
		recuo=0.
	lugar=corpo.global_position
	if not CICLOS.has(nome) and nome!="parado":return
	if motor.impacto_ual>0. and pouso:
		var t:float=1.-motor.impacto_ual/.23
		var carga:=smoothstep(0.,.20,t)*(1.-smoothstep(.35,1.,t))
		for i:int in tronco:
			var o:int=tronco[i]
			var r:=pouso.rotation_track_interpolate(i,t*pouso.length*.49)
			s.set_bone_pose_rotation(o,s.get_bone_pose_rotation(o).slerp(r,carga*.85))
		var pelve:=s.get_bone_global_pose(quadril)
		pelve.origin.y-=carga*.071
		s.set_bone_global_pose(quadril,pelve)
	var inc:Vector3=motor.antecipacao_ual
	if inc.length_squared()>.000001:
		var col:=OssosBussola.id(s,"coluna")
		var topo:=s.get_bone_global_pose(col)
		topo.basis=Basis.from_euler(inc)*topo.basis
		s.set_bone_global_pose(col,topo)
	var fase:=ap.current_animation_position/maxf(.001,ap.current_animation_length)
	var janela:Vector3=CICLOS.get(nome,Vector3(0,0,1.))
	var descer:=0.
	var inv:=espaco.affine_inverse()
	for k in 2:
		var p:=pernas[k]
		var t:=fposmod(fase-janela[k]+.26,1.)-.26 if nome!="parado" else 0.
		var trava:=t>=-.00001 and t<=janela.z+.00001
		var bico:Transform3D=s.get_bone_global_pose(p.d)
		var ponto:Vector3=espaco*(bico*p.sola)
		# Fazer o último passo pelo ar, até a posição de repouso. A mistura
		# entre duas passadas tem as botas afastadas e não define a parada.
		var fechar:=freio>=0. and freio<.31 and p.has("ultimo")
		var neutro:=espaco*Vector3(.078*p.lado,0.,.061+.013*p.lado)
		var frac:=1.
		if fechar:
			if freio<=dt:
				p.partida=p.ultimo
				p.rotacao=p.ultima_rot
			frac=clampf(freio/(.115 if p.frente else .205),0.,1.)
			neutro=espaco*Vector3(.078*p.lado,0.,.115 if p.frente else .006)
			trava=frac>=1.
		var gravar:bool=trava and not p.ativo
		if nome=="parado" and p.ativo and (neutro-p.p).slide(Vector3.UP).length()>.105:gravar=true
		var inicio:=smoothstep(-.06,0.,t)
		var fim:=1.-smoothstep(janela.z,janela.z+.067,t)
		var peso:=1. if fechar else inicio*fim
		if peso<.0001:p.guardado=false
		if gravar or not p.guardado:
			var busca:=ponto
			if fechar or nome=="parado":
				busca=neutro
			elif peso>0.:
				var pos:=inv*ponto
				pos.z=.061+(.5*janela.z-t)*motor.passo_de(nome)
				pos.x=.078*p.lado
				busca=espaco*pos
			var hit:=_solo(busca)
			if gravar:
				# Se a ponta ou o calcanhar cruza a aresta, assentar na
				# superfície mais alta. Numa rampa todos pertencem ao mesmo plano.
				for z in [.054,-.157]:
					var borda:=_solo(busca+espaco.basis.z*z)
					var salto:Vector3=borda.position-hit.position
					if salto.dot(hit.normal)>.024:
						hit=borda
				p.guardado=true
			p.p=hit.position
			p.n=hit.normal
			p.base=Basis(Quaternion(Vector3.UP,p.n))*espaco.basis.orthonormalized()*p.repo
		p.ativo=trava
		var pe:=s.get_bone_global_pose(p.c)
		var alvo:Vector3=inv*(p.p-p.base*p.offset)
		var base:Basis=(inv.basis*p.base).orthonormalized()
		# A sola tem 21 cm. Verificar também o calcanhar e a ponta na borda do degrau.
		var local:=pe.origin.lerp(alvo,peso)
		var rot:=pe.basis.orthonormalized().slerp(base,peso)
		if fechar and frac<1.:
			var arco:=smoothstep(0.,1.,frac)
			local=inv*(p.partida.lerp(espaco*local,arco)+Vector3.UP*(.039*sin(PI*frac)))
			rot=(inv.basis*p.rotacao).orthonormalized().slerp(rot,arco)
		var levantar:=0.
		for xz in [Vector2(0.,-.08),Vector2(0.,.133),Vector2(.052,.032),Vector2(-.052,.032)]:
			var amostra:Vector3=espaco*(local+rot*(p.repo.inverse()*Vector3(xz.x,-.086,xz.y)))
			var piso:Vector3=_solo(amostra).position
			levantar=maxf(levantar,piso.y-amostra.y)
		if levantar>.001 and not trava:
			local+=inv.basis*Vector3.UP*minf(levantar,.22)
		p.ultimo=espaco*local
		p.ultima_rot=espaco.basis*rot
		p.alvo=local
		p.rot=rot
		p.peso=peso
		p.mover=peso>.0001 or levantar>.001
		if p.mover:
			var raiz:=s.get_bone_global_pose(p.a).origin
			var plano:=Vector2(raiz.x-local.x,raiz.z-local.z)
			descer=maxf(descer,raiz.y-local.y-sqrt(maxf(.001,.493*.493-plano.length_squared())))
	recuo=maxf(minf(descer,.19),move_toward(recuo,0.,dt*1.1))
	if recuo>.00001:
		var q:=s.get_bone_global_pose(quadril)
		q.origin.y-=recuo
		s.set_bone_global_pose(quadril,q)
	for p in pernas:
		if p.mover or recuo>.00001:_resolver(s,p)

func _resolver(s:Skeleton3D,p:Dictionary) -> void:
	var a:=s.get_bone_global_pose(p.a)
	var b:=s.get_bone_global_pose(p.b)
	var c:=s.get_bone_global_pose(p.c)
	var alvo:Vector3=p.alvo
	var eixo:=a.origin.direction_to(alvo)
	var u:=a.origin.distance_to(b.origin)
	var v:=b.origin.distance_to(c.origin)
	var d:=clampf(a.origin.distance_to(alvo),absf(u-v)+.0001,u+v-.0001)
	var h:float=(u*u+d*d-v*v)/(2.*d)
	var lado:=Vector3(.075*p.lado,0,1).slide(eixo).normalized()
	var joelho:=a.origin+eixo*h+lado*sqrt(maxf(0.,u*u-h*h))
	alvo=a.origin+eixo*d
	a.basis=Basis(Quaternion(a.origin.direction_to(b.origin),a.origin.direction_to(joelho)))*a.basis
	b.basis=Basis(Quaternion(b.origin.direction_to(c.origin),joelho.direction_to(alvo)))*b.basis
	b.origin=joelho
	c.origin=alvo
	c.basis=p.rot
	s.set_bone_global_pose(p.a,a)
	s.set_bone_global_pose(p.b,b)
	s.set_bone_global_pose(p.c,c)
	var r:=s.get_bone_rest(p.d).basis.get_rotation_quaternion()
	s.set_bone_pose_rotation(p.d,s.get_bone_pose_rotation(p.d).slerp(r,p.peso))
