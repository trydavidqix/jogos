shader_type spatial;
render_mode cull_back, specular_disabled;
// Personagens: cor pintada, luz em degraus e palpebra desenhada sobre o olho (UV2 = posicao dentro do olho).
#include "toon.gdshaderinc"
uniform sampler2D mapa : source_color, filter_linear_mipmap_anisotropic;
uniform vec3 palpebra : source_color = vec3(0.9, 0.6, 0.45);
uniform float piscar : hint_range(0.0, 1.0) = 0.0;

void fragment() {
	vec3 c = texture(mapa, UV).rgb;
	vec2 o = UV2;
	float dentro = 1.0 - smoothstep(1.0, 1.08, length(o));
	float linha = mix(1.15, -0.55 + 0.35 * o.x * o.x, piscar);
	float f = fwidth(o.y) + 0.02;
	float tapa = smoothstep(linha - f, linha + f, o.y) * dentro * step(0.01, piscar);
	float risco = (1.0 - smoothstep(0.05, 0.05 + f * 1.5, abs(o.y - linha))) * dentro * step(0.01, piscar);
	c = mix(c, palpebra, tapa);
	ALBEDO = mix(c, palpebra * 0.28, risco);
	ROUGHNESS = 1.0;
}
void light() {
	DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, borda);
}
