extends RefCounted

const MODELOS := [preload("modelos/rasteira.res"), preload("modelos/media.res"), preload("modelos/espiga.res")]
const LADO := 148
const BLOCOS := 16
const TAM := float(LADO) / BLOCOS
const Solo:=preload("solo_aldeia.gd")
const Mascara:=preload("mascara.gd")
const PRADO:={"inclinacao":Vector2(0.,37.),"casa":Vector2(.23,INF),"trilha":Vector2(.36,INF)}

func plantar(aldeia: Node3D, mat: ShaderMaterial, terreno: Solo) -> void:
	terreno.preparar_grade()
	var campo := Node3D.new()
	campo.name = "Prado"
	aldeia.add_child(campo)
	var r := RandomNumberGenerator.new()
	r.seed = 82047
	var onda := FastNoiseLite.new()
	onda.seed = 42
	onda.frequency = .136
	onda.fractal_octaves = 2
	for bx in BLOCOS:
		for bz in BLOCOS:
			var origem := Vector3(bx*TAM-74.,0.,bz*TAM-90.)
			var grupos := [[],[],[]]
			for i in 1024:
				var x := origem.x+r.randf()*TAM
				var z := origem.z+r.randf()*TAM
				var solo := terreno.amostra(x,z)
				var mancha := onda.get_noise_2d(x,z)
				var grumo := onda.get_noise_2d(x*4.5,z*4.5)
				var trilha := terreno.borda.x + .32*grumo
				if trilha>r.randf_range(.33,.75): continue
				if not Mascara.aceita(solo,PRADO): continue
				# Reavaliar perto das pedras. Uma célula de 1 m pode cruzar um muro inteiro.
				var folga := terreno.borda.y
				if folga<1.45: folga=Solo.pedras(Vector2(x,z))
				if folga<.23: continue
				var vigor := mancha+.42*grumo+.43*(r.randf()-.5)
				var especie := 1
				if vigor<-.38 or trilha>.17 or r.randf()<.13:
					especie = 0
				elif vigor>.32 and r.randf()<.4:
					especie = 2
				var s := r.randf_range(.67,1.14)*(1.+.33*mancha)*(1.-.6*smoothstep(.18,.65,trilha))
				if especie == 2: s *= .86
				if especie == 0: s *= 1.18
				s *= .54+.46*smoothstep(.22,.91,folga)
				var base := Basis(Vector3.UP,r.randf()*TAU).scaled(Vector3(1.09,s,1.09))
				grupos[especie].append(Transform3D(base, Vector3(x,solo.x-.03,z)-origem))
			for j in 3:
				if grupos[j].is_empty(): continue
				var mm := MultiMesh.new()
				mm.transform_format = MultiMesh.TRANSFORM_3D
				mm.mesh = MODELOS[j]
				mm.instance_count = grupos[j].size()
				for k in mm.instance_count: mm.set_instance_transform(k,grupos[j][k])
				var mi := MultiMeshInstance3D.new()
				mi.multimesh = mm
				mi.position = origem
				mi.material_override = mat
				mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				mi.visibility_range_end = 40. if j>0 else 30.
				mi.extra_cull_margin = .5
				campo.add_child(mi)


