shader_type spatial;
render_mode cull_disabled, specular_disabled;
uniform sampler2D mapa : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
varying float pos;
void vertex() {
	pos = VERTEX.y;
}
void fragment() {
	vec3 fibra = texture(mapa,UV).rgb;
	vec3 c = fibra * (1.-.24*(1.-COLOR.r));
	ALBEDO = c * mix(vec3(.8,.85,.7),vec3(.92,.97,.99), smoothstep(.4,2.,pos));
	ROUGHNESS = 1.;
}
void light() {
	float nl = dot(NORMAL,LIGHT);
	float faixa = smoothstep(-.075,.27,nl);
	float fio = pow(1.-clamp(dot(NORMAL,VIEW),0.,1.),4.) * smoothstep(-.48,.35,nl);
	DIFFUSE_LIGHT += (.06+.62*faixa+.27*max(nl,0.)+.19*fio)*ATTENUATION*LIGHT_COLOR/PI;
}