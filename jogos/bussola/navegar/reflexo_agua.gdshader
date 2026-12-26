shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_add;

// Rasto vertical quebrado em 5 a 7 riscos ondulados suaves sob a lanterna na agua.
// Fraco e natural, desvanece totalmente antes da borda do quad (zero aresta reta).

uniform float intensidade = 1.0;
uniform float pulso = 0.0;
uniform float tempo_mar = 0.0;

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

void fragment() {
	float viva = clamp(intensidade, 0.0, 1.0);
	if (viva <= 0.005) {
		ALBEDO = vec3(0.0);
		ALPHA = 0.0;
	} else {
		// u: largura transversal (-1..1), v: eixo do rasto vertical (-1..1)
		float u = (UV.x - 0.5) * 2.0;
		float v = (UV.y - 0.5) * 2.0;
		float t = TIME + tempo_mar;

		// Mascara dupla para garantir zero borda quadrada em qualquer angulo
		float borda_x = smoothstep(0.0, 0.22, UV.x) * smoothstep(1.0, 0.78, UV.x);
		float borda_y = smoothstep(0.0, 0.18, UV.y) * smoothstep(1.0, 0.82, UV.y);
		float envelope_v = 1.0 - smoothstep(0.05, 0.88, abs(v));

		// Ondulacao horizontal suave ao longo do rasto vertical
		float desvio = (ruido(vec2(v * 3.2 - t * 1.1, t * 0.45)) - 0.5) * 0.26
			+ sin(v * 7.5 - t * 2.3) * 0.07;

		// Rasto afinando nas pontas e mais largo perto do centro
		float larg_rasto = mix(0.26, 0.09, smoothstep(0.0, 0.85, abs(v)));
		float faixa_x = 1.0 - smoothstep(larg_rasto * 0.25, larg_rasto, abs(u + desvio));

		// Quebra o rasto vertical em 6 riscos suaves que ondulam na agua
		float fase_riscos = (v * 0.5 + 0.5) * 6.2 - t * 0.65 + (ruido(vec2(u * 3.0, v * 2.5)) - 0.5) * 0.45;
		float cel = fract(fase_riscos);
		float risco = smoothstep(0.10, 0.34, cel) * (1.0 - smoothstep(0.58, 0.86, cel));

		// Variacao organica entre os riscos para nao parecer grade
		float mod_risco = 0.58 + 0.42 * ruido(vec2(floor(fase_riscos) * 1.7, t * 0.4));

		// Brilho muito sutil de halo difuso bem abaixo da lanterna + 6 riscos suaves
		float halo_fraco = (1.0 - smoothstep(0.0, 0.55, length(vec2(u * 1.5, v * 0.9)))) * 0.09;
		float forca = (faixa_x * risco * mod_risco * envelope_v * 0.46 + halo_fraco)
			* borda_x * borda_y * viva * (0.94 + 0.08 * pulso);

		vec3 cor_reflexo = mix(vec3(0.86, 0.44, 0.12), vec3(1.0, 0.78, 0.38), faixa_x * risco);
		ALBEDO = cor_reflexo * forca;
		ALPHA = clamp(forca, 0.0, 0.62);
	}
}
