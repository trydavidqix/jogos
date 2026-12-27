class_name Animador
extends Node

const _Jogador := preload("res://jogador/jogador.gd")
const _Companheiro := preload("res://companheiro/companheiro.gd")
const _Morador := preload("res://personagens/morador.gd")

const RESERVAS: Dictionary = {
	&"parado": [&"sentar", &"andar"],
	&"andar": [&"correr", &"parado"],
	&"correr": [&"andar", &"parado"],
	&"saltar": [&"cair", &"correr", &"parado"],
	&"cair": [&"planar", &"saltar", &"parado"],
	&"pousar": [&"parado", &"andar"],
	&"planar": [&"cair", &"saltar", &"parado"],
	&"nadar": [&"planar", &"andar", &"parado"],
	&"escalar": [&"andar", &"parado"],
	&"sentar": [&"parado"],
	&"costas": [&"sentar", &"parado"],
	&"acenar": [&"parado"],
	&"trotar": [&"correr", &"andar"],
	&"boiar": [&"nadar", &"parado"],
}
## Metros por ciclo no molde das animacoes (perna de 0,932 m): com a perna de cada um, o pe nao escorrega
const PASSOS: Dictionary = {&"andar": 1.3, &"trotar": 5.0, &"correr": 5.5, &"levar": 1.3}
const PASSOS_UAL := {&"andar":.80, &"levar":.80, &"trotar":2.10, &"correr":2.54}
const PERNA_MOLDE: float = 0.932
const MARCHAS: Array[StringName] = [&"andar", &"trotar", &"correr"]
## Troca de marcha em m/s, para uma perna de 0,55 m: a primeira ao acelerar, a segunda ao abrandar
const TROCAS: Array[Vector2] = [Vector2(1.5, 1.2), Vector2(4.3, 3.7)]

@export_group("Referencias")
@export var personagem: Node3D
@export var corpo: Node3D
@export var reprodutor: AnimationPlayer

@export_group("Passada e Mistura")
@export var passada_andar: float = 1.6
@export var passada_correr: float = 2.8
@export var tempo_mistura: float = 0.16
@export var velocidade_clipe_min: float = 0.5
@export var velocidade_clipe_max: float = 2.2
@export var forca_pouso_min: float = 3.0
@export var forca_pouso_forte: float = 16.0

@export_group("Inclinacao e Elastico")
@export var ativar_inclinacao: bool = true
@export var ativar_elastico: bool = true
@export var inclinacao_curva_graus: float = 15.0
@export var inclinacao_aceleracao_graus: float = 11.0
@export var suavizacao_inclinacao: float = 10.0
@export var forca_esticar_salto: float = 0.14
@export var forca_esticar_queda: float = 0.08
@export var forca_encolher_pouso: float = 0.28
@export var suavizacao_elastico: float = 14.0

var clipe_atual: StringName = &""
var clipe_logico: StringName = &""
var fase_locomocao: float = 0.0

var _mapa_clipes: Dictionary = {}
var _clipe_padrao: StringName = &""
var _timer_pousar: float = 0.0
var _intensidade_pouso: float = 0.0
var _timer_acenar: float = 0.0
var _gesto: StringName = &"acenar"
var _no_ar_antes: bool = false
var _vel_y_antes: float = 0.0
var _vel_plana_antes: float = 0.0
var _angulo_antes: float = 0.0
var _inclinacao_curva: float = 0.0
var _inclinacao_acel: float = 0.0
var _elastico_impulso: float = 0.0
var _elastico_atual: float = 0.0
var _escala_base: Vector3 = Vector3.ONE
var _perna: float = 0.0  ## 0 = clipes antigos, sem trote
var _marcha: int = 0
const Escalada = preload("res://personagens/escalada.gd")
var _escalada: Escalada
const Mistura = preload("res://personagens/movimentos/mistura.gd")
var _mistura: Mistura
var _ual := false
var _asa: Node3D
var _folhas: AnimationPlayer
var _abertura := 0.
var antecipacao_ual := Vector3.ZERO
const TEMPO_ROLAR := .4
var impacto_ual := 0.
var _rolar_em_marcha := false


func _ready() -> void:
	vincular()


func vincular() -> void:
	if personagem == null:
		personagem = get_parent() as Node3D
	if corpo == null and personagem != null:
		corpo = personagem.get_node_or_null("Corpo") as Node3D
	if corpo != null:
		_escala_base = corpo.scale
	if reprodutor == null:
		reprodutor = _buscar_reprodutor(corpo if corpo != null else personagem)

	if _escalada == null and reprodutor and corpo is ModeloPersonagem and corpo.cara and (personagem is _Companheiro or personagem is _Jogador):
		process_physics_priority = 1 # Depois de o controle mover a cápsula e escrever os metadados.
		_escalada = Escalada.new(corpo.esqueleto,reprodutor)
	set_physics_process(_escalada != null)
	_indexar_clipes()
	_medir_perna()
	if corpo is ModeloPersonagem and corpo.cara:
		var s: Skeleton3D = corpo.esqueleto
		_ual = OssosBussola.ual(s)
		var menino:=personagem is _Jogador and s.get_bone_count()==44
		var mico:=personagem is _Companheiro and s.get_bone_count()==54
		if not s.has_node("Apoio") and (menino or mico):
			var biblioteca:=preload("res://personagens/movimentos/mico_acoes.glb") if mico else preload("res://personagens/movimentos/menino_acoes.glb")
			_mistura=Mistura.new(personagem,s,reprodutor,biblioteca)
			var solas:=preload("res://personagens/movimentos/solas.gd").new()
			solas.name="Apoio"
			s.add_child(solas)
			solas.ligar(_mistura)
		elif _ual and not s.has_node("Apoio"):
			var apoio_ual := preload("res://personagens/apoio_ual.gd").new()
			apoio_ual.name = "Apoio"
			s.add_child(apoio_ual)
			apoio_ual.ligar(self)
			reprodutor.mixer_applied.connect(_encaixar_asa)
		elif not s.has_node("Apoio"):
			var apoio := preload("res://personagens/apoio.gd").new()
			apoio.name = "Apoio"
			s.add_child(apoio)
			apoio.ligar(self)
		velocidade_clipe_max = 4.2
	_conectar_sinais()
	_angulo_antes = _obter_angulo()
	_vel_plana_antes = _obter_velocidade_plana()


func acenar() -> void:
	var clipe: StringName = resolver_clipe(&"acenar")
	if clipe == &"" or reprodutor == null:
		return
	var anim: Animation = reprodutor.get_animation(clipe)
	_gesto = &"acenar"
	_timer_acenar = anim.length if anim != null and anim.length > 0.05 else 0.8


## Toca um clipe por cima do estado (pegar, conversar, sim, nao); andar interrompe
func gesto(clipe: StringName, tempo: float = 0.0) -> void:
	var c: StringName = _buscar_no_mapa(clipe)
	if c == &"" or reprodutor == null:
		return
	_gesto = clipe
	_timer_acenar = tempo if tempo > 0.0 else reprodutor.get_animation(c).length
	if _ual and clipe == &"rolar":
		_rolar_em_marcha = _obter_velocidade_plana() > 1.
		_timer_acenar = TEMPO_ROLAR + .00001


func resolver_clipe(desejado: StringName) -> StringName:
	if reprodutor == null:
		return &""
	var direto: StringName = _buscar_no_mapa(desejado)
	if direto != &"":
		return direto
	if RESERVAS.has(desejado):
		var opcoes: Array = RESERVAS[desejado]
		for item: Variant in opcoes:
			var nome: StringName = item
			var achado: StringName = _buscar_no_mapa(nome)
			if achado != &"":
				return achado
	var parado: StringName = _buscar_no_mapa(&"parado")
	if parado != &"":
		return parado
	return _clipe_padrao


func _process(delta: float) -> void:
	if personagem == null or delta <= 0.0:
		return

	_verificar_transicoes_companheiro()
	_timer_pousar = maxf(_timer_pousar - delta, 0.0)
	_timer_acenar = maxf(_timer_acenar - delta, 0.0)

	var vel_plana: float = _obter_velocidade_plana()
	if vel_plana > 1.0 and not (_ual and _gesto == &"rolar"):
		_timer_acenar = 0.0

	if _ual:
		impacto_ual=maxf(0.,impacto_ual-delta)
		if _timer_pousar>0. and vel_plana>.75:
			# Em movimento o tórax absorve o impacto enquanto as pernas
			# entram no primeiro passo. Em repouso usa-se pousar por inteiro.
			impacto_ual=.23
			_timer_pousar=0.
	var desejado: StringName = _marcha_certa(_escolher_clipe_logico(), vel_plana)
	if desejado == &"nadar" and vel_plana < 0.7 and _buscar_no_mapa(&"boiar") != &"":
		desejado = &"boiar"
	if _ual:
		# Antecipar o giro com o tórax. O apoio fica no espaço do mundo.
		var angulo := _obter_angulo()
		var giro := clampf(angle_difference(_angulo_antes,angulo)/delta/12.,-1.,1.)
		var ganho := clampf((vel_plana-_vel_plana_antes)/delta/28.,-1.,1.)
		var alvo := Vector3.ZERO
		if desejado in MARCHAS:
			alvo = Vector3(ganho*.137,giro*.334,-giro*.156)
		antecipacao_ual = antecipacao_ual.lerp(alvo,1.-exp(-delta*19.))
		_angulo_antes = angulo
		_vel_plana_antes = vel_plana
		_abertura = move_toward(_abertura,1. if desejado==&"planar" else 0.,delta/.24)
		if _asa: _asa.visible = _abertura > .001
		if desejado==&"transpor":
			if _escalada: _escalada.soltar()
			_atualizar_reproducao(desejado,0.)
			reprodutor.speed_scale = 0.
			reprodutor.seek(maxf(personagem._topo_t,personagem._saida_t)*reprodutor.current_animation_length,true)
			return
	if _escalada and desejado in Escalada.NOMES:
		if _mistura:_mistura.soltar()
		clipe_atual = desejado
		clipe_logico = desejado
		_timer_pousar = 0.
		_timer_acenar = 0.
		_inclinacao_curva = 0.
		_inclinacao_acel = 0.
		_elastico_impulso = 0.
		_elastico_atual = 0.
		_vel_plana_antes = vel_plana
		_angulo_antes = _obter_angulo()
		corpo.rotation = Vector3(0.,_angulo_antes,0.)
		corpo.scale = _escala_base
		_escalada.tocar(reprodutor,desejado,_velocidade_parede(),delta)
		return
	if _escalada and clipe_logico in Escalada.NOMES:
		_escalada.soltar()
	if _mistura and _mistura.tocar(self,desejado,vel_plana,delta):
		return
	_atualizar_reproducao(desejado, vel_plana)
	if _ual:
		# O jogador e as cenas dirigem a guinada. A pesca gira o corpo até o cesto.
		corpo.rotation = Vector3(0.,corpo.rotation.y,0.)
		corpo.scale = _escala_base
		if desejado in [&"nadar",&"boiar"] and personagem is _Jogador:
			corpo.position.y = clampf(personagem.nivel_agua-personagem.global_position.y-.72,-.3,.3)
		else:
			corpo.position.y = 0.
	else:
		_atualizar_corpo(delta, vel_plana)


func _modo_escalada() -> StringName:
	if personagem is _Companheiro:
		return personagem.get_meta("escalada","")
	if personagem._topo_t>=0.:return &""
	return &"parede" if personagem.estado == _Jogador.Estado.ESCALANDO else &""


func _physics_process(_delta: float) -> void:
	if _escalada and is_instance_valid(personagem):
		_escalada.medir(personagem,_modo_escalada())
		if _mistura:_mistura.sondar()


func _velocidade_parede() -> Vector2:
	if personagem is _Companheiro:
		return personagem.get_meta("escalada_vel",Vector2.ZERO)
	var j := personagem as _Jogador
	var direita := Vector3.UP.cross(j._normal_parede).normalized()
	return Vector2(j.velocity.dot(direita),j.velocity.dot(j._normal_parede.cross(direita)))


func _escolher_clipe_logico() -> StringName:
	if _ual and personagem is _Jogador:
		if personagem._topo_t>=0. or personagem._saida_t>=0.: return &"transpor"
	if _mistura and personagem is _Companheiro:
		var meio:StringName=personagem.get_meta("meio",&"")
		if meio!=&"":return meio
	if _mistura and personagem is _Jogador and personagem._topo_t>=0.:return &"transpor"
	if _mistura and personagem is _Jogador and personagem._saida_t>=0.:return &"sair"
	if _escalada:
		var modo := _modo_escalada()
		if modo == &"borda": return &"subir_borda"
		if modo == &"parede":
			return &"escalar" if _velocidade_parede().length()>.01 else &"escalar_parado"
	if _timer_pousar > 0.0:
		return &"pousar"
	if _timer_acenar > 0.0:
		return _gesto

	if personagem is _Jogador:
		var est: int = (personagem as _Jogador).estado
		match est:
			_Jogador.Estado.ANDANDO:
				return &"andar"
			_Jogador.Estado.CORRENDO:
				return &"correr"
			_Jogador.Estado.PULANDO:
				return &"saltar"
			_Jogador.Estado.CAINDO:
				return &"cair"
			_Jogador.Estado.PLANANDO:
				return &"planar"
			_Jogador.Estado.NADANDO:
				return &"nadar"
			_Jogador.Estado.ESCALANDO:
				return &"escalar"
			_:
				return &"parado"

	if personagem is _Companheiro:
		var c := personagem as _Companheiro
		match c.estado:
			_Companheiro.Estado.ANDANDO, _Companheiro.Estado.PASSEANDO:
				return &"andar"
			_Companheiro.Estado.CORRENDO:
				return &"correr"
			_Companheiro.Estado.PULANDO:
				return &"saltar" if c.velocity.y >= 0.0 else &"cair"
			_Companheiro.Estado.SENTADO:
				return &"sentar"
			_Companheiro.Estado.NAS_COSTAS:
				return &"costas"
			_:
				return &"parado"

	if personagem is _Morador:
		var m := personagem as _Morador
		match m.estado:
			_Morador.Estado.PASSEANDO:
				return &"andar"
			_Morador.Estado.ACENANDO:
				return &"acenar"
			_Morador.Estado.SENTADO:
				return &"sentar"
			_:
				return &"parado"

	return &"parado"


func _atualizar_reproducao(desejado: StringName, vel_plana: float) -> void:
	if reprodutor == null:
		return
	var clipe: StringName = resolver_clipe(desejado)
	if clipe == &"":
		return

	var era_locomocao: bool = clipe_logico in MARCHAS
	var eh_locomocao: bool = desejado in MARCHAS

	# Guarda a fase normalizada antes de trocar entre andar e correr
	if era_locomocao and reprodutor.current_animation != "":
		var dur_ant: float = reprodutor.current_animation_length
		if dur_ant > 0.001:
			fase_locomocao = fposmod(reprodutor.current_animation_position / dur_ant, 1.0)

	var trocou: bool = clipe != clipe_atual or not reprodutor.is_playing()
	if trocou:
		var mistura: float = .085 if _ual else tempo_mistura
		if desejado == &"saltar" or desejado == &"pousar":
			mistura = minf(tempo_mistura, 0.08)
		if _ual and (desejado==&"rolar" or clipe_logico==&"rolar"): mistura=.048
		var volta:bool=_ual and eh_locomocao and clipe_logico in [&"rolar",&"cair",&"planar",&"saltar"]
		if volta: mistura=.072 if clipe_logico==&"rolar" else .053
		reprodutor.play(clipe, mistura)
		if volta:
			var toque:float={&"andar":.1,&"trotar":.04,&"correr":.05}[desejado]
			reprodutor.seek(toque*reprodutor.get_animation(clipe).length,false)
		elif era_locomocao and eh_locomocao:
			var anim_nova: Animation = reprodutor.get_animation(clipe)
			if anim_nova != null and anim_nova.length > 0.001:
				reprodutor.seek(fase_locomocao * anim_nova.length, true)
		clipe_atual = clipe

	clipe_logico = desejado

	if eh_locomocao:
		var anim: Animation = reprodutor.get_animation(clipe)
		var dur: float = anim.length if anim != null and anim.length > 0.001 else 1.0
		var passada: float = passo_de(desejado)
		var escala_vel: float = (vel_plana / maxf(passada, 0.1)) * dur
		reprodutor.speed_scale = escala_vel if _ual else clampf(escala_vel, velocidade_clipe_min, velocidade_clipe_max)
		if dur > 0.001:
			fase_locomocao = fposmod(reprodutor.current_animation_position / dur, 1.0)
	elif _ual and desejado == &"rolar":
		# A recuperação parada da UAL começa em 57% do ciclo.
		reprodutor.speed_scale = reprodutor.get_animation(clipe).length*(.565 if _rolar_em_marcha else 1.)/TEMPO_ROLAR
	elif desejado == &"pousar":
		reprodutor.speed_scale = lerpf(1.35, 0.85, _intensidade_pouso)
	else:
		reprodutor.speed_scale = 1.0


func _atualizar_corpo(delta: float, vel_plana: float) -> void:
	if corpo == null:
		return

	var angulo: float = _obter_angulo()
	var taxa_giro: float = angle_difference(_angulo_antes, angulo) / delta
	var acel_plana: float = (vel_plana - _vel_plana_antes) / delta
	_angulo_antes = angulo
	_vel_plana_antes = vel_plana

	if estado_corpo_livre():
		pass  # nas costas, quem inclina o corpo e o companheiro
	elif ativar_inclinacao:
		var fator_vel: float = clampf(vel_plana / 5.0, 0.0, 1.0)
		var alvo_curva: float = clampf(taxa_giro * 0.18 * fator_vel, -1.0, 1.0) * deg_to_rad(inclinacao_curva_graus)
		var alvo_acel: float = clampf(-acel_plana * 0.06, -1.0, 1.0) * deg_to_rad(inclinacao_aceleracao_graus)
		var t_inc: float = 1.0 - exp(-suavizacao_inclinacao * delta)
		_inclinacao_curva = lerpf(_inclinacao_curva, alvo_curva, t_inc)
		_inclinacao_acel = lerpf(_inclinacao_acel, alvo_acel, t_inc)
		corpo.rotation.x = _inclinacao_acel
		corpo.rotation.z = _inclinacao_curva
	else:
		corpo.rotation.x = 0.0
		corpo.rotation.z = 0.0

	if ativar_elastico:
		var vel_y: float = _obter_vel_y()
		var alvo_queda: float = 0.0
		if clipe_logico == &"cair" and vel_y < -4.0:
			alvo_queda = forca_esticar_queda * clampf((-vel_y - 4.0) / 14.0, 0.0, 1.0)
		var t_el: float = 1.0 - exp(-suavizacao_elastico * delta)
		_elastico_impulso = lerpf(_elastico_impulso, 0.0, t_el)
		_elastico_atual = lerpf(_elastico_atual, _elastico_impulso + alvo_queda, t_el)
		var sy: float = clampf(1.0 + _elastico_atual, 0.72, 1.32)
		var sxz: float = 1.0 / sqrt(sy)
		corpo.scale = _escala_base * Vector3(sxz, sy, sxz)
	else:
		_elastico_impulso = 0.0
		_elastico_atual = 0.0
		corpo.scale = _escala_base


func _ao_saltar() -> void:
	_timer_pousar = 0.0
	_timer_acenar = 0.0
	if _mistura:
		_mistura.saltar()
		return
	if ativar_elastico:
		_elastico_impulso = forca_esticar_salto


func _ao_pousar(forca: float) -> void:
	if _mistura:
		_mistura.pousar(forca)
		return
	_intensidade_pouso = clampf(
		(forca - forca_pouso_min) / maxf(forca_pouso_forte - forca_pouso_min, 0.1),
		0.0,
		1.0
	)
	if ativar_elastico and forca > 1.0:
		_elastico_impulso = -forca_encolher_pouso * lerpf(0.25, 1.0, _intensidade_pouso)
	if _intensidade_pouso >= 0.25 or _obter_velocidade_plana() < 1.0:
		_timer_pousar = lerpf(0.14, 0.36, _intensidade_pouso)


func _verificar_transicoes_companheiro() -> void:
	if not (personagem is _Companheiro):
		return
	var c := personagem as _Companheiro
	var no_ar: bool = c.estado == _Companheiro.Estado.PULANDO
	if no_ar and not _no_ar_antes and c.velocity.y > 2.0:
		_ao_saltar()
	elif not no_ar and _no_ar_antes and c.estado != _Companheiro.Estado.NAS_COSTAS:
		_ao_pousar(absf(_vel_y_antes))
	_no_ar_antes = no_ar
	_vel_y_antes = c.velocity.y


func _conectar_sinais() -> void:
	if personagem is _Jogador:
		var j := personagem as _Jogador
		if not j.saltou.is_connected(_ao_saltar):
			j.saltou.connect(_ao_saltar)
		if not j.pousou.is_connected(_ao_pousar):
			j.pousou.connect(_ao_pousar)


func _medir_perna() -> void:
	_perna = 0.0
	if _buscar_no_mapa(&"trotar") == &"" or corpo == null:
		return
	for n: Node in corpo.find_children("*", "Skeleton3D", true, false):
		var e := n as Skeleton3D
		var i: int = OssosBussola.id(e,"coxaE")
		if i >= 0:
			_perna = e.get_bone_global_rest(i).origin.y


## Metros que o corpo avanca em cada ciclo do clipe
func passo_de(clipe: StringName) -> float:
	if _ual and PASSOS_UAL.has(clipe): return PASSOS_UAL[clipe]
	if _perna > 0.0 and PASSOS.has(clipe):
		return float(PASSOS[clipe]) * _perna / PERNA_MOLDE
	return passada_correr if clipe == &"correr" else passada_andar


## Andar, trotar ou correr, pela velocidade real e nao pelo botao
func _marcha_certa(desejado: StringName, vel: float) -> StringName:
	if _perna <= 0.0 or not (desejado == &"andar" or desejado == &"correr"):
		return desejado
	var v: float = vel * sqrt(0.55 / _perna)
	while _marcha < TROCAS.size() and v > TROCAS[_marcha].x:
		_marcha += 1
	while _marcha > 0 and v < TROCAS[_marcha - 1].y:
		_marcha -= 1
	return MARCHAS[_marcha]


func _indexar_clipes() -> void:
	_mapa_clipes.clear()
	_clipe_padrao = &""
	if reprodutor == null:
		return
	for nome_str: String in reprodutor.get_animation_list():
		if nome_str == "RESET" or nome_str.ends_with("/RESET"):
			continue
		var nome := StringName(nome_str)
		if _clipe_padrao == &"":
			_clipe_padrao = nome
		var curto: String = nome_str.get_slice("/", nome_str.get_slice_count("/") - 1).to_lower()
		_mapa_clipes[StringName(curto)] = nome


func _buscar_no_mapa(desejado: StringName) -> StringName:
	if reprodutor == null:
		return &""
	if reprodutor.has_animation(desejado):
		return desejado
	var chave := StringName(String(desejado).to_lower())
	if _mapa_clipes.has(chave):
		var achado: StringName = _mapa_clipes[chave]
		return achado
	return &""


func _buscar_reprodutor(raiz: Node) -> AnimationPlayer:
	if raiz == null:
		return null
	var encontrados: Array[Node] = raiz.find_children("", "AnimationPlayer", true, false)
	if not encontrados.is_empty():
		return encontrados[0] as AnimationPlayer
	return null


func _obter_velocidade_plana() -> float:
	if personagem is _Jogador:
		return (personagem as _Jogador).velocidade_plana
	if personagem is _Companheiro:
		return (personagem as _Companheiro).velocidade_plana
	if personagem is _Morador:
		return (personagem as _Morador).velocidade_plana
	if personagem is CharacterBody3D:
		var v: Vector3 = (personagem as CharacterBody3D).velocity
		return Vector2(v.x, v.z).length()
	return 0.0


func _obter_vel_y() -> float:
	if personagem is CharacterBody3D:
		return (personagem as CharacterBody3D).velocity.y
	return 0.0


func _obter_angulo() -> float:
	if personagem is _Jogador:
		return (personagem as _Jogador).angulo_frente
	if personagem is _Companheiro:
		return (personagem as _Companheiro).angulo_frente
	if personagem is _Morador:
		return (personagem as _Morador).angulo_frente
	if corpo != null:
		return corpo.rotation.y
	return personagem.rotation.y


func estado_corpo_livre() -> bool:
	var pai := get_parent()
	return pai is _Companheiro and pai.estado == _Companheiro.Estado.NAS_COSTAS

## Os três terminais saem do meio da empunhadura. Prender no aro externo
## apenas na instância do menino. O GLB compartilhado não é alterado.
func _encaixe_das_hastes(asa: Node3D) -> void:
	for parte: MeshInstance3D in asa.find_children("*","MeshInstance3D",true,false):
		var original := parte.mesh
		var copia := ArrayMesh.new()
		var mudou := false
		for k in original.get_surface_count():
			var dados := original.surface_get_arrays(k)
			var pos: PackedVector3Array = dados[Mesh.ARRAY_VERTEX]
			for i in pos.size():
				var p := pos[i]
				var terminal := Vector3(.223*signf(p.x),0.,.09)
				if p.distance_to(terminal)<.009:
					p.x += .095*signf(p.x)
					pos[i] = p
					mudou = true
			dados[Mesh.ARRAY_VERTEX] = pos
			copia.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,dados)
			copia.surface_set_material(k,original.surface_get_material(k))
		if mudou: parte.mesh = copia

## O planador acompanha as duas palmas, mesmo durante a transição da queda.
func _encaixar_asa() -> void:
	if _abertura <= .001: return
	var s: Skeleton3D = corpo.esqueleto
	if not _asa:
		_asa = preload("res://jogador/planador.glb").instantiate()
		_encaixe_das_hastes(_asa)
		s.add_child(_asa)
		_folhas = _asa.find_children("*","AnimationPlayer",true,false)[0]
		_folhas.play(_folhas.get_animation_list()[0])
		_folhas.speed_scale = 0.
	_folhas.seek(_abertura*_folhas.current_animation_length,true)
	var e := s.get_bone_global_pose(OssosBussola.id(s,"maoE")) * OssosBussola.palma(s,"E",.050,.041)
	var d := s.get_bone_global_pose(OssosBussola.id(s,"maoD")) * OssosBussola.palma(s,"D",.050,.041)
	var x := d.direction_to(e)
	var y := Vector3.UP.slide(x).normalized()
	var base := Basis(x,y,x.cross(y))
	_asa.transform = Transform3D(base,(e+d)*.5-base.z*.09)
