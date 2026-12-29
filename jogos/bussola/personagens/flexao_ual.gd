extends RefCounted
## Avalia a posição final das articulações após a mistura e os modificadores.
static func valor(s: Skeleton3D, coxa: int, joelho: int, pe: int) -> float:
	var a := s.get_bone_global_pose(coxa).origin
	var b := s.get_bone_global_pose(joelho).origin
	var c := s.get_bone_global_pose(pe).origin
	return smoothstep(132.0, 147.0, rad_to_deg((b-a).angle_to(c-b)))

static func ligar(s: Skeleton3D, malha: MeshInstance3D) -> void:
	for lado in ["l","r"]:
		var nome := "Flexao_E" if lado == "l" else "Flexao_D"
		var indice := malha.find_blend_shape_by_name(nome)
		if indice < 0: continue
		var coxa := s.find_bone("thigh_"+lado)
		var joelho := s.find_bone("calf_"+lado)
		var pe := s.find_bone("foot_"+lado)
		var atualizar := func():
			if is_instance_valid(malha):
				malha.set_blend_shape_value(indice, valor(s,coxa,joelho,pe))
		s.skeleton_updated.connect(atualizar)
		atualizar.call()
