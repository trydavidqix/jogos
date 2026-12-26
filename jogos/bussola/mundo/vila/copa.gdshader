shader_type spatial;
render_mode cull_disabled, specular_disabled, world_vertex_coords;

uniform sampler2D mapa : source_color, filter_linear_mipmap, repeat_disable;
uniform bool palma = false;
uniform bool moita = false;
varying vec3 rumo;
varying float folha;
varying float mancha;
varying float variacao;

void vertex() {
	vec3 p = VERTEX;
	variacao = sin(dot(MODEL_MATRIX[3].xz, vec2(3.66, 5.42)));
	float marola = sin(dot(p.xz, vec2(.91, .53)) - TIME * 1.94);
	float vento = sin(dot(p.xz, vec2(1.38, -.74)) - TIME * 2.71 + marola);
	float rajada = smoothstep(-.15,.88,.5 * (marola + vento));
	float balanco = .044 * marola + .079 * rajada;
	mancha = sin(dot(p,vec3(3.67,1.81,-2.61))) * cos(dot(p,vec3(1.71,2.1,3.98)));
	folha = moita ? .41 * COLOR.r : COLOR.b;
	VERTEX += vec3(balanco, -.058 * rajada + .041 * vento, .37 * balanco) * folha;
	rumo = NORMAL;
}

void fragment() {
	vec2 st = palma ? UV : vec2(.001 + UV.x*.498,UV.y);
	vec4 pigmento = texture(mapa,st);
	float afasta = smoothstep(13.,71.,length(VERTEX));
	if(pigmento.a < mix(.47,.23,afasta)) discard;
	float sol = COLOR.r + variacao*.052 + mancha*.097;
	vec3 c = mix(vec3(.015,.083,.045),vec3(.29,.50,.051),smoothstep(.15,.98,sol));
	if(palma) {
		c = mix(vec3(.021,.088,.044),vec3(.194,.389,.080),smoothstep(.035,.75,sol));
		c = mix(c,vec3(.302,.163,.052),smoothstep(.14,.88,COLOR.g)*.79);
		c *= .58 + 1.22*pigmento.g;
	} else {
		c *= .68 + .59*pigmento.g;
	}
	ALBEDO = c;
	NORMAL = normalize((VIEW_MATRIX * vec4(rumo,0.)).xyz);
	ROUGHNESS = 1.;
}

void light() {
	float nl = dot(NORMAL,LIGHT);
	float claro = smoothstep(-.15,.29,nl);
	float reflexo = max(0.,-dot(VIEW,LIGHT));
	float fio = smoothstep(.64,.99,1.-abs(dot(NORMAL,VIEW)));
	DIFFUSE_LIGHT += (.22 + claro*(.54+.17*nl) + .29*reflexo*reflexo*(.41+fio)) * ATTENUATION * LIGHT_COLOR / PI;
}