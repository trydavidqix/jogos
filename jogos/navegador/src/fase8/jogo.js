import { Movimento } from '../heroi/controlo.js'
import { Batalha } from '../batalha/regras.js'
import { Corrida } from './corrida.js'
import { INICIO, ARENA, ARCO, fontes, inicioDe, limitar, distancia } from './plano.js'

class Passos extends Movimento {
  constructor(){
    super({raio:240,altura:1.26}); this.limiteAereo=5.35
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

export class JogoFase8 {
  constructor(){
    this.mov=new Passos()
    this.eventos=[]
    this.modo='chegada'
    this.tempo=this.etapa=this.pisadas=this.abertura=0
    this.batalha=new Batalha()
    this.brasa={x:3.75,z:-3,fase:'descansa',t:0}
    this.ritmo={aviso:1.55,base:1,vel:1,janela:6,raio:1.53,quantidade:420,padroes:3}
    this.fontes=fontes.map(f=>({...f,carga:0}))
    this.terminada=false
  }
  mudar(modo){this.modo=modo;this.etapa=0;this.eventos.push(modo)}
  get naArena(){return this.modo==='batalha'||this.modo==='brasa'}
  get emCombate(){return this.naArena}
  largada(plano,n){
    this.rali=new Corrida(plano,n)
    this.mudar('corrida')
  }
  onda(){
    this.mudar('batalha')
    const n=this.ritmo.quantidade
    this.batalha.iniciar(ARENA,n,Math.ceil(n*.82),this.ritmo)
    this.brasa={x:1,z:-42,t:0,fase:'descansa'}
  }
  chamar(){
    this.mudar('brasa')
    const p=this.mov.pos
    const alvo={x:limitar(p.x,-7,7),z:limitar(p.z-1.42,-36,-25)}
    this.brasa={x:alvo.x+.75,z:alvo.z-5.55,alvo,t:0,fase:'aviso'}
    this.eventos.push('aviso')
  }
  get duracao(){
    return {aviso:this.ritmo.aviso,bate:.57/this.ritmo.vel,preso:this.ritmo.janela,sobe:1.3}[this.brasa.fase]||1
  }
  duelo(dt,antes){
    const b=this.brasa,m=this.mov,p=m.pos
    b.t+=dt
    const d=distancia(p,b.alvo)
    // Atração curta no alto do salto. Só quica ao cruzar a face plana.
    if(b.fase==='preso'&&p.y>=1.14&&d<this.ritmo.raio+.42&&!this.afastando){
      const k=1-Math.exp(-dt*7)
      m.limitar(p.x+(b.alvo.x-p.x)*k,p.z+(b.alvo.z-p.z)*k)
    }
    if(b.fase==='preso'&&antes>=1.14&&p.y<1.14&&m.vy<0&&
      Math.abs(p.x-b.alvo.x)<1.17&&Math.abs(p.z-b.alvo.z)<.87){
      m.fisica.y=m.pos.y=m.publicada.y=1.14
      m.vy=4.46;m.fracaoSalto=.17;m.apice=0;m.cortado=m.cortePendente=false
      this.pisadas++;b.fase='sobe';b.t=0
      this.eventos.push('pisada')
      if(this.pisadas===3){this.mudar('arco');this.eventos.push('solta')}
      return
    }
    if(b.t<this.duracao)return
    b.t=0
    if(b.fase==='aviso')b.fase='bate'
    else if(b.fase==='bate'){
      b.fase='preso';this.eventos.push('metal')
      if(d<1.14&&p.y<.72){
        m.limitar(p.x,b.alvo.z+1.35)
        this.eventos.push('empurrao')
      }
    }else if(b.fase==='preso'){
      b.fase='sobe';this.eventos.push('escapou')
    }else this.chamar()
  }
  passo(dt,e={}){
    dt=limitar(dt,0,.05)
    this.eventos.length=0
    if(this.terminada)return
    this.tempo+=dt;this.etapa+=dt
    const m=this.mov,p=m.pos,b=this.batalha
    if(this.modo==='corrida'){
      if(e.repor){this.rali.eu.faixa=0;this.eventos.push('voltar')}
      this.rali.passo(dt,e,this.eventos)
      if(this.rali.fim){m.colocar(inicioDe('oficina'));this.mudar('oficina')}
      return
    }
    if(e.repor){
      m.colocar(inicioDe(this.modo))
      if(this.modo==='brasa')this.chamar()
      this.eventos.push('voltar');return
    }
    const antes=p.y,saltos=m.saltos
    m.passo(dt,b.foco?{}:this.modo==='brasa'?{...e,segurarSalto:true}:e,0)
    if(saltos!==m.saltos)this.eventos.push('pulo')
    const limitarPassos=(x,z,fim)=>m.limitar(limitar(p.x,-x,x),limitar(p.z,z,fim))
    switch(this.modo){
      case 'chegada':limitarPassos(2.7,1.98,10.65);break
      case 'bancada':limitarPassos(2.52,-3.76,2);break
      case 'oficina':limitarPassos(2.38,-10,-3);break
      case 'travessia':
        limitarPassos(2.6,-26,-10)
        if(p.z<=-25)this.onda()
        break
      case 'batalha':{
        limitarPassos(9,-36,-24)
        for(const [i,f] of this.fontes.entries()){
          f.carga=Math.max(0,f.carga-dt)
          if(e.agir&&f.carga===0&&distancia(f,p)<2.45){
            f.carga=6;this.eventos.push(['agua','vapor','fole'][i])
            if(i===2)b.carga=80
          }
        }
        b.nectar=this.fontes[0].carga>3
        b.ritmo.vel=this.ritmo.base*(this.fontes[1].carga>2?.4:1)
        b.atualizar(dt,p,m.angulo,e.golpe)
        this.eventos.push(...b.eventos)
        if(b.recuo>(this.ritmo.calmo?3.2:1.55)&&!b.ataque&&!b.placa&&!b.fila.length)this.chamar()
        break
      }
      case 'brasa':{
        const alvo=this.brasa.alvo
        limitarPassos(9,alvo.z-3.1,-23)
        if(this.brasa.fase==='preso'&&antes<1.14&&p.y<1.14&&Math.abs(p.x-alvo.x)<1.23&&Math.abs(p.z-alvo.z)<.92)
          m.limitar(p.x,alvo.z+(p.z<alvo.z?-.93:.93))
        this.afastando=e.z<0||Math.abs(e.x)>.2
        this.duelo(dt,antes);break
      }
      case 'arco':
        limitarPassos(9,-47.5,-22)
        // Mantenha livre o corredor central entre Brasa e a jangada.
        for(const [x,z,r] of [[-4,-42,2.4],[1.92,-41,1.58],[-2.42,-47,.88],[2.42,-47,.88]]){
          const d=Math.hypot(p.x-x,p.z-z)
          if(d<r)m.limitar(x+(p.x-x)*r/(d||1),z+(p.z-z)*r/(d||1))
        }
        this.brasa.t+=dt
        this.abertura=limitar((this.etapa-.8)/2,0,1)
        if(e.agir&&this.abertura===1&&distancia(p,ARCO)<3){
          this.terminada=true;this.mudar('fim')
        }
    }
  }
}