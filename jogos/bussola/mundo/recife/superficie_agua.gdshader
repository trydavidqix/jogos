shader_type spatial;
render_mode cull_back, blend_mix, unshaded, depth_draw_never;

uniform vec3 direcao_sol = vec3(-0.32, 0.88, 0.35);
uniform float altura_onda = 0.14;

varying vec3 mundo;
varying vec3 norm_onda;

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float w1 = sin(wp.x * 0.34 + TIME * 1.25) * cos(wp.z * 0.29 - TIME * 0.95);
	float w2 = sin((wp.x * 0.58 - wp.z * 0.46) + TIME * 1.85);
	float h = (w1 * 0.65 + w2 * 0.35) * altura_onda;
	VERTEX.y += h;
	float dx = (0.34 * cos(wp.x * 0.34 + TIME * 1.25) * cos(wp.z * 0.29 - TIME * 0.95)
		+ 0.58 * 0.35 * cos((wp.x * 0.58 - wp.z * 0.46) + TIME * 1.85)) * altura_onda;
	float dz = (-0.29 * sin(wp.x * 0.34 + TIME * 1.25) * sin(wp.z * 0.29 - TIME * 0.95)
		- 0.46 * 0.35 * cos((wp.x * 0.58 - wp.z * 0.46) + TIME * 1.85)) * altura_onda;
	// Normal aponta para baixo (-Y), vista debaixo de agua.
	norm_onda = normalize(vec3(dx * 1.8, -1.0, dz * 1.8));
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	// Ondulacao fina na superficie vista de baixo.
	vec2 p = mundo.xz;
	float r1 = sin(p.x * 1.45 + TIME * 1.9 + sin(p.y * 1.15 - TIME * 1.3));
	float r2 = cos(p.y * 1.85 - TIME * 2.1 + cos(p.x * 1.32 + TIME * 1.5));
	vec3 n_mundo = normalize(norm_onda + vec3(r1 * 0.14, 0.0, r2 * 0.14));

	vec3 cam_mundo = (INV_VIEW_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	vec3 para_cam = normalize(cam_mundo - mundo);
	float cos_ang = clamp(dot(n_mundo, para_cam), 0.0, 1.0);

	// Janela de Snell: ceu luminoso acima, reflexo interno azul-esverdeado nos angulos rasos.
	float janela = smoothstep(0.36, 0.72, cos_ang);
	vec3 cor_reflexo = vec3(0.022, 0.195, 0.290);
	vec3 cor_ceu = vec3(0.38, 0.88, 0.92);
	vec3 cor = mix(cor_reflexo, cor_ceu, janela);

	// Brilho do sol atravessando as ondas.
	vec3 sol = normalize(direcao_sol);
	float disco = pow(clamp(dot(-para_cam, sol), 0.0, 1.0), 18.0);
	float halo = pow(clamp(dot(-para_cam, sol), 0.0, 1.0), 4.0);
	cor += vec3(0.95, 0.96, 0.78) * (disco * 1.4 + halo * 0.35) * (0.45 + 0.55 * janela);

	// Cristas brilhantes de luz nas ondas.
	float crista = smoothstep(0.55, 0.96, 0.5 + 0.5 * (r1 * 0.55 + r2 * 0.45));
	cor += vec3(0.28, 0.72, 0.76) * crista * (0.28 + 0.35 * janela);

	// Desvanece suavemente nas bordas da bacia (90 x 70 m).
	float borda = length((mundo - MODEL_MATRIX[3].xyz).xz / vec2(46.0, 36.0));
	float vis = 1.0 - smoothstep(0.98, 1.2, borda);

	ALBEDO = cor;
	ALPHA = clamp((0.76 + 0.18 * janela) * vis, 0.0, 0.94);
}
