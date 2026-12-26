extends Control

## Desenha qualquer um dos 6 brasoes do livro em estilo pintado a mao,
## com luz e sombra, textura de tecido/madeira gasta e bordas irregulares.
## Toda a geometria e pre-calculada apenas quando o indice ou o tamanho muda.

const TOTAL_BRASOES: int = 6
const INDICE_CERTO: int = 3

const REINOS: Array = [
	{
		"nome": "Reino de Pedra Funda",
		"frase": "Uma torre alta guarda o vale frio.",
		"dica": "Falta o sol atrás da torre!",
		"dica_br": "Falta o sol atrás da torre!",
	},
	{
		"nome": "Reino de Sol Dourado",
		"frase": "O sol brilha cedo sobre os campos.",
		"dica": "Falta a torre preta!",
		"dica_br": "Falta a torre preta na frente!",
	},
	{
		"nome": "Reino de Névoa Clara",
		"frase": "A torre branca vigia o mar calmo.",
		"dica": "A torre é preta!",
		"dica_br": "A torre é preta e o fundo é vermelho!",
	},
	{
		"nome": "Reino da Torre e do Sol",
		"frase": "A torre negra acorda com o sol.",
		"dica": "",
		"dica_br": "",
	},
	{
		"nome": "Reino das Torres Gêmeas",
		"frase": "Duas torres vigiam a ponte de pedra.",
		"dica": "Só tem uma torre!",
		"dica_br": "No mapa só tem uma torre!",
	},
	{
		"nome": "Reino do Porto Velho",
		"frase": "Um barco navega rumo ao sol.",
		"dica": "Tem torre, não barco!",
		"dica_br": "No mapa tem uma torre, não um barco!",
	},
]

# Proporcoes exatas do escudo de ref/pistas.gd normalizadas pelo raio externo (0.108).
const ESCUDO_BASE: Array = [
	Vector2(-0.80, -1.00),
	Vector2(0.80, -1.00),
	Vector2(0.80, 0.10),
	Vector2(0.52, 0.70),
	Vector2(0.00, 1.15),
	Vector2(-0.52, 0.70),
	Vector2(-0.80, 0.10),
]

const ESCALA_CAMPO: float = 0.094 / 0.108 # 0.87037
const SOL_CENTRO_Y: float = -0.022 / 0.108 # -0.20370
const SOL_BASE_R: float = 0.030 / 0.108 # 0.27778
const SOL_PONTA_X: float = 0.062 / 0.108 # 0.57407
const SOL_PONTA_Y: float = 0.055 / 0.108 # 0.50926

@export_range(0, 5) var indice: int = INDICE_CERTO:
	set(valor):
		var novo: int = clampi(valor, 0, TOTAL_BRASOES - 1)
		if indice != novo:
			indice = novo
			_sujo = true
			queue_redraw()

@export var gasto_mapa: bool = false:
	set(valor):
		if gasto_mapa != valor:
			gasto_mapa = valor
			_sujo = true
			queue_redraw()

@export_range(0.0, 1.0) var brilho_acerto: float = 0.0:
	set(valor):
		var novo: float = clampf(valor, 0.0, 1.0)
		if not is_equal_approx(brilho_acerto, novo):
			brilho_acerto = novo
			queue_redraw()

var _sujo: bool = true
var _ultimo_tamanho: Vector2 = Vector2.ZERO
var _centro: Vector2 = Vector2.ZERO
var _escala: float = 100.0

# Camadas pre-calculadas em arrays paralelos fortemente tipados (zero alocacao em _draw)
var _poly_pts: Array[PackedVector2Array] = []
var _poly_cor: Array[Color] = []

var _traco_pts: Array[PackedVector2Array] = []
var _traco_cor: Array[Color] = []
var _traco_larg: Array[float] = []

var _circ_pos: Array[Vector2] = []
var _circ_raio: Array[float] = []
var _circ_cor: Array[Color] = []

# Poligonos do halo de acerto pre-calculados
var _halo_externo: PackedVector2Array = PackedVector2Array()
var _halo_interno: PackedVector2Array = PackedVector2Array()


static func dados_reino(idx: int) -> Dictionary:
	return REINOS[clampi(idx, 0, TOTAL_BRASOES - 1)] as Dictionary


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_sujo = true
	queue_redraw()


func _notification(oque: int) -> void:
	if oque == NOTIFICATION_RESIZED:
		if not size.is_equal_approx(_ultimo_tamanho):
			_sujo = true
			queue_redraw()


func _draw() -> void:
	if _sujo or not size.is_equal_approx(_ultimo_tamanho):
		_reconstruir_geometria()

	if brilho_acerto > 0.001:
		var cor_halo_ext: Color = Color(1.0, 0.86, 0.36, 0.24 * brilho_acerto)
		var cor_halo_int: Color = Color(1.0, 0.94, 0.62, 0.42 * brilho_acerto)
		if _halo_externo.size() >= 3:
			draw_colored_polygon(_halo_externo, cor_halo_ext)
		if _halo_interno.size() >= 3:
			draw_colored_polygon(_halo_interno, cor_halo_int)

	for i: int in _poly_pts.size():
		draw_colored_polygon(_poly_pts[i], _poly_cor[i])

	for i: int in _circ_pos.size():
		draw_circle(_circ_pos[i], _circ_raio[i], _circ_cor[i])

	for i: int in _traco_pts.size():
		draw_polyline(_traco_pts[i], _traco_cor[i], _traco_larg[i], true)

	if brilho_acerto > 0.001 and _halo_interno.size() >= 3:
		draw_polyline(_halo_interno, Color(1.0, 0.96, 0.72, 0.65 * brilho_acerto), maxf(2.0, _escala * 0.045), true)


func _reconstruir_geometria() -> void:
	_sujo = false
	_ultimo_tamanho = size
	_poly_pts.clear()
	_poly_cor.clear()
	_traco_pts.clear()
	_traco_cor.clear()
	_traco_larg.clear()
	_circ_pos.clear()
	_circ_raio.clear()
	_circ_cor.clear()

	if size.x < 8.0 or size.y < 8.0:
		return

	# Largura do escudo = 1.60 * escala; altura = 2.15 * escala (com pequena margem para sombra)
	_escala = minf(size.x / 1.88, size.y / 2.42)
	_centro = Vector2(size.x * 0.5, size.y * 0.47)

	var semente: int = (indice + 1) * 7919 + (131 if gasto_mapa else 0)
	var fundo_azul: bool = (indice == 2)
	var tem_sol: bool = (indice != 0)
	var tem_torre_unica: bool = (indice == 0 or indice == 2 or indice == 3)
	var torre_branca: bool = (indice == 2)
	var duas_torres: bool = (indice == 4)
	var tem_barco: bool = (indice == 5)

	# Halos para brilho do acerto
	_halo_externo = _escudo_organico(1.16, Vector2.ZERO, semente + 5, 0.012)
	_halo_interno = _escudo_organico(1.07, Vector2.ZERO, semente + 9, 0.010)

	# 1. Sombra pintada projetada sob o escudo
	_add_poly(_escudo_organico(1.04, Vector2(0.06, 0.09), semente + 11, 0.014), Color(0.08, 0.04, 0.02, 0.22))
	_add_poly(_escudo_organico(1.02, Vector2(0.035, 0.055), semente + 12, 0.012), Color(0.08, 0.04, 0.02, 0.28))

	# 2. Moldura dourada de madeira/latao gasto com volume pintado
	var ouro_base: Color = Color(0.76, 0.57, 0.21) if not gasto_mapa else Color(0.72, 0.54, 0.22)
	var ouro_sombra: Color = Color(0.45, 0.30, 0.10)
	var ouro_luz: Color = Color(0.95, 0.80, 0.39)
	var ouro_brilho: Color = Color(1.0, 0.92, 0.66, 0.42)

	var ext_poly: PackedVector2Array = _escudo_organico(1.0, Vector2.ZERO, semente + 21, 0.016)
	_add_poly(ext_poly, ouro_sombra)
	_add_poly(_escudo_organico(0.985, Vector2(-0.014, -0.016), semente + 22, 0.014), ouro_base)
	_add_poly(_escudo_parcial_topo_esq(0.96, semente + 23), ouro_luz)
	_add_poly(_escudo_parcial_topo_esq(0.92, semente + 24), ouro_brilho)

	# Sulco escuro entre a borda dourada e o campo
	_add_poly(_escudo_organico(ESCALA_CAMPO + 0.024, Vector2(0.008, 0.01), semente + 29, 0.012), Color(0.24, 0.14, 0.06, 0.88))

	# 3. Campo do escudo (vermelho #a3201f ou azul heraldico) com textura de tecido/madeira gasta
	var campo_base: Color = Color(0.15, 0.31, 0.52) if fundo_azul else Color(0.64, 0.125, 0.12)
	var campo_escuro: Color = Color(0.08, 0.18, 0.34) if fundo_azul else Color(0.40, 0.06, 0.06)
	var campo_claro: Color = Color(0.26, 0.47, 0.72) if fundo_azul else Color(0.79, 0.23, 0.18)
	if gasto_mapa:
		campo_base = campo_base.lerp(Color(0.55, 0.38, 0.20), 0.14)
		campo_claro = campo_claro.lerp(Color(0.72, 0.56, 0.32), 0.14)

	var campo_poly: PackedVector2Array = _escudo_organico(ESCALA_CAMPO, Vector2.ZERO, semente + 31, 0.013)
	_add_poly(campo_poly, campo_escuro)
	_add_poly(_escudo_organico(ESCALA_CAMPO * 0.965, Vector2(-0.015, -0.018), semente + 32, 0.013), campo_base)

	# Pinceladas de luz quente no campo (canto superior esquerdo iluminado pela vela)
	_add_poly(_mancha_organica(Vector2(-0.22, -0.34), 0.42, 0.36, 12, semente + 35), Color(campo_claro.r, campo_claro.g, campo_claro.b, 0.44))
	_add_poly(_mancha_organica(Vector2(-0.06, -0.10), 0.50, 0.44, 12, semente + 36), Color(campo_claro.r, campo_claro.g, campo_claro.b, 0.22))
	# Sombra pintada na ponta inferior e borda direita
	_add_poly(_mancha_organica(Vector2(0.24, 0.36), 0.38, 0.42, 12, semente + 37), Color(campo_escuro.r, campo_escuro.g, campo_escuro.b, 0.38))

	# Trama sutil de linho / madeira gasta sobre o campo
	_construir_textura_campo(semente + 40, fundo_azul)

	# 4. Sol nascente de 7 raios (exato de ref/pistas.gd), por tras da torre/barco
	if tem_sol:
		var sol_sem_torre: bool = (indice == 1)
		_construir_sol(semente + 100, sol_sem_torre)

	# 5. Figura principal: torre unica, duas torres ou barco
	if tem_torre_unica:
		_construir_torre(0.0, 1.0, torre_branca, semente + 200)
	elif duas_torres:
		_construir_torre(-0.265, 0.72, false, semente + 240)
		_construir_torre(0.265, 0.72, false, semente + 280)
	elif tem_barco:
		_construir_barco(semente + 320)

	# 6. Desgaste pintado, rebites na moldura e contorno a tinta feito a mao
	_construir_acabamento_pintado(ext_poly, campo_poly, semente + 400)


func _construir_textura_campo(semente: int, fundo_azul: bool) -> void:
	var cor_fibra_clara: Color = Color(0.88, 0.84, 0.74, 0.085) if not fundo_azul else Color(0.82, 0.90, 0.98, 0.085)
	var cor_fibra_escura: Color = Color(0.14, 0.04, 0.02, 0.10) if not fundo_azul else Color(0.03, 0.07, 0.16, 0.12)
	var larg: float = maxf(1.0, _escala * 0.010)

	# Fibras verticais suaves (madeira/tecido gasto)
	for i: int in 9:
		var rx: float = -0.56 + 0.14 * float(i) + _ruido(semente + i * 7) * 0.03
		var topo_y: float = -0.78 + absf(rx) * 0.06
		var base_y: float = 0.76 - absf(rx) * 0.62
		if base_y <= topo_y + 0.2:
			continue
		var p1: Vector2 = _para_tela(Vector2(rx, topo_y))
		var pm: Vector2 = _para_tela(Vector2(rx + _ruido(semente + i * 13) * 0.035, (topo_y + base_y) * 0.5))
		var p2: Vector2 = _para_tela(Vector2(rx + _ruido(semente + i * 19) * 0.025, base_y))
		_add_traco(PackedVector2Array([p1, pm, p2]), cor_fibra_clara if i % 2 == 0 else cor_fibra_escura, larg)

	# Pinceladas horizontais discretas (tecido)
	for j: int in 7:
		var ry: float = -0.64 + 0.21 * float(j)
		var meia_larg: float = 0.60 if ry < 0.10 else lerpf(0.56, 0.16, clampf((ry - 0.10) / 0.72, 0.0, 1.0))
		var pa: Vector2 = _para_tela(Vector2(-meia_larg, ry + _ruido(semente + 50 + j * 5) * 0.02))
		var pb: Vector2 = _para_tela(Vector2(0.0, ry + _ruido(semente + 70 + j * 5) * 0.025))
		var pc: Vector2 = _para_tela(Vector2(meia_larg, ry + _ruido(semente + 90 + j * 5) * 0.02))
		_add_traco(PackedVector2Array([pa, pb, pc]), cor_fibra_escura if j % 2 == 0 else cor_fibra_clara, larg * 0.9)


func _construir_sol(semente: int, sol_sozinho: bool) -> void:
	var centro_sol: Vector2 = Vector2(0.0, SOL_CENTRO_Y + (0.14 if sol_sozinho else 0.0))
	var cor_halo: Color = Color(1.0, 0.78, 0.24, 0.18)
	var cor_sombra: Color = Color(0.84, 0.45, 0.09)
	var cor_base: Color = Color(1.0, 0.76, 0.24) # #ffc23d
	var cor_luz: Color = Color(1.0, 0.92, 0.58)
	var cor_tinta: Color = Color(0.45, 0.22, 0.05, 0.55)

	# Halo quente pintado atras dos raios
	_add_poly(_mancha_organica(centro_sol + Vector2(0.0, -0.14), 0.58, 0.44, 16, semente + 1), cor_halo)

	# 7 raios exatos nas proporcoes de ref/pistas.gd: a = PI * i / 6
	for i: int in 7:
		var ang: float = PI * float(i) / 6.0
		var p_esq: Vector2 = Vector2(
			centro_sol.x + cos(ang - 0.13) * SOL_BASE_R,
			centro_sol.y - sin(ang - 0.13) * SOL_BASE_R
		)
		var p_ponta: Vector2 = Vector2(
			centro_sol.x + cos(ang) * SOL_PONTA_X,
			centro_sol.y - sin(ang) * SOL_PONTA_Y
		)
		var p_dir: Vector2 = Vector2(
			centro_sol.x + cos(ang + 0.13) * SOL_BASE_R,
			centro_sol.y - sin(ang + 0.13) * SOL_BASE_R
		)
		var p_meio_base: Vector2 = (p_esq + p_dir) * 0.5

		# Sombra suave do raio
		var raio_sombra: PackedVector2Array = _poligono_organico(
			PackedVector2Array([p_esq + Vector2(0.018, 0.022), p_ponta + Vector2(0.018, 0.022), p_dir + Vector2(0.018, 0.022)]),
			semente + 10 + i * 5, 0.008, 2
		)
		_add_poly(raio_sombra, Color(0.24, 0.06, 0.02, 0.30))

		# Corpo principal do raio (amarelo dourado)
		var raio_poly: PackedVector2Array = _poligono_organico(
			PackedVector2Array([p_esq, p_ponta, p_dir]),
			semente + 20 + i * 5, 0.009, 2
		)
		_add_poly(raio_poly, cor_base)

		# Faceta sombreada de um lado do raio (efeito pintado a mao)
		var faceta_sombra: PackedVector2Array = _poligono_organico(
			PackedVector2Array([p_meio_base, p_ponta, p_dir]),
			semente + 30 + i * 5, 0.006, 1
		)
		_add_poly(faceta_sombra, Color(cor_sombra.r, cor_sombra.g, cor_sombra.b, 0.45))

		# Brilho quente na outra metade
		var faceta_luz: PackedVector2Array = _poligono_organico(
			PackedVector2Array([p_esq, p_ponta.lerp(p_esq, 0.18), p_meio_base]),
			semente + 40 + i * 5, 0.005, 1
		)
		_add_poly(faceta_luz, Color(cor_luz.r, cor_luz.g, cor_luz.b, 0.52))

		_add_traco(_fechar_poligono(raio_poly), cor_tinta, maxf(1.2, _escala * 0.013))

	# Disco central do sol nascente
	var raio_disco: float = SOL_BASE_R * (1.12 if sol_sozinho else 1.02)
	var disco_poly: PackedVector2Array = _semicirculo_organico(centro_sol, raio_disco, semente + 80, sol_sozinho)
	_add_poly(disco_poly, cor_sombra)
	_add_poly(_semicirculo_organico(centro_sol + Vector2(-0.012, -0.012), raio_disco * 0.90, semente + 81, sol_sozinho), cor_base)
	_add_poly(_mancha_organica(centro_sol + Vector2(-0.05, -0.10), raio_disco * 0.46, raio_disco * 0.38, 10, semente + 82), Color(cor_luz.r, cor_luz.g, cor_luz.b, 0.72))
	_add_traco(_fechar_poligono(disco_poly), cor_tinta, maxf(1.3, _escala * 0.014))

	# Quando e "sol sem torre", adiciona uma faixa sutil de horizonte dourado/colina sob o sol
	if sol_sozinho:
		var colina: PackedVector2Array = _poligono_organico(PackedVector2Array([
			Vector2(-0.46, centro_sol.y + 0.03),
			Vector2(-0.18, centro_sol.y - 0.02),
			Vector2(0.18, centro_sol.y - 0.01),
			Vector2(0.46, centro_sol.y + 0.03),
			Vector2(0.38, centro_sol.y + 0.15),
			Vector2(-0.38, centro_sol.y + 0.15),
		]), semente + 90, 0.008, 2)
		_add_poly(colina, Color(0.55, 0.25, 0.06, 0.65))
		_add_traco(_fechar_poligono(colina), cor_tinta, maxf(1.2, _escala * 0.012))


func _construir_torre(desloc_x: float, fator: float, branca: bool, semente: int) -> void:
	# Proporcoes exatas de ref/pistas.gd:
	# Corpo: centro (0, +0.2037), tam (0.3704, 0.7870) -> x in [-0.1852, +0.1852], y in [-0.1898, +0.5972]
	# Topo:  centro (0, -0.2593), tam (0.5741, 0.1852) -> x in [-0.2870, +0.2870], y in [-0.3519, -0.1667]
	# Ameias: x in [-0.2222, 0.0, +0.2222], y = -0.3981, tam (0.1296, 0.1296)
	var base_y_desloc: float = (1.0 - fator) * 0.16
	var cor_base: Color = Color(0.90, 0.87, 0.80) if branca else Color(0.114, 0.102, 0.141) # #1d1a24
	var cor_sombra: Color = Color(0.64, 0.65, 0.70) if branca else Color(0.055, 0.048, 0.075)
	var cor_luz: Color = Color(0.98, 0.96, 0.90) if branca else Color(0.24, 0.22, 0.29)
	var cor_pedra: Color = Color(0.75, 0.74, 0.73, 0.55) if branca else Color(0.32, 0.29, 0.36, 0.36)
	var cor_fresta: Color = Color(0.18, 0.26, 0.42, 0.88) if branca else Color(0.04, 0.03, 0.05, 0.92)
	var cor_contorno: Color = Color(0.26, 0.25, 0.28, 0.85) if branca else Color(0.04, 0.03, 0.05, 0.95)
	var cor_borda_luz: Color = Color(1.0, 0.96, 0.86, 0.55) if branca else Color(0.55, 0.45, 0.34, 0.38)

	var corpo_rect: Rect2 = Rect2(
		desloc_x - 0.1852 * fator,
		-0.1898 * fator + base_y_desloc,
		0.3704 * fator,
		0.7870 * fator
	)
	var topo_rect: Rect2 = Rect2(
		desloc_x - 0.2870 * fator,
		-0.3519 * fator + base_y_desloc,
		0.5741 * fator,
		0.1852 * fator
	)
	var ameia_larg: float = 0.1296 * fator
	var ameia_alt: float = 0.1296 * fator
	var ameia_y: float = (-0.3981 - 0.0648) * fator + base_y_desloc
	var ameia_xs: PackedFloat32Array = PackedFloat32Array([-0.2222, 0.0, 0.2222])

	# Sombra projetada da torre sobre o fundo e o sol
	var sh_off: Vector2 = Vector2(0.036, 0.036) * fator
	_add_poly(_retangulo_organico(Rect2(corpo_rect.position + sh_off, corpo_rect.size), semente + 1, 0.009), Color(0.08, 0.03, 0.02, 0.34))
	_add_poly(_retangulo_organico(Rect2(topo_rect.position + sh_off, topo_rect.size), semente + 2, 0.008), Color(0.08, 0.03, 0.02, 0.34))
	for k: int in 3:
		var ax: float = desloc_x + ameia_xs[k] * fator - ameia_larg * 0.5
		_add_poly(_retangulo_organico(Rect2(Vector2(ax, ameia_y) + sh_off, Vector2(ameia_larg, ameia_alt)), semente + 3 + k, 0.006), Color(0.08, 0.03, 0.02, 0.32))

	# Corpo principal da torre
	var corpo_poly: PackedVector2Array = _retangulo_organico(corpo_rect, semente + 10, 0.009)
	_add_poly(corpo_poly, cor_base)
	# Lado esquerdo iluminado (luz da vela)
	var luz_corpo: Rect2 = Rect2(corpo_rect.position, Vector2(corpo_rect.size.x * 0.38, corpo_rect.size.y))
	_add_poly(_retangulo_organico(luz_corpo, semente + 11, 0.007), Color(cor_luz.r, cor_luz.g, cor_luz.b, 0.65))
	# Lado direito sombreado
	var somb_corpo: Rect2 = Rect2(
		Vector2(corpo_rect.position.x + corpo_rect.size.x * 0.62, corpo_rect.position.y),
		Vector2(corpo_rect.size.x * 0.38, corpo_rect.size.y)
	)
	_add_poly(_retangulo_organico(somb_corpo, semente + 12, 0.007), Color(cor_sombra.r, cor_sombra.g, cor_sombra.b, 0.72))
	# Sombra sob o beiral do topo
	var somb_beiral: Rect2 = Rect2(corpo_rect.position, Vector2(corpo_rect.size.x, 0.075 * fator))
	_add_poly(_retangulo_organico(somb_beiral, semente + 13, 0.005), Color(cor_sombra.r, cor_sombra.g, cor_sombra.b, 0.80))

	# Pedras pintadas a mao no corpo da torre
	var linhas_pedra: int = 5
	for r: int in linhas_pedra:
		var py: float = corpo_rect.position.y + corpo_rect.size.y * (0.16 + 0.165 * float(r))
		var p_esq: Vector2 = _para_tela(Vector2(corpo_rect.position.x + 0.02 * fator, py))
		var p_dir: Vector2 = _para_tela(Vector2(corpo_rect.end.x - 0.02 * fator, py + _ruido(semente + 20 + r) * 0.01))
		_add_traco(PackedVector2Array([p_esq, p_dir]), cor_pedra, maxf(1.0, _escala * 0.010))
		var divisoes: int = 2 if r % 2 == 0 else 3
		for d: int in divisoes:
			var frac: float = float(d + 1) / float(divisoes + 1)
			var jx: float = corpo_rect.position.x + corpo_rect.size.x * frac
			var ja: Vector2 = _para_tela(Vector2(jx, py))
			var jb: Vector2 = _para_tela(Vector2(jx, minf(corpo_rect.end.y - 0.02 * fator, py + corpo_rect.size.y * 0.165)))
			_add_traco(PackedVector2Array([ja, jb]), cor_pedra, maxf(1.0, _escala * 0.009))

	# Porta em arco na base e janela fresta no alto
	var porta_w: float = 0.115 * fator
	var porta_h: float = 0.205 * fator
	var porta_poly: PackedVector2Array = _arco_porta(
		Vector2(desloc_x, corpo_rect.end.y),
		porta_w,
		porta_h,
		semente + 40
	)
	_add_poly(porta_poly, cor_fresta)
	_add_traco(_fechar_poligono(porta_poly), cor_borda_luz, maxf(1.1, _escala * 0.011))

	var jan_rect: Rect2 = Rect2(
		desloc_x - 0.032 * fator,
		corpo_rect.position.y + 0.15 * fator,
		0.064 * fator,
		0.145 * fator
	)
	var jan_poly: PackedVector2Array = _retangulo_organico(jan_rect, semente + 45, 0.004)
	_add_poly(jan_poly, cor_fresta)
	_add_traco(_fechar_poligono(jan_poly), cor_borda_luz, maxf(1.0, _escala * 0.010))

	# Parapeito alargado (topo da torre)
	var topo_poly: PackedVector2Array = _retangulo_organico(topo_rect, semente + 50, 0.008)
	_add_poly(topo_poly, cor_base)
	_add_poly(_retangulo_organico(Rect2(topo_rect.position, Vector2(topo_rect.size.x * 0.42, topo_rect.size.y)), semente + 51, 0.006), Color(cor_luz.r, cor_luz.g, cor_luz.b, 0.62))
	_add_poly(_retangulo_organico(Rect2(Vector2(topo_rect.position.x + topo_rect.size.x * 0.68, topo_rect.position.y), Vector2(topo_rect.size.x * 0.32, topo_rect.size.y)), semente + 52, 0.006), Color(cor_sombra.r, cor_sombra.g, cor_sombra.b, 0.72))

	# 3 ameias no topo
	for k: int in 3:
		var ax: float = desloc_x + ameia_xs[k] * fator - ameia_larg * 0.5
		var ar: Rect2 = Rect2(ax, ameia_y, ameia_larg, ameia_alt)
		var apoly: PackedVector2Array = _retangulo_organico(ar, semente + 60 + k, 0.006)
		_add_poly(apoly, cor_base)
		_add_poly(_retangulo_organico(Rect2(ar.position, Vector2(ar.size.x * 0.45, ar.size.y * 0.85)), semente + 70 + k, 0.004), Color(cor_luz.r, cor_luz.g, cor_luz.b, 0.60))
		_add_traco(_fechar_poligono(apoly), cor_contorno, maxf(1.3, _escala * 0.014))

	# Contornos a tinta do corpo e topo
	_add_traco(_fechar_poligono(corpo_poly), cor_contorno, maxf(1.4, _escala * 0.015))
	_add_traco(_fechar_poligono(topo_poly), cor_contorno, maxf(1.4, _escala * 0.015))


func _construir_barco(semente: int) -> void:
	var cor_casco: Color = Color(0.18, 0.12, 0.10)
	var cor_casco_luz: Color = Color(0.35, 0.23, 0.15)
	var cor_casco_somb: Color = Color(0.08, 0.05, 0.05)
	var cor_vela: Color = Color(0.95, 0.89, 0.76)
	var cor_vela_somb: Color = Color(0.75, 0.64, 0.49)
	var cor_onda: Color = Color(0.18, 0.34, 0.52, 0.88)
	var cor_espuma: Color = Color(0.90, 0.92, 0.88, 0.55)
	var cor_tinta: Color = Color(0.08, 0.05, 0.04, 0.90)

	# Sombra do barco
	var casco_pts: PackedVector2Array = PackedVector2Array([
		Vector2(-0.44, 0.22),
		Vector2(0.46, 0.20),
		Vector2(0.34, 0.48),
		Vector2(-0.30, 0.48),
	])
	var casco_sh: PackedVector2Array = PackedVector2Array()
	for i: int in casco_pts.size():
		casco_sh.append(casco_pts[i] + Vector2(0.03, 0.035))
	_add_poly(_poligono_organico(casco_sh, semente + 1, 0.008, 2), Color(0.08, 0.03, 0.02, 0.32))

	# Mastro
	var mastro_rect: Rect2 = Rect2(-0.025, -0.44, 0.052, 0.68)
	var mastro_poly: PackedVector2Array = _retangulo_organico(mastro_rect, semente + 5, 0.005)
	_add_poly(mastro_poly, cor_casco)
	_add_traco(_fechar_poligono(mastro_poly), cor_tinta, maxf(1.2, _escala * 0.013))

	# Vela enfunada pintada a mao
	var vela_pts: PackedVector2Array = PackedVector2Array([
		Vector2(0.02, -0.36),
		Vector2(0.34, -0.22),
		Vector2(0.42, 0.02),
		Vector2(0.30, 0.16),
		Vector2(0.02, 0.14),
		Vector2(0.10, -0.10),
	])
	var vela_poly: PackedVector2Array = _poligono_organico(vela_pts, semente + 10, 0.009, 2)
	_add_poly(vela_poly, cor_vela)
	# Sombra interna na curvatura da vela
	var vela_somb_pts: PackedVector2Array = PackedVector2Array([
		Vector2(0.02, 0.14),
		Vector2(0.30, 0.16),
		Vector2(0.42, 0.02),
		Vector2(0.18, 0.04),
	])
	_add_poly(_poligono_organico(vela_somb_pts, semente + 12, 0.007, 1), Color(cor_vela_somb.r, cor_vela_somb.g, cor_vela_somb.b, 0.60))
	_add_traco(_fechar_poligono(vela_poly), cor_tinta, maxf(1.3, _escala * 0.014))

	# Segunda vela menor a esquerda (equilibra a silhueta)
	var vela2_pts: PackedVector2Array = PackedVector2Array([
		Vector2(-0.03, -0.28),
		Vector2(-0.28, -0.06),
		Vector2(-0.34, 0.15),
		Vector2(-0.03, 0.14),
	])
	var vela2_poly: PackedVector2Array = _poligono_organico(vela2_pts, semente + 15, 0.008, 2)
	_add_poly(vela2_poly, Color(cor_vela.r, cor_vela.g, cor_vela.b, 0.94))
	_add_traco(_fechar_poligono(vela2_poly), cor_tinta, maxf(1.2, _escala * 0.013))

	# Flamula no topo do mastro
	var flamula: PackedVector2Array = _poligono_organico(PackedVector2Array([
		Vector2(0.0, -0.44),
		Vector2(0.22, -0.39),
		Vector2(0.0, -0.33),
	]), semente + 18, 0.005, 1)
	_add_poly(flamula, Color(0.95, 0.72, 0.22))
	_add_traco(_fechar_poligono(flamula), cor_tinta, maxf(1.1, _escala * 0.011))

	# Casco de madeira com tabuas
	var casco_poly: PackedVector2Array = _poligono_organico(casco_pts, semente + 20, 0.010, 2)
	_add_poly(casco_poly, cor_casco)
	var casco_topo: PackedVector2Array = _poligono_organico(PackedVector2Array([
		Vector2(-0.43, 0.22),
		Vector2(0.45, 0.20),
		Vector2(0.41, 0.30),
		Vector2(-0.38, 0.31),
	]), semente + 21, 0.007, 1)
	_add_poly(casco_topo, cor_casco_luz)
	var casco_base: PackedVector2Array = _poligono_organico(PackedVector2Array([
		Vector2(-0.35, 0.39),
		Vector2(0.38, 0.38),
		Vector2(0.34, 0.48),
		Vector2(-0.30, 0.48),
	]), semente + 22, 0.007, 1)
	_add_poly(casco_base, cor_casco_somb)
	_add_traco(_fechar_poligono(casco_poly), cor_tinta, maxf(1.5, _escala * 0.016))

	# Ondinhas pintadas sob o casco
	var onda_pts: PackedVector2Array = PackedVector2Array([
		Vector2(-0.46, 0.49),
		Vector2(-0.28, 0.44),
		Vector2(-0.10, 0.50),
		Vector2(0.08, 0.44),
		Vector2(0.26, 0.50),
		Vector2(0.46, 0.45),
		Vector2(0.36, 0.62),
		Vector2(0.00, 0.67),
		Vector2(-0.36, 0.62),
	])
	var onda_poly: PackedVector2Array = _poligono_organico(onda_pts, semente + 30, 0.007, 1)
	_add_poly(onda_poly, cor_onda)
	_add_traco(PackedVector2Array([
		_para_tela(Vector2(-0.42, 0.49)),
		_para_tela(Vector2(-0.26, 0.45)),
		_para_tela(Vector2(-0.09, 0.50)),
		_para_tela(Vector2(0.08, 0.45)),
		_para_tela(Vector2(0.25, 0.50)),
		_para_tela(Vector2(0.42, 0.46)),
	]), cor_espuma, maxf(1.5, _escala * 0.018))


func _construir_acabamento_pintado(ext_poly: PackedVector2Array, campo_poly: PackedVector2Array, semente: int) -> void:
	# Rebites discretos na moldura de latao/ouro
	var rebites: PackedVector2Array = PackedVector2Array([
		Vector2(-0.71, -0.90),
		Vector2(0.00, -0.92),
		Vector2(0.71, -0.90),
		Vector2(0.71, 0.08),
		Vector2(-0.71, 0.08),
		Vector2(0.00, 1.03),
	])
	var r_reb: float = maxf(1.8, _escala * 0.024)
	for i: int in rebites.size():
		var p: Vector2 = _para_tela(rebites[i])
		_add_circulo(p + Vector2(r_reb * 0.25, r_reb * 0.35), r_reb, Color(0.28, 0.16, 0.05, 0.72))
		_add_circulo(p, r_reb * 0.85, Color(0.95, 0.82, 0.46, 0.85))
		_add_circulo(p - Vector2(r_reb * 0.22, r_reb * 0.22), r_reb * 0.35, Color(1.0, 0.96, 0.78, 0.80))

	# Arranhoes e manchas de desgaste sobre o escudo (feito a mao / antigo)
	for i: int in 5:
		var sx: float = _ruido(semente + i * 17) * 0.52
		var sy: float = _ruido(semente + i * 29 + 3) * 0.58
		var dx: float = 0.08 + absf(_ruido(semente + i * 31)) * 0.10
		var dy: float = _ruido(semente + i * 37) * 0.05
		var p1: Vector2 = _para_tela(Vector2(sx, sy))
		var p2: Vector2 = _para_tela(Vector2(sx + dx, sy + dy))
		_add_traco(PackedVector2Array([p1, p2]), Color(0.96, 0.88, 0.72, 0.13), maxf(1.0, _escala * 0.010))

	# Contornos a bico de pena (moldura externa e borda do campo)
	_add_traco(_fechar_poligono(campo_poly), Color(0.20, 0.10, 0.04, 0.78), maxf(1.4, _escala * 0.016))
	_add_traco(_fechar_poligono(ext_poly), Color(0.18, 0.09, 0.03, 0.92), maxf(2.0, _escala * 0.022))


func _escudo_organico(fator: float, desloc: Vector2, semente: int, jitter: float) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	for i: int in ESCUDO_BASE.size():
		var p: Vector2 = ESCUDO_BASE[i] as Vector2
		pts.append(p * fator + desloc)
	return _poligono_organico(pts, semente, jitter, 3)


func _escudo_parcial_topo_esq(fator: float, semente: int) -> PackedVector2Array:
	var p0: Vector2 = ESCUDO_BASE[0] as Vector2
	var p1: Vector2 = ESCUDO_BASE[1] as Vector2
	var p6: Vector2 = ESCUDO_BASE[6] as Vector2
	var pts: PackedVector2Array = PackedVector2Array([
		p0 * fator,
		p1 * fator,
		Vector2(0.10, -0.78) * fator,
		Vector2(-0.62, -0.76) * fator,
		Vector2(-0.68, 0.15) * fator,
		p6 * fator,
	])
	return _poligono_organico(pts, semente, 0.008, 2)


func _retangulo_organico(r: Rect2, semente: int, jitter: float) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array([
		r.position,
		Vector2(r.end.x, r.position.y),
		r.end,
		Vector2(r.position.x, r.end.y),
	])
	return _poligono_organico(pts, semente, jitter, 2)


func _arco_porta(base_centro: Vector2, larg: float, alt: float, semente: int) -> PackedVector2Array:
	var meia_l: float = larg * 0.5
	var y_reto: float = base_centro.y - alt * 0.58
	var pts: PackedVector2Array = PackedVector2Array([
		Vector2(base_centro.x - meia_l, base_centro.y),
	])
	for i: int in 7:
		var ang: float = PI - PI * float(i) / 6.0
		pts.append(Vector2(
			base_centro.x + cos(ang) * meia_l,
			y_reto - sin(ang) * (alt * 0.42)
		))
	pts.append(Vector2(base_centro.x + meia_l, base_centro.y))
	return _poligono_organico(pts, semente, 0.003, 1)


func _semicirculo_organico(centro_n: Vector2, raio: float, semente: int, completo_leve: bool) -> PackedVector2Array:
	var pts: PackedVector2Array = PackedVector2Array()
	var passos: int = 14
	for i: int in passos + 1:
		var ang: float = PI * float(i) / float(passos)
		var r_var: float = raio * (1.0 + _ruido(semente + i * 11) * 0.03)
		pts.append(Vector2(centro_n.x + cos(ang) * r_var, centro_n.y - sin(ang) * r_var))
	if completo_leve:
		pts.append(Vector2(centro_n.x - raio * 0.72, centro_n.y + raio * 0.24))
		pts.append(Vector2(centro_n.x, centro_n.y + raio * 0.30))
		pts.append(Vector2(centro_n.x + raio * 0.72, centro_n.y + raio * 0.24))
	return _poligono_organico(pts, semente + 30, 0.004, 1)


func _mancha_organica(centro_n: Vector2, rx: float, ry: float, lados: int, semente: int) -> PackedVector2Array:
	var saida: PackedVector2Array = PackedVector2Array()
	for i: int in lados:
		var ang: float = TAU * float(i) / float(lados)
		var mult: float = 1.0 + 0.14 * _ruido(semente + i * 17)
		var p: Vector2 = centro_n + Vector2(cos(ang) * rx * mult, sin(ang) * ry * mult)
		saida.append(_para_tela(p))
	return saida


func _poligono_organico(base: PackedVector2Array, semente: int, jitter: float, sub_div: int) -> PackedVector2Array:
	var saida: PackedVector2Array = PackedVector2Array()
	var n: int = base.size()
	if n < 3:
		return saida
	var passos: int = maxi(1, sub_div)
	var k: int = 0
	for i: int in n:
		var a: Vector2 = base[i]
		var b: Vector2 = base[(i + 1) % n]
		var dir: Vector2 = b - a
		var norm: Vector2 = Vector2(-dir.y, dir.x).normalized()
		for s: int in passos:
			var t: float = float(s) / float(passos)
			var p: Vector2 = a.lerp(b, t)
			var amp: float = jitter * (0.45 if s == 0 else 1.0)
			var off: float = _ruido(semente + k * 23) * amp
			saida.append(_para_tela(p + norm * off))
			k += 1
	return saida


func _fechar_poligono(poly: PackedVector2Array) -> PackedVector2Array:
	var fechado: PackedVector2Array = PackedVector2Array()
	fechado.append_array(poly)
	if poly.size() > 0:
		fechado.append(poly[0])
	return fechado


func _para_tela(p: Vector2) -> Vector2:
	return _centro + p * _escala


func _ruido(s: int) -> float:
	var v: float = sin(float(s) * 12.9898 + 78.233) * 43758.5453
	return (v - floorf(v)) * 2.0 - 1.0


func _add_poly(pts: PackedVector2Array, cor: Color) -> void:
	if pts.size() >= 3:
		_poly_pts.append(pts)
		_poly_cor.append(cor)


func _add_traco(pts: PackedVector2Array, cor: Color, largura: float) -> void:
	if pts.size() >= 2:
		_traco_pts.append(pts)
		_traco_cor.append(cor)
		_traco_larg.append(largura)


func _add_circulo(pos: Vector2, raio: float, cor: Color) -> void:
	_circ_pos.append(pos)
	_circ_raio.append(raio)
	_circ_cor.append(cor)
