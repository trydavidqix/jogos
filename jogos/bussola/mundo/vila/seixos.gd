extends RefCounted
## Cordões de seixos de maré e fragmentos junto à escarpa.
## As formas foram rebaixadas até caber na areia, sem volumes de colisão.
const FORMAS := [preload("seixos1.res"), preload("seixos2.res")]
var sorte:=RandomNumberGenerator.new()

# Reproduz exatamente cada triângulo desenhado em solo.terreno(), inclusive
# nos trechos em que o ruído contínuo passa acima ou abaixo da grade de 1 m.
func assentar(v, x:float, z:float) -> Transform3D:
	var i:=floorf(x)
	var j:=floorf(z)
	var a:float=v.relevo(i+1.,j)
	var b:float=v.relevo(i,j+1.)
	var u:=x-i
	var w:=z-j
	var q:float
	var normal:Vector3
	if u+w<=1.:
		var origem:float=v.relevo(i,j)
		q=origem+(a-origem)*u+(b-origem)*w
		normal=Vector3(origem-a,1.,origem-b)
	else:
		var fim:float=v.relevo(i+1.,j+1.)
		q=fim+(b-fim)*(1.-u)+(a-fim)*(1.-w)
		normal=Vector3(b-fim,1.,a-fim)
	return Transform3D(Basis(Quaternion(Vector3.UP,normal.normalized())),Vector3(x,q,z))

func montar(e) -> void:
	sorte.seed=46327
	var m:=[FORMAS[0].duplicate(),FORMAS[1].duplicate()]
	for rocha:ArrayMesh in m: rocha.surface_set_material(0,e.mat)
	for faixa in 3:
		var pequenas:Array[Transform3D]=[]
		var grandes:Array[Transform3D]=[]
		for i in 28:
			var u:float=(i+sorte.randf())/28.
			var ponto:Vector2
			match faixa:
				0: # banco ao sul do porto
					var a:=u*TAU
					ponto=Vector2(4.+cos(a)*5.97,22.72+sin(a)*4.06)
				1: # faixa de areia a oeste
					ponto=Vector2(-19.1-3.88*u,4.1+15.99*u)
				_: # cascalho do lado do farol
					ponto=Vector2(18.9+10.36*u,2.1-u*13.9)
			ponto+=Vector2(sorte.randfn(0.,.71),sorte.randfn(0.,.46))
			for j in sorte.randi_range(2,5):
				var z:=ponto.y+sorte.randfn(0.,.29)
				var x:=ponto.x+sorte.randfn(0.,.38)
				if absf(x)<18.2 and z<5.2: continue
				var t:=assentar(e.vla,x,z)
				if t.origin.y<-.31 or t.origin.y>2.58 or t.basis.y.y<.72: continue
				var k:=sorte.randf_range(.58,1.34)
				var forma:=Vector3(k,sorte.randf_range(.66,1.11),k*sorte.randf_range(.69,1.12))
				t.basis*=Basis(Vector3.UP,sorte.randf()*TAU).scaled_local(forma)
				if j==0:
					grandes.append(t)
				else:
					pequenas.append(t)
		# O detalhe miúdo desaparece primeiro, as lascas maiores ficam na silhueta.
		e.lote(e.vla,"Seixos%d" % faixa,m[0],pequenas,32.,false)
		e.lote(e.vla,"Lascas%d" % faixa,m[1],grandes,61.,true)
	conchas(e)

# Valvas em leque, com estrias radiais e uma borda de cor mais clara.
func conchas(e) -> void:
	var poses:Array[Transform3D]=[]
	for i in 168:
		var x:=sorte.randf_range(-1.,10.)
		var z:=sorte.randf_range(18.5,26.9)
		var t:=assentar(e.vla,x,z)
		if t.origin.y<.017 or t.basis.y.y<.85: continue
		t.basis*=Basis(Vector3.UP,sorte.randf()*TAU).scaled_local(Vector3.ONE*sorte.randf_range(.41,1.15))
		t.origin.y+=.001
		poses.append(t)
	var ultimo:=Vector3.ZERO
	var meio:=Vector3.ZERO
	e.camada=3
	for i in 15:
		var a:float=i*.144-1.008
		var d:=Vector3(.044*sin(a),0.,.062*cos(a))
		var borda:=d*(.974 if i%2 else 1.)
		var cume:=d*.57+Vector3.UP*(.011 if i%2 else .015)
		if i>0:
			e.face([Vector3.ZERO,meio,cume],"edceb5" if i%2 else "b98d6a",Vector3.UP)
			e.face([meio,ultimo,borda,cume],"e7d4be" if i%2 else "efd6ad",Vector3.UP)
		ultimo=borda
		meio=cume
	e.camada=-1
	e.lote(e.vla,"Conchas",e.malha(),poses,21.,false)
