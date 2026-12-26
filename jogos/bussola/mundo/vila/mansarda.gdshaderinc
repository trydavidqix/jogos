// A luz é projetada em coordenadas da mansarda, mesmo nas dobras da colcha.
uniform float hora=0.;
#include "res://mundo/vila/pigmento.gdshaderinc"
void vertex(){
	p=VERTEX;
	n=NORMAL;
}
float mancha(vec3 pt) {
	float d=max(4.22-pt.z,0.0);
	vec2 q=pt.xy + vec2(-.318,.554)*d;
	float b=.023+.016*d;
	float arco=length(vec2(q.x,max(q.y-2.48,0.0)*1.46));
	float a=(1.0-smoothstep(1.29-b,1.29+b,arco))*smoothstep(.59-b,.59+b,q.y);
	float r=abs(fract(q.x/.542+.5)-.5)*.542;
	float grade=smoothstep(.062-.47*b,.082+.47*b,r);
	grade*=smoothstep(.046-b,.068+b,abs(q.y-1.026));
	a*=mix(grade,1.0,smoothstep(1.03,1.2,q.y));
	return a*smoothstep(-.10,.37,d)*smoothstep(-.05,.34,dot(normalize(n),normalize(vec3(-.32,.56,1.))));
}
float contato(vec2 centro,vec2 raio) {
	return 1.0-smoothstep(.67,1.27,length((p.xz-centro)/raio));
}
void fragment(){
	float sol=mancha(p);
	float chao=1.0-smoothstep(.015,.18,p.y);
	float ao=max(contato(vec2(2.83,2.38),vec2(1.25,2.24)),contato(vec2(-2.87,2.37),vec2(1.18,2.3)));
	ao=max(ao,max(contato(vec2(1.23,3.41),vec2(.79,.66)),contato(vec2(-1.5,1.72),vec2(.51,.42))));
	ao=max(ao,max(contato(vec2(1.77,-.03),vec2(.5,.46)),contato(vec2(-1.35,.41),vec2(.44,.38))));
	float h;
	vec3 c=pigmento(COLOR.rgb,round(COLOR.a*255.),p,normalize(n),UV,length(VERTEX),h);
	NORMAL=relevo(VERTEX,NORMAL,h,.0035);
	c*=1.0-ao*chao*.46;
	c*=.77+.23*smoothstep(.0,.32,min(4.31-abs(p.x),4.43-abs(p.z))+p.y*.45);
	float calor=1.0-smoothstep(.2,1.85,distance(p,vec3(-2.98,1.51,1.59)));
	ALBEDO=c*vec3(.78,.78,.94);
	EMISSION=c*(vec3(.184,.138,.143)+sol*vec3(.75,.68,.39)+calor*vec3(.54,.278,.14));
	EMISSION+=sol*vec3(.085,.056,.021);
	float k=smoothstep(0.,1.,hora), lua=smoothstep(1.,2.,hora);
	float chama=1.-smoothstep(.05,.218,distance(p,vec3(-3.144,1.646,1.723)));
	vec3 tarde=c*(vec3(.21,.082,.08)+sol*vec3(1.71,.56,.107))+sol*vec3(.267,.053,.013);
	vec3 noite=c*(vec3(.065,.098,.218)+sol*vec3(.145,.327,.664))+sol*vec3(.024,.046,.128);
	EMISSION=mix(EMISSION,mix(tarde,noite,lua)+calor*c*vec3(1.54,.561,.12)+chama*vec3(3.12,1.394,.379),k);
	vec3 excesso=max(vec3(.0),EMISSION-.435);
	EMISSION=min(EMISSION,vec3(.435))+excesso/(1.+excesso*3.);
	ROUGHNESS=1.0;
}
void light(){
	DIFFUSE_LIGHT+=luz_porto(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,LIGHT_IS_DIRECTIONAL,.0)*.62;
}
