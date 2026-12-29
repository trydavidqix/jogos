shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "vento.gdshaderinc"
uniform sampler2D pincel : filter_linear_mipmap, repeat_disable;
varying float passagem;
varying vec3 normal_copa;
void vertex(){
	vec3 q = (MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	vec3 ar = vento_em(q.xz);
	float lateral = sin(dot(q,vec3(5.,3.,1.))+brisa.w*6.7);
	float peso = COLOR.a*COLOR.a;
	vec2 d = ar.xy*peso*(.23+.085*lateral*rajada.z);
	q.xz += d;
	q.y += (.041*lateral*rajada.z-.095)*length(ar.xy)*peso;
	VERTEX = (inverse(MODEL_MATRIX)*vec4(q,1.)).xyz;
	normal_copa = normalize(MODELVIEW_NORMAL_MATRIX*NORMAL);
	passagem = ar.z;
}
void fragment(){
	vec4 folha = texture(pincel,UV);
	ALPHA = folha.a;
	ALPHA_SCISSOR_THRESHOLD = .38;
	NORMAL = normalize(normal_copa);
	vec3 cor = COLOR.rgb*folha.rgb*1.22;
	ALBEDO = cor*(1.+.135*passagem);
	ROUGHNESS=1.;
}
void light(){
	float nl = dot(NORMAL,LIGHT);
	float translucida = pow(max(dot(-VIEW,LIGHT),0.),3.);
	float volume = .215+.45*smoothstep(-.32,.42,nl)+.35*max(nl,0.);
	vec3 fio = vec3(1.18,.92,.35)*translucida*(.53+.42*max(-nl,0.));
	DIFFUSE_LIGHT += (volume+fio)*ATTENUATION*LIGHT_COLOR/PI;
}
