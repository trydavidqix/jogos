import {Voo,teto} from '../sistemas/asa.js'

const {sin,cos,abs,min,max,exp,hypot,atan2}=Math
const suavizar=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
export const ROCAR=.38       // o mais perto que chega da água, em metros
export const RASANTE=1.4     // abaixo disto, sobre o mar, conta como rasante

// O voo do falcão. Troca altura por velocidade: descer acelera, subir gasta.
// Junto do mar o ar empurra para a frente, e por isso compensa voar baixo.
// Usa o mesmo comando da asa-delta: W sobe, S desce, Espaço bate as asas, Shift trava e pousa.
export class VooFalcao extends Voo{
  distancia=4.7
  altura=1.75
  rasante=0           // 0..1, sobe enquanto passa rente ao mar
  sobreMar=false
  livre=0             // altura acima do mar ou do chão
  batendo=0           // 0..1, força do bater das asas
  ligar(m,de=null){
    if(!super.decolar(m))return false
    this.velocidade=max(5.5,de?.velocidade??m.velocidade)
    this.subida=de?.subida??5
    this.rumo=de?.rumo??m.angulo
    this.erguer=de||m.pos.y>4?0:.55
    this.rasante=0
    return true
  }
  // Voltar a menino no ar: só onde houver chão ou mar livre por baixo.
  largar(m){
    const {x,z}=m.pos,solo=m.piso(x,z)??0
    if(max(teto(x,z),this.copa(x,z))>solo+.05||m.obstaculo(x,z))return false
    this.ativo=false
    Object.assign(m.fisica,m.pos);Object.assign(m.publicada,m.pos)
    m.noChao=false;m.plataforma=null
    m.vx=sin(this.rumo)*min(3,this.velocidade);m.vz=cos(this.rumo)*min(3,this.velocidade)
    m.velocidade=hypot(m.vx,m.vz);m.vy=min(0,this.subida)
    m.apice=m.pos.y;m.fracaoSalto=.5
    m.coyote=m.saltoPendente=0
    return true
  }
  chaoEm(m,x,z){return max(teto(x,z),this.copa(x,z),m.piso(x,z)??0)}
  integrar(m,e,dt){
    const p=m.pos
    m.tabuleiros.passo(p.x,p.z,dt,false,0,0,m.tempo)
    this.erguer=max(0,this.erguer-dt)
    this.batendo=suavizar(this.batendo,e.segurarSalto?1:e.z>0?.65:0,6,dt)
    this.banco=suavizar(this.banco,-e.x*.92,6,dt)
    this.rumo+=this.banco*(e.correr?3.4:2.35)*dt
    const mergulho=max(0,-this.subida)
    const alvoV=e.correr?1.1:9+(e.segurarSalto?6.5:0)+this.rasante*5.5+mergulho*.75-max(0,this.subida)*.38-abs(this.banco)*.9
    // Ganha depressa a descer e perde devagar: o embalo do mergulho dura.
    this.velocidade=suavizar(this.velocidade,max(1,alvoV),e.correr?3.2:alvoV>this.velocidade?1.7:.62,dt)
    const vx=sin(this.rumo)*this.velocidade,vz=cos(this.rumo)*this.velocidade
    const x=p.x+vx*dt,z=p.z+vz*dt
    if(hypot(x,(z+27)*.94)>52){
      const volta=atan2(-x,-27-z)-this.rumo
      this.rumo+=atan2(sin(volta),cos(volta))*dt*4
    }
    const solo=m.piso(x,z),chao=this.chaoEm(m,x,z)
    const mar=solo===null&&chao<=.02
    // Ver a subida a tempo, mais longe quanto mais depressa vai.
    let frente=chao
    for(const t of [.15,.3,.5,.75])frente=max(frente,this.chaoEm(m,x+vx*t,z+vz*t))
    const firme=solo!==null&&[[.16,0],[-.16,0],[0,.16],[0,-.16]].every(([u,v])=>{
      const h=m.piso(x+u,z+v)
      return h!=null&&abs(h-solo)<.12&&!m.obstaculo(x+u,z+v)
    })
    const pouso=e.correr&&!this.erguer&&firme&&chao===solo&&!m.obstaculo(x,z)
    const minY=pouso?chao:mar?ROCAR:chao+.75
    const folga=p.y-minY
    let direcao=this.erguer?6.5:e.z>0?6.2:e.z<0?-9.5:e.correr?-3.2:e.segurarSalto?1.6:-.5
    // A asa assenta no ar junto à água: abranda a queda em vez de bater nela.
    if(direcao<0)direcao=max(direcao,-folga*(pouso?5:3.9)-(pouso?.25:0))
    const levantar=frente+.95-p.y
    if(frente>.02&&levantar>0&&!pouso)direcao=max(direcao,min(16,levantar*4.2))
    this.subida=suavizar(this.subida,direcao,direcao>this.subida?5.2:4.2,dt)
    if(chao<=p.y+.04){p.x=x;p.z=z}
    else{this.subida=max(this.subida,7);this.velocidade=max(2,this.velocidade*(1-dt*4))}
    p.y=min(42,max(min(p.y+dt*7,minY),p.y+this.subida*dt))
    this.sobreMar=mar
    this.livre=p.y-(mar?0:chao)
    const baixo=mar&&p.y<RASANTE&&!e.correr
    this.rasante=max(0,min(1,this.rasante+(baixo?dt/1.5:-dt/2.6)))
    m.angulo=this.rumo;m.estado='saltar';m.vy=this.subida;m.fracaoSalto=.5
    m.tempo+=dt
    if(pouso&&p.y<=chao+.05&&this.velocidade<2.4)this.pousar(m,chao)
  }
}
