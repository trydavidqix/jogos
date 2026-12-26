shader_type spatial;
// Pintura projetada de lado e de frente; o corpo ondula da cabeca para a cauda.
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform sampler2D lado : source_color, filter_linear_mipmap, repeat_disable;
uniform vec3 minimo; uniform vec3 maximo;
uniform float fase = 0.0; uniform float forca = .5; uniform float curva = 0.0; uniform float olho_z = -.3;
uniform float piscar : hint_range(0.0, 1.0) = 0.0;
varying vec3 p; varying vec3 n;
// -Z e a frente do peixe
void vertex() {
	p = VERTEX; n = NORMAL;
	float t = clamp((VERTEX.z - minimo.z) / (maximo.z - minimo.z), 0.0, 1.0); float k = pow(max(t - .18, 0.0) / .82, 1.6);
	float a = sin(fase - t * 3.4) * (.05 + .16 * forca) * k + curva * k * .35;
	VERTEX.x += a * (maximo.z - minimo.z) * .55; float giro = a * 1.6; NORMAL.xz = mat2(vec2(cos(giro), -sin(giro)), vec2(sin(giro), cos(giro))) * NORMAL.xz;
	// barbatanas do peito abanam de leve
	float asa = smoothstep(.24, .5, abs(VERTEX.x) / max(maximo.x, .001) - .3) * (1.0 - smoothstep(.3, .75, t)); VERTEX.y += asa * sin(fase * .7) * .035 * (1.2 - .5 * forca);
}
void fragment() {
	vec3 q = (p - minimo) / (maximo - minimo);
	vec4 a = texture(lado, vec2(q.z, 1.0 - q.y));
	// de frente a pintura de lado esticava: ali usa a cor media, sem riscos
	float reto = smoothstep(.72, .93, -normalize(n).z) * smoothstep(.30, .16, q.z); vec3 c = mix(a.rgb, textureLod(lado, vec2(max(q.z, .075), 1.0 - q.y), 4.5).rgb, reto);
	ALBEDO = c; ROUGHNESS = .55; SPECULAR = .35; RIM = .25; RIM_TINT = .6;
	if (!FRONT_FACING) NORMAL = -NORMAL;
}
