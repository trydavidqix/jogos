shader_type spatial;
render_mode fog_disabled, specular_disabled, unshaded;
varying vec3 q;
varying vec3 nn;
void vertex(){ q=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz; nn=NORMAL; }
void fragment(){
	vec3 m=normalize(nn);
	float sol=smoothstep(-.1,.8,dot(m,normalize(vec3(-.67,.6,.435))));
	vec3 c=mix(vec3(.075,.165,.215),vec3(.200,.330,.265),sol);
	c=mix(c,vec3(.33,.40,.38),smoothstep(.72,.5,m.y)*.5*sol);
	float d=length(q.xz);
	float ar=clamp((d-90.)/420.,0.,1.);
	c=mix(c,vec3(.400,.610,.660),.25+.55*ar);
	c=mix(c,vec3(.600,.770,.760),(1.-smoothstep(-6.,48.,q.y))*.62);
	ALBEDO=c;
}
