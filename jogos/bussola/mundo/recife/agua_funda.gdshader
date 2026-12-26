shader_type spatial;
render_mode specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"

uniform sampler2DArray tintas : filter_linear_mipmap, repeat_enable;
uniform float intensidade_caustica = 0.68;
uniform float escala_tinta = 0.42;
uniform vec3 cor_agua_rasa = vec3(0.024, 0.210, 0.285);
uniform vec3 cor_agua_funda = vec3(0.011, 0.115, 0.205);

varying vec3 mundo;
varying vec3 norm_m;

float caustica_grade(vec2 p, float t) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	float d1 = 8.0;
	float d2 = 8.0;
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 g = vec2(float(x), float(y));
			vec2 h = fract(sin(vec2(
				dot(i + g, vec2(127.1, 311.7)),
				dot(i + g, vec2(269.5, 183.3))
			)) * 43758.5453);
			vec2 o = 0.5 + 0.42 * sin(t + 6.28318 * h);
			vec2 r = g + o - f;
			float d = dot(r, r);
			if (d < d1) {
				d2 = d1;
				d1 = d;
			} else if (d < d2) {
				d2 = d;
			}
		}
	}
	float aresta = sqrt(d2) - sqrt(d1);
	return smoothstep(0.25, 0.0, aresta);
}

void vertex() {
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	norm_m = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec3 w = abs(norm_m);
	w = pow(w, vec3(4.0));
	w /= max(w.x + w.y + w.z, 1e-4);

	float max_cam = max(0.0, float(textureSize(tintas, 0).z - 1));
	float cam = clamp(floor(COLOR.a * 255.0 + 0.5), 0.0, max_cam);

	vec3 tx = texture(tintas, vec3(mundo.zy * escala_tinta, cam)).rgb;
	vec3 ty = texture(tintas, vec3(mundo.xz * escala_tinta, cam)).rgb;
	vec3 tz = texture(tintas, vec3(mundo.xy * escala_tinta, cam)).rgb;
	vec3 pincel = tx * w.x + ty * w.y + tz * w.z;

	// Mesma pintura por baixo: textura metrica modula a cor linear do vertice.
	vec3 cor_base = COLOR.rgb * mix(vec3(0.76), vec3(1.18), pincel);
	float quina = smoothstep(0.76, 0.99, max(abs(UV.x), abs(UV.y)));
	cor_base *= mix(1.0, 0.87, quina * 0.65);

	// Causticas animadas projetadas pelo sol de cima.
	vec2 proj = mundo.xz + mundo.y * vec2(0.24, 0.16);
	float c1 = caustica_grade(proj * 0.27 + vec2(TIME * 0.08, -TIME * 0.05), TIME * 1.05);
	float c2 = caustica_grade(proj * 0.44 + vec2(-TIME * 0.06, TIME * 0.09) + vec2(3.7, 1.9), TIME * 1.42);
	float caust = clamp(c1 * 0.65 + c2 * 0.55, 0.0, 1.35);

	float topo = smoothstep(-0.18, 0.62, norm_m.y);
	float prof = smoothstep(-16.5, -2.5, mundo.y);
	float luz_c = caust * topo * (0.45 + 0.55 * prof) * intensidade_caustica;

	// Absorcao do vermelho e cor a azular com a distancia.
	float dist = length(VERTEX);
	vec3 absorcao = vec3(exp(-dist * 0.026), exp(-dist * 0.010), exp(-dist * 0.005));
	vec3 cor_final = cor_base * mix(vec3(1.0), absorcao, 0.60);
	cor_final += vec3(0.34, 0.86, 0.84) * luz_c * (0.55 + 0.45 * cor_base);

	float azul = smoothstep(9.0, 62.0, dist);
	vec3 tom_agua = mix(cor_agua_funda, cor_agua_rasa, smoothstep(-13.8, -2.5, mundo.y));
	cor_final = mix(cor_final, tom_agua, azul * 0.62);

	ALBEDO = cor_final;
	EMISSION = vec3(0.18, 0.56, 0.58) * luz_c * (1.0 - azul * 0.72) * 0.42;
}

void light() {
	DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, 0.22);
}
