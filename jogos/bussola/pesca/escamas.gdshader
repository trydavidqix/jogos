shader_type spatial;
render_mode specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"
uniform float relogio = 0.;
uniform float nadar = .12;
uniform bool luar = false;
uniform bool sombra = false;
void vertex(){
	float u = VERTEX.x+.5;
	float fase = relogio*7.-u*5.;
	float d = u-.29;
	VERTEX.z += nadar*(.032+d*d*.39)*sin(fase);
	NORMAL.x -= NORMAL.z*nadar*(.78*d*sin(fase)-5.*(.032+.39*d*d)*cos(fase));
}
void fragment(){
	ALBEDO = sombra ? vec3(.005,.057,.086) : COLOR.rgb*.82;
	if (luar && !sombra){
		float halo = pow(1.-clamp(dot(NORMAL,VIEW),0.,1.),2.);
		float agua = smoothstep(.38,.94,COLOR.g)*step(.5,COLOR.b);
		EMISSION = vec3(.075,.75,1.)*(agua*(.64+.16*sin(relogio*3.))+.38*halo);
	}
}
void light(){
	DIFFUSE_LIGHT += luz_toon(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,.23);
}
