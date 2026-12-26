shader_type spatial;
render_mode cull_disabled, specular_disabled, depth_draw_opaque;

uniform sampler2D textura : source_color, filter_linear, repeat_disable;
uniform vec3 tinta_hora : source_color = vec3(1.0, 1.0, 1.0);

varying float v_corpo;

void vertex() {
	// UV.x < 0 marca corpo fino e antenas (nao batem como asas)
	v_corpo = UV.x < 0.0 ? 1.0 : 0.0;
	if (v_corpo < 0.5) {
		float freq = INSTANCE_CUSTOM.x;
		float fase = INSTANCE_CUSTOM.y;
		float lado = sign(VERTEX.x);
		float dist = abs(VERTEX.x);
		if (dist > 0.005) {
			float braco = dist - 0.005;
			float ang = sin(TIME * freq + fase * 6.2831853) * 0.88 + 0.16;
			float c = cos(ang);
			float s = sin(ang);
			VERTEX.x = lado * (0.005 + braco * c);
			VERTEX.y += braco * s;
		}
	}
}

void fragment() {
	if (v_corpo > 0.5) {
		ALBEDO = vec3(0.20, 0.16, 0.15) * tinta_hora;
		ROUGHNESS = 0.92;
	} else {
		vec4 tex = texture(textura, UV);
		if (tex.a < 0.45) {
			discard;
		}
		ALBEDO = COLOR.rgb * tex.rgb * tinta_hora;
		ROUGHNESS = 1.0;
	}
}

void light() {
	float ndl = abs(dot(NORMAL, LIGHT));
	float faixa = smoothstep(0.12, 0.48, ndl);
	DIFFUSE_LIGHT += LIGHT_COLOR * ATTENUATION * mix(0.60, 1.06, faixa) / PI;
}
