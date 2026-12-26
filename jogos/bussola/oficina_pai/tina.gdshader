shader_type spatial;
render_mode unshaded, cull_back;
uniform float fria = 0.;
varying vec2 p;
void vertex() {p=VERTEX.xz-vec2(3.836,.064);}
void fragment() {
	vec2 f=p+vec2(.016*sin(14.*p.y+TIME),.006*sin(33.*p.x+TIME*.5));
	float corte=smoothstep(.15,.16,abs(f.x))*(1.-smoothstep(.42,.44,abs(f.y)));
	float luz=smoothstep(.025,.046,abs(f.y+.12))*smoothstep(-.32,-.29,f.y)*corte;
	vec3 fundo=mix(vec3(.026,.127,.162),vec3(.008,.04,.074),smoothstep(.29,.56,length(p)));
	float fase=fract(TIME*.271);
	float anel=abs(length(f-vec2(-.011,.086))-.54*fase);
	float toque=(1.-smoothstep(.003,.012,anel))*sin(fase*3.14159);
	ALBEDO=fundo+vec3(.046,.089,.092)*luz+vec3(.26,.35,.36)*toque+vec3(.191,.054,.013)*(1.-fria)*smoothstep(.3,.57,-p.x);
}
