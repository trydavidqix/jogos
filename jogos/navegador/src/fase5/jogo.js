import { Movimento } from '../heroi/controlo.js'
import { JogoFase1 } from '../fase1/jogo.js'
import { JogoFase4 } from '../fase4/jogo.js'
import { ARCO, BAIA, CONCHINHAS, FIM, GOLPES, ILHOTA, INICIO, LANTERNA, MEIA,
  MOLINETE, OBSTACULOS, PINCA, TESOUROS, TORRE, TRECHOS, VAOS, VOLTAS,
  altura, fuga, mistura, onda, suave } from './plano.js'

const { abs, atan2, cos, exp, hypot, max, min, PI, sin } = Math
const limitar = (v,a,b) => min(b,max(a,v))
const dist = (p,q) => hypot(p.x-q.x,p.z-q.z)
const pista = s => TRECHOS.find(t => t.ate >= s) ?? TRECHOS.at(-1)
const chegada = fuga(FIM)
const inicio = fuga(0)
const NASCE = {x:-17,z:-16}
const gravidade = 18, impulso = 7.65
const pe = .21
export const apoio = s => VAOS.some(([a,b]) => a<s && s<b) ? null : fuga(s).y

// O cais continua até a trilha. A ponte entra um pouco no círculo da torre.
function solo(x,z) {
  if (z<0) return TORRE.y
  if (abs(x)<MEIA+.45 && z<=ILHOTA.z-18) return inicio.y
  return altura(x,z)
}

function dentro(x,z) {
  if (z>=0) return z>=inicio.z && ((abs(x)<MEIA+.3 && z<ILHOTA.z) ||
    (hypot(x-ILHOTA.x,(z-ILHOTA.z)*.92)<ILHOTA.r+2 && solo(x,z)>.42))
  const dx=x-chegada.x,dz=z-chegada.z
  const avanco=dx*sin(chegada.rumo)+dz*cos(chegada.rumo)
  return hypot(x-TORRE.x,z-TORRE.z)<TORRE.r-.23 ||
    (avanco>=-1.6 && avanco<3 && abs(dx*cos(chegada.rumo)-dz*sin(chegada.rumo))<MEIA)
}

function distancia(c,x,z) {
  const dx=x-c.x,dz=z-c.z
  if (c.r!=null) return hypot(dx,dz)-c.r
  return hypot(max(0,abs(dx*c.cos-dz*c.sin)-c.hx), max(0,abs(dx*c.sin+dz*c.cos)-c.hz))
}

// A mesma caminhada, colisores e salto da vila da fase 1, sem abrir a asa.
function caminhada(jogo) {
  const extras=(jogo.opcoes.colisores??[]).map(c=>({y1:Infinity,...c}))
  const m=new JogoFase1({...jogo.opcoes,colisores:extras}).mov
  const {colocar,atualizarSalto}=m
  m.jogo=jogo
  m.volumes=extras.length ? m.volumes.slice(-extras.length) : []
  m.colocar=function(p) {
    colocar.call(this,{...p,y:p.y??solo(p.x,p.z)})
    this.duplo=true
  }
  m.piso=function(x,z,y=-Infinity) {
    let h=solo(x,z)
    for (const c of this.volumes) {
      if (c.y1>y+.25 || c.y1<=h || !Number.isFinite(c.y1) || abs(x-c.x)>c.alcance || abs(z-c.z)>c.alcance) continue
      if (distancia(c,x,z)<pe) h=c.y1
    }
    return h
  }
  m.bloqueado=function(x,z,y=solo(x,z)) {
    if (!dentro(x,z)) return true
    return this.volumes.some(c=>abs(x-c.x)<=c.alcance && abs(z-c.z)<=c.alcance &&
      y<c.y1-.001 && y+1.25>c.y0 && distancia(c,x,z)<pe)
  }
  m.passo=function(dt,e,az) {
    if (e.saltar && !this.noChao && this.coyote<=0 && this.duplo) {
      this.iniciarSalto()
      this.duplo=false
      e={...e,saltar:false}
    }
    Movimento.prototype.passo.call(this,dt,e,az)
    if (this.bloqueado(this.pos.x,this.pos.z,this.pos.y)) Object.assign(this.pos,this.fisica)
    Object.assign(this.publicada,this.pos)
  }
  m.atualizarSalto=function(dt) {
    const p=this.fisica,antes=p.y
    atualizarSalto.call(this,dt)
    const q=jogo.pinca
    if (q.fase==='presa' && this.vy<0 && antes>=TORRE.y+.55 && p.y<TORRE.y+.55 && dist(p,q)<jogo.ritmo.pisa) {
      jogo.pisar()
      this.vy=4.8
      this.fracaoSalto=.14
      this.apice=p.y
      this.cortado=false
    }
  }
  m.mover=function(dt,alvo,rumo) {
    const p=this.fisica,{x,y,z}=p
    Movimento.prototype.mover.call(this,dt,this.noChao ? alvo : min(this.correr,alvo*1.38),rumo)
    const cabe=(a,b)=>{
      const h=this.piso(a,b,y)
      return h-y<=(this.noChao ? .25 : .001) && !this.bloqueado(a,b,max(y,h))
    }
    if (!cabe(p.x,p.z)) {
      if (x!==p.x && cabe(p.x,z)) p.z=z
      else if (z!==p.z && cabe(x,p.z)) p.x=x
      else {p.x=x;p.z=z}
      this.vx=(p.x-x)/dt; this.vz=(p.z-z)/dt; this.velocidade=hypot(this.vx,this.vz)
    }
    const h=this.piso(p.x,p.z,y)
    if (this.noChao && y-h>.14) {
      this.noChao=false;this.coyote=.12
    } else if (this.noChao || (p.y<=h && this.vy<=0)) {
      this.noChao=this.duplo=true
      p.y=h;this.vy=0;this.fracaoSalto=1
    }
  }
  m.colocar(INICIO)
  return m
}

function novaCorrida(volta) {
  const s=VOLTAS[volta]
  return {s,lado:0,velocidade:0,trecho:pista(s+.001),desliza:0,tropeca:0,volta,
    largada:volta>0,lateral:0,altura:0,escorrega:0,duplo:true,borda:.12,pedido:0,ultimo:-Infinity}
}

const fases=['descansa','aviso','bate','presa','sobe']
const duracoes=[1.05,1.3,.24,3.2,.72] // a da pinça presa vem do ritmo
const alvo=(id,texto,p)=>({id,texto,x:p.x,z:p.z,y:p.y??solo(p.x,p.z)})

export class JogoFase5 extends JogoFase4 {
  // ritmo.js troca estes valores conforme o ritmo escolhido; estes são os originais
  constructor(opcoes) { super(opcoes); this.ritmo={corre:1,aviso:1.1,tropeco:4,presa:3.2,pisa:1.32} }
  reiniciar() {
    this.eventos=[];this.feitos=new Set();this.terminada=false
    this.tempo=this.retorno=this.cena=this.lanterna=this.solta=this.sol=this.arco=0
    this.pisadas=this.desfecho=0
    this.origemSolta=null
    this.antesAgir=this.antesDeslizar=false
    this.conchinhas=new Set();this.tesouros=new Set();this.partidos=new Set()
    this.erros=VOLTAS.map(()=>0)
    this.corrida=novaCorrida(0)
    this.tentaculos=[];this.agarrado=null
    this.polvo={...BAIA,y:-2.6,rumo:0,desperto:0,calmo:0,distancia:12,humor:'dorme'}
    this.pinca={i:0,...PINCA[0],fase:'descansa',t:0}
    this.seguro=INICIO
    const m=caminhada(this)
    if (this.mov) Object.assign(this.mov,m)
    else this.mov=m
    this.emitir('inicio')
  }

  get modo() {
    if (this.agarrado) return 'apanhado'
    if (this.feitos.has('torre') || !this.feitos.has('molinete')) return 'pe'
    return this.feitos.has('corre')?'fuga':'cena'
  }

  get juntoMolinete() { return !this.feitos.has('molinete') && dist(this.mov.pos,MOLINETE)<MOLINETE.r+1.15 }
  get juntoLanterna() { return this.feitos.has('torre') && !this.feitos.has('lanterna') && dist(this.mov.pos,LANTERNA)<2.55 }
  get juntoArco() { return this.arco===1 && dist(this.mov.pos,ARCO)<2.55 }
  get ajuda() { return this.erros[this.corrida.volta]>=3 }

  get objetivo() {
    if (this.terminada) return alvo('fim','Forte da Ressaca',ARCO)
    if (!this.feitos.has('molinete')) return alvo('molinete','Gire o molinete',MOLINETE)
    if (!this.feitos.has('torre')) return alvo('fuga','Alcance a torre do cais',chegada)
    if (!this.feitos.has('lanterna')) return alvo('lanterna','Acenda a lanterna',LANTERNA)
    if (this.pisadas<3) return alvo('pinca',`Pule na pinça presa · ${this.pisadas}/3`,{...this.pinca,y:TORRE.y})
    return alvo('arco',this.arco===1?'Passe pelo arco':'Veja a corrente se soltar',ARCO)
  }

  iniciarCorrida(volta) {
    this.agarrado=null
    this.tentaculos.length=0
    const c=this.corrida=novaCorrida(volta)
    this.mov.colocar(fuga(c.s))
    this.polvo.humor='persegue'
    this.polvo.desperto=1
    this.polvo.distancia=12
    this.perseguir(0)
    this.marcar('corre')
    this.emitir('trecho',{id:c.trecho.id})
  }

  acordar(dt,pular) {
    this.cena=pular?5:min(5,this.cena+dt)
    const t=this.cena,b=this.polvo
    if (t>=.85) { b.humor='acorda';this.marcar('acorda') }
    b.desperto=suave(.85,3.25,t)
    const n=suave(2.8,5,t),a=fuga(0,-19)
    // Emerge já perto do cais: vem por baixo de água desde a baía.
    b.x=mistura(NASCE.x,a.x,n);b.z=mistura(NASCE.z,a.z,n)
    b.y=mistura(-7,onda(b.x,b.z,this.tempo),b.desperto)
    b.rumo=atan2(-NASCE.x,MOLINETE.z-NASCE.z)
    if (t===5) this.iniciarCorrida(0)
  }

  // Na parte alta ele se ergue junto ao paredão e acompanha a ponte.
  nivelPolvo() {
    const b=this.polvo
    const ergue=suave(322,382,this.corrida.s)*(1-suave(3.1,5.6,this.desfecho))
    return onda(b.x,b.z,this.tempo)+13.8*ergue
  }

  perseguir(dt) {
    const b=this.polvo,c=this.corrida
    b.distancia=mistura(b.distancia,12-6*c.tropeca,1-exp(-5*dt))
    Object.assign(b,this.naBaia(max(0,c.s-b.distancia)))
    b.y=this.nivelPolvo()+.16*sin(this.tempo*2)
  }

  naBaia(s) {
    // Média das normais dos dois lados para não sacudir nas emendas da curva.
    const a=fuga(s),u=fuga(s-2),v=fuga(s+2),rumo=atan2(v.x-u.x,v.z-u.z)
    const alto=suave(321,370,s)
    const lado=mistura(19+1.3*sin(s*.053),15.7,alto)
    return {x:a.x+cos(rumo)*lado,z:a.z-sin(rumo)*lado,rumo:rumo-.78*alto}
  }

  agarrar() {
    const c=this.corrida
    this.erros[c.volta]++
    this.agarrado={...this.mov.pos,t:0,origem:{...this.mov.pos},polvo:{...this.polvo},rumo:this.mov.angulo}
    this.polvo.humor='agarra'
    this.tentaculos.length=0
    this.emitir('agarra')
  }

  devolver(dt) {
    const a=this.agarrado,c=this.corrida,b=this.polvo
    a.t=min(1,a.t+dt/2.2)
    const t=a.t,p=fuga(VOLTAS[c.volta]),k=suave(.35,.91,t)
    const sobe=suave(0,.23,t)*(1-suave(.75,1,t))
    a.x=mistura(a.origem.x,p.x,k)+.37*sin(32*t)*sobe
    a.z=mistura(a.origem.z,p.z,k)
    a.y=mistura(a.origem.y,p.y,k)+sobe*(3.45+.23*sin(26*t))
    const m=this.mov
    m.noChao=false;m.vy=(a.y-m.pos.y)/dt;m.velocidade=0
    Object.assign(m.pos,{x:a.x,y:a.y,z:a.z})
    const q=this.naBaia(max(0,VOLTAS[c.volta]-12))
    b.x=mistura(a.polvo.x,q.x,k);b.z=mistura(a.polvo.z,q.z,k)
    b.rumo=a.polvo.rumo+k*atan2(sin(q.rumo-a.polvo.rumo),cos(q.rumo-a.polvo.rumo))
    b.y=this.nivelPolvo()
    if (t===1) { this.iniciarCorrida(c.volta);this.emitir('volta',{indice:c.volta}) }
  }

  golpear(dt) {
    const c=this.corrida,lista=this.tentaculos
    const aviso=this.ajuda?max(1.52,this.ritmo.aviso):this.ritmo.aviso
    for (const [id,g] of GOLPES.entries()) {
      const falta=g.s-c.s
      if (falta<0 || falta>aviso*max(c.velocidade,c.ritmo) || lista.some(a=>a.id===id)) continue
      lista.push({...g,...fuga(g.s,g.lado),id,t:0,fase:'aviso'})
    }
    for (let i=lista.length-1;i>=0;i--) {
      const a=lista[i],d=a.s-c.s
      if (a.fase==='aviso') {
        a.t=limitar(1-d/(aviso*max(c.ritmo,c.velocidade,.1)),0,1)
        if (d<=0) {
          a.fase='bate';a.t=0
          this.emitir('golpe',{indice:a.id})
          if (abs(c.lado-a.lado)<a.r-.14 && c.altura<1.12) {
            this.agarrar()
            return
          }
        }
      } else {
        a.t=min(1,a.t+dt/(a.fase==='bate' ? .14 : a.fase==='preso' ? .5 : .48))
        if (a.t<1) continue
        a.t=0
        if (a.fase==='recolhe') lista.splice(i,1)
        else a.fase=a.fase==='bate'?'preso':'recolhe'
      }
    }
  }

  pular(dt) {
    const m=this.mov,c=this.corrida
    const firme=apoio(c.s)!=null
    if (m.noChao && !firme) m.noChao=false
    if (c.pedido>0 && (m.noChao || c.borda>0 || c.duplo)) {
      if (!m.noChao && c.borda<=0) c.duplo=false
      c.pedido=c.borda=c.escorrega=c.desliza=0
      m.vy=impulso;m.noChao=false;m.saltos++
      this.emitir('salto')
    }
    c.pedido=max(0,c.pedido-dt)
    if (!m.noChao) {
      c.borda=max(0,c.borda-dt)
      c.altura+=dt*(m.vy-gravidade*dt/2)
      m.vy-=gravidade*dt
      m.fracaoSalto=limitar(.5-.5*m.vy/impulso,0,1)
      if (firme && c.altura<=0 && m.vy<0) {
        m.impacto=-m.vy;m.vy=c.altura=0
        m.noChao=true;m.fracaoSalto=1
      }
    }
    if (m.noChao) { c.borda=.12;c.duplo=true }
    c.escorrega=max(0,c.escorrega-dt)
    c.desliza=suave(0,.1,min(c.escorrega,.7-c.escorrega))
  }

  correr(dt,e) {
    const c=this.corrida,m=this.mov,anterior=c.s
    c.ritmo=(6+1.2*suave(310,380,c.s))*(this.ajuda ? min(.78,this.ritmo.corre) : this.ritmo.corre)
    // Um golpe perto do ponto de retorno também precisa do aviso inteiro.
    const partida=c.s-VOLTAS[c.volta]
    const alvo=c.ritmo*(c.largada ? mistura(.43,1,suave(0,5,partida)) : 1)
    if (partida>=5) c.largada=false
    c.tropeca=max(0,c.tropeca-dt/1.16)
    c.velocidade+=(alvo*(1-.63*c.tropeca)-c.velocidade)*(1-exp(-6*dt))
    c.s=min(FIM,c.s+c.velocidade*dt)
    const trecho=pista(c.s)
    if (c.trecho!==trecho) { c.trecho=trecho;this.emitir('trecho',{id:trecho.id}) }
    const eixo=(e.x||0)*(trecho.camera==='frente'?-1:1)
    c.lateral+=(eixo*5.7-c.lateral)*(1-exp(-14*dt))
    c.lado=limitar(c.lado+c.lateral*dt,-MEIA,MEIA)
    if (abs(c.lado)===MEIA) c.lateral=0
    this.pular(dt)
    const p=fuga(c.s,c.lado)
    m.vx=(p.x-m.pos.x)/dt;m.vz=(p.z-m.pos.z)/dt
    m.velocidade=c.velocidade;m.angulo=p.rumo
    m.estado=m.noChao?'correr':'saltar'
    Object.assign(m.pos,{x:p.x,y:p.y+c.altura,z:p.z})
    Object.assign(m.fisica,m.pos)
    Object.assign(m.publicada,m.pos)
    this.perseguir(dt)
    if (c.altura<-.52) { this.agarrar();return }
    if (m.noChao && c.s>=VOLTAS[c.volta+1]) c.volta++
    for (const [indice,a] of TESOUROS.entries()) {
      if (!this.tesouros.has(indice) && hypot(a.s-c.s,a.lado-c.lado,max(0,c.altura-a.alto,a.alto-c.altura-1.24))<1.02) {
        this.tesouros.add(indice);this.emitir('tesouro',{indice})
      }
    }
    for (const o of OBSTACULOS) {
      if (o.s<=anterior || o.s>c.s || this.partidos.has(o.s)) continue
      const bate=o.tipo==='saltar'?c.altura<.57:o.tipo==='deslizar'?c.desliza<.42:
        abs(c.lado-o.lado)<o.larg*.5-.12 && c.altura<1.3
      if (!bate) continue
      this.partidos.add(o.s);this.emitir('partiu',{s:o.s})
      c.tropeca=1;this.emitir('tropeca')
      if (this.tempo-c.ultimo<=this.ritmo.tropeco) { this.agarrar();return }
      c.ultimo=this.tempo
    }
    // A tábua atrás do pé cede, sem tirar o apoio do próximo salto.
    for (const [s] of VAOS) {
      if (s>c.s-1 || s<=anterior-1 || this.partidos.has(s)) continue
      this.partidos.add(s);this.emitir('partiu',{s})
    }
    this.golpear(dt)
    if (c.s===FIM && !this.agarrado) {
      this.tentaculos.length=0
      this.seguro=chegada
      m.colocar(chegada)
      this.marcar('torre')
    }
  }

  pisar() {
    this.pinca.fase='sobe';this.pinca.t=0
    this.emitir('pisada',{total:++this.pisadas})
    if (this.pisadas===3) {
      this.polvo.humor='calmo'
      this.origemSolta={...this.polvo}
      this.marcar('solta')
    }
  }

  tenaz(dt) {
    const q=this.pinca,m=this.mov,p=m.pos
    this.lanterna=min(1,this.lanterna+dt*1.6)
    if (this.pisadas===3) {
      this.desfecho+=dt
      q.t=min(1,q.t+dt/.72)
      const t=this.desfecho,b=this.polvo
      this.solta=suave(0,1.3,t)
      b.calmo=suave(.35,2.4,t)
      this.sol=suave(.6,5,t)
      // Ao se soltar ele ganha espaço para abrir os braços fora do parapeito.
      const antes=this.origemSolta
      if (antes) {
        const recuo=suave(.25,2.65,t)
        b.z=antes.z-8*recuo
        b.x=antes.x+3*recuo
        b.rumo=mistura(antes.rumo,.52,recuo)
      }
      b.y+=.6*suave(1,2.5,t)-9*suave(3.2,6.1,t)
      this.arco=suave(3.5,5.6,t)
      if (this.arco===1) this.marcar('arco')
      return
    }
    if (q.fase==='presa' && m.noChao && dist(p,q)<1.12) {
      // Só o contato lateral afasta. Não levar o empurrão para o salto.
      const a=atan2(p.x-q.x,p.z-q.z),d=min(1.12-dist(p,q),2.6*dt)
      const x=p.x+sin(a)*d,z=p.z+cos(a)*d
      if (!m.bloqueado(x,z,p.y)) { p.x=x;p.z=z }
    }
    const i=fases.indexOf(q.fase)
    q.t+=dt/(q.fase==='presa'?this.ritmo.presa:duracoes[i])
    if (q.t<1-1e-9) return
    q.t=0
    q.fase=fases[(i+1)%fases.length]
    if (q.fase==='aviso') {
      q.i=PINCA.reduce((k,a,n)=>dist(p,a)<dist(p,PINCA[k])?n:k,0)
      Object.assign(q,PINCA[q.i])
      this.emitir('pinca')
    }
  }

  passo(dt,e={},az=0) {
    dt=limitar(dt,0,.05)
    if (!dt || this.terminada) return
    this.tempo+=dt
    const toque=e.agir && !this.antesAgir,desliza=e.deslizar && !this.antesDeslizar
    this.antesAgir=!!e.agir;this.antesDeslizar=!!e.deslizar
    const m=this.mov,c=this.corrida
    m.impacto=0
    if (this.modo==='cena') { this.acordar(dt,e.saltar);return }
    if (this.agarrado) { this.devolver(dt);return }
    if (this.modo==='fuga') {
      if (e.voltar || e.repor) { this.iniciarCorrida(c.volta);this.emitir('voltar');return }
      if (e.saltar) c.pedido=.15
      if (desliza && m.noChao) { c.escorrega=.7;this.emitir('desliza') }
      const n=Math.ceil(dt*240)
      for (let k=0;k<n && this.modo==='fuga';k++) this.correr(dt/n,e)
      return
    }
    if (e.voltar || e.repor) this.voltar()
    if (this.retorno>0) {
      const antes=this.retorno
      this.retorno=max(0,antes-dt)
      if (antes>.23 && this.retorno<=.23) m.colocar(this.seguro)
      return
    }
    m.passo(dt,e,az)
    if (!this.feitos.has('torre')) {
      CONCHINHAS.forEach((a,indice)=>{
        if (!this.conchinhas.has(indice) && dist(m.pos,a)<1.05) {
          this.conchinhas.add(indice);this.emitir('conchinha',{indice})
        }
      })
      if (toque && this.juntoMolinete) { this.marcar('molinete');this.acordar(dt,false) }
      return
    }
    if (toque && this.juntoLanterna) this.marcar('lanterna')
    this.polvo.y=this.nivelPolvo()
    if (this.feitos.has('lanterna')) this.tenaz(dt)
    if (toque && this.juntoArco) { this.terminada=true;this.marcar('fim') }
  }
}
