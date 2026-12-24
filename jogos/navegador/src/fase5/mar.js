import { criarAreia } from '../fase4/areia.js'
import { BAIA, FIM, GOLPES, ILHOTA, LIMITES, MAR, ROCHEDOS, SOLP, TORRE,
  TRECHOS, VAOS, fuga, onda, ruido, suave } from './plano.js'

const { sin, cos, min, max, hypot, floor, ceil, PI } = Math
const vao = (s,folga=0) => VAOS.some(([a,b])=>s>=a-folga && s<=b+folga)

// Distância ao obstáculo mais próximo, em uma faixa de 4 m para cada lado.
// O mesmo campo cobre estacas pequenas e cascos inteiros, sem uma malha por objeto.
function rebentacao(T) {
  const passo=.32, x0=LIMITES.x0-8, z0=LIMITES.z0-8
  const w=ceil((LIMITES.x1+8-x0)/passo), h=ceil((LIMITES.z1+8-z0)/passo)
  const dados=new Uint8Array(w*h)
  function marcar({x,z},r,ilha=false) {
    const margem=ilha?38:r+4
    const a=max(0,floor((x-margem-x0)/passo)), b=min(w,ceil((x+margem-x0)/passo))
    const c=max(0,floor((z-margem-z0)/passo)), d=min(h,ceil((z+margem-z0)/passo))
    for (let j=c;j<d;j++) for (let i=a;i<b;i++) {
      const px=x0+(i+.5)*passo,pz=z0+(j+.5)*passo
      const dist=ilha?hypot(px-x,(pz-z)*.92)+ruido(px*.12,pz*.12)*3:hypot(px-x,pz-z)
      const k=i+j*w
      dados[k]=max(dados[k],min(255,(4+r-dist)*255/8))
    }
  }
  marcar(ILHOTA,ILHOTA.r+.15,true)
  marcar(TORRE,TORRE.r+3.8)
  for(const p of ROCHEDOS) marcar(p,p.r)
  for(let z=fuga(0).z;z<ILHOTA.z-18;z++) marcar({x:ILHOTA.x,z},2.9)
  for(const {id,de,ate} of TRECHOS) {
    if(id==='passadico') {
      for(let s=de;s<ate;s+=3.2) if(!vao(s)) {
        marcar(fuga(s,-2.46),.32);marcar(fuga(s,2.46),.32)
      }
      continue
    }
    const navio=['escuna','galeao','chata'].includes(id)
    for(let s=de;s<ate;s+=.72) {
      if(vao(s) && !navio && s<310) continue
      const p=fuga(s), u=(s-de)/(ate-de)
      let r=2.9
      if(navio) r=1+(id==='galeao'?4.1:3.2)*sin(PI*u)**.52
      if(id==='destrocos') r=2.36
      if(s>310) r+=suave(310,330,s)*(4.2+2*suave(320,380,s)-ruido(p.x*.16,p.z*.16)*2)
      marcar(p,r)
    }
  }
  const mapa=new T.DataTexture(dados,w,h,T.RedFormat)
  mapa.magFilter=mapa.minFilter=T.LinearFilter
  mapa.needsUpdate=true
  return { bancos:{value:mapa}, limites:{value:new T.Vector4(x0,z0,w*passo,h*passo)} }
}

// Aproveita a grade, a turbulência periódica e os uniformes de ar da enseada.
// O eixo mais comprido segue a baía. Só a faixa do horizonte usa células grandes.
function ressaca(T,mats) {
  const {grupo}=criarAreia(T,mats)
  const mar=grupo.getObjectByName('Enseada')
  mar.removeFromParent()
  for (const o of grupo.children) {
    o.geometry.dispose()
    if(o.material!==mar.material) o.material.dispose()
  }
  const g=mar.geometry, p=g.attributes.position
  let largura=1
  while(p.getZ(largura)===p.getZ(0)) largura++
  const linhas=p.count/largura
  for(let i=0;i<p.count;i++) {
    const u=2*(i%largura)/(largura-1)-1, v=2*floor(i/largura)/(linhas-1)-1
    p.setXYZ(i,BAIA.x-v*(120+840*v**16),MAR,(LIMITES.z0+LIMITES.z1)/2+u*(215+840*u**20))
  }
  g.deleteAttribute('leito')
  g.computeBoundingSphere()
  g.boundingSphere.radius+=1
  mar.name='Mar de ressaca'
  return mar
}

const vertice=`
#include <fog_pars_vertex>
uniform float tempo4;
varying vec3 mundo;
varying vec2 declive;
void main(){
  mundo=position;
  vec3 fase=vec3(position.x*.11+tempo4*.9,
    position.z*.17-tempo4*1.15+position.x*.05,
    (position.x+position.z)*.41+tempo4*1.9);
  mundo.y+=dot(sin(fase),vec3(.22,.16,.07));
  vec3 derivada=cos(fase)*vec3(.22,.16,.07);
  declive=vec2(dot(derivada,vec3(.11,.05,.41)),dot(derivada,vec3(0.,.17,.41)));
  vec4 mvPosition=modelViewMatrix*vec4(mundo,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`

const fim=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`

function reflexo(T) {
  const temAr=T.ShaderChunk.fog_pars_fragment.includes('corAr(')
  return `
    #include <fog_pars_fragment>
    uniform sampler2D redemoinho;
    uniform float tempo4, sol, silhueta;
    uniform vec3 poente;
    varying vec3 mundo;
    vec3 ceu(vec3 r) {
      #ifdef USE_FOG
        ${temAr?'return corAr(r);':''}
      #endif
      return mix(vec3(.32,.43,.48),vec3(.84,.52,.31),max(0.,dot(r,poente)));
    }
    vec3 ouro(vec3 r) {
      float mira=clamp(dot(poente,r),0.,1.);
      return vec3(1.,.61,.26)*(.37+.63*sol)*(.22*pow(mira,24.)+1.65*pow(mira,480.));
    }
  `
}

const agua=`
uniform sampler2D bancos;
uniform vec4 limites, polvo;
uniform vec2 rumo;
varying vec2 declive;
void main(){
  vec2 p=mundo.xz;
  float t=tempo4;
  vec4 a=texture2D(redemoinho,p*.037+vec2(.014,-.02)*t);
  vec4 b=texture2D(redemoinho,p*.141+.063*a.ga+vec2(.014,.029)*t);
  vec4 c=texture2D(redemoinho,p*.51-.054*b.ba+vec2(-.058,.01)*t);
  vec2 costa=(p-limites.xy)/limites.zw;
  float d=4.-texture2D(bancos,costa).r*8.;
  vec3 vista=normalize(cameraPosition-mundo);
  vec2 ripas=declive+.116*(a.rg-.5)+.095*(b.gb-.5)+.07*(c.ar-.5);
  vec3 n=normalize(vec3(-ripas.x,1.,-ripas.y));
  vec3 r=reflect(-vista,n);
  float rasante=pow(1.-clamp(dot(n,vista),0.,1.),4.);
  float crista=smoothstep(.06,.45,mundo.y+.152*(b.r-.5));
  float raso=1.-smoothstep(.2,4.,d);
  vec3 cor=mix(vec3(.009,.058,.068),vec3(.018,.19,.15),.53*a.b+.42*raso);
  cor+=vec3(.035,.22,.141)*crista*(.36+.64*max(0.,dot(r,poente)));
  vec2 q=p-polvo.xy;
  float atras=-dot(q,rumo);
  float faixa=abs(dot(q,vec2(-rumo.y,rumo.x)));
  float sombra=1.-smoothstep(3.,7.,length(q)+.68*(a.g-.5));
  cor*=1.-sombra*silhueta*(.61-.36*polvo.z);
  cor=mix(cor,ceu(r),.062+.59*rasante)+ouro(r);
  float linha=d+.59*(a.r-.5)+.29*sin(2.6*t+p.x*.72+p.y*.46);
  float orla=(1.-smoothstep(.22,2.25,abs(linha)))*(.71+.23*sin(6.*linha-3.*t));
  float lombo=1.-smoothstep(.45,2.36,abs(length(q)-4.5+.7*a.b));
  float arcos=abs(faixa-3.4-.23*atras+b.g);
  float sulco=(1.-smoothstep(.2,2.7,arcos))*smoothstep(-2.,2.,atras)*(1.-smoothstep(4.,28.,atras));
  float forca=max(orla,polvo.z*max(lombo,sulco*polvo.w));
  float bolhas=smoothstep(.59,.87,b.a*.6+c.r*.4+forca*.58);
  float espuma=forca*(.42+.58*bolhas)+.28*crista*smoothstep(.64,.89,b.a+.13*c.r);
  gl_FragColor=vec4(mix(cor,vec3(.71,.86,.8),clamp(espuma,0.,.98)),1.);
`+fim

// Películas rasas nos pontos baixos. Coordenadas em metros para refletir o mesmo céu.
function pocas(T,uniforms) {
  const pos=[],uv=[],indices=[]
  for(let s=5;s<FIM-2;s+=5.6+1.6*cos(s)) {
    if(vao(s,1.8)) continue
    const lado=1.42*sin(4*s), raio=.57+.28*sin(s*7)
    for(const j of [-1,1]) for(const i of [-1,1]) {
      const {x,y,z}=fuga(s+j*raio*1.6,lado+i*raio)
      pos.push(x,y+.022,z)
      uv.push(i,j)
    }
    const k=pos.length/3-4
    indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const material=new T.ShaderMaterial({
    uniforms,fog:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 mundo;
      varying vec2 local5;
      void main(){
        local5=uv;
        mundo=position;
        vec4 mvPosition=modelViewMatrix*vec4(mundo,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:reflexo(T)+`
      varying vec2 local5;
      void main(){
        vec4 a=texture2D(redemoinho,mundo.xz*.19);
        float d=length(local5)+.65*(a.r-.5)+.13*(a.g-.5);
        float borda=1.-smoothstep(.68,.87,d);
        vec2 ondula=texture2D(redemoinho,mundo.xz*.35+tempo4*.034).rg-.5;
        vec3 n=normalize(vec3(.048*ondula.x,1.,.048*ondula.y));
        vec3 r=reflect(normalize(mundo-cameraPosition),n);
        float fresnel=pow(1.-clamp(r.y,0.,1.),4.);
        float ondinha=sin(42.*d-4.*tempo4+5.*a.g);
        float beira=smoothstep(.57,.74,d);
        vec3 cor=vec3(.009,.016,.018)+(.026+.26*fresnel)*ceu(r);
        cor+=ouro(r)*(.68+.3*ondinha)+vec3(.09,.12,.13)*beira*max(0.,ondinha);
        gl_FragColor=vec4(cor,borda*(.74+.13*a.a));
    `+fim
  })
  const m=new T.Mesh(geo,material)
  m.name='Poças de sal'
  return m
}

// Um só lote de gotas para a arrebentação, os tentáculos e o convés.
function borrifos(T,uniforms) {
  const n=900, geo=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage)
  const gota=new T.BufferAttribute(new Float32Array(2*n),2).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  geo.setAttribute('gota',gota)
  geo.setDrawRange(0,0)
  const mat=new T.ShaderMaterial({
    uniforms,fog:true,transparent:true,depthWrite:false,
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec2 gota;
      varying float forca;
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        gl_PointSize=clamp(gota.x*projectionMatrix[1][1]/max(.5,-mvPosition.z),1.,32.);
        forca=gota.y;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying float forca;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.8,.92,.89,forca*(1.-smoothstep(.06,.5,d)));
    `+fim
  })
  const pontos=new T.Points(geo,mat)
  pontos.frustumCulled=false
  pontos.name='Borrifos'
  const gotas=Array.from({length:n},()=>({vida:0}))
  let livre=0, semente=417
  const sorte=()=>(semente=Math.imul(semente,16807)>>>0)/4294967296
  function jato(p,altura,quantidade) {
    for(let i=0;i<quantidade;i++) {
      const a=sorte()*2*PI,v=(.28+sorte())*Math.sqrt(altura),g=gotas[livre]
      livre=(livre+1)%n
      const vy=Math.sqrt(19.6*altura)*(.35+.73*sorte())
      g.x=p.x+.18*v*sin(a);g.y=p.y;g.z=p.z+.18*v*cos(a)
      g.vx=v*sin(a);g.vy=vy;g.vz=v*cos(a)
      g.vida=g.total=vy/5
      g.raio=(.3+sorte())*min(78,22+altura*9)
    }
  }
  function passo(dt) {
    let k=0
    for (const g of gotas) {
      if(g.vida<=0) continue
      g.vida-=dt
      if(g.vida<=0) continue
      g.x+=g.vx*dt;g.z+=g.vz*dt
      g.y+=dt*(g.vy-4.9*dt);g.vy-=9.8*dt
      const u=g.vida/g.total
      pos.setXYZ(k,g.x,g.y,g.z)
      gota.setXY(k++,g.raio*(1.15-.62*u),.8*suave(0,.35,u))
    }
    geo.setDrawRange(0,k)
    if(k) pos.needsUpdate=gota.needsUpdate=true
  }
  function limpar() {
    livre=0;semente=417
    for(const g of gotas) g.vida=0
    geo.setDrawRange(0,0)
  }
  return {pontos,jato,passo,limpar}
}

export function criarMar(T,mats) {
  const grupo=new T.Group(), mar=ressaca(T,mats), u=mar.material.uniforms
  Object.assign(u,rebentacao(T),{
    polvo:{value:new T.Vector4(BAIA.x,BAIA.z,0,0)},
    rumo:{value:new T.Vector2(0,1)}, sol:{value:0}, silhueta:{value:1},
    poente:{value:new T.Vector3(SOLP.x,SOLP.y,SOLP.z).normalize()}
  })
  Object.assign(mar.material,{
    transparent:false,depthWrite:true,vertexShader:vertice,fragmentShader:reflexo(T)+agua
  })
  const fx=borrifos(T,u), fases=new Map()
  grupo.add(mar,pocas(T,u),fx.pontos)
  let proxima=0, lado=1, mergulho=false
  function repuxo(p,altura=4,n=128) {
    fx.jato({x:p.x,z:p.z,y:onda(p.x,p.z,u.tempo4.value)},altura,n)
  }
  function evento(e,j) {
    switch(e.tipo) {
      case 'inicio':
        fases.clear();fx.limpar();proxima=0;lado=1;mergulho=false
        break
      case 'acorda': repuxo(j?.polvo??BAIA,6,260);break
      case 'partiu': fx.jato(fuga(e.s),.6,28);break
      case 'golpe': {
        const g=GOLPES[e.indice]
        fx.jato(fuga(g.s,g.lado),1.32,88)
        break
      }
      case 'agarra': if(j?.corrida) repuxo(fuga(j.corrida.s,-10),5);break
    }
  }
  return {
    grupo, evento,
    atualizar(t,dt,j,camera) {
      u.tempo4.value=t
      u.sol.value=j?.sol??0
      const b=j?.polvo
      u.silhueta.value=b?suave(-8,-3,b.y):1
      const perto=p=>!camera?.position || hypot(camera.position.x-p.x,camera.position.z-p.z)<95
      u.polvo.value.set(b?.x??BAIA.x,b?.z??BAIA.z,
        b?b.desperto*suave(-6,-1,b.y):0,b?.humor==='persegue'?1:0)
      u.rumo.value.set(sin(b?.rumo??0),cos(b?.rumo??0))
      if(b?.calmo && b.y<-2 && !mergulho) { repuxo(b,5,220);mergulho=true }
      if(!b?.calmo) mergulho=false
      const lista=j?.tentaculos??[]
      for(const id of fases.keys()) if(!lista.some(a=>a.id===id)) fases.delete(id)
      for(const a of lista) {
        const anterior=fases.get(a.id)
        if(!anterior || (a.fase==='recolhe' && anterior!==a.fase)) {
          const p=fuga(a.s,a.s>310?-12:-6)
          if(perto(p)) repuxo(p,anterior?2.8:5.6)
        }
        fases.set(a.id,a.fase)
      }
      if(j?.modo==='fuga' && t>=proxima) {
        const s=j.corrida.s+6
        if(s<FIM && !vao(s,.8)) fx.jato(fuga(s,2.55*lado),.76,30)
        lado=-lado
        proxima=t+1.42+.45*sin(s)
      }
      fx.passo(dt)
    }
  }
}
