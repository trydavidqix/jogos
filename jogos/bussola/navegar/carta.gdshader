shader_type canvas_item;
render_mode blend_mix;

// Pergaminho nautico antigo com bordas queimadas, fibras organicas sem padrao
// quadriculado, dobras fisicas em 3 abas e iluminacao de lanterna/luar.

uniform float semente = 3.0;
uniform float progresso = 1.0; // 0.0 dobrado na base .. 1.0 aberto
uniform float luz_lanterna = 1.0; // 0.0 noite de luar .. 1.0 lanterna acesa
uniform float pulso_chama = 0.0; // -1.0 .. 1.0 tremor suave da chama

// Hash sem padrao quadriculado (igual a ref/pagina.gdshader)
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

float fbm(vec2 p) {
	float v = 0.0;
	float amp = 0.5;
	for (int i = 0; i < 4; i++) {
		v += amp * ruido(p);
		p = p * 2.03 + vec2(17.1, 31.7);
		amp *= 0.5;
	}
	return v;
}

vec3 cor_pergaminho(vec2 uv_p) {
	float gran = fbm(uv_p * vec2(16.0, 14.0) + vec2(semente * 7.3, semente * 3.1));
	float fibra_h = ruido(uv_p * vec2(8.0, 82.0) + vec2(semente * 4.0, 1.7));
	float fibra_v = ruido(uv_p * vec2(74.0, 7.0) + vec2(2.9, semente * 5.0));
	float mancha = fbm(uv_p * 3.2 + vec2(semente * 11.3, semente * 6.7));

	vec3 base_clara = vec3(0.95, 0.88, 0.72);
	vec3 base_ocre = vec3(0.84, 0.72, 0.52);
	vec3 base_mancha = vec3(0.68, 0.52, 0.34);

	vec3 cor = mix(base_ocre, base_clara, smoothstep(0.18, 0.84, gran));
	cor = mix(cor, base_mancha, smoothstep(0.58, 0.88, mancha) * 0.34);
	cor *= 0.96 + 0.05 * (fibra_h * 0.55 + fibra_v * 0.45);

	// Bordas queimadas e envelhecidas (estilo mapa antigo de aventura)
	float dist_b = min(min(uv_p.x, 1.0 - uv_p.x), min(uv_p.y, 1.0 - uv_p.y));
	float ruido_queima = fbm(uv_p * vec2(11.0, 9.0) + vec2(4.2, semente * 2.7));
	float halo_ambar = 1.0 - smoothstep(0.0, 0.14, dist_b + (ruido_queima - 0.5) * 0.065);
	float chama_queima = 1.0 - smoothstep(0.0, 0.052, dist_b + (ruido_queima - 0.5) * 0.036);
	float carvao_borda = 1.0 - smoothstep(0.0, 0.018, dist_b + (ruido_queima - 0.5) * 0.014);

	cor = mix(cor, vec3(0.60, 0.40, 0.20), halo_ambar * 0.48);
	cor = mix(cor, vec3(0.36, 0.20, 0.09), chama_queima * 0.68);
	cor = mix(cor, vec3(0.14, 0.08, 0.04), carvao_borda * 0.82);

	// Pontinhos de idade e respingos de tinta/umidade (foxing como em ref/livro-aprovado.png)
	vec2 cel = uv_p * 28.0;
	vec2 id = floor(cel) + vec2(semente * 17.0, semente * 9.0);
	vec2 meio = vec2(0.3) + 0.4 * vec2(hash21(id + 3.7), hash21(id + 9.1));
	float r_p = 0.10 + 0.20 * hash21(id + 5.3);
	float ponto = step(0.945, hash21(id)) * (1.0 - smoothstep(r_p * 0.3, r_p, length(fract(cel) - meio)));
	cor = mix(cor, vec3(0.42, 0.26, 0.13), ponto * 0.44);

	return cor;
}

void fragment() {
	float t = clamp(progresso, 0.0, 1.0);
	if (t <= 0.001) {
		COLOR = vec4(0.0);
	} else {
		// Desdobra em 3 abas verticais (x = 0.25 e x = 0.75) e vinco horizontal (y = 0.5)
		float abrir_abas = smoothstep(0.18, 0.98, t);
		float meia_larg = mix(0.25, 0.50, abrir_abas);
		float x_min = 0.50 - meia_larg;
		float x_max = 0.50 + meia_larg;

		// Leve curvatura vertical nas abas enquanto ainda estao dobrando
		float dobra_f = 1.0 - abrir_abas;
		float fora_centro = max(0.0, abs(UV.x - 0.50) - 0.25);
		float curva_y = dobra_f * fora_centro * 0.12;
		float y_min = 0.016 + curva_y;
		float y_max = 0.984 - curva_y;

		// Recorte irregular e chamuscado das bordas do pergaminho antigo
		float r_borda = (fbm(UV * vec2(18.0, 14.0) + vec2(semente * 2.1, 4.7)) - 0.5) * 0.015;
		float b_esq = x_min + 0.008 + r_borda;
		float b_dir = x_max - 0.008 + r_borda;
		float b_top = y_min + 0.008 + r_borda;
		float b_bas = y_max - 0.008 + r_borda;

		// Sombra projetada suave sob o pergaminho
		vec4 saida = vec4(0.0);
		float dx_s = max(max(b_esq - UV.x, UV.x - b_dir), 0.0);
		float dy_s = max(max(b_top - UV.y, UV.y - (b_bas + 0.018)), 0.0);
		float d_sombra = sqrt(dx_s * dx_s + dy_s * dy_s);
		if (d_sombra < 0.025) {
			float alfa_s = (1.0 - smoothstep(0.0, 0.025, d_sombra)) * 0.48 * smoothstep(0.0, 0.25, t);
			saida = vec4(0.04, 0.025, 0.015, alfa_s);
		}

		if (UV.x >= b_esq && UV.x <= b_dir && UV.y >= b_top && UV.y <= b_bas) {
			float u_papel = clamp((UV.x - x_min) / max(0.001, x_max - x_min), 0.0, 1.0);
			float v_papel = clamp((UV.y - y_min) / max(0.001, y_max - y_min), 0.0, 1.0);

			vec3 cor = cor_pergaminho(vec2(u_papel, v_papel));

			// Vincos verticais (0.25, 0.50, 0.75) e vinco horizontal (0.50)
			float v1 = abs(u_papel - 0.25);
			float v2 = abs(u_papel - 0.50);
			float v3 = abs(u_papel - 0.75);
			float vh = abs(v_papel - 0.50);

			float forca_dobra = mix(0.18, 0.55, dobra_f);
			float sombra_v1 = exp(-(v1 * v1) / 0.00050) * forca_dobra;
			float sombra_v2 = exp(-(v2 * v2) / 0.00042) * (0.12 + 0.20 * dobra_f);
			float sombra_v3 = exp(-(v3 * v3) / 0.00050) * forca_dobra;
			float sombra_vh = exp(-(vh * vh) / 0.00046) * (0.14 + 0.24 * dobra_f);

			float luz_v1 = exp(-((u_papel - 0.262) * (u_papel - 0.262)) / 0.0007) * (0.05 + 0.08 * dobra_f);
			float luz_v3 = exp(-((u_papel - 0.738) * (u_papel - 0.738)) / 0.0007) * (0.05 + 0.08 * dobra_f);
			float luz_vh = exp(-((v_papel - 0.486) * (v_papel - 0.486)) / 0.0007) * 0.04;

			float fator_sombra = 1.0 - clamp(sombra_v1 + sombra_v2 + sombra_v3 + sombra_vh, 0.0, 0.52);
			cor = cor * fator_sombra + vec3(1.0, 0.92, 0.75) * (luz_v1 + luz_v3 + luz_vh);

			if (u_papel < 0.25 || u_papel > 0.75) {
				cor *= mix(1.0, 0.80, dobra_f);
			}

			// Iluminacao noturna: luar azulado suave + calor da lanterna do barco
			float lant = clamp(luz_lanterna, 0.0, 1.0);
			vec3 tom_luar = cor * vec3(0.70, 0.78, 0.94);
			vec2 foco_luz = vec2(0.46 + 0.015 * pulso_chama, 0.08);
			float d_luz = length((vec2(u_papel, v_papel) - foco_luz) * vec2(0.85, 1.15));
			float brilho_quente = (1.0 - smoothstep(0.0, 1.35, d_luz)) * (0.11 + 0.035 * pulso_chama);
			vec3 tom_lanterna = cor * vec3(1.02, 0.98, 0.91) + vec3(1.0, 0.74, 0.36) * brilho_quente;
			cor = mix(tom_luar, tom_lanterna, lant);

			// Contorno escuro chamuscado bem na borda rasgada
			float borda_f = min(min(UV.x - b_esq, b_dir - UV.x), min(UV.y - b_top, b_bas - UV.y));
			float contorno = 1.0 - smoothstep(0.0, 0.0055, borda_f);
			cor = mix(cor, vec3(0.14, 0.07, 0.03), contorno * 0.85);

			saida = vec4(cor, 1.0);
		}

		COLOR = saida;
	}
}
