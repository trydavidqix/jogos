shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "toon.gdshaderinc"
uniform vec3 escura : source_color = vec3(0.24, 0.47, 0.18);
uniform vec3 clara : source_color = vec3(0.62, 0.74, 0.28);
void vertex() { VERTEX += vec3(0.10, 0.05, 0.06) * UV.x * UV.x * sin(TIME * 1.3 + MODEL_MATRIX[3].x + COLOR.r * 6.0); }
void fragment() {
	// UV.x corre pela nervura, UV.y vai de -1 a 1 para os lados
	float l = abs(UV.y), t = fract((UV.x - l * 0.13) * 20.0), forma = pow(sin(PI * clamp(UV.x * 0.90 + 0.09, 0.0, 1.0)), 0.6);
	if (l > 0.05 && (l > forma || abs(t - 0.5) > 0.44 * (1.0 - 0.75 * pow(l / forma, 2.0)))) discard;
	ALBEDO = mix(escura, clara, clamp(UV.x * 0.55 + l * 0.35, 0.0, 1.0)); if (l < 0.05) ALBEDO = clara * 1.05;
	ROUGHNESS = 1.0;
}
void light() { DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, 0.0) + 0.10 * ATTENUATION * LIGHT_COLOR / PI; }
