extends Node

signal mudou
signal farol_aceso(id: String)
signal ferramenta_obtida
signal fala(nome: String, texto: String)
signal vida_mudou(vida: int)

const VIDA_MAX := 4
const FAROIS := ["baia", "terraco", "agulhas"]
const VERSAO := 1

var vida := VIDA_MAX
var sementes: Dictionary = {}
var farois: Dictionary = {}
var cata_vento := false
var final_feito := false
var ponto := Vector3.ZERO
var tem_ponto := false
var gravar_ativo := true:
	set(valor):
		gravar_ativo = valor
		if not valor:
			set_process(false)
var caminho := "user://progresso.json":
	set(valor):
		if valor != caminho:
			set_process(false)
			_proxima_gravacao = 0
			caminho = valor

var _proxima_gravacao := 0


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	set_process(false)


func _alterado() -> void:
	set_process(gravar_ativo)
	mudou.emit()


func apanhar(indice: int) -> bool:
	if indice < 0 or sementes.has(indice):
		return false
	sementes[indice] = true
	_alterado()
	return true


func acender(id: String) -> bool:
	if id not in FAROIS or farois.has(id):
		return false
	farois[id] = true
	farol_aceso.emit(id)
	_alterado()
	return true


func todos_acesos() -> bool:
	return farois.has_all(FAROIS)


func dar_cata_vento() -> void:
	if not cata_vento:
		cata_vento = true
		ferramenta_obtida.emit()
		_alterado()


func ferir(n := 1) -> bool:
	if n <= 0 or vida == 0:
		return false
	vida = maxi(0, vida - n)
	vida_mudou.emit(vida)
	_alterado()
	return vida == 0


func curar(n := 1) -> void:
	if n > 0 and vida < VIDA_MAX:
		vida += mini(n, VIDA_MAX - vida)
		vida_mudou.emit(vida)
		_alterado()


func dizer(nome: String, texto: String) -> void:
	fala.emit(nome, texto)


func definir_ponto(p: Vector3) -> void:
	if p.is_finite() and (not tem_ponto or ponto != p):
		ponto = p
		tem_ponto = true
		_alterado()


func reiniciar() -> void:
	vida = VIDA_MAX
	sementes.clear()
	farois.clear()
	cata_vento = false
	final_feito = false
	ponto = Vector3.ZERO
	tem_ponto = false
	vida_mudou.emit(vida)
	_alterado()


## Ao sair da app grava ja o que falta, sem esperar pelo intervalo.
func _notification(o_que: int) -> void:
	if o_que in [NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_WM_CLOSE_REQUEST, NOTIFICATION_WM_GO_BACK_REQUEST]:
		if is_processing():
			_proxima_gravacao = 0
			gravar()


func _process(_delta: float) -> void:
	if Time.get_ticks_msec() >= _proxima_gravacao:
		gravar()


func gravar() -> void:
	if not gravar_ativo:
		return
	if Time.get_ticks_msec() < _proxima_gravacao:
		set_process(true)
		return
	set_process(false)
	var dados := {
		"versao": VERSAO,
		"vida": vida,
		"sementes": sementes.keys(),
		"farois": farois.keys(),
		"cata_vento": cata_vento,
		"final_feito": final_feito,
		"ponto": [ponto.x, ponto.y, ponto.z],
		"tem_ponto": tem_ponto,
	}
	var temporario := caminho + ".tmp"
	var arquivo := FileAccess.open(temporario, FileAccess.WRITE)
	if not arquivo:
		push_warning("Falha ao abrir o arquivo temporário de progresso.")
		_tentar_depois()
		return
	arquivo.store_string(JSON.stringify(dados))
	arquivo.flush()
	var erro := arquivo.get_error()
	arquivo.close()
	if erro == OK:
		erro = DirAccess.rename_absolute(temporario, caminho)
	if erro != OK:
		DirAccess.remove_absolute(temporario)
		push_warning("Falha ao salvar o progresso: " + error_string(erro))
		_tentar_depois()
		return
	_proxima_gravacao = Time.get_ticks_msec() + 1000


func _tentar_depois() -> void:
	_proxima_gravacao = Time.get_ticks_msec() + 1000
	set_process(true)


func _numero(valor: Variant) -> bool:
	return (valor is float or valor is int) and is_finite(valor)


func _inteiro(valor: Variant, limite: int) -> bool:
	return _numero(valor) and valor >= 0 and valor <= limite and valor == floorf(valor)


func carregar() -> bool:
	if not FileAccess.file_exists(caminho):
		return false
	var json := JSON.new()
	if json.parse(FileAccess.get_file_as_string(caminho)) != OK or not json.data is Dictionary:
		return false
	var dados: Dictionary = json.data
	if not _inteiro(dados.get("versao"), VERSAO) or dados.versao != VERSAO:
		return false
	if not _inteiro(dados.get("vida"), VIDA_MAX):
		return false
	for chave: String in ["cata_vento", "final_feito", "tem_ponto"]:
		if not dados.get(chave) is bool:
			return false
	if not dados.get("sementes") is Array or not dados.get("farois") is Array:
		return false
	if not dados.get("ponto") is Array or dados.ponto.size() != 3:
		return false
	for componente: Variant in dados.ponto:
		if not _numero(componente):
			return false
	var local := Vector3(dados.ponto[0], dados.ponto[1], dados.ponto[2])
	if not local.is_finite():
		return false

	# O JSON lê números como float. Reconstrói as chaves int antes de trocar o estado.
	var coletadas: Dictionary = {}
	for indice: Variant in dados.sementes:
		if not _inteiro(indice, 2147483647):
			return false
		coletadas[int(indice)] = true
	var acesos: Dictionary = {}
	for id: Variant in dados.farois:
		if not id is String or id not in FAROIS:
			return false
		acesos[id] = true

	set_process(false)
	vida = int(dados.vida)
	sementes = coletadas
	farois = acesos
	cata_vento = dados.cata_vento
	final_feito = dados.final_feito
	ponto = local
	tem_ponto = dados.tem_ponto
	vida_mudou.emit(vida)
	mudou.emit()
	return true
