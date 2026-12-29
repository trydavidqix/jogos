#include "res://mundo/vila/pigmento.gdshaderinc"
// Cor do prado num ponto do mundo: o chao e a erva usam a mesma, por isso fundem-se.
vec3 prado(vec3 q){
	vec3 a=aquarela(q*.42);
	vec3 b=aquarela(q*1.7+vec3(31.,0.,7.));
	vec3 c=mix(vec3(.098,.200,.036),vec3(.255,.335,.062),smoothstep(-1.1,1.2,a.g+.35*b.r));
	c=mix(c,vec3(.400,.360,.110),smoothstep(.55,1.6,a.b+.3*b.g)*.7);
	return c;
}
