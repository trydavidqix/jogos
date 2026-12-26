shader_type spatial;
render_mode blend_add, depth_draw_never, cull_disabled, unshaded;

uniform vec3 cor_raio = vec3(0.38, 0.86, 0.88);
uniform float intensidade = 0.22;

void fragment() {
	// UV.y = 0 no topo perto da superficie, UV.y = 1 no fundo.
	float v_topo = smoothstep(0.0, 0.18, UV.y);
	float v_fundo = smoothstep(1.0, 0.14, UV.y);
	float borda = pow(abs(dot(normalize(NORMAL), normalize(VIEW))), 1.75);

	float faixas = 0.62 + 0.38 * sin(UV.x * 18.849 + TIME * 0.75 + UV.y * 2.4);
	float pulsar = 0.82 + 0.18 * sin(TIME * 1.15 + UV.x * 6.283);

	// Desvanece muito perto da camera para nunca cortar a tela bruscamente.
	float perto = smoothstep(1.2, 4.5, length(VERTEX));
	float dist = 1.0 - smoothstep(26.0, 62.0, length(VERTEX));

	float a = v_topo * v_fundo * borda * faixas * pulsar * perto * dist * intensidade;
	ALBEDO = cor_raio * COLOR.rgb;
	ALPHA = clamp(a, 0.0, 0.32);
}
