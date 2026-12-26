shader_type spatial;
render_mode specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"
uniform float dourado : hint_range(0.,1.) = 1.;
varying vec3 p;
void vertex(){p=VERTEX;}
void fragment(){
	float valor=dot(COLOR.rgb,vec3(.39,.5,.11));
	vec3 crosta=mix(vec3(.104,.022,.009),vec3(.84,.37,.056),smoothstep(.0,.77,valor));
	float faixa=abs(fract((p.x+.27*p.y-.32*p.y*p.y)*10.2+.49)-.5);
	float talho=(1.-smoothstep(.029,.134,faixa))*(1.-smoothstep(.09,.15,abs(p.x+.056)))*smoothstep(-.076,.016,p.y);
	crosta*=1.-talho*.71;
	crosta+=vec3(.22,.15,.067)*smoothstep(.65,.94,valor);
	ALBEDO=mix(COLOR.rgb,crosta,dourado);
	EMISSION=ALBEDO*.16;
	ROUGHNESS=.85;
}
void light(){DIFFUSE_LIGHT+=luz_toon(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,.09)*.36;}
