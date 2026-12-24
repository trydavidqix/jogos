// Os quadros que mudam o mundo. A cena é uma só; aqui, cada ponto da imagem descobre
// por que molduras o olhar passou e é repintado no estilo desse mundo:
// 0 abismo, 1 pincel, 2 gravura em madeira, 3 quadradinhos, 4 giz na lousa.
import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {QUADROS,PASSAGEM} from './plano.js'
import {RUIDO,NOITE} from './ruido.js'
const COMUM=`varying vec2 u;uniform vec2 res;uniform float t;
${RUIDO}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}`
const VER=`uniform sampler2D P;uniform mat4 inv,mundo;uniform vec3 olho;
float cru(vec2 q){return texture2D(P,q).r;}
vec3 ver(vec2 q,float d){vec4 p=inv*vec4(vec3(q,d)*2.-1.,1.);return p.xyz/p.w;}
float zd(vec2 q){return -ver(q,cru(q)).z;}`
// Primeiro passo: descobre o estilo, põe o céu e a paleta de cada mundo. Alfa guarda o estilo.
const BASE=`${COMUM}${VER}${NOITE}
uniform sampler2D C;uniform vec4 quadros[4];uniform float giz,noite,apaga,fimQ;uniform int base;
vec3 ceu(int e,vec3 d){
  float h=max(d.y,0.),a=atan(d.x,-d.z);
  if(e==0){
    return noiteCeu(d,t,0.);
  }
  if(e==1){
    vec3 c=mix(vec3(.99,.76,.56),mix(vec3(.80,.66,.84),vec3(.42,.55,.86),smoothstep(.2,.62,h)),smoothstep(0.,.27,h));
    float n=fbm(vec2(a*3.2+t*.006,h*8.)),m=smoothstep(.45,.68,n)*smoothstep(.02,.12,h);
    c=mix(c,mix(vec3(.72,.52,.70),vec3(1.,.91,.76),smoothstep(.42,.75,fbm(vec2(a*3.2+.2,h*8.+.35)))),m*.9);
    float s=length(vec2(a+.30,(h-.21)*1.05));c=mix(c,vec3(1.,.95,.72),smoothstep(.085,.06,s));c+=vec3(.35,.20,.05)*smoothstep(.6,.05,s);
    return min(c,vec3(1.));
  }
  if(e==2){
    vec3 papel=vec3(.93,.87,.73),c=mix(vec3(.95,.72,.54),papel,smoothstep(.0,.11,h));
    c=mix(c,vec3(.45,.62,.66),smoothstep(.16,.42,h)*.75);c=mix(c,vec3(.10,.20,.36),smoothstep(.36,.62,h));
    float s=length(vec2(a+.30,(h-.24)*1.05));c=mix(c,vec3(.80,.17,.11),smoothstep(.092,.088,s));
    for(int i=0;i<4;i++){float f=float(i),y=.10+.085*f,q=(h-y-.008*sin(a*5.+f*2.))/.018,l=smoothstep(.30,.5,rn(vec2(a*2.1+f*7.3+t*.008,f)));
      float n=smoothstep(1.,.86,abs(q)+(1.-l)*2.);c=mix(c,papel*1.04,n);c=mix(c,vec3(.13,.20,.32),n*smoothstep(.70,.92,abs(q)+(1.-l)*2.)*.75);}
    return c;
  }
  if(e==3){
    float s=length(vec2(a+.30,(h-.18)*1.05)),r=step(.5,fract(atan(h-.18,a+.30)*3.8197+t*.02));
    vec3 c=mix(vec3(1.,.83,.16),vec3(1.,.55,.13),r);
    c=mix(vec3(.13,.66,.92),c,smoothstep(.62,.60,s+.03*sin(a*20.)));c=mix(c,vec3(1.,.97,.80),smoothstep(.115,.112,s));
    // Nuvens gordas de banda desenhada.
    float n=-1.;for(int i=0;i<5;i++){float f=float(i);vec2 o=vec2(-1.25+f*.62+.16*sin(f*3.),.30+.09*sin(f*5.));for(int k=0;k<4;k++){float g=float(k);n=max(n,.075+.03*sin(g*2.+f)-length(vec2(a-o.x-(g-1.5)*.085,(h-o.y-.02*sin(g*3.))*1.3)));}}
    c=mix(c,vec3(.05),smoothstep(-.010,-.008,n));c=mix(c,vec3(1.),smoothstep(-.001,.001,n));return c;
  }
  // Céu de giz: sol com raios tortos e nuvens de contorno.
  vec2 p=vec2(a+.30,(h-.20)*1.05);float s=length(p),g=atan(p.y,p.x),f=0.;
  f=max(f,smoothstep(.007,.002,abs(s-.075-.003*sin(g*5.))));f=max(f,.45*smoothstep(.075,.06,s)*smoothstep(.4,.7,fract((p.x+p.y)*48.)));
  f=max(f,smoothstep(.10,.03,abs(fract(g*2.2282)-.5))*step(.10,s)*step(s,.135+.02*sin(g*9.)));
  float n=-1.;for(int i=0;i<5;i++){float k=float(i);vec2 o=vec2(-1.15+k*.62+.16*sin(k*3.),.33+.09*sin(k*5.));for(int q=0;q<4;q++){float z=float(q);n=max(n,.075+.03*sin(z*2.+k)-length(vec2(a-o.x-(z-1.5)*.085,(h-o.y-.02*sin(z*3.))*1.3)));}}
  return max(vec3(1.,.83,.35)*f,vec3(smoothstep(.0055,.002,abs(n))));
}
void main(){
  float d=cru(u);bool longe=d>.999999;
  vec3 v=ver(u,longe?.9999:d),w=(mundo*vec4(v,1.)).xyz,dir=normalize(w-olho);if(longe)w=olho+dir*900.;
  int e=base;float luzQ=0.;
  for(int i=0;i<4;i++){
    vec4 q=quadros[i];
    if(olho.z>q.y&&w.z<q.y){
      vec3 k=mix(olho,w,(olho.z-q.y)/(olho.z-w.z));
      if(abs(k.x-q.x)<${PASSAGEM.meia.toFixed(2)}&&k.y>-.3&&k.y<${PASSAGEM.alto.toFixed(2)}&&q.w>.5)e=i+1;
    }
    // A pintura ilumina o chão à sua frente.
    if(q.w>.5&&w.z>q.y)luzQ+=exp(-length((w-vec3(q.x,1.6,q.y))*vec3(.32,.30,.20))*1.25)*1.4;
  }
  if(giz>.5)e=4;
  vec3 c=texture2D(C,u).rgb;float l=lum(c);
  if(longe&&giz<.5)c=ceu(e,dir);
  else if(e==0&&noite>.5){
    vec3 n=pow(c,vec3(1.35))*vec3(.13,.21,.40)+vec3(.006,.010,.024);
    float brasa=smoothstep(.75,1.,l);c=mix(n,c*vec3(1.,.90,.74),clamp(luzQ*.72+brasa*.5,0.,.9));
    c=mix(c,vec3(.030,.048,.105),smoothstep(18.,95.,length(w-olho))*.85);
  }else if(e==1){
    c=mix(vec3(l),c,1.6)*.90;c=mix(c*vec3(.72,.66,1.22)+vec3(.07,.03,.15),c*vec3(1.10,1.0,.86)+vec3(.05,.03,.0),smoothstep(.12,.55,l));
    c=mix(c,vec3(.78,.66,.80),smoothstep(40.,260.,length(w-olho))*.55);
  }else if(e==2){
    c=mix(vec3(l),c,1.25);c=mix(c,vec3(.36,.55,.64),smoothstep(35.,260.,length(w-olho))*.62);
  }else if(e==3){c=mix(vec3(l),c,2.0);c=mix(c,vec3(.30,.36,.86)*(.6+l),smoothstep(35.,230.,length(w-olho))*.7);}
  gl_FragColor=vec4(clamp(c,0.,1.),float(e)/8.);
}`
// Segundo passo, a meia resolução: cor macia e direção das formas, para guiar o pincel.
const GUIA=`${COMUM}uniform sampler2D A;uniform vec2 px;
void main(){vec3 s=vec3(0.);float g[9];int n=0;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=texture2D(A,u+vec2(x,y)*px*2.2).rgb;g[n++]=lum(c);s+=c;}
  float a=g[2]+2.*g[5]+g[8]-g[0]-2.*g[3]-g[6],b=g[6]+2.*g[7]+g[8]-g[0]-2.*g[1]-g[2],m=length(vec2(a,b));
  gl_FragColor=vec4(s/9.,m<.10?1.:fract(atan(b,a)/3.14159265+.5)*.98);}`
const FIM=`${COMUM}${VER}
uniform sampler2D A,G;uniform float giz,apaga,calmo;uniform vec4 parede;
float papel(vec2 p){return rn(p*vec2(.35,1.9))*.5+rn(p*vec2(1.7,.4)+9.)*.5;}
// Contorno: dobra na distância e troca brusca de cor.
float linha(vec2 q,float r,float corte){
  vec2 o=r/res;float z=zd(q),a=zd(q+vec2(o.x,0.)),b=zd(q-vec2(o.x,0.)),c=zd(q+vec2(0.,o.y)),d=zd(q-vec2(0.,o.y));
  z=min(z,2000.);a=min(a,2000.);b=min(b,2000.);c=min(c,2000.);d=min(d,2000.);
  float e=(abs(a+b-2.*z)+abs(c+d-2.*z))/min(z,min(min(a,b),min(c,d)));
  float meio=smoothstep(5.,12.,z)*smoothstep(75.,50.,z); // ervas ao longe não viram borrão de tinta
  vec3 k=texture2D(A,q+vec2(o.x,0.)).rgb-texture2D(A,q-vec2(o.x,0.)).rgb,j=texture2D(A,q+vec2(0.,o.y)).rgb-texture2D(A,q-vec2(0.,o.y)).rgb;
  return max(smoothstep(.035+.24*meio,.11+.5*meio,e),smoothstep(corte,corte*1.8,length(k)+length(j))*(1.-.6*meio));
}
vec3 pincel(vec2 p){
  float S=res.y/1080.,perto=smoothstep(4.,11.,zd(u));vec3 c=texture2D(G,u).rgb;float alt=0.;
  for(int L=0;L<4;L++){
    float s=(L==0?58.:L==1?34.:L==2?19.:9.)*S*mix(.50,1.,perto);vec2 b=floor(p/s);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec2 i=b+vec2(x,y),h=h2(i+float(L)*31.),o=(i+.5+(h-.5)*.95)*s,q=o/res;
      vec4 g=texture2D(G,q);vec3 k=L>1?texture2D(A,q).rgb:g.rgb;
      // Sem forma por perto, a pincelada segue um redemoinho calmo.
      float a=g.a>.99?.35+1.7*(rn(o*.0042/S)-.5)+(h.x-.5)*.5:g.a*3.14159-1.5708+1.5708+(h.x-.5)*.35;
      vec2 e=p-o;e=mat2(cos(a),sin(a),-sin(a),cos(a))*e;e/=s*vec2(1.02,.38+.18*h.y);
      float cerdas=rn(vec2(e.x*1.6+h.x*90.,e.y*6.+h.y*50.)),m=1.-max(abs(e.x)*.95+cerdas*.28,abs(e.y)*1.05);
      m=smoothstep(.02,.16,m)*(L==3?mix(.85,.40,perto):.94);
      k*=1.+(h.y-.5)*.26;k+=(h.x-.5)*vec3(.12,.0,-.13);
      c=mix(c,k,m);alt=mix(alt,(cerdas-.5)*.9+e.y*.42,m);
    }
  }
  return c*(1.+alt*.24);
}
vec3 gravura(vec2 p){
  float S=res.y/1080.;vec3 c=mix(texture2D(G,u).rgb,texture2D(A,u).rgb,.45);bool longe=cru(u)>.999999;
  if(!longe){float l=lum(c),n=floor(l*5.+.5)/5.;c*=mix(1.,(n+.05)/(l+.05),.85);l=lum(c);
    vec3 s=c-l;c=l+s*.95;
    // Poucas tintas: azul da Prússia nas sombras, papel nas luzes.
    c=mix(c,mix(vec3(.10,.19,.33),vec3(.97,.90,.75),smoothstep(.04,.85,l)),.42);}
  float veio=rn(vec2(p.x*.006/S,p.y*.10/S+3.*rn(p*.004/S)));c*=.93+.12*veio;
  float k=linha(u,1.35*S,.34)*(longe?.25:1.);c=mix(c,mix(vec3(.075,.10,.17),c*.35,.35),k*.88);
  return c*(.93+.11*papel(p/S*.55));
}
vec3 quadradinhos(vec2 p){
  float S=res.y/1080.;vec3 c=mix(texture2D(G,u).rgb,texture2D(A,u).rgb,.6);bool longe=cru(u)>.999999;float l=lum(c);
  vec2 q=mat2(.7071,.7071,-.7071,.7071)*p/(8.*S),f=fract(q)-.5;
  if(!longe){
    float n=l<.13?.26:l<.30?.52:l<.55?.80:.99;c=clamp(c/(max(max(c.r,c.g),c.b)+.03),0.,1.);c=mix(c,floor(c*4.+.5)/4.,.6)*n;c=pow(max(c,0.),vec3(.88));
    float r=.60*sqrt(clamp(1.-l*1.75,0.,1.)),d=smoothstep(r+.07,r-.07,length(f));c=mix(c,c*vec3(.42,.36,.55),d*.75);
  }else{float r=.42*smoothstep(.0,.9,1.-u.y);c=mix(c,c*vec3(1.,.86,.72),smoothstep(r+.07,r-.07,length(f))*.55);}
  c=mix(c,vec3(.03,.025,.05),linha(u,(cru(u)>.999999?1.6:2.3)*S,.50));
  return c*(.97+.05*rn(p*.7));
}
vec3 lousa(vec2 p){
  float S=res.y/1080.;vec2 m=p/S;float some=0.;
  if(giz>.5){ // a lousa anda com o mundo, não com a tela
    m=parede.xy+(u-.5)*parede.zw;some=smoothstep(.6,-1.3,m.x-apaga);m*=62.;
  }
  float f=fbm(m*vec2(.0032,.0085)+4.),riscado=rn(vec2(m.x*.012+m.y*.02,m.y*.14+2.*rn(m*.01)));
  vec3 b=mix(vec3(.060,.105,.090),vec3(.150,.215,.190),f*.95+riscado*.18);
  float treme=calmo>.5?0.:floor(t*5.);vec2 o=(vec2(rn(m*.045+treme*7.),rn(m*.045+treme*7.+40.))-.5)*2.6/res*S,q=u+o;
  vec3 c=texture2D(A,q).rgb;float l=lum(c),z=zd(q);
  float grao=smoothstep(.20,.62,rn(m*.62)*.55+rn(m*1.45+8.)*.55),pe=smoothstep(.10,.55,rn(m*.9+3.));
  vec3 tinta=c/(max(max(c.r,c.g),c.b)+.02);tinta=mix(vec3(.95,.95,.90),tinta,smoothstep(.10,.45,max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b))*.72);
  float forca;
  bool corpo=giz<.5||z<PLANO;
  if(corpo&&cru(q)<.999999){
    float k=linha(q,1.7*S,.30),h=smoothstep(.62,.22,abs(fract((m.x+m.y*(l>.5?1.:-.8))*.055)-.5)*2.*(.75+.5*l));
    forca=max(k*1.05,h*mix(.50,.13,giz)*smoothstep(.05,.5,l)+.09+mix(.20,.62,giz)*l)*mix(.35,1.,grao);
    if(giz<.5)forca*=1.-.55*smoothstep(30.,150.,z);
  }else forca=l*1.12*mix(.42,1.,grao)*(giz>.5?1.:0.);
  if(giz<.5&&cru(q)>.999999)forca=max(linha(q,1.7*S,9.)*grao,l*1.2*mix(.4,1.,grao));
  // Depois do feltro só fica um fantasma arrastado.
  if(giz>.5&&!(z<PLANO)){
    vec3 r=vec3(0.);for(int i=1;i<6;i++)r+=texture2D(A,q-vec2(float(i)*.007,-.0012*float(i))).rgb;
    float fan=lum(r/5.)*.28*smoothstep(.25,.7,riscado);forca=mix(forca,fan,some);b+=some*vec3(.035)*smoothstep(.3,.8,riscado);
  }
  float po=smoothstep(.70,.98,rn(m*.33+20.)*rn(m*2.1)*1.7)*.05;
  return mix(b+po,tinta*(.86+.14*pe),clamp(forca,0.,.97));
}
void main(){
  vec4 a=texture2D(A,u);int e=int(a.a*8.+.5);vec2 p=u*res;vec3 c=a.rgb;
  if(e==1)c=pincel(p);else if(e==2)c=gravura(p);else if(e==3)c=quadradinhos(p);else if(e==4)c=lousa(p);
  vec2 q=u-.5;c*=1.-smoothstep(.40,.98,length(q*vec2(1.,.9)))*(e==0?.45:.22);
  gl_FragColor=vec4(c+(h1(gl_FragCoord.xy+fract(t))-.5)/220.,1.);
}`.replaceAll('PLANO','plano').replace('uniform vec4 parede;','uniform vec4 parede;uniform float plano;')
export function criarEstilos(renderer,imagem,cam){
  const rt=(d=false)=>new T.WebGLRenderTarget(4,4,{depthBuffer:d,type:T.UnsignedByteType})
  const cor=rt(),base=rt(),guia=rt(),quad=new FullScreenQuad()
  for(const r of [base])r.texture.minFilter=r.texture.magFilter=T.LinearFilter
  const U={t:{value:0},res:{value:new T.Vector2()},P:{value:imagem.profundidade},inv:{value:cam.projectionMatrixInverse},mundo:{value:cam.matrixWorld},olho:{value:cam.position},
    giz:{value:0},apaga:{value:0},noite:{value:0},calmo:{value:0},parede:{value:new T.Vector4()},plano:{value:11.6}}
  const mat=(f,extra)=>new T.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:f,uniforms:{...U,...extra},depthTest:false,depthWrite:false,toneMapped:false})
  const quadros=QUADROS.map(q=>new T.Vector4(q.x,q.z,0,1))
  const mBase=mat(BASE,{C:{value:cor.texture},quadros:{value:quadros},base:{value:0},fimQ:{value:0}})
  const mGuia=mat(GUIA,{A:{value:base.texture},px:{value:new T.Vector2()}}),mFim=mat(FIM,{A:{value:base.texture},G:{value:guia.texture}})
  const passar=(m,r)=>{quad.material=m;renderer.setRenderTarget(r);quad.render(renderer)}
  return {U,quadros,
    tamanho(w,h){U.res.value.set(w,h);cor.setSize(w,h);base.setSize(w,h);guia.setSize(w>>1,h>>1);mGuia.uniforms.px.value.set(2/w,2/h)},
    // j: o jogo; aberto(i) diz se a moldura i já mostra o mundo seguinte.
    desenhar(t,foco,j,aberto){
      const g=j.modo==='galeria',c=j.modo==='giz'
      if(!g&&!c)return imagem.desenhar(t,foco)
      U.t.value=t%600;U.giz.value=c?1:0;U.noite.value=1
      quadros.forEach((q,i)=>{q.w=aberto(i)?1:0})
      mBase.uniforms.base.value=c?4:QUADROS.filter(q=>cam.position.z<q.z).length
      if(c){ // retângulo da lousa que a câmera vê, em metros
        const d=cam.position.x+1.2,h=2*d*Math.tan(cam.fov*Math.PI/360)
        U.plano.value=d-.45;U.parede.value.set(-cam.position.z,cam.position.y,h*cam.aspect,h)
      }
      imagem.desenhar(t,foco,cor);passar(mBase,base);passar(mGuia,guia);passar(mFim,null)
    }
  }
}
