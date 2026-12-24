import * as T from 'three'
import {ampliarValdora} from '../mapa/povoado.js'
import {cores,tingir} from './paletas.js'
import {distanciaRota,suave} from '../mapa/relevo.js'

// Rocha, campo, trilha, copa, alto do céu, horizonte, luz direta.
export const rotas=[
  cores(0x397d91,0x71b340,0xf4b977,0x2cab85,0x126ed8,0x8feaff,0xffe6bc),
  cores(0xb76f51,0x9ca837,0xe5a66c,0xed833b,0x286dd7,0xffcd86,0xffd49c),
  cores(0x287360,0x299868,0xdb9760,0x28ca89,0x1e72bb,0x85eac4,0xffe6a3),
  cores(0x81405a,0x674157,0xad6d5f,0xae4a42,0x552255,0xff784d,0xffb26d),
  cores(0x4470c7,0xaed6f5,0x77afe7,0x93d2fa,0x214ab5,0x88d7ff,0xffedde),
  cores(0x9372cd,0x62baa5,0xf0cd91,0xf678cc,0x4c46d3,0xffbee6,0xffede0),
  cores(0xc66731,0xec974d,0xffcb74,0xcf7c30,0x356eeb,0xffc089,0xffdea6),
  cores(0x583988,0x665090,0xab8ed0,0x6a489d,0x151044,0x7d59b6,0xc0caff),
]

const ceu=`
  varying vec3 dir;
  uniform vec3 alto,faixa,sol;
  void main(){
    vec3 n=normalize(dir);
    vec3 c=mix(faixa,alto,smoothstep(-.075,.56,n.y));
    float luz=max(0.,dot(n,normalize(vec3(-.43,.32,-1.))));
    vec2 p=n.xz/max(.09,n.y+.16);
    float massa=sin(p.x*3.+sin(p.y*4.))+.57*cos(5.*p.y+sin(7.*p.x))+.23*sin(12.*p.x+p.y*7.);
    float nuvem=smoothstep(.86,.95,massa)*smoothstep(.015,.25,n.y);
    c=mix(c,mix(faixa,sol*1.35,smoothstep(.91,1.56,massa)),.59*nuvem);
    c+=sol*(.55*pow(luz,15.)+1.6*smoothstep(.997,.9976,luz));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// O mesmo plano cobre o canal e a costa. Coordenadas das duas margens em metros.
const agua=`
  float d=max(abs(v.x)-16.,max(5.-abs(z+20.),max(z-13.,-57.-z)));
  float borda=d+.16*ondula;
  vec3 c=mix(vec3(.015,.84,.71),vec3(.008,.127,.53),smoothstep(.2,6.,borda));
  c+=vec3(.12,.84,1.)*smoothstep(1.71,1.95,ondula);
  c=mix(c,vec3(1.36,1.6,1.55),1.-smoothstep(.3,.54,borda));`

const canais={
  6:`float duna=smoothstep(.22,.39,sin(.49*z+.54*sin(v.x*.83)));
    vec3 c=mix(vec3(.84,.24,.05),vec3(1.39,.65,.16),duna);`,
  7:`float veio=smoothstep(.58,.68,cos(z*2.7+.66*ondula+.36*tempo));
    vec3 c=vec3(.062,.019,.24)+vec3(.4,.055,.83)*veio;`,
  5:`float banco=smoothstep(.04,.77,cos(v.x*.49)+sin(z*.72+tempo*.14)+.13*ondula);
    vec3 c=mix(vec3(.36,.39,.91),vec3(1.48,1.22,1.63),banco);`,
  3:`float calor=.5+.24*ondula+.17*cos(.62*v.x+.4*z+tempo);
    vec3 c=mix(vec3(.64,.023,.009),vec3(2.5,.38,.015),smoothstep(.17,.57,calor));
    c+=vec3(1.7,.95,.1)*smoothstep(.67,.73,calor);`
}
const acabamento={
  6:`float duna=sin(vMapUv.y*16.+sin(vMapUv.x*4.+vMapUv.y)*1.13);
     diffuseColor.rgb=(.93+.47*tom)*mix(vec3(.93,.79,.69),vec3(1.03),smoothstep(-.77,.14,duna));`,
  7:`float fio=1.-smoothstep(.107,.137,tom);
     totalEmissiveRadiance+=vec3(.195,.034,.44)*fio*(.62+.23*cos(vMapUv.x+relogio));`,
  4:`float gelo=smoothstep(.48,.72,sin(vMapUv.x*3.1+vMapUv.y+tom)*cos(vMapUv.y*3.));
     diffuseColor.rgb=mix(vec3(.85,.96,1.),vec3(.59,.82,1.),gelo)*(.87+.41*tom);`,
  3:`float calor=1.-smoothstep(.119,.155,tom);
     float pulso=.82+.17*sin(relogio*1.35+vMapUv.y*1.9);
     totalEmissiveRadiance+=vec3(1.98,.25,.012)*calor*calor*pulso;`
}

function superficie(pintura){
  return `
    varying vec2 v;
    uniform float tempo;
    uniform vec3 faixa;
    void main(){
      float z=-19.-v.y;
      float ondula=sin(v.x*1.56+sin(z*1.7+tempo))+sin(z*3.1+tempo*.68+sin(.83*v.x));
      ${pintura}
      gl_FragColor=vec4(mix(c,faixa,smoothstep(29.,88.,length(v))),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}

function pintarPiso(m,r,t,tempo,ponte){
  const {color,position}=m.geometry.attributes
  const cor=new T.Color()
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i)
    const borda=distanciaRota(r,x,z)+.14*Math.sin(x*3+z)
    if(ponte)cor.set(0xffc475)
    else if(r.i===1){
      // A distância das bancas e vielas já vem pintada nos vértices.
      cor.fromBufferAttribute(color,i)
      cor.r*=1.24;cor.g*=1.07;cor.b*=.86
    }else{
      cor.copy(t.caminho).lerp(t.capim,suave(.76,1.83,borda))
    }
    cor.multiplyScalar(.94+.065*Math.sin(x*1.23+Math.cos(z*1.91)))
    color.setXYZ(i,cor.r,cor.g,cor.b)
  }
  color.needsUpdate=true
  const mat=m.material
  mat.normalScale.setScalar(r.i===4?.075:.24)
  mat.customProgramCacheKey=()=>`rota-pintada-${r.i}-${ponte}`
  mat.onBeforeCompile=s=>{
    s.uniforms.relogio=tempo
    s.fragmentShader='uniform float relogio;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 tinta=texture2D(map,vMapUv).rgb;
      float tom=dot(tinta,vec3(.22,.7,.08));
      diffuseColor.rgb*=clamp(.53+1.73*tom,.54,1.29);
      ${ponte?'':acabamento[r.i]??''}
    `)
  }
}

// O brilho acompanha as faces da gema. A borda azul-escura recorta a silhueta
// também sobre neve e areia, sem uma segunda malha.
function esmaltar(mat){
  mat.fog=false
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 faceGema;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      faceGema=normalMatrix*normal;`)
    s.fragmentShader='varying vec3 faceGema;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 f=normalize(faceGema);
      outgoingLight*=.73+.58*f.y;
      outgoingLight+=vec3(.89,.8,.55)*smoothstep(.78,.97,dot(f,normalize(vec3(-.6,.6,.54))));
      outgoingLight=mix(vec3(.024,.043,.12),outgoingLight,smoothstep(.09,.32,abs(f.z)));
      #include <opaque_fragment>`)
  }
}

// Só as pedrinhas decorativas têm menos de 32 cm de altura.
// Compactar o lote mantém as penhas, as árvores e os limites físicos intactos.
function filtrarCascalho(m){
  const matriz=new T.Matrix4(),cor=new T.Color()
  let n=0
  for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,matriz)
    if(Math.hypot(...matriz.elements.slice(4,7))<.32&&i%5!==0)continue
    m.getColorAt(i,cor)
    m.setMatrixAt(n,matriz)
    m.setColorAt(n++,cor)
  }
  m.count=n
}

const prontas=new WeakSet()
export function pintarRota(cena,r,mapas){
  const t=rotas[r.i]
  if(!t||prontas.has(cena))return
  const mar=cena.children.find(m=>m.material?.uniforms?.base&&m.material.uniforms.tempo)
  if(!mar)return
  prontas.add(cena)
  if(r.i===1&&mapas.acervo)ampliarValdora(cena,r,mapas)
  mapas.exterior.value=0
  tingir(mapas.paleta,t,1)
  cena.userData.tintaCapim?.value.copy(mapas.paleta.capim.value)
  cena.background.copy(t.horizonte)
  cena.fog.color.copy(t.horizonte)
  cena.fog.density=.0145
  const faixa={value:t.horizonte},tempo=mar.material.uniforms.tempo
  mar.material.uniforms.faixa=faixa
  mar.material.fragmentShader=superficie(canais[r.i]??agua)
  for(const m of cena.children){
    const mat=m.material,geo=m.geometry?.type
    if(m.userData.peca==='penha'&&[3,4,6,7].includes(r.i))filtrarCascalho(m)
    if(m.userData.peca==='penha'&&r.i===4)mat.defines.NEVE=1
    if(m.userData.peca==='penha'&&r.i===2)mat.defines.COPAS_VERDES=1
    if(m.userData.peca==='cristal'&&r.i===7)mat.emissive.set(0xae46f6)
    if(m.userData.peca==='cristal'&&r.i===3){
      mat.emissive.set(0xff490a)
      mat.color.set(0xff7c51)
    }
    if(m.isDirectionalLight){
      m.color.copy(t.sol)
      m.intensity=r.i===4?3.15:r.i===7?3.35:3.65
    }else if(m.isHemisphereLight){
      m.color.set(0xd0eeff).lerp(t.ceu,.23)
      m.groundColor.copy(t.caminho).lerp(t.ceu,.42)
      m.intensity=1.36
    }else if(geo==='SphereGeometry'&&mat.uniforms?.cor){
      Object.assign(mat.uniforms,{faixa,alto:{value:t.ceu},sol:{value:t.sol}})
      mat.fragmentShader=ceu
    }else if(geo==='PlaneGeometry'&&mat.vertexColors&&mat.normalMap){
      pintarPiso(m,r,t,tempo,false)
    }else if(geo==='OctahedronGeometry'&&mat.isMeshBasicMaterial&&!m.isInstancedMesh){
      esmaltar(mat)
    }else if(m.isGroup&&m.children.some(p=>p.userData.peca==='laje')){
      for(const faixa of m.children){
        if(faixa.geometry?.type==='PlaneGeometry'&&faixa.material.vertexColors&&faixa.material.normalMap)
          pintarPiso(faixa,r,t,tempo,true)
      }
    }
  }
}
