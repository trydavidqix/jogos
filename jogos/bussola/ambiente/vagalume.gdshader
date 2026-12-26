shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_add;

uniform float brilho_noite : hint_range(0.0, 2.0) = 1.0;

varying float v_pulso;

void vertex() {
	float fase = INSTANCE_CUSTOM.x;
	float freq = INSTANCE_CUSTOM.y;
	float s = 0.5 + 0.5 * sin(TIME * freq + fase * 6.2831853);
	v_pulso = pow(s, 3.0) * INSTANCE_CUSTOM.z;
	float esc = length(MODEL_MATRIX[0].xyz) * (0.85 + 0.25 * v_pulso);
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(
		vec4(INV_VIEW_MATRIX[0].xyz * esc, 0.0),
		vec4(INV_VIEW_MATRIX[1].xyz * esc, 0.0),
		vec4(INV_VIEW_MATRIX[2].xyz, 0.0),
		MODEL_MATRIX[3]
	);
}

void fragment() {
	// Quad ~12 cm: nucleo pequeno (~2 cm de diametro, r <= 0.17) + halo bem macio
	float r = length(UV - vec2(0.5)) * 2.0;
	if (r > 1.0) {
		discard;
	}
	float nucleo = 1.0 - smoothstep(0.07, 0.18, r);
	float halo = exp(-r * r * 5.8) * (1.0 - smoothstep(0.68, 1.0, r)) * 0.34;
	float energia = (nucleo * 0.92 + halo) * v_pulso * brilho_noite;
	if (energia < 0.008) {
		discard;
	}
	vec3 cor_nucleo = mix(COLOR.rgb, vec3(1.0, 0.97, 0.72), 0.42);
	ALBEDO = COLOR.rgb * (halo * 1.35) + cor_nucleo * (nucleo * 1.15);
	ALPHA = clamp(energia, 0.0, 1.0);
}
