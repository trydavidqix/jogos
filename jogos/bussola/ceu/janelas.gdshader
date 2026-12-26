shader_type spatial;
render_mode cull_back, specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"
uniform float luz = 0.;
uniform vec3 lampada;
uniform bool banho;
uniform bool casario = false;
varying vec3 p;
// Os vidros e os lampiões já têm cores distintas na paleta da vila.
void vertex(){p=VERTEX;}
void fragment(){
	vec3 tinta=COLOR.rgb;
	float vidro=1.-step(.008,min(distance(tinta,vec3(.03434,.0185,.03689)),distance(tinta,vec3(.02956,.01681,.0331))));
	float lanterna=1.-step(.013,min(distance(tinta,vec3(1.,.558,.1046)),distance(tinta,vec3(1.,.716,.227))));
	if(casario) vidro=(1.-step(.008,distance(tinta,vec3(.0908,.02518,.01521)))) * step(.84,p.y)*step(p.y,1.88);
	ALBEDO=tinta;
	float vidros=vidro*(.821+.192*sin(p.y*3.13+p.z*.55));
	EMISSION=luz*(vec3(1.64,.58,.094)*vidros+vec3(2.42,.97,.26)*lanterna);
	// Luz pintada diretamente na cal e no cais, sem acender luzes em todas as malhas.
	if (banho) {
		vec3 t=vec3(abs(p.x)-1.936,p.y-3.682,p.z-.711);
		vec3 q=p-lampada;
		float d=min(dot(t,t),dot(q,q));
		float halo=1.-smoothstep(.0,6.937,d);
		EMISSION+=luz*halo*(.19+1.35/(d+.539))*(tinta+vec3(.16,.069,.018))*vec3(1.,.345,.065);
	}
	ROUGHNESS=1.;
}
void light(){ DIFFUSE_LIGHT += luz_toon(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,.16); }
