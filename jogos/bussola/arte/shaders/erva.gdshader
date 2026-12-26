shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "toon.gdshaderinc"
#include "ruido.gdshaderinc"
uniform vec3 erva : source_color = vec3(0.36, 0.56, 0.17);
uniform vec3 erva2 : source_color = vec3(0.56, 0.68, 0.24);
varying vec3 base; varying float brilho;
void vertex() {
	vec3 p = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz, raiz = MODEL_MATRIX[3].xyz;
	float h = 1.0 - UV.y;
	// rajadas que correm pelo campo
	float raj = fbm(raiz.xz * 0.07 - TIME * vec2(0.42, 0.16));
	float v = smoothstep(0.38, 0.72, raj);
	p.xz += vec2(0.9, 0.35) * h * h * (v * 0.42 + 0.05 * sin(TIME * 3.0 + raiz.x * 2.0 + raiz.z));
	p.y -= h * h * v * 0.12;
	VERTEX = (inverse(MODEL_MATRIX) * vec4(p, 1.0)).xyz;
	NORMAL = normalize(inverse(mat3(MODEL_MATRIX)) * vec3(0.0, 1.0, 0.0));
	float largo = fbm(raiz.xz * 0.045);
	base = mix(erva, erva2, smoothstep(0.35, 0.65, largo));
	brilho = v * h;
}
void fragment() {
	float h = 1.0 - UV.y;
	ALBEDO = mix(base * 0.80, base * 1.22 + vec3(0.03, 0.03, 0.0), h) + vec3(0.17, 0.17, 0.06) * smoothstep(0.25, 0.9, brilho);
	NORMAL = normalize((VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz); ROUGHNESS = 1.0;
}
void light() { DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, 0.0); }
