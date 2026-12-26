shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
uniform vec3 fim;
uniform float folga;
uniform float tensao;
uniform float grossura;
void vertex() {
	float u=UV.x;
	vec3 meio=vec3(.11,-1.,0.)*4.*folga;
	vec3 p = u*fim+meio*u*(1.-u);
	vec3 tangente=fim+meio*(1.-2.*u);
	vec3 olho=CAMERA_POSITION_WORLD-MODEL_MATRIX[3].xyz-p;
	VERTEX=p+normalize(cross(olho,tangente))*grossura*(UV.y-.5);
}
void fragment() {
	vec3 tom=mix(vec3(.48,1.,.93),vec3(1.,.63,.085),smoothstep(.26,.65,tensao));
	ALBEDO=mix(tom,vec3(1.,.085,.024),smoothstep(.60,.82,tensao));
}
