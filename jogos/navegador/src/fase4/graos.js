// Areia seca da enseada: a mesma cor e o mesmo grão no chão e no areal de cavar, para não haver emenda.
export const AREIA_SECA = /* glsl */`
float gh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float gr(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(gh(i),gh(i+vec2(1,0)),q.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),q.x),q.y); }
float altoAreia(vec2 p){ return sin(dot(p,vec2(2.1,8.4))+gr(p*.8)*5.)*.013*smoothstep(.25,.7,gr(p*.31+4.))+gr(p*31.)*.0030+gr(p*3.3)*.018; }
vec3 corAreia(vec2 p){ float o=.5+.5*sin(dot(p,vec2(2.1,8.4))+gr(p*.8)*5.);
  return mix(vec3(.50,.345,.195),vec3(.74,.555,.335),gr(p*.33)*.5+o*.22+.18)*(.74+.30*gr(p*44.)+.22*gr(p*97.)); }
vec3 relevoAreia(vec2 p, vec3 n){ float e=.012, h=altoAreia(p); vec2 g=vec2(altoAreia(p+vec2(e,0.)),altoAreia(p+vec2(0.,e)))-h; return normalize(n-vec3(g.x,0.,g.y)/e*.9); }
`
