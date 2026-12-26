shader_type spatial;
// Pedra, areia, madeira e coral debaixo de agua: a mesma pintura e a mesma luz do porto, mais a rede de luz do sol.
render_mode cull_disabled, specular_disabled;
#include "res://mundo/vila/pigmento.gdshaderinc"
uniform float coral = 0.0;
uniform float brilho_sol = 1.0;
varying float rede;
varying vec3 mundo;

float cela(vec2 q, float t) {
	vec2 i = floor(q), f = fract(q); float a = 8.0, b = 8.0;
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 g = vec2(float(x), float(y)); vec2 h = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5453);
		vec2 r = g + .5 + .42 * sin(t + 6.283 * h) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d;
	}
	return smoothstep(.30, .0, sqrt(b) - sqrt(a));
}
void vertex() { p = VERTEX; n = NORMAL; mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec3 nn = normalize(n); float d = length(VERTEX); float h; vec3 c; float tipo = round(COLOR.a * 255.0); vec3 pos = p + vec3(0.0, 20.0, 0.0);
	if (coral > .5) {
		vec4 t = pintar(pos, nn, 11.0, 1.1); vec2 q = vec2(pos.x + pos.z * .7, pos.y) * 9.0; float ponto = smoothstep(.42, .2, length(fract(q + floor(q.y) * vec2(.5, 0.0)) - .5));
		c = COLOR.rgb * mix(vec3(.72), vec3(1.2), t.a) * (.86 + .3 * ponto * (1.0 - smoothstep(5.0, 14.0, d))); h = t.a + ponto * .5;
	} else if (tipo == 4.0) {
		vec3 largo = aquarela(pos); vec4 t = pintar(pos, nn, 8.0, 5.3); vec4 g = pintar(pos, nn, 11.0, 1.4);
		float o = pos.x * 1.1 + pos.z * 2.6 + 1.3 * sin(pos.x * .45 + pos.z * .21) + .8 * sin(pos.z * .9 - pos.x * .35); float onda = .5 + .5 * sin(o * 2.2); onda = pow(onda, 1.6);
		c = COLOR.rgb * vec3(.80, .78, .66) * (.86 + .20 * onda) * (1.0 + .10 * largo.r + .07 * largo.b) * mix(vec3(1.0), clamp(t.rgb / .352, vec3(.6), vec3(1.4)), .35) * mix(.9, 1.1, g.a); h = onda * 1.6 + g.a * .3;
		c = mix(c, vec3(.17, .21, .09), smoothstep(.5, 1.5, largo.g) * .35);
	} else {
		c = pigmento(COLOR.rgb, tipo, pos, nn, UV, d, h);
	}
	NORMAL = relevo(VERTEX, NORMAL, h, .010 * (1.0 - smoothstep(8.0, 30.0, d)));
	vec2 s = mundo.xz + mundo.y * vec2(.24, .16); rede = cela(s * .34 + TIME * vec2(.07, -.05), TIME * .9) * .7 + cela(s * .61 + TIME * vec2(-.05, .07) + 3.7, TIME * 1.2) * .45;
	// a agua come primeiro o vermelho
	ALBEDO = c * mix(vec3(1.0), vec3(exp(-d * .045), exp(-d * .012), exp(-d * .006)), .75); ROUGHNESS = .95; AO = clamp(.6 + h * .6, .5, 1.0); AO_LIGHT_AFFECT = .4;
}
void light() {
	float r = LIGHT_IS_DIRECTIONAL ? (.62 + 1.15 * rede * brilho_sol) : 1.0;
	DIFFUSE_LIGHT += luz_porto(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, LIGHT_IS_DIRECTIONAL, 0.0) * r;
}
