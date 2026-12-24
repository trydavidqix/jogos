const {atan2,cos,exp,hypot,max,min,sin}=Math
const curva=(de,para,limite)=>{
  const erro=atan2(sin(para-de),cos(para-de))
  return de+max(-limite,min(limite,erro))
}
export const CORRIDA=1.5        // arrancada em relação à corrida normal
const LIMITE=1.9                // o mais depressa que se desliza a descer
const FOLEGO=4.2                // segundos de arrancada seguida
const ROLAR=.52
const QUEDA_ROLAR=7.4           // acima da aterragem de um salto no plano (6,8 m/s)

// Movimento solto do mapa aberto: arrancada com fôlego, deslize e rolamento.
// Sem Three.js. Trabalha dentro do passo fixo da Travessia.
export class Agil{
  constructor(){this.folego=1;this.reiniciar()}
  reiniciar(){
    this.modo=null            // null, 'deslizar' ou 'rolar'
    this.t=0
    this.descanso=0
    this.cansado=this.correndo=false
    this.arranque=this.deslizar=this.pedido=false
    this.lado=1
  }
  get progresso(){return this.modo==='rolar'?min(1,this.t/ROLAR):0}
  ler({arranque=false,deslizar=false}){
    this.arranque=!!arranque
    // Um toque vale um deslize: segurar a tecla não o repete.
    if(deslizar&&!this.deslizar)this.pedido=true
    if(!deslizar)this.pedido=false
    this.deslizar=!!deslizar
  }
  gastar(n){
    this.folego=max(0,this.folego-n)
    this.descanso=.55
    if(!this.folego)this.cansado=true
  }
  aterrar(m,impacto){
    if(!this.arranque||impacto<QUEDA_ROLAR||m.velocidade<m.andar)return
    this.modo='rolar'
    this.t=0
  }
  mover(m,dt,alvo,rumo,base,piso){
    this.t+=dt
    if(!m.noChao)this.modo=null
    this.descanso=max(0,this.descanso-dt)
    if(!this.descanso)this.folego=min(1,this.folego+dt/2.6)
    if(this.folego>.3)this.cansado=false
    if(this.pedido&&m.noChao&&!this.modo&&m.velocidade>m.correr*.7){
      this.modo='deslizar'
      this.t=0
      this.pedido=false
      this.lado=-this.lado
      this.gastar(.12)
      const v=max(m.velocidade,m.correr*CORRIDA*1.08)/m.velocidade
      m.vx*=v;m.vz*=v
    }
    this.correndo=this.arranque&&!this.cansado&&alvo>0&&!this.modo
    if(this.modo==='deslizar'){this.escorregar(m,dt,alvo,rumo,piso);return}
    if(this.modo==='rolar'){
      if(this.t>=ROLAR)this.modo=null
      else{this.levar(m,dt,max(m.velocidade,m.correr*1.2),rumo,alvo?3.2:0);return}
    }
    const v=hypot(m.vx,m.vz),frente=v>.01&&cos(rumo-atan2(m.vx,m.vz))
    if(!m.noChao){
      // No ar, o embalo só se perde se o jogador puxar para trás.
      if(this.correndo)alvo*=CORRIDA
      if(alvo&&frente>.3)alvo=max(alvo,min(v,m.correr*LIMITE))
      base(dt,alvo,rumo)
      return
    }
    if(!this.correndo||v<m.correr*.9||frente<.2){
      base(dt,alvo,rumo)
      return
    }
    this.gastar(dt/FOLEGO)
    m.derrapa=false
    const meta=alvo*CORRIDA
    this.levar(m,dt,v<meta?min(meta,v+m.correr*3.4*dt):max(meta,v-m.correr*2*dt),rumo,7.5)
  }
  escorregar(m,dt,alvo,rumo,piso){
    const {x,z}=m.fisica,v=hypot(m.vx,m.vz)
    const ux=m.vx/(v||1),uz=m.vz/(v||1)
    const aqui=piso(x,z),frente=piso(x+ux*.3,z+uz*.3)
    // A descida empurra, a subida trava.
    const ladeira=aqui==null||frente==null?0:max(-1,min(1,(aqui-frente)/.3))
    const nova=max(0,min(m.correr*LIMITE,v+(ladeira*13-m.correr*(.35+1.5*this.t))*dt))
    m.derrapa=false
    this.levar(m,dt,nova,rumo,alvo?1.9:0)
    if(ladeira>.12)this.t=min(this.t,.5)
    if(nova<m.correr*.6||(!this.deslizar&&this.t>.34))this.modo=null
  }
  levar(m,dt,v,rumo,giro){
    const {vx,vz}=m
    const a=curva(atan2(vx,vz),rumo,giro*dt)
    m.vx=sin(a)*v;m.vz=cos(a)*v
    m.angulo=curva(m.angulo,a,14*dt)
    m.velocidade=v
    m.fisica.x+=m.vx*dt
    m.fisica.z+=m.vz*dt
    const frontal=((m.vx-vx)*sin(m.angulo)+(m.vz-vz)*cos(m.angulo))/dt
    m.acelera+=(frontal-m.acelera)*(1-exp(-dt/.045))
  }
}
