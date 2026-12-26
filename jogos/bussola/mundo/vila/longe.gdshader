shader_type spatial;
render_mode fog_disabled, specular_disabled;
#include "pigmento.gdshaderinc"
void vertex(){
	p=VERTEX;
	n=NORMAL;
}
void fragment(){
	vec3 tinta=aquarela(p*.23);
	float nevoa=1.-smoothstep(1.,25.,p.y+tinta.b*.8);
	float faixa=smoothstep(151.,162.,length(p.xz));
	vec3 pedra=mix(vec3(.124,.218,.268),vec3(.243,.393,.427),faixa);
	pedra*=.94+.031*tinta.g-.062*abs(n.y);
	ALBEDO=mix(pedra,vec3(.466,.589,.601),nevoa*.68);
	ROUGHNESS=1.;
}
void light(){
	if(LIGHT_IS_DIRECTIONAL) DIFFUSE_LIGHT+=LIGHT_COLOR*(.55+.095*max(0.,dot(NORMAL,LIGHT)))/PI;
}