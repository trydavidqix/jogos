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
function atmosfera(cena,tempo,clima){
  const esfera=new T.Mesh(new T.SphereGeometry(160,48,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{tempo,clima},
    vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.99999;}`,
    fragmentShader:ruido+`
    varying vec3 dir;uniform float tempo;uniform vec4 clima;
    void main(){
      vec3 d=normalize(dir);
      float y=max(.0,d.y);
      vec3 cor=mix(vec3(1.31,1.1,.81),vec3(.088,.315,.56),pow(y,.57));
      float sol=clamp(dot(d,normalize(vec3(-.8,.68,-.79))),0.,1.);
      vec2 uv=d.xz/(y+.04)*1.3+tempo*.008;
      float c=fbm(uv+fbm(uv*1.6));
      cor=mix(cor,vec3(1.,1.04,1.04)*(.76+c*.66),smoothstep(.42,.72,c)*smoothstep(0.,.17,y));
      cor+=vec3(1.46,1.04,.59)*(pow(sol,9.)*.58+pow(sol,86.)*1.45+pow(sol,1400.)*4.);
      cor=mix(cor,vec3(.14,.21,.28)*(.42+c*1.42),clima.w*.94);
      vec3 horizonte=mix(vec3(.82,.92,.94),vec3(.19,.254,.30),clima.w);
      cor=mix(horizonte,cor,smoothstep(.0,.21,y));
      gl_FragColor=vec4(cor,1.);
      `+finalCor+'}'
  }))
  esfera.frustumCulled=false;esfera.renderOrder=-5;cena.add(esfera)
  const dados=new Uint8Array(alturas.length)
  for(let i=0;i<dados.length;i++) dados[i]=Math.round(255*suave(-1.9,.45,alturas[i]))
  const fundo=new T.DataTexture(dados,lado,linhas,T.RedFormat)
  fundo.magFilter=fundo.minFilter=T.LinearFilter;fundo.needsUpdate=true
  const isca={value:new T.Vector4(0,0,-10,0)}
  const rastro={value:new T.Vector3()},atlas={value:false}
  const {uniformes,refletir}=criarReflexo()
  const mar=new T.Mesh(new T.PlaneGeometry(220,220,156,156).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{tempo,clima,fundo:{value:fundo},isca,rastro,atlas,grade:{value:new T.Vector4(x0,z0,lado,linhas)},...uniformes},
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
      uniforms:{tempo,nivel:{value:i},atlas},side:T.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:ruido+`varying vec3 p; uniform float tempo;void main(){p=(modelMatrix*vec4(position,1.)).xyz;p.y+=5.*fbm(p.xz*.08+tempo*.014)-1.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:ruido+`
      varying vec3 p;uniform float tempo,nivel;uniform bool atlas;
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
        gl_FragColor=vec4(cor+vec3(.32,.23,.13)*halo,a*n*.76);
        `+finalCor+'}'
    }))
    g.position.set(0,1.4+i*1.37,-27)
    g.layers.set(1);cena.add(g)
  }
  return {agua:isca.value,rastro:rastro.value,atlas,refletir,mar,esfera}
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

function prado(cena,rand,tempo){
  const pontos=[],cores=[],indices=[],tom=new T.Color()
  // Cada tufo tem raízes escuras, pontas que se curvam e movimento no vento.
  for(let i=0;i<148000;i++){
    const x=rand()*78-39,z=rand()*90-75,y=terreno(x,z)
    if(y<.48||gruta(x,z)||terreno(x,z,caminhos)<1+rand()*.36||
      Math.abs(terreno(x+.22,z)-y)>.22||Math.abs(terreno(x,z+.22)-y)>.22) continue
    const h=(.145+rand()*.28)*(.8+.24*Math.cos(x*2+z))
    tom.set(x<-15&&z>-28?0xedb52e:rand()<.4?0xadc74a:0x71a849)
    tom.multiplyScalar(.6+rand()*.6)
    for(let j=0;j<2;j++){
      const a=rand()*6.28,dx=.026*Math.sin(a),dz=.026*Math.cos(a),n=pontos.length/3
      if(leitoCachoeira(x,z))continue
      pontos.push(x-dx,y-.035,z-dz,x+dx,y-.035,z+dz,x+dz*4,y+h,z-dx*4)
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
    s.vertexShader='uniform float tempo;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(gl_VertexID%3==2){
        transformed.x+=.078*sin(position.x*.96-position.z*.43-tempo*2.2)+.18;
        transformed.y-=.034;
      }
      transformed.y-=.49*(1.-smoothstep(8.,14.,distance(cameraPosition,position)));`)
  }
  cena.add(new T.Mesh(geo,mat))
}
export function paisagem(cena,rand,tempo,mapas){
  const clima=mapas?.clima??{value:new T.Vector4()}
  const oceano=atmosfera(cena,tempo,clima)
  const mostrarFundo=superficie(cena,mapas,tempo)
  prado(cena,rand,tempo)
  return {...criarCampina(cena,tempo,clima),...oceano,mostrarFundo}
}
