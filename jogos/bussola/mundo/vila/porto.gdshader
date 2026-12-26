shader_type spatial;
render_mode cull_back, specular_disabled;
#include "pigmento.gdshaderinc"

varying float metal;
// tinta das casas do kit: portadas azuis viram outra cor, reboco ganha outro tom
uniform vec3 portada=vec3(-1.);
uniform vec3 reboco=vec3(1.);
void vertex(){
	p=VERTEX;
	n=NORMAL;
	float camada=round(COLOR.a*255.);
	if(camada==0.) COLOR.rgb*=reboco;
	if(portada.x>=0. && camada!=5. && COLOR.b>COLOR.r*1.9 && COLOR.b>COLOR.g*1.6) COLOR.rgb=portada*(COLOR.b/.262);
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