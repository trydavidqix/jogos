extends SceneTree
# Amostra a pele real no mesmo instante das fotos de esforço.
func _initialize():
	iniciar.call_deferred()

func iniciar():
	for id in ["menino","mico"]:
		var m:=ModeloPersonagem.new()
		m.modelo=load("res://personagens/"+id+".glb")
		root.add_child(m)
		var s:=m.esqueleto
		var ap:AnimationPlayer=m.find_children("*","AnimationPlayer",true,false)[0]
		var mc:MeshInstance3D=m.find_children("*","MeshInstance3D",true,false)[0]
		var d:=mc.mesh.surface_get_arrays(0)
		var formas:=mc.mesh.surface_get_blend_shape_arrays(0)
		var estatico:PackedVector3Array=d[0]
		var f:=FileAccess.open("res://../prova/"+id+"-poses.bin",FileAccess.WRITE)
		var ind:PackedInt32Array=d[Mesh.ARRAY_INDEX]
		f.store_32(estatico.size())
		f.store_32(ind.size())
		f.store_buffer(estatico.to_byte_array())
		f.store_buffer(ind.to_byte_array())
		var pesos:PackedFloat32Array=d[Mesh.ARRAY_WEIGHTS]
		var atados:PackedInt32Array=d[Mesh.ARRAY_BONES]
		var rotulos:=FileAccess.open("res://../prova/"+id+"-rotulos.csv",FileAccess.WRITE)
		for i in estatico.size():
			var ref:=i*4
			for k in range(i*4+1,i*4+4):
				if pesos[k]>pesos[ref]:ref=k
			var osso:=mc.skin.get_bind_name(atados[ref])
			if osso==&"":osso=s.get_bone_name(mc.skin.get_bind_bone(atados[ref]))
			rotulos.store_line(osso)
		rotulos.close()
		var juntas:={}
		var ossos:Array[Transform3D]=[]
		s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
		s.skeleton_updated.connect(func():
			ossos.clear()
			for j in mc.skin.get_bind_count():
				var bone:=s.find_bone(mc.skin.get_bind_name(j))
				if bone<0:bone=mc.skin.get_bind_bone(j)
				var pose:=s.get_bone_global_pose(bone)
				var q:=pose.origin*1000
				juntas[s.get_bone_name(bone)]=[q.x,q.y,q.z]
				ossos.append(pose*mc.skin.get_bind_pose(j)))
		var poses:={}
		for c in preload("res://testes/correr_principais.gd").ESFORCO:
			ap.play(c,0.)
			ap.seek(ap.current_animation_length*.46,true)
			ap.pause()
			await process_frame
			await process_frame
			s.advance(1./60.)
			poses[c]=juntas.duplicate(true)
			var pts:=estatico.duplicate()
			for i in formas.size():
				var peso:=mc.get_blend_shape_value(i)
				if peso<.001:continue
				var diff:PackedVector3Array=formas[i][0]
				for v in pts.size():
					pts[v]+=(diff[v]-estatico[v])*peso
			var w:PackedFloat32Array=d[Mesh.ARRAY_WEIGHTS]
			var js:PackedInt32Array=d[Mesh.ARRAY_BONES]
			for v in pts.size():
				var p:=Vector3.ZERO
				for j in range(4*v,4*v+4):
					if w[j]>0.:p+=(ossos[js[j]]*pts[v])*w[j]
				pts[v]=p
			f.store_pascal_string(c)
			f.store_buffer(pts.to_byte_array())
		f.close()
		FileAccess.open("res://../prova/"+id+"-postura.json",FileAccess.WRITE).store_string(JSON.stringify(poses))
		m.queue_free()
		await process_frame
	quit(0)
