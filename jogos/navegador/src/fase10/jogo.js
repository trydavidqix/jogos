import { Movimento } from '../heroi/controlo.js'
import { Batalha } from '../batalha/regras.js'
import {INICIO, ARENA, ARCO, limitar, distancia, aneis, faíscas, curso, nivel, leito, mergulho, RIO, FIM, faixa, planeta, fendas} from './plano.js'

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

export class JogoFase10{
  constructor(){
    this.mov=new Passos()
    this.eventos=[]
    this.modo='vila'
    this.tempo=this.etapa=this.abertura=this.dica=this.travas=0
    this.batalha=new Batalha()
    this.ritmo={aviso:1.55,vel:1,janela:6,quantidade:336,padroes:3}
    this.voo={s:0,x:0,y:0,dx:0,dy:0,v:0,imp:0,aneis:[],luzes:[],tentados:0}
    this.roda={s:0,x:0,v:0,dx:0,apoio:0,relogio:0,tentativas:0}
    this.vao={s:0,y:0,vy:0,base:0,g:.78}
    this.guardiao={fase:'aviso',t:0}
    this.terminada=false
  }
  get naArena(){return ['batalha','vigia','serpe'].includes(this.modo)}
  get emCombate(){return this.naArena}
  mudar(modo,z=0){
    this.modo=modo;this.etapa=0;this.eventos.push(modo)
    this.mov.colocar({x:0,z})
  }
  get limite(){return 9.5/this.ritmo.vel+this.roda.tentativas*2+(this.dica?5:0)}
  get duracao(){
    const r=this.ritmo
    return this.guardiao.fase==='aviso'?r.aviso*[1.45,.95,1.3][this.travas%3]:
      this.guardiao.fase==='aberto'?r.janela*.55+(this.dica?1.8:0):1.24
  }
  voar(e,dt){
    const v=this.voo,longo=this.modo==='voo',r=this.ritmo
    const anterior=v.s
    if(e.repor)v.x=v.y=v.dx=v.dy=0
    const alvo=(longo?27+11*e.correr+(v.imp>0?16:0):15)*r.vel
    v.v+=((e.z<0?0:e.z>0?alvo:0)-v.v)*dt*3.1
    v.dx+=((e.x||0)*(longo?14:7)-v.dx)*dt*6
    v.dy+=((e.subir?8:e.descer?-8:0)-v.dy)*dt*6
    v.s+=v.v*dt
    v.x=limitar(v.x+v.dx*dt,longo?-8:-4,longo?8:4)
    v.y=limitar(v.y+v.dy*dt,longo?-6:0,6)
    if(!longo){
      v.y*=Math.exp(-dt*1.3)
      if(anterior<148&&v.s>=148)this.eventos.push('rasante')
      if(v.s>=RIO){this.mudar('pouso',5);v.v=0}
      return
    }
    const a=aneis[v.tentados]
    if(a){
      const dx=a.x-curso(a.s),dy=a.y-nivel(a.s)
      const k=1-Math.exp(-dt*(r.passeio||this.dica>=3?4:.48))
      if(a.s-v.s<46){v.x+=(dx-v.x)*k;v.y+=(dy-v.y)*k}
      if(v.s>=a.s){
        if(Math.hypot(dx-v.x,dy-v.y)<(this.dica?6:4.25)){
          v.aneis.push(v.tentados);this.eventos.push('argola')
        }else this.eventos.push('perdeu')
        v.tentados++
      }
    }
    for(let i=0;i<faíscas.length;i++){
      const l=faíscas[i]
      if(l.s>anterior&&l.s<=v.s&&Math.hypot(v.x+curso(l.s)-l.x,v.y+nivel(l.s)-l.y)<3.05){
        v.luzes.push(i);this.eventos.push('luzinha')
      }
    }
    v.imp=Math.max(0,v.imp-dt)
    const rastro=v.s%385
    if(rastro>155&&rastro<238&&Math.hypot(v.x,v.y)<3.9){
      if(!v.imp)this.eventos.push('impulso')
      v.imp=1.6
    }
    if(v.s>=FIM)this.mudar('roda')
  }
  equilibrar(dt,e){
    const q=this.roda,r=this.ritmo
    if(e.z||e.x)this.retomando=false
    if(this.retomando&&!e.repor)return
    if(q.v>.01||e.z||q.s>q.apoio+.02)q.relogio+=dt
    q.v+=((e.z>0?4*r.vel:0)-q.v)*dt*6
    q.s+=q.v*dt
    const erro=q.x-faixa(q.s)
    const junto=this.dica>=3||r.passeio
    const alvo=e.x*3.35-erro*(junto?8:1.04)
    q.dx+=(alvo-q.dx)*dt*7
    q.x+=q.dx*dt
    if(Math.abs(erro)>(junto?1.14:.82)||(!r.passeio&&q.relogio>this.limite)||e.repor){
      q.s=q.apoio;q.x=q.v=q.dx=q.relogio=0
      if(!e.repor)q.tentativas++
      this.eventos.push(e.repor?'voltar':'caiu')
    }else if(q.s>=q.apoio+24){
      q.apoio+=24;q.tentativas=q.relogio=0;this.eventos.push('apoio')
      if(q.s>=72)this.mudar('discos',4)
    }
  }
  saltarVaos(dt,e){
    const q=this.vao
    if(!q.y&&(e.saltar||((this.ritmo.passeio||this.dica>=3)&&e.z>0&&planeta(q.s+.64)))){
      q.vy=5.45;this.eventos.push('pulo')
    }
    q.y+=q.vy*dt;q.vy-=16*q.g*dt
    q.s=limitar(q.s+e.z*5.25*dt,0,24)
    if(q.y<=0&&!planeta(q.s)&&q.y>-.13){
      q.y=q.vy=0
      const ultima=fendas.findLast(z=>z<q.s)
      q.base=ultima?ultima+3:0
    }
    if(q.y<-.7||e.repor){q.s=Math.max(0,q.base);q.y=q.vy=0;this.eventos.push(e.repor?'voltar':'caiu')}
    this.mov.limitar(0,-q.s)
    this.mov.pos.y=q.y;this.mov.estado=q.y?'saltar':e.z?'correr':'parado'
    this.mov.noChao=!q.y;this.mov.fracaoSalto=limitar(.5-q.vy/11,0,1)
    if(q.s>=23)this.mudar('lentes',-23)
  }
  desafio(dt,e){
    const o=this.guardiao,guarda=this.modo==='vigia'
    o.t+=dt
    if(o.fase==='aberto'&&(e.agir||this.dica===3&&o.t>.65)){
      o.t=0;o.fase='descanso'
      this.eventos.push('trava')
      if(guarda)this.mudar('serpe',-39)
      else if(++this.travas===3){this.mudar('arco',-39);this.eventos.push('solta')}
    }else if(o.t>this.duracao){
      o.t=0
      if(o.fase==='aviso'){o.fase='aberto';this.eventos.push('agora')}
      else if(o.fase==='aberto'){o.fase='descanso';this.eventos.push('escapou')}
      else{o.fase='aviso';this.eventos.push('aviso')}
    }
  }
  passo(dt,e={}){
    dt=limitar(dt,0,.05)
    this.eventos.length=0
    if(this.terminada)return
    this.tempo+=dt;this.etapa+=dt
    const m=this.mov,p=m.pos,b=this.batalha
    e={x:0,z:0,correr:false,...e}
    if(this.modo==='vara'||this.modo==='voo')return this.voar(e,dt)
    if(this.modo==='roda')return this.equilibrar(dt,e)
    if(this.modo==='vaos')return this.saltarVaos(dt,e)
    if(this.modo==='vigia'||this.modo==='serpe')return this.desafio(dt,e)
    if(e.repor){
      m.colocar({x:0,z:({vila:13,pouso:5,discos:4,lentes:-23,batalha:-30,arco:-39})[this.modo]})
      this.eventos.push('voltar');return
    }
    const antes=m.saltos
    m.passo(dt,b.foco?{}:{...e,segurarSalto:true},0)
    if(antes!==m.saltos)this.eventos.push('pulo')
    const limites=(x,min,max)=>m.limitar(limitar(p.x,-x,x),limitar(p.z,min,max))
    switch(this.modo){
      case 'vila':
        limites(1.63,0,14)
        if(p.z<2.6&&(e.saltar||p.y>.12))this.mudar('vara')
        break
      case 'pouso':
        limites(2,0,6)
        if(p.z<2.5&&e.agir){
          Object.assign(this.voo,{s:0,x:0,y:0,v:0,dx:0,dy:0})
          this.mudar('voo')
        }
        break
      case 'discos':limites(2,0,5);break
      case 'lentes':limites(2,-27,-22);break
      case 'batalha':
        limites(8,-42,-29)
        b.atualizar(dt,p,m.angulo,e.golpe===3&&b.padroes.size<3?-1:e.golpe)
        if(b.padroes.size<3)b.carga=Math.min(79,b.carga)
        this.eventos.push(...b.eventos)
        if(b.recuo>1.5&&!b.ataque&&!b.placa&&!b.fila.length)this.mudar('vigia',-34)
        break
      case 'arco':
        limites(1.95,-55,-38)
        this.abertura=limitar((this.etapa-1)/2,0,1)
        if(e.agir&&this.abertura===1&&distancia(p,ARCO)<3){
          this.terminada=true;this.mudar('fim',-54)
        }
    }
  }
}
