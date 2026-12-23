shader_type spatial;
render_mode cull_disabled, shadows_disabled;

uniform vec3 raso : source_color = vec3(0.32, 0.82, 0.80);
uniform vec3 fundo : source_color = vec3(0.07, 0.36, 0.56);
uniform sampler2D profundidade : hint_default_black, filter_linear;
varying vec3 mundo;

void vertex() {
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float r = texture(profundidade, mundo.xz / 320.0 + 0.5).r;
	float t = TIME * 0.6;
	float o = sin(mundo.x * 0.9 + t) * sin(mundo.z * 1.1 - t * 0.8) + sin((mundo.x + mundo.z) * 0.45 + t * 1.3) * 0.6;
	float espuma = smoothstep(0.80, 0.94, r + o * 0.035);
	float brilho = smoothstep(1.25, 1.5, o) * 0.22;
	ALBEDO = mix(mix(fundo, raso, smoothstep(0.1, 0.9, r)), vec3(1.0), clamp(espuma * 0.8 + brilho, 0.0, 1.0));
	ROUGHNESS = 0.3;
	SPECULAR = 0.35;
	NORMAL = normalize(NORMAL + vec3(cos(mundo.x * 0.9 + t), cos(mundo.z * 1.1 - t), 0.0) * 0.05);
}
