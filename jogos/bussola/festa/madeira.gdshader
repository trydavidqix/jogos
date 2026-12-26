shader_type spatial;
render_mode cull_back, specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"
uniform float tarde = 0.;
varying vec3 p;
varying vec3 n;
void vertex(){p=VERTEX;n=NORMAL;}
float luz_janela(){
	float x=max(p.x+5.25,0.);
	vec2 q = vec2(p.z-.47*x,p.y+mix(.475,.315,tarde)*x);
	q.x=mod(q.x+2.10,4.2)-2.10;
	float d=length(vec2(q.x,max(q.y-2.51,0.)*1.25));
	float b=.023+.016*x;
	return (1.-smoothstep(.97-b,.97+b,d))*smoothstep(.93-b,.93+b,q.y)*smoothstep(.02,.29,x)*smoothstep(-.12,.28,dot(n,vec3(-1.,.62,-.47)));
}
void fragment(){
	float sol=luz_janela();
	float borda_sala = 1.-smoothstep(.0,.59,min(5.35-abs(p.x),6.8-abs(p.z)));
	float piso=1.-smoothstep(.0,.075,p.y);
	float ao = piso*borda_sala;
	float mesa=length((abs(p.xz-vec2(0.,.52))-vec2(3.41,2.1))/vec2(1.71,1.31));
	ao=max(ao,piso*mix((1.-smoothstep(.44,1.09,mesa))*.99,1.-smoothstep(.64,1.23,length((p.xz-vec2(0.,.22))/vec2(2.49,.96))),tarde));
	float banco=length(abs(p.xz-vec2(.0,.52))-vec2(1.88,2.1));
	ao=max(ao,(1.-smoothstep(.07,.38,banco))*piso*(1.-tarde));
	ao=max(ao,smoothstep(.15,.80,max(abs(p.x)-4.5,abs(p.z)-6.))*smoothstep(2.87,4.14,p.y));
	float bar = (1.-smoothstep(-4.75,-3.15,p.z))*piso;
	ao=max(ao,bar);
	float fogo=1.-smoothstep(.2,2.22,length(p-vec3(3.22,.91,-5.27)));
	float viga=1.-smoothstep(.0,.5,abs(p.y-3.98));
	vec3 c=COLOR.rgb*(1.-.56*ao)*(1.-.18*viga);
	ALBEDO=c*vec3(.93,.90,.97);
	EMISSION=c*(mix(vec3(.149,.106,.08),vec3(.23,.105,.067),tarde)+fogo*vec3(.81,.32,.052));
	EMISSION+=sol*(c*mix(vec3(1.21,.92,.49),vec3(1.25,.56,.14),tarde)+vec3(.11,.061,.021));
	ROUGHNESS=1.;
}
void light(){DIFFUSE_LIGHT += luz_toon(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,.11)*.64;}
