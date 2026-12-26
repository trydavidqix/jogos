shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_mix;

// Chama viva da lanterna de oleo: nucleo branco-dourado, corpo laranja e ponta que danca.

uniform float intensidade = 1.0; // 0.0 apagada .. 1.0 acesa
uniform float inclinacao_x = 0.0; // balanco da chama no eixo X
uniform float inclinacao_z = 0.0; // balanco da chama no eixo Z
uniform float semente = 1.7;

float hash21(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

float ruido(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void vertex() {
	float h = clamp(1.0 - UV.y, 0.0, 1.0);
	float h2 = h * h;
	float onda = sin(TIME * 11.5 + h * 4.5 + semente) * 0.012 + cos(TIME * 17.3 - h * 3.1) * 0.007;
	VERTEX.x += (onda + inclinacao_x * 0.045) * h2;
	VERTEX.z += (onda * 0.6 + inclinacao_z * 0.045) * h2;
	float esc = mix(0.25, 1.0, clamp(intensidade, 0.0, 1.0));
	VERTEX *= esc;
}

void fragment() {
	float viva = clamp(intensidade, 0.0, 1.0);
	if (viva <= 0.01) {
		ALPHA = 0.0;
		ALBEDO = vec3(0.0);
	} else {
		// h = 0 na base do pavio, 1 na ponta superior da chama
		float h = clamp(1.0 - UV.y, 0.0, 1.0);
		float x = (UV.x - 0.5) * 2.0;

		float tremor = (ruido(vec2(h * 3.8 - TIME * 7.2, semente + TIME * 2.1)) - 0.5) * 0.34 * h;
		float x_d = x + tremor;

		// Forma organica de gota: gordinha embaixo, afinando ate a ponta
		float largura = sin(clamp(h, 0.0, 1.0) * 3.14159265) * mix(0.95, 0.34, h);
		largura = max(0.001, largura);
		float dist = abs(x_d) / largura;

		float corpo = 1.0 - smoothstep(0.55, 1.0, dist);
		corpo *= smoothstep(0.0, 0.14, h) * (1.0 - smoothstep(0.84, 1.0, h));

		// Nucleo brilhante perto do pavio
		float d_nucleo = length(vec2(x_d * 1.6, (h - 0.30) * 1.9));
		float nucleo = 1.0 - smoothstep(0.18, 0.62, d_nucleo);

		vec3 cor_borda = vec3(0.96, 0.34, 0.05);
		vec3 cor_meio = vec3(1.0, 0.72, 0.18);
		vec3 cor_centro = vec3(1.0, 0.98, 0.84);

		vec3 cor = mix(cor_borda, cor_meio, smoothstep(0.08, 0.65, corpo));
		cor = mix(cor, cor_centro, nucleo);

		float pulso = 0.92 + 0.08 * sin(TIME * 19.0 + semente * 3.0);
		ALBEDO = cor * (1.55 * pulso);
		ALPHA = clamp(corpo * viva, 0.0, 1.0);
	}
}
