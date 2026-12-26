shader_type sky;
#include "res://arte/shaders/ruido.gdshaderinc"
uniform float hora = 0.;
// Pontos em duas escalas no firmamento, fixos em relação ao mundo.
float estrelas(vec3 d, float k) {
	vec2 uv = d.xy / (.54+abs(d.z)) * k;
	if(d.z<0.) uv.x+=431.;
	vec2 id = floor(uv);
	vec2 local = fract(uv)-.5+(vec2(acaso(id),acaso(id+1.))-.5)*.64;
	float raio = .032+.037*acaso(id+451.);
	return step(.877,acaso(id+11.))*(1.-smoothstep(.0,raio,length(local)));
}
uniform vec3 alto : source_color = vec3(0.17, 0.47, 0.83);
uniform vec3 baixo : source_color = vec3(0.70, 0.89, 0.96);
void sky() {
	float h = clamp(EYEDIR.y, 0.0, 1.0);
	vec3 c = mix(baixo, alto, pow(h, 0.55));
	float entardecer = smoothstep(0.,1.,hora);
	float lua = smoothstep(1.,2.,hora);
	float por = entardecer-lua;
	vec3 poente = normalize(vec3(.122,.247,-1.));
	vec3 luar = normalize(vec3(-.045,.244,-1.));
	float s = max(dot(EYEDIR, LIGHT0_DIRECTION), 0.0);
	c = mix(c,vec3(1.17,.503,.171)*exp(-h*4.)+mix(vec3(.273,.101,.224),vec3(.048,.075,.298),smoothstep(.01,.58,h)),entardecer);
	c=mix(c,mix(vec3(.121,.268,.494),vec3(.009,.025,.113),smoothstep(.0,.53,h)),lua);
	if (!AT_CUBEMAP_PASS) {
	float sol = max(dot(EYEDIR,poente),0.);
	c+=por*(vec3(.77,.325,.064)*pow(sol,18.)+vec3(1.0,.883,.408)*smoothstep(.99896,.9991,sol)*2.*(1.-smoothstep(.03,.46,lua)));
	float disco=max(dot(EYEDIR,luar),0.);
	float e = estrelas(EYEDIR,47.)+estrelas(EYEDIR.xzy,29.)*.55;
	c+=lua*(vec3(.21,.335,.47)*pow(disco,82.)+vec3(.93,1.,1.)*(smoothstep(.99917,.99928,disco)*1.61*smoothstep(.35,.76,lua)+smoothstep(.015,.22,h)*e*1.1));
	c += (1.-entardecer)*vec3(1.0, 0.86, 0.6) * (pow(s, 12.0) * 0.16 + smoothstep(0.9993, 0.9996, s) * 2.0);
	// nuvens fofas pintadas: montes de bolas, luz por cima e base azulada
	float a = atan(EYEDIR.x, -EYEDIR.z);
	for (int k = 0; k < 2; k++) {
		float fk = float(k), voltas = 22.0 - fk * 9.0, esc = voltas * 2.6 / TAU, base = 0.045 + fk * 0.17, x = a * esc + TIME * (0.006 + fk * 0.004);
		float y = (h - base) * esc, monte = 0.0, sombra = 0.0;
		if (y < -.16 || y > 1.99) {continue;}
		vec2 perturba = (vec2(fbm(vec2(x, y) * 3.0), fbm(vec2(x, y) * 3.0 + 31.0)) - 0.5) * 0.55;
		for (int i = -1; i <= 1; i++) for (int j = 0; j < 5; j++) {
			float cr = floor(x / 2.6) + float(i), ce = mod(cr, voltas) + fk * 50.0, fj = float(j), tem = step(0.42 + fk * 0.12, acaso(vec2(ce, 3.0 + fk)));
			float r = tem * (0.30 + 0.55 * acaso(vec2(ce, 10.0 + fj))) * (1.0 - abs(fj - 2.0) * 0.2);
			vec2 o = vec2((cr + 0.5) * 2.6 + (fj - 2.0) * 0.52 + acaso(vec2(ce, 20.0 + fj)) * 0.3, r * 0.45 + 0.35 * acaso(vec2(ce, 30.0 + fj)) * (2.0 - abs(fj - 2.0)) * 0.6);
			vec2 q = (vec2(x, y) - o) / max(r, 0.001) + perturba;
			float m = tem * (1.0 - smoothstep(0.90, 1.0, length(q))); monte = max(monte, m); sombra = max(sombra, m * smoothstep(-0.55, 0.35, q.y + q.x * 0.25));
		}
		monte *= smoothstep(-0.02, 0.10, y + (fbm(vec2(x * 2.0, 1.0)) - 0.5) * 0.2);
		vec3 dia=mix(vec3(.74,.86,.95),vec3(1.,.995,.96),sombra);
		vec3 tarde=mix(vec3(.41,.178,.239),vec3(1.36,.659,.315),sombra);
		vec3 noite=mix(vec3(.047,.075,.19),vec3(.187,.299,.509),sombra);
		c=mix(c,mix(mix(dia,tarde,entardecer),noite,lua),monte*( .96-fk*.3)*(1.-.53*lua-.31*por));
	}
	}
	COLOR = c;
}
