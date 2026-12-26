shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_mix;

uniform sampler2D textura : source_color, filter_linear, repeat_disable;
uniform vec3 cor_vento : source_color = vec3(1.0, 0.98, 0.92);
uniform float opacidade : hint_range(0.0, 1.0) = 0.55;

varying float v_vida;
varying float v_fase;

void vertex() {
	v_vida = INSTANCE_CUSTOM.x;
	v_fase = INSTANCE_CUSTOM.y;
	float onda = sin(UV.x * 7.5 - TIME * 4.2 + v_fase * 6.2831853) * 0.09;
	VERTEX.y += onda * sin(UV.x * 3.1415926);
}

void fragment() {
	vec4 tex = texture(textura, UV);
	float cabeca = v_vida * 1.38;
	float cauda = cabeca - 0.48;
	float frente = 1.0 - smoothstep(cabeca - 0.16, cabeca, UV.x);
	float tras = smoothstep(cauda, cauda + 0.22, UV.x);
	float pulso = sin(clamp(v_vida, 0.0, 1.0) * 3.1415926);
	float a = tex.a * frente * tras * pulso * COLOR.a * opacidade;
	if (a < 0.008) {
		discard;
	}
	ALBEDO = cor_vento * COLOR.rgb;
	ALPHA = clamp(a, 0.0, 1.0);
}
