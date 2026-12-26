shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;
varying vec2 plano;
void vertex(){ plano=VERTEX.xy; }
float hash(vec2 p){return fract(sin(dot(p,vec2(37.32,82.71)))*18341.73);}
void fragment(){
	vec2 p=plano;
	float h=p.y+0.9;
	vec3 ceu=mix(vec3(.035,.116,.173),vec3(.005,.014,.026),smoothstep(0.,8.,h));
	vec2 l=p-vec2(-3.54,3.85);
	ceu+=vec3(.25,.42,.49)*exp(-length(l)*.83)+vec3(.87,1.1,1.16)*(1.-smoothstep(.64,.66,length(l)));
	vec2 q=p*2.;
	ceu+=step(.83,hash(floor(q)))*(1.-smoothstep(.012,.036,length(fract(q)-.5)))*.44;
	float ilha=.72+.5*sin(p.x*1.35)+.14*sin(p.x*3.4)+.04*sin(p.x*24.);
	ceu=mix(ceu,vec3(.019,.083,.127),1.-smoothstep(ilha-.001,ilha+.02,h));
	float vila=step(.73,hash(floor(p*5.)))*step(.3,fract(p.x*5.))*step(.74,fract(p.y*5.));
	if(h<ilha && h>.04 && h<.4)ceu+=vec3(.98,.39,.07)*vila;
	if(h<.0){
		float f=sin(h*27.+.34*sin(p.x*4.+TIME*1.25)+cos(p.x*2.7-h*3.));
		ceu=vec3(.012,.062,.081)+vec3(.067,.18,.19)*smoothstep(.59,.91,f)*(.18+.82*smoothstep(-.4,.74,sin(2.8*p.x+7.7*h+TIME*.23)))*exp(-abs(p.x+3.54)*1.12);
	}
	ALBEDO=ceu;
}
