shader_type spatial;
render_mode cull_disabled, specular_disabled, world_vertex_coords;

// UV.y mede a distância à raiz, COLOR.a a flexibilidade em relação ao caule.
varying vec3 rumo;
varying float rajada;
varying float altura;

void vertex() {
	vec3 p = VERTEX;
	float marola = sin(dot(p.xz, vec2(0.91, 0.53)) - TIME * 1.94);
	float vento = sin(dot(p.xz, vec2(1.38, -0.74)) - TIME * 2.71 + marola);
	rajada = smoothstep(-0.15, 0.88, 0.5 * (marola + vento));
	float vibra = sin(dot(p, vec3(5.83, 4.26, 3.13)) - TIME * 5.34);
	float balanco = 0.015 * vibra + 0.025 * marola + 0.108 * rajada;
	VERTEX += vec3(balanco, -0.034 * rajada, 0.37 * balanco) * COLOR.a;
	rumo = NORMAL;
	float s = sin(dot(MODEL_MATRIX[3].xz,vec2(4.671,2.77)));
	COLOR.rgb *= vec3(1.07 + 0.24*s, 1.1 + 0.12*s, 1.05 - 0.2*s);
	altura = UV.y;
}

void fragment() {
	float nervura = 1.0 - smoothstep(0.02, 0.12 + fwidth(UV.x), abs(UV.x));
	float brilho = smoothstep(0.46, 1.0, UV.y);
	ALBEDO = COLOR.rgb * (0.955 + 0.095 * nervura + 0.10 * brilho * rajada);
	NORMAL = normalize((VIEW_MATRIX * vec4(rumo, 0.0)).xyz);
	ROUGHNESS = 1.0;
}

void light() {
	float sol = dot(NORMAL, LIGHT);
	float claro = smoothstep(-0.18, 0.33, sol);
	float verso = max(0.0, -dot(VIEW, LIGHT));
	float fino = verso * verso * smoothstep(0.32, 1.0, altura);
	DIFFUSE_LIGHT += (0.23 + claro * (0.51 + 0.16 * sol) + fino * 0.22) * ATTENUATION * LIGHT_COLOR / PI;
}

