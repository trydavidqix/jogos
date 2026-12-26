shader_type spatial;
render_mode specular_disabled;
#include "pigmento.gdshaderinc"

void vertex() {
	p=VERTEX;
	n=NORMAL;
}
void fragment() {
	vec3 cima=normalize(n);
	vec3 suco=aquarela(p);
	vec4 areia=pintar(p,cima,7.,3.13);
	vec4 grama=pintar(p,cima,9.,3.55);
	vec4 rocha=mix(pintar(p,cima,8.,6.2),pintar(p,cima,11.,7.1),.53);
	float praia=smoothstep(.87,2.1,p.y+.41*suco.g+.92*(grama.a-.5));
	float seco=smoothstep(.01,.56,p.y+.07*suco.b+.37*(areia.a-.5));
	vec3 tom_areia=mix(vec3(.216,.171,.118),vec3(.632,.503,.293),seco);
	tom_areia*=clamp(areia.rgb/.353,.42,1.52)*(.96+.075*suco.r);
	vec3 campo=mix(vec3(.135,.227,.043),vec3(.435,.508,.095),smoothstep(-1.3,1.5,suco.g));
	campo*=mix(vec3(1.),grama.rgb/.351,.72);
	float plano=smoothstep(.52,.79,cima.y+rocha.a*.23-.1);
	vec3 parede=rocha.rgb*vec3(.82,.86,.75)*(.94+.114*suco.b);
	ALBEDO=velar(mix(parede,mix(tom_areia,campo,praia),plano));
	float h=mix(rocha.a,mix(areia.a,grama.a,praia),plano);
	NORMAL=relevo(VERTEX,NORMAL,h,.009*(1.-smoothstep(6.,29.,length(VERTEX))));
	ROUGHNESS=.88;
}
void light(){
	DIFFUSE_LIGHT+=luz_porto(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,LIGHT_IS_DIRECTIONAL,0.);
}