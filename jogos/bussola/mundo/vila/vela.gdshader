shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"
void vertex(){
	// A costura escura acompanha a vela; só a barriga da lona infla.
	VERTEX.z *= 1.0 + .154 * sin(2.45 * TIME + VERTEX.x * 2.0 + VERTEX.y * 1.3);
}
void fragment(){
	ALBEDO = COLOR.rgb;
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
}
void light(){
	DIFFUSE_LIGHT += luz_toon(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,0.07);
}
