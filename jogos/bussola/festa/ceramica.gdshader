shader_type spatial;
render_mode specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"
varying vec3 n;
void vertex(){ n = NORMAL; }
void fragment(){
	float k = smoothstep(-.7,.8,dot(n,normalize(vec3(-.6,.7,.5))));
	ALBEDO=COLOR.rgb*(.42+.45*k);
	EMISSION=COLOR.rgb*(.17+.24*k);
	ROUGHNESS=.79;
}
void light(){DIFFUSE_LIGHT+=luz_toon(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,.12)*.26;}
