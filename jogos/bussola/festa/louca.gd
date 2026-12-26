extends "res://mundo/vila/oficina.gd"
## Utensílios em metros, com o tampo em Y=0.
const ACAI:=Vector3(-.204,0,.029)
const FARINHA:=Vector3(.037,0,-.189)
const PEIXE:=Vector3(.121,0,.098)

# Perfil aberto: acompanha a curva até a borda interna, sem tampas.
func _cuia(ar:Array,c:Variant,n:int) -> void:
	var a:=[]
	for k in range(0,ar.size(),2):
		var b:=[]
		for j in n:
			b.append(Vector3(cos(j*TAU/n)*ar[k+1],ar[k],sin(j*TAU/n)*ar[k+1]))
		if k>0:
			for j in n:
				var l:=(j+1)%n
				var d:Vector3=(a[j]-a[l]).cross(b[j]-a[j])
				face([a[j],a[l],b[l],b[j]],c,d)
		a=b

func montar(prato) -> void:
	var ceramica:=ShaderMaterial.new()
	ceramica.shader=preload("ceramica.gdshader")
	mat=ceramica
	local(PEIXE,.36)
	local(O,Basis.from_scale(Vector3(1.,1.,.559)))
	_cuia([.001,.171,.021,.236,.034,.251,.041,.249],"733929",36)
	_cuia([.041,.249,.043,.245,.044,.229],"dea363",36)
	_cuia([.044,.229,.038,.222,.026,.18,.024,.001],"965236",36)
	tubo(Y*.024,Y*.0264,.183,"bf7342",36)
	volta()
	volta()
	prato.travessa=juntar(prato,"Travessa")
	local(ACAI)
	_cuia([0,.068,.011,.078,.016,.076,.031,.091,.069,.118,.119,.135,.13,.138,.136,.136],"aa4e2a",32)
	_cuia([.133,.138,.14,.134,.139,.129,.135,.126],"e59355",32)
	_cuia([.135,.126,.118,.122],"7c3728",32)
	_cuia([.118,.122,.129,.11,.131,.068,.142,.003],"4b1f40",36)
	volta()
	local(FARINHA)
	_cuia([.001,.051,.009,.071,.026,.087,.054,.103,.098,.115,.115,.114],"693721",28)
	_cuia([.115,.114,.118,.112,.117,.105,.111,.104],"cf9052",28)
	_cuia([.111,.104,.082,.099,.056,.073],"915232",28)
	_cuia([.081,.101,.101,.082,.123,.051,.134,.001],"ecb557",28)
	for i in 355:
		var r:=.094*sqrt(rng.randf())
		var a:=rng.randf()*TAU
		var p:=Vector3(cos(a)*r,.14-.051*pow(r/.094,1.43),sin(a)*r)
		bola(p,Vector3(.0046,.0032,.0042),sorte(["ffc451","fbd17a","ffe49a","ffecc0"]),4)
	volta()
	juntar(prato,"Cuias")
	var curva:=[]
	for i in 201:
		var t:=i/200.
		var r:=.116*(1.-t)
		var a:=t*17.82
		var p:=Vector3(r*cos(a),.128+.011*t+.019*pow(t,10.),r*sin(a))
		var h:=.012*(1.-t*.57)
		var faixa_nova:=[]
		for j in 9:
			var u:=j*PI/8.
			faixa_nova.append(p+Vector3(cos(u)*cos(a),.67*sin(u),cos(u)*sin(a))*h)
			if not curva.is_empty() and j>0:
				var cor_polpa:="87405e" if j>4 else "602446"
				if j==5 and sin(a+.7)>.58: cor_polpa="b56082"
				face([curva[j-1],curva[j],faixa_nova[j],faixa_nova[j-1]],cor_polpa,Y)
		curva=faixa_nova
	prato.volta=juntar(prato,"Polpa")
	prato.volta.position=ACAI
	# A frigideira substitui a travessa até o peixe ficar dourado.
	_cuia([.002,.156,.016,.18,.061,.209,.066,.204,.066,.191,.031,.176],FERRO,32)
	tubo(Y*.031,Y*.033,.178,"986124",32)
	tubo(X*.2+Y*.05,X*.47+Y*.129,.018,FERRO)
	tubo(X*.29+Y*.079,X*.48+Y*.133,.026,P)
	prato.panela=juntar(prato,"Frigideira")
	prato.panela.position=PEIXE
	# Pá de bambu. O cabo fica para o lado do menino.
	caixa(O,Vector3(.326,.016,.133),"dc944d",.006)
	for i in [-1,1]:
		caixa(Vector3(.0,0.,i*.051),Vector3(.299,.019,.012),"b5672e",.004)
	tubo(Z*.046+X*.063,Z*.418+X*.197,.0135,MEL,9,.022)
	tubo(Z*.289+X*.15,Z*.416+X*.197,.023,"7d3825",9)
	prato.pa=juntar(prato,"PaDeBambu")
	bola(O,Vector3(.024,.012,.043),MEL,12)
	tubo(O,Y*.251+Z*.049,.009,"dc944d",10,.014)
	prato.colher=juntar(prato,"Colher")
	# Pequeno cone de papel de onde cai a farinha.
	_cuia([.0,.008,.102,.049,.107,.049],PANO,9)
	tubo(Y*.107,Y*.108,.044,OURO,10)
	prato.cone=juntar(prato,"Pacotinho")
	for i in 32:
		var p:=Vector3(rng.randf_range(-.076,.076),rng.randf_range(.0,.14),rng.randf_range(-.044,.044))
		bola(p,Vector3.ONE*.0035,"ffe390",4)
	prato.graos=juntar(prato,"ChuvaDeFarinha",0.,false)
	for i in 28:
		var a:=i*TAU/28.
		bola(Vector3(.147*cos(a),rng.randf()*.013,.105*sin(a)),Vector3.ONE*rng.randf_range(.002,.007),"ffe497",5)
	prato.oleo=juntar(prato,"Bolhinhas",0.,false)
	for i in 47:
		var p:=Vector3(rng.randf_range(-.101,.031),.076,rng.randf_range(-.022,.022))
		bola(p,Vector3.ONE*.0031,"ffdc7f",4)
	prato.pitada=juntar(prato,"Pitada",0.,false)
	prato.pitada.position=PEIXE
