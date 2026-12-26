shader_type spatial;
render_mode specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"

uniform float nadar = 0.11;
uniform vec3 cor_agua_funda = vec3(0.014, 0.145, 0.235);

void vertex() {
	// INSTANCE_CUSTOM.r = fase individual, INSTANCE_CUSTOM.g = impulso de susto (0..1).
	float u = VERTEX.x + 0.5;
	float vel = 7.4 + INSTANCE_CUSTOM.g * 8.5;
	float amp = nadar * (1.0 + INSTANCE_CUSTOM.g * 0.85);
	float fase = TIME * vel + INSTANCE_CUSTOM.r - u * 5.2;
	float d = u - 0.28;
	VERTEX.z += amp * (0.028 + d * d * 0.38) * sin(fase);
	NORMAL.x -= NORMAL.z * amp * (0.76 * d * sin(fase) - 5.2 * (0.028 + 0.38 * d * d) * cos(fase));
}

void fragment() {
	float dist = length(VERTEX);
	float azul = smoothstep(12.0, 56.0, dist);
	vec3 cor = mix(COLOR.rgb * 0.92, cor_agua_funda, azul * 0.55);
	float brilho = pow(1.0 - clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0), 2.5);
	ALBEDO = cor;
	EMISSION = COLOR.rgb * (0.12 + 0.20 * brilho) * (1.0 - azul * 0.75);
}

void light() {
	DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, 0.23);
}
