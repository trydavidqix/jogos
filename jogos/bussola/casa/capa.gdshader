shader_type spatial;
render_mode cull_back, specular_disabled;
#include "res://mundo/vila/pigmento.gdshaderinc"
void vertex(){ p=VERTEX; n=NORMAL; }
void fragment(){
	float h;
	float tipo=round(COLOR.a*255.);
	vec3 c=pigmento(COLOR.rgb,tipo,p,normalize(n),UV,length(VERTEX),h);
	NORMAL=relevo(VERTEX,NORMAL,h,.002);
	ALBEDO=c;
	float folha=step(.24,COLOR.r)*step(.15,COLOR.g);
	EMISSION=c*(.05+folha*.30)*vec3(1.,.88,.60);
	ROUGHNESS=.79;
}
void light(){
	DIFFUSE_LIGHT+=luz_porto(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,LIGHT_IS_DIRECTIONAL,1.);
}
