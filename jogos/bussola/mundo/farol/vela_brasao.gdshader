shader_type spatial;
render_mode cull_disabled, specular_disabled;

// Vela rasgada de pano sujo e envelhecido com o brasao indice 3 (Reino da Torre e do Sol)
// desenhado em shader nas proporcoes exatas de ref/brasao.gd, sem imagem externa.

varying vec2 uv_pano;
varying vec3 pos_local;
varying float dobra_v;

float hash2(vec2 p) {
	vec2 q = fract(p * vec2(127.1, 311.7));
	q += dot(q, q + 34.5);
	return fract(q.x * q.y);
}

float ruido2(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash2(i);
	float b = hash2(i + vec2(1.0, 0.0));
	float c = hash2(i + vec2(0.0, 1.0));
	float d = hash2(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		v += a * ruido2(p);
		p = p * 2.07 + vec2(13.4, 7.9);
		a *= 0.5;
	}
	return v;
}

float sd_box(vec2 p, vec2 c, vec2 meia) {
	vec2 d = abs(p - c) - meia;
	return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
}

float sd_tri(vec2 p, vec2 a, vec2 b, vec2 c) {
	vec2 e0 = b - a; vec2 e1 = c - b; vec2 e2 = a - c;
	vec2 v0 = p - a; vec2 v1 = p - b; vec2 v2 = p - c;
	vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / max(dot(e0, e0), 1e-6), 0.0, 1.0);
	vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / max(dot(e1, e1), 1e-6), 0.0, 1.0);
	vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / max(dot(e2, e2), 1e-6), 0.0, 1.0);
	float s = sign(e0.x * e2.y - e0.y * e2.x);
	vec2 d = min(min(
		vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
		vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
		vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
	return -sqrt(max(d.x, 0.0)) * sign(d.y);
}

float sd_escudo(vec2 p, float escala) {
	vec2 q = vec2(abs(p.x), p.y) / max(escala, 0.001);
	float d_top = -1.00 - q.y;
	float d_side = q.x - 0.80;
	vec2 n1 = normalize(vec2(0.60, 0.28));
	float d_diag1 = dot(q - vec2(0.80, 0.10), n1);
	vec2 n2 = normalize(vec2(0.45, 0.52));
	float d_diag2 = dot(q - vec2(0.52, 0.70), n2);
	return max(max(d_top, d_side), max(d_diag1, d_diag2)) * escala;
}

void vertex() {
	uv_pano = UV;
	pos_local = VERTEX;
	float solto = smoothstep(0.08, 0.95, UV.y);
	float onda = sin(UV.x * 11.5 + UV.y * 2.8) * 0.055 + cos(UV.x * 21.0 - UV.y * 4.5) * 0.022;
	dobra_v = onda;
	VERTEX.z += (onda + 0.035 * sin(TIME * 1.7 + VERTEX.x * 2.0 + VERTEX.y * 1.4)) * solto;
}

void fragment() {
	float n_grosso = fbm(uv_pano * 4.5 + vec2(2.1, 0.9));
	float n_medio = fbm(uv_pano * 12.5 - vec2(1.4, 3.2));
	float n_fino = ruido2(uv_pano * 42.0 + vec2(5.2, 1.8));

	// Bainha inferior bem rasgada em tiras irregulares (mantendo o centro do brasao legivel).
	float dx_c = (uv_pano.x - 0.5) * 3.0;
	float prot_c = exp(-(dx_c * dx_c)) * 0.10;
	float rasgo_borda = 0.79 + prot_c
		+ 0.085 * sin(uv_pano.x * 23.0 + 0.7)
		+ 0.055 * cos(uv_pano.x * 47.0 - 0.5)
		+ 0.07 * (n_medio - 0.5);
	// Fendas verticais rasgando para cima a partir da borda inferior.
	float d1 = (uv_pano.x - 0.19) * 28.0;
	float d2 = (uv_pano.x - 0.80) * 32.0;
	float d3 = (uv_pano.x - 0.34) * 42.0;
	float fenda1 = exp(-(d1 * d1)) * 0.24;
	float fenda2 = exp(-(d2 * d2)) * 0.28;
	float fenda3 = exp(-(d3 * d3)) * 0.12;
	rasgo_borda -= (fenda1 + fenda2 + fenda3);
	if (uv_pano.y > rasgo_borda) {
		discard;
	}
	// Rasgao lateral fino e esgarcado (fora do brasao).
	float r_esq = length((uv_pano - vec2(0.08, 0.42)) * vec2(1.6, 0.38));
	if (r_esq < 0.055 + 0.028 * n_medio) {
		discard;
	}

	// Tecido so insinuado: fibra fina direcional quase imperceptivel, sem quadriculado de pontos.
	float fio_u = ruido2(vec2(uv_pano.x * 165.0, uv_pano.y * 18.0));
	float fio_v = ruido2(vec2(uv_pano.x * 16.0, uv_pano.y * 165.0));
	float tecido_sutil = (fio_u * 0.5 + fio_v * 0.5 - 0.5) * 0.055;

	// Lona velha, suja de sal, mofo e manchas de chuva escorrendo da verga.
	float escorrido = fbm(vec2(uv_pano.x * 14.0, uv_pano.y * 3.2));
	vec3 lona_clara = vec3(0.70, 0.62, 0.47);
	vec3 lona_suja = vec3(0.45, 0.38, 0.28);
	vec3 lona_mofo = vec3(0.32, 0.31, 0.24);
	vec3 lona = mix(lona_suja, lona_clara, clamp(n_grosso * 1.15 - 0.05, 0.0, 1.0));
	lona = mix(lona, lona_mofo, smoothstep(0.56, 0.84, escorrido) * (0.28 + 0.35 * uv_pano.y));
	// Sujeira mais escura perto da verga e na borda inferior rasgada.
	lona *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.14, uv_pano.y));
	lona *= 1.0 - 0.26 * smoothstep(rasgo_borda - 0.18, rasgo_borda, uv_pano.y);
	// Costuras sutis dos panos da vela.
	float costura = 1.0 - smoothstep(0.003, 0.010, abs(fract(uv_pano.x * 4.0) - 0.5));
	lona *= 1.0 - 0.16 * costura;

	// Coordenadas do brasao centralizado no pano.
	vec2 bp = vec2((uv_pano.x - 0.50) * 3.15, (uv_pano.y - 0.39) * 3.80);
	vec2 bq = bp + vec2(n_medio - 0.5, n_fino - 0.5) * 0.028;

	float aa = 0.018;
	float d_ext = sd_escudo(bq, 1.0);
	float d_cam = sd_escudo(bq, 0.87037);

	vec3 cor = lona;
	float gasto = smoothstep(0.22, 0.78, n_grosso * 0.55 + n_medio * 0.45);
	float descascado = smoothstep(0.62, 0.82, n_medio) * 0.35;

	// 1. Moldura dourada gasta do escudo.
	if (d_ext < aa) {
		float m_ext = 1.0 - smoothstep(-aa, aa, d_ext);
		vec3 ouro = mix(vec3(0.46, 0.33, 0.13), vec3(0.69, 0.52, 0.22), clamp(0.5 - bq.x * 0.35 - bq.y * 0.25, 0.0, 1.0));
		ouro = mix(ouro, lona * 0.86, 0.28 + 0.22 * (1.0 - gasto) + descascado);
		cor = mix(cor, ouro, m_ext * 0.90);
	}

	// 2. Campo vermelho desbotado (#a3201f gasto pelo sal).
	if (d_cam < aa) {
		float m_cam = 1.0 - smoothstep(-aa, aa, d_cam);
		vec3 verm = mix(vec3(0.35, 0.09, 0.08), vec3(0.56, 0.15, 0.12), clamp(0.55 - bq.x * 0.25 - bq.y * 0.25, 0.0, 1.0));
		verm = mix(verm, lona * vec3(0.84, 0.66, 0.56), 0.28 + 0.24 * (1.0 - gasto) + descascado);
		cor = mix(cor, verm, m_cam * 0.94);

		// 3. Sol nascente de 7 raios atras da torre (proporcoes exatas de ref/brasao.gd).
		vec2 sol_c = vec2(0.0, -0.20370);
		float d_sol = max(length(bq - sol_c) - 0.282, bq.y - (sol_c.y + 0.04));
		for (int i = 0; i < 7; i++) {
			float ang = PI * float(i) / 6.0;
			vec2 p_esq = sol_c + vec2(cos(ang - 0.13) * 0.27778, -sin(ang - 0.13) * 0.27778);
			vec2 p_ponta = sol_c + vec2(cos(ang) * 0.57407, -sin(ang) * 0.50926);
			vec2 p_dir = sol_c + vec2(cos(ang + 0.13) * 0.27778, -sin(ang + 0.13) * 0.27778);
			d_sol = min(d_sol, sd_tri(bq, p_esq, p_ponta, p_dir));
		}
		float m_sol = (1.0 - smoothstep(-aa, aa, d_sol)) * m_cam;
		vec3 sol_cor = mix(vec3(0.74, 0.52, 0.18), vec3(0.89, 0.69, 0.28), clamp(0.6 - bq.x * 0.3, 0.0, 1.0));
		sol_cor = mix(sol_cor, lona * 0.92, 0.24 + 0.20 * (1.0 - gasto) + descascado * 0.7);
		cor = mix(cor, sol_cor, m_sol * 0.92);

		// 4. Torre negra com parapeito e 3 ameias na frente do sol.
		float d_corpo = sd_box(bq, vec2(0.0, 0.2037), vec2(0.1852, 0.3935));
		float d_topo = sd_box(bq, vec2(0.0, -0.2593), vec2(0.2870, 0.0926));
		float d_a1 = sd_box(bq, vec2(-0.2222, -0.3981), vec2(0.0648, 0.0648));
		float d_a2 = sd_box(bq, vec2(0.0000, -0.3981), vec2(0.0648, 0.0648));
		float d_a3 = sd_box(bq, vec2(0.2222, -0.3981), vec2(0.0648, 0.0648));
		float d_torre = min(min(d_corpo, d_topo), min(d_a1, min(d_a2, d_a3)));
		float m_torre = (1.0 - smoothstep(-aa, aa, d_torre)) * m_cam;
		vec3 torre_cor = mix(vec3(0.08, 0.07, 0.10), vec3(0.16, 0.15, 0.19), clamp(0.4 - bq.x * 1.1, 0.0, 1.0));
		torre_cor = mix(torre_cor, lona * 0.42, 0.20 + 0.22 * (1.0 - gasto) + descascado * 0.8);
		cor = mix(cor, torre_cor, m_torre * 0.96);

		// Porta arqueada e fresta da torre.
		float d_porta = min(sd_box(bq, vec2(0.0, 0.515), vec2(0.056, 0.082)), length(bq - vec2(0.0, 0.435)) - 0.056);
		float d_fresta = sd_box(bq, vec2(0.0, 0.032), vec2(0.030, 0.072));
		float m_vao = (1.0 - smoothstep(-aa * 0.8, aa * 0.8, min(d_porta, d_fresta))) * m_torre;
		cor = mix(cor, vec3(0.04, 0.03, 0.05), m_vao * 0.90);
	}

	// Contorno a tinta gasto na borda do escudo e do campo.
	float linha_ext = 1.0 - smoothstep(0.012, 0.032, abs(d_ext));
	float linha_cam = 1.0 - smoothstep(0.010, 0.026, abs(d_cam));
	cor = mix(cor, vec3(0.14, 0.08, 0.04), max(linha_ext * 0.70, linha_cam * 0.55));

	// Sombras de dobras reais do tecido, fibra sutil e borda esfiapada.
	float sombra_dobra = 1.0 + clamp(dobra_v * 3.8, -0.22, 0.16);
	cor *= sombra_dobra + tecido_sutil;
	cor *= 1.0 - 0.28 * smoothstep(rasgo_borda - 0.05, rasgo_borda, uv_pano.y);

	ALBEDO = cor;
	ROUGHNESS = 0.96;
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
}

void light() {
	float nl = dot(NORMAL, LIGHT);
	float faixa = smoothstep(-0.08, 0.28, nl);
	float resp = LIGHT_IS_DIRECTIONAL ? (0.04 + 0.70 * faixa + 0.22 * max(nl, 0.0)) * ATTENUATION : max(0.0, nl + 0.16) * ATTENUATION;
	float verso = max(0.0, -nl) * 0.18 * ATTENUATION;
	DIFFUSE_LIGHT += (resp + verso) * LIGHT_COLOR / PI;
}
