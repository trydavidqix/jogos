shader_type spatial;
render_mode specular_disabled, cull_disabled;
#include "res://arte/shaders/ruido.gdshaderinc"

// Variação do mar da praia. Mesmo relevo e mesma maré, com absorção no canal.
uniform sampler2D fundo : hint_screen_texture, filter_linear_mipmap;
uniform sampler2D prof : hint_depth_texture, filter_nearest;
uniform sampler2D relevo : filter_linear, repeat_disable;
uniform float lado = 220.0;
uniform vec3 raso : source_color = vec3(.14,.86,.75);
uniform vec3 medio : source_color = vec3(.018,.63,.69);
uniform vec3 fundo_mar : source_color = vec3(.01,.29,.51);
uniform vec2 amarra;
uniform float hora=0.;
varying vec3 mundo;

void vertex() {
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	VERTEX.y += .10*sin(mundo.x*.25+TIME*.9)+.07*sin(mundo.z*.4-TIME*1.2);
	mundo.y = (MODEL_MATRIX * vec4(VERTEX, 1.0)).y;
}

float espelho(vec2 uv, mat4 proj) {
	// Distância à superfície opaca, em metros ao longo da linha de visão.
	vec4 fundo_v=proj*vec4(uv*2.-1., texture(prof,uv).r, 1.);
	return -fundo_v.z/fundo_v.w;
}

void fragment() {
	vec2 p=mundo.xz;
	float longe=length(VERTEX);
	float perto=1.-smoothstep(42.,123.,longe);
	float faixa=espelho(SCREEN_UV,INV_PROJECTION_MATRIX)+VERTEX.z;
	float angulo=clamp(dot(NORMAL,VIEW),0.,1.);
	float profundidade=max(0.,mundo.y-texture(relevo,p/lado+.5).r);
	float n=fbm(p*vec2(1.05,1.88)+vec2(TIME*.23,-TIME*.38));
	float onda=ruido(p*vec2(.72,3.8)-TIME*.56);
	vec2 mexe=vec2(onda-.5,n-.5);
	vec2 uv=SCREEN_UV+mexe*vec2(.011,.026)*smoothstep(.0,.8,faixa);
	float dist=espelho(uv,INV_PROJECTION_MATRIX)+VERTEX.z;
	if(dist<0.) { uv=SCREEN_UV; dist=faixa; }
	vec3 terra=textureLod(fundo,uv,clamp(.24+dist*.83,0.,3.2)).rgb;
	float d=max(dist,0.)*max(.38,angulo);
	float costa=mix(profundidade,min(d*1.25,profundidade),.29);
	vec3 cor=mix(raso,medio,smoothstep(.15,4.4,costa));
	cor=mix(cor,fundo_mar,smoothstep(3.75,11.,costa));
	cor*=.78+.38*n+.096*onda;
	float transparencia=exp(-2.14*d-.27*max(dist,0.));
	cor=mix(cor,terra*vec3(.69,.94,.85),transparencia*.83);
	// A sombra sob o píer e a quilha assenta o casco na superfície.
	vec2 q=(p-amarra)+mexe*.46;
	float sombra=1.-smoothstep(.76,1.38,length(q*vec2(.41,.89)));
	float molhe=(1.-smoothstep(1.31,2.38,abs(p.x+10.+mexe.x*.23)))*(1.-smoothstep(18.9,20.36,p.y));
	float muro=(1.-smoothstep(5.,6.57,p.y+.35*mexe.x))*(1.-smoothstep(17.,18.5,abs(p.x)));
	cor*=1.-max(max(sombra*.62,molhe*.43),muro*.47);
	float risco=ruido(p*vec2(1.3,5.6)+TIME*.35+mexe*.3);
	// Manchas quebradas de luz. A faixa da maré se desfaz junto à pedra.
	float brilho=smoothstep(.584,.70,.31*onda+.37*risco+.32*n);
	cor+=vec3(.095,.167,.147)*brilho*perto;
	float crista=smoothstep(.797,.87,.7*risco+.3*onda);
	cor+=vec3(.58,.65,.56)*crista*perto;
	float franja=profundidade+.41*(n-.52);
	float espuma=1.-smoothstep(.04,.137,franja);
	float linha=fract(franja*.92+TIME*.147+n*.193);
	espuma=max(espuma,smoothstep(.82,.88,linha)*(1.-smoothstep(.918,.979,linha))*(1.-smoothstep(.22,1.79,franja))*smoothstep(.33,.56,n));
	float junto=1.-smoothstep(.013,.072+.106*n,max(0.,faixa)+.126*(n-.47));
	float gotas=smoothstep(.50,.73,risco)*smoothstep(.41,.62,n)*(1.-smoothstep(.1,.77,faixa));
	espuma=max(espuma,max(junto*.94,gotas));
	float fres=pow(1.-angulo,4.);
	cor=mix(cor,vec3(.39,.73,.89),fres*mix(.81,.321,perto));
	ALBEDO=vec3(0.);
	float k=smoothstep(.0,1.,hora), noite=smoothstep(1.,2.,hora);
	vec3 poente=mix(cor,cor*vec3(.682,.497,.673)+vec3(.057,.048,.095)+vec3(.572,.127,.067)*fres,k);
	vec3 lunar=cor*vec3(.27,.355,.5)+vec3(.008,.028,.102);
	vec3 superficie=mix(poente,lunar,noite);
	vec3 espuma_cor=mix(mix(vec3(.95,1.,.98),vec3(1.,.751,.516),k),vec3(.45,.72,.932),noite);
	vec2 rumo=normalize(mix(vec2(.122,-1.),vec2(-.045,-1.),noite));
	vec2 vista=normalize(p-CAMERA_POSITION_WORLD.xz+vec2(.0001));
	float reflexo=dot(vista,rumo);
	float filete=smoothstep(.918,.997,reflexo+.038*mexe.x)*smoothstep(.22,.7,risco*.6+onda*.4);
	vec3 reflexos=mix(vec3(1.1,.48,.079),vec3(.272,.575,.986),noite)*filete*(.194+brilho*1.18);
	vec2 cais=p-vec2(0.,5.);
	vec2 raias=abs(cais.x+vec2(-1.936,1.936)+.61*mexe.x);
	reflexos+=vec3(.91,.329,.046)*(1.-smoothstep(.1,1.29,min(raias.x,raias.y)))*(1.-smoothstep(0.,4.,cais.y))*brilho;
	EMISSION=mix(superficie+k*reflexos,espuma_cor,espuma*.983);
	ROUGHNESS=1.;
}
void light() { DIFFUSE_LIGHT += vec3(0.0); }
