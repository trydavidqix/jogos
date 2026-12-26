// As mesmas tintas servem ao horizonte e ao seu reflexo no mar.
// Hora da história, contínua entre dia (0), poente (1) e noite (2).
#include "res://arte/shaders/ruido.gdshaderinc"
uniform float hora = 0.0;

vec3 astro(float tarde, float noite) {
	vec3 sol = vec3(-.670, .602, .435);
	vec3 poente = vec3(.122, .247, -1.);
	vec3 lua = vec3(-.045, .447, -1.);
	return normalize(mix(mix(sol, poente, tarde), lua, noite));
}

vec3 atmosfera(float altura, float alinhamento, float tarde, float noite) {
	float h = clamp(altura, 0., 1.);
	vec3 dia = mix(vec3(.047, .218, .401), vec3(.588, .772, .766), exp(-vec3(6.32,5.25,4.52)*h));
	dia += vec3(.188, .161, .112)*pow(alinhamento, 8.);
	vec3 ouro = mix(vec3(.131,.12,.166),vec3(.635,.327,.168), exp(-5.4*h));
	ouro += vec3(.253,.153,.102)*pow(alinhamento, 7.);
	vec3 luar = mix(vec3(.003,.018,.036),vec3(.029,.092,.114),exp(-5.63*h));
	luar += vec3(.029,.069,.081)*pow(alinhamento, 19.);
	// O último resto de luz no horizonte surge entre o poente e a noite.
	vec3 cobre = vec3(.169,.028,.011)*exp(-9.0*h)*(4.*noite*(1.-noite));
	return mix(mix(dia,ouro,tarde),luar,noite)+cobre;
}

