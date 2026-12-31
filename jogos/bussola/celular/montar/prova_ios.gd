extends Node
## Só entra na cópia de teste do simulador. O jogo do repositório não muda.
## Na vila, liga as partes por grupos e deixa rasto de ciclo e de tempo.

const GRUPOS: PackedStringArray = [
	"vazio", "chao", "casas", "plantas", "agua", "personagens", "ceu", "sombras", "efeitos", "tudo"
]
const ESPERA_GRUPO_MS := 8000
const QUADROS_GRUPO := 20

var _quadros := 0
var _desenhou := false
var _cena_pronta := false
var _vila := false
var _indice := -1
var _inicio_grupo_ms := 0
var _quadros_no_grupo := 0
var _visiveis: Dictionary = {}
var _sombras: Dictionary = {}
var _ceu_guardado: Array = []
var _prova: PackedStringArray = []


func _marcar(texto: String) -> void:
	print(texto)
	_prova.append(texto)
	var f := FileAccess.open("user://prova.txt", FileAccess.WRITE)
	if f == null:
		return
	f.store_string("\n".join(_prova) + "\n")
	f.close()


func _ready() -> void:
	var versao: Dictionary = Engine.get_version_info()
	_marcar("PROVA IOS: motor " + str(versao.get("string", versao)))
	_marcar("PROVA IOS: os=" + OS.get_name() + " " + OS.get_version())
	_marcar("PROVA IOS: renderer=" + str(ProjectSettings.get_setting("rendering/renderer/rendering_method")))
	RenderingServer.frame_post_draw.connect(_ao_desenhar)
	_esperar_cena()


func _process(_dt: float) -> void:
	_quadros += 1
	_gravar_ciclo()
	if _quadros == 1 or _quadros % 30 == 0:
		_marcar("PROVA IOS: processo " + str(_quadros))
	# Esconde cedo: o primeiro desenho da cena completa não pode chegar antes do grupo vazio.
	if not _cena_pronta:
		var cena := get_tree().current_scene
		if cena != null:
			var caminho := str(cena.scene_file_path)
			if caminho.ends_with("porto.tscn") or caminho.ends_with("abertura.tscn"):
				_esconder_visiveis(cena)
				_abrir_vista(cena)
	if _cena_pronta and _vila:
		_abrir_vista(get_tree().root)
	if _indice >= 0 and _indice < GRUPOS.size():
		_quadros_no_grupo += 1
		var passou := Time.get_ticks_msec() - _inicio_grupo_ms
		if _quadros_no_grupo >= QUADROS_GRUPO or passou >= ESPERA_GRUPO_MS:
			_fechar_grupo(passou)


func _ao_desenhar() -> void:
	if _desenhou:
		return
	_desenhou = true
	_marcar("PROVA IOS: desenhou")


func _gravar_ciclo() -> void:
	var f := FileAccess.open("user://ciclo.txt", FileAccess.WRITE)
	if f == null:
		return
	var grupo := ""
	if _indice >= 0 and _indice < GRUPOS.size():
		grupo = GRUPOS[_indice]
	f.store_string("%d %d %s\n" % [_quadros, Time.get_ticks_msec(), grupo])
	f.close()


func _esperar_cena() -> void:
	for _i in 900:
		await get_tree().process_frame
		var cena := get_tree().current_scene
		if cena == null or not cena.is_node_ready():
			continue
		var caminho := str(cena.scene_file_path)
		_marcar("PROVA IOS: cena=" + caminho)
		if caminho.ends_with("abertura.tscn"):
			_marcar("MENU PRONTO")
			_vila = true
		elif caminho.ends_with("porto.tscn"):
			_marcar("VILA PRONTA")
			_vila = true
		elif caminho.ends_with("prova_meio.tscn"):
			_marcar("MEIO CENA")
		else:
			_marcar("CENA PRONTA " + caminho)
		_cena_pronta = true
		if _vila:
			_abrir_vista(cena)
			_preparar_vila()
			_abrir_grupo(0)
		return
	printerr("PROVA IOS: a cena principal não ficou pronta")


func _preparar_vila() -> void:
	_catalogar(get_tree().root)
	_guardar_ceu(get_tree().root)
	_marcar("PROVA IOS: catalogo visiveis=" + str(_visiveis.size()) + " luzes=" + str(_sombras.size()))


func _abrir_vista(no: Node) -> void:
	# Só na cópia: a abertura começa tapada e o simulador não chega ao quadro seguinte.
	if no is ColorRect:
		var rect := no as ColorRect
		if rect.color.a > 0.2:
			rect.color.a = 0.0
		if rect.material != null:
			rect.material = null
	for filho in no.get_children():
		_abrir_vista(filho)


func _esconder_visiveis(no: Node) -> void:
	if no is VisualInstance3D:
		if not _visiveis.has(no):
			_visiveis[no] = (no as VisualInstance3D).visible
		(no as VisualInstance3D).visible = false
	if no is Light3D and not _sombras.has(no):
		_sombras[no] = (no as Light3D).shadow_enabled
	for filho in no.get_children():
		_esconder_visiveis(filho)


func _catalogar(no: Node) -> void:
	if no is VisualInstance3D and not _visiveis.has(no):
		_visiveis[no] = (no as VisualInstance3D).visible
	if no is Light3D and not _sombras.has(no):
		_sombras[no] = (no as Light3D).shadow_enabled
	for filho in no.get_children():
		_catalogar(filho)


func _guardar_ceu(no: Node) -> void:
	var env: Environment = null
	if no is WorldEnvironment:
		env = (no as WorldEnvironment).environment
	elif no is Camera3D:
		env = (no as Camera3D).environment
	if env != null:
		_ceu_guardado.append({
			"env": env,
			"modo": env.background_mode,
			"cor": env.background_color,
			"ceu": env.sky,
			"ambiente": env.ambient_light_source,
			"glow": env.glow_enabled,
			"fog": env.fog_enabled,
		})
	for filho in no.get_children():
		_guardar_ceu(filho)


func _abrir_grupo(i: int) -> void:
	_indice = i
	_quadros_no_grupo = 0
	_inicio_grupo_ms = Time.get_ticks_msec()
	_aplicar_ate(GRUPOS[i])
	_marcar("PROVA IOS: GRUPO " + GRUPOS[i] + " INICIO t=" + str(_inicio_grupo_ms) + " ciclo=" + str(_quadros))


func _fechar_grupo(passou_ms: int) -> void:
	var nome := GRUPOS[_indice]
	_marcar(
		"PROVA IOS: GRUPO " + nome + " PRONTO ms=" + str(passou_ms)
		+ " ciclo=" + str(_quadros) + " desenhou=" + str(_desenhou)
	)
	if _indice + 1 >= GRUPOS.size():
		_indice = GRUPOS.size()
		_marcar("PROVA IOS: GRUPOS FIM ciclo=" + str(_quadros))
		return
	_abrir_grupo(_indice + 1)


func _aplicar_ate(ate: String) -> void:
	var ligados := {}
	for g in GRUPOS:
		ligados[g] = true
		if g == ate:
			break
	var tudo := ate == "tudo"
	for no in _visiveis.keys():
		if not is_instance_valid(no):
			continue
		var vis := no as VisualInstance3D
		if tudo:
			vis.visible = bool(_visiveis[no])
			continue
		if ate == "vazio":
			vis.visible = false
			continue
		var grupo := _grupo_de(vis)
		vis.visible = bool(_visiveis[no]) and bool(ligados.get(grupo, false))
	for luz in _sombras.keys():
		if not is_instance_valid(luz):
			continue
		var l := luz as Light3D
		if tudo or bool(ligados.get("sombras", false)):
			l.shadow_enabled = bool(_sombras[luz])
		else:
			l.shadow_enabled = false
	_aplicar_ceu(tudo or bool(ligados.get("ceu", false)), tudo or bool(ligados.get("efeitos", false)))


func _aplicar_ceu(ceu_ligado: bool, efeitos: bool) -> void:
	for item in _ceu_guardado:
		var env: Environment = item["env"]
		if env == null:
			continue
		if ceu_ligado:
			env.background_mode = item["modo"]
			env.background_color = item["cor"]
			env.sky = item["ceu"]
			env.ambient_light_source = item["ambiente"]
		else:
			env.background_mode = Environment.BG_COLOR
			env.background_color = Color(0.45, 0.70, 0.88)
			env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
			env.sky = null
		if efeitos:
			env.glow_enabled = item["glow"]
			env.fog_enabled = item["fog"]
		else:
			env.glow_enabled = false
			env.fog_enabled = false


func _grupo_de(no: Node) -> String:
	var caminho := str(no.get_path()).to_lower()
	var nome := str(no.name).to_lower()
	if _tem_ancestral(no, ["menino", "mico", "pai", "mae", "avocozinheira", "avopescador"]):
		return "personagens"
	if "personagen" in caminho:
		return "personagens"
	if nome == "mar" or "enseada" in caminho or _shader_tem(no, ["mar.gdshader", "enseada", "agua.gdshader"]):
		return "agua"
	if nome in ["erva", "arvoredo", "jardim", "prado", "tufo", "folhassoltas"] \
			or "vegetacao" in caminho \
			or _shader_tem(no, ["erva", "copa", "folha", "casca", "palma", "solta", "fibra", "primavera"]):
		return "plantas"
	if nome == "chao" or _shader_tem(no, ["chao.gdshader", "campo.gdshader"]):
		return "chao"
	if no is GPUParticles3D or no is CPUParticles3D or no is GPUParticles2D or no is CPUParticles2D:
		return "efeitos"
	if _tem_ancestral(no, ["ambiente"]):
		return "efeitos"
	if nome in ["casa", "taverna", "forja", "farol", "portaazul", "barcoavo"] \
			or nome.begins_with("veleiro") \
			or _shader_tem(no, ["porto.gdshader", "janela", "vela", "mansarda"]):
		return "casas"
	if no is Light3D:
		return "efeitos"
	return "casas"


func _tem_ancestral(no: Node, nomes: Array) -> bool:
	var atual: Node = no
	while atual != null:
		if str(atual.name).to_lower() in nomes:
			return true
		atual = atual.get_parent()
	return false


func _shader_tem(no: Node, pedacos: Array) -> bool:
	var mats: Array = []
	if no is MeshInstance3D:
		var malha := no as MeshInstance3D
		if malha.material_override != null:
			mats.append(malha.material_override)
		if malha.mesh != null:
			for i in malha.mesh.get_surface_count():
				mats.append(malha.get_active_material(i))
	elif no is MultiMeshInstance3D:
		var mm := no as MultiMeshInstance3D
		if mm.material_override != null:
			mats.append(mm.material_override)
	elif no is GPUParticles3D:
		var p := no as GPUParticles3D
		if p.material_override != null:
			mats.append(p.material_override)
	for mat in mats:
		var codigo := _codigo_material(mat)
		for pedaco in pedacos:
			if pedaco in codigo:
				return true
	return false


func _codigo_material(mat: Material) -> String:
	if mat is ShaderMaterial:
		var sh: Shader = (mat as ShaderMaterial).shader
		if sh == null:
			return ""
		return (sh.resource_path + " " + sh.code).to_lower()
	if mat != null:
		return str(mat.resource_path).to_lower()
	return ""
