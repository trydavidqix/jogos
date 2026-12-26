shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "pigmento.gdshaderinc"
uniform float passa_sol = 0.; // 1 quando se navega com o sol por tras da lona
void vertex(){
	// A costura escura acompanha a vela; só a barriga da lona infla.
	p=VERTEX;
	n=NORMAL;
	VERTEX.z *= 1.0 + .154 * sin(2.45 * TIME + VERTEX.x * 2.0 + VERTEX.y * 1.3);
}
void fragment(){
	float h;
	ALBEDO=pigmento(COLOR.rgb*vec3(.83,.94,1.08),6.,p,n,UV,length(VERTEX),h);
	// Bainha de cada pano, afinada à distância.
	float linha=abs(fract(p.x*4.68-p.y*.07)-.5);
	float b=max(.009,fwidth(p.x)*4.68);
	ALBEDO*=1.-.19*(1.-smoothstep(.009,.013+b,linha))*(1.-smoothstep(.064,.27,b));
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
}
void light(){
	// Lanterna: a lona deixa passar a luz, por isso nao marca as facetas do pano.
	if(LIGHT_IS_DIRECTIONAL){
		DIFFUSE_LIGHT += luz_porto(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,true,0.);
		DIFFUSE_LIGHT += passa_sol*smoothstep(-.05,.14,-dot(NORMAL,LIGHT))*LIGHT_COLOR/PI;
	}
	else DIFFUSE_LIGHT += .42*ATTENUATION*LIGHT_COLOR/PI;
}
