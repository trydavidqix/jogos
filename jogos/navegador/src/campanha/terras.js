import * as T from 'three'
import {alturaRota,distanciaRota,suave} from '../mapa/relevo.js'
import {oficina,sementes,drusa,portal,cortina} from '../mapa/ornamentos.js'
import {criatura,feirante} from './guardioes.js'
import {dorso} from './confronto.js'
import {plantar} from '../mapa/arvores.js'
import {criarCampina} from '../mapa/campina.js'
import {liberarVisao} from '../visual/materiais.js'

const {sin,cos,abs,PI}=Math
const pedra=0xc3b9a2,cobre=0xe0a44c,madeira=0x875432
const solo=[0xd9bf86,0xcac0a4,0x93bd73,0x756165,0xeaf9ff,0xa9d59c,0xf4bc7d,0x87849e]
const rochas=[0x747573,0xc7b99d,0x768966,0x554449,0xa6c8d9,0x858eb6,0xc78b56,0x433456]
function terreno(cena,r,mapas,trecho,z0,z1,x0,x1,tempo,vila){
  const n=Math.ceil((x1-x0)*3),k=Math.ceil((z1-z0)*3)
  const g=new T.PlaneGeometry(x1-x0,z1-z0,n,k)
  g.rotateX(-PI/2);g.translate((x0+x1)/2,0,(z1+z0)/2)
  const pos=g.attributes.position
  const cores=[]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),h=alturaRota(r,x,z)
    const d=distanciaRota(r,x,z)
    const f=suave(.69,1.58,d+.17*sin(5*x+sin(z*3)))
    const c=new T.Color(trecho?0xccb28e:[0xe2c194,0xe6cfb2,0xdaad75,0x99827b,0xb7d2da,0xe4cc94,0xffdb94,0xada7bb][r.i])
    c.lerp(new T.Color(solo[r.i]),f).multiplyScalar(.89+.07*sin(x*2+z)+.048*cos(x*3-z*7))
    if(vila){
      const d=vila.distancia(r,x,z)
      const orla=suave(.4,1.43,d+.17*cos(3*x+z*2))
      const jardim=suave(1.05,2.4,d)*suave(-45,-35,z)
      c.set(0x776451).lerp(new T.Color(0xbd995e),orla).lerp(new T.Color(0x7d8c45),jardim)
      if(Math.hypot(x-r.arena.x,z-r.arena.z)<6.9)c.set(0xbc9d74)
      c.multiplyScalar(.84+.12*sin(x*.93-z)+.07*cos(x*4.1-z*2.7))
    }
    cores.push(c.r,c.g,c.b)
    pos.setY(i,h)
    g.attributes.uv.setXY(i,x/3,z/3)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cores,3));g.computeVertexNormals()
  const key=trecho&&!r.vao?'lenho':[1,3,7].includes(r.i)||trecho?'fenda':r.i===2?'relva':'trilha'
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,
    map:mapas[key+'0'].value,normalMap:mapas[key+'1'].value,normalScale:new T.Vector2(.47,.47)})
  mat.customProgramCacheKey=()=>r.i===3?'rota-lava':'rota-solo'
  mat.onBeforeCompile=s=>{
    s.uniforms.relogio=tempo
    s.fragmentShader='uniform float relogio;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 texel=texture2D(map,vMapUv).rgb;
      float tom=dot(texel,vec3(.22,.7,.08));
      diffuseColor.rgb*=clamp(.26+3.1*tom,.25,1.52);
      ${r.i===3?'totalEmissiveRadiance+=vec3(1.7,.17,.01)*pow(max(0.,1.-abs(sin(vMapUv.x*5.+sin(vMapUv.y*7.))+sin(vMapUv.y*3.+tom*4.))),28.)*(.7+.24*sin(relogio*2.));':''}
    `)
  }
  const m=new T.Mesh(g,mat)
  m.receiveShadow=true;cena.add(m)
  return m
}

function torre(p,x,y,z,h,r){
  const c=r.i===7?0x5c536d:pedra
  p('laje',c,x,y+h*.45,z,4.3,h*1.1,4.3)
  for(const a of [.04,.62,.92,1])p('laje',0x907c64,x,y+h*a,z,4.73,.32,4.73)
  for(const s of [-1,1]){
    for(let i=-2;i<=2;i++){
      p('laje',c,x+i,y+h+.43,z+2*s,.56,.81,.56)
      if(abs(i)<2)p('laje',c,x+2*s,y+h+.43,z+i,.56,.81,.56)
    }
    p('madeira',0x322430,x+s,y+h*.77,z+2.15,.42,1.67,.11)
    p('luz',0xffb640,x+s,y+h*.77,z+2.23,.26,1.48,.08)
  }
  p('madeira',madeira,x,y+h+1.6,z,.11,3.8,.11)
  p('bronze',r.cor,x+.96,y+h+2.66,z,1.87,.88,.04)
}
function casa(p,x,y,z,r,rand){
  const h=3+rand()*2.2,w=3.8+rand(),tinta=rand()<.5?r.cor:0x375369
  p('laje',0xf3dba9,x,y+h/2-.32,z,w,h+.6,3.68)
  for(let i=-2;i<=2;i++){
    p('madeira',0x56372b,x+i*w*.236,y+h*.5,z+1.87,.14,h,.2)
    if(abs(i)===1){
      p('madeira',0x281b1c,x+i*1.3,y+h*.58,z+1.87,.78,1.18,.18)
      for(const s of [-1,1])for(const a of [-1,1])
        p('luz',0xfcb04e,x+i*1.3+s*.16,y+h*.58+a*.235,z+1.98,.31,.48,.12)
    }
  }
  p('madeira',madeira,x,y+.94,z+1.94,.97,2,.19)
  for(const v of [.19,h-.12])p('madeira',0x5c3726,x,y+v,z+1.88,w+.12,.2,.17)
  for(const s of [-1,1]){
    p('madeira',tinta,x,y+h+.58,z+s*1.09,w+.71,.23,2.77,0,s*.55)
    for(let j=0;j<9;j++)p('madeira',tinta,x,y+h+1.34-j*.159,z+s*.256*j,w+.79,.088,.36,0,s*.48)
  }
  p('laje',0x957457,x-1.11,y+h+1.14,z-.76,.6,2.37,.64)
}

function natureza(p,x,y,z,r,rand,k){
  if([3,5,7].includes(r.i)){
    drusa(p,rand,x,y,z,1.4+rand()*4)
    return
  }
  if(r.i===6){
    p('laje',0xe8c380,x,y+3,z,1.36,8,1.36,.2,.15)
    for(let i=0;i<5;i++)p('bronze',cobre,x,y+2+i*.55,z,1.49,.12,1.49,.2,.15)
    return
  }
  const escala=r.i===2?1.9:r.i===4?1.34:1
  const h=(3.1+rand()*3)*escala
  p('madeira',madeira,x,y+h*.37,z,.55*escala,h,.52*escala,k,.08)
  for(let i=0;i<9;i++){
    const a=2.4*i,d=rand()*1.45*escala
    const c=r.i===4?0xd4eafa:r.i===2?[0x426335,0x65a048,0x98b842][i%3]:[0x718936,0xb3b342,0x47754f][i%3]
    p('penha',c,x+sin(a)*d,y+h*(.74+rand()*.32),z+cos(a)*d,2.64*escala,1.46*escala,2.42*escala,a)
    if(r.i===2)p('luz',0x97ffbd,x+sin(a)*d,y+h*.63-rand()*3,z+cos(a)*d,.1,.23,.1)
  }
}
function horizonte(cena,r,tempo){
  const g=new T.SphereGeometry(130,32,18)
  const fundo=new T.Mesh(g,new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{cor:{value:new T.Color(r.ceu)}},
    vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir;uniform vec3 cor;
      void main(){
        vec3 n=normalize(dir);
        float halo=pow(max(0.,dot(n,normalize(vec3(-.43,.32,-1.)))),12.);
        vec3 c=mix(cor*1.48,cor*vec3(.29,.51,.81),smoothstep(-.2,.72,n.y));
        gl_FragColor=vec4(c+halo*vec3(.8,.52,.33),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  cena.add(fundo)
  const mar=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShaderMaterial({
    uniforms:{tempo,base:{value:new T.Color([0x188fa1,0x359185,0x26867e,0xb43504,0x80e4ff,0xddddff,0xce9459,0x482391][r.i])}},
    vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float tempo;uniform vec3 base;
    void main(){
      float a=sin(v.x*2.+sin(v.y*1.6+tempo))+sin(v.y*2.+tempo*.63)+.5*sin(5.*v.y+sin(v.x*3.+tempo));
      vec3 c=base*(1.+.21*a)+vec3(.53,.37,.09)*smoothstep(1.63,2.45,a);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }))
  mar.rotation.x=-PI/2;mar.position.set(0,r.i===5?-14:.3,-19);cena.add(mar)
}

export function criarTerras(jogo,mapas,ambiente,modelo){
  const r=jogo.r,tempo={value:0},rand=sementes(177+r.i)
  const vila=r.i===1?modelo:null,brasa=r.i===3?modelo:null
  const cena=new T.Scene()
  cena.environment=ambiente;cena.environmentIntensity=.34
  cena.background=new T.Color(r.ceu)
  cena.fog=new T.FogExp2(r.ceu,r.i===7?.034:.023)
  const sol=new T.DirectionalLight(r.i===7?0x94bbff:0xffe6bc,r.i===7?2.36:3.85)
  sol.castShadow=true;sol.shadow.mapSize.set(1536,1536)
  Object.assign(sol.shadow.camera,{left:-19,right:19,bottom:-19,top:19,near:1,far:90})
  sol.shadow.bias=-.0002;sol.shadow.normalBias=.027
  cena.add(sol,sol.target,new T.HemisphereLight(r.i===7?0x9996ee:0xe5faff,0x947963,1.22))
  horizonte(cena,r,tempo)
  const h=(x,z)=>alturaRota(r,x,z)
  const {peca:p,construir}=oficina(cena,mapas,tempo)
  const arvores=[]
  const mira=r.i===1?feirante(cena,r):null
  const verde=[0,1,2,5].includes(r.i)
  function plantarLocal(x,z,k){
    const galhos=Array.from({length:6},(_,j)=>({
      r:j===5?0:.55+rand()*.65,h:j===5?4.05:2.55+rand(),
      dados:Array.from({length:8},()=>[rand(),rand()])
    }))
    arvores.push({x,y:h(x,z)-.1,z,k,cor:r.i===2?0x759d39:0xa3a93f,fase:rand()*6.28,galhos})
  }
  const campina=verde?criarCampina(cena,tempo,mapas.clima,(x,z,caminho)=>{
    if(abs(x)>15||z>11||z< -52||z< -15&&z> -25||Math.hypot(x-r.arena.x,z-r.arena.z)<6.6)return 0
    if(caminho)return vila?vila.distancia(r,x,z):distanciaRota(r,x,z)*.79
    return h(x,z)
  }):null
  terreno(cena,r,mapas,false,-15,13,-16,16,tempo,vila)
  terreno(cena,r,mapas,false,-57,-25,-16,16,tempo,vila)
  const travessia=new T.Group()
  cena.add(travessia)
  const tab=oficina(travessia,mapas,tempo)
  for(const faixa of jogo.pontes){
    const {z,largura,comprimento}=faixa
    const m=terreno(travessia,r,mapas,true,z-comprimento/2,z+comprimento/2,r.colo-largura/2,r.colo+largura/2,tempo)
    m.castShadow=true
    const y=h(r.colo,z)
    tab.peca('laje',rochas[r.i],r.colo,y-.49,z,largura-.09,.85,comprimento-.05,0,Math.atan(r.subida/25))
    for(let i=0;i<Math.floor(comprimento*3);i++){
      const b=z-comprimento/2+.18+i/3
      tab.peca(r.vao||r.i===4?'bronze':'madeira',r.i===4?0x99ecff:r.vao?rochas[r.i]:i%3?0x84512e:0xaf7243,r.colo,h(r.colo,b)+.025,b,largura+.07,.11,.313,0,Math.atan(r.subida/25))
    }
    if(!r.vao)for(const s of [-1,1]){
      const x=r.colo+s*1.98
      for(let j=0;j<=5;j++){
        const b=z+j*2-5,t=h(x,b)
        tab.peca('madeira',madeira,x,t+.37,b,.19,1.51,.19)
        tab.peca('bronze',cobre,x,t+1.07,b,.22,.11,.22)
        if(j===0||j===5)tab.peca('luz',0xffc346,x,t+1.32,b,.3,.44,.3)
        if(j<5)for(const a of [.43,.91])tab.peca('madeira',0x94572a,x,h(x,b+1)+a,b+1,.13,.14,2.1,0,Math.atan(r.subida/26))
      }
    }
    for(const s of [-1,1])for(const k of [-1,1]){
      const x=r.colo+s*(largura*.5-.16),b=z+k*(comprimento/2-.19)
      tab.peca('luz',r.luz,x,h(x,b)+.13,b,.23,.28,.23)
    }
  }
  tab.construir()
  for(const z of [-15,-25]){
    const s=z===-15?1:-1
    for(let i=-15;i<=15;i++){
      const y=h(i,z)
      p('laje',rochas[r.i],i,y-3.32,z+s*.52,1.01,6.12,1)
      if(abs(i-r.colo)>2.5)p('penha',rochas[r.i],i,y-1.9,z+s*.69,2.2,3.2,2.3,i)
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<45;j++){
      const x=s*(25+rand()*20),z=15-2*j,k=4+rand()*14
      p('penha',rochas[r.i],x,1,z,11,k*2,9,j,.31)
      if(r.i===4)p('penha',0xe4f6ff,x+1,k*.91,z,7,k*.53,7,j,.26)
    }
    for(let j=0;j<23;j++){
      const z=11-j*3
      if(z< -15&&z> -25)continue
      const x=s*(17.3+rand()*1.9),y=h(x,z)
      p('penha',rochas[r.i],x,y-3,z,6,6+rand()*(vila?1.2:7),5,j)
      if(vila&&j%2===0)vila.bairro(x,z,j)
      else if(r.i===1&&j%2===0)casa(p,x,y,z,r,rand)
      else if(verde&&j%3===0)plantarLocal(s*15,z,r.i===2?3.5:1.55)
      else if(!verde&&j%2===0)natureza(p,x,y,z,r,rand,j)
    }
    for(const z of [-39,-30,-9,2]){
      const x=s*(r.i===1?10:12.7),y=h(x,z)
      if(distanciaRota(r,x,z)<3.9||Math.hypot(x-r.desvio.x,z-r.desvio.z)<4)continue
      const casaNaVila=r.i===1||r.i===0&&z> -15
      if(vila)vila.casa(x,z)
      else if(casaNaVila)casa(p,x,y,z,r,rand)
      else if(verde)plantarLocal(x,z,r.i===2?2.45:1.46)
      else natureza(p,x,y,z,r,rand,z)
      jogo.obstaculos.push({x,z,w:casaNaVila?2.7:.69,d:casaNaVila?2.22:.73})
    }
  }
  // Silhuetas que identificam o destino antes de cruzar o desfiladeiro.
  const a=r.arena,ym=h(a.x,a.z)
  for(let j=-4;j<=4;j++){
    const x=a.x+j*5,z=-56+rand()*1.6
    if(r.i===1||r.i===0){
      if(j%2===0)torre(p,x,ym,z,(r.i===1?13:7)-abs(j)+rand()*3,r)
      else p('laje',pedra,x,ym+3,z,6,8,3)
    }else if(r.i===6){
      for(let k=0;k<12;k++)p('laje',0xd1a268,x,ym+k,z-11,19-k*1.5,1.12,18-k*1.4)
    }else if(r.i===2)plantarLocal(x,z,3.8)
    else{
      p('penha',rochas[r.i],x,ym+2,z,7,9+rand()*18,8,j)
      drusa(p,rand,x,ym,z+2,4+rand()*12)
    }
  }
  if(r.i===1){
    for(const [x,z,cor] of [[-7,1,0x297583],[6,1,0xb64d34],[-9,-34,0x26746a]]){
      const y=h(x,z)
      jogo.obstaculos.push({x,z,w:2.08,d:1.04})
      if(vila){vila.banca(x,z,cor);continue}
      p('madeira',madeira,x,y+.52,z,3.8,1.05,1.51)
      for(const s of [-1,1])p('madeira',madeira,x+1.79*s,y+1.47,z,.13,3.13,.14)
      for(let j=0;j<11;j++){
        const u=x+(j-5)*.371
        p('madeira',j%2?0xeedca8:cor,u,y+2.72,z,.378,.087,2.83,0,.24)
        p('madeira',j%2?0xeedca8:cor,u,y+2.21,z+1.34,.378,.39,.069)
        for(let l=0;l<4;l++)p('disco',[0xea873b,0x98b836,0xb93b26][j%3],u,y+1.12,z+l*.28-.53,.187,.21,.19)
      }
    }
    for(const s of [-1,1])torre(p,r.colo+s*5,h(r.colo,-25),-25.7,8,r)
    portal(p,r.colo,h(r.colo,-25),-25.25,2.78,4.9)
  }
  if(r.i===5)for(let i=0;i<17;i++){
    const x=(i%2?1:-1)*(16+rand()*13),y=12+rand()*12,z=-rand()*57
    p('penha',0x958388,x,y,z,6,4.7,6,i);p('penha',0x82aa63,x,y+1.54,z,5,1.37,5)
  }
  if(r.i===7)for(let i=0;i<90;i++)p('cristal',0x8762d5,rand()*42-21,23+rand()*7,-rand()*65,2,rand()*9+4,2,i,PI)
  if(vila)for(const [x,z,k] of [[-15,-9,2.1],[15,-12,1.87],[-6,-24.94,1.45],[9,-52.6,1.8]])plantarLocal(x,z,k)
  if(arvores.length)plantar(cena,arvores,tempo,mapas,h)
  for(let j=0;j<1150;j++){
    const x=rand()*30-15,z=rand()*61-51,y=h(x,z)
    if(z< -15&&z> -25||distanciaRota(r,x,z)<1.12||Math.hypot(x-a.x,z-a.z)<7||vila&&vila.distancia(r,x,z)<.85)continue
    const k=rand()*.25+.06
    if(j%6===0||[3,4,6,7].includes(r.i)){
      p('penha',rochas[r.i],x,y,z,k*1.7,k,k,j)
    }else if(j%7===0){
      p('folha',0x79923b,x,y+.21,z,.03,.48,.03)
      for(let q=0;q<6;q++)p('folha',j%3?0xffefcf:0xff9f55,x+.044*sin(q),y+.45,z+.044*cos(q),.065,.047,.088,q)
    }
  }
  for(let j=0;j<32;j++){
    const ang=2*PI*j/32,x=a.x+sin(ang)*6.8,z=a.z+cos(ang)*6.8
    p('bronze',cobre,x,h(x,z)+.024,z,1.26,.04,.16,ang)
  }
  for(const v of [r.baixa,r.alta]){
    const y=h(v.x,v.z)
    for(let j=0;j<3;j++)p('disco',j%2?cobre:r.cor,v.x,y+.012*j,v.z,1.82-j*.29,.043,1.82-j*.29)
    p('anel',cobre,v.x,y+.081,v.z,.97,.97,.97,0,PI/2)
  }
  portal(p,r.marco.x,ym,r.marco.z,2.48,3.25)
  vila?.montar(cena,r,h,p,sol)
  construir()
  const visao=new Set()
  for(const m of cena.children)if(m.isInstancedMesh&&m.material.isMeshStandardMaterial)visao.add(m.material)
  for(const mat of visao)liberarVisao(mat,mapas)
  const saida=cortina(tempo)
  saida.position.set(r.marco.x,ym+2.4,r.marco.z);saida.scale.set(2.56,1.72,1);cena.add(saida)
  const criar=(geo,cor)=>{
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:cor}))
    cena.add(m);return m
  }
  // O número de luzes faz parte da chave dos shaders de toda a cena.
  // Mantê-las fora das gemas evita recompilar ao recolher um prêmio.
  const luzes=[]
  const farois=[r.baixa,r.alta,r.desvio].map((v,i)=>{
    const m=criar(new T.OctahedronGeometry(i===2?.41:.52),i===2?0xffbe38:r.luz)
    m.position.set(v.x,h(v.x,v.z)+1.15,v.z)
    const l=new T.PointLight(i===2?0xffbb33:r.luz,6,4)
    cena.add(l);luzes.push(l);return m
  })
  const defesa=criar(new T.IcosahedronGeometry(1.13,2),0x6ef9ff)
  Object.assign(defesa.material,{transparent:true,opacity:.27,depthWrite:false})
  const feixe=criar(new T.CylinderGeometry(.048,.1,1,9),0xffed89)
  const miraSalto=criar(new T.RingGeometry(.28,.335,36),0xffe6a3)
  const pulso=criar(new T.RingGeometry(.85,1,48),0xffec94)
  for(const anel of [miraSalto,pulso]){
    anel.rotation.x=-PI/2
    Object.assign(anel.material,{transparent:true,depthWrite:false,side:T.DoubleSide})
  }
  const eixo=new T.Vector3(0,1,0),origem=new T.Vector3(),vetor=new T.Vector3()
  const atores=jogo.todos.map(o=>criatura(cena,o,r,mapas,o.chefe?brasa:null,modelo?.para?.(o)))
  const poeira=new T.BufferGeometry(),pts=[]
  for(let i=0;i<1250;i++)pts.push(rand()*33-16,rand()*16,-rand()*64+10)
  poeira.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  const flocos=new T.Points(poeira,new T.PointsMaterial({color:r.i===4?0xffffff:r.luz,size:r.i===4?.082:.045,transparent:true,opacity:.73}))
  cena.add(flocos)
  const alvo=new T.Vector3()
  const seguirForte=jogo.forte?cameraForte():null
  function pintar(m,lente){
    const {x,y,z}=m.pos,t=tempo.value=jogo.tempo
    mira?.(t,m.pos,jogo.noMercado)
    sol.position.set(x-14,y+(vila?17:23),z+9);sol.target.position.set(x,y,z)
    for(const animar of atores)animar(t)
    flocos.position.y=(r.i===4?-1:1)*((t*.8)%4)
    flocos.position.x=sin(t*.7)
    travessia.visible=jogo.estado>0
    saida.visible=jogo.estado===3
    farois.forEach((v,i)=>{
      v.visible=i===2?!jogo.reliquia:i===jogo.estado
      v.rotation.y=t*1.93
      const perto=1-suave(1.3,3,Math.hypot(x-v.position.x,z-v.position.z))
      v.position.y=h(v.position.x,v.position.z)+1.22+1.32*perto+.13*sin(t*3)
      v.scale.setScalar(1-.48*perto)
      luzes[i].position.copy(v.position)
      luzes[i].intensity=v.visible?6:0
    })
    defesa.visible=jogo.escudo>0
    defesa.position.set(x,y+.78,z)
    feixe.visible=jogo.efeito>0
    if(feixe.visible){
      const o=jogo.alvo
      origem.set(x,y+.89,z)
      vetor.set(o.x,h(o.x,o.z)+(o.chefe?1.73:.81),o.z).sub(origem)
      feixe.position.copy(origem).addScaledVector(vetor,.5)
      feixe.scale.set(jogo.efeito*5,vetor.length(),jogo.efeito*5)
      feixe.quaternion.setFromUnitVectors(eixo,vetor.normalize())
    }
    const piso=jogo.piso(x,z)
    miraSalto.visible=!m.noChao&&piso!=null
    if(miraSalto.visible){
      const alvo=jogo.todos.find(o=>jogo.sobPes(o,m.pos)&&y>=dorso(o,r,t))
      miraSalto.position.set(x,alvo?dorso(alvo,r,t)+.12:piso+.09,z)
      miraSalto.material.color.set(alvo?0x62ffdc:0xffe6a3)
    }
    const q=m.quique,f=q?(m.tempo-q.t)/.33:1
    pulso.visible=f<1
    if(pulso.visible){
      pulso.position.set(q.x,q.y+.12+f*.23,q.z)
      pulso.scale.setScalar(.32+1.23*f)
      pulso.material.opacity=1-f
    }
    if(seguirForte){
      seguirForte(m,jogo,h(x,z),lente)
      campina?.atualizar(lente,x,y,z,t,false,false,.92)
      return
    }
    const luta=(jogo.estado===2||jogo.estado===3&&!m.noChao)&&z< -33
    const foco=luta?jogo.boss:null
    const salto=Math.max(0,y-h(x,z))
    const base=y-salto*.81
    const extra=Math.max(0,salto-1.1)
    // Reserve o topo da imagem para a barra de vida mesmo com as asas abertas.
    const voo=foco?.tipo==='dragao'?1:foco?.tipo==='serpe'?.62:0
    alvo.set(foco?(x+foco.x)*.5:x,base+(luta?1+voo*1.35:1.24)+extra*.29,luta?(z+foco.z)*.5:z-2.6)
    lente.position.set(alvo.x,base+(luta?6.6+voo:3.48)+extra*.79,alvo.z+(luta?9.8+voo*3.85:8.33)+extra*.33)
    lente.lookAt(alvo)
    lente.updateMatrixWorld()
    campina?.atualizar(lente,x,y,z,t,false,false,.92)
  }
  return {cena,pintar,liberar(){
    const materiais=new Set(),geometrias=new Set()
    cena.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      if(o.geometry)geometrias.add(o.geometry)
      if(o.material)materiais.add(o.material)
      if(o.customDepthMaterial)materiais.add(o.customDepthMaterial)
    })
    geometrias.forEach(g=>g.dispose());materiais.forEach(m=>m.dispose())
    modelo?.liberar()
    campina?.vento.mapa.dispose()
    sol.shadow.dispose()
  }}
}

// O centro acompanha o piso. A câmera só sobe com a parte alta do arco,
// para manter os pés e o ponto de aterrissagem visíveis durante a queda.
export function cameraForte(){
  const centro=new T.Vector3(),destino=new T.Vector3(),olhar=new T.Vector3()
  let anterior,frente=0,lateral=0,arena=0
  return (m,jogo,piso,lente)=>{
    const {x,y,z}=m.pos
    const dt=jogo.tempo-(anterior??jogo.tempo)
    const reiniciar=anterior==null||dt<0||Math.hypot(x-centro.x,z-centro.z)>6
    anterior=jogo.tempo
    const k=reiniciar?1:1-Math.exp(-7*dt)
    const luta=jogo.estado===2?suave(32,39,-z):0
    arena+=(luta-arena)*k
    lateral+=(T.MathUtils.clamp(m.vx*.26,-1,1)-lateral)*k
    frente+=(T.MathUtils.clamp(-m.vz*.28,-1.25,1)-frente)*k
    const alto=Math.max(0,y-piso-.75)
    destino.set(x,piso+alto*.38,z)
    centro.lerp(destino,reiniciar?1:1-Math.exp(-15*dt))
    // O deslocamento limitado evita puxar a câmera para longe do jogador
    // quando ele toma impulso nas bordas da arena.
    const dx=T.MathUtils.clamp((jogo.boss.x-x)*.43,-2.4,2.4)
    const dz=T.MathUtils.clamp((jogo.boss.z-z)*.43,-2.4,2.4)
    olhar.set(centro.x+lateral*(1-arena)+dx*arena,
      centro.y+1.24+.12*alto,centro.z-(1.85+frente)*(1-arena)+dz*arena)
    lente.position.set(centro.x-lateral*.38*(1-arena)+dx*arena,
      centro.y+2.68+3.92*arena+alto*.48,
      centro.z+5.25+4.55*arena+dz*arena+alto*.4)
    lente.lookAt(olhar)
    lente.updateMatrixWorld()
  }
}
