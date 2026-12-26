shader_type spatial;
render_mode unshaded, cull_disabled;
varying vec3 local;
void vertex(){
	local=VERTEX;
	VERTEX.x+=.039*sin(TIME*5.2+VERTEX.x*14.+VERTEX.z*7.)*smoothstep(.0,.33,VERTEX.y);
}
void fragment(){
	float fogo=.5+.5*sin(local.z*17.+TIME*4.3+local.x*10.);
	float ponta=smoothstep(.04,.31,local.y);
	vec3 brasa=mix(vec3(.61,.052,.009),vec3(.778,.436,.079),smoothstep(.035,.67,COLOR.g));
	ALBEDO=brasa*(.85+.11*fogo-.18*ponta)+vec3(0.,.062,.018)*(1.-ponta);
}