shader_type spatial;
render_mode cull_disabled, specular_disabled, depth_draw_opaque;

uniform sampler2D textura : source_color, filter_linear, repeat_disable;
uniform vec3 tinta_hora : source_color = vec3(1.0, 1.0, 1.0);

void vertex() {
	float fase = INSTANCE_CUSTOM.x;
	float dobra = sin(TIME * 5.2 + fase * 6.2831853 + UV.x * 3.14159) * 0.04;
	VERTEX.y += dobra * (UV.x - 0.5) * (UV.x - 0.5) * 4.0;
}

void fragment() {
	vec4 tex = texture(textura, UV);
	if (tex.a < 0.45) {
		discard;
	}
	ALBEDO = COLOR.rgb * tex.rgb * tinta_hora;
	ROUGHNESS = 1.0;
}

void light() {
	float ndl = abs(dot(NORMAL, LIGHT));
	float faixa = smoothstep(0.12, 0.48, ndl);
	DIFFUSE_LIGHT += LIGHT_COLOR * ATTENUATION * mix(0.55, 1.05, faixa) / PI;
}
