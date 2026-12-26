shader_type canvas_item;
// Pergaminho gasto numa moldura de madeira, com uma rosa dos ventos quase apagada.
uniform vec2 medida = vec2(1360., 780.);
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float m(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * r(p); p = p * 2.07 + vec2(13.1, 7.7); a *= .5; } return v; }
float caixa(vec2 p, vec2 b, float q) { vec2 d = abs(p) - b + q; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - q; }
void fragment() {
	vec2 p = (UV - .5) * medida; vec2 b = medida * .5;
	float fora = caixa(p, b - 6., 26.); float dentro = caixa(p, b - 44., 6.) + (m(p * .021) - .5) * 34. + (r(p * .16) - .5) * 7.;
	bool deitada = b.y - abs(p.y) < b.x - abs(p.x); vec2 v = deitada ? p : p.yx;
	float veio = m(vec2(v.x * .008, v.y * .11) + m(v * .01) * 1.6); vec3 pau = mix(vec3(.16, .08, .045), vec3(.43, .245, .13), veio) * mix(1.15, .55, smoothstep(-40., 0., fora)); pau *= mix(.45, 1., smoothstep(0., 26., dentro));
	float n = m(p * .006 + 4.); vec3 papel = mix(vec3(.80, .655, .43), vec3(.955, .865, .665), smoothstep(.22, .72, n)); papel *= .93 + .12 * r(vec2(p.x * .35, p.y * .05));
	papel = mix(papel, vec3(.50, .31, .16), smoothstep(-70., 2., dentro) * .72); papel *= mix(1., .82, smoothstep(.56, .74, m(p * .013 + 31.)));
	vec2 c = p - vec2(b.x - 205., -b.y + 168.) ; float d = length(c), a = atan(c.y, c.x); float raio = 34. + 40. * pow(abs(cos(a * 2.)), 18.) + 14. * pow(abs(sin(a * 2.)), 18.);
	float rosa = max(smoothstep(1.6, .0, abs(d - 52.)), smoothstep(1., -1., d - raio) * (.35 + .65 * step(0., sin(a * 8.)))) * step(d, 84.); papel = mix(papel, vec3(.46, .29, .16), rosa * .0);
	vec3 cor = mix(papel, pau, smoothstep(-1., 1., dentro)); COLOR = vec4(cor, smoothstep(1., -1., fora));
}
