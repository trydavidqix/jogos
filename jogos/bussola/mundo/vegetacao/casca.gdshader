shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "res://mundo/vila/pigmento.gdshaderinc"
uniform sampler2D casca : source_color, repeat_enable, filter_linear_mipmap;
uniform bool palma = false;
void vertex(){
	p=VERTEX;
}
void fragment(){
	vec3 tinta = texture(casca,UV*vec2(1.,palma ? .92 : .66)).rgb;
	tinta *= 1.+.14*aquarela(p*2.7).g;
	float musgo = (1.-smoothstep(.0,1.3,p.y+.32*aquarela(p).g));
	tinta *= mix(vec3(1.),vec3(.69,.86,.54),musgo);
	ALBEDO = velar(tinta*COLOR.rgb*vec3(1.13,1.11,1.17));
	ROUGHNESS=1.;
}
void light(){
	DIFFUSE_LIGHT += luz_porto(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,LIGHT_IS_DIRECTIONAL,0.);
}
