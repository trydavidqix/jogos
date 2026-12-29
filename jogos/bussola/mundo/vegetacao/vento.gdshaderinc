// Coordenadas mundiais, XZ em metros. Também serve a panos e partículas.
// brisa = direção, intensidade, relógio. rajada = avanço, ganho, turbulência, m/s.
global uniform vec4 brisa;
global uniform vec4 rajada;

float curva_vento(float lateral, float t) {
	return 1.85 * sin(lateral * .36 + t * .67) + .58 * sin(lateral * .91 - t);
}

float frente_vento(vec2 ponto) {
	float lateral = dot(ponto, vec2(-brisa.y, brisa.x));
	float trilha = dot(ponto, brisa.xy) - rajada.x;
	float curva = curva_vento(lateral, brisa.w);
	float faixa = cos((trilha + curva) * .18);
	return smoothstep(.57, .995, faixa) * (.8 + .2 * sin(lateral * .21 + brisa.w * .62)) * rajada.y;
}

// XY = inclinação horizontal, Z = passagem da crista.
vec3 vento_em(vec2 ponto) {
	float pulso = frente_vento(ponto);
	float redemoinho = sin(dot(ponto, vec2(1.37, .82)) - brisa.w * 4.1)
		+ .54 * cos(dot(ponto, vec2(-2.87, 2.66)) + brisa.w * 6.3);
	vec2 lado = vec2(-brisa.y, brisa.x);
	return vec3(brisa.xy * (.19 + .85 * pulso) + (lado + brisa.xy) * (.085 + .07 * pulso)
		* redemoinho * rajada.z, pulso) * brisa.z;
}
