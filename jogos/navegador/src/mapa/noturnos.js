import {Group} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {criarCriaturas} from '../campanha/criaturas.js'
import {criatura} from '../campanha/guardioes.js'
import {alturaRota,ponteEm} from './relevo.js'
import {comCristal,ilhas,gruta,paredeGruta} from './lugares.js'

const {hypot,min,max,atan2,sin,cos}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
// Clareiras medidas no relevo real. Nenhuma patrulha no Porto ou no circuito de saltos.
const clareiras=[[-18.5,-15],[19,-14.5],[18,-20.5],[-1,-35],[-4,-52.5],[4.5,-50.5]]
function nascer(o){
  Object.assign(o,o.base,{vida:o.max,fase:'ronda',relogio:0,brilho:0,angulo:0})
}
export class Noturnos {
  constructor(mundo){
    this.mundo=mundo
    this.todos=clareiras.map(([x,z])=>({base:{x,z},max:3,chefe:false,tipo:'lobo',
      escala:.55,raioCorpo:.561,raio:1.18,golpe:'golpe'}))
    this.reiniciar()
  }
  reiniciar(){
    this.todos.forEach(nascer)
    this.tempo=this.escudo=this.recarga=this.imunidade=this.seguidos=this.janela=0
    this.retorno=null
  }
  piso(x,z){return this.mundo.solo(x,z)}
  bloqueado(x,z){
    const y=this.piso(x,z)
    return y==null||y<.32||!!ponteEm(x,z)||gruta(x,z)||paredeGruta(x,z)||
      this.mundo.obstaculo(x,z)||this.mundo.rocha(x,z,y+.09,y+1.4)||
      comCristal.some(i=>hypot(x-ilhas[i][0],z-ilhas[i][1])<2.8)
  }
  alcancavel(o,p){
    return o.vida>0&&dist(o,p)<12&&Math.abs(p.y-this.piso(o.x,o.z))<3.6
  }
  golpear(o,m,dano){
    if(!this.alcancavel(o,m.pos))return false
    const forca=max(1,Math.round(2*Math.sqrt(dano/12))/2)
    this.ferir(o,m,o.fase==='atordoado'?forca*2:forca)
    return true
  }
  ferir(o,m,dano){
    o.brilho=.18
    o.vida=max(0,o.vida-dano)
    if(!o.vida)o.fase='morto'
  }
  prender(o,tempo){
    if(o.vida&&!o.chefe&&(o.fase!=='atordoado'||o.relogio<tempo)){
      o.fase='atordoado';o.relogio=tempo
    }
  }
  impacto(o,m){
    if(this.escudo>0){this.prender(o,1.6);return}
    if(this.imunidade>0)return
    this.imunidade=1.5
    this.janela=8
    if(++this.seguidos===3){
      // A travessia salva o chão a cada passo. Não voltar para dentro do golpe.
      if(this.retorno)m.seguro={...this.retorno}
      m.voltar()
      this.seguidos=0
      this.imunidade=3
      return
    }
    const a=dist(m.pos,o)?atan2(m.pos.x-o.x,m.pos.z-o.z):o.angulo
    m.repelir(sin(a),cos(a))
  }
  mover(o,m,dt,ativo){
    const p=m.pos
    o.relogio=max(0,o.relogio-dt)
    o.brilho=max(0,o.brilho-dt)
    if(!o.vida)return
    // Também limita deslocamentos vindos de puxões das armas.
    if(dist(o,o.base)>2||this.bloqueado(o.x,o.z))Object.assign(o,o.base)
    const perto=ativo&&dist(p,o.base)<3.15&&!this.bloqueado(p.x,p.z)
    if(o.fase==='aviso'){
      if(o.relogio>0)return
      o.fase='ataque';o.relogio=.29
      if(perto&&dist(o.mira,p)<o.raio&&Math.abs(p.y-this.piso(p.x,p.z))<.7)this.impacto(o,m)
      return
    }
    if(o.relogio>0)return
    if(o.fase==='ataque'){o.fase='pausa';o.relogio=1.35;return}
    const a=perto?p:{x:o.base.x+.61*sin(this.tempo+o.base.x),z:o.base.z+.54*cos(this.tempo*.76)}
    o.angulo=atan2(a.x-o.x,a.z-o.z)
    if(perto&&dist(o,p)<1.53){
      o.mira={x:p.x,z:p.z}
      o.fase='aviso';o.relogio=1.1
      return
    }
    o.fase=perto?'persegue':'ronda'
    const d=min(dist(a,o),dt*(perto?1.86:.62))
    const x=o.x+d*sin(o.angulo),z=o.z+d*cos(o.angulo)
    if(hypot(x-o.base.x,z-o.base.z)<=1.83&&!this.bloqueado(x,z)&&
      Math.abs(this.piso(x,z)-this.piso(o.x,o.z))<.32){o.x=x;o.z=z}
  }
  passo(m,dt,entrada={}){
    this.tempo+=dt
    for(const k of ['escudo','recarga','imunidade','janela'])this[k]=max(0,this[k]-dt)
    if(!this.janela)this.seguidos=0
    const ativo=!m.galeria&&!m.nadando&&!entrada.suspenso
    if(ativo&&entrada.defender&&!this.recarga){this.escudo=.72;this.recarga=1.7}
    if(m.galeria){this.retorno=null;return}
    if(ativo&&m.noChao&&m.seguro&&(!this.retorno||dist(m.seguro,this.retorno)>.3)
      &&this.todos.every(o=>dist(o.base,m.seguro)>3.2))this.retorno={...m.seguro}
    for(const o of this.todos)this.mover(o,m,dt,ativo)
  }
}

// O mesmo esqueleto e o mesmo aviso de ataque da campanha, uma cópia por clareira.
// A raiz local compensa a altura da arena usada pelos clipes e pelo anel de aviso.
export async function criarVigilia(cena,mundo){
  const modelos=new Map()
  try{modelos.set('lobisomem',await new GLTFLoader().loadAsync('/bichos/lobisomem.glb'))}
  catch{ /* criatura fornece o lobo geométrico se a rede falhar */ }
  const elenco=criarCriaturas(4,modelos),grupo=new Group(),luta=new Noturnos(mundo)
  const rota={i:4,subida:0}
  const atores=luta.todos.map(o=>{
    const raiz=new Group(),bicho=elenco.para(o)
    const animar=criatura(raiz,o,rota,null,null,bicho)
    raiz.traverse(m=>{
      m.layers.set(1)
      m.castShadow=false
      if(m.isSkinnedMesh&&m.material.map){
        m.material.emissiveMap=m.material.map
        m.material.emissive.set(0xa6c9ff)
        m.material.emissiveIntensity=.71
      }
    })
    grupo.add(raiz)
    return pos=>{
      raiz.visible=dist(o,pos)<13
      if(!raiz.visible)return
      raiz.position.y=luta.piso(o.x,o.z)-alturaRota(rota,o.x,o.z)
      animar(luta.tempo)
      const sinal=raiz.children[1]
      if(sinal.visible)sinal.position.y=luta.piso(o.mira.x,o.mira.z)+.13-raiz.position.y
    }
  })
  grupo.name='Vigília'
  grupo.visible=false
  cena.add(grupo)
  let noite=false
  return (relogio,m,dt,entrada,suspenso)=>{
    const agora=relogio.fase==='noite'
    if(agora&&!noite)luta.reiniciar()
    noite=agora
    grupo.visible=noite&&!m.galeria
    if(!grupo.visible)return null
    luta.passo(m,dt,suspenso?{suspenso:true}:entrada)
    for(const atualizar of atores)atualizar(m.pos)
    return luta
  }
}
