shader_type spatial;
render_mode cull_disabled, specular_disabled;
#include "campo.gdshaderinc"
varying float alto;
varying float brilho;
varying vec3 solo;
void vertex(){
	vec3 pe=MODEL_MATRIX[3].xyz;
	vec3 q=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	alto=UV.y;
	float d=distance(pe,CAMERA_POSITION_WORLD);
	float longe=smoothstep(34.,58.,d);
	float onda=sin(dot(q.xz,vec2(.31,.22))-TIME*1.9)+.5*sin(dot(q.xz,vec2(.83,-.61))-TIME*3.1);
	brilho=smoothstep(.2,1.4,onda);
	q.xz+=vec2(.20,.12)*(onda*.5+.35)*alto*alto*.8;
	q.y=mix(q.y,pe.y-.05,longe);
	VERTEX=(inverse(MODEL_MATRIX)*vec4(q,1.)).xyz;
	NORMAL=normalize(inverse(mat3(MODEL_MATRIX))*vec3(0.,1.,0.));
	solo=pe; p=q; n=vec3(0.,1.,0.);
}
void fragment(){
	vec3 c=prado(solo);
	NORMAL=normalize((VIEW_MATRIX*vec4(0.,1.,0.,0.)).xyz);
	ALBEDO=velar(mix(c*.66,c*1.42+vec3(.035,.036,.004),alto*alto)*(1.+.22*brilho*alto));
	ROUGHNESS=1.;
}
void light(){
	float contra=pow(max(0.,dot(-VIEW,LIGHT)),3.);
	DIFFUSE_LIGHT+=(.92*ATTENUATION+.55*contra*alto*ATTENUATION)*LIGHT_COLOR/PI;
}
