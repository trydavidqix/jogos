shader_type sky;
#include "res://mundo/vila/atmosfera.gdshaderinc"

float estrelas(vec3 d, float k) {
	vec2 uv = d.xy / (.54+abs(d.z)) * k;
	if(d.z<0.) uv.x+=431.;
	vec2 id = floor(uv);
	vec2 local = fract(uv)-.5+(vec2(acaso(id),acaso(id+1.))-.5)*.64;
	float raio = .032+.037*acaso(id+451.);
	return step(.877,acaso(id+11.))*(1.-smoothstep(.0,raio,length(local)));
}

// A cada oitava, gira o pincel para que os retalhos não formem uma grade.
float camada(vec2 p) {
	mat2 giro = mat2(vec2(1.71,1.04),vec2(-1.04,1.71));
	float n = 0.;
	float peso = .46;
	for(int i=0;i<5;i++){
		n += peso*ruido(p);
		p = giro*p+vec2(4.8,13.1);
		peso *= .57;
	}
	return n;
}

void sky() {
	float tarde = smoothstep(0.,1.,hora);
	float noite = smoothstep(1.,2.,hora);
	vec3 luz = astro(tarde,noite);
	float h = max(0.,EYEDIR.y);
	float s = max(dot(EYEDIR,luz),0.);
	vec3 c = atmosfera(h,s,tarde,noite);
	if (!AT_CUBEMAP_PASS && h>.0) {
		// Interseção com uma camada curva, sem costura na volta do azimute.
		vec2 p = EYEDIR.xz * (2.24 / (h+.138));
		vec2 vento = vec2(.013,-.006)*TIME;
		vec2 uv = p + vento + (ruido(p*1.7 + vento*.9)-.5)*vec2(.34,-.16);
		float massa = camada(uv);
		float franjas = camada(uv*vec2(2.4,4.2) + vento*.94 + 9.3);
		float tinta = massa*.71 + franjas*.29;
		float corpo = smoothstep(.497,.718,tinta);
		float fiapos = smoothstep(.523,.697,franjas) * smoothstep(.29,.62,massa);
		float nuvens = smoothstep(.008,.137,h) * (.63*corpo + .24*fiapos);
		// Sombra da massa na base e luz atrás das bordas desfiadas.
		float fundo = camada(uv+.139*luz.xz);
		float borda = smoothstep(-.08,.17,massa-fundo);
		float detalhe = .62*borda + .38*fiapos;
		vec3 creme = mix(vec3(.455,.559,.626),vec3(.937,.95,.839),detalhe);
		vec3 cobre = mix(vec3(.25,.189,.201),vec3(.955,.593,.349),detalhe);
		vec3 cinza = mix(vec3(.014,.034,.054),vec3(.109,.192,.208),detalhe);
		vec3 nube = mix(mix(creme,cobre,tarde),cinza,noite);
		vec3 brilho = mix(vec3(.93,.79,.51),vec3(.228,.432,.56),noite);
		float halo = pow(s,56.);
		float disco = smoothstep(.99936,.99954,s)*smoothstep(.0,.04,h);
		vec3 radial = cross(luz,EYEDIR);
		vec2 faixa = radial.xy / max(.035,length(radial));
		float raios = smoothstep(.28,.74,ruido(faixa*24.+vento));
		raios *= pow(s,7.)*(1.-halo)*smoothstep(.005,.15,h)*(1.-noite);
		c += brilho*(.37*halo + 1.54*disco + .064*raios);
		if(noite>0.) {
			float e = estrelas(EYEDIR,47.)+estrelas(EYEDIR.xzy,29.)*.55;
			c += noite*smoothstep(.04,.31,h)*e*vec3(.441,.591,.67);
		}
		c = mix(c,nube,nuvens);
		c += brilho*halo*borda*nuvens*.38;
	}
	COLOR = c;
}
