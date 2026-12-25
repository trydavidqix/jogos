import { Movimento } from '../heroi/controlo.js'
import { Batalha } from '../batalha/regras.js'
import { INICIO, centro, meia, estiloEm, GIZES, QUADROS, MUROS, GIZ, FERRAMENTA, DESENHA,
  pista, ARENA, INFERA, ARCO, limitar, distancia, zonas } from './plano.js'

class Passos extends Movimento {
  constructor(){
    super({raio:Infinity,altura:1.29}); this.limiteAereo=5.35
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

const largada = {galeria:INICIO.z, giz:GIZ.z, dobra:-548, batalha:ARENA.z+7,
  vigia:ARENA.z, infera:INFERA.z+8, arco:INFERA.z+2, fim:ARCO.z}

function corrida(seed,base=0){
  // A planta usa deslocamento com sinal. Mantenha os índices do sorteio positivos.
  seed=seed & 0x7fffffff
  return {s:base,base,y:0,vy:0,v:0,apagador:base-15,desenhos:[],pista:pista(seed),
    seed,preso:false,erro:0,fase:'conta',t:0,pista_dica:-1,visiveis:[],mola:null,tecla:-1}
}

export class JogoFase12 {
  constructor(seed=0){
    this.mov=new Passos()
    this.eventos=[]
    this.modo='galeria'
    this.tempo=this.etapa=this.abertura=this.dica=this.travas=0
    this.batalha=new Batalha()
    this.ritmo={aviso:1.55,vel:1,janela:6,quantidade:336,padroes:3}
    this.gizes=GIZES.map(()=>false)
    this.quadroAberto=false
    this.estilo=this.ultimoQuadro=0
    this.avisoMuro=0
    this.giz=corrida(seed)
    this.guardiao={fase:'aviso',t:0,calor:1}
    this.terminada=false
  }
  get naArena(){return ['batalha','vigia','infera'].includes(this.modo)}
  get emCombate(){return this.naArena}
  mudar(modo,z=largada[modo]){
    this.modo=modo;this.etapa=0;this.eventos.push(modo)
    this.mov.colocar({x:0,z})
    if(modo==='giz')this.prepararGiz(this.giz.seed)
    if(modo==='batalha'){
      const n=this.ritmo.quantidade
      this.batalha.iniciar(ARENA,n,Math.ceil(n*.82),this.ritmo)
    }
    if(modo==='vigia'||modo==='infera')this.guardiao={fase:'aviso',t:0,calor:1}
  }

  aberto(i){
    if(i===1)return this.quadroAberto
    return i===0||this.gizes.slice(0,i).every(Boolean)
  }
  galeria(){
    const m=this.mov,p=m.pos
    let z=limitar(p.z,-128,14)
    for(let i=1;i<MUROS.length;i++){
      if(z>MUROS[i]||this.aberto(i))continue
      z=MUROS[i]
      if(this.tempo>=this.avisoMuro){
        this.avisoMuro=this.tempo+3
        this.eventos.push('fechado')
      }
      break
    }
    const x=centro(z),r=meia(z)
    m.limitar(limitar(p.x,x-r,x+r),z)
    GIZES.forEach((g,i)=>{
      if(!this.gizes[i]&&distancia(p,g)<1.5){
        this.gizes[i]=true;this.eventos.push('giz')
      }
    })
    const novo=estiloEm(z)
    if(novo!==this.estilo){
      this.ultimoQuadro=Math.max(novo,this.estilo)
      this.estilo=novo;this.eventos.push('quadro')
    }
    if(z< -127)this.mudar('giz')
  }

  prepararGiz(seed,base=0){
    const g=this.giz=corrida(seed,base)
    // Chegar ao apoio implica ter desenhado todas as passagens anteriores.
    for(const a of g.pista)if(a.s<base&&a.tipo in FERRAMENTA)
      g.desenhos.push({id:a.id,ferramenta:FERRAMENTA[a.tipo],t:(base-a.s)/GIZ.vel})
    if(this.modo==='giz'){
      this.mov.colocar({x:0,z:GIZ.z-base})
      this.publicarGiz()
    }
  }
  publicarGiz(){
    const g=this.giz,m=this.mov
    // Mostrar a fila inteira dentro do alcance, inclusive pares de pedras e vãos.
    g.visiveis=g.pista.filter(a=>a.s+a.l>=g.s&&a.s-g.s<=Math.max(21,DESENHA[0]))
    const proximo=g.visiveis.find(a=>a.s>g.s&&a.s-g.s<=DESENHA[0]&&a.tipo in FERRAMENTA&&!g.desenhos.some(d=>d.id===a.id))
    g.pista_dica=this.dica>=3&&proximo?FERRAMENTA[proximo.tipo]:-1
    m.limitar(0,GIZ.z-g.s)
    m.pos.y=g.y;m.vy=g.vy;m.velocidade=g.v
    m.estado=g.y?'saltar':g.v?'correr':'parado'
    m.noChao=!g.y;m.fracaoSalto=limitar(.5-g.vy/(g.mola?24:15),0,1)
  }

  correr(dt,e){
    const g=this.giz
    g.t+=dt
    if(e.repor&&g.fase!=='salta'){
      this.prepararGiz(g.seed,g.base);this.eventos.push('voltar');return
    }
    if(g.fase==='apagado'){
      if(g.t>=1.4)this.prepararGiz(g.seed,g.base)
      return
    }
    if(g.fase==='salta'){
      const u=Math.min(1,g.t/1.6)
      g.y=12*u*(1-u);g.vy=7.5*(1-2*u)
      this.publicarGiz()
      if(u===1)this.mudar('dobra')
      return
    }
    if(g.fase==='conta'){
      this.publicarGiz()
      if(g.t>=2){g.t=0;g.fase='corre';this.eventos.push('partida')}
      return
    }
    const antes=g.s
    g.erro=Math.max(0,g.erro-dt)
    const tecla=e.golpe??-1
    const toque=tecla>=0&&tecla<3&&g.tecla!==tecla
    g.tecla=tecla
    g.v=GIZ.vel*(1+.18*limitar(e.x,-1,1))
    g.preso=false
    const alvo=g.pista.find(a=>a.s>antes&&a.tipo in FERRAMENTA&&!g.desenhos.some(d=>d.id===a.id))
    if(alvo&&alvo.s-antes<=DESENHA[0]){
      if(toque&&g.erro<=.3){
        if(tecla===FERRAMENTA[alvo.tipo]){
          g.desenhos.push({id:alvo.id,ferramenta:tecla,t:0})
          this.eventos.push('desenho')
        }else{
          g.erro=1;g.apagador+=2.5
          this.eventos.push('quebrou')
        }
      }
      if(antes+g.v*dt>=alvo.s-DESENHA[1]&&!g.desenhos.some(d=>d.id===alvo.id)){
        g.s=alvo.s-DESENHA[1];g.preso=true;g.v=0
      }
    }
    for(const d of g.desenhos)d.t+=dt
    g.s=Math.min(GIZ.fim,g.s+g.v*dt)
    const obst=g.pista.find(a=>a.s+a.l>antes)
    if(obst?.tipo==='muro'&&!g.preso&&antes<obst.s-1.3&&g.s>=obst.s-1.3){
      g.mola=obst;this.eventos.push('mola')
    }
    if(g.mola){
      // A parábola segue a distância: variar a velocidade não muda a aterrissagem.
      const u=limitar((g.s-g.mola.s+1.3)/7.4,0,1)
      g.y=16*u*(1-u);g.vy=16*(1-2*u)*g.v/7.4
      if(u===1){g.vy=0;g.mola=null}
    }else{
      const pular=obst&&!(obst.tipo in FERRAMENTA)&&obst.s-antes<=g.v*.20
      if(!g.y&&(e.saltar||pular&&(this.dica>=3||this.ritmo.passeio))){
        g.vy=7.6;this.eventos.push('pulo')
      }
      g.y=Math.max(0,g.y+g.vy*dt-10*dt*dt)
      g.vy=g.y?g.vy-20*dt:0
      if(obst&&!(obst.tipo in FERRAMENTA)&&g.s>=obst.s&&g.s<obst.s+obst.l&&g.y<=(obst.tipo==='vao'?0:.32)){
        g.s=obst.s-2.1;g.y=g.vy=0
        this.eventos.push('caiu')
      }
    }
    if(g.s>=GIZ.fim){
      g.fase='salta';g.t=g.v=0;this.eventos.push('pulo')
    }else{
      const ritmo=this.ritmo.vel
      const folga=g.s-g.apagador
      const alvo=10-(ritmo-1)*4
      const passo=g.preso?dt*2.35*ritmo:Math.max(0,g.s-antes+(folga-alvo)*dt*.6)
      g.apagador=Math.max(g.s-20,g.apagador+passo)
      if(this.ritmo.passeio)g.apagador=Math.min(g.apagador,g.s-3)
      if(g.apagador>=g.s){
        g.fase='apagado';g.t=g.v=0;g.preso=false;this.eventos.push('apagado')
      }
      const base=GIZ.apoios.findLast(s=>s<=g.s)
      if(base>g.base){g.base=base;this.eventos.push('apoio')}
    }
    this.publicarGiz()
  }

  get duracao(){
    const r=this.ritmo
    if(this.guardiao.fase==='aviso')return r.aviso*[1.45,2.1,1.12][this.travas%3]
    return this.guardiao.fase==='aberto'?r.janela*.55+(this.dica?1.8:0):1.24
  }
  desafio(dt,e){
    const o=this.guardiao,guarda=this.modo==='vigia'
    const u=o.t/this.duracao
    o.t+=dt
    if(o.fase==='aviso'){
      const v=limitar(o.t/this.duracao,0,1)
      if(!guarda&&this.travas===1){
        if(u<.42&&v>=.42)this.eventos.push('engana')
        o.calor=v<.42?1-.82*v/.42:v<.6?.18+.82*(v-.42)/.18:(1-v)/.4
      }else o.calor=1-v
    }
    if(o.fase==='aberto'&&(e.agir||this.dica===3&&o.t>.65)){
      o.t=0;o.fase='descanso'
      this.eventos.push('trava')
      if(guarda)this.mudar('infera')
      else if(++this.travas===3){this.mudar('arco');this.eventos.push('solta')}
    }else if(o.t>=this.duracao){
      o.t=0
      if(o.fase==='aviso'){o.fase='aberto';this.eventos.push('agora')}
      else if(o.fase==='aberto'){o.fase='descanso';this.eventos.push('escapou')}
      else{o.fase='aviso';o.calor=1;this.eventos.push('aviso')}
    }
  }
  passo(dt,e={}){
    dt=limitar(dt,0,.05)
    this.eventos.length=0
    if(this.terminada||!(dt>0))return
    this.tempo+=dt;this.etapa+=dt
    const m=this.mov,p=m.pos,b=this.batalha
    e={x:0,z:0,correr:false,...e}
    if(this.modo==='giz')return this.correr(dt,e)
    if(this.modo==='vigia'||this.modo==='infera')return this.desafio(dt,e)
    if(e.repor){
      const q=this.modo==='galeria'&&QUADROS[this.ultimoQuadro-1]
      const z=q?q.z-.65:largada[this.modo]
      m.colocar({x:q?centro(z):0,z})
      if(this.modo==='galeria')this.estilo=estiloEm(z)
      this.eventos.push('voltar');return
    }
    const antes=m.saltos
    m.passo(dt,b.foco?{}:{...e,segurarSalto:true},0)
    if(antes!==m.saltos)this.eventos.push('pulo')
    if(this.modo==='galeria')return this.galeria()
    const [x,de,ate]=zonas[this.modo]
    m.limitar(limitar(p.x,-x,x),limitar(p.z,de,ate))
    if(this.modo==='batalha'){
      b.atualizar(dt,p,m.angulo,e.golpe===3&&b.padroes.size<3?-1:e.golpe)
      if(b.padroes.size<3)b.carga=Math.min(79,b.carga)
      this.eventos.push(...b.eventos)
      if(b.recuo>1.5&&!b.ataque&&!b.placa&&!b.fila.length)this.mudar('vigia')
    }else if(this.modo==='arco'){
      this.abertura=limitar((this.etapa-1)/2,0,1)
      if(e.agir&&this.abertura===1&&distancia(p,ARCO)<3){
        this.terminada=true;this.mudar('fim')
      }
    }
  }
}
