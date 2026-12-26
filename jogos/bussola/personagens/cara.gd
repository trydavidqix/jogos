extends Node
## Expressões em malha, sem apontar para ossos ou nomes de instâncias importadas.
const LETRAS := {"aáãâà":"A","eéê":"E","ií":"I","oóõô":"O","uú":"U","mbp":"MBP","fv":"FV","l":"L"}
var malha: MeshInstance3D
var indices := {}
var _de := {}
var _para := &"neutro"
var _tempo := 0.0
var _transicao := 0.0
var _texto := PackedStringArray()
var _duracao := 0.0
var _voz := 0.0
var _olhar := Vector2.ZERO
var _alvo := Vector2.ZERO
var _pisca := 2.4
var _atencao := 1.8
var _aleatorio := RandomNumberGenerator.new()

func _init(alvo: MeshInstance3D) -> void:
	malha=alvo
	_aleatorio.seed=947 if alvo.get_parent().name=="menino" else alvo.get_instance_id()
	for i in malha.get_blend_shape_count():
		indices[malha.mesh.get_blend_shape_name(i)]=i

func expressao(nome: StringName, tempo:=0.22) -> void:
	if nome==&"dentes": nome=&"E"
	if nome!=&"neutro" and not indices.has(nome): return
	_de.clear()
	for k in indices:
		if k not in [&"esquerda",&"direita",&"baixo",&"cima"]:
			_de[k]=malha.get_blend_shape_value(indices[k])
	_para=nome
	_tempo=0.
	_transicao=maxf(tempo,0.)
	_atualizar(0.)

func falar(texto: String, tempo:float) -> void:
	_texto.clear()
	for letra in texto.to_lower():
		var som:="neutro"
		for grupo:String in LETRAS:
			if grupo.contains(letra):
				som=LETRAS[grupo]
				break
		_texto.push_back(som)
	_duracao=maxf(0.,tempo)
	_voz=0.

func olhar(ponto:Vector2) -> void:
	_alvo=ponto.limit_length()
	_atencao=2.5

func _process(dt:float) -> void:
	var pai:=get_parent()
	if not pai.is_processing():
		if pai.material.get_shader_parameter("piscar")==1.: malha.set_blend_shape_value(indices[&"piscar"],1.)
		return
	_pisca-=dt
	_atencao-=dt
	if _pisca<-.18: _pisca=_aleatorio.randf_range(2.2,5.3)
	if _atencao<0.:
		olhar(Vector2(_aleatorio.randf_range(-.59,.59),_aleatorio.randf_range(-.22,.16)))
		_atencao=_aleatorio.randf_range(1.3,3.)
	_atualizar(dt)

func _atualizar(dt:float) -> void:
	_tempo+=dt
	_voz+=dt
	var t:=smoothstep(0.,_transicao,_tempo) if _transicao>0. else 1.
	var piscar:=smoothstep(.0,.08,minf(-_pisca,.18+_pisca))
	var fala:={}
	var voz:=0.
	if _voz<_duracao and not _texto.is_empty():
		var p:=_voz/_duracao*_texto.size()
		for i in range(floori(p)-1,floori(p)+2):
			if i<0 or i>=_texto.size() or _texto[i]=="neutro": continue
			var f:=(1.-smoothstep(.12,1.02,absf(i+.5-p)))*.80
			var id:=_texto[i]
			fala[id]=fala.get(id,0.)+f
			voz+=f
	for k in indices:
		if k in [&"esquerda",&"direita",&"cima",&"baixo"]: continue
		var valor:=lerpf(_de.get(k,0.),float(k==_para),t)
		valor=valor*(1.-voz)+fala.get(k,0.)
		valor=lerpf(valor,float(k==&"piscar"),piscar)
		_aplicar(indices[k],valor)
	_olhar=_olhar.lerp(_alvo,1.-exp(-dt*13.))
	for k in [&"esquerda",&"direita",&"cima",&"baixo"]:
		var v:=_olhar.x if k in [&"esquerda",&"direita"] else _olhar.y
		_aplicar(indices[k],maxf(0.,v if k in [&"esquerda",&"cima"] else -v))

func _aplicar(i:int, v:float) -> void:
	if absf(malha.get_blend_shape_value(i)-v)>.0001:
		malha.set_blend_shape_value(i,v)
