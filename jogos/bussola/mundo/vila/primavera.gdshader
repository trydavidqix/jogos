shader_type spatial;
render_mode cull_disabled, specular_disabled, world_vertex_coords;

uniform sampler2D petalas : source_color, filter_linear_mipmap, repeat_disable;
varying vec3 rumo;
varying vec3 tinta;
varying float fase;

void vertex() {
	vec3 p = VERTEX;
	float marola = sin(dot(p.xz, vec2(0.91, 0.53)) - TIME * 1.94);
	float vento = sin(dot(p.xz, vec2(1.38, -0.74)) - TIME * 2.71 + marola);
	float rajada = smoothstep(-0.15, 0.88, 0.5 * (marola + vento));
	float vibra = sin(dot(p, vec3(5.83, 4.26, 3.13)) - TIME * 5.34);
	float balanco = 0.011 * vibra + 0.017 * marola + 0.061 * rajada;
	VERTEX += vec3(balanco, -0.012 * rajada, 0.37 * balanco) * COLOR.a;
	rumo = NORMAL;
	fase = sin(dot(MODEL_MATRIX[3].xyz, vec3(3.43, 2.71, 4.12)));
	float pincel = sin(dot(p,vec3(9.7,14.2,-4.31)))*cos(dot(p,vec3(3.74,7.37,12.05)));
	float interno = smoothstep(.08,.84,COLOR.a + .18*pincel + .085*fase);
	tinta = mix(vec3(0.018,0.051,0.026),vec3(0.206,0.376,0.037),interno);
	tinta *= vec3(1.+.32*fase,1.+.19*pincel,1.-.24*fase);
}

void fragment() {
	vec4 flor = texture(petalas,UV);
	if (flor.a < 0.34) discard;
	vec3 c = tinta * (.69 + .77 * flor.g);
	if (UV.x > 0.5) {
		float tom = smoothstep(0.12,0.58,max(flor.b,flor.r));
		vec3 petala = mix(vec3(0.75,0.047,0.147),vec3(0.99,0.57,0.28),smoothstep(0.34,0.93,fase));
		if (flor.g > flor.r && flor.g > flor.b) petala = tinta;
		c = petala * (0.41 + 0.74 * tom);
		if (flor.g > flor.b && flor.r > flor.g) c = vec3(0.96,0.59,0.085);
	}
	ALBEDO = c;
	NORMAL = normalize((VIEW_MATRIX * vec4(rumo, 0.0)).xyz);
	ROUGHNESS = 1.0;
}
void light() {
	float sol = dot(NORMAL, LIGHT);
	float claro = smoothstep(-0.19, 0.28, sol);
	float verso = max(0.0, -dot(VIEW, LIGHT));
	float fino = verso * verso;
	DIFFUSE_LIGHT += (0.19 + claro * (0.55 + 0.20 * sol) + fino * 0.20) * ATTENUATION * LIGHT_COLOR / PI;
}
