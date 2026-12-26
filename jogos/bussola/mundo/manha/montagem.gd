class_name MontagemLinha
extends Node3D
## Conjunto de montagem da linha na mão (escala 1,0): fio curvo suave de 0,34 m
## onde entram, por ordem obrigatória: boia, chumbinho, anzol e isca.

signal ficou_pronta

const Pintor := preload("res://mundo/vila/pintor.gd")
const Obra := preload("obra_maleta.gd")

const ORDEM := ["boia", "chumbinho", "anzol", "isca"]
const DURACAO_NO := 0.50
const COMPRIMENTO_FIO := 0.340
const Y_TOPO := 0.380
const Y_BASE_FIO := 0.040 # Y_TOPO - Y_BASE_FIO = 0,340 m.

# Parâmetros t ao longo do fio (0 = topo, 1 = ponta inferior no olhal do anzol).
const T_BOIA := 0.30
const T_CHUMBINHO := 0.64
const T_ANZOL := 1.00

var _etapa: int = 0
var _pronta: bool = false
var _cor_fio: String = "f0e4c2"
var _fio_mesh: MeshInstance3D = null
var _pecas_montadas: Dictionary = {}
var _nos_montados: Dictionary = {}
var _anims: Array = [] # Cada item: {no, no_fio, alvo, origem, tempo, finaliza_pronta}


func _init() -> void:
	_construir_fio()


func _ponto_fio(t: float) -> Vector3:
	# Curva suave em S brando (C-infinito, nunca quebrada), comprimento vertical 0,34 m.
	var y: float = lerpf(Y_TOPO, Y_BASE_FIO, t)
	var x: float = 0.011 * sin(PI * t) + 0.004 * sin(TAU * t)
	var z: float = 0.005 * sin(PI * t * 1.35)
	return Vector3(x, y, z)


func _construir_fio() -> void:
	var o := Pintor.new()
	o.camada = 6
	# Laço de sustentação no topo (onde segura na mão).
	var pts_laco: Array = []
	var r_laco: Array = []
	var p_topo: Vector3 = _ponto_fio(0.0)
	for i: int in range(13):
		var u: float = TAU * float(i) / 12.0
		pts_laco.append(p_topo + Vector3(cos(u) * 0.0085, 0.0085 + sin(u) * 0.0085, 0.0))
		r_laco.append(0.0017)
	Obra.tubo_curvo(o, pts_laco, r_laco, _cor_fio, 6, false, false)

	# Fio principal de 0,34 m em 36 segmentos suaves contínuos (transporte paralelo).
	var pts: Array = []
	var raios: Array = []
	var n_seg: int = 36
	for i: int in range(n_seg + 1):
		var t: float = float(i) / float(n_seg)
		pts.append(_ponto_fio(t))
		raios.append(0.0018)
	Obra.tubo_curvo(o, pts, raios, _cor_fio, 6, true, true)
	o.camada = -1
	_fio_mesh = o.juntar(self, "Fio")


func _criar_no_fio(raio_voltas: float, voltas: int = 3) -> MeshInstance3D:
	var o := Pintor.new()
	o.camada = 6
	var pts: Array = []
	var raios: Array = []
	var passos: int = voltas * 7
	var altura_total: float = float(voltas) * 0.0036
	for i: int in range(passos + 1):
		var u: float = float(i) / float(passos)
		var ang: float = u * TAU * float(voltas)
		var y: float = lerpf(-altura_total * 0.5, altura_total * 0.5, u)
		pts.append(Vector3(cos(ang) * raio_voltas, y, sin(ang) * raio_voltas))
		raios.append(0.0015)
	Obra.tubo_curvo(o, pts, raios, _cor_fio, 5, true, true)
	o.camada = -1
	var mi := MeshInstance3D.new()
	mi.mesh = o.malha()
	return mi


func _criar_peca(grupo: String, idx: int) -> MeshInstance3D:
	var o := Pintor.new()
	match grupo:
		"boia":
			Obra.desenhar_boia(o, idx, true, 1.0)
		"chumbinho":
			Obra.desenhar_chumbinho(o, idx, 1.0)
		"anzol":
			Obra.desenhar_anzol(o, idx, true, 1.0)
		"isca":
			Obra.desenhar_isca(o, idx, false, 1.0)
	var mi := MeshInstance3D.new()
	mi.name = "Mont_%s" % grupo
	mi.mesh = o.malha()
	return mi


func _alvo_de(grupo: String, idx: int) -> Vector3:
	match grupo:
		"boia":
			return _ponto_fio(T_BOIA)
		"chumbinho":
			return _ponto_fio(T_CHUMBINHO)
		"anzol":
			return _ponto_fio(T_ANZOL)
		"isca":
			# Posicionada encaixada na curva/ponta do anzol.
			var p_anzol: Vector3 = _ponto_fio(T_ANZOL)
			match clampi(idx, 0, 2):
				0:
					return p_anzol + Vector3(0.017, -0.025, 0.0)
				1:
					return p_anzol + Vector3(0.013, -0.028, 0.0)
				_:
					return p_anzol + Vector3(0.012, -0.026, 0.0)
	return Vector3.ZERO


func poe(grupo: String, i: int) -> bool:
	if _etapa >= ORDEM.size():
		return false
	if grupo != String(ORDEM[_etapa]):
		return false
	if i < 0 or i > 2:
		return false

	# Conclui animações pendentes se o próximo item já foi chamado antes do fim.
	for a: Dictionary in _anims:
		var n_ant: Node3D = a["no"]
		var nf_ant: Node3D = a["no_fio"]
		n_ant.position = a["alvo"]
		n_ant.rotation = Vector3.ZERO
		nf_ant.scale = Vector3.ONE
		nf_ant.visible = true
	_anims.clear()

	var alvo: Vector3 = _alvo_de(grupo, i)
	var origem: Vector3 = alvo + Vector3(0.115, 0.032, 0.030)

	var peca: MeshInstance3D = _criar_peca(grupo, i)
	peca.position = origem
	add_child(peca)
	_pecas_montadas[grupo] = peca

	var raio_no: float = 0.0038 if grupo != "isca" else 0.0034
	var no_fio: MeshInstance3D = _criar_no_fio(raio_no, 3)
	no_fio.name = "No_%s" % grupo
	if grupo == "boia":
		no_fio.position = alvo + Vector3(0.0, 0.056, 0.0)
	elif grupo == "chumbinho":
		no_fio.position = alvo + Vector3(0.0, 0.013, 0.0)
	elif grupo == "anzol":
		no_fio.position = alvo + Vector3(0.0, 0.008, 0.0)
	else:
		# Pequeno nó/laço de reforço na ponta da isca junto ao anzol.
		no_fio.position = _ponto_fio(T_ANZOL) + Vector3(0.020, -0.022, 0.0)
	no_fio.scale = Vector3.ONE * 0.15
	no_fio.visible = false
	add_child(no_fio)
	_nos_montados[grupo] = no_fio

	_etapa += 1
	var e_ultima: bool = (_etapa == ORDEM.size())
	_anims.append({
		"no": peca,
		"no_fio": no_fio,
		"alvo": alvo,
		"origem": origem,
		"tempo": 0.0,
		"finaliza_pronta": e_ultima,
	})
	return true


func completa() -> bool:
	return _pronta


func _process(delta: float) -> void:
	if _anims.is_empty():
		return
	var restantes: Array = []
	for a: Dictionary in _anims:
		var t_novo: float = minf(float(a["tempo"]) + delta, DURACAO_NO)
		a["tempo"] = t_novo
		var u: float = t_novo / DURACAO_NO
		var peca: Node3D = a["no"]
		var no_fio: Node3D = a["no_fio"]
		var alvo: Vector3 = a["alvo"]
		var origem: Vector3 = a["origem"]

		if u < 0.65:
			# Fase 1: peça chega suavemente em arco até o fio.
			var k: float = u / 0.65
			var s: float = k * k * (3.0 - 2.0 * k)
			var arco: float = sin(k * PI) * 0.018
			peca.position = origem.lerp(alvo, s) + Vector3(0.0, arco, 0.0)
			peca.rotation = Vector3(0.0, (1.0 - s) * 0.65, (1.0 - s) * -0.35)
			no_fio.visible = false
		else:
			# Fase 2: aperto do nó (rotação curta amortecida e nó se fecha sobre o fio).
			var kn: float = (u - 0.65) / 0.35
			var s_no: float = kn * kn * (3.0 - 2.0 * kn)
			peca.position = alvo
			peca.rotation = Vector3(0.0, sin(kn * TAU) * 0.35 * (1.0 - kn), sin(kn * PI) * 0.10 * (1.0 - kn))
			no_fio.visible = true
			no_fio.scale = Vector3.ONE * lerpf(0.25, 1.0, s_no)
			no_fio.rotation.y = (1.0 - s_no) * TAU

		if u >= 1.0:
			peca.position = alvo
			peca.rotation = Vector3.ZERO
			no_fio.visible = true
			no_fio.scale = Vector3.ONE
			no_fio.rotation = Vector3.ZERO
			if bool(a["finaliza_pronta"]) and not _pronta:
				_pronta = true
				ficou_pronta.emit()
		else:
			restantes.append(a)
	_anims = restantes
