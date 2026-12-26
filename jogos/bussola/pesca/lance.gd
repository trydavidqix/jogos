extends RefCounted
## Relógio da pescaria. Só usa a borda de pressão para fisgar.
signal mudou(fase: StringName)
const TIPOS := [&"pescada", &"tucunare", &"tambaqui", &"dourada", &"peixe-lua-das-mares"]
const NOMES := ["Pescada-amarela", "Tucunaré", "Tambaqui", "Dourada", "Lua das Marés"]
# Menor e maior comprimento em cm, força e peso no sorteio.
const DADOS := [[21, 33, .65, 36], [26, 39, .87, 28], [29, 42, .94, 19], [34, 48, 1.12, 12], [24, 36, 1.26, 5]]
const TEMPO_AR := .94
const SALTO := 1.16
const EXIBIR := 3.6
var rng := RandomNumberGenerator.new()
var fase: StringName = &"livre"
var tempo := 0.0
var carga := 0.0
var tensao := 0.0
var progresso := 0.0
var tipo := 0
var tamanho := 0.0
var total := 0
var fugas := 0
var puxando := false
var puxao := 0.0
var _demora := 0.0
var _folga := 0.0
var _nivel := 0.0

func mudar(nome: StringName) -> void:
	fase = nome
	tempo = 0.0
	mudou.emit(fase)

func preparar() -> void:
	carga = 0.0
	tensao = 0.0
	progresso = 0.0
	puxao = 0.0
	puxando = false
	mudar(&"pronto")

func sortear() -> void:
	var sorte := rng.randi_range(1,100) if total > 0 else 1
	for i in DADOS.size():
		sorte -= int(DADOS[i][3])
		if sorte <= 0:
			tipo = i
			break
	tamanho = float(rng.randi_range(DADOS[tipo][0],DADOS[tipo][1]))
	_nivel = clampf(total * .14 - fugas * .18, 0.0, 1.0)
	_demora = rng.randf_range(1.7, 3.1)
	_folga = 0.0

func escapar() -> void:
	fugas += 1
	tensao = 0.0
	puxando = false
	puxao = 0.0
	progresso = 0.0
	mudar(&"voltou")

func passo(dt: float, segura: bool, apertou: bool) -> void:
	tempo += dt
	match fase:
		&"pronto":
			if segura: mudar(&"carrega")
		&"carrega":
			carga = smoothstep(0.0, 1.15, tempo)
			if not segura:
				sortear()
				mudar(&"lanca")
		&"lanca":
			if tempo >= TEMPO_AR: mudar(&"espera")
		&"espera":
			if tempo >= _demora: mudar(&"morde")
		&"morde":
			if apertou:
				tensao = .18
				mudar(&"luta")
			elif total > 0 and fugas < 3 and tempo > 3.6 - 1.85 * _nivel:
				escapar()
		&"luta":
			puxando = segura
			puxao = pow(.5+.5*sin(tempo*(2.95+tipo*.15)-1.4), 2)
			var forca := float(DADOS[tipo][2])
			if segura:
				_folga = 0.0
				tensao += dt * (.083 + .11*_nivel + forca*puxao*(.43+.65*_nivel))
				progresso += dt * (.315 - .078*_nivel - .102*puxao) / (.86+.2*forca)
			else:
				_folga += dt
				tensao = maxf(.0, tensao - dt*.82)
				progresso = maxf(.0, progresso - dt*(.038 + .041*puxao))
			if total == 0 or fugas >= 3:
				tensao = minf(tensao, .73)
			elif tensao >= 1.0 or _folga > 6.5:
				escapar()
				return
			if progresso >= 1.0:
				puxando = false
				fugas = 0
				progresso = 1.0
				mudar(&"salto")
		&"voltou":
			if tempo >= .82:
				sortear()
				_demora = .92
				mudar(&"espera")
		&"salto":
			if tempo >= SALTO: mudar(&"mostra")
		&"mostra":
			if tempo >= EXIBIR: mudar(&"cesto")
		&"cesto":
			if tempo >= 1.08: mudar(&"guardado")
