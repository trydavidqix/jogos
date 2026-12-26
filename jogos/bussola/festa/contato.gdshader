shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never;
// A claridade difusa das janelas ainda deixa uma oclusão junto ao apoio.
void fragment(){
	float r=length(UV*2.-1.);
	ALBEDO=vec3(.039,.015,.022);
	ALPHA=.49*(1.-smoothstep(.13,1.,r));
}
