shader_type spatial;
render_mode blend_add, depth_draw_never, cull_disabled, unshaded, fog_disabled;

// Feixe aditivo suave do farol: desvanece nas bordas e com a distancia, sem aresta dura.
uniform vec3 cor_feixe : source_color = vec3(1.0, 0.87, 0.56);
uniform float intensidade : hint_range(0.0, 2.0) = 0.36;
uniform float suavidade_borda : hint_range(0.5, 6.0) = 2.8;
uniform float decaimento_dist : hint_range(0.5, 4.0) = 1.65;

varying float dist_u;

void vertex() {
	dist_u = clamp(UV.y, 0.0, 1.0);
}

void fragment() {
	vec3 n = normalize(FRONT_FACING ? NORMAL : -NORMAL);
	vec3 v = normalize(VIEW);
	float borda = clamp(abs(dot(n, v)), 0.0, 1.0);
	float silhueta = pow(borda, suavidade_borda);
	float inicio = smoothstep(0.0, 0.07, dist_u);
	float fim = pow(max(0.0, 1.0 - dist_u), decaimento_dist);
	float alfa = silhueta * inicio * fim * intensidade;
	ALBEDO = cor_feixe * alfa;
	ALPHA = clamp(alfa, 0.0, 1.0);
}
