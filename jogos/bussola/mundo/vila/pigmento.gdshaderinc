// Os três planos compartilham metros e mipmaps. Posição local para a pintura
// acompanhar também portas, barcos e peças de MultiMesh.
uniform sampler2DArray tintas : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
varying vec3 p;
varying vec3 n;

vec4 pintar(vec3 pos, vec3 normal, float camada, float escala) {
	vec3 w=normal*normal;
	w=w*w*w;
	w/=max(dot(w,vec3(1.)),.0001);
	vec3 t=pos/escala;
	return texture(tintas,vec3(t.z,-t.y,camada))*w.x
		 + texture(tintas,vec3(t.x,t.z,camada))*w.y
		 + texture(tintas,vec3(t.x,-t.y,camada))*w.z;
}

vec3 aquarela(vec3 pos) {
	vec2 q=pos.xz+pos.y*vec2(.416,-.783);
	return clamp((texture(tintas,vec3(q*.091,12.)).rgb-.217)*9.4,vec3(-1.7),vec3(1.7));
}

// Derivadas da altura pintada em espaço de vista, sem precisar de tangentes.
vec3 relevo(vec3 pos, vec3 normal, float h, float ganho) {
	vec3 x=dFdx(pos),y=dFdy(pos);
	vec3 a=cross(y,normal),b=cross(normal,x);
	float det=dot(x,a);
	vec3 grad=(a*dFdx(h)+b*dFdy(h))*sign(det)/max(abs(det),1.e-9);
	return normalize(normal-grad*(ganho/(1.+ganho*length(grad)*2.8)));
}

vec3 velar(vec3 c){
	// Ombro suave para a cal ao sol.
	vec3 hi=max(c-.48,vec3(0.));
	return min(c,vec3(.48))+hi/(1.+2.65*hi);
}

vec3 pigmento(vec3 base, float tipo, vec3 pos, vec3 normal, vec2 canto, float dist, out float altura) {
	vec3 largo=aquarela(pos);
	vec3 c=base;
	vec4 t;
	float limite=max(abs(canto.x),abs(canto.y));
	float quina=smoothstep(.88,.996,limite);
	float y=dot(c,vec3(.253,.64,.107));
	if(tipo==2. || tipo>=13.) {
		// A direção de maior comprimento define a fibra. Anéis no corte transversal.
		vec3 r=tipo==13.?pos.yxz:(tipo==14.?pos.xzy:pos);
		vec3 w=abs(tipo==13.?normal.yxz:(tipo==14.?normal.xzy:normal));
		vec2 uv=vec2(r.y*.56,(r.x*w.z+r.z*w.x)*1.48)+vec2(.03,.16)*r.zx;
		// Variação entre pranchas, com a mesma coordenada na junta e no chanfro.
		bool pier=pos.z>5. && pos.z<19.94 && abs(pos.x+10.)<1.53 && tipo==13.;
		if(pier) uv.y+=floor((pos.z-5.)/.34)*.317;
		t=texture(tintas,vec3(uv,2.));
		if(pier) {
			float lasca=smoothstep(.40,.63,abs(canto.y)*.49+.18*t.a);
			c=mix(c,vec3(.402,.312,.227),.26+lasca*.45);
			y=dot(c,vec3(.25,.68,.07));
		}
		float anel=sin(62.*length(canto*.77+vec2(.16,.28))+t.a*7.);
		t.rgb*=1.+w.y*.09*anel;
		c=mix(c,vec3(y)*vec3(1.12,1.02,.72),.36)*vec3(.83,.99,.87);
		c*=1.+quina*.21+.10*largo.r;
		if(pier) c*=1.-smoothstep(.895,1.,abs(canto.y))*.44;
	} else if(tipo==0.) {
		t=pintar(pos,normal,0.,3.7);
		float bordo=smoothstep(.92,1.08,limite+(t.a-.5)*.49);
		float rodape=1.-smoothstep(0.,1.1,abs(pos.y-2.27)+.14*largo.r);
		float falha=smoothstep(.68,.81,bordo*.33+rodape*.29+1.-t.a-.05*largo.b);
		vec4 pedra=pintar(pos,normal,11.,2.15);
		t=mix(t,pedra*vec4(.71,.74,.72,1.),falha*.84);
		c*=vec3(.765,.724,.56)*(1.-.19*rodape-.11*bordo+.079*largo.b);
	} else if(tipo==1. || tipo==4.) {
		bool piso=tipo==4.;
		t=pintar(pos,normal,tipo,piso?2.61:1.75);
		vec4 rachadura=pintar(pos,normal,piso?10.:11.,piso?4.6:2.9);
		float musgo=smoothstep(.50,1.18,largo.g*.57+(.5-t.a)*2.1+quina*.57);
		float terra=smoothstep(.87,.994,limite+(t.a-.51)*.36);
		t=mix(t,rachadura,(piso?.06:.31)+.24*musgo);
		if(piso) {
			vec4 riscos=pintar(pos,normal,1.,.817);
			t=mix(t,riscos,.205*(1.-smoothstep(4.,12.,dist)));
			// Terra trazida do jardim e depositada na parte funda da junta.
			float sujo=smoothstep(.34,1.6,largo.g*.58+largo.r*.41+terra*.73+(.5-riscos.a)*2.1);
			c=mix(c,vec3(.235,.175,.075),sujo*.68);
			y=dot(c,vec3(.253,.64,.107));
		}
		c=mix(c,vec3(y)*vec3(1.07,1.02,.87),.62);
		c*=piso?vec3(.633,.655,.492):vec3(1.19,1.38,1.11);
		c*=1.+largo.b*.15+largo.r*.13;
		c*=mix(vec3(1.),vec3(.46,.69,.26),musgo*(piso?.85:.69));
		c*=piso?1.-terra*.30:1.+quina*.28;
		if (piso){
			// Pés das arcadas, esquina da venda e faixa à sombra do beiral.
			vec2 piloto=vec2(min(abs(abs(pos.x)-4.25),abs(abs(pos.x)-1.92)),pos.z+.08);
			float pe=length(max(abs(piloto)-vec2(.27,.29),vec2(0.)));
			float coberta=(1.-smoothstep(.0,1.56,pos.z))*step(-5.95,pos.z)*(1.-smoothstep(4.24,5.05,abs(pos.x)));
			float margem=1.-smoothstep(.0,.48,abs(abs(pos.x+7.)-1.6)+max(pos.z,0.));
			c*=1.-.33*(1.-smoothstep(.03,.46,pe))-.19*coberta-.27*margem;
			c=mix(c,vec3(.184,.193,.058),margem*.4);
		}
	} else if(tipo==3.) {
		t=pintar(pos,normal,3.,1.82);
		c=mix(c,vec3(y)*vec3(1.32,.93,.72),.43)*vec3(.74,1.,1.);
		c*=1.+largo.r*.16;
		c=mix(c,vec3(.251,.245,.093),smoothstep(.85,1.29,largo.g*.63+t.a-.37)*.66);
	} else if(tipo==8.) {
		t=mix(pintar(pos,normal,8.,4.7),pintar(pos,normal,11.,5.92),.57);
		t.rgb*=mix(vec3(1.),pintar(pos,normal,1.,1.43).rgb/.352,.36*(1.-smoothstep(3.,16.,dist)));
		float veio=fract(pos.y*.64+.075*pos.x-.046*pos.z+.11*largo.b+.16*t.a);
		float topo=smoothstep(.45,.95,normal.y);
		float fratura=1.-smoothstep(.0,.13,abs(veio-.12));
		c*=1.+largo.b*.14-.35*fratura+.14*smoothstep(.83,.99,veio);
		c=mix(c,vec3(.196,.248,.055),topo*smoothstep(-.46,1.6,largo.g)*smoothstep(.53,2.,pos.y)*.71);
		c*=mix(vec3(.452,.536,.563),vec3(1.),smoothstep(.0,.56,pos.y+.21*t.a));
	} else {
		t=pintar(pos,normal,tipo,1.31);
		c=mix(c,vec3(y),.17)*.87;
	}
	altura=t.a;
	float perto=1.-smoothstep(6.,48.,dist);
	vec3 mancha=clamp(t.rgb/.352,vec3(.31),vec3(1.95));
	return velar(c*mix(vec3(1.),mancha,.54+.38*perto));
}

// Luz quente, penumbra com duas faixas, reflexão rasante e fio de contraluz.
vec3 luz_porto(vec3 normal,vec3 l,vec3 v,float at,vec3 cor,bool sol,float metal) {
	float nl=dot(normal,l);
	float faixa=smoothstep(-.075,.27,nl);
	float resposta=sol?(.02+.71*faixa+.24*max(nl,0.))*mix(at,smoothstep(.21,.76,at),.32):max(.0,nl+.13)*at;
	float contra=pow(1.-clamp(dot(normal,v),0.,1.),5.)*smoothstep(-.48,.35,nl)*at;
	vec3 meio=normalize(l+v);
	float brilho=metal*pow(max(0.,dot(normal,meio)),29.)*at;
	return (resposta+.22*contra+.39*brilho)*cor/PI;
}