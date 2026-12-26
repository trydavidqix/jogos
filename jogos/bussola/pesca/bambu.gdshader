shader_type spatial;
render_mode specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"
uniform float curva = 0.05;
uniform float comprimento = 1.66;
void vertex() {
	// Arco de comprimento constante. O cabo, abaixo da mão, fica rígido.
	float t = max(0.,VERTEX.z) * curva / comprimento;
	float r = comprimento / curva;
	VERTEX.yz = vec2((VERTEX.y+r)*cos(t)-r,(VERTEX.y+r)*sin(t)+min(VERTEX.z,0.));
	NORMAL.yz = mat2(vec2(cos(t),sin(t)),vec2(-sin(t),cos(t))) * NORMAL.yz;
}
void fragment(){ ALBEDO=COLOR.rgb; }
void light(){ DIFFUSE_LIGHT += luz_toon(NORMAL,LIGHT,VIEW,ATTENUATION,LIGHT_COLOR,borda); }
