import * as T from 'three'
import {terreno,caminhos,gruta} from './relevo.js'
import {luzNatural} from '../visual/materiais.js'

const {sin,cos,hypot}=Math
const colunas=19,linhas=7
const passo=1/120
// Rede de tecido, presa apenas na tralha. Restrições de comprimento, cisalhamento e dobra.
export class Flâmula {
  constructor(){
    const g=this.geo=new T.PlaneGeometry(1.34,.56,colunas,linhas)
    const p=g.attributes.position
    this.pinos=new Set()
    this.links=[]
    this.sobra=0
    for(let i=0;i<p.count;i++){
      const u=g.attributes.uv.getX(i)
      p.setXYZ(i,1.34*u,p.getY(i)*(1-.32*u),.023*sin(u*13))
      if(u===0)this.pinos.add(i)
    }
    const l=colunas+1
    const unir=(i,j,k)=>{
      const d=hypot(p.getX(i)-p.getX(j),p.getY(i)-p.getY(j),p.getZ(i)-p.getZ(j))
      this.links.push([3*i,3*j,d,k,this.pinos.has(i)?0:1,this.pinos.has(j)?0:1])
    }
    for(let i=0;i<p.count;i++){
      const a=i%l,b=Math.floor(i/l)
      if(a) unir(i,i-1,.97)
      if(b) unir(i,i-l,.99)
      if(a&&b){unir(i,i-l-1,.58);unir(i-1,i-l,.58)}
      if(a>=2)unir(i,i-2,.35)
      if(b>=2)unir(i,i-l*2,.24)
    }
    this.anterior=p.array.slice()
    this.t=0
  }
  animar(dt,fase,rajada){
    const p=this.geo.attributes.position,arr=p.array
    this.sobra+=Math.min(.06,dt)
    if(this.sobra<passo)return
    while(this.sobra+1e-9>=passo){
      this.sobra-=passo
      this.t+=passo
      for(let i=0;i<p.count;i++){
        if(this.pinos.has(i)) continue
        const k=i*3,onda=6*this.t-6.5*arr[k]+fase
        const forca=18+7*sin(2.2*this.t+fase)+rajada
        const fx=forca,fy=-7.6+5*cos(onda*1.17),fz=forca*sin(onda)+5*sin(2.7*onda+arr[k+1]*5)
        for(let j=0;j<3;j++){
          const a=k+j,r=arr[a],f=j===0?fx:j===1?fy:fz
          arr[a]+=(r-this.anterior[a])*.981+f*passo*passo
          this.anterior[a]=r
        }
      }
      for(let it=0;it<4;it++)for(const [a,b,d,k,wa,wb] of this.links){
        if(!wa && !wb)continue
        const x=arr[a]-arr[b],y=arr[a+1]-arr[b+1],z=arr[a+2]-arr[b+2]
        const f=(1-d/Math.max(.00001,Math.sqrt(x*x+y*y+z*z)))*k/(wa+wb)
        arr[a]-=x*f*wa;arr[a+1]-=y*f*wa;arr[a+2]-=z*f*wa
        arr[b]+=x*f*wb;arr[b+1]+=y*f*wb;arr[b+2]+=z*f*wb
      }
    }
    p.needsUpdate=true
    this.geo.computeVertexNormals()
  }
}

function linho(){
  if(typeof document==='undefined')return null
  const tela=document.createElement('canvas')
  tela.width=768;tela.height=320
  const c=tela.getContext('2d')
  c.fillStyle='#bd3320';c.fillRect(0,0,768,320)
  c.fillStyle='#ffe2a6'
  c.fillRect(17,0,27,320);c.fillRect(720,0,8,320)
  c.fillRect(0,17,768,5);c.fillRect(0,298,768,5)
  c.lineWidth=2;c.strokeStyle='#ffcb84';c.setLineDash([6,4]);c.strokeRect(8,9,751,300);c.setLineDash([])
  c.beginPath();c.arc(261,149,74,0,Math.PI*2);c.fill()
  c.strokeStyle='#bd3320';c.lineWidth=14
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(163,141+j*29)
    c.bezierCurveTo(224,63+j*29,262,220+j*29,355,124+j*29);c.stroke()
  }
  c.strokeStyle='#ffdf98';c.lineWidth=6
  c.beginPath();c.moveTo(380,165);c.bezierCurveTo(499,60,512,232,679,129);c.stroke()
  c.fillStyle='#48291e33'
  for(let i=0;i<768;i+=3){c.fillRect(i,0,1,320);c.fillRect(0,i,768,1)}
  const m=new T.CanvasTexture(tela);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
  return m
}

export function sinais(cena,por,obstaculos,tempo,vento){
  const velas=[]
  const mat=new T.MeshPhysicalMaterial({map:linho(),side:T.DoubleSide,roughness:.89,sheen:.78,sheenColor:0xffae6d})
  for(const [x,z] of [[-2.12,-4.7],[2.12,-4.7],[-20.2,-17.2],[20.2,-17.2]]){
    const y=terreno(x,z),h=2.65
    por('tronco',0x945738,x,y+h*.47,z,.082,h*1.14,.082)
    por('bola',0xb48345,x,y+h+.09,z,.13,.14,.13)
    for(const dy of [-.54,-.48,-.41,.03,0])
      por('tronco',0xffd284,x,y+h+dy-.08,z,.103,.038,.103)
    obstaculos.push([x,z,.24])
    const pano=new Flâmula(),m=new T.Mesh(pano.geo,mat)
    m.position.set(x,y+h-.34,z)
    m.rotation.y=.35
    m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false
    cena.add(m)
    velas.push({x,z,pano})
  }
  flores(cena,tempo,vento)
  let ant=0
  return (x,z,t)=>{
    const dt=t-ant;ant=t
    for(const v of velas){
      const d=hypot(x-v.x,z-v.z)
      if(d<34)v.pano.animar(dt,v.x,Math.max(0,2-d)*5)
    }
  }
}

function flores(cena,tempo,vento){
  // Um único molde com caule, folhas, corola e miolo, repetido por instância.
  const pos=[],cores=[],idx=[]
  function ponto(x,y,z,c){pos.push(x,y,z);cores.push(...c)}
  function petala(a,base,d,l,queda,c){
    const i=pos.length/3,dx=cos(a),dz=sin(a)
    ponto(0,base,0,c)
    ponto(d*.68*dx-l*dz,base+queda*.6,d*.68*dz+l*dx,c)
    ponto(d*.64*dx,base+queda*.6+.006,d*.64*dz,c)
    ponto(d*.68*dx+l*dz,base+queda*.6,d*.68*dz-l*dx,c)
    ponto(d*dx,base+queda,d*dz,c)
    idx.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3)
  }
  const cor=[.085,.25,.02]
  for(let i=0;i<3;i++){
    const a=2.094*i
    ponto(.004*cos(a),0,.004*sin(a),cor);ponto(.003*cos(a),.51,.003*sin(a),cor)
    const j=i*2,k=(j+2)%6
    idx.push(j,j+1,k,k,j+1,k+1)
  }
  for(let i=0;i<3;i++)petala(i*2.094,.23+i*.057,.116,.032,.06,cor)
  for(let i=0;i<11;i++)petala(i*.571,.51,.06,.014,.017*sin(i*1.5),[1.2,1.12,.87])
  for(let i=0;i<6;i++)petala(i*1.047,.525,.021,.01,-.012,[1.35,.49,.035])
  const g=new T.BufferGeometry()
  g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(cores,3));g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.uniforms.segundos=tempo
    s.uniforms.toque={value:vento.mapa}
    s.vertexShader=luzNatural+'uniform sampler2D toque;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 mundo=instanceMatrix*vec4(transformed,1.);
      vec2 p=instanceMatrix[3].xz;
      mundo.xyz=mix(instanceMatrix[3].xyz,mundo.xyz,smoothstep(.38,1.28,distance(cameraPosition,instanceMatrix[3].xyz)));
      float v=position.y;
      vec2 empurrao=(texture2D(toque,(p+.0625)/16.).rg*255.-128.)/127.;
      float vento=.41+.18*lufada(p);
      mundo.xz+=v*v*(vec2(vento,-.35*vento)+empurrao*(1.-smoothstep(5.,7.5,distance(p,cameraPosition.xz))));
      vec4 mvPosition=viewMatrix*mundo;
      gl_Position=projectionMatrix*mvPosition;`)
  }
  let seed=547
  const rand=()=> (seed=Math.imul(seed,48271)>>>0)/4294967296
  const locais=[]
  for(let i=0;i<550;i++){
    const x=rand()*72-36,z=rand()*84-72
    if(terreno(x,z)>.7 && terreno(x,z,caminhos)>1.1&&!gruta(x,z))locais.push([x,z])
  }
  locais.push([-1.16,1.14],[1.32,1.6],[1.62,-2.62],[-1.28,-2.78],[.51,3.8],[-1.34,4.2])
  const m=new T.InstancedMesh(g,mat,locais.length*7),o=new T.Object3D()
  let n=0
  for(const [x,z] of locais)for(let i=0;i<7;i++){
    const u=x+rand()*.65-.32,w=z+rand()*.65-.32,h=terreno(u,w)
    if(h<.59||terreno(u,w,caminhos)<.86)continue
    o.position.set(u,h-.025,w);o.rotation.set(rand()*.44-.22,rand()*6.28,rand()*.44-.22)
    o.scale.setScalar(.71+rand()*.52);o.updateMatrix()
    m.setMatrixAt(n++,o.matrix)
  }
  m.count=n;m.receiveShadow=true;cena.add(m)
}
