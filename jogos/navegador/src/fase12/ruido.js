// Ruído e céu do Abismo, partilhados pelo céu da cena e pelos quadros.
export const RUIDO=`
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.7));}
float rn(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h1(i),h1(i+vec2(1,0)),q.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),q.x),q.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*rn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`
// Noite funda com véus de aurora; força 1 quando a luz do farol fica livre.
export const NOITE=`vec3 noiteCeu(vec3 d,float t,float forca){
  float h=max(d.y,0.),a=atan(d.x,-d.z);
  vec3 c=mix(vec3(.034,.056,.125),vec3(.010,.013,.042),smoothstep(0.,.5,h));
  float f=fbm(vec2(a*1.6+t*.012,h*.9+3.)),v=fbm(vec2(a*7.+f*4.,h*.5+t*.02)),w=smoothstep(.06,.24,h+.05*f)*smoothstep(.80,.24,h);
  c+=mix(vec3(.05,.42,.36),vec3(.42,.16,.58),smoothstep(.12,.5,h+.2*f))*smoothstep(.36,.74,v)*w*(.55+1.5*forca);
  c+=vec3(.16,.08,.30)*f*smoothstep(.6,.1,h)*.5;
  vec2 k=vec2(a,d.y)*95.;float e=h1(floor(k));c+=smoothstep(.985,1.,e)*smoothstep(.45,.0,length(fract(k)-.5))*vec3(.8,.85,1.)*(.7+.3*sin(t*1.2+e*900.))*smoothstep(.0,.15,h);
  return c;}`
