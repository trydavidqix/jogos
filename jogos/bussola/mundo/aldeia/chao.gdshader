shader_type spatial;
render_mode specular_disabled;
#include "campo.gdshaderinc"
varying vec3 mascara;
void vertex(){ p=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz; n=NORMAL; mascara=COLOR.rgb; }
void fragment(){
	vec3 cima=normalize(n);
	vec4 g=pintar(p,cima,9.,3.55);
	vec4 t=mix(pintar(p,cima,9.,2.3),pintar(p,cima,1.,2.1),.45);
	vec4 r=mix(pintar(p,cima,8.,6.2),pintar(p,cima,11.,7.1),.5);
	vec3 verde=prado(p)*mix(vec3(1.),g.rgb/.351,.45);
	float trilho=smoothstep(.34,.62,mascara.r+.55*(t.a-.5));
	vec3 terra=vec3(.420,.318,.185)*clamp(t.rgb/.353,.5,1.5);
	float ingreme=1.-smoothstep(.62,.80,cima.y+.25*(r.a-.5));
	vec3 pedra=r.rgb*vec3(1.02,1.0,.86);
	ALBEDO=velar(mix(mix(verde,terra,trilho),pedra,ingreme));
	float h=mix(mix(g.a,t.a,trilho),r.a,ingreme);
	NORMAL=relevo(VERTEX,NORMAL,h,.009*(1.-smoothstep(6.,29.,length(VERTEX))));
	ROUGHNESS=.9;
}
void light(){ DIFFUSE_LIGHT+=luz_porto(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,LIGHT_IS_DIRECTIONAL,0.); }
