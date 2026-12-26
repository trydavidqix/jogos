shader_type spatial;
render_mode cull_back, specular_disabled;
#include "res://arte/shaders/toon.gdshaderinc"
uniform sampler2D mapa : source_color, filter_linear_mipmap_anisotropic;

void fragment() {
    // Conserva as bordas no mip da câmera de jogo, sem recortar a silhueta.
    vec3 tinta = texture(mapa, UV, -0.46).rgb;
    float mico = step(2.5, UV2.y);
    float pelo = mico * smoothstep(0.21, 0.53, tinta.r - tinta.b);
    float metal = 1.0-step(0.45,abs(UV2.x-3.0));
    float iris = 1.0-step(0.45,abs(UV2.x-4.0));
    float ponto = step(4.5, UV2.x);
    ALBEDO = tinta * mix(vec3(0.945,0.967,0.985),vec3(0.87,0.88,0.94),pelo);
    // Rebote quente de oclusão baixa. O azul da luz ambiente continua nos escuros.
    EMISSION = tinta * (vec3(0.062,0.019,0.004) + pelo*vec3(0.147,0.012,0.0)
                      + vec3(0.25,0.15,0.07)*metal + vec3(0.21,0.095,0.04)*iris + 0.52*ponto);
    ROUGHNESS=1.0;
}

void light() {
    DIFFUSE_LIGHT += luz_toon(NORMAL, LIGHT, VIEW, ATTENUATION, LIGHT_COLOR, borda);
}
