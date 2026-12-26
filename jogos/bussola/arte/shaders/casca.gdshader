shader_type spatial;
render_mode specular_disabled;
#include "toon.gdshaderinc"
#include "ruido.gdshaderinc"
uniform vec3 cor : source_color = vec3(0.52, 0.38, 0.27);
uniform vec2 risco = vec2(2.2, 0.35);
void fragment() {
	float n = fbm(UV * risco + 3.0);
	ALBEDO = cor * mix(0.78, 1.12, smoothstep(0.44, 0.56, n)); ROUGHNESS = 1.0;
}
void light() { DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, borda); }
