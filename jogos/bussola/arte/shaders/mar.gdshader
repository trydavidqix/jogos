shader_type spatial;
render_mode specular_disabled, cull_disabled;
#include "ruido.gdshaderinc"
uniform sampler2D fundo : hint_screen_texture, filter_linear_mipmap;
uniform sampler2D prof : hint_depth_texture, filter_nearest;
uniform vec3 raso : source_color = vec3(0.36, 0.86, 0.80);
uniform vec3 medio : source_color = vec3(0.10, 0.60, 0.72);
uniform vec3 fundo_mar : source_color = vec3(0.05, 0.32, 0.56);
uniform sampler2D relevo : filter_linear, repeat_disable; // altura do chao, para a espuma nao pintar quem esta na agua
uniform float lado = 220.0;
varying vec3 mundo;
void vertex() {
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	VERTEX.y += 0.10 * sin(mundo.x * 0.25 + TIME * 0.9) + 0.07 * sin(mundo.z * 0.4 - TIME * 1.2);
	mundo.y = (MODEL_MATRIX * vec4(VERTEX, 1.0)).y;
}
void fragment() {
	float z = texture(prof, SCREEN_UV).r;
	vec4 w = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, z, 1.0); w.xyz /= w.w;
	vec3 chao = (INV_VIEW_MATRIX * vec4(w.xyz, 1.0)).xyz;
	float d = max(0.0, mundo.y - chao.y), longe = length(VERTEX);
	vec2 t = vec2(ruido(mundo.xz * 0.6 + TIME * 0.3), ruido(mundo.xz * 0.6 + 9.0 - TIME * 0.25)) - 0.5;
	vec3 ver = texture(fundo, SCREEN_UV + t * 0.02 * clamp(d, 0.0, 1.0)).rgb;
	vec3 c = mix(raso, medio, smoothstep(0.4, 3.0, d)); c = mix(c, fundo_mar, smoothstep(2.5, 11.0, d));
	c = mix(ver * mix(vec3(1.0), raso, 0.45), c, smoothstep(0.0, 1.5, d) * 0.86);
	// espuma da borda e duas faixas que vêm e vão
	float n = fbm(mundo.xz * 0.8 + TIME * 0.12), dc = max(0.0, mundo.y - texture(relevo, mundo.xz / lado + 0.5).r), onda = dc + (n - 0.5) * 0.35;
	float esp = 1.0 - smoothstep(0.10, 0.14, onda);
	esp = max(esp, 0.7 * (1.0 - smoothstep(0.012, 0.03, d))); // risco fino a volta do que toca na agua
	float f = fract(dc * 0.85 + TIME * 0.16 + (n - 0.5) * 0.5);
	esp = max(esp, smoothstep(0.90, 0.92, f) * (1.0 - smoothstep(0.96, 0.98, f)) * (1.0 - smoothstep(0.7, 2.0, dc)) * smoothstep(0.35, 0.5, n));
	// riscos de luz no mar aberto
	float cr = ruido(mundo.xz * vec2(0.28, 1.1) + vec2(TIME * 0.35, TIME * 0.1)) * ruido(mundo.xz * vec2(0.5, 1.9) - TIME * 0.22);
	c += vec3(0.20, 0.24, 0.22) * smoothstep(0.50, 0.56, cr) * smoothstep(0.8, 4.0, d) * (1.0 - smoothstep(60.0, 220.0, longe));
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	c = mix(c, vec3(0.62, 0.84, 0.95), fres * 0.55);
	ALBEDO = vec3(0.0); EMISSION = mix(c, vec3(1.0, 1.0, 0.97), esp * 0.92); ROUGHNESS = 1.0;
}
void light() { DIFFUSE_LIGHT += vec3(0.0); }
