import { Movimento } from '../heroi/controlo.js'
import { Batalha } from '../batalha/regras.js'
import { Correio } from './correio.js'
import { INICIO, CORREIO, MINI, DEGRAUS, CLAREIRA, ARCO, VAGAS, LIMIAR, limitar, distancia } from './plano.js'

class Passos extends Movimento {
  constructor(){
    super({raio:240,andar:2.35,correr:5.35,altura:1.26})
    this.colocar(INICIO)
  }
  colocar({x,z,y=0}){
    for(const p of [this.pos,this.fisica,this.publicada])Object.assign(p,{x,z,y})
    this.vx=this.vy=this.vz=this.velocidade=this.saltoPendente=this.acumulador=this.apice=0
    this.fracaoSalto=1;this.estado='parado';this.angulo=Math.PI;this.noChao=true
  }
  limitar(x,z){
    for(const p of [this.pos,this.fisica,this.publicada])Object.assign(p,{x,z})
  }
}

export class JogoFase7 {
  constructor(){
    this.mov=new Passos()
    this.eventos=[]
    this.modo='chegada'
    this.tempo=this.etapa=this.pisadas=this.abertura=this.degrau=this.quedas=0
    this.correio=new Correio()
    this.batalha=new Batalha()
    this.cervo={x:-2.3,z:2.1,fase:'saudacao',t:0,rumo:.37}
    this.ritmo=null
    this.flor={x:2.6,z:-137,ativa:0}
    this.saiuDaCena=false
    this.terminada=false
  }
  mudar(modo){this.modo=modo;this.etapa=0;this.eventos.push(modo)}
  get apoio(){return DEGRAUS[this.degrau-1]??MINI}
  get pequeno(){return this.modo==='formiga'}
  get naArena(){return this.modo==='batalha'||this.modo==='cervo'}
  get emCombate(){return this.naArena||this.modo==='arco'}
  formiga(dt,e){
    const m=this.mov,p=m.pos,base=this.apoio,alvo=DEGRAUS[this.degrau]
    if(e.repor){m.colocar(base);this.eventos.push('voltar');return}
    if(!alvo&&m.noChao&&e.agir){
      this.mudar('ponte')
      m.colocar({x:0,z:-114.4})
      return
    }
    if(m.noChao&&e.saltar){
      this.eventos.push('pulo')
      m.noChao=false;m.vy=2.92;m.saltos++;m.fracaoSalto=0
      // O primeiro impulso assiste a direção, ainda é possível corrigir no ar.
      m.vz=alvo&&!(e.z<0)?(alvo.z-p.z)/.558:(e.z<0?1.75:0)
      m.vx=alvo?(alvo.x-p.x)/.558:0
      m.estado='saltar'
    }
    if(!m.noChao){
      m.vx+=dt*(e.x||0)*5.5
      if(e.z<0)m.vz+=dt*6
      p.x+=dt*m.vx;p.z+=dt*m.vz
      p.y+=dt*(m.vy-4.6*dt);m.vy-=9.2*dt
      m.fracaoSalto=limitar((2.92-m.vy)/5.55,0,1)
      if(alvo&&m.vy<0&&p.y<=alvo.y&&p.y>alvo.y-.17&&distancia(p,alvo)<alvo.r){
        this.degrau++;m.colocar(alvo);this.eventos.push('cogumelo')
      }else if(p.y<-.23){
        this.quedas++
        m.colocar(base);this.eventos.push('queda')
      }
    }else{
      p.x=limitar(p.x+(e.x||0)*dt,base.x-.24,base.x+.24)
      p.z=limitar(p.z-(e.z||0)*dt,base.z-.17,base.z+.17)
    }
  }
  onda(){
    this.mudar('batalha')
    const n=VAGAS[this.pisadas],r=this.ritmo
    const quantidade=r?Math.round(n*r.quantidade/420):n
    this.batalha.iniciar(CLAREIRA,quantidade,Math.ceil(LIMIAR[this.pisadas]*quantidade/n),r)
    this.flor.ativa=0
    this.cervo.fase='longe'
  }
  chamar(){
    this.mudar('cervo')
    const p=this.mov.pos
    this.cervo={x:p.x,z:p.z-4.4,fase:'aviso',t:0,rumo:0,alvo:{x:p.x,z:p.z}}
    this.eventos.push('aviso')
  }
  duelo(dt,antes){
    const b=this.cervo,m=this.mov,p=m.pos
    b.t+=dt
    if(b.fase==='aviso'&&b.t>(this.ritmo?.aviso??1.58)){
      b.fase='investida';b.t=0;this.eventos.push('investida')
    }else if(b.fase==='investida'){
      const u=Math.min(1,b.t*(this.ritmo?.vel??1)/.59)
      b.z=b.alvo.z-4.4+3.68*u*u*(3-2*u)
      if(u===1){
        b.fase='baixo';b.t=0
        if(distancia(p,b.alvo)<.91&&p.y<.45){
          m.vx=p.x<0?5:-5;m.vz=0;m.velocidade=5;this.eventos.push('empurrao')
        }
        this.eventos.push('baixo')
      }
    }else if(b.fase==='baixo'){
      if(antes>=.61&&p.y<.61&&m.vy<0&&distancia(p,b)<(this.ritmo?.raio??1.53)){
        m.fisica.y=m.pos.y=m.publicada.y=.61
        m.vy=4.46;m.fracaoSalto=.17;m.apice=0;m.cortado=m.cortePendente=false
        this.pisadas++;b.fase='respira';b.t=0
        this.eventos.push('pisada')
        if(this.pisadas===3){this.mudar('arco');this.eventos.push('solta')}
      }else if(b.t>(this.ritmo?.janela??5.7))this.chamar()
    }else if(b.fase==='respira'&&b.t>1.1){
      // A nova leva entra pela frente da câmera, mesmo depois de uma perseguição.
      this.onda()
    }
  }
  voltar(){
    if(this.modo==='chegada')this.mov.colocar(INICIO)
    if(this.modo==='ponte')this.mov.colocar({x:0,z:-115})
    if(this.naArena){
      this.mov.colocar({x:0,z:CLAREIRA.z+8})
      if(this.modo==='cervo'&&this.cervo.fase!=='respira')this.chamar()
    }
    if(this.modo==='arco')this.mov.colocar({x:0,z:-157})
    this.eventos.push('voltar')
  }
  passo(dt,e={}){
    dt=limitar(dt,0,.05)
    this.eventos.length=0
    if(this.terminada)return
    this.tempo+=dt;this.etapa+=dt
    const m=this.mov,p=m.pos,v=this.correio
    if(this.modo==='correio'){
      v.passo(dt,e,this.eventos)
      m.limitar(v.x,v.z)
      m.angulo=v.rumo
      if(!v.peso){
        this.mudar('formiga');m.colocar(MINI)
      }
      return
    }
    if(this.pequeno){this.formiga(dt,e);return}
    if(e.repor){this.voltar();return}
    const antes=p.y,saltos=m.saltos
    // Um toque rápido também deve passar das hastes abaixadas.
    const pisar=this.modo==='cervo'&&this.cervo.fase==='baixo'
    const entrada=pisar?{...e,segurarSalto:true}:e
    m.passo(dt,this.batalha.foco?{}:entrada,0)
    if(saltos!==m.saltos)this.eventos.push('pulo')
    if(this.modo==='chegada'){
      m.limitar(limitar(p.x,-3.3,3.3),limitar(p.z,1.58,11.3))
      const d=distancia(p,this.cervo)
      if(d<1.38){
        const ang=Math.atan2(p.x-this.cervo.x,p.z-this.cervo.z)
        m.limitar(Math.max(-3.3,this.cervo.x+1.38*Math.sin(ang)),Math.max(1.58,this.cervo.z+1.38*Math.cos(ang)))
      }
      if(e.agir&&distancia(p,CORREIO)<3.85&&m.noChao){
        m.colocar(CORREIO);this.mudar('correio')
      }
    }else if(this.modo==='ponte'){
      m.limitar(limitar(p.x,-1.7,1.7),limitar(p.z,-139,-114.4))
      if(p.z<=-134)this.onda()
    }else if(this.naArena){
      m.limitar(limitar(p.x,-12,12),limitar(p.z,-152,-132))
      const batalha=this.batalha
      this.flor.ativa=Math.max(0,this.flor.ativa-dt)
      this.flor.aberta=Math.sin(this.tempo*1.9)>.08
      if(this.modo==='batalha'&&e.agir&&this.flor.aberta&&distancia(this.flor,p)<2.25){
        this.flor.ativa=2.7
        this.eventos.push('nectar')
      }
      batalha.nectar=this.flor.ativa>0
      batalha.atualizar(dt,p,m.angulo,this.modo==='batalha'?e.golpe:null)
      this.eventos.push(...batalha.eventos)
      if(this.modo==='cervo')this.duelo(dt,antes)
      else if(batalha.recuo>(this.ritmo?.calmo?3.2:1.4)&&!batalha.ataque&&!batalha.placa&&!batalha.fila.length)this.chamar()
    }else if(this.modo==='arco'){
      m.limitar(limitar(p.x,-14,14),limitar(p.z,-163.3,-129))
      const b=this.cervo
      if(e.x||e.z)this.saiuDaCena=true
      this.abertura=Math.min(1,this.etapa/2.5)
      b.x+=(-2.8-b.x)*dt*2.35;b.z+=(-157-b.z)*dt*2.35
      b.t+=dt
      if(this.abertura===1&&distancia(p,ARCO)<3.3&&e.agir){
        this.terminada=true;this.mudar('fim')
      }
    }
  }
}
