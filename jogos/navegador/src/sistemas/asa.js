import {quedaPrevista,QUEDA_PERIGOSA} from '../heroi/controlo.js'
import * as T from 'three'
import {piso} from '../mapa/relevo.js'
import {gruta,tetoRochas,xGruta,xQueda} from '../mapa/lugares.js'

const {sin,cos,abs,min,max,exp}=Math
const suavizar=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
export const teto=(x,z)=>max(tetoRochas(x,z),piso(x,z)??0)
export class Voo {
  constructor(copa=()=>0){this.copa=copa}
  ativo=false
  banco=0
  velocidade=0
  subida=0
  disponivel(m){
    return !this.ativo && !m.galeria && !m.nadando && !m.noChao && m.vy<0 &&
      !gruta(m.pos.x,m.pos.z) && quedaPrevista(m)>=QUEDA_PERIGOSA
  }
  ligar(m){
    if(!this.disponivel(m))return false
    const queda=max(m.vy,-2)
    if(!this.decolar(m))return false
    this.velocidade=max(2,m.velocidade)
    this.subida=m.vy=queda
    this.erguer=0
    this.abrindo=.35
    return true
  }
  decolar(m){
    if(m.nadando || m.galeria || gruta(m.pos.x,m.pos.z)) return false
    this.ativo=true
    this.resto=0
    this.banco=0
    this.velocidade=2
    this.subida=0
    this.erguer=0
    this.rumo=m.angulo
    m.noChao=false
    m.plataforma=null
    m.vx=m.vy=m.vz=m.saltoPendente=0
    return true
  }
  pousar(m,y){
    this.ativo=false
    m.apice=0
    m.pos.y=y
    Object.assign(m.fisica,m.pos)
    Object.assign(m.publicada,m.pos)
    m.carga=Math.max(0,-this.subida)
    m.noChao=true
    m.fracaoSalto=1
    m.estado='parado'
    m.velocidade=m.vy=0
    m.coyote=.12
  }
  passo(m,e,dt){
    this.resto+=min(.08,max(0,dt))
    while(this.resto+1e-9>=1/120 && this.ativo){
      this.resto-=1/120
      this.integrar(m,e,1/120)
    }
  }
  integrar(m,e,dt){
    const p=m.pos
    m.tabuleiros.passo(p.x,p.z,dt,false,0,0,m.tempo)
    this.erguer=max(0,this.erguer-dt)
    this.banco=suavizar(this.banco,-e.x*.71,5,dt)
    this.rumo+=this.banco*(e.correr?3.7:2.65)*dt
    const motor=e.correr?0:e.segurarSalto?19:8.4-min(2.4,this.subida*.32)-abs(this.banco)*1.25
    this.velocidade=suavizar(this.velocidade,motor,e.correr?3.4:1.75,dt)
    const vx=sin(this.rumo)*this.velocidade,vz=cos(this.rumo)*this.velocidade
    const x=p.x+vx*dt,z=p.z+vz*dt
    if(Math.hypot(x,(z+27)*.94)>52){
      this.rumo+=Math.atan2(sin(Math.atan2(-x,-27-z)-this.rumo),cos(Math.atan2(-x,-27-z)-this.rumo))*dt*4
    }
    const solo=m.piso(x,z)
    const chao=max(teto(x,z),this.copa(x,z),solo??0), alvo=max(teto(x+vx*.5,z+vz*.5),this.copa(x+vx*.5,z+vz*.5))
    const firme=solo!==null && [[.14,0],[-.14,0],[0,.14],[0,-.14]].every(([u,v])=>{
      const h=m.piso(x+u,z+v)
      return h!=null && abs(h-solo)<.12 && !m.obstaculo(x+u,z+v)
    })
    const pouso=e.correr && !this.erguer && firme && !m.obstaculo(x,z) && chao===solo
    const minY=pouso?chao:chao+1.6
    const levantar=max(0,min(14,(alvo+2.6-p.y)*3))
    // A corrente ascendente da queda perde força acima da crista.
    const perto=min(Math.hypot(abs(x)-xQueda,z+22),Math.hypot(abs(x)-xGruta,z+18))
    this.corrente=max(0,1-perto/4)*max(0,min(1,(16-p.y)/6))
    const direcao=this.erguer?7:e.correr?-4:max(e.z*6-.35+this.corrente*9,levantar>0?levantar:-6)
    this.subida=suavizar(this.subida,direcao,4.7,dt)
    // Um paredão desvia a asa para cima antes de permitir o avanço.
    if(chao<=p.y+.04){
      p.x=x;p.z=z
    }else this.subida=max(this.subida,7)
    if(this.abrindo>0){
      this.abrindo-=dt
      this.subida=min(0,this.subida)
      p.y=max(min(chao,p.y),p.y+this.subida*dt)
      if(p.y<=chao&&firme&&solo===chao){this.pousar(m,solo);return}
    }else p.y=min(42,max(min(p.y+dt*7,minY),p.y+this.subida*dt))
    m.angulo=this.rumo;m.estado='saltar';m.vy=this.subida;m.fracaoSalto=.5
    m.tempo+=dt
    if(pouso && p.y<=chao+.04 && this.velocidade<1.6) this.pousar(m,chao)
  }
}
export function criarAsa(){
  const asa=new T.Group()
  // Linhas do tecido e nervuras aparecem nas curvas, com a asa contra a luz.
  let trama=null
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas')
    c.width=256;c.height=256
    const ctx=c.getContext('2d')
    ctx.fillStyle='#fffcf0';ctx.fillRect(0,0,256,256)
    for(let i=0;i<256;i+=3){
      ctx.fillStyle='rgba(62,44,28,.12)';ctx.fillRect(i,0,1,256);ctx.fillRect(0,i,256,1)
    }
    ctx.fillStyle='#71573d';ctx.fillRect(0,0,4,256);ctx.fillRect(0,247,256,9)
    ctx.fillStyle='#f9d597';ctx.fillRect(5,0,3,256);ctx.fillRect(0,242,256,4)
    trama=new T.CanvasTexture(c)
  }
  const tecido=[0xb54323,0xffc15b,0xffedc1,0x146b72,0x135065]
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const pts=[],idx=[],uv=[]
      for(let j=0;j<=12;j++) for(let k=0;k<=1;k++){
        const u=(i+k)/5,v=j/12
        uv.push(k,v)
        pts.push(s*u*2.85,1.66+.54*u+.25*Math.sin(v*Math.PI)*(1-u),1.26-u*2.22-v*(2.04-1.6*u))
        const b=2*j
        if(k===0 && j<12) idx.push(b,b+1,b+2,b+1,b+3,b+2)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
      const m=new T.Mesh(g,new T.MeshStandardMaterial({color:tecido[i],map:trama,side:T.DoubleSide,roughness:.72}))
      m.castShadow=true;asa.add(m)
    }
    const pontos=[new T.Vector3(s*1.6,1.96,0),new T.Vector3(.26*s,.72,0),new T.Vector3(0,1.66,1.25)]
    const cordao=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(s*2.85,2.2,-.96),new T.Vector3(s*1.72,1.98,-.09),new T.Vector3(s*.23,.73,0)]),14,.012,6),new T.MeshStandardMaterial({color:0x362925}))
    asa.add(cordao)
    asa.add(new T.Line(new T.BufferGeometry().setFromPoints(pontos),new T.LineBasicMaterial({color:0x43281c})))
  }
  return asa
}
// Histórico das duas pontas em coordenadas do mundo. A esteira permanece na curva.
export function criarEsteira(cena,asa){
  const n=28, ponta=new T.Vector3(), linhas=[]
  for(const s of [-1,1]){
    const g=new T.BufferGeometry(),cor=[]
    for(let i=0;i<n;i++) cor.push(.7,.95,1,(1-i/n)**2)
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(3*n),3))
    g.setAttribute('color',new T.Float32BufferAttribute(cor,4))
    const linha=new T.Line(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    linha.frustumCulled=false;linha.visible=false
    linhas.push([linha,s]);cena.add(linha)
  }
  let anterior=-1
  return (t,velocidade)=>{
    for(const [l,s] of linhas){
      if(!asa.visible){l.visible=false;continue}
      const p=l.geometry.attributes.position
      ponta.set(s*2.85,2.2,-1.39)
      asa.localToWorld(ponta)
      if(!l.visible) for(let j=0;j<n;j++) p.setXYZ(j,ponta.x,ponta.y,ponta.z)
      if(t-anterior>=.012) p.array.copyWithin(3,0,-3)
      p.setXYZ(0,ponta.x,ponta.y,ponta.z);p.needsUpdate=true
      l.visible=true;l.material.opacity=min(.75,velocidade*.039)
    }
    if(t-anterior>=.012) anterior=t
  }
}
