shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "toon.gdshaderinc"
#include "ruido.gdshaderinc"
uniform vec3 escura : source_color = vec3(0.20, 0.42, 0.16);
uniform vec3 clara : source_color = vec3(0.50, 0.68, 0.22);
varying float alto; varying vec3 no;
void vertex() {
	vec3 r = MODEL_MATRIX[3].xyz; alto = COLOR.r; no = NORMAL;
	VERTEX += NORMAL * 0.05 * sin(TIME * 1.7 + VERTEX.x * 2.0 + r.x) + vec3(0.06, 0.0, 0.03) * sin(TIME * 0.9 + r.z + VERTEX.y);
}
void fragment() {
	// cada cartão é um tufo de folhas: quatro elipses
	vec2 u = UV * 2.0 - 1.0; float d = 1.0;
	for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566 + COLOR.g * 6.28; vec2 q = mat2(vec2(cos(a), -sin(a)), vec2(sin(a), cos(a))) * u; q.x -= 0.50; d = min(d, length(q / vec2(0.47, 0.15 - 0.08 * q.x))); }
	if (d > 1.0) discard;
	ALBEDO = mix(escura, clara, clamp(alto + (COLOR.g - 0.5) * 0.35, 0.0, 1.0));
	NORMAL = normalize((VIEW_MATRIX * MODEL_MATRIX * vec4(no, 0.0)).xyz); ROUGHNESS = 1.0;
}
void light() { DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, 0.0) + 0.12 * ATTENUATION * LIGHT_COLOR / PI; }
