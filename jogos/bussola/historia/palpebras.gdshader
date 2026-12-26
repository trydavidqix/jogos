shader_type canvas_item;
// Olhos a abrir: duas palpebras curvas, pestanas macias e vista desfocada de sono.
uniform sampler2D ecra : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform float aberto : hint_range(0.0, 1.0) = 1.0;
void fragment() {
	vec2 p = SCREEN_UV * 2.0 - 1.0;
	float sono = 1.0 - smoothstep(0.35, 1.0, aberto);
	vec3 c = vec3(0.0); float r = 0.012 * sono;
	for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236; float d = (i % 2 == 0) ? r : r * 0.5; c += textureLod(ecra, SCREEN_UV + vec2(cos(a), sin(a) * 1.7) * d, sono * 2.5).rgb; }
	c = mix(c / 12.0, vec3(1.0, 0.86, 0.66), 0.18 * sono);
	float curva = aberto * 1.55 * (1.0 - 0.42 * p.x * p.x);
	float tapa = smoothstep(curva - 0.16 * sono - 0.03, curva + 0.04, abs(p.y + 0.06));
	COLOR = vec4(mix(c, vec3(0.07, 0.025, 0.02), tapa), 1.0);
}
