shader_type spatial;
render_mode specular_disabled, depth_draw_opaque;

uniform vec3 tinta_hora : source_color = vec3(1.0, 1.0, 1.0);

void vertex() {
	float ritmo = INSTANCE_CUSTOM.x;
	float fase = INSTANCE_CUSTOM.y;
	// UV.y = peso de articulacao (0 na raiz do corpo, 1 na ponta da pata); UV.x = fase alternada
	if (UV.y > 0.05) {
		float peso = UV.y;
		float ang = TIME * 19.0 + fase * 6.2831853 + UV.x * 6.2831853;
		VERTEX.y += max(0.0, sin(ang)) * 0.022 * peso * ritmo;
		VERTEX.x += cos(ang) * 0.016 * peso * ritmo;
		VERTEX.z += sin(ang) * 0.007 * peso * ritmo;
	}
}

void fragment() {
	ALBEDO = pow(clamp(COLOR.rgb, vec3(0.0), vec3(1.0)), vec3(2.2)) * tinta_hora;  // cores da malha estao em sRGB
	ROUGHNESS = 0.85;
}

void light() {
	float ndl = max(dot(NORMAL, LIGHT), 0.0);
	float faixa = smoothstep(0.14, 0.52, ndl);
	DIFFUSE_LIGHT += LIGHT_COLOR * ATTENUATION * mix(0.46, 1.06, faixa) / PI;
}
