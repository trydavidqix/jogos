shader_type spatial;
render_mode cull_back, specular_disabled;
#include "toon.gdshaderinc"
uniform vec3 cor : source_color = vec3(0.8);
uniform sampler2D mapa : source_color, hint_default_white;
uniform float usa_vertice = 0.0;

void fragment() {
	ALBEDO = cor * texture(mapa, UV).rgb * mix(vec3(1.0), COLOR.rgb, usa_vertice);
	ROUGHNESS = 1.0;
}
void light() {
	DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, borda);
}
