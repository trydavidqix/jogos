extends RefCounted
## Forma da ilha. Usado pelo gerador do mapa e pelos testes.

const METADE := 160.0
const FUNDO := -6.0
## x, z, raio plano, altura
const LARGOS: Array[Vector4] = [
	Vector4(0, 108, 15, 3), Vector4(0, 10, 15, 12), Vector4(-62, 14, 9, 9), Vector4(-128, 14, 10, 9),
	Vector4(86, -10, 18, 15), Vector4(0, -78, 11, 15), Vector4(-6, -102, 4.5, 12), Vector4(9, -117, 4.5, 10),
	Vector4(-4, -131, 4.5, 8.5), Vector4(4, -146, 8, 7)]
const CAMINHOS: Array = [
	[Vector3(0, 3, 108), Vector3(16, 6, 74), Vector3(-6, 9, 44), Vector3(0, 12, 10)],
	[Vector3(0, 12, 10), Vector3(-32, 10, 24), Vector3(-62, 9, 14)],
	[Vector3(0, 12, 10), Vector3(42, 13, 14), Vector3(86, 15, -10)],
	[Vector3(0, 12, 10), Vector3(10, 14, -36), Vector3(0, 15, -78)]]

static var _ruido: FastNoiseLite


static func ruido(x: float, z: float, f := 1.0) -> float:
	if _ruido == null:
		_ruido = FastNoiseLite.new()
		_ruido.seed = 11
		_ruido.frequency = 0.018
		_ruido.fractal_octaves = 3
	return _ruido.get_noise_2d(x * f, z * f)


## Distancia ao caminho mais proximo (x) e altura do caminho nesse ponto (y).
static func caminho(p: Vector2) -> Vector2:
	var melhor := Vector2(999, 0)
	for c: Array in CAMINHOS:
		for i in c.size() - 1:
			var a := Vector2(c[i].x, c[i].z)
			var b := Vector2(c[i + 1].x, c[i + 1].z)
			var t := clampf((p - a).dot(b - a) / (b - a).length_squared(), 0, 1)
			var d := p.distance_to(a.lerp(b, t))
			if d < melhor.x:
				melhor = Vector2(d, lerpf(c[i].y, c[i + 1].y, t))
	return melhor


static func altura(x: float, z: float) -> float:
	var p := Vector2(x, z)
	var d := Vector2((x - 18) / 92, (z - 20) / 112).length() + ruido(x, z, 1.6) * 0.09
	var h := lerpf(FUNDO, 4.0, smoothstep(1.06, 0.9, d))
	h += smoothstep(0.95, 0.35, d) * 7.0
	h += smoothstep(0.95, 0.8, d) * (ruido(x, z) * 5.5 + smoothstep(0.12, 0.4, ruido(x + 300, z)) * 6.0)
	if x < -68:
		h = lerpf(h, FUNDO, smoothstep(-68, -74, x))
	var c := caminho(p)
	h = lerpf(c.y, h, smoothstep(3.2, 12.0, c.x))
	for l in LARGOS:
		var borda := 2.2 if l.y < -85 or l.x < -100 else 9.0
		h = lerpf(l.w, h, smoothstep(l.z, l.z + borda, p.distance_to(Vector2(l.x, l.y))))
	return h


static func livre(p: Vector2, folga: float) -> bool:
	if caminho(p).x < folga:
		return false
	for l in LARGOS:
		if p.distance_to(Vector2(l.x, l.y)) < l.z + 1.0:
			return false
	return true
