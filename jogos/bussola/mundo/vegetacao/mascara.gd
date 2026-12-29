extends RefCounted
## Máscara para qualquer mapa, em coordenadas locais XZ e metros.
## Cada função recebe (x,z) e devolve float. Distância negativa dentro da casa.
## espalhar() entrega pontos para instanciar qualquer malha ou grupo de plantas.
var altura: Callable
var trilha: Callable
var casa: Callable

func _init(cota:Callable, ate_trilha:Callable, ate_casa:Callable) -> void:
	altura=cota
	trilha=ate_trilha
	casa=ate_casa

func medir(p: Vector2) -> Vector4:
	var x:=p.x
	var z:=p.y
	var dx:float=altura.call(x+.5,z)-altura.call(x-.5,z)
	var dz:float=altura.call(x,z+.5)-altura.call(x,z-.5)
	return Vector4(altura.call(x,z),rad_to_deg(atan(Vector2(dx,dz).length())),trilha.call(x,z),casa.call(x,z))

# Cada faixa é inclusiva. Pode haver máximo, por exemplo para a beira da água.
static func aceita(amostra:Vector4, regras:Dictionary) -> bool:
	var h:Vector2=regras.get("altura",Vector2(-INF,INF))
	var i:Vector2=regras.get("inclinacao",Vector2(0.,90.))
	var t:Vector2=regras.get("trilha",Vector2(-INF,INF))
	var c:Vector2=regras.get("casa",Vector2(-INF,INF))
	return (amostra.x>=h.x and amostra.x<=h.y and amostra.y>=i.x and amostra.y<=i.y
		and amostra.z>=t.x and amostra.z<=t.y and amostra.w>=c.x and amostra.w<=c.y)

func espalhar(area: Rect2, tentativas:int, regras:Dictionary, semente:int=1) -> PackedVector3Array:
	var pontos:=PackedVector3Array()
	var r:=RandomNumberGenerator.new()
	r.seed=semente
	var espacamento:float=regras.get("espacamento",0.)
	for k in tentativas:
		var p:=area.position+area.size*Vector2(r.randf(),r.randf())
		if regras.get("disco",false) and (p-area.get_center()).length_squared()>pow(area.size.x*.5,2.): continue
		var m:=medir(p)
		if not aceita(m,regras): continue
		if espacamento>0. and _ocupado(p,pontos,espacamento): continue
		pontos.append(Vector3(p.x,m.x,p.y))
	return pontos

func _ocupado(p:Vector2,pontos:PackedVector3Array,distancia:float) -> bool:
	for q in pontos:
		if p.distance_squared_to(Vector2(q.x,q.z))<distancia*distancia: return true
	return false
