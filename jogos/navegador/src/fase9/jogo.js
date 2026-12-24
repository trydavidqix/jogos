import { Movimento } from '../heroi/controlo.js'
import { Batalha } from '../batalha/regras.js'
import { INICIO, ARENA, ARCO, GELO, OBJETOS, limitar, distancia, altura, trecho, pata } from './plano.js'

class Passos extends Movimento {
  constructor(){
    super({raio:240,andar:2.35,correr:5.35,altura:1.29})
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

export class JogoFase9 {
  constructor(){
    this.mov=new Passos()
    this.eventos=[]
    this.modo='chegada'
    this.tempo=this.etapa=this.pisadas=this.abertura=this.fenda=this.v=this.dica=0
    this.batalha=new Batalha()
    this.ritmo={aviso:1.55,vel:1,janela:6,raio:1.53,quantidade:336,padroes:3}
    this.lobo={fase:'descansa',x:6,z:-5,t:0}
    this.patim={s:0,x:0,v:0,dx:0,y:0,vy:0,espera:0,passou:0}
    this.terminada=false
  }
  get naArena(){return this.modo==='batalha'||this.modo==='lobo'}
  get emCombate(){return this.naArena}
  mudar(modo){
    this.modo=modo;this.etapa=0;this.eventos.push(modo)
  }
  onda(){
    this.mudar('batalha')
    const n=this.ritmo.quantidade
    this.batalha.iniciar(ARENA,n,Math.ceil(n*.82),this.ritmo)
    this.lobo={fase:'descansa',x:0,z:-86,t:0}
  }
  chamar(){
    if(this.modo!=='lobo')this.mudar('lobo')
    const p=this.mov.pos
    const alvo={x:limitar(p.x,-7,7),z:limitar(p.z-1.36,-77,-65)}
    this.lobo={x:alvo.x-pata.x,z:alvo.z-pata.z,alvo,t:0,fase:'aviso'}
    this.eventos.push('aviso')
  }
  get duracao(){
    return {aviso:this.ritmo.aviso*[1.32,.93,1.52][this.pisadas],bate:.54/this.ritmo.vel,
      preso:this.ritmo.janela+(this.dica?2:0),sobe:1.3}[this.lobo.fase]||1
  }
  duelo(dt,antes,e){
    const l=this.lobo,m=this.mov,p=m.pos,d=distancia(p,l.alvo)
    l.t+=dt
    if(l.fase==='preso'){
      if(this.dica===3&&m.noChao&&l.t>.55)m.saltoPendente=.12
      if(p.y>=pata.y&&d<(this.dica?3:this.ritmo.raio+.4)&&!(e.z<0||Math.abs(e.x)>.3)){
        const k=1-Math.exp(-dt*6)
        m.limitar(p.x+(l.alvo.x-p.x)*k,p.z+(l.alvo.z-p.z)*k)
      }
      if(antes>=pata.y&&p.y<pata.y&&m.vy<0&&d<.98){
        m.fisica.y=m.pos.y=m.publicada.y=pata.y
        m.vy=4.46;m.fracaoSalto=.17;m.apice=0;m.cortado=m.cortePendente=false
        this.pisadas++;l.fase='sobe';l.t=0
        this.eventos.push('pisada')
        if(this.pisadas===3){this.mudar('arco');this.eventos.push('solta')}
        return
      }
    }
    if(l.t<this.duracao)return
    l.t=0
    if(l.fase==='aviso')l.fase='bate'
    else if(l.fase==='bate'){
      l.fase='preso';this.eventos.push('pata')
      if(d<1&&p.y<.46)m.limitar(p.x,l.alvo.z+1.25)
    }else if(l.fase==='preso'){
      l.fase='sobe';this.eventos.push('escapou')
    }else this.chamar()
  }
  conduzir(dt,e){
    const q=this.patim
    if(e.repor){q.x=q.v=q.dx=0;this.eventos.push('voltar')}
    if(this.aguarda&&!e.z)return
    this.aguarda=false
    q.espera=Math.max(0,q.espera-dt)
    const freio=e.z<0
    q.v+=((q.espera?0:e.z>0?(trecho(q.s)[4]==='Tapete'?3:4.7)*this.ritmo.vel:0)-q.v)*dt*(freio?9:3)
    q.dx+=((e.x||0)*4-q.dx)*dt*8
    q.x=limitar(q.x+q.dx*dt,-2.36,2.36)
    q.s+=q.v*dt
    if(e.saltar&&!q.y){q.vy=5.8;this.eventos.push('pulo')}
    q.vy-=13*dt;q.y=Math.max(0,q.y+q.vy*dt)
    if(!q.y)q.vy=0
    const o=OBJETOS[q.passou]
    if(o&&q.s>=o.s-.98){
      const lapis=o.tipo==='lapis'
      if((lapis?q.y<.32:Math.abs(q.x-o.x)<1.07)&&!this.ritmo.passeio&&this.dica<3){
        q.s=o.s-4;q.v=0;q.espera=.45;this.eventos.push('tropeco')
      }else{
        q.passou++;this.eventos.push('desvio')
      }
    }
    if(q.s>=111){q.x=0;this.mudar('voo')}
  }
  get falta(){return (GELO[this.fenda]??Infinity)+this.mov.pos.z}
  gelo(dt,e){
    const m=this.mov,p=m.pos,freio=e.z<0
    if(this.aguarda&&!e.z)return
    this.aguarda=false
    const auto=(this.ritmo.passeio||this.dica>=3)&&this.falta<5
    this.v=limitar(this.v+dt*(freio||auto?-7:e.z>0?4:-.65),0,5.5*this.ritmo.vel)
    m.limitar(limitar(p.x+(e.x||0)*3*dt,-2.1,2.1),p.z-this.v*dt)
    m.velocidade=this.v;m.estado=this.v>.2?'andar':'parado';m.angulo=Math.PI
    if(this.falta<7&&!this.avisou){this.avisou=true;this.eventos.push('gelo')}
    if(this.falta<6.4&&this.v<.24&&(freio||auto)){
      this.fenda++;this.avisou=false;this.eventos.push('selar')
    }else if(this.falta<.35||e.repor){
      this.v=0;m.colocar({x:0,z:-(GELO[this.fenda]??64)+9})
      this.avisou=false;this.eventos.push(e.repor?'voltar':'escorregou')
    }
    if(p.z<=-65){this.v=0;this.onda()}
  }
  passo(dt,e={}){
    dt=limitar(dt,0,.05)
    this.eventos.length=0
    if(this.terminada)return
    this.tempo+=dt;this.etapa+=dt
    const m=this.mov,p=m.pos,b=this.batalha
    if(this.modo==='mini')return this.conduzir(dt,e)
    if(this.modo==='voo'){
      if(this.etapa>=6){m.colocar({x:0,z:-3});this.mudar('sinos')}
      return
    }
    if(this.modo==='ponte')return this.gelo(dt,e)
    if(e.repor){
      m.colocar({chegada:INICIO,sinos:{x:0,z:-3},arco:{x:0,z:-82}}[this.modo]??{x:0,z:-65})
      if(this.modo==='lobo')this.chamar()
      this.eventos.push('voltar');return
    }
    const antes=p.y,saltos=m.saltos
    m.passo(dt,b.foco?{}:{...e,segurarSalto:true},0)
    if(saltos!==m.saltos)this.eventos.push('pulo')
    const limites=(x,min,max)=>m.limitar(limitar(p.x,-x,x),limitar(p.z,min,max))
    switch(this.modo){
      case 'chegada':
        limites(3,2,22)
        if(e.agir&&p.z<5)this.mudar('mini')
        break
      case 'sinos':limites(3,-8.6,-2);break
      case 'batalha':
        limites(9,-78,-64)
        // Cada tipo precisa ser tocado com seu próprio golpe antes da florada.
        b.atualizar(dt,p,m.angulo,e.golpe===3&&b.padroes.size<3?-1:e.golpe)
        if(b.padroes.size<3)b.carga=Math.min(79,b.carga)
        this.eventos.push(...b.eventos)
        if(b.recuo>(this.ritmo.calmo?3.2:1.55)&&!b.ataque&&!b.placa&&!b.fila.length)this.chamar()
        break
      case 'lobo':
        limites(8,this.lobo.alvo.z-1.15,-63)
        this.duelo(dt,antes,e);break
      case 'arco':
        limites(8,-91.3,-63)
        const dx=p.x+4,dz=p.z+86
        const d=Math.hypot(dx,dz)
        if(this.abertura===1&&d<2.1)m.limitar(-4+dx*2.1/(d||1),-86+dz*2.1/(d||1))
        this.abertura=limitar((this.etapa-1)/2,0,1)
        if(e.agir&&this.abertura===1&&distancia(p,ARCO)<3){
          this.terminada=true;this.mudar('fim')
        }
    }
  }
}
