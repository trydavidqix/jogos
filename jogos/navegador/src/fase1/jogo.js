import { Movimento, quedaPrevista, QUEDA_PERIGOSA } from '../heroi/controlo.js'
import { ALDEIA, ARGOLAS, CRISTAL, GIGANTES, INICIO, LIMITE, MAR, MIRANTE, PALCO,
  PEDRAS, RAIZES, VENTO, agua, altura, suave } from './plano.js'

const { abs, atan2, cos, exp, hypot, max, min, PI, sin } = Math
const dist = (a,b) => hypot(a.x-b.x,a.z-b.z)
const limitar = (a,v,b) => max(a,min(b,v))
const raio = .21, corpo = 1.25, degrau = .25
const praca = {x:ALDEIA.x,z:PALCO.z+PALCO.r+2}
const topo = PALCO.h+altura(PALCO.x,PALCO.z)
const noMirante = p => dist(p,MIRANTE)<4.4
const noLargo = p => dist(p,ALDEIA)<10

// Distância da sola à borda, no referencial da peça. Rotação em Y como no Three.
function distancia(c,x,z) {
  const dx=x-c.x, dz=z-c.z
  if (c.r!=null) return hypot(dx,dz)-c.r
  const a=abs(dx*c.cos-dz*c.sin)-c.hx, b=abs(dx*c.sin+dz*c.cos)-c.hz
  return hypot(max(0,a),max(0,b))+min(0,max(a,b))
}

function volumes(extras) {
  return [
    ...GIGANTES.map(p=>({...p,y1:Infinity})),
    {...PALCO,y1:topo},
    ...PEDRAS.map(p=>({...p,y1:p.y})),
    ...extras
  ].map(c=>({
    y0:-Infinity,...c,cos:cos(c.rot??0),sin:sin(c.rot??0),
    alcance:(c.r??hypot(c.hx,c.hz))+raio
  }))
}

class Caminhada extends Movimento {
  constructor(jogo,{andar,correr,colisores=[]}) {
    super({andar,correr,raio:Infinity,altura:1.16})
    this.limiteAereo=4.2
    this.jogo=jogo
    this.volumes=volumes(colisores)
    this.colocar(INICIO)
  }

  colocar(p) {
    Object.assign(this.fisica,{x:p.x,y:p.y??altura(p.x,p.z),z:p.z})
    Object.assign(this.pos,this.fisica)
    Object.assign(this.publicada,this.pos)
    this.angulo=p.rumo??INICIO.rumo
    this.acumulador=this.saltoPendente=this.impacto=this.acelera=0
    this.velocidade=this.vx=this.vy=this.vz=this.tempoAceno=0
    this.coyote=.12
    this.noChao=true
    this.fracaoSalto=1
    this.molhado=this.derrapa=this.asa=this.lancou=this.decolou=false
    this.subida=null
    this.estado='parado'
  }

  piso(x,z,y=Infinity) {
    let h=altura(x,z)
    for (const c of this.volumes) {
      if (c.y1===Infinity || c.y1<=h || c.y1>y+degrau || abs(x-c.x)>c.alcance || abs(z-c.z)>c.alcance) continue
      if (distancia(c,x,z)<raio) h=c.y1
    }
    return h
  }

  bloqueado(x,z,y=altura(x,z)) {
    if (max(abs(x),abs(z))>LIMITE) return true
    for (const c of this.volumes) {
      if (abs(x-c.x)>c.alcance || abs(z-c.z)>c.alcance || y>=c.y1-.0001 || y+corpo<=c.y0) continue
      if (distancia(c,x,z)<raio) return true
    }
    return false
  }

  get podePlanar() {
    return !this.asa && quedaPrevista(this)>=QUEDA_PERIGOSA
  }

  passo(dt,e,az) {
    if(this.noChao)this.limiteAereo=e.correr?4.2:2.35
    const abrir=(e.saltar || e.planar) && (this.asa || this.podePlanar)
    if (abrir) {
      this.asa=!this.asa
      this.saltoPendente=0
      if (this.asa) {
        this.decolou=this.decolou || (!this.lancou && noMirante(this.pos))
        this.vy=max(-1.6,this.vy)
        this.lancou=true
      }
      this.jogo.emitir(this.asa?'asa':'fechar')
    }
    super.passo(dt,abrir?{...e,saltar:false}:e,az)
    // A projeção residual também respeita os cantos e o fundo abaixo do nível do mar.
    if (this.bloqueado(this.pos.x,this.pos.z,this.pos.y)) Object.assign(this.pos,this.fisica)
    if (this.fisica.y<0) this.pos.y=this.fisica.y
    Object.assign(this.publicada,this.pos)
  }

  iniciarSalto() {
    super.iniciarSalto()
    this.tempoMinimo=.13
    this.limiteCorte=2.9
    this.jogo.emitir('salto')
  }

  atualizarSalto(dt) {
    const p=this.fisica
    if (this.subida) return
    if (this.asa) {
      // A corrente do mirante está à frente da borda. A asa apenas freia a queda.
      const vento=this.decolou ? suave(-45,-43,p.z)*(1-suave(-40,-37,p.z)) : 0
      let vertical=(p.z<VENTO[0].z?-.84:-1.64)+vento*5.2
      for (const v of VENTO) {
        const d=dist(p,v)
        if (d>=v.r) continue
        const impulso=suave(v.r,v.r*.62,d)
        vertical+=impulso*limitar(0,(v.topo-2.5-p.y)*4+1,8)
      }
      this.vy+=(vertical-this.vy)*(1-exp(-5*dt))
      p.y+=this.vy*dt
      this.fracaoSalto=.5
    } else {
      // A parábola herdada trabalha com altura relativa ao chão de cada apoio.
      const base=this.noChao?p.y:this.piso(p.x,p.z,p.y-degrau+.0001)
      p.y-=base
      this.apice=max(0,this.apice-base)
      super.atualizarSalto(dt)
      this.apice+=base
      p.y+=base
    }
    if (this.vy>0) for (const c of this.volumes) {
      if (p.y+corpo>=c.y0 && p.y+corpo-this.vy*dt-.001<=c.y0 && distancia(c,p.x,p.z)<raio) {
        p.y=c.y0-corpo
        this.vy=0
      }
    }
  }

  escalar(dt) {
    const s=this.subida,p=this.fisica
    const u=min(1,s.t+=dt/3.5), puxar=suave(.78,1,u)
    this.angulo+=atan2(sin(PI-this.angulo),cos(PI-this.angulo))*(1-exp(-12*dt))
    p.y=s.y+(s.topo-s.y)*suave(0,.92,u)+.28*suave(.74,.9,u)*(1-puxar)
    p.z=s.z+(s.fim-s.z)*puxar
    if (this.bloqueado(p.x,p.z,p.y)) {
      this.jogo.voltar()
      return
    }
    this.fracaoSalto=u
    if (u===1) {
      this.subida=null
      this.noChao=true
      this.fracaoSalto=1
      this.jogo.marcar('raizes')
    }
  }

  // Contorna pelo lado mais curto o tronco que está no caminho da asa.
  desviar(direcao) {
    const p=this.fisica,sx=sin(this.angulo),sz=cos(this.angulo)
    let perto,menor=5
    for (const c of this.volumes) {
      if (c.y1<p.y-.3 || c.y0>p.y+corpo) continue
      const dx=c.x-p.x,dz=c.z-p.z,frente=dx*sx+dz*sz,lado=dx*sz-dz*sx
      if (frente<-.2 || abs(lado)>(c.r??hypot(c.hx,c.hz))+1.1) continue
      const d=distancia(c,p.x,p.z)
      if (d<menor) { menor=d;perto={dx,dz,lado,c} }
    }
    if (!perto) return direcao
    const {dx,dz,lado,c}=perto,longe=max(.2,hypot(dx,dz))
    const abre=Math.asin(min(1,((c.r??hypot(c.hx,c.hz))+1.15)/longe))
    const livre=atan2(dx,dz)+(lado>0?-1:1)*abre
    const falta=atan2(sin(livre-direcao),cos(livre-direcao))
    // Só corrige se a direção pedida passa por dentro do tronco.
    return (lado>0 ? falta<0 : falta>0) ? direcao+falta : direcao
  }

  planar(dt,alvo,direcao) {
    const p=this.fisica
    // Do mirante, a rota é: próxima argola à frente e depois a praça. Soltar o direcional
    // segue-a; com o direcional, só ajuda quem já vai quase para lá.
    const meta=ARGOLAS.find((a,i)=>!this.jogo.argolas.has(i) && a.z>p.z+1) ?? praca
    const rumo=atan2(meta.x-p.x,max(.5,meta.z-p.z))
    if (!alvo) direcao=this.decolou?rumo:this.angulo
    else if (this.decolou) {
      const erro=atan2(sin(rumo-direcao),cos(rumo-direcao))
      if (abs(erro)<1) direcao+=erro*.55
    }
    direcao=this.desviar(direcao)
    this.angulo+=limitar(-3.4*dt,atan2(sin(direcao-this.angulo),cos(direcao-this.angulo)),3.4*dt)
    this.velocidade+=(5.85-this.velocidade)*(1-exp(-5*dt))
    this.vx=sin(this.angulo)*this.velocidade
    this.vz=cos(this.angulo)*this.velocidade
    p.x+=dt*this.vx
    p.z+=dt*this.vz
    for (const [i,a] of ARGOLAS.entries()) {
      if (!this.jogo.argolas.has(i) && hypot(a.x-p.x,a.y-p.y-.65,a.z-p.z)<this.jogo.ritmo.argola) {
        this.jogo.argolas.add(i)
        this.jogo.emitir('argola',{indice:i})
      }
    }
  }

  // Com o teclado só há oito direções: na descida, o salto puxa um pouco para a pedra seguinte.
  ajudarPedra(dt) {
    const p=this.fisica
    if (this.noChao) {
      // A primeira pedra fica meio enterrada na margem, por isso a altura não entra aqui.
      this.saiuDe=PEDRAS.findIndex(a=>dist(p,a)<a.r+raio)
      this.apoio=PEDRAS.find(a=>dist(p,a)<a.r+raio && abs(p.y-a.y)<.1)
      return
    }
    if (this.fracaoSalto<.3) return
    const {alcance,puxa,vizinha}=this.jogo.ritmo,daqui=this.saiuDe
    let perto,menor=alcance
    for (const [i,a] of PEDRAS.entries()) {
      // Com mais alcance, puxar para longe faria passar por cima da pedra certa.
      if (vizinha && daqui>=0 && abs(i-daqui)>1) continue
      const d=dist(p,a)
      if (a!==this.apoio && d<menor && (a.x-p.x)*this.vx+(a.z-p.z)*this.vz>0 && p.y>a.y-.05) { perto=a; menor=d }
    }
    if (!perto || menor<.15) return
    const k=min(menor,puxa*dt)/menor
    p.x+=(perto.x-p.x)*k
    p.z+=(perto.z-p.z)*k
  }

  mover(dt,alvo,direcao) {
    if (this.subida) { this.escalar(dt); return }
    const p=this.fisica,{x,y,z}=p
    if (this.noChao && abs(x-RAIZES.x)<RAIZES.largura/2 && abs(z-RAIZES.z)<.47 &&
        alvo && cos(direcao)<-.5 && y<RAIZES.topo-1) {
      const fim=RAIZES.z-1.6
      this.subida={z,y,t:0,fim,topo:altura(x,fim)}
      this.noChao=false
      this.vx=this.vy=this.vz=this.velocidade=this.saltoPendente=this.coyote=0
      this.derrapa=false
      this.jogo.emitir('escalar')
      return
    }
    const nivel=agua(x,z)
    this.molhado=this.noChao && nivel!=null && y<nivel
    if (this.asa) this.planar(dt,alvo,direcao)
    else {
      // Sair parado de uma pedra ainda permite alcançar a próxima.
      if (!this.noChao && this.vy>0 && alvo && this.velocidade<1.6 && this.fracaoSalto<.04) {
        this.vx=sin(direcao)*1.6
        this.vz=cos(direcao)*1.6
      }
      const ritmo = !this.noChao ? min(this.correr,alvo*1.38) : this.molhado ? min(alvo*.54,alvo>this.andar?2.26:.92) : alvo
      super.mover(dt,ritmo,direcao)
      this.ajudarPedra(dt)
    }

    // Resolver a tangente antes de desistir do passo junto a postes e esquinas.
    const dx=p.x-x,dz=p.z-z
    const cabe=(a,b)=>{
      const h=this.piso(a,b,y)
      if (h>y && (this.noChao ? h-y>degrau || altura(a,b)>y+1.55*hypot(a-x,b-z)+.00001 : h>y+.0001)) return false
      return !this.bloqueado(a,b,this.noChao?max(y,h):y)
    }
    if (!cabe(p.x,p.z)) {
      let tx=0,tz=0
      for (const c of this.volumes) {
        if (y>=c.y1 || y+corpo<=c.y0 || distancia(c,p.x,p.z)>=raio) continue
        const nx=distancia(c,x+.001,z)-distancia(c,x-.001,z)
        const nz=distancia(c,x,z+.001)-distancia(c,x,z-.001)
        const f=min(0,dx*nx+dz*nz)/(nx*nx+nz*nz||1)
        tx=dx-nx*f; tz=dz-nz*f
        break
      }
      if ((tx||tz) && cabe(x+tx,z+tz)) {p.x=x+tx;p.z=z+tz}
      else if (dx && cabe(x+dx,z)) p.z=z
      else if (dz && cabe(x,z+dz)) p.x=x
      else {p.x=x;p.z=z}
      this.vx=(p.x-x)/dt; this.vz=(p.z-z)/dt
      this.velocidade=hypot(this.vx,this.vz)
    }
    const chao=this.piso(p.x,p.z,p.y)
    if (this.noChao && p.y-chao>.14) {
      this.noChao=false
      this.coyote=.12
    } else if (this.noChao || (p.y<=chao && this.vy<=0)) {
      if (this.asa) {
        this.impacto=-this.vy
        this.jogo.emitir('pouso')
        if (this.decolou) this.jogo.voou=true
      }
      this.asa=this.lancou=this.decolou=false
      this.sustentacao=0
      this.noChao=true
      p.y=chao
      this.vy=0
      this.fracaoSalto=1
    }
  }
}

const textos = {
  raposa:'Pare na praça com a raposa',
  pedras:'Atravesse pelas pedras',
  raizes:'Suba pelas raízes',
  cristal:'Toque o cristal do Jardim das Marés',
  mirante:'Salte do mirante',
  planar:'Plane até a praça',
  volta:'Volte à praça',
  fim:'Porto das Velas'
}

export class JogoFase1 {
  constructor(opcoes={}) {
    this.opcoes=opcoes
    this.ouvintes=new Set()
    // Ajuda ao saltar e ao voar. ritmo.js troca estes valores conforme o ritmo escolhido.
    this.ritmo={alcance:1.55,puxa:2.4,argola:1.9}
    this.reiniciar()
  }

  reiniciar() {
    this.eventos=[]
    this.feitos=new Set()
    this.argolas=new Set()
    this.voou=this.terminada=false
    this.tempo=this.parado=0
    this.pedras=new Set()
    this.margem=0
    const nova=new Caminhada(this,this.opcoes)
    if (this.mov) Object.assign(this.mov,nova)
    else this.mov=nova
    this.proximaMargem=0
    this.seguro={...INICIO}
    this.emitir('inicio')
  }

  // A página continua dona da fila. O som acompanha o instante da ação.
  ouvir(fn) {
    this.ouvintes.add(fn)
    return ()=>this.ouvintes.delete(fn)
  }

  emitir(tipo,dados={}) {
    const evento={tipo,...dados}
    this.eventos.push(evento)
    for (const fn of this.ouvintes) fn(evento)
  }
  marcar(id) {
    if (this.feitos.has(id)) return
    this.feitos.add(id)
    this.emitir(id)
  }

  voltar(pedido=false) {
    this.mov.colocar(this.seguro)
    this.parado=0
    this.emitir('voltar',pedido?{pedido}:{})
  }

  get modo() {
    const m=this.mov
    return m.subida?'escalar':m.asa?'planar':m.molhado?'agua':'pe'
  }

  get objetivo() {
    let id,alvo
    if (this.terminada) { id='fim'; alvo=praca }
    else if (!this.feitos.has('raposa')) { id='raposa'; alvo=praca }
    else if (!this.feitos.has('pedras')) {
      id='pedras'
      const reverso=this.margem<0
      const indice=reverso?PEDRAS.length-1:0
      alvo=PEDRAS[indice]
      for (let i=0;i<PEDRAS.length;i++) {
        const a=PEDRAS[reverso?indice-i:i]
        if (this.pedras.has(a)) continue
        alvo=a
        break
      }
      if (this.pedras.size===PEDRAS.length) alvo={x:PEDRAS[reverso?0:PEDRAS.length-1].x,z:reverso?8:-.5}
    }
    else if (!this.feitos.has('raizes')) { id='raizes'; alvo=RAIZES }
    else if (!this.feitos.has('cristal')) { id='cristal'; alvo=CRISTAL }
    else if (this.mov.decolou) { id='planar'; alvo=praca }
    else if (this.voou) { id='volta'; alvo=praca }
    else { id='mirante'; alvo=MIRANTE }
    return {id,texto:textos[id],x:alvo.x,y:alvo.y??altura(alvo.x,alvo.z),z:alvo.z}
  }

  passo(dt,entrada={},anguloCamera=0) {
    if (entrada.voltar || entrada.repor) { this.voltar(true);return }
    dt=limitar(0,dt,.05)
    this.tempo+=dt
    const m=this.mov
    m.passo(dt,entrada,anguloCamera)
    const p=m.pos
    if (p.y<MAR-.84) { this.voltar();return }
    if (!m.noChao) { this.parado=0;return }
    if (this.tempo>=this.proximaMargem && !m.molhado && p.y>.45) {
      this.proximaMargem=this.tempo+.15
      // Guardar espaço para poder sair andando, inclusive ao voltar do mar.
      if ([[.38,0],[-.38,0],[0,.38],[0,-.38]].every(([dx,dz])=>{
        const x=p.x+dx,z=p.z+dz,h=altura(x,z)
        return abs(h-p.y)<.24 && agua(x,z)==null && !m.bloqueado(x,z,h)
      })) this.seguro={...p,rumo:m.angulo}
    }
    this.parado=noLargo(p)&&m.velocidade<.08?this.parado+dt:0
    if (this.parado>3.1) this.marcar('raposa')
    // Vale nos dois sentidos. Errar um salto não apaga as pedras já tocadas.
    if (!this.feitos.has('pedras')) {
      const margem=p.z>7.1?1:p.z<.4?-1:0
      if (margem && !m.molhado) {
        if (this.margem && margem!==this.margem && this.pedras.size>=2) this.marcar('pedras')
        this.margem=margem
        this.pedras.clear()
      }
      for (const a of PEDRAS) if (dist(p,a)<a.r+.1 && p.y>=a.y-.04) this.pedras.add(a)
    }
    if (dist(p,CRISTAL)<2.3 && abs(p.y-CRISTAL.y)<2.1) this.marcar('cristal')
    if (!this.terminada && this.voou && noLargo(p) && this.feitos.size===4) {
      this.terminada=true
      this.emitir('fim')
    }
  }
}
