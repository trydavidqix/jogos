shader_type spatial;
render_mode cull_back, specular_disabled;
#include "res://mundo/vila/pigmento.gdshaderinc"
uniform float luz = 0.;
uniform vec3 lampada;
uniform bool banho;
uniform bool casario = false;
varying float metal;
// Os vidros e os lampiões já têm cores distintas na paleta da vila.
void vertex(){
	p=VERTEX;
	n=NORMAL;
	metal=1.-step(.4,abs(round(COLOR.a*255.)-5.));
}
void fragment(){
	vec3 tinta=COLOR.rgb;
	float vidro=1.-step(.008,min(distance(tinta,vec3(.03434,.0185,.03689)),distance(tinta,vec3(.02956,.01681,.0331))));
	float lanterna=1.-step(.013,min(distance(tinta,vec3(1.,.558,.1046)),distance(tinta,vec3(1.,.716,.227))));
	if(casario) vidro=(1.-step(.008,distance(tinta,vec3(.0908,.02518,.01521)))) * step(.84,p.y)*step(p.y,1.88);
	float h;
	float d_cena=length(VERTEX);
	vec3 base=pigmento(tinta,round(COLOR.a*255.),p,normalize(n),UV,d_cena,h);
	NORMAL=relevo(VERTEX,NORMAL,h,.0055*(1.-smoothstep(7.,24.,d_cena)));
	ALBEDO=base;
	AO=clamp(.65+h*.62,.58,1.);
	AO_LIGHT_AFFECT=.52;
	float vidros=vidro*(.821+.192*sin(p.y*3.13+p.z*.55));
	EMISSION=luz*(vec3(.704,.323,.064)*vidros+vec3(.849,.532,.136)*lanterna);
	// Luz pintada diretamente na cal e no cais, sem acender luzes em todas as malhas.
	if (banho) {
		vec3 t=vec3(abs(p.x)-1.936,p.y-3.682,p.z-.711);
		vec3 q=p-lampada;
		vec3 banca=p-vec3(-11.49,3.44,2.14);
		float d=min(min(dot(t,t),dot(q,q)),dot(banca,banca)*.89);
		float halo=1.-smoothstep(.0,6.937,d);
		EMISSION+=luz*halo*(.11+.67/(d+.66))*(base+vec3(.116,.069,.018))*vec3(1.,.345,.065);
	}
	ROUGHNESS=.93;
}
void light(){ DIFFUSE_LIGHT += luz_porto(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,LIGHT_IS_DIRECTIONAL,metal); }
