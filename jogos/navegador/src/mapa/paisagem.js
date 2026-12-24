import {criarPaleta,pigmento,horizonte} from '../visual/paletas.js'
import {criarReflexo,superficieAgua} from '../visual/reflexo.js'
import {revestir} from '../visual/materiais.js'
import {criarCampina} from './campina.js'
import {leitoCachoeira} from './lugares.js'
import * as T from 'three'
import {alturas,caminhos,terreno,lado,linhas,passo,x0,z0,gruta,suave} from './relevo.js'

const ruido=`
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float fbm(vec2 p){
  return .54*noise2(p)+.27*noise2(p*2.15+1.6)+.13*noise2(p*4.5)+.06*noise2(p*9.3);
}`
const finalCor=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`
// Uma única rajada de gotículas ao tocar a superfície. A origem fica no
// ponto de entrada enquanto o nadador segue adiante e produz a esteira.
function criarSalpico(cena,tempo){
  const n=48,geo=new T.BufferGeometry()
  const pontos=new Float32Array(3*n)
  for(let i=0;i<n;i++){
    pontos[3*i]=Math.cos(i*2.4)
    pontos[3*i+1]=.5+.5*Math.sin(i*37.1)
    pontos[3*i+2]=Math.sin(i*2.4)
  }
  geo.setAttribute('position',new T.BufferAttribute(pontos,3))
  const inicio={value:-1}
  const gotas=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{tempo,inicio},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float tempo,inicio;
      varying float brilho;
      void main(){
        float t=tempo-inicio;
        float v=position.y;
        vec3 p=vec3(0.,t*(1.64+2.17*v-4.905*t),0.);
        p.xz=position.xz*(.19+t*(1.82-.89*v));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((14.+17.*v)/max(.3,-mv.z),1.,21.);
        brilho=smoothstep(.0,.08,p.y)*(.63+.37*v);
      }`,
    fragmentShader:`
      varying float brilho;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float alfa=1.-smoothstep(.26,.5,length(uv*vec2(1.34,1.)));
        gl_FragColor=vec4(.76,1.29,1.36,alfa*brilho);
        `+finalCor+'}'
  }))
  gotas.visible=false
  gotas.layers.set(1)
  cena.add(gotas)
  return (entrando,x,z)=>{
    if(entrando){
      inicio.value=tempo.value
      gotas.position.set(x,0,z)
    }
    gotas.visible=tempo.value-inicio.value<.79
  }
}

function atmosfera(cena,tempo,clima,paleta){
  const hora={value:cena.userData.hora??=new T.Vector3()}
  const esfera=new T.Mesh(new T.SphereGeometry(160,48,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{hora,tempo,clima,zenite:paleta.ceu,faixa:paleta.horizonte},
    vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.99999;}`,
    fragmentShader:ruido+`
    uniform vec3 hora;uniform float tempo;
    // Projeção estereográfica, sem emenda ao girar a câmera.
    float estrelas(vec3 d,float densidade){
      vec2 uv=d.xz/(1.+max(0.,d.y))*densidade;
      vec2 i=floor(uv);
      float a=hash(i),b=hash(i+37.);
      vec2 q=fract(uv)-.2-.6*vec2(b,hash(i+4.));
      float r=length(q);
      float brilho=1.-smoothstep(.007,.027+.026*b,r);
      brilho+=max(0.,1.-r*5.)*max(0.,1.-min(abs(q.x),abs(q.y))*80.)*step(.97,a);
      return brilho*step(.75,a)*(.8+.2*sin(tempo*1.7+b*50.));
    }
    varying vec3 dir;uniform vec4 zenite,faixa;uniform vec4 clima;
    void main(){
      vec3 d=normalize(dir);
      float y=max(.0,d.y);
      vec2 uv=d.xz/(y+.04)*1.3+tempo*.008;
      float c=fbm(uv+fbm(uv*1.6));
      vec3 cor=vec3(0.);
      if(hora.y<1.){
        cor=mix(vec3(.41,.89,1.26),vec3(.034,.256,.95),pow(y,.45));
        cor=mix(cor,mix(faixa.rgb,zenite.rgb,smoothstep(.0,.56,y)),zenite.a);
        float sol=clamp(dot(d,normalize(vec3(-.8,.68,-.79))),0.,1.);
        cor=mix(cor,vec3(1.,1.04,1.04)*(.76+c*.66),smoothstep(.615,.71,c)*smoothstep(.055,.23,y));
        cor+=vec3(1.46,1.04,.59)*(pow(sol,12.)*.15+pow(sol,142.)*1.25+pow(sol,1400.)*4.);
        cor=mix(cor,vec3(.14,.21,.28)*(.42+c*1.42),clima.w*.94);
        vec3 horizonte=mix(vec3(.31,.77,1.25),vec3(.16,.29,.48),clima.w);
        horizonte=mix(horizonte,faixa.rgb,faixa.a*(1.-clima.w));
        cor=mix(horizonte,cor,smoothstep(.0,.21,y));
      }
      if(hora.x+hora.y+hora.z>0.){
        float nuvem=smoothstep(.57,.74,c)*smoothstep(.045,.21,y);
        float h=smoothstep(0.,.54,y);
        if(hora.y<1.){
          vec3 oeste=normalize(vec3(-.44,.15,-1.));
          vec3 leste=normalize(vec3(.48,.12,-1.));
          float a=length(d-oeste),b=length(d-leste);
          vec3 tarde=mix(vec3(1.46,.38,.16),vec3(.13,.059,.32),sqrt(h));
          vec3 manha=mix(vec3(1.3,.58,.46),vec3(.10,.31,.8),sqrt(h));
          cor=mix(cor,tarde+nuvem*vec3(.53,.19,.15)+vec3(2.,1.3,.41)*(exp(-a*7.)+1.-smoothstep(.065,.069,a)),hora.x/(1.-hora.y));
          cor=mix(cor,manha+nuvem*vec3(.39,.2,.26)+vec3(1.4,1.1,.61)*(exp(-b*8.)+1.-smoothstep(.05,.054,b)),hora.z/(1.-hora.y));
        }
        if(hora.y>0.){
          vec3 noite=mix(vec3(.112,.077,.32),vec3(.006,.009,.068),sqrt(h));
          noite+=vec3(.018,.034,.1)*c;
          noite+=(estrelas(d,64.)+estrelas(d,102.)*.49)*smoothstep(.03,.17,y)*vec3(.8,.87,1.25);
          float r=length(d-normalize(vec3(.47,.35,-1.)));
          float mares=r<.057?fbm(d.xy*34.):0.;
          noite+=vec3(.4,.62,1.)*(.74*exp(-r*9.)+.52*exp(-abs(r-.056)*80.));
          noite=mix(noite,vec3(1.55,1.9,2.4)*(.57+.65*mares),1.-smoothstep(.054,.057,r));
          noite=mix(noite,vec3(.13,.11,.32)*c,(.56*nuvem+.39*clima.w));
          cor=mix(cor,noite,hora.y);
        }
      }
      gl_FragColor=vec4(cor,1.);
      `+finalCor+'}'
  }))
  esfera.frustumCulled=false;esfera.renderOrder=-5;cena.add(esfera)
  // Cota em metros de -10 a +2. Interpolar a altura antes de calcular a absorção.
  const dados=new Uint8Array(alturas.length)
  for(let i=0;i<dados.length;i++) dados[i]=Math.round(255*T.MathUtils.clamp((alturas[i]+10)/12,0,1))
  const fundo=new T.DataTexture(dados,lado,linhas,T.RedFormat)
  fundo.magFilter=fundo.minFilter=T.LinearFilter;fundo.needsUpdate=true
  const isca={value:new T.Vector4(0,0,-10,0)}
  const rastro={value:new T.Vector3()},atlas={value:false}
  const {uniformes,refletir}=criarReflexo()
  const mar=new T.Mesh(new T.PlaneGeometry(220,220,156,156).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{hora,tempo,clima,fundo:{value:fundo},isca,rastro,atlas,passo:{value:passo},grade:{value:new T.Vector4(x0,z0,lado,linhas)},...uniformes},
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec3 p;uniform float tempo;uniform bool atlas;
      void main(){
        p=position;
        // A carta vista de cima inclui o horizonte até nos monitores ultrawide.
        if(atlas)p.xz*=vec2(4.,2.);
        p.y=.022*sin(p.x*1.1+p.z*.8+tempo*1.75)+.012*cos(p.z*1.7-tempo*2.1);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:ruido+superficieAgua+finalCor+'}'
  }))
  mar.layers.set(1)
  mar.layers.enable(2)
  cena.add(mar)
  // Vários planos de névoa com paralaxe. O miolo jogável fica livre para a pesca.
  const banco=new T.PlaneGeometry(265,265,40,40).rotateX(-Math.PI/2)
  for(let i=0;i<5;i++){
    const g=new T.Mesh(banco,new T.ShaderMaterial({
      uniforms:{hora,tempo,nivel:{value:i},atlas},side:T.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:ruido+`varying vec3 p; uniform float tempo;void main(){p=(modelMatrix*vec4(position,1.)).xyz;p.y+=5.*fbm(p.xz*.08+tempo*.014)-1.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:ruido+`
      varying vec3 p;uniform float tempo,nivel;uniform vec3 hora;uniform bool atlas;
      void main(){
        if(atlas)discard;
        float r=length((p.xz+vec2(0.,27.))*vec2(1.09,.92));
        float a=smoothstep(42.,85.,r)*smoothstep(12.,38.,length(p.xz-cameraPosition.xz));
        // Ao nível do mar a vista rasante revelaria as bordas dos planos.
        a*=smoothstep(1.8,9.,cameraPosition.y)*smoothstep(.02,.18,abs(normalize(p-cameraPosition).y));
        if(a<.01)discard;
        vec2 uv=p.xz*.063+vec2(tempo*.013,nivel*.11);
        float dens=fbm(uv+fbm(uv*.78));
        float n=smoothstep(.22+nivel*.076,.67+nivel*.052,dens);
        vec3 cor=mix(vec3(.21,.41,.54),vec3(1.15,1.28,1.29),dens+nivel*.07);
        float halo=pow(max(0.,dot(normalize(p-cameraPosition),normalize(vec3(-.8,.68,-.79)))),6.);
        gl_FragColor=vec4(cor+vec3(.32,.23,.13)*halo,a*n*.27*(1.-.91*hora.y));
        `+finalCor+'}'
    }))
    g.position.set(0,1.4+i*1.37,-27)
    g.layers.set(1);cena.add(g)
  }
  return {agua:isca.value,rastro:rastro.value,atlas,refletir,mar,esfera,salpicar:criarSalpico(cena,tempo)}
}

function superficie(cena,mapas,tempo){
  const geo=new T.BufferGeometry(),pos=[],cores=[],idx=[],fundo=[],mascara=[]
  const verde=new T.Color(),areia=new T.Color(0xe4c18b),pedra=new T.Color(0x54636a)
  for(let i=0;i<alturas.length;i++){
    const x=x0+i%lado*passo,z=z0+Math.floor(i/lado)*passo,y=alturas[i]
    pos.push(x,y,z)
    const declive=Math.hypot(alturas[i-1]-alturas[i+1],alturas[i-lado]-alturas[i+lado])||0
    const n=Math.sin(.7*x+.5*z)+Math.cos(x*.29-z*.38)
    verde.set(x<-15 && z>-28?0x9b983b:x>15?0x469767:0x79a241)
    verde.lerp(areia,suave(1.34,.74,caminhos[i]+n*.1)*.92)
    verde.lerp(pedra,suave(.52,1.32,declive)*.94)
    verde.lerp(areia,suave(.58,.17,y)*.82)
    verde.multiplyScalar((gruta(x,z)?.22:1)*(.87+n*.09))
    // Aproxima a oclusão entre as encostas sem uma passagem de pós-processamento.
    let sombra=0
    if(y>0){
      for(const r of [2,6,13])for(const offset of [1,-1,lado,-lado])
        sombra+=Math.min(1,Math.max(0,((alturas[i+r*offset]??y)-y)/(.76*r)))
    }
    mascara.push(Math.min(4,caminhos[i]),(gruta(x,z)?.42:1)*Math.exp(-sombra*.118))
    cores.push(...verde.toArray())
    if(i%lado!==lado-1 && i<alturas.length-lado){
      const lista=Math.max(y,alturas[i+1],alturas[i+lado],alturas[i+lado+1])>-.12?idx:fundo
      lista.push(i,i+lado,i+1,i+1,i+lado,i+lado+1)
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3));geo.setIndex(idx.concat(fundo));geo.computeVertexNormals()
  geo.setDrawRange(0,idx.length)
  geo.setAttribute('trilha',new T.Float32BufferAttribute(mascara,2))
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
  revestir(mat,'terreno',mapas,tempo)
  const m=new T.Mesh(geo,mat)
  m.layers.enable(2)
  m.receiveShadow=m.castShadow=true;cena.add(m)
  return submerso=>geo.setDrawRange(0,submerso?Infinity:idx.length)
}

function prado(cena,rand,tempo,exterior){
  const pontos=[],cores=[],indices=[],tom=new T.Color()
  // Cada tufo tem raízes escuras, pontas que se curvam e movimento no vento.
  for(let i=0;i<148000;i++){
    const x=rand()*78-39,z=rand()*90-75,y=terreno(x,z)
    if(y<.48||gruta(x,z)||terreno(x,z,caminhos)<1+rand()*.36||
      Math.abs(terreno(x+.22,z)-y)>.22||Math.abs(terreno(x,z+.22)-y)>.22) continue
    const h=(.145+rand()*.28)*(.8+.24*Math.cos(x*2+z))
    tom.set(x<-15&&z>-28?0xedb52e:rand()<.4?0x99cc43:0x4ca942)
    tom.multiplyScalar(.6+rand()*.6)
    for(let j=0;j<2;j++){
      const a=rand()*6.28,dx=.046*Math.sin(a),dz=.046*Math.cos(a),n=pontos.length/3
      if(leitoCachoeira(x,z))continue
      pontos.push(x-dx,y-.035,z-dz,x+dx,y-.035,z+dz,x+dz*2,y+h,z-dx*2)
      for(const k of [.28,.38,1.35]) cores.push(tom.r*k,tom.g*k,tom.b*k)
      indices.push(n,n+1,n+2)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pontos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3));geo.setIndex(indices)
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.uniforms.tempo=tempo
    s.uniforms.exterior=exterior
    s.vertexShader=horizonte('capim')+pigmento+'uniform float tempo;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 tinta=distante(position.xz,vec4(0.));
      vColor.rgb=pintar(vColor.rgb,tinta,.84);
      if(gl_VertexID%3==2){
        transformed.x+=.078*sin(position.x*.96-position.z*.43-tempo*2.2)+.18;
        transformed.y-=.034;
      }
      transformed.y-=.49*(1.-smoothstep(7.,11.5,distance(cameraPosition,position)));`)
  }
  cena.add(new T.Mesh(geo,mat))
}
export function paisagem(cena,rand,tempo,mapas){
  const clima=mapas?.clima??{value:new T.Vector4()}
  const paleta=mapas?.paleta??criarPaleta()
  const oceano=atmosfera(cena,tempo,clima,paleta)
  const mostrarFundo=superficie(cena,mapas,tempo)
  prado(cena,rand,tempo,mapas?.exterior??{value:0})
  return {...criarCampina(cena,tempo,clima,terreno,paleta.capim),...oceano,mostrarFundo}
}
