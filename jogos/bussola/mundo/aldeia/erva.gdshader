shader_type spatial;
render_mode cull_disabled, specular_disabled, world_vertex_coords;
#include "campo.gdshaderinc"
#include "res://mundo/vegetacao/vento.gdshaderinc"

global uniform mat4 passos_menino;
global uniform mat4 passos_mico;
varying vec3 solo;
varying vec4 efeito;

vec3 afastar(vec3 base, mat4 passos, float raio) {
	vec3 melhor = vec3(0.);
	vec4 a = passos[0];
	for (int i=1;i<4;i++) {
		vec4 b = passos[i];
		vec3 segmento = b.xyz-a.xyz;
		float t = clamp(dot(base-a.xyz,segmento)/max(.001,dot(segmento,segmento)),0.,1.);
		if (dot(segmento,segmento)>3.) t = a.w>0. ? 0. : 1.;
		vec4 contato = mix(a,b,t);
		vec3 d = base-contato.xyz;
		float peso = contato.w * (1.-smoothstep(.06,raio,length(d)));
		if (peso>melhor.z) melhor = vec3(d.xz/max(length(d.xz),.04),peso);
		a = b;
	}
	return melhor;
}

void vertex(){
	vec3 pe = MODEL_MATRIX[3].xyz;
	float d = distance(pe,CAMERA_POSITION_WORLD);
	float semente = fract(dot(pe.xz,vec2(13.357,29.692)));
	float fim = (COLOR.g<.25 ? 17. : 27.) + 6.*semente;
	float longe = smoothstep(fim*.59,fim,d);
	vec3 ar = vec3(0.);
	if (d<fim) ar = vento_em(pe.xz);
	ar.xy *= min(1.,1.35/max(.001,length(ar.xy)));
	float h = VERTEX.y-pe.y;
	float dobra = UV.y*h;
	VERTEX.xz += ar.xy*dobra*.61;
	VERTEX.y -= dot(ar.xy,ar.xy)*dobra*.14;
	// Só os tufos a um passo de algum contato precisam percorrer os segmentos.
	if (d<fim && (distance(pe,passos_menino[0].xyz)<4. || distance(pe,passos_mico[0].xyz)<4.
			|| distance(pe,passos_menino[2].xyz)<3. || distance(pe,passos_mico[2].xyz)<3.)) {
		vec3 m = afastar(pe,passos_menino,.66);
		vec3 f = afastar(pe,passos_mico,.43);
		vec3 passo = m.z>f.z ? m : f;
		VERTEX.xz += passo.xy*passo.z*dobra*.93;
		VERTEX.y = mix(VERTEX.y, pe.y+h*.16, passo.z);
	}
	VERTEX = mix(VERTEX,pe,longe);
	solo=pe;
	efeito=vec4(UV.y,ar.z,COLOR.b, (semente-.5)*.24+COLOR.r-.91);
}

void fragment(){
	vec3 c = prado(solo);
	float t = efeito.x;
	vec3 topo = c*vec3(1.48,1.43,1.06)+vec3(.049,.05,.009);
	vec3 cor = mix(c*vec3(.49,.61,.59),topo,t*t);
	cor *= 1.+efeito.w;
	cor = mix(cor,vec3(.49,.36,.107)+t*.048,efeito.z*.78);
	cor += vec3(.26,.26,.047)*efeito.y*t*t;
	ALBEDO = velar(cor);
	NORMAL = VIEW_MATRIX[1].xyz;
	ROUGHNESS = 1.;
}
void light(){
	float contra = pow(max(0.,dot(-VIEW,LIGHT)),3.);
	DIFFUSE_LIGHT += (.91+.67*contra*efeito.x)*ATTENUATION*LIGHT_COLOR/PI;
}
