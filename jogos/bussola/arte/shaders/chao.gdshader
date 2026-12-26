shader_type spatial;
render_mode specular_disabled;
#include "toon.gdshaderinc"
#include "ruido.gdshaderinc"
uniform vec3 erva : source_color = vec3(0.36, 0.56, 0.17);
uniform vec3 erva2 : source_color = vec3(0.56, 0.68, 0.24);
uniform vec3 areia : source_color = vec3(0.93, 0.83, 0.62);
uniform vec3 molhada : source_color = vec3(0.70, 0.57, 0.40);
uniform vec3 rocha : source_color = vec3(0.60, 0.55, 0.49);
uniform vec3 rocha2 : source_color = vec3(0.42, 0.40, 0.41);
varying vec3 mundo;
varying vec3 nm;
void vertex() { mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; nm = normalize(MODEL_NORMAL_MATRIX * NORMAL); }
void fragment() {
	vec3 n = normalize(nm);
	float pin = fbm(mundo.xz * 0.35), largo = fbm(mundo.xz * 0.045);
	vec3 g = mix(erva, erva2, smoothstep(0.35, 0.65, largo));
	g *= 0.93 + 0.14 * smoothstep(0.45, 0.55, pin);
	vec3 a = mix(molhada, areia, smoothstep(0.12, 0.42, mundo.y + (pin - 0.5) * 0.18));
	a *= 0.96 + 0.07 * smoothstep(0.48, 0.52, ruido(mundo.xz * vec2(0.7, 2.6)));
	vec3 c = mix(a, g, smoothstep(1.55, 1.75, mundo.y + (pin - 0.5) * 1.3));
	// pinceladas na rocha: camadas deitadas, tortas e com manchas
	vec3 pn = pow(abs(n), vec3(4.0)); pn /= pn.x + pn.y + pn.z;
	float lasca = fbm(mundo.zy * vec2(0.55, 0.28)) * pn.x + fbm(mundo.xy * vec2(0.55, 0.28)) * pn.z + pin * pn.y;
	float cam = ruido(vec2(lasca * 3.0, mundo.y * 0.75 + lasca * 1.6)) * 0.45 + lasca * 0.6;
	vec3 r = mix(rocha2, rocha, smoothstep(0.42, 0.50, cam));
	r = mix(r, rocha * 1.16, smoothstep(0.60, 0.64, cam));
	c = mix(r, c, smoothstep(0.66, 0.74, n.y + (pin - 0.5) * 0.12));
	ALBEDO = c; ROUGHNESS = 1.0;
}
void light() { DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, 0.0); }
