import { Movimento } from '../heroi/controlo.js'
import { CASCATA, COGUMELOS, CRISTAL, FENDA, GIGANTES, GRUTA, INICIO, LAGOA, LANTERNAS,
  LIMITES, MIRANTE, NENUFARES, PEDRAS, PONTE, RESINAS, RODA, TOCO, TRILHA, TRILHA2,
  agua, altura, coberto, funda, naGruta } from './plano.js'

const { abs, atan2, cos, hypot, max, min, sin, sqrt } = Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const raio=.21, corpo=1.25, degrau=.25, gravidade=17
const margemSul={x:TRILHA.at(-1)[0],z:TRILHA.at(-1)[1]}
const margemNorte={x:TRILHA2[0][0],z:TRILHA2[0][1]}
const sobrePonte=(x,z)=>abs(x-PONTE.x)<PONTE.comprimento/2 && abs(z-PONTE.z)<PONTE.largura/2
const sobreFenda=(x,z)=>z<-50 && x>FENDA.x0-.22 && x<FENDA.x1+.22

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
    {...TOCO,y1:TOCO.y},
    ...PEDRAS.map(p=>({...p,y1:p.y})),
    ...extras
  ].map(c=>({
    y0:-Infinity,...c,cos:cos(c.rot??0),sin:sin(c.rot??0),
    alcance:(c.r??hypot(c.hx,c.hz))+raio
  }))
}

class Travessia extends Movimento {
  constructor(jogo,{andar,correr,colisores=[]}) {
    super({andar,correr,raio:Infinity,altura:1.26}); this.limiteAereo=4.2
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
    this.derrapa=this.molhado=false
    this.destino=null
    this.folha=-1
    this.estado='parado'
  }

  piso(x,z,y=Infinity) {
    if (this.jogo.ponte===1 && sobrePonte(x,z)) return PONTE.y
    let h=altura(x,z)
    for (const c of this.volumes) {
      if (c.y1===Infinity || c.y1<=h || c.y1>y+degrau || abs(x-c.x)>c.alcance || abs(z-c.z)>c.alcance) continue
      if (distancia(c,x,z)<raio) h=c.y1
    }
    // Folhas e chapéus sustentam por cima. É possível sair por baixo.
    for (const a of this.jogo.apoios) {
      if (a.y<=y+degrau && a.y>h && abs(x-a.x)<a.r+.08 && hypot(a.x-x,a.z-z)<a.r+.08) h=a.y
    }
    return h
  }

  bloqueado(x,z,y=altura(x,z)) {
    if (x<LIMITES.x0 || x>LIMITES.x1 || z<LIMITES.z0 || z>LIMITES.z1) return true
    for (const c of this.volumes) {
      if (abs(x-c.x)>c.alcance || abs(z-c.z)>c.alcance || y>=c.y1-.0001 || y+corpo<=c.y0) continue
      if (distancia(c,x,z)<raio) return true
    }
    return false
  }

  passo(dt,e,az) {
    const {x=0,z=0}=e
    this.rumo=hypot(x,z)>.1 ? atan2(x,-z)+az : null
    super.passo(dt,e,az)
    if (this.bloqueado(this.pos.x,this.pos.z,this.pos.y)) Object.assign(this.pos,this.fisica)
    if (this.fisica.y<0) this.pos.y=this.fisica.y
    Object.assign(this.publicada,this.pos)
  }

  // Escolhe apenas apoios no cone do comando. O salto livre continua disponível.
  mirar() {
    const d=this.rumo
    if (d==null) return null
    const {mira}=this.jogo.ritmo
    // Uma ajuda maior só entra se nada estiver bem em frente. Assim não rouba o salto certo.
    return this.apontar(d,max(mira,.8)) ?? (mira<.8?this.apontar(d,mira):null)
  }

  apontar(d,limite) {
    const p=this.fisica
    let melhor=null, custo=Infinity
    for (const a of this.jogo.alvos) {
      const r=dist(p,a)
      if (r<1.38 || r>4.95 || a.y>p.y+1.15 || a.y<p.y-1.6) continue
      const frente=((a.x-p.x)*sin(d)+(a.z-p.z)*cos(d))/r
      const nota=r+3*(1-frente)
      if (frente>limite && nota<custo) { melhor=a;custo=nota }
    }
    return melhor
  }

  lancar(alvo,h) {
    this.destino=alvo
    this.vy=this.inicial=sqrt(2*gravidade*h)
    this.noChao=false
    this.fracaoSalto=this.coyote=this.saltoPendente=0
    this.folha=-1
    this.saltos++
    this.lateral=0
    if (!alvo) {
      if (this.rumo!=null && this.velocidade<1.6) {
        this.vx=sin(this.rumo)*2.3
        this.vz=cos(this.rumo)*2.3
      }
      return
    }
    const p=this.fisica
    // O tempo até cruzar a altura do próximo apoio na descida dá o alcance.
    const tempo=(this.vy+sqrt(2*gravidade*max(.01,p.y+h-alvo.y)))/gravidade
    this.eixo=atan2(alvo.x-p.x,alvo.z-p.z)
    this.vx=(alvo.x-p.x)/tempo
    this.vz=(alvo.z-p.z)/tempo
    this.velocidade=hypot(this.vx,this.vz)
  }

  atualizarSalto(dt) {
    const p=this.fisica
    if (this.noChao) this.coyote=.12
    if (this.coyote>0 && this.saltoPendente>0) this.lancar(this.mirar(),this.altura)
    if (this.noChao) return
    this.coyote=max(0,this.coyote-dt)
    this.saltoPendente=max(0,this.saltoPendente-dt)
    const antes=p.y
    p.y+=dt*(this.vy-gravidade*dt/2)
    this.vy=max(-12,this.vy-gravidade*dt)
    this.fracaoSalto=min(.98,.5-.5*this.vy/(this.inicial||4))
    if (this.vy>0) {
      let teto=coberto(p.x,p.z)?GRUTA.teto:Infinity
      for (const c of this.volumes) {
        if (antes+corpo<=c.y0 && p.y+corpo>c.y0 && distancia(c,p.x,p.z)<raio) teto=min(teto,c.y0)
      }
      if (p.y+corpo>teto) { p.y=teto-corpo;this.vy=0;this.destino=null }
    }
    const chao=this.piso(p.x,p.z,antes-degrau+.001)
    if (this.vy<=0 && p.y<=chao) this.pousar(chao)
  }

  pousar(h) {
    const p=this.fisica,j=this.jogo
    p.y=h
    if (this.destino) { this.vx*=.35;this.vz*=.35;this.velocidade*=.35 }
    this.destino=null
    this.impacto=max(0,-this.vy)
    this.vy=0
    this.noChao=true
    this.fracaoSalto=1
    const i=COGUMELOS.findIndex(a=>a.y===h && dist(p,a)<a.r+.08)
    if (i>=0) {
      j.cogumelos[i].aperto=1
      j.emitir('cogumelo',{indice:i})
      this.lancar(COGUMELOS[i+1]??TOCO,COGUMELOS[i].impulso)
    } else {
      this.folha=j.nenufares.findIndex(a=>a.y===h && dist(p,a)<a.r+.08)
      if (this.folha>=0) {
        j.tocouFolha=true
        j.emitir('nenufar',{indice:this.folha})
      }
    }
  }

  mover(dt,alvo,direcao) {
    const p=this.fisica,{x,y,z}=p
    // Inverter a direção rompe a ajuda, inclusive ao sair de um cogumelo.
    if (this.destino && alvo && this.vx*sin(direcao)+this.vz*cos(direcao)<-.5) this.destino=null
    if (this.destino) {
      // A casca do toco segura o menino até os pés passarem da borda.
      if (this.destino===TOCO && this.vy>0 && y>=TOCO.y && abs(this.vx)<.1) {
        const falta=(this.vy+sqrt(this.vy**2+2*gravidade*(y-TOCO.y)))/gravidade
        this.vx=(TOCO.x-x)/falta
        this.vz=(TOCO.z-z)/falta
      }
      const a=atan2(this.vx,this.vz)-this.angulo
      this.angulo+=atan2(sin(a),cos(a))*dt*12
      // Uma correção lateral deliberada permite pousar na borda sem pegar resina.
      const lado=sin(direcao-this.eixo)
      const limite=this.destino===TOCO?0:min(.94,(this.destino.r??1)-.2)
      const ajuste=alvo && abs(lado)>.8 ? max(-limite,min(limite,this.lateral+dt*lado*2.7))-this.lateral : 0
      this.lateral+=ajuste
      p.x+=dt*this.vx+cos(this.eixo)*ajuste
      p.z+=dt*this.vz-sin(this.eixo)*ajuste
    } else super.mover(dt,this.molhado?alvo*.54:alvo,direcao)

    // Ao entrar pelas pontas, aponte os últimos passos para o meio das tábuas.
    if (this.jogo.ponte===1 && this.noChao && alvo && abs(cos(direcao))<.1 &&
        abs(z-PONTE.z)<PONTE.largura/2+.55 && (x-PONTE.x)*this.vx<0 &&
        abs(x-PONTE.x)<PONTE.comprimento/2+1.6) {
      p.z+=max(-1.5*dt,min(1.5*dt,PONTE.z-z))
    }

    // Resolver a tangente antes de desistir do passo junto a postes e esquinas.
    const dx=p.x-x,dz=p.z-z
    const cabe=(a,b)=>{
      const h=this.piso(a,b,y)
      if (h>y && (this.noChao ? h-y>degrau || altura(a,b)>y+1.75*hypot(a-x,b-z)+.00001 : h>y+.0001)) return false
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
    if (this.noChao) {
      if (p.y-chao>.14) {
        this.noChao=false
        this.folha=-1
        this.inicial=4
        this.coyote=.12
      } else {
        p.y=chao
        if (this.folha>=0 && dist(p,this.jogo.nenufares[this.folha])>NENUFARES[this.folha].r+.08) this.folha=-1
      }
    }
    const nivel=this.noChao ? agua(p.x,p.z) : null
    this.molhado=nivel!=null && p.y<nivel
  }
}

const ponto=([x,z])=>({x,z})
const alvo=(id,texto,a)=>({id,texto,x:a.x,y:a.y??altura(a.x,a.z),z:a.z})
const maisPerto=(p,lista)=>lista.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b)
const entrada=GRUTA.linha.map(ponto)
const arco={x:CASCATA.x,z:CASCATA.z-1}
const cabeceira={x:PONTE.x+PONTE.comprimento/2+.5,z:PONTE.z}
const saida={x:PONTE.x-PONTE.comprimento/2-.5,z:PONTE.z}

export class JogoFase2 {
  constructor(opcoes={}) {
    this.opcoes=opcoes
    this.ouvintes=new Set()
    // Folhas que afundam e pontaria do salto. ritmo.js troca estes valores conforme o ritmo escolhido.
    this.ritmo={afunda:.24,mira:.8}
    this.reiniciar()
  }

  reiniciar() {
    this.eventos=[]
    this.feitos=new Set()
    this.lanternas=new Set()
    this.resinas=new Set()
    this.nenufares=NENUFARES.map(a=>({...a}))
    this.cogumelos=COGUMELOS.map(()=>({aperto:0}))
    this.apoios=[...this.nenufares,...COGUMELOS]
    this.alvos=[...this.nenufares,COGUMELOS[0],...PEDRAS,
      {...margemNorte,y:altura(margemNorte.x,margemNorte.z)},
      {...margemSul,y:altura(margemSul.x,margemSul.z)}, {...arco,y:GRUTA.chao}]
    this.roda=this.ponte=this.tempo=this.proximaMargem=this.retorno=0
    this.terminada=this.girando=this.acionou=this.tocouFolha=this.cruzou=false
    this.margem=1
    this.seguro={...INICIO}
    const m=new Travessia(this,this.opcoes)
    if (this.mov) Object.assign(this.mov,m)
    else this.mov=m
    this.emitir('inicio')
  }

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
    if(this.retorno>0) return
    this.retorno=.46
    this.girando=false
    this.emitir('voltar',pedido?{pedido}:{})
  }

  get modo() { return this.girando?'agir':this.mov.molhado?'agua':'pe' }
  get lanterna() {
    const p=this.mov.pos
    return LANTERNAS.findIndex((a,i)=>!this.lanternas.has(i) && dist(p,a)<2.35)
  }
  get juntoRoda() { return this.roda<1 && dist(this.mov.pos,RODA)<2.5 }

  get objetivo() {
    const p=this.mov.pos
    if (this.terminada) return alvo('fim','Mirante das Marés',MIRANTE)
    const faltaLuz=this.lanternas.size<LANTERNAS.length, faltaLago=!this.feitos.has('lagoa')
    const faltaBosque=faltaLuz || faltaLago || !this.feitos.has('cristal')
    if (p.z<CASCATA.z && faltaBosque) {
      if (p.x<cabeceira.x && this.ponte===1)
        return alvo('volta','Volte pela ponte',p.x<saida.x-.5?saida:cabeceira)
      return alvo('volta','Volte ao bosque',p.x<5?entrada[2]:p.z<-54?entrada[1]:PEDRAS[2])
    }
    if (faltaLuz) {
      const apagadas=LANTERNAS.filter((_,i)=>!this.lanternas.has(i))
      return alvo('lanternas',`Acenda as lanternas · ${this.lanternas.size}/${LANTERNAS.length}`,maisPerto(p,apagadas))
    }
    if (faltaLago) {
      const i=this.mov.folha
      const proxima=i<0?(this.margem>0?0:this.nenufares.length-1):i+this.margem
      return alvo('lagoa','Pule nas folhas da lagoa',this.nenufares[proxima]??(this.margem>0?margemNorte:margemSul))
    }
    if (!this.feitos.has('cristal')) {
      if (p.y>TOCO.y-.3 && dist(p,TOCO)<TOCO.r+1) return alvo('cristal','Toque o cristal',CRISTAL)
      return alvo('cogumelos','Pule no cogumelo',this.mov.destino??COGUMELOS[0])
    }
    if (p.z>CASCATA.z) return alvo('cascata','Passe pela cachoeira',p.z>-35?PEDRAS[0]:arco)
    if (this.roda<1) return alvo('roda','Encontre a roda',p.z>-51?entrada[1]:p.z>-58?entrada[2]:RODA)
    if (this.ponte<1) return alvo('ponte','A ponte está baixando',cabeceira)
    if (p.x>saida.x) return alvo('ponte','Atravesse a ponte',p.x>cabeceira.x+1?cabeceira:saida)
    const contorno=p.z<-60&&p.x>-30
    return alvo('mirante','Chegue à varanda',contorno?{x:-27,z:-59}:MIRANTE)
  }

  apoiosMoveis(dt) {
    for(const [i,a] of this.nenufares.entries()) {
      if (!a.afunda) continue
      const antes=a.y
      const peso=this.mov.folha===i
      a.y=peso?max(LAGOA.nivel-.48,a.y-dt*this.ritmo.afunda):min(NENUFARES[i].y,a.y+dt*.43)
      if (peso) this.mov.fisica.y+=a.y-antes
    }
    for (const a of this.cogumelos) a.aperto=max(0,a.aperto-3.8*dt)
  }

  interagir(dt,agir) {
    const m=this.mov
    if (agir && !this.acionou && m.noChao) {
      const indice=this.lanterna
      if (indice>=0) {
        this.lanternas.add(indice)
        this.emitir('lanterna',{indice})
        if (this.lanternas.size===LANTERNAS.length) this.marcar('lanternas')
      }
    }
    this.acionou=agir
    this.girando=agir && m.noChao && this.juntoRoda
    if (this.girando) {
      this.roda=min(1,this.roda+dt/3+1e-12)
      if (this.roda===1) {
        this.girando=false
        this.marcar('roda')
      }
    } else if (this.roda===1 && this.ponte<1) {
      this.ponte=min(1,this.ponte+dt/1.4+1e-12)
      if (this.ponte===1) this.marcar('ponte')
    }
  }

  observar(p) {
    const m=this.mov
    for (const [indice,a] of RESINAS.entries()) {
      if (!this.resinas.has(indice) && dist(p,a)<.59 && abs(p.y+.83-a.y)<.96) {
        this.resinas.add(indice)
        this.emitir('resina',{indice})
      }
    }
    if (!m.noChao) return
    if (p.z>CASCATA.z && !m.molhado && m.folha<0) {
      const margem=p.z>=LAGOA.z+LAGOA.rz?1:p.z<=LAGOA.z-LAGOA.rz?-1:0
      if (margem) {
        if (this.tocouFolha && margem!==this.margem) this.marcar('lagoa')
        this.tocouFolha=false
        this.margem=margem
      }
    }
    if (dist(p,CRISTAL)<1.9 && abs(p.y-TOCO.y)<.3) this.marcar('cristal')
    if (p.z<CASCATA.z && naGruta(p.x,p.z).d<3) this.marcar('cascata')
    if (this.ponte===1 && sobrePonte(p.x,p.z) && p.x<PONTE.x) this.cruzou=true
    if (this.cruzou && ['lanternas','lagoa','cristal','cascata'].every(id=>this.feitos.has(id))
      && dist(p,MIRANTE)<MIRANTE.r-.6 && abs(p.y-MIRANTE.y)<.6) {
      this.terminada=true
      this.marcar('fim')
    }
    if (this.tempo<this.proximaMargem || m.molhado || m.folha>=0 || p.y<.45) return
    this.proximaMargem=this.tempo+.15
    if ([[.42,0],[-.42,0],[0,.42],[0,-.42]].every(([dx,dz])=>{
      const x=p.x+dx,z=p.z+dz,h=altura(x,z)
      return abs(h-p.y)<.24 && agua(x,z)==null && !m.bloqueado(x,z,h)
    })) this.seguro={...p,rumo:m.angulo}
  }

  passo(dt,e={},az=0) {
    dt=min(.05,max(0,dt))
    this.tempo+=dt
    if(e.voltar || e.repor) this.voltar(true)
    this.apoiosMoveis(dt)
    if (this.retorno>0) {
      const antes=this.retorno
      this.retorno=max(0,antes-dt)
      if (antes>.23 && this.retorno<=.23) this.mov.colocar(this.seguro)
      return
    }
    this.mov.passo(dt,e,az)
    const p=this.mov.pos
    const queda=sobreFenda(p.x,p.z) && p.y<GRUTA.chao-.55
    if (queda || (funda(p.x,p.z) && p.y<agua(p.x,p.z)-.32)) {
      this.voltar()
      return
    }
    this.interagir(dt,!!e.agir)
    this.observar(p)
  }
}
