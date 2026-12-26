shader_type spatial;
render_mode cull_disabled, specular_disabled, world_vertex_coords;
#include "vento.gdshaderinc"
// Um pequeno lote de folhas repousa em pontos reais da malha. A mesma frente
// define a largada em cada ponto. O ciclo termina antes do próximo pulso.
void vertex(){
	vec3 origem = MODEL_MATRIX[3].xyz;
	float s = INSTANCE_CUSTOM.x;
	float duracao = 2.6+s*1.13;
	float velocidade = max(rajada.w,.01);
	float ciclo = TAU/(.18*velocidade);
	float tempo = mod((rajada.x-dot(origem.xz,brisa.xy))/velocidade+.21-.51*s,ciclo);
	// A curva da frente na hora do desprendimento, constante durante a queda.
	float lateral = dot(origem.xz,vec2(-brisa.y,brisa.x));
	float inicio = brisa.w-tempo;
	float curva = curva_vento(lateral,inicio);
	tempo = mod(tempo-curva/velocidade,ciclo);
	duracao = min(duracao,ciclo*.84);
	float t = clamp(tempo/duracao,0.,1.);
	float escala = smoothstep(0.,.08,t)*(1.-smoothstep(.76,1.,t))*clamp(brisa.z*rajada.y*rajada.w,0.,1.);
	float a = s*31.+tempo*4.;
	mat2 rot = mat2(vec2(cos(a),sin(a)),vec2(-sin(a),cos(a)));
	vec3 v = (VERTEX-origem)*escala;
	v.xy = rot*v.xy;
	v.xz = rot*v.xz;
	v.xz += brisa.xy*t*(2.+s*2.)*brisa.z + vec2(-brisa.y,brisa.x)*sin(a)*.37;
	v.y += .13*sin(a*1.44)-t*(.68+.32*t)*INSTANCE_CUSTOM.y;
	VERTEX = origem+v;
}
void fragment(){
	ALBEDO=vec3(.37,.45,.056);
	ROUGHNESS=1.;
}
void light(){
	DIFFUSE_LIGHT += (.46+.63*abs(dot(NORMAL,LIGHT)))*ATTENUATION*LIGHT_COLOR/PI;
}
