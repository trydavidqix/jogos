shader_type canvas_item;
render_mode blend_mix;

// Mesa de madeira escura desfocada com vinheta quente e luz de vela a tremer de leve.

uniform float pulso_vela = 0.0;

float hash21(vec2 p) {
	p = fract(p * vec2(234.34, 435.345));
	p += dot(p, p + 34.23);
	return fract(p.x * p.y);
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
	// Veios de madeira desfocados (frequencia baixa, suave)
	vec2 p_madeira = vec2(UV.x * 2.4, UV.y * 14.0);
	float veio = ruido(p_madeira + vec2(ruido(UV * 3.5) * 1.4, 0.0));
	float tabua = smoothstep(0.0, 0.06, abs(fract(UV.y * 4.5) - 0.5));

	vec3 madeira_escura = vec3(0.075, 0.045, 0.028);
	vec3 madeira_media = vec3(0.145, 0.088, 0.052);
	vec3 cor = mix(madeira_escura, madeira_media, veio * 0.72) * mix(0.76, 1.0, tabua);

	// Luz de vela quente vinda do canto superior esquerdo-central, a tremer de leve
	vec2 pos_vela = vec2(0.24 + 0.012 * pulso_vela, 0.06);
	float d_vela = length((UV - pos_vela) * vec2(0.85, 1.15));
	float foco_vela = exp(-d_vela * d_vela * 2.1) * (0.48 + 0.08 * pulso_vela);
	float halo_amplo = exp(-d_vela * 1.2) * (0.18 + 0.04 * pulso_vela);

	cor += vec3(0.95, 0.56, 0.20) * foco_vela;
	cor += vec3(0.68, 0.36, 0.14) * halo_amplo;

	// Vinheta aconchegante nas bordas
	vec2 c = UV - vec2(0.5, 0.5);
	float vinheta = 1.0 - smoothstep(0.32, 0.88, length(c * vec2(1.05, 1.15)));
	cor *= mix(0.42, 1.0, vinheta);

	COLOR = vec4(cor, 0.94);
}
