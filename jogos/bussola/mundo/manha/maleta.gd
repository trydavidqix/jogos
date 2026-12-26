class_name MaletaPesca
extends Node3D
## Maletinha antiga de pesca do avô (0,46 x 0,30 x 0,17 m), origem no centro da base, frente para -Z.

signal abriu

const Obra := preload("obra_maleta.gd")

const DURACAO_ABERTURA := 0.70
const ANG_ABERTA := deg_to_rad(108.0)
const ANG_FECHO_SOLTO := deg_to_rad(-54.0)
const ALTURA_REALCE := 0.03

const SHADER_REALCE := """
shader_type spatial;
render_mode unshaded, blend_add, cull_back;

uniform vec3 cor_brilho = vec3(0.95, 0.76, 0.32);
uniform float forca = 0.48;

void fragment() {
	float ndv = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float fresnel = pow(1.0 - ndv, 1.75);
	ALBEDO = cor_brilho * (0.18 + 0.82 * fresnel) * forca;
	ALPHA = 1.0;
}
"""

var _tampa_pivo: Node3D = null
var _fecho_e: Node3D = null
var _fecho_d: Node3D = null
var _pecas: Dictionary = {}
var _pos_base: Dictionary = {}
var _realcada: String = ""
var _mat_realce: ShaderMaterial = null

var _aberta: bool = false
var _animando: bool = false
var _abrindo: bool = false
var _tempo: float = 0.0


func _init() -> void:
	_construir()


func _construir() -> void:
	Obra.construir_corpo(self)

	# Pivô da tampa na linha da dobradiça atrás (+Z = 0,150, Y = 0,118).
	_tampa_pivo = Node3D.new()
	_tampa_pivo.name = "TampaPivo"
	_tampa_pivo.position = Vector3(0.0, Obra.ALT_CAIXA, Obra.PROF * 0.5)
	add_child(_tampa_pivo)
	Obra.construir_tampa(_tampa_pivo)

	# Pivôs dos dois fechos na frente (-Z = -0,150).
	_fecho_e = Node3D.new()
	_fecho_e.name = "FechoE"
	_fecho_e.position = Vector3(-0.130, 0.095, -Obra.PROF * 0.5 - 0.002)
	add_child(_fecho_e)
	Obra.construir_fecho(_fecho_e, "PresilhaE")

	_fecho_d = Node3D.new()
	_fecho_d.name = "FechoD"
	_fecho_d.position = Vector3(0.130, 0.095, -Obra.PROF * 0.5 - 0.002)
	add_child(_fecho_d)
	Obra.construir_fecho(_fecho_d, "PresilhaD")

	# As 11 peças separadas: linha0..1, anzol0..2, boia0..2, isca0..2.
	_pos_base = Obra.posicoes_pecas()
	_pecas = Obra.construir_pecas(self)

	# Material de brilho suave para realca().
	var sh := Shader.new()
	sh.code = SHADER_REALCE
	_mat_realce = ShaderMaterial.new()
	_mat_realce.shader = sh

	# Marcadores: camera (vista de cima, inclinada 25 graus, a 0,62 m), mao_e, mao_d.
	var alvo := Vector3(0.0, 0.085, 0.0)
	var ang_cam: float = deg_to_rad(25.0)
	var dist_cam: float = 0.62
	var pos_cam := alvo + Vector3(0.0, cos(ang_cam) * dist_cam, -sin(ang_cam) * dist_cam)
	var m_cam := Marker3D.new()
	m_cam.name = "camera"
	m_cam.transform = Transform3D(Basis.looking_at((alvo - pos_cam).normalized(), Vector3.UP), pos_cam)
	add_child(m_cam)

	var m_esq := Marker3D.new()
	m_esq.name = "mao_e"
	m_esq.position = Vector3(0.275, 0.088, -0.095)
	add_child(m_esq)

	var m_dir := Marker3D.new()
	m_dir.name = "mao_d"
	m_dir.position = Vector3(-0.275, 0.088, -0.095)
	add_child(m_dir)


func abrir(b: bool) -> void:
	if b == _aberta and not _animando:
		return
	_abrindo = b
	_animando = true
	_tempo = 0.0


func realca(nome: String) -> void:
	if _realcada != "" and _pecas.has(_realcada):
		var ant: MeshInstance3D = _pecas[_realcada]
		ant.position = _pos_base[_realcada]
		ant.material_overlay = null
	_realcada = ""
	if nome == "" or not _pecas.has(nome):
		return
	var atual: MeshInstance3D = _pecas[nome]
	if not atual.visible:
		return
	atual.position = (_pos_base[nome] as Vector3) + Vector3(0.0, ALTURA_REALCE, 0.0)
	atual.material_overlay = _mat_realce
	_realcada = nome


func tira(nome: String) -> void:
	if not _pecas.has(nome):
		return
	if _realcada == nome:
		realca("")
	var mi: MeshInstance3D = _pecas[nome]
	mi.position = _pos_base[nome]
	mi.material_overlay = null
	mi.visible = false


func repor() -> void:
	realca("")
	for nome: String in _pecas.keys():
		var mi: MeshInstance3D = _pecas[nome]
		mi.position = _pos_base[nome]
		mi.material_overlay = null
		mi.visible = true


func _process(delta: float) -> void:
	if not _animando:
		return
	_tempo = minf(_tempo + delta, DURACAO_ABERTURA)
	var u: float = _tempo / DURACAO_ABERTURA

	if _abrindo:
		# Fechos saltam rápido nos primeiros 20% do tempo.
		var u_fecho: float = clampf(u / 0.20, 0.0, 1.0)
		var salto_fecho: float = sin(u_fecho * PI * 0.5) + 0.14 * sin(u_fecho * PI)
		var ang_f: float = ANG_FECHO_SOLTO * minf(salto_fecho, 1.12)
		_fecho_e.rotation.x = ang_f
		_fecho_d.rotation.x = ang_f

		# Tampa começa logo após os fechos destravarem (u >= 0.08), com balanço pequeno no fim.
		var ut: float = clampf((u - 0.08) / 0.92, 0.0, 1.0)
		var curva: float
		if ut < 0.78:
			var k: float = ut / 0.78
			curva = 1.0 - pow(1.0 - k, 3.0)
		else:
			# Pequeno balanço amortecido (passa ~3,2 graus e assenta em 108 graus exatos).
			var kb: float = (ut - 0.78) / 0.22
			curva = 1.0 + 0.032 * sin(kb * TAU) * (1.0 - kb)
		_tampa_pivo.rotation.x = ANG_ABERTA * curva
		if u >= 1.0:
			_tampa_pivo.rotation.x = ANG_ABERTA
			_fecho_e.rotation.x = ANG_FECHO_SOLTO
			_fecho_d.rotation.x = ANG_FECHO_SOLTO
			_animando = false
			_aberta = true
			abriu.emit()
	else:
		# Tampa fecha suavemente até u = 0.82; fechos trancam nos 18% finais.
		var ut: float = clampf(u / 0.82, 0.0, 1.0)
		var curva: float = 1.0 - (ut * ut * (3.0 - 2.0 * ut))
		_tampa_pivo.rotation.x = ANG_ABERTA * curva
		var uf: float = clampf((u - 0.80) / 0.20, 0.0, 1.0)
		var ang_f: float = ANG_FECHO_SOLTO * (1.0 - uf * uf)
		_fecho_e.rotation.x = ang_f
		_fecho_d.rotation.x = ang_f
		if u >= 1.0:
			_tampa_pivo.rotation.x = 0.0
			_fecho_e.rotation.x = 0.0
			_fecho_d.rotation.x = 0.0
			_animando = false
			_aberta = false
