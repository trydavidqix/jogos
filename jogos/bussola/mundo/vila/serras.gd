extends RefCounted
## Serras além da zona navegável. Duas cristas independentes e aberturas para o mar.
func montar(e) -> void:
	var r:=RandomNumberGenerator.new()
	r.seed=73519
	var ruido:=FastNoiseLite.new()
	ruido.seed=234
	ruido.frequency=.36
	ruido.fractal_octaves=4
	e.camada=8
	for faixa in 2:
		var anterior:=[]
		for i in 721:
			var a:=TAU*i/720.
			var dir:=Vector3(sin(a),0,-cos(a))
			var frente:=1.-smoothstep(-.8,.56,dir.z)
			var tom:float=ruido.get_noise_2d(dir.x*7.7+faixa*13.,dir.z*7.7)
			var costa:=.63+.27*cos(a*5.+faixa*1.63)+.11*sin(a*8.)
			var altura:float=-7.+frente*(26.+13.*faixa)*costa+tom*(8.+frente*10.)+1.6*sin(13.*a+faixa)
			altura+=4.5*sin(a*7.+faixa*3.1)+.46*sin(108.*a)
			var b:=[]
			for j in 4:
				var p:Vector3=dir*(134.+25.*faixa+6.*j+tom*7.)
				p.y=lerpf(-12.,altura,j/3.)+r.randf_range(-.34,.34)
				b.append(p)
				if j>0 and i>0:
					var c:Color=e.variar("354c53" if faixa==0 else "678389",.99+.07*j)
					e.face([anterior[j-1],b[j-1],b[j]],c,-dir)
					e.face([anterior[j-1],b[j],anterior[j]],c,-dir)
			anterior=b
	var serra:MeshInstance3D=e.juntar(e.vla,"Serras",0.,false)
	serra.material_override=e.pintar(preload("longe.gdshader"))
	e.camada=-1