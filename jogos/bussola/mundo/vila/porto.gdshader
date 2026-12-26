shader_type spatial;
render_mode cull_back, specular_disabled;
#include "pigmento.gdshaderinc"

varying float metal;
void vertex(){
	p=VERTEX;
	n=NORMAL;
	metal=1.-step(.4,abs(round(COLOR.a*255.)-5.));
}
void fragment(){
	float h;
	float tipo=round(COLOR.a*255.);
	float d=length(VERTEX);
	vec3 c=pigmento(COLOR.rgb,tipo,p,normalize(n),UV,d,h);
	NORMAL=relevo(VERTEX,NORMAL,h,.0055*(1.-smoothstep(7.,24.,d)));
	ALBEDO=c;
	ROUGHNESS=.93;
	AO=clamp(.65+h*.62,.58,1.);
	AO_LIGHT_AFFECT=.52;
}
void light(){
	DIFFUSE_LIGHT+=luz_porto(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,LIGHT_IS_DIRECTIONAL,metal);
}