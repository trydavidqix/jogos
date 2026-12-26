shader_type spatial;
render_mode blend_add, depth_draw_never, cull_disabled, unshaded, fog_disabled;

// Cone de luar azul-frio bem visivel com poeira flutuante para o interior do farol.
uniform vec3 cor_luar : source_color = vec3(0.54, 0.76, 1.0);
uniform float intensidade : hint_range(0.0, 2.0) = 0.42;
uniform float suavidade_borda : hint_range(0.5, 6.0) = 2.0;

varying float dist_u;
varying vec3 pos_local;

float hash3(vec3 p) {
	vec3 q = fract(p * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

void vertex() {
	dist_u = clamp(UV.y, 0.0, 1.0);
	pos_local = VERTEX;
}

void fragment() {
	vec3 n = normalize(FRONT_FACING ? NORMAL : -NORMAL);
	vec3 v = normalize(VIEW);
	float borda = clamp(abs(dot(n, v)), 0.0, 1.0);
	float silhueta = pow(borda, suavidade_borda);
	float inicio = smoothstep(0.0, 0.05, dist_u);
	float fim = pow(max(0.0, 1.0 - dist_u), 0.95);

	// Poeira luminosa flutuando devagar dentro do raio de luar.
	vec3 p_po = pos_local * 3.8 + vec3(sin(TIME * 0.22) * 0.15, TIME * 0.12, cos(TIME * 0.19) * 0.15);
	vec3 cel = floor(p_po);
	vec3 f_po = fract(p_po) - 0.5;
	float h = hash3(cel);
	float ponto = 1.0 - smoothstep(0.06, 0.22, length(f_po));
	float grao = step(0.84, h) * ponto * (0.55 + 0.45 * sin(TIME * 2.1 + h * 50.0));

	float raio_luz = 0.85 + 0.15 * sin(pos_local.x * 2.4 + pos_local.y * 1.1);
	float alfa = silhueta * inicio * fim * intensidade * (raio_luz + grao * 2.2);

	// Em blend_add, nao multiplicar ALBEDO e ALPHA juntos duas vezes.
	ALBEDO = cor_luar * (1.0 + grao * 0.85);
	ALPHA = clamp(alfa, 0.0, 0.85);
}
