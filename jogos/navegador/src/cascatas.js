import * as T from 'three'
import {terreno} from './relevo.js'

const {sin,cos,sqrt,PI}=Math
const finalizar=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`
const ruido=`
  float sorte(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float campo(vec2 p){
    vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(sorte(i),sorte(i+vec2(1.,0.)),u.x),
      mix(sorte(i+vec2(0.,1.)),sorte(i+1.),u.x),u.y);
  }
  float renda(vec2 p){
    return .52*campo(p)+.28*campo(p*2.15+1.6)+.14*campo(p*4.5)+.06*campo(p*9.3);
  }
`

// A linha de água se separa em filetes com velocidades de saída diferentes.
// t é uma fração do tempo de queda livre, inclusive no movimento da espuma.
export function curso(u,t,h,w,fase,camada){
  const lateral=u*w
  const nervura=.069*sin(14*u+fase)+.031*sin(47*u+fase)+.016*cos(75*u)
  const borda=.13*cos(8*u-fase)+.082*sin(19*u+fase)+nervura
  const altura=h+borda
  const duracao=sqrt(2*altura/9.81)
  const tempo=t*duracao
  const velocidade=1.01+.15*sin(u*29+fase)+.13*cos(11*u)+camada*.29
  const y=altura-4.905*Math.max(0,tempo)**2
  const z=tempo*velocidade+.094*camada+.105*sin(12*u+fase)+.053*cos(18*u)+nervura
  const x=lateral*(1+.14*t*t)+.06*sin(fase+24*u)*t+.055*camada*t
  return [x,y,z]
}

function veus(h,w,fase,uniforms){
  const pos=[],uv=[],tipo=[],idx=[]
  function fluxo(a,b,camada,n,m){
    const base=pos.length/3
    for(let i=0;i<=m;i++){
      const t=-.62+1.65*(i/m)
      for(let j=0;j<=n;j++){
        const f=j/n,u=a+(b-a)*f
        pos.push(...curso(u,t,h,w,fase,camada))
        uv.push(u,t);tipo.push(camada,f)
        if(i&&j){
          const k=base+i*(n+1)+j
          idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
        }
      }
    }
  }
  fluxo(-.49,.49,0,96,60)
  for(let i=0;i<11;i++){
    const u=-.49+i*.098+.015*sin(4*i+fase),r=.012+.031*(.5+.5*sin(i*1.92+fase))
    fluxo(u-r,u+r,.51+.49*cos(i*2.37)**2,7,48)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('tipo',new T.Float32BufferAttribute(tipo,2))
  const mat=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      attribute vec2 tipo;varying vec4 v;
      uniform float tempo,fase;
      void main(){
        float t=max(0.,uv.y);
        float ondula=sin(uv.x*56.+fase+tempo*2.7)+.62*cos(uv.x*91.-tempo*4.6);
        vec3 p=position;
        p.x+=t*t*(.084*ondula+.05*sin(25.*uv.y-tempo*11.+tipo.x));
        p.z+=.044*(t+.25)*ondula+.038*sin(uv.y*33.-tempo*18.+uv.x*41.);
        p.y+=.035*sin(uv.x*55.+tempo*4.-uv.y*31.);
        v=vec4(uv,tipo);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:ruido+`
      varying vec4 v;uniform float tempo,fase,altura,abertura,bosque;
      void main(){
        float t=max(v.y,0.);
        float faixa=v.x+fase;
        float fluxo=v.y*sqrt(2.*altura/9.81)-tempo;
        float desloca=.018*(campo(vec2(faixa*22.,fluxo*4.))-.5);
        float u=faixa+desloca*(.17+t);
        float onda=renda(vec2(u*19.,fluxo*4.8));
        float sulco=renda(vec2(u*77.+onda,fluxo*9.4));
        float detalhe=renda(vec2(u*194.+onda*1.7,fluxo*26.));
        float ar=campo(vec2(u*265.,fluxo*87.));
        float volume=campo(vec2(faixa*15.,fase+.12*tempo))*.59+onda*.41;
        float espuma=smoothstep(.22,.86,.27*onda+.39*sulco+.25*detalhe+.11*t*t+.105*ar);
        float borda=min(v.w,1.-v.w);
        float cobertura=smoothstep(.0,v.z>.1?.37:.065,borda+.09*(sulco-.47));
        cobertura*=smoothstep(-.62,-.35,v.y);
        float corpo=smoothstep(.18,.58,volume+.11*detalhe);
        float rasgo=smoothstep(.11,.44,detalhe+onda*.34-t*t*.29);
        float alpha=cobertura*mix(.17,.95,corpo)*rasgo;
        // Abaixo das saliências, os jatos se separam em duas esteiras de espuma.
        if(bosque>.5){
          float lado=step(0.,v.x);
          float choque=smoothstep(mix(.64,.48,lado),mix(.73,.58,lado),t);
          float eixo=abs(v.x)-.344+.036*(sulco-.5)+.011*sin(tempo*4.+t*13.);
          float canal=abs(eixo);
          alpha*=1.-.91*choque*(1.-smoothstep(.007,.082,canal));
          espuma+=.33*choque*(1.-smoothstep(.012,.068,abs(canal-.085)));
        }
        vec3 sombra=vec3(.012,.116,.133);
        vec3 aqua=mix(sombra,vec3(.092,.38,.42),volume);
        vec3 luz=mix(vec3(.39,.73,.81),vec3(1.13,1.29,1.31),espuma);
        vec3 cor=mix(aqua,luz,smoothstep(.09,.95,espuma+.18*v.z));
        float sombraLateral=smoothstep(.03,.24,borda+.09*onda);
        cor*=.42+.41*detalhe+.18*sulco+.09*ar+.14*sombraLateral;
        cor*=mix(vec3(.59,.78,.85),vec3(1.),smoothstep(.04,.67,volume));
        cor+=vec3(.8,.96,1.)*pow(max(0.,ar*detalhe),3.);
        if(v.z>.1)alpha*=.77*espuma;
        float portal=1.-smoothstep(.12,.48,abs(v.x));
        alpha*=1.-abertura*portal*smoothstep(.49,.82,v.y);
        gl_FragColor=vec4(cor,alpha);
        `+finalizar+'}'
  })
  const m=new T.Mesh(geo,mat)
  m.renderOrder=2
  return m
}

function particulas(sementes,uniforms){
  const g=new T.BufferGeometry(),dados=[],pos=[]
  const total=sementes.length*28
  for(let i=0;i<total;i++){
    const [a,b,c]=sementes[i%sementes.length]
    const j=Math.floor(i/sementes.length)
    dados.push((a+j*.618)%1,(b+j*.367)%1,(c+j*.253)%1,j)
    pos.push(0,0,0)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('semente',new T.Float32BufferAttribute(dados,4))
  g.boundingSphere=new T.Sphere(new T.Vector3(0,3.8,1),7)
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 semente;
      uniform float tempo,largura,altura,fase,abertura;
      varying vec3 v;
      void main(){
        float a=semente.x,b=semente.y,c=semente.z;
        float ang=6.283*b;
        float q=fract(tempo*(1.12+.78*c)+a);
        float r=.013+.035*c,alpha=1.;
        vec3 p;
        float modo=0.;
        if(semente.w<1.){
          // Nuvens de gotículas levadas pelo vento depois do impacto.
          modo=1.;
          q=fract(tempo*(.35+.23*c)+a);
          p=vec3((b-.5)*largura*1.21+q*.62,.09+q*(.62+c*1.37),1.27+.38*cos(ang)+q*.87);
          r=.89+q*1.71;
          alpha=.18*sin(3.14159*q);
        }else if(semente.w<14.){
          float duracao=.41+.55*c;
          q=fract(tempo/duracao+a);
          float t=q*duracao;
          p=vec3((a-.5)*largura*.92+cos(ang)*t*2.,4.905*t*(duracao-t),1.3+sin(ang)*t*1.64);
          alpha=(1.-q*q)*.92;
        }else{
          float duracao=sqrt(2.*altura/9.81);
          q=fract(tempo/duracao+c);
          p=vec3((a-.5)*largura*(.85+.36*q)+.094*sin(ang*7.+fase),altura*(1.-q*q),q*(1.26+1.36*b));
          r=.011+.041*q*q;
          alpha=.82*smoothstep(.19,.62,q);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(r*815./max(.05,-mv.z),.9,256.);
        v=vec3(modo,alpha*(1.-.84*abertura)*smoothstep(.38,2.,-mv.z),c);
      }
    `,
    fragmentShader:ruido+`
      varying vec3 v;uniform float tempo;
      void main(){
        float d=distance(gl_PointCoord,vec2(.5))*2.;
        if(d>1.)discard;
        float a=1.-smoothstep(.1,1.,d);
        if(v.x>.5)a*=a*renda(gl_PointCoord*4.+vec2(tempo*.24,v.z*31.));
        gl_FragColor=vec4(mix(vec3(.55,.79,.91),vec3(1.69,1.68,1.43),v.z),a*v.y);
        `+finalizar+'}'
  })
  const m=new T.Points(g,mat)
  m.renderOrder=4
  return m
}

function remanso(x,y,z,w,uniforms){
  const g=new T.PlaneGeometry(w*2.29,4.35,48,30).rotateX(-PI*.5)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getZ(i)+1.4
    const base=y>0?terreno(x+u,z+v)-y:0
    p.setXYZ(i,u,base+(y>0?.019:.047),v)
  }
  const m=new T.Mesh(g,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:ruido+`
      varying vec2 v;uniform float tempo;
      void main(){
        vec2 q=(v-.5)*vec2(2.42,2.);
        float d=length(q*vec2(.89,1.25));
        float f=renda(q*vec2(7.,4.)+vec2(tempo*.26,-tempo*.52));
        float e=length(q+vec2(.23,.17)*(f-.5));
        float anel=.5+.5*cos(41.*e-6.1*tempo+f*10.);
        vec2 deriva=q*17.-normalize(q+.0001)*tempo*1.8;
        float bolha=renda(deriva+f*2.);
        float turbilhao=1.-smoothstep(.09,.83,d+.24*(f-.5));
        float rendaFina=smoothstep(.39,.82,bolha+.22*anel+.33*turbilhao);
        float alpha=(1.-smoothstep(.55,.94,d+.13*f))*(.32+.59*rendaFina);
        vec3 cor=mix(vec3(.009,.17,.19),vec3(1.,1.21,1.27),rendaFina*(.65+.35*f));
        gl_FragColor=vec4(cor,alpha);
        `+finalizar+'}'
  }))
  m.renderOrder=1
  return m
}

export function criarQueda(cena,x,z,y,h,w,tempo,rand){
  const grupo=new T.Group(),fase=.77*x
  grupo.name='Cachoeira'
  grupo.position.set(x,y,z)
  const uniforms={tempo,fase:{value:fase},largura:{value:w},altura:{value:h},abertura:{value:0},bosque:{value:x<0&&y>0?1:0}}
  const sementes=Array.from({length:59},()=>[rand(),rand(),rand()])
  grupo.add(veus(h,w,fase,uniforms),remanso(x,y,z,w,uniforms),particulas(sementes,uniforms))
  cena.add(grupo)
  return (px,py,pz)=>{
    const perto=1-T.MathUtils.smoothstep(Math.hypot(px-x,Math.max(0,py-y-1.6)),.88,2.52)
    uniforms.abertura.value=perto*T.MathUtils.smoothstep(z+2.35-pz,.28,1.51)
  }
}
