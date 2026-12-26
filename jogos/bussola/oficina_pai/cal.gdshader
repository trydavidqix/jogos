shader_type spatial;
render_mode cull_back, specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"
uniform float fria = 0.;
varying vec3 p;
varying vec3 n;
void vertex(){p=VERTEX;n=NORMAL;}
void fragment(){
	// Luz recortada pelas duas janelas de madeira no lado do cais.
	float d=max(4.6+p.x,0.);
	vec2 uv=vec2(p.z+.23*d,p.y+.506*d);
	float b=.023+.016*d;
	float janela=(1.-smoothstep(1.-b,1.+b,abs(uv.x-.57)))*(1.-smoothstep(.85-b,.85+b,abs(uv.y-1.855)));
	janela*=smoothstep(.044-b,.044+b,abs(uv.x-.57))*smoothstep(.026-b,.026+b,abs(uv.y-2.27));
	janela*=smoothstep(.02,.4,d)*smoothstep(-.05,.37,dot(n,vec3(-1.,.51,.23)));
	float piso=1.-smoothstep(.0,.082,p.y);
	float rodape=1.-smoothstep(.0,.68,min(4.66-abs(p.x),3.7-abs(p.z)));
	float ao=max(piso*rodape,rodape*smoothstep(2.6,4.2,p.y));
	ao=max(ao,piso*(1.-smoothstep(.62,1.58,length((p.xz-vec2(-2.78,-2.61))/vec2(1.63,1.05)))));
	float fogo=1.-smoothstep(.25,2.4,length(p-vec3(-2.82,.81,-2.44)));
	vec3 c=COLOR.rgb*(1.-.61*ao);
	float encontro = 1.-smoothstep(.0,.48,min(abs(p.z+3.546),abs(p.x+4.476)));
	c*=1.-.235*encontro-.169*(1.-smoothstep(0.,.61,p.y))*(1.-piso);
	ALBEDO=c*mix(vec3(.98,.95,1.),vec3(.75,.875,1.),fria);
	EMISSION=c*(mix(vec3(.146,.095,.07),vec3(.094,.128,.202),fria)+fogo*vec3(.671,.176,.04)*(1.-fria));
	EMISSION+=janela*mix(c*vec3(1.11,.82,.434)+vec3(.13,.068,.024),c*vec3(.51,.68,.94)+vec3(.048,.067,.095),fria);
	ROUGHNESS=1.;
}
void light(){DIFFUSE_LIGHT += luz_toon(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,.11)*.635;}
