shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "vento.gdshaderinc"
uniform float flexao = .29;
uniform float ate = 40.;
varying vec3 normal_folha;
varying float luz;
varying vec3 local_folha;
void vertex(){
	local_folha=VERTEX;
	vec3 pe=MODEL_MATRIX[3].xyz;
	vec3 ar=vento_em(pe.xz);
	float t=clamp(VERTEX.y,0.,1.4);
	float peso=t*t*flexao;
	vec3 q=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	float d=distance(CAMERA_POSITION_WORLD,pe);
	float fim=ate-4.*fract(dot(pe.xz,vec2(23.93,57.23)));
	if (flexao<.05) {
		peso=COLOR.a*.062;
	} else {
		q=mix(q,pe,smoothstep(fim*.74,fim,d));
	}
	q.xz+=ar.xy*peso;
	q.y-=dot(ar.xy,ar.xy)*peso*.16;
	normal_folha=normalize(MODELVIEW_NORMAL_MATRIX*NORMAL);
	luz=(.69+.38*smoothstep(.04,.64,t))*(1.+ar.z*.12);
	VERTEX=(inverse(MODEL_MATRIX)*vec4(q,1.)).xyz;
}
void fragment(){
	NORMAL = normalize(normal_folha);
	// Nervura ao longo da lâmina, com variação suave entre os dois lados.
	float verde=step(COLOR.r,COLOR.g);
	float nervura=1.-smoothstep(.0,.049+fwidth(UV.y),abs(UV.y-.5));
	float detalhe=sin(dot(local_folha,vec3(19.,7.,35.)))*sin(dot(local_folha,vec3(4.,12.,16.)));
	ALBEDO = COLOR.rgb*luz*(1.+verde*(.083*detalhe+.16*nervura));
	ROUGHNESS=1.;
}
void light(){
	float nl=dot(NORMAL,LIGHT);
	float translucida=pow(max(0.,dot(-VIEW,LIGHT)),3.);
	DIFFUSE_LIGHT += (.29+.62*smoothstep(-.32,.68,nl)+.34*translucida)*ATTENUATION*LIGHT_COLOR/PI;
}
