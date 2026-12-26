shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"

uniform float velocidade = 1.65;
uniform float amplitude = 0.24;
uniform vec3 direcao_corrente = vec3(0.82, 0.0, -0.57);
uniform vec3 cor_agua_rasa = vec3(0.024, 0.210, 0.285);
uniform vec3 cor_agua_funda = vec3(0.011, 0.115, 0.205);

varying vec3 mundo;

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	// COLOR.a guarda o peso do balanco (0 na raiz, 1 na ponta).
	float peso = COLOR.a;
	float fase = wp.x * 0.42 + wp.z * 0.35 + wp.y * 0.58;
	float o1 = sin(TIME * velocidade + fase);
	float o2 = cos(TIME * (velocidade * 0.74) - wp.z * 0.48 + wp.y * 0.44);
	vec3 fluxo = normalize(direcao_corrente + vec3(1e-4, 0.0, 0.0));
	vec3 lat = vec3(-fluxo.z, 0.0, fluxo.x);
	vec3 desloc = fluxo * (o1 * amplitude + 0.22 * amplitude)
		+ lat * (o2 * amplitude * 0.68)
		+ vec3(0.0, -abs(o1) * amplitude * 0.14, 0.0);
	VERTEX += desloc * peso;
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float dist = length(VERTEX);
	vec3 base_c = COLOR.rgb;
	// As folhas coladas a camara desfazem-se para nao tapar o peixe
	if (smoothstep(.7, 2.0, dist) < fract(52.9829189 * fract(dot(FRAGCOORD.xy, vec2(.06711056, .00583715))))) discard;

	// Caustica suave nas plantas e anemonas.
	vec2 p = mundo.xz * 0.34 + mundo.y * vec2(0.22, 0.14);
	float c = 0.5 + 0.5 * sin(p.x * 3.1 + TIME * 1.4 + sin(p.y * 2.7 - TIME * 1.1));
	float brilho = smoothstep(0.62, 0.98, c) * smoothstep(-14.5, -3.0, mundo.y) * 0.10;

	// Translucidez de borda quando a luz passa pelas algas/tentaculos.
	float fresnel = pow(1.0 - abs(dot(normalize(NORMAL), normalize(VIEW))), 2.2);
	vec3 absorcao = vec3(exp(-dist * 0.024), exp(-dist * 0.009), exp(-dist * 0.005));
	vec3 cor = base_c * mix(vec3(1.0), absorcao, 0.55);
	cor += vec3(0.28, 0.76, 0.74) * brilho;

	float azul = smoothstep(10.0, 60.0, dist);
	vec3 tom_agua = mix(cor_agua_funda, cor_agua_rasa, smoothstep(-13.8, -2.5, mundo.y));
	cor = mix(cor, tom_agua, azul * 0.60);

	ALBEDO = cor;
	EMISSION = (base_c * 0.22 + vec3(0.06, 0.32, 0.34)) * (fresnel * 0.55 + brilho * 0.45) * (1.0 - azul * 0.75);
}

void light() {
	DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, 0.24) * .8;
}
