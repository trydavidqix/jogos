shader_type canvas_item;
render_mode blend_mix;

// Papel envelhecido com fibras, manchas suaves, sombra na lombada, luz de vela
// e modo de dobra da folha ao virar (com frente, verso e sombra projetada).

uniform float semente = 1.0;
uniform float lado_lombada = 1.0; // +1.0 lombada a direita (pag. esq), -1.0 a esquerda (pag. dir), 0.0 folha virando
uniform float pulso_vela = 0.0;
uniform float modo_virada = 0.0; // 0.0 pagina estatica, 1.0 folha dobrando sobre o livro
uniform float progresso = 0.0; // 0.0 .. 1.0 (ja suavizado)
uniform float direcao = 1.0; // +1.0 avancando (dir->esq), -1.0 voltando (esq->dir)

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

vec3 cor_papel(vec2 uv_p, float sem, float eh_verso) {
	// Fibras de papel e variacao organica quente
	float gran = fbm(uv_p * vec2(18.0, 24.0) + vec2(sem * 7.3, sem * 3.1));
	float fibra_h = ruido(uv_p * vec2(6.0, 90.0) + vec2(sem * 4.0, 1.2));
	float fibra_v = ruido(uv_p * vec2(78.0, 7.0) + vec2(2.3, sem * 5.0));
	float mancha_grande = fbm(uv_p * 3.2 + vec2(sem * 11.7, sem * 6.3));

	vec3 base_clara = vec3(0.94, 0.87, 0.72);
	vec3 base_ocre = vec3(0.84, 0.72, 0.52);
	vec3 base_mancha = vec3(0.70, 0.55, 0.36);

	vec3 cor = mix(base_ocre, base_clara, smoothstep(0.20, 0.82, gran));
	cor = mix(cor, base_mancha, smoothstep(0.60, 0.86, mancha_grande) * 0.36);
	cor *= 0.96 + 0.05 * (fibra_h * 0.6 + fibra_v * 0.4);

	// Bordas envelhecidas pelo manuseio
	float dist_borda = min(min(uv_p.x, 1.0 - uv_p.x), min(uv_p.y, 1.0 - uv_p.y));
	float desgaste = smoothstep(0.0, 0.14, dist_borda + (gran - 0.5) * 0.05);
	cor = mix(vec3(0.62, 0.46, 0.28), cor, mix(0.68, 1.0, desgaste));

	// Manchas de umidade e pontinhos de idade (foxing)
	vec2 celula = uv_p * 30.0;
	vec2 id = floor(celula) + vec2(sem * 19.0, sem * 7.0);
	vec2 meio = vec2(0.3) + 0.4 * vec2(hash21(id + 3.7), hash21(id + 9.1));
	float raio_p = 0.10 + 0.20 * hash21(id + 5.3);
	float ponto_idade = step(0.955, hash21(id)) * (1.0 - smoothstep(raio_p * 0.3, raio_p, length(fract(celula) - meio)));
	cor = mix(cor, vec3(0.46, 0.30, 0.15), ponto_idade * 0.42);

	// Verso ligeiramente mais escuro e quente
	if (eh_verso > 0.5) {
		cor *= vec3(0.91, 0.88, 0.84);
	}

	// Luz de vela quente vinda do canto superior esquerdo
	float dist_vela = length((uv_p - vec2(0.18, 0.12)) * vec2(0.9, 1.1));
	float luz_vela = (1.0 - smoothstep(0.0, 1.35, dist_vela)) * (0.10 + 0.035 * pulso_vela);
	cor += vec3(1.0, 0.78, 0.42) * luz_vela;

	return cor;
}

void fragment() {
	if (modo_virada < 0.5) {
		// Pagina estatica (esquerda ou direita)
		vec3 cor = cor_papel(UV, semente, 0.0);

		// Sombra suave da lombada central + leve curvatura do papel subindo da lombada
		float dist_lombada = (lado_lombada > 0.0) ? (1.0 - UV.x) : UV.x;
		float curva_lombada = smoothstep(0.0, 0.22, dist_lombada);
		float sombra_lomb = mix(0.56, 1.0, pow(max(0.0001, curva_lombada), 0.65));
		// Pequeno brilho quente na barriga da pagina ao sair da lombada
		float barriga = exp(-pow((dist_lombada - 0.28) * 5.2, 2.0)) * 0.045;
		cor = cor * sombra_lomb + vec3(1.0, 0.92, 0.76) * barriga;

		// Recorte sutil e irregular das bordas da folha
		float ruido_borda = (ruido(UV * 26.0 + vec2(semente * 3.0)) - 0.5) * 0.004;
		float alfa = 1.0;
		if (UV.y < 0.004 + ruido_borda || UV.y > 0.996 + ruido_borda) {
			alfa = 0.0;
		}
		if (lado_lombada > 0.0 && UV.x < 0.004 + ruido_borda) {
			alfa = 0.0;
		}
		if (lado_lombada < 0.0 && UV.x > 0.996 + ruido_borda) {
			alfa = 0.0;
		}

		COLOR = vec4(cor, alfa);
	} else {
		// Folha dobrando em arco ao virar sobre o livro inteiro (UV.x em 0..1, lombada em 0.5)
		float t = clamp(progresso, 0.0, 1.0);
		float u_dir = (direcao > 0.0) ? UV.x : (1.0 - UV.x);
		float elevacao = sin(t * 3.14159265);

		// Borda livre puxada pela mao (vai de 1.0 ate 0.0) e crista da dobra a direita dela
		float x_mao = clamp(1.0 - t - 0.075 * elevacao, 0.0, 1.0);
		float x_crista = clamp(mix(x_mao, 0.5, smoothstep(0.45, 1.0, t)) + 0.16 * elevacao, 0.5, 1.0);
		float x_folha_min = min(0.5, x_mao);
		float x_folha_max = max(0.5, x_crista);

		// Arco 3D sutil no topo e na base da folha conforme ela se ergue
		float dist_mao = abs(u_dir - x_mao);
		float peso_arco = 1.0 - clamp(dist_mao / 0.42, 0.0, 1.0);
		float arco_y = elevacao * 0.052 * peso_arco;
		float y_min = 0.025 - arco_y * 0.48;
		float y_max = 0.975 + arco_y * 0.48;

		vec4 saida = vec4(0.0);

		// 1. Sombra projetada pela folha nas paginas de baixo
		if (UV.y >= 0.01 && UV.y <= 0.99) {
			float alcance = 0.07 + 0.15 * elevacao;
			float s_mao = exp(-pow((u_dir - (x_mao - 0.04 * elevacao)) / max(0.035, alcance * 0.65), 2.0)) * 0.44 * elevacao;
			float s_lomb = exp(-pow((u_dir - 0.5) / 0.07, 2.0)) * 0.22 * elevacao;
			float alfa_s = clamp(max(s_mao, s_lomb), 0.0, 0.48);
			if (alfa_s > 0.005) {
				saida = vec4(0.08, 0.04, 0.018, alfa_s);
			}
		}

		// 2. Corpo da folha (frente ainda presa a lombada + verso dobrado entre x_mao e x_crista)
		if (u_dir >= x_folha_min && u_dir <= x_folha_max && UV.y >= y_min && UV.y <= y_max) {
			float v_local = (UV.y - y_min) / max(0.001, y_max - y_min);
			bool no_verso = (u_dir >= x_mao && u_dir <= x_crista);
			float eh_verso = no_verso ? 1.0 : 0.0;

			float u_papel = 0.5;
			if (no_verso) {
				u_papel = clamp((x_crista - u_dir) / max(0.02, x_crista - x_mao), 0.0, 1.0);
			} else {
				u_papel = clamp((u_dir - 0.5) / max(0.02, x_mao - 0.5), 0.0, 1.0);
			}

			vec3 cor = cor_papel(vec2(u_papel, v_local), semente + eh_verso * 4.3, eh_verso);

			// Sombreamento cilindrico da dobra: luz quente na crista, sombra na lombada e sob a dobra
			float dist_c = abs(u_dir - x_crista) / max(0.05, 0.16 * elevacao + 0.04);
			float brilho_crista = exp(-dist_c * dist_c * 2.4) * (0.22 * elevacao);
			float sombra_lomb = mix(0.62, 1.0, smoothstep(0.0, 0.11, abs(u_dir - 0.5)));
			float sombra_curva = no_verso ? mix(0.84, 0.98, smoothstep(0.0, 0.9, u_papel)) : 1.0;

			cor = cor * sombra_lomb * sombra_curva + vec3(1.0, 0.93, 0.78) * brilho_crista;

			// Contorno suave na borda livre e na crista para leitura nitida
			float borda_mao = exp(-pow((u_dir - x_mao) / 0.006, 2.0)) * 0.44;
			float borda_crista = exp(-pow((u_dir - x_crista) / 0.007, 2.0)) * 0.28 * elevacao;
			cor = mix(cor, vec3(0.36, 0.24, 0.13), clamp(borda_mao + borda_crista, 0.0, 0.58));

			// Arabescos e linhas sutis do verso da folha
			if (no_verso) {
				float dentro_m = step(0.12, u_papel) * step(u_papel, 0.88) * step(0.12, v_local) * step(v_local, 0.88);
				float linhas_v = smoothstep(0.45, 0.55, sin(v_local * 44.0)) * dentro_m;
				float moldura_v = (abs(u_papel - 0.5) > 0.39 || abs(v_local - 0.5) > 0.40) ? 1.0 : 0.0;
				cor = mix(cor, vec3(0.52, 0.38, 0.22), linhas_v * 0.08 + moldura_v * 0.07);
			}

			saida = vec4(cor, 1.0);
		}

		COLOR = saida;
	}
}
