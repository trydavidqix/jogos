shader_type spatial;
render_mode blend_add, depth_draw_never, cull_disabled, unshaded, fog_disabled;
// A luz do farol fura a neblina: cresce um pouco com a distancia e pulsa quando o feixe aponta para ca.
instance uniform float pulso = 0.;
void vertex() {
	vec3 centro = (MODEL_MATRIX*vec4(0.,0.,0.,1.)).xyz;
	float d = distance(centro,CAMERA_POSITION_WORLD);
	float tam = (.55+.0155*d)*(1.+.9*pulso);
	MODELVIEW_MATRIX = VIEW_MATRIX*mat4(INV_VIEW_MATRIX[0]*tam,INV_VIEW_MATRIX[1]*tam,INV_VIEW_MATRIX[2]*tam,MODEL_MATRIX[3]);
}
void fragment() {
	float r = length(UV-.5)*2.;
	float nucleo = exp(-r*r*38.);
	float aura = max(0.,1.-r); aura *= aura*aura;
	ALBEDO = vec3(1.,.93,.72)*nucleo*1.5+vec3(1.,.70,.32)*aura*(.26+.62*pulso);
	ALPHA = 1.;
}
