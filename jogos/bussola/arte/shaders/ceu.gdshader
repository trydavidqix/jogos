shader_type sky;
#include "ruido.gdshaderinc"
uniform vec3 alto : source_color = vec3(0.17, 0.47, 0.83);
uniform vec3 baixo : source_color = vec3(0.70, 0.89, 0.96);
void sky() {
	float h = clamp(EYEDIR.y, 0.0, 1.0);
	vec3 c = mix(baixo, alto, pow(h, 0.55));
	float s = max(dot(EYEDIR, LIGHT0_DIRECTION), 0.0);
	c += vec3(1.0, 0.86, 0.6) * (pow(s, 12.0) * 0.16 + smoothstep(0.9993, 0.9996, s) * 2.0);
	// nuvens fofas pintadas: montes de bolas, luz por cima e base azulada
	float a = atan(EYEDIR.x, -EYEDIR.z);
	for (int k = 0; k < 2; k++) {
		float fk = float(k), voltas = 22.0 - fk * 9.0, esc = voltas * 2.6 / TAU, base = 0.045 + fk * 0.17, x = a * esc + TIME * (0.006 + fk * 0.004);
		float y = (h - base) * esc, monte = 0.0, sombra = 0.0;
		for (int i = -2; i <= 2; i++) for (int j = 0; j < 5; j++) {
			float cr = floor(x / 2.6) + float(i), ce = mod(cr, voltas) + fk * 50.0, fj = float(j), tem = step(0.42 + fk * 0.12, acaso(vec2(ce, 3.0 + fk)));
			float r = tem * (0.30 + 0.55 * acaso(vec2(ce, 10.0 + fj))) * (1.0 - abs(fj - 2.0) * 0.2);
			vec2 o = vec2((cr + 0.5) * 2.6 + (fj - 2.0) * 0.52 + acaso(vec2(ce, 20.0 + fj)) * 0.3, r * 0.45 + 0.35 * acaso(vec2(ce, 30.0 + fj)) * (2.0 - abs(fj - 2.0)) * 0.6);
			vec2 q = (vec2(x, y) - o) / max(r, 0.001) + (vec2(fbm(vec2(x, y) * 3.0), fbm(vec2(x, y) * 3.0 + 31.0)) - 0.5) * 0.55;
			float m = tem * (1.0 - smoothstep(0.90, 1.0, length(q))); monte = max(monte, m); sombra = max(sombra, m * smoothstep(-0.55, 0.35, q.y + q.x * 0.25));
		}
		monte *= smoothstep(-0.02, 0.10, y + (fbm(vec2(x * 2.0, 1.0)) - 0.5) * 0.2);
		c = mix(c, mix(vec3(0.74, 0.86, 0.95), vec3(1.0, 0.995, 0.96), sombra), monte * (0.96 - fk * 0.3));
	}
	COLOR = c;
}
