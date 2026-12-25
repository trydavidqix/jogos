import { Movimento } from '../heroi/controlo.js'
import { JogoFase1 } from '../fase1/jogo.js'
import { JogoFase3 } from '../fase3/jogo.js'
import { Canais } from './canais.js'
import { ARGOLAS, AVIAO, CATAVENTOS, CONCHAS, COZINHA, ESTACAO, FAROL, INICIO, LIMITES,
  MAR, MIRANTE, MOINHO, MOVEIS, NASCENTE, PA, PORTA_NORTE, PORTA_SUL, ROCHAS, TOCAS,
  TORROES, TRILHO, VENTO, VIGILIA, altura, suave } from './plano.js'

const { abs, atan2, cos, exp, hypot, min, max, PI, sin } = Math
const limitar = (v, a, b) => min(b, max(a, v))
const dist = (a,b) => hypot(a.x-b.x, a.z-b.z)
const dist3 = (a,b) => hypot(a.x-b.x, a.y-b.y, a.z-b.z)
const angulo = a => atan2(sin(a), cos(a))

// Tabela de comprimento de arco da curva fechada. Carros e trilhos usam a mesma tangente.
function curva(u) {
  const n = TRILHO.length, i = Math.floor(u), f = u-i
  const p = k => TRILHO[(i + k + ESTACAO + n) % n]
  const a = p(-1), b = p(0), c = p(1), d = p(2)
  return b.map((v,k) => v + .5*f*(c[k]-a[k] + f*(2*a[k]-5*v+4*c[k]-d[k] + f*(3*(v-c[k])+d[k]-a[k]))))
}
const divisoes = 80, arco = [0]
for (let i = 1, a = curva(0); i <= TRILHO.length * divisoes; i++) {
  const b = curva(i/divisoes)
  arco.push(arco[i-1] + hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]))
  a = b
}
const comprimento = arco.at(-1)
export function pontoTrilho(s) {
  const d = (s - Math.floor(s)) * comprimento
  let a = 0, b = arco.length - 1
  while (b-a > 1) { const i = (a+b) >> 1; if (arco[i] <= d) a = i; else b = i }
  const u = (a + (d-arco[a])/(arco[b]-arco[a])) / divisoes
  const [x,y,z] = curva(u), antes = curva(u-.001), depois = curva(u+.001)
  const dx = depois[0]-antes[0], dz = depois[2]-antes[2]
  return { x,y,z, rumo: atan2(dx,dz), inclina: atan2(depois[1]-antes[1], hypot(dx,dz)) }
}

// Caminhada da fase 1 mantém salto, abertura da asa, desvio, volumes e passo fixo.
// O piso, os limites e a rota do vento dependem deste mapa.
function caminhada(jogo) {
  const extras = [...(jogo.opcoes.colisores ?? []), MOINHO, FAROL,
    ...ROCHAS.map(r => ({ ...r, y1:altura(r.x,r.z)+r.r }))]
    .map(c => ({ y1: Infinity, ...c }))
  const m = new JogoFase1({ ...jogo.opcoes, colisores: extras }).mov
  const { colocar, bloqueado, atualizarSalto } = m
  m.jogo = jogo
  m.volumes = m.volumes.slice(-extras.length)
  m.colocar = function(p) { colocar.call(this, { ...p, y: p.y ?? this.piso(p.x,p.z) }) }
  m.piso = function(x,z,y = -Infinity) {
    let h = jogo.canais.fundo(x,z)
    for (const c of this.volumes) {
      if (!Number.isFinite(c.y1) || c.y1 <= h || c.y1 > y+.25) continue
      const dx = x-c.x, dz = z-c.z
      if (abs(dx) > c.alcance || abs(dz) > c.alcance) continue
      if (c.r != null ? hypot(dx,dz) < c.r+.21 :
        hypot(max(0,abs(dx*c.cos-dz*c.sin)-c.hx), max(0,abs(dx*c.sin+dz*c.cos)-c.hz)) < .21) h = c.y1
    }
    return h
  }
  m.bloqueado = function(x,z,y = this.piso(x,z)) {
    return x < LIMITES.x0 || x > LIMITES.x1 || z < LIMITES.z0 || z > LIMITES.z1 || bloqueado.call(this,x,z,y)
  }
  m.atualizarSalto = function(dt) {
    if (!this.asa) return atualizarSalto.call(this,dt)
    const p = this.fisica
    let vertical = -1.64 - 2.45 * suave(-6,-19,p.z)
    if (jogo.pas) for (const v of VENTO) {
      vertical += jogo.pas * suave(v.r,v.r*.62,dist(p,v)) * limitar((v.topo-4.8-p.y)*4+1,0,8)
    }
    this.vy += (vertical-this.vy)*(1-exp(-5*dt))
    p.y += this.vy*dt
    this.fracaoSalto = .5
  }
  m.planar = function(dt,alvo,direcao) {
    const p = this.fisica
    const a = ARGOLAS.find((a,i) => !jogo.argolas.has(i) && a.z < p.z-1)
    if (!alvo) direcao = this.angulo
    if (a && jogo.pas) {
      const rumo = atan2(a.x-p.x,a.z-p.z), erro = angulo(rumo-direcao)
      if (abs(erro)<1) direcao += erro*(alvo ? .55 : 1)
    }
    this.angulo += limitar(angulo(this.desviar(direcao)-this.angulo), -3.4*dt, 3.4*dt)
    this.velocidade += (5.85-this.velocidade)*(1-exp(-5*dt))
    this.vx = sin(this.angulo)*this.velocidade
    this.vz = cos(this.angulo)*this.velocidade
    p.x += this.vx*dt; p.z += this.vz*dt
    if (jogo.pas) ARGOLAS.forEach((a,i) => {
      if (!jogo.argolas.has(i) && hypot(a.x-p.x,a.y-p.y-.65,a.z-p.z)<jogo.ritmo.argola) {
        jogo.argolas.add(i); jogo.emitir('argola',{indice:i})
      }
    })
  }
  m.mover = function(dt,alvo,direcao) {
    const p = this.fisica, {x,y,z} = p
    if (this.asa) this.planar(dt,alvo,direcao)
    else Movimento.prototype.mover.call(this,dt,!this.noChao ? min(this.correr,alvo*1.38) : alvo*(this.molhado ? .72 : 1),direcao)
    const cabe = (a,b) => {
      const h = this.piso(a,b,y)
      return h-y <= (this.noChao ? .25 : .001) && !this.bloqueado(a,b,max(y,h))
    }
    if (!cabe(p.x,p.z)) {
      if (x !== p.x && cabe(p.x,z)) p.z = z
      else if (z !== p.z && cabe(x,p.z)) p.x = x
      else { p.x = x; p.z = z }
      this.vx = (p.x-x)/dt; this.vz = (p.z-z)/dt; this.velocidade = hypot(this.vx,this.vz)
    }
    const h = this.piso(p.x,p.z,y)
    if (this.noChao && (y-h>.14 || (y-h > 2.1*dist(p,{x,z})+.001 && z>0 && z<MIRANTE.z))) {
      this.noChao = false; this.coyote = .12
    } else if (this.noChao || (p.y<=h && this.vy<=0)) {
      if (this.asa) { this.impacto = -this.vy; jogo.emitir('pouso') }
      this.asa = this.lancou = this.decolou = false
      this.noChao = true; p.y = h; this.vy = 0; this.fracaoSalto = 1
    }
    this.molhado = this.noChao && (p.y<MAR || jogo.canais.nivel(p.x,p.z)>p.y)
  }
  m.colocar(INICIO)
  return m
}

const margem = .65
const caixas = Object.values(MOVEIS).map(c => ({
  x0:c.x-c.hx-margem, x1:c.x+c.hx+margem, z0:c.z-c.hz-margem, z1:c.z+c.hz+margem,
  y0:c.y0-.48, y1:c.y1+.48
}))
const sala = { x0:COZINHA.x-COZINHA.hx+margem, x1:COZINHA.x+COZINHA.hx-margem,
  z0:COZINHA.z-COZINHA.hz+margem, z1:COZINHA.z+COZINHA.hz-margem, y0:COZINHA.y+.6, y1:COZINHA.y+COZINHA.alto-.6 }
const dentro = (p,c) => p.x>c.x0 && p.x<c.x1 && p.z>c.z0 && p.z<c.z1 && p.y>c.y0 && p.y<c.y1
const novoAviao = () => ({ ...AVIAO, inclina:0, rola:0, velocidade:9, helice:0, balanco:0 })

// Resolve um eixo por vez para preservar o movimento tangencial, até numa quina.
function deslocar(a,eixo,passo) {
  const ini = a[eixo], fim = ini+passo
  a[eixo] = limitar(fim,sala[eixo+'0'],sala[eixo+'1'])
  for (const c of caixas) if (dentro(a,c)) a[eixo] = c[eixo+(passo>0?'0':'1')]
  return a[eixo] !== fim
}
function pilotar(a,e,dt) {
  const virar = e.x || 0, nariz = e.subir ? .83 : (e.z || 0)*.77
  a.inclina += (nariz-a.inclina)*(1-exp(-5*dt))
  a.rola += (-virar*.76-a.rola)*(1-exp(-6*dt))
  a.rumo -= virar*2.15*dt
  a.velocidade += ((e.correr?16:9)-a.velocidade)*(1-exp(-3*dt))
  a.helice += a.velocidade*dt*5
  a.balanco *= exp(-5*dt)
  const d = a.velocidade*dt, h = d*cos(a.inclina)
  const x = deslocar(a,'x',h*sin(a.rumo)), z = deslocar(a,'z',h*cos(a.rumo))
  const y = deslocar(a,'y',d*sin(a.inclina))
  if (x || z || y) {
    if (x) a.rumo = -a.rumo
    if (z) a.rumo = PI-a.rumo
    if (y) a.inclina *= -.68
    a.balanco = 1
    a.rola = limitar(a.rola + (x ? .33 : -.27),-.95,.95)
  }
}

function carros(s) {
  return Array.from({length:4},(_,i) => pontoTrilho(s-i*3.1/comprimento))
}

function mirar(a,raio,tracas,graus=14) {
  const cone = cos(graus*PI/180)
  const { dx, dy, dz } = raio ?? { dx:sin(a.rumo)*cos(a.inclina), dy:sin(a.inclina), dz:cos(a.rumo)*cos(a.inclina) }
  const m = hypot(dx,dy,dz) || 1, origem = raio?.x == null ? a : raio
  let alvo, perto = Infinity
  for (const q of tracas) {
    if (q.estado === 'cai') continue
    const d = dist3(q,a)
    if (d >= perto) continue
    const frente = (q.x-origem.x)*dx + (q.y-origem.y)*dy + (q.z-origem.z)*dz
    if (frente >= cone*m*dist3(q,origem)) { alvo = q; perto = d }
  }
  return { x:a.x, y:a.y, z:a.z, dx:dx/m, dy:dy/m, dz:dz/m, alvo, vida:1.55 }
}
// A fila de eventos, os ouvintes e a transição de retorno são os da fase 3.
export class JogoFase4 extends JogoFase3 {
  // ritmo.js troca estes valores conforme o ritmo escolhido; estes são os originais
  constructor(opcoes) { super(opcoes); this.ritmo = { chega:1, mira:14, freio:.3, para:1, cava:1.65, pa:1.08, argola:1.9 } }
  reiniciar() {
    this.eventos = []; this.feitos = new Set(); this.terminada = false
    this.cataventos = new Set(); this.argolas = new Set(); this.torroes = new Set()
    this.tempo = this.retorno = this.pas = this.porta = this.noite = this.farol = this.facho = 0
    this.recarga = this.fimEm = this.ultimaCava = this.proximo = this.idTraca = 0
    this.cavando = this.antesAgir = false; this.mira = null
    this.aviao = novoAviao(); this.tracas = []; this.rolhas = []
    this.trem = { s:0, velocidade:1, carros:carros(0), entregues:0, para:0 }
    this.canais = new Canais(); this.conchas = CONCHAS.map(() => 0)
    const { n, cel, x0, z0 } = this.canais.grade
    this.bordas = CONCHAS.map(p => {
      const pontos = []
      for (let k=0; k<n*n; k++) {
        const x = x0+(k%n+.5)*cel, z = z0+(Math.floor(k/n)+.5)*cel
        if (hypot(x-p.x,z-p.z)<p.r+.25) pontos.push(k)
      }
      return pontos
    })
    this.seguro = INICIO
    const m = caminhada(this)
    if (this.mov) Object.assign(this.mov,m)
    else this.mov = m
    this.emitir('inicio')
  }

  get modo() {
    if (this.feitos.has('aviao') && !this.feitos.has('cozinha')) return 'aviao'
    return this.mov.asa ? 'planar' : this.cavando ? 'cavar' : 'pe'
  }
  get juntoPorta() { return !this.feitos.has('aviao') && this.mov.noChao && dist(this.mov.pos,PORTA_SUL)<2.3 }
  get juntoPa() { return this.feitos.has('cozinha') && !this.feitos.has('pa') && this.mov.noChao && dist(this.mov.pos,PA)<2 }
  get juntoVigilia() { return this.feitos.has('roda') && this.mov.noChao && dist(this.mov.pos,VIGILIA)<VIGILIA.r+.8 }

  get objetivo() {
    const alvo = (id,texto,a) => ({ id,texto,x:a.x,y:a.y ?? altura(a.x,a.z),z:a.z })
    if (!this.feitos.has('aviao')) return alvo('moinho','Suba até a porta do moinho',PORTA_SUL)
    if (this.modo === 'aviao') {
      const q = this.tracas.find(t => t.estado==='pousa') ?? this.tracas.find(t => t.estado==='voa')
      return alvo('aviao',q ? 'Afaste as traças do trem' : 'Escolte o trem da raposa',q ?? this.trem.carros[0])
    }
    if (!this.feitos.has('praia') && this.mov.pos.z>MIRANTE.z-1) return alvo('mirante','Salte do mirante',MIRANTE)
    if (!this.feitos.has('pa')) return alvo('pa',this.mov.asa ? 'Plane até a praia' : 'Pegue a pá na praia',PA)
    if (!this.feitos.has('roda')) {
      if (!this.feitos.has('nascente')) return alvo('nascente','Comece um canal na nascente',NASCENTE)
      return alvo('concha','Leve a água até as conchas',CONCHAS.find((_,i) => this.conchas[i]<1))
    }
    return alvo('farol',this.feitos.has('farol') ? 'O farol da Enseada voltou a brilhar' : 'Acenda o farol na vigília',VIGILIA)
  }

  vaga() {
    for (let i=0; i<this.trem.entregues+2; i++) {
      const id = this.idTraca++, origem = TOCAS[id%TOCAS.length]
      this.tracas.push({ ...origem, id, rumo:0, estado:'voa', carro:1+id%3, t:0, origem, duracao:(6+i*1.6)*this.ritmo.chega })
    }
  }

  comboio(dt) {
    const t = this.trem
    let freios = 0
    for (const q of this.tracas) if (q.estado==='pousa') freios++
    t.para = freios>=3 ? this.ritmo.para : freios*this.ritmo.freio
    t.velocidade = 1-t.para
    t.s += dt*t.velocidade/30
    if (t.s>=1-1e-10) {
      t.s = max(0,t.s-1)
      this.emitir('entrega',{indice:t.entregues++})
      if (t.entregues===3) {
        this.tracas.length = this.rolhas.length = 0
        t.velocidade = 0; t.carros = carros(t.s)
        this.seguro = PORTA_NORTE; this.mov.colocar(PORTA_NORTE)
        this.marcar('cozinha')
        return
      }
      this.vaga()
    }
    t.carros = carros(t.s)
    for (let i=this.tracas.length-1; i>=0; i--) {
      const q = this.tracas[i], c = t.carros[q.carro]
      q.t += dt
      if (q.estado==='cai') {
        q.y += (2-14*q.t)*dt; q.rumo += 9*dt
        if (q.t>1.3 || q.y<.15) this.tracas.splice(i,1)
        continue
      }
      if (q.estado==='voa' && q.t>=q.duracao) {
        q.estado = 'pousa'; q.t = 0; this.emitir('pousou',{carro:q.carro})
      }
      const f = q.estado==='voa' ? suave(0,q.duracao,q.t) : 1, o = q.origem
      q.rumo = f===1 ? c.rumo : atan2(c.x-q.x,c.z-q.z)
      const onda = sin(PI*f)
      q.x = o.x+(c.x-o.x)*f + onda*2*sin(q.t*3) + (q.id%2 ? .46 : -.46)*cos(c.rumo)*f
      q.y = o.y+(c.y+1.6-o.y)*f + onda*(2+.45*cos(q.t*5))
      q.z = o.z+(c.z-o.z)*f + onda*2*cos(q.t*3) - (q.id%2 ? .46 : -.46)*sin(c.rumo)*f
    }
  }

  atirar(dt,e) {
    if (e.agir && this.recarga<=1e-8) {
      this.rolhas.push(mirar(this.aviao,e.mira,this.tracas,this.ritmo.mira))
      this.emitir('rolha'); this.recarga += .25
    }
    this.recarga = e.agir ? this.recarga-dt : max(0,this.recarga-dt)
    for (let i=this.rolhas.length-1; i>=0; i--) {
      const r = this.rolhas[i], q = r.alvo
      if (q && q.estado!=='cai') {
        const d = dist3(q,r) || 1
        r.dx = (q.x-r.x)/d; r.dy = (q.y-r.y)/d; r.dz = (q.z-r.z)/d
      }
      const passo = dt*54
      r.x += r.dx*passo; r.y += r.dy*passo; r.z += r.dz*passo; r.vida -= dt
      const bateu = this.tracas.find(t => t.estado!=='cai' && dist3(t,r)<1.15)
      if (bateu) {
        bateu.estado = 'cai'; bateu.t = 0
        this.emitir('traca',{indice:bateu.id})
      }
      if (bateu || r.vida<=0 || !dentro(r,sala)) this.rolhas.splice(i,1)
    }
  }

  voar(dt,e) {
    const n = Math.ceil(dt*120)
    for (let i=0; i<n; i++) {
      pilotar(this.aviao,e,dt/n)
      this.comboio(dt/n)
      if (this.feitos.has('cozinha')) return
      this.atirar(dt/n,e)
    }
    TORROES.forEach((p,i) => { if (dist3(this.aviao,p)<1.65) this.torroes.add(i) })
  }

  praia(dt,e,toque) {
    const m = this.mov, p = m.pos, c = this.canais
    if (p.z<PA.z+3 && m.noChao) this.marcar('praia')
    if (toque && this.juntoPa) this.marcar('pa')
    if (!this.feitos.has('pa')) return
    this.cavando = !!e.agir && m.noChao && c.dentro(p.x,p.z) && !this.feitos.has('roda')
    if (this.cavando) {
      if (dist(p,NASCENTE)<NASCENTE.r+1 || c.nivel(p.x,p.z)!=null) this.feitos.add('nascente')
      if (c.cavar(p.x,p.z,this.ritmo.pa,dt*this.ritmo.cava) && this.tempo>=this.ultimaCava+.19) {
        this.ultimaCava = this.tempo; this.emitir('cava')
      }
    }
    c.passo(dt)
    this.bordas.forEach((b,i) => {
      if (this.conchas[i]===1 || !b.some(k => c.agua[k]>.04)) return
      this.conchas[i] = min(1,this.conchas[i]+dt/2.5)
      if (this.conchas[i]===1) this.emitir('concha',{indice:i})
    })
    if (this.conchas.every(v => v===1)) this.marcar('roda')
    if (toque && this.juntoVigilia && !this.feitos.has('farol')) {
      this.marcar('farol'); this.fimEm = this.tempo+5
    }
  }

  passo(dt,e={},az=0) {
    dt = limitar(dt,0,.05)
    this.tempo += dt
    const toque = e.agir && !this.antesAgir, m = this.mov
    this.antesAgir = !!e.agir; this.mira = e.mira ?? null
    if (this.feitos.has('farol')) {
      this.farol = min(1,this.farol+dt*.75); this.facho += dt*this.farol*1.12
      if (this.tempo>=this.fimEm) { this.terminada = true; this.marcar('fim') }
    }
    if (this.terminada) return
    if (e.voltar || e.repor) this.voltar()
    if (this.retorno>0) {
      const antes = this.retorno
      this.retorno = max(0,antes-dt); this.cavando = false
      if (antes>.23 && this.retorno<=.23) {
        if (this.modo==='aviao') Object.assign(this.aviao,novoAviao())
        else m.colocar(this.seguro)
      }
      return
    }
    if (this.modo==='aviao') { this.voar(dt,e); return }
    const abrir = e.planar && (m.asa || m.podePlanar)
    const cavar = e.agir && this.feitos.has('pa') && !this.feitos.has('roda')
    m.passo(dt,{ ...e, saltar:abrir || e.saltar, correr:!cavar && e.correr },az)
    const p = m.pos
    if (p.y<MAR-.84) { this.voltar(); return }
    if (m.noChao) {
      CATAVENTOS.forEach((a,i) => {
        if (!this.cataventos.has(i) && dist(p,a)<1.35) { this.cataventos.add(i); this.emitir('catavento',{indice:i}) }
      })
      if (this.tempo>=this.proximo && !m.molhado && p.y>MAR+.6 && (this.feitos.has('cozinha') || p.z>MIRANTE.z)) {
        this.proximo = this.tempo+.5
        if ([[.4,0],[-.4,0],[0,.4],[0,-.4]].every(([x,z]) =>
          abs(m.piso(p.x+x,p.z+z)-p.y)<.28 && !m.bloqueado(p.x+x,p.z+z,p.y))) {
          this.seguro = {x:p.x,z:p.z,rumo:m.angulo}
        }
      }
    }
    if (!this.feitos.has('cozinha')) {
      if (toque && this.juntoPorta) { m.velocidade = m.vx = m.vz = 0; this.vaga(); this.marcar('aviao') }
      return
    }
    this.pas = min(1,this.pas+dt*.5); this.porta = min(1,this.porta+dt)
    this.noite = max(this.noite,suave(MIRANTE.z,PA.z,p.z))
    this.praia(dt,e,toque)
  }
}
