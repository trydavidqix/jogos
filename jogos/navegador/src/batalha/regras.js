import { GOLPES, ESPECIAL, CARGA, atinge, emFoco } from './golpes.js'

const CEL=1.6
const chave=(i,k)=>i*65536+k
export class Grade {
  constructor(){this.celulas=new Map();this.usadas=[]}
  preencher(lista){
    for(const c of this.usadas)c.length=0
    this.usadas.length=0
    for(const b of lista){
      if(!b.ativo)continue
      const id=chave(Math.floor(b.x/CEL),Math.floor(b.z/CEL))
      let a=this.celulas.get(id)
      if(!a){a=[];this.celulas.set(id,a)}
      if(!a.length)this.usadas.push(a)
      a.push(b)
    }
  }
  visitar(x,z,r,fn){
    for(let i=Math.floor((x-r)/CEL);i<=Math.floor((x+r)/CEL);i++){
      for(let k=Math.floor((z-r)/CEL);k<=Math.floor((z+r)/CEL);k++){
        const c=this.celulas.get(chave(i,k))
        if(c)for(const b of c)if(b.ativo)fn(b)
      }
    }
  }
}

export class Batalha {
  constructor(){
    this.grade=new Grade()
    this.bichos=[]
    this.eventos=[]
    this.total=this.sequencia=this.tempo=this.carga=this.fimCombo=0
    this.ataque=null
    this.espera=0
    this.fila=[]
    this.placa=null
    this.recuo=0
  }
  iniciar(centro,n,meta,ritmo=null){
    this.ritmo=ritmo
    this.ultimo=-1
    this.repetidos=0
    this.padroes=new Set()
    this.proximo=0
    this.ataque=null
    this.meta=Math.min(n,meta)
    this.abertos=this.recuo=this.tempoOnda=this.espera=0
    this.bichos=Array.from({length:n},(_,i)=>{
      const largura=Math.min(22,Math.ceil(Math.sqrt(n*1.15)))
      const linha=Math.floor(i/largura),a=i*2.39996
      const x=centro.x+(i%largura-(largura-1)/2)*.84+Math.sin(a)*.11
      const z=centro.z+4.3-linha*.86+.09*Math.cos(a)
      return {i,x,z,a,ativo:true,k:.82+.16*Math.sin(i*17)}
    })
    this.grade.preencher(this.bichos)
  }
  get foco(){return emFoco(this.ataque)}
  get venceu(){return this.abertos>=this.meta}
  atualizar(dt,p,rumo,id){
    this.eventos.length=0
    this.tempo+=dt
    this.tempoOnda+=dt
    const r=this.ritmo
    this.espera-=dt
    if(this.tempo>this.fimCombo)this.sequencia=0
    if(!this.placa||this.tempo>this.placa.ate){
      this.placa=this.fila.length?{n:this.fila.shift(),ate:this.tempo+.81}:null
    }
    if(this.venceu)this.recuo+=dt
    if(!this.venceu&&!this.ataque&&GOLPES[id]){
      if(id===ESPECIAL&&this.carga<CARGA){
        if(this.espera<=0){this.eventos.push('carregar');this.espera=1}
      }else{
        if(id===ESPECIAL)this.carga=0
        this.ataque={id,t:0,rumo,x:p.x,z:p.z,atingidos:[]}
        this.eventos.push('golpe'+id)
      }
    }
    const g=this.ataque
    if(g){
      const def=GOLPES[g.id]
      const antes=g.t
      g.t+=dt
      if(antes<def.toque&&g.t>=def.toque){
        g.x=p.x;g.z=p.z
        this.grade.visitar(g.x,g.z,def.raio,b=>{
          if(!atinge(g,b.x-g.x,b.z-g.z))return
          if(r&&g.id!==ESPECIAL&&!this.nectar&&g.id!==b.i%r.padroes)return
          b.ativo=false
          g.atingidos.push(b)
          this.total++;this.sequencia++;this.abertos++
          if(this.total%100===0)this.fila.push(this.total)
        })
        if(g.atingidos.length){
          this.fimCombo=this.tempo+3.45
          if(g.id!==ESPECIAL){
            this.padroes.add(g.id)
            const max=r&&this.padroes.size<2&&!this.nectar?CARGA-1:CARGA
            const ganho=Math.max(1,Math.ceil(g.atingidos.length*420/this.bichos.length))
            this.carga=Math.min(max,this.carga+ganho)
          }
          this.eventos.push('folhas')
        }
        if(g.id===ESPECIAL)this.eventos.push('florada')
        if(r){
          const vivos=[0,0,0]
          for(const b of this.bichos)if(b.ativo)vivos[b.i%r.padroes]++
          this.proximo=vivos.indexOf(Math.max(...vivos))
          if(!g.atingidos.length)this.eventos.push('trocar')
        }
      }
      if(g.t>=def.tempo)this.ataque=null
    }
    if(this.foco||this.recuo>1.3)return
    for(const b of this.bichos){
      if(!b.ativo)continue
      if(this.venceu){
        b.x+=(b.x<p.x?-1:1)*dt*10
        b.z-=dt*4
        continue
      }
      // Cada bicho guarda um pouco de espaço no chão para os vizinhos.
      const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz)||.01
      const v=Math.min(1,this.tempoOnda*.85)*(r?.vel??1)*(1.55+.48*Math.sin(b.a))*(d>1.28?1:-.8)
      let vx=dx/d*v,vz=dz/d*v
      this.grade.visitar(b.x,b.z,.8,o=>{
        if(o===b)return
        const x=b.x-o.x,z=b.z-o.z,r=x*x+z*z
        if(r>.49||r<.000001)return
        const k=6*(.7/Math.sqrt(r)-1)
        vx+=x*k;vz+=z*k
      })
      b.x+=dt*vx;b.z+=dt*vz
    }
    this.grade.preencher(this.bichos)
  }
}
