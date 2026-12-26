// Luz do jogo inteiro: dois tons com borda macia, sombra azulada (vem do ambiente) e contorno de luz.
uniform float corte : hint_range(-1.0, 1.0) = 0.08;
uniform float macio : hint_range(0.001, 0.6) = 0.07;
uniform float borda : hint_range(0.0, 2.0) = 0.35;

vec3 luz_toon(vec3 n, vec3 l, vec3 v, float at, vec3 cor, float forca_borda) {
	float ndl = dot(n, l);
	float claro = smoothstep(corte - macio, corte + macio, ndl) * smoothstep(0.15, 0.55, at);
	float meio = smoothstep(0.45, 0.75, ndl) * 0.16;
	float r = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.5);
	r = smoothstep(0.35, 0.6, r) * smoothstep(-0.2, 0.5, ndl) * at * forca_borda;
	return (claro * (0.86 + meio) + r) * cor / PI;
}
