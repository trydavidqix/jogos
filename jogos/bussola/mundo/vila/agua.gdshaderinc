// A mesma superfície acompanha a história toda. A maré mantém a fase
// e a altura do barco. Só a reflexão e a cor mudam com a hora.
#include "res://mundo/vila/atmosfera.gdshaderinc"

uniform sampler2D fundo : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform sampler2D prof : hint_depth_texture, filter_nearest, repeat_disable;
uniform sampler2D relevo : filter_linear, repeat_disable;
uniform float lado = 220.0;
uniform vec2 amarra;
uniform float giro_amarra = 0.;
uniform float mar_alto = 0.; // 1 na travessia: fora do mapa da enseada a agua e funda
varying vec3 mundo;

void vertex() {
	mundo = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz;
	VERTEX.y += .10*sin(mundo.x*.25+TIME*.9)+.07*sin(mundo.z*.4-TIME*1.2);
	mundo.y = (MODEL_MATRIX * vec4(VERTEX, 1.)).y;
}

float profundidade(vec2 uv, mat4 inv) {
	vec4 p = inv * vec4(uv*2.-1.,textureLod(prof,uv,0.).r,1.);
	return -p.z/max(.00001,p.w);
}

// Reflexos curtos da amurada e dos cascos. Busca só a silhueta próxima,
// com transição suave para o céu na borda do quadro e longe da margem.
vec4 arredores(vec3 pos,vec3 raio, mat4 proj, mat4 inv) {
	float melhor = 0.;
	vec2 escolha = vec2(0.);
	float passo = .26;
	for(int i=0;i<6;i++) {
		vec3 ponto = pos + raio*passo;
		vec4 tela = proj*vec4(ponto,1.);
		vec2 uv = .5+.5*tela.xy/max(tela.w,.01);
		float borda = max(abs(uv.x-.5),abs(uv.y-.5));
		float erro = abs(profundidade(uv,inv)+ponto.z);
		float peso = (1.-smoothstep(.06,.118+.36*passo,erro))*(1.-smoothstep(.43,.5,borda));
		peso *= 1.-smoothstep(3.,11.,passo);
		if(peso>melhor) {
			escolha=uv;
			melhor=peso;
		}
		passo *= 1.94;
	}
	return vec4(textureLod(fundo,escolha,2.38).rgb,melhor);
}

void fragment() {
	vec2 p = mundo.xz;
	float longe = length(VERTEX);
	vec3 olho = normalize(CAMERA_POSITION_WORLD-mundo);
	float tarde = smoothstep(0.,1.,hora);
	float noite = smoothstep(1.,2.,hora);
	vec3 sol = astro(tarde,noite);
	float leito = max(0.,mundo.y-texture(relevo,p/lado+.5).r);
	float alto = mar_alto*smoothstep(.36,.47,p.y/lado);
	leito = mix(leito,14.,alto);
	float espessura = max(0.,profundidade(SCREEN_UV,INV_PROJECTION_MATRIX)+VERTEX.z);

	// Ondulações longas, pequenas cristas de vento e manchas de corrente.
	// As frequências altas desaparecem antes de ficarem menores que um pixel.
	float pixel = max(length(dFdx(p)),length(dFdy(p)));
	float perto = (1.-smoothstep(18.,68.,longe))*(1.-smoothstep(.136,.667,pixel));
	float tinta = fbm(p*.167+vec2(.036,-.018)*TIME);
	float ondula = ruido(p*vec2(.62,1.56)+vec2(.098,-.61)*TIME);
	ondula = mix(ondula,.5,smoothstep(.35,1.17,pixel));
	float crista = ruido(p*vec2(1.87,4.61)+vec2(-.43,.89)*TIME+ondula*.37);
	float espuma_fina = ruido(p*vec2(5.47,8.17)-vec2(.39,.91)*TIME+tinta*1.3);
	espuma_fina = mix(espuma_fina,.5,smoothstep(.062,.253,pixel));
	vec2 dobra = vec2(ondula,tinta) - .5;
	dobra += perto*(vec2(espuma_fina,crista)-.5)*vec2(.43,.81);
	dobra += vec2(sin(p.x*.95+p.y*.41+TIME),cos(p.y*1.62-p.x*.27-TIME*1.4+tinta*3.47))*.115*(1.-smoothstep(.23,1.05,pixel));
	vec3 normal = normalize(vec3(dobra.x*.216,1.,dobra.y*.336));
	vec3 raio = reflect(-olho,normal);
	float rasante = 1.-clamp(dot(olho,normal),0.,1.);
	float fresnel = .052+.77*pow(rasante,4.2);
	float alinhamento = clamp(dot(raio,sol),0.,1.);
	vec3 reflexo = atmosfera(abs(raio.y),alinhamento,tarde,noite);
	reflexo *= .68+.21*tinta;
	float perto_cais = (1.-smoothstep(25.,57.,longe))*smoothstep(.02,.14,raio.y);
	if(perto_cais>.001) {
		vec4 local = arredores(VERTEX,mat3(VIEW_MATRIX)*raio,PROJECTION_MATRIX,INV_PROJECTION_MATRIX);
		reflexo = mix(reflexo,local.rgb,.87*local.a*perto_cais);
	}

	// Refração da areia e degraus submersos. Recusa a amostra se a distorção
	// alcançar um pixel de primeiro plano, para não duplicar o barco.
	vec2 uv = SCREEN_UV+dobra*vec2(.018,.035)*smoothstep(.0,.82,espessura);
	float caminho = profundidade(uv,INV_PROJECTION_MATRIX)+VERTEX.z;
	if(caminho<0.) {uv=SCREEN_UV; caminho=espessura;}
	vec3 areia = textureLod(fundo,uv,clamp(.19+.52*caminho,0.,2.8)).rgb;
	float espelho = caminho*clamp(olho.y,.16,1.);
	float visivel = exp(-1.06*espelho-.162*caminho);
	areia *= mix(vec3(1.),vec3(.55,.91,.887),smoothstep(.0,1.82,caminho));
	float coluna = mix(leito,min(espelho,leito),.22)+tinta*.54;
	vec3 baia = mix(vec3(.18,.554,.471),vec3(.062,.35,.365),smoothstep(.31,5.,coluna));
	baia = mix(baia,vec3(.024,.158,.24),smoothstep(3.6,10.8,coluna));
	baia *= .68+.42*tinta+.19*ondula+.08*perto*(crista-.5);
	vec3 cor = mix(baia,baia*vec3(.71,.473,.487)+vec3(.044,.018,.032),tarde);
	cor = mix(cor,baia*vec3(.092,.123,.151),noite);
	// No mar aberto o casco mergulhado toma a cor da agua: nada de manchas pretas na linha de agua
	areia = mix(areia,max(areia*.6,cor*.62),alto);
	cor = mix(cor,areia,visivel);

	// Oclusão de contato da pedra e do casco, em coordenadas da enseada.
	vec2 q = p-amarra+dobra*.33;
	q = vec2(q.x*cos(giro_amarra)-q.y*sin(giro_amarra),q.x*sin(giro_amarra)+q.y*cos(giro_amarra));
	float barco = 1.-smoothstep(.73,1.48,length(q*vec2(.41,.89)));
	float molhe = (1.-smoothstep(1.33,2.76,abs(p.x+10.+dobra.x*.31)))*(1.-smoothstep(18.9,20.36,p.y));
	float muro = (1.-smoothstep(5.,7.14,p.y+.53*dobra.x))*(1.-smoothstep(17.,18.5,abs(p.x)));
	float sombra = max(max(barco*.71,molhe*.57),muro*.56);
	cor = mix(cor,reflexo,fresnel*(.66+.34*smoothstep(0.,.66,espessura)));
	cor *= 1.-sombra;
	vec3 sol_cor = mix(mix(vec3(.95,.83,.62),vec3(1.,.51,.192),tarde),vec3(.14,.258,.305),noite);
	float brilho = .213*pow(alinhamento,34.)+.775*smoothstep(.991,.9992,alinhamento);
	cor += sol_cor*brilho*(1.-sombra);
	// Fragmentos âmbar dos dois lampiões da taverna.
	vec2 raias = abs(p.x+vec2(-1.936,1.936)+1.62*dobra.x);
	float cais = (1.-smoothstep(.07,1.27,min(raias.x,raias.y)))*(1.-smoothstep(.0,4.,abs(p.y-5.)));
	cor += vec3(.56,.203,.037)*cais*smoothstep(.58,1.16,hora)*smoothstep(.46,.79,crista*.58+ondula*.42);

	// Espuma somente em contato com a margem, lajes ou cascos.
	float marola = leito+.21*(ondula-.47)+.10*(crista-.51);
	float quebra = 1.-smoothstep(.017,.124,marola);
	float filete = 1.-smoothstep(.013,.072+.066*tinta,espessura+.095*(crista-.5));
	float gotas = smoothstep(.49,.74,espuma_fina)*smoothstep(.31,.67,ondula)*(1.-smoothstep(.1,.77,espessura))*(1.-.9*alto);
	float espuma = max(max(.81*filete,.76*quebra),gotas)*(.32+.68*smoothstep(.13,.74,espuma_fina));
	vec3 sal = mix(mix(vec3(.78,.875,.80),vec3(.61,.427,.277),tarde),vec3(.096,.159,.188),noite);
	ALBEDO = mix(cor,sal,espuma);
}
