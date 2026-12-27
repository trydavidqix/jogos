extends RefCounted
## Clipes locais do AnimationPlayer. O GLB continua compartilhado e intacto.
## As poses são resolvidas em metros, no espaço do esqueleto (+Z para a pedra).
const BORDA := .28
const NOMES := [&"escalar", &"escalar_parado", &"subir_borda"]
const AMOSTRAS := 64
static var _cache := {}
var pequeno: bool
var ual: bool
var passo: float
var janela: float
var fase := 0.
var _sentido := Vector2(0,1)
var _ultimo: StringName
var _esqueleto: Skeleton3D
var _parente: Array[int] = []
var _resto: Array[Transform3D] = []
var _local: Array[Transform3D] = []
var _indices := {}
var _giros := {}
var _pontos := {}
var _rotacoes := {}
var _deslocamento := Vector3.ZERO

func _init(s: Skeleton3D, ap: AnimationPlayer):
	_esqueleto = s
	ual = OssosBussola.ual(s)
	pequeno = s.find_bone("cauda1") >= 0
	passo = .84 if pequeno else 1.12
	janela = .13 if pequeno else .20
	for i in s.get_bone_count():
		_indices[String(s.get_bone_name(i))] = i
		_parente.append(s.get_bone_parent(i))
		_resto.append(s.get_bone_global_rest(i).orthonormalized())
		_local.append(s.get_bone_rest(i).orthonormalized())
	if ual: _indices = OssosBussola.indices(s)
	var caminho := ap.get_node(ap.root_node).get_path_to(s)
	var chave := str(s.get_bone_count()) + str(caminho)
	if not _cache.has(chave):
		var clipes := {}
		for nome in NOMES:
			if not pequeno and nome == &"subir_borda": continue
			clipes[nome] = _gravar(nome,caminho)
		_cache[chave] = clipes
	var orig := ap.get_animation_library(&"")
	var lib := AnimationLibrary.new()
	for nome in orig.get_animation_list():
		if nome not in _cache[chave]:
			lib.add_animation(nome,orig.get_animation(nome))
	for nome in _cache[chave]:
		lib.add_animation(nome,_cache[chave][nome])
	ap.remove_animation_library(&"")
	ap.add_animation_library(&"",lib)
	ap.mixer_applied.connect(_ajustar_direcao)

func _gravar(nome: StringName, caminho: NodePath) -> Animation:
	var anim := Animation.new()
	anim.resource_name = nome
	anim.length = BORDA if nome == &"subir_borda" else (2.8 if nome == &"escalar_parado" else 1.)
	if nome != &"subir_borda": anim.loop_mode = Animation.LOOP_LINEAR
	var base := anim.add_track(Animation.TYPE_POSITION_3D)
	anim.track_set_path(base,NodePath(str(caminho)+":"+String(OssosBussola.nome(_esqueleto,"raiz"))))
	anim.position_track_insert_key(base,0.,_local[_indices.raiz].origin)
	var pos := anim.add_track(Animation.TYPE_POSITION_3D)
	anim.track_set_path(pos,NodePath(str(caminho)+":"+String(OssosBussola.nome(_esqueleto,"quadril"))))
	var pistas := {}
	for i in _esqueleto.get_bone_count():
		var osso := String(_esqueleto.get_bone_name(i))
		var k := anim.add_track(Animation.TYPE_ROTATION_3D)
		anim.track_set_path(k,NodePath(str(caminho)+":"+osso))
		pistas[_indices[osso]] = k
		anim.rotation_track_insert_key(k,0.,_local[_indices[osso]].basis.get_rotation_quaternion())
	for j in AMOSTRAS+1:
		var f := float(j)/AMOSTRAS
		var t := f*anim.length
		_pose(nome,f,Vector2(0,1))
		anim.position_track_insert_key(pos,t,_deslocamento)
		for i in _rotacoes:
			anim.rotation_track_insert_key(pistas[i],t,_rotacoes[i])
	return anim

# Trajetória periódica. Durante o apoio a velocidade do ponto é exatamente
# oposta à do corpo. Duas passadas defasadas, com o pé oposto logo depois.
func _passada(f: float) -> Vector2:
	var h := janela*.5
	var u := fposmod(f+h,1.)-h
	if u <= h: return Vector2(-u*passo,0.)
	var t := (u-h)/(1.-janela)
	var solto := 16.*t*t*(1.-t)*(1.-t)
	var alcance := h*passo*(2.*smoothstep(0.,1.,t)-1.)
	return Vector2(alcance,solto)

# Chaves de peso, sem velocidade residual na união do laço.
func _onda(f: float) -> float:
	var t := fposmod(f,1.)*4.
	var chaves := [0.,1.,0.,-1.,0.]
	var k := mini(3,int(t))
	return lerpf(chaves[k],chaves[k+1],smoothstep(k,k+1,t))

func _ponto(nome: String) -> Vector3:
	var i: int = _indices[nome]
	var pai := _parente[i]
	return _pontos[pai]+_giros[pai]*(_resto[i].origin-_resto[pai].origin)

func _osso(nome: String, giro: Basis):
	var i: int = _indices[nome]
	var pai := _parente[i]
	_pontos[i] = _ponto(nome)
	_giros[i] = giro
	var base: Basis = _giros[pai]*_resto[pai].basis
	_rotacoes[i] = (base.transposed()*giro*_resto[i].basis).orthonormalized().get_rotation_quaternion()

func _vetor(de: String, ate: String) -> Vector3:
	return _resto[_indices[ate]].origin-_resto[_indices[de]].origin

# Lei dos cossenos com polo explícito para joelho ou cotovelo. Não estica ossos.
func _dobrar(a: String, b: String, c: String, alvo: Vector3, polo: Vector3, giro: Basis):
	var eixo := alvo-_ponto(a)
	var rumo := eixo.normalized()
	var ab := _vetor(a,b)
	var bc := _vetor(b,c)
	var d := clampf(eixo.length(),absf(ab.length()-bc.length())+.001,ab.length()+bc.length()-.0002)
	var lado := polo.slide(rumo).normalized()
	var x := (ab.length_squared()-bc.length_squared()+d*d)/(2.*d)
	var cima := rumo*x + lado*sqrt(maxf(0.,ab.length_squared()-x*x))
	var baixo := rumo*d-cima
	# O arco da coxa passa pela lateral, inclusive na transposição da quina.
	var ref_cima := Basis.IDENTITY
	if a.begins_with("coxa"):
		ref_cima = Basis(Vector3.BACK,1.25 if a.ends_with("E") else -1.25)
	_osso(a,Basis(Quaternion(ref_cima*ab.normalized(),cima.normalized()))*ref_cima)
	# O antebraço aponta quase para o inverso do descanso ao buscar
	# a pega. Passar por frente evita a inversão de 180° do arco mínimo.
	var referencia := Basis(Vector3.RIGHT,-1.98) if a.begins_with("braco") else Basis.IDENTITY
	_osso(b,Basis(Quaternion(referencia*bc.normalized(),baixo.normalized()))*referencia)
	_osso(c,giro)

func _pose(nome: StringName, f: float, direcao: Vector2):
	var borda := nome == &"subir_borda"
	var parado := nome == &"escalar_parado"
	var sobe := smoothstep(0.,.65,f) if borda else 0.
	var sai := smoothstep(.45,1.,f) if borda else 0.
	var dobra := smoothstep(.14,.41,f)*(1.-smoothstep(.48,.98,f)) if borda else 0.
	var transfere := smoothstep(.32,.54,f) if borda else 0.
	var giro := 0. if borda else _onda(f+.1)*(.18 if parado else 1.)
	var peso := 0. if borda else _onda(f*(1. if parado else 2.)-.18)
	var inclina := .025*peso if parado else .038*peso
	var q := Vector3(giro*.009,-.012+.006*peso,.051) if pequeno else Vector3(giro*.018,-.015+.009*peso,.069)
	if borda: q = Vector3(0.,-.012*(1.-sai)-.095*dobra-.038*sai,.051*(1.-sai)-.023*dobra*(1.-transfere))
	var raiz: int = _indices.raiz
	_pontos[raiz] = _resto[raiz].origin+q
	_giros[raiz] = Basis.IDENTITY
	_deslocamento = _local[_indices.quadril].origin+_resto[raiz].basis.transposed()*q
	var tronco := Basis(Vector3.RIGHT,inclina+(.11+.71*transfere)*dobra+.18*sai)*Basis(Vector3.UP,-.085*giro)
	_osso("quadril",Basis(Vector3.UP,giro*.13)*Basis(Vector3.RIGHT,.15*dobra))
	_osso("coluna",tronco)
	if ual: _osso("costas",tronco)
	_osso("peito",tronco*Basis(Vector3.BACK,.065*giro))
	_osso("pescoco",Basis(Vector3.RIGHT,-.085+dobra*.12))
	_osso("cabeca",Basis(Vector3.UP,-giro*.09)*Basis(Vector3.RIGHT,-.13+.036*peso+.20*dobra+.1*sai))
	if pequeno:
		for j in 10:
			var onda := _onda(f-.075*j)
			var volta := -.76 + (.19 if parado else .29)*onda + .18*dobra
			var balanco := .16*_onda(f-.11*j+.25) - .41*dobra
			_osso("cauda"+str(1+j),Basis(Vector3.RIGHT,balanco)*Basis(Vector3.UP,volta))
	for letra in ["E","D"]:
		var lado := 1. if letra=="E" else -1.
		var fase_mao := f if lado>0 else f+.5
		var fase_pe := fase_mao+.30
		var mao := _passada(fase_mao)
		var pe := _passada(fase_pe)
		if parado or borda:
			mao = Vector2(.022*lado if pequeno else .047*lado,0.)
			pe = Vector2(-.023*lado if pequeno else -.062*lado,0.)
		var ombro := Basis(Vector3.UP,(-.37 if pequeno else -.15)*lado)
		_osso("ombro"+letra,ombro*Basis(Vector3.BACK, (.21 if pequeno else .16)*lado))
		var palma := Basis(Vector3.BACK,deg_to_rad((-12. if pequeno else -1.)*lado))*Basis(Vector3.RIGHT,deg_to_rad(17. if pequeno else 8.))*Basis(Vector3.BACK,PI)
		var sola := Basis(Vector3.BACK,deg_to_rad(-17.*lado))*Basis(Vector3.RIGHT,deg_to_rad(-62. if pequeno else -76.))
		if ual:
			palma = Basis(Vector3.BACK,PI*.5*lado)*Basis(Vector3.RIGHT,-PI*.5)
			sola = Basis(Vector3.RIGHT,deg_to_rad(-76.))
		var punho := Vector3(.136*lado,.415,.122) if pequeno else Vector3(.198*lado,.949,.184)
		var tornozelo := Vector3(.096*lado,.106,.083) if pequeno else Vector3(.152*lado,.247,.125)
		if ual:
			punho = Vector3(.195*lado,.968,.209)
			tornozelo = Vector3(.151*lado,.247,.126)
		punho += Vector3(mao.x*direcao.x,mao.x*direcao.y,0.)+Vector3(.017*lado,0.,-.036)*mao.y
		tornozelo += Vector3(pe.x*direcao.x,pe.x*direcao.y,0.)+Vector3(.016*lado,.015,-.04)*pe.y
		if not borda:
			punho.z+=_relevo[0 if lado>0. else 1]
			tornozelo.z+=_relevo[2 if lado>0. else 3]
		if borda:
			# Mesmo avanço do controle: a mão segura a quina até o peito passar.
			var toma := smoothstep(0.,.18,f)
			var larga := smoothstep(.395,.545,f)
			var eleva := smoothstep(.36,.445,f)
			var quina := Vector3(.13*lado,.586-.65*sobe+.083*eleva,.122-.42*sai-.018*eleva)
			punho = punho.lerp(quina,toma).lerp(Vector3(.125*lado,.15,.142),larga)
			punho = punho.lerp(Vector3(.136*lado,.242,.025),sai)
			var apoia := Basis(Vector3.RIGHT,1.27)*palma
			palma = palma.slerp(apoia,smoothstep(.433,.54,f))
			palma = palma.slerp(Basis.IDENTITY,smoothstep(.57,.93,f))
			tornozelo = tornozelo.lerp(Vector3(.092*lado,.115,.014+lado*.032),smoothstep(.06,.46,f))
			tornozelo = tornozelo.lerp(Vector3(.067*lado,.008,.01),smoothstep(.45+.06*lado,.94+.06*lado,f))
			# Sem apoio, o pé viaja com a bacia. Assim a compressão da
			# cintura não força o tornozelo a atravessar a dobra da coxa.
			var encolhe := smoothstep(.16,.33,f)*(1.-smoothstep(.48,.71,f))
			tornozelo.y = lerpf(tornozelo.y,_ponto("coxa"+letra).y-.058,encolhe)
			var pousa := smoothstep(.83,.925,f)
			tornozelo.z += .42*(1.-sai)*pousa
			tornozelo.y += .034*smoothstep(.57,.81,f)*(1.-pousa)
			sola = sola.slerp(Basis.IDENTITY,smoothstep(.32,.68,f))
		_dobrar("braco"+letra,"antebraco"+letra,"mao"+letra,punho,Vector3(lado,-1.2,-.9),palma)
		if ual:
			for dedo: String in OssosBussola.DEDOS:
				var angulo := 0.
				for k in 3:
					angulo += (Vector3(-14,-8,6) if dedo=="polegar" else Vector3(1,20,13))[k]
					_osso(dedo+str(k+1)+letra,palma*Basis(Vector3.BACK,deg_to_rad(-lado*angulo)))
		# Ao recolher os pés o polo exterior fica quase paralelo à canela.
		# Ergue-se o joelho antes de avançar, mantendo o calcanhar atrás.
		var joelho := Vector3(lado,.6,.09).lerp(Vector3(lado*.35,1.,.04),dobra)
		_dobrar("coxa"+letra,"canela"+letra,"pe"+letra,tornozelo,joelho,sola)

# A sonda pode pegar a parede a 52 cm. A cápsula só chega a 16 cm alguns
# quadros depois. Alinhamos a raiz da pose, nunca o corpo de física.
var _pedra := Vector3.ZERO
var _normal := Vector3.ZERO
var _erro_topo := 0.
var _antes := &""
var _relevo:=Vector4.ZERO

func medir(p: CharacterBody3D, modo: StringName):
	var troca := _antes != modo
	_antes = modo
	if modo == &"":
		_relevo=Vector4.ZERO
		_normal = Vector3.ZERO
		return
	var direta := p.get_world_3d().direct_space_state
	var frente := Vector3.FORWARD.rotated(Vector3.UP,p.angulo_frente)
	var mask: int = p.mascara_mundo if pequeno else p.collision_mask
	var origem := p.global_position
	if modo == &"borda":
		if troca:
			var alvo := origem + frente*.42
			var cima := direta.intersect_ray(PhysicsRayQueryParameters3D.create(alvo+Vector3.UP*1.15,alvo,mask,[p.get_rid()]))
			_erro_topo = clampf(cima.position.y-origem.y-.61,-.07,.05) if cima else 0.
		return
	origem.y += .36 if pequeno else p.altura_peito
	var raio := PhysicsRayQueryParameters3D.create(origem,origem+frente*.86,mask,[p.get_rid()])
	var hit := direta.intersect_ray(raio)
	if hit and absf(hit.normal.y)<.65 and hit.collider.is_in_group(&"escalavel"):
		_normal = hit.normal
		_pedra = hit.position
		# Cada punho e tornozelo procura a pedra na sua altura. Uma parede
		# plana conserva exatamente as distâncias do ciclo original.
		var nomes:=["maoE","maoD","peE","peD"]
		for i in 4:
			var q:=_esqueleto.to_global(_esqueleto.get_bone_global_pose(_indices[nomes[i]]).origin)
			var plano:=q-_normal*_normal.dot(q-_pedra)
			var toque:=direta.intersect_ray(PhysicsRayQueryParameters3D.create(plano+_normal*.14,plano-_normal*.14,mask,[p.get_rid()]))
			var ajuste:=0.
			if toque and toque.normal.dot(_normal)>.6 and toque.collider.is_in_group(&"escalavel"):
				ajuste=clampf(_normal.dot(plano-toque.position),-.075,.075)
			_relevo[i]=move_toward(_relevo[i],ajuste,.018)
	else:
		_normal = Vector3.ZERO
		_relevo=Vector4.ZERO

func _alinhar():
	if _normal.is_zero_approx(): return
	var parede := _esqueleto.global_basis.orthonormalized().transposed()*(-_normal)
	var q := Basis(Quaternion(Vector3.BACK,parede))
	var d := _normal.dot(_esqueleto.global_position-_pedra)
	var delta := parede*(d-(.16 if pequeno else .24))
	if _ultimo == &"subir_borda":
		var avanco := smoothstep(.45,1.,fase)
		delta += parede*.42*avanco
		delta *= 1.-avanco
		delta.y += _erro_topo*(1.-smoothstep(0.,.65,fase))
		q = q.slerp(Basis.IDENTITY,avanco)
	var i: int = _indices.raiz
	_esqueleto.set_bone_pose_rotation(i,(q*_local[i].basis).get_rotation_quaternion())
	_esqueleto.set_bone_pose_position(i,_local[i].origin+delta)

# O relógio de escalada mede metros. Para baixo percorre o mesmo ciclo
# de trás para frente. Na travessia só muda o eixo dos apoios, não o tronco.
func tocar(ap: AnimationPlayer, nome: StringName, v: Vector2, delta: float):
	if nome != _ultimo or ap.assigned_animation != nome or not ap.is_playing():
		_ultimo = nome
		fase = 0.
		ap.play(nome,0.)
		if nome == &"subir_borda": delta = 0.
	ap.speed_scale = 0.
	if nome == &"escalar":
		var sinal := signf(v.y if absf(v.y) >= absf(v.x) else v.x)
		_sentido = Vector2(-v.x,v.y).normalized()*sinal
		fase = fposmod(fase+v.length()*sinal*delta/passo,1.)
	elif nome == &"escalar_parado":
		fase = fposmod(fase+delta/ap.current_animation_length,1.)
	else:
		fase = minf(1.,fase+delta/BORDA)
	ap.seek(fase*ap.current_animation_length,true)

func soltar():
	_ultimo = &""

func _ajustar_direcao():
	if _ultimo == &"": return
	_alinhar()
	if _ultimo==&"subir_borda":return
	if (_ultimo!=&"escalar" or absf(_sentido.x)<.0001) and _relevo.length_squared()<.000001:return
	_pose(_ultimo,fase,_sentido)
	for i in _rotacoes:
		_esqueleto.set_bone_pose_rotation(i,_rotacoes[i])
