import { Movimento } from '../heroi/controlo.js'
import { Batalha } from '../batalha/regras.js'
import { INICIO, CARRO, CACA, LONGE, LEVA, TEMPO, RODADAS, PONTE, VAOS, noVao,
  ARENA, GUARDIAO, ARCO, altura, limitar, distancia, zonas, suave } from './plano.js'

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

const { sin, cos, atan2, hypot, abs, exp, min, max, PI } = Math
const curva = a => atan2(sin(a), cos(a))
const rumo = (a,b) => atan2(b.x-a.x,b.z-a.z)
const largada = { oasis:INICIO.z, caca:CACA.z+85, relogio:-361, ponte:PONTE.de, espelho:-414,
  batalha:ARENA.z+7, vigia:ARENA.z, mandibula:GUARDIAO.z+7, arco:GUARDIAO.z+3, fim:ARCO.z }

function carro(x,z) {
  return {x,z,y:altura(x,z),ang:PI,v:0,vira:0,inclina:0,ar:0,vy:0,deriva:0,planta:null,fase:'espera',quedas:0}
}
function largar(rodada=1,marcas=[]) {
  const z=largada.caca, sentido=rodada%2?1:-1
  const tornado={x:0,z:CACA.z+20,rumo:sentido*PI*(rodada===3?.67:.57),novo:0,aviso:0,forca:0,tempo:3.55,sentido}
  tornado.novo=tornado.rumo+sentido*PI/3
  return {...carro(0,z),rodada,marcas,relogio:0,tornado,rivais:[carro(-9,z+1),carro(9,z+1)]}
}

// Seis trechos de mesma duração fecham a volta. O rumo anunciado fica fixo até a curva.
function vento(t,dt,eventos) {
  const antes=t.tempo
  t.tempo+=dt
  if(antes<4.5 && t.tempo>=4.5)eventos.push('aviso-vento')
  t.aviso=t.tempo<7?limitar((t.tempo-4.5)/2.5,0,1):0
  if(t.tempo>=7){
    const u=suave((t.tempo-7)/1.4)
    t.rumo=t.novo-(1-u)*t.sentido*PI/3
    if(t.tempo>=8.4){
      t.tempo-=8.4;t.aviso=0;t.novo+=t.sentido*PI/3
    }
  }
  t.x+=sin(t.rumo)*dt*4.4;t.z+=cos(t.rumo)*dt*4.4
}

function levar(a,t,dt,sons) {
  if(a.fase!=='levado'){
    a.fase='levado';a.voo=0;a.quedas++
    a.arInicial=a.ar;a.origem=rumo(t,a);a.dist=distancia(a,t);a.saida=rumo(t,CACA)
    a.v=a.vira=a.vy=a.deriva=0
    sons?.push('levado')
  }
  const u=min(1,(a.voo+=dt)/2.6)
  const giro=a.origem+(2*PI+curva(a.saida-a.origem))*suave(u)
  const r=a.dist+(45-a.dist)*suave((u-.52)/.48)
  a.x=t.x+r*sin(giro);a.z=t.z+r*cos(giro)
  a.ar=13*sin(PI*u)+a.arInicial*(1-u);a.inclina=.28*sin(2*PI*u)
  a.ang=giro+PI
  if(u===1){a.ar=0;a.fase='corre';sons?.push('pousou')}
  a.y=altura(a.x,a.z)+a.ar
}

// A velocidade é longitudinal. A areia guarda parte da curva como velocidade lateral.
function dirigir(a,t,dt,acelera,volante,turbo,sons) {
  const d=distancia(a,t)
  if(a.fase==='levado'||d<=LEVA)return levar(a,t,dt,sons)
  const puxao=suave((28-d)/(28-LEVA))
  const raio=distancia(a,CACA),borda=suave((raio-CACA.raio+16)/16)
  const volta=limitar(curva(a.ang-rumo(a,CACA))*1.6,-1,1)
  a.vira+=(volante*(1-borda)+volta*borda-a.vira)*(1-exp(-dt*7))
  a.ang-=dt*a.vira*(2.45-.038*a.v)*(1-.5*puxao)*(a.ar ? .45 : 1)
  const sx=sin(a.ang),sz=cos(a.ang)
  const solo=altura(a.x,a.z)
  const ladeira=altura(a.x+sx*.5,a.z+sz*.5)-altura(a.x-sx*.5,a.z-sz*.5)
  a.inclina+=(Math.atan(ladeira)-a.inclina)*(1-exp(-dt*7))
  const alvo=acelera>0?(turbo?24:16):0
  a.v=limitar(a.v+dt*((alvo-a.v)*(acelera<0?5:1.55)-(!a.ar&&alvo?14*ladeira:0)),0,28)
  a.deriva+=(a.v*a.vira*.31-a.deriva)*(1-exp(-dt*4.5))
  if(sons&&abs(a.deriva)>3.4&&!a.derrapando)sons.push('derrapa')
  a.derrapando=abs(a.deriva)>(a.derrapando?1.7:3.4)
  const vento=rumo(a,t),forca=8*puxao
  a.x+=dt*(sx*a.v+sz*a.deriva+sin(vento)*forca)
  a.z+=dt*(sz*a.v-sx*a.deriva+cos(vento)*forca)
  const fora=distancia(a,CACA)-CACA.raio
  if(fora>0){
    const centro=rumo(a,CACA)
    a.x+=sin(centro)*fora;a.z+=cos(centro)*fora
  }
  const chao=altura(a.x,a.z),subida=(chao-solo)/dt
  if(!a.ar&&a.v>14&&a.vy>0&&a.vy-subida>dt*11){
    a.vy+=2.6;sons?.push('salto-duna')
  }
  a.vy-=dt*12
  a.y=max(chao,a.y+a.vy*dt)
  a.ar=a.y-chao
  if(!a.ar)a.vy=subida
  if(distancia(a,t)<=LEVA)levar(a,t,0,sons)
}

function rival(a,i,c,r,dt) {
  if(a.planta!==null)return
  const t=c.tornado,d=distancia(a,t)
  // O prudente freia cedo. O outro tenta passar pelo olho e aprende com o susto.
  const risco=i===1 && c.rodada===2 && !a.quedas
  const meta=i===0?23-6*(r.vel-1):risco?0:[0,17,19,12][c.rodada]-5*(r.vel-1)
  if(a.fase==='corre' && d>LEVA && d<=meta && !a.ar){
    a.planta=d;a.v=0;a.fase='placar';return
  }
  const virar=limitar(curva(a.ang-rumo(a,t))*1.6,-1,1)
  dirigir(a,t,dt,d>meta+3||a.v<7?1:-1,virar,i===1&&d>36)
}

export class JogoFase11 {
  constructor(){
    this.mov=new Passos()
    this.eventos=[]
    this.modo='oasis'
    this.tempo=this.etapa=this.abertura=this.dica=this.travas=this.medalha=0
    this.batalha=new Batalha()
    this.ritmo={aviso:1.55,vel:1,janela:6,quantidade:336,padroes:3}
    this.caca=largar()
    this.vao={s:0,y:0,vy:0,base:0,g:.78}
    this.guardiao={fase:'aviso',t:0}
    this.terminada=false
  }
  get naArena(){return ['batalha','vigia','mandibula'].includes(this.modo)}
  get emCombate(){return this.naArena}
  mudar(modo,z=largada[modo]){
    this.modo=modo;this.etapa=0;this.eventos.push(modo)
    this.mov.colocar({x:0,z})
    if(modo==='batalha'){
      const n=this.ritmo.quantidade
      this.batalha.iniciar(ARENA,n,Math.ceil(n*.82),this.ritmo)
    }
    if(modo==='vigia'||modo==='mandibula')this.guardiao={fase:'aviso',t:0}
  }
  reiniciarRodada(marcas){
    this.caca=largar(marcas.length+1,marcas)
    this.etapa=0
  }
  // rodada começa em 1. relogio mede segundos usados. As marcas são distâncias reais em metros.
  cacar(dt,e){
    const c=this.caca,t=c.tornado,r=this.ritmo,sons=this.eventos
    if(c.fase==='placar'){
      if((c.pausa-=dt)>0)return
      if(c.rodada<RODADAS)return this.reiniciarRodada(c.marcas)
      this.medalha=Math.round(c.marcas.reduce((s,a)=>s+a.lugar,0)/RODADAS)
      sons.push('medalha');this.mudar('relogio');return
    }
    if(c.fase==='espera'){
      if(!e.z&&!e.x&&!e.agir)return
      for(const a of [c,...c.rivais])a.fase='corre'
      sons.push('partida')
    }
    if(e.repor&&c.planta===null&&c.fase==='corre'){
      Object.assign(c,carro(0,largada.caca),{fase:'corre'})
      sons.push('voltar')
    }
    if(c.fase==='corre' && e.agir && c.planta===null){
      const d=distancia(c,t)
      if(d>LONGE)sons.push('longe')
      else if(d>LEVA){c.planta=d;sons.push('sonda')}
    }
    vento(t,dt,sons)
    const antes=distancia(c,t)
    if(c.planta===null){
      const virar=this.dica>=3&&!e.x?limitar(curva(c.ang-rumo(c,t))*1.6,-1,1):e.x
      dirigir(c,t,dt,e.z,virar,e.correr,sons)
    }else{
      c.v*=exp(-dt*5)
      c.ar=max(0,c.ar-dt*6);c.y=altura(c.x,c.z)+c.ar
    }
    t.forca=suave((28-distancia(c,t))/(28-LEVA))
    for(const [i,a] of c.rivais.entries()){
      const atras=antes>distancia(a,t)
      rival(a,i,c,r,dt)
      if(atras&&distancia(c,t)<distancia(a,t)&&!a.passou){a.passou=true;sons.push('ultrapassou')}
    }
    if(!r.passeio&&c.fase!=='levado')c.relogio=min(TEMPO,c.relogio+dt)
    if(c.relogio>=TEMPO || (c.planta!==null && c.rivais.every(a=>a.planta!==null))){
      for(const a of [c,...c.rivais]){a.planta??=LONGE;a.fase='placar';a.v=0}
      const rivais=c.rivais.map(a=>a.planta)
      const lugar=1+rivais.filter(d=>d<c.planta).length
      c.marcas.push({jogador:c.planta,rivais,lugar})
      c.pausa=3;sons.push('rodada')
    }
  }

  saltarVaos(dt,e){
    const q=this.vao,vel=5.25,z=PONTE.de-q.s
    const proximo=VAOS.find(v=>z>v+1.1)
    if(!q.y&&(e.saltar||((this.ritmo.passeio||this.dica>=3)&&e.z>0&&noVao(z-.86)))){
      q.vy=5.45;this.eventos.push('pulo')
    }
    q.y+=q.vy*dt;q.vy-=16*q.g*dt
    q.s=limitar(q.s+e.z*vel*dt,0,PONTE.de-PONTE.ate)
    const atual=PONTE.de-q.s
    if(proximo!==undefined&&z>proximo+1.1+.9*vel&&atual<=proximo+1.1+.9*vel)this.eventos.push('eco')
    if(q.y<=0&&!noVao(atual)&&q.y>-.13){
      q.y=q.vy=0
      const ultima=VAOS.findLast(v=>atual<v-1.1)
      const base=ultima?PONTE.de-ultima+1.3:0
      if(base>q.base)this.eventos.push('apoio')
      q.base=base
    }
    if(q.y<-.7||e.repor){
      q.s=q.base;q.y=q.vy=0
      this.eventos.push(e.repor?'voltar':'caiu')
    }
    const m=this.mov
    m.limitar(0,PONTE.de-q.s)
    m.pos.y=q.y;m.estado=q.y?'saltar':e.z?'correr':'parado'
    m.velocidade=abs(e.z)*vel;m.noChao=!q.y;m.fracaoSalto=limitar(.5-q.vy/11,0,1)
    if(q.s>=PONTE.de-PONTE.ate)this.mudar('espelho')
  }

  get duracao(){
    const r=this.ritmo
    return this.guardiao.fase==='aviso'?r.aviso*[1.45,.95,1.3][this.travas%3]:
      this.guardiao.fase==='aberto'?r.janela*.55+(this.dica?1.8:0):1.24
  }
  desafio(dt,e){
    const o=this.guardiao,guarda=this.modo==='vigia'
    const intervalo=this.duracao*[.58,.4,.72][this.travas%3]
    if(!guarda&&o.fase==='aviso'){
      if(!o.t)this.eventos.push('passo')
      if(o.t<intervalo&&o.t+dt>=intervalo)this.eventos.push('passo')
    }
    o.t+=dt
    if(o.fase==='aberto'&&(e.agir||this.dica===3&&o.t>.65)){
      o.t=0;o.fase='descanso'
      this.eventos.push('trava')
      if(guarda)this.mudar('mandibula')
      else if(++this.travas===3){this.mudar('arco');this.eventos.push('solta')}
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
    if(this.terminada||!(dt>0))return
    this.tempo+=dt;this.etapa+=dt
    const m=this.mov,p=m.pos,b=this.batalha
    e={x:0,z:0,correr:false,...e}
    if(this.modo==='caca')return this.cacar(dt,e)
    if(this.modo==='ponte')return this.saltarVaos(dt,e)
    if(this.modo==='vigia'||this.modo==='mandibula')return this.desafio(dt,e)
    if(e.repor){
      m.colocar({x:0,z:largada[this.modo]})
      this.eventos.push('voltar');return
    }
    const antes=m.saltos
    m.passo(dt,b.foco?{}:{...e,segurarSalto:true},0)
    if(antes!==m.saltos)this.eventos.push('pulo')
    const [x,de,ate]=zonas[this.modo]
    m.limitar(limitar(p.x,-x,x),limitar(p.z,de,ate))
    if(this.modo==='oasis'&&e.agir&&distancia(p,CARRO)<3.2)this.mudar('caca')
    else if(this.modo==='batalha'){
      b.atualizar(dt,p,m.angulo,e.golpe===3&&b.padroes.size<3?-1:e.golpe)
      if(b.padroes.size<3)b.carga=Math.min(79,b.carga)
      this.eventos.push(...b.eventos)
      if(b.recuo>1.5&&!b.ataque&&!b.placa&&!b.fila.length)this.mudar('vigia')
    }else if(this.modo==='arco'){
      // A abertura termina antes de o menino alcançar o raio de uso correndo.
      this.abertura=limitar(this.etapa/2,0,1)
      if(e.agir&&this.abertura===1&&distancia(p,ARCO)<3){
        this.terminada=true;this.mudar('fim')
      }
    }
  }
}

