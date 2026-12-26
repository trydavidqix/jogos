import { Movimento } from '../heroi/controlo.js'
import { Guia } from '../conforto/guia.js'
import { LUGARES, ZONAS, abrir, agua, bloqueia, distanciaLago, noVale, piso } from './plano.js'
import { Montada, deslizar } from './regras.js'

const { abs, sin, cos, hypot, PI, max, min } = Math
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
const tipos = [...new Set(LUGARES.petiscos.map(p => p.tipo))]
const cabe = (x, z) => !bloqueia(x, z, .28)
const pertoDe = (p, a, r) => ({ x: p.x + sin(a) * r, z: p.z + cos(a) * r })
const margem = (p, raio) => pertoDe(ZONAS.mar, Math.atan2(p.x - ZONAS.mar.x, p.z - ZONAS.mar.z), ZONAS.mar.raio + raio)
const finito = n => Number.isFinite(n) ? n : 0
const ponto = p => [p?.x, p?.y, p?.z, p?.rumo].every(Number.isFinite) && abs(p.rumo) < 1e5
const lista = (a, ok) => Array.isArray(a) && a.every(ok) && new Set(a).size === a.length

class Menino extends Movimento {
  constructor() { super({ raio: Infinity, andar: 1.7, correr: 4.2, altura: 1.16 }) }
  piso(x, z) { return piso(x, z) }
  bloqueado(x, z) { return !this.livre(x, z) }
  livre(x, z) { return cabe(x, z) && !this.outros?.(x, z, .28, this.fisica) }
  colocar({ x, z, rumo = PI }) {
    const { outros } = this
    Object.assign(this, new Menino(), { outros })
    this.angulo = rumo
    for (const p of [this.pos, this.fisica, this.publicada]) Object.assign(p, { x, z, y: piso(x, z) })
  }
  atualizarSalto(dt) {
    const p = this.fisica, base = piso(p.x, p.z)
    p.y -= base
    super.atualizarSalto(dt)
    p.y += base
  }
  mover(dt, alvo, direcao) {
    const p = this.fisica, { x, z } = p
    super.mover(dt, alvo, direcao)
    if (!this.livre(p.x, p.z)) {
      const destino = { ...p }
      p.x = x; p.z = z
      deslizar(p, destino.x, destino.z, (a, b) => cabe(a, b) && !this.outros?.(a, b, .28, { x, z }), .2801)
      this.vx = (p.x - x) / dt; this.vz = (p.z - z) / dt
      this.velocidade = hypot(this.vx, this.vz)
    }
    const h = piso(p.x, p.z)
    if (this.noChao || p.y <= h) { p.y = h; this.noChao = true; this.vy = 0 }
  }
}

export const AJUDA = [null, 1.6, 1.3, 1, .9, .8].map(k => k && ({ apanha: 1.2 * k, alcance: 4 * k, calma: 2 * k }))
// new JogoMontarias(BICHOS). F = pescar, Q = chamar. petisco é o tipo escolhido no painel.
// posicoes[id] é o ponto atual do bicho, inclusive quando montado. perto é o bicho ou null.
export class JogoMontarias {
  constructor(bichos) {
    this.bichos = bichos
    this.porId = new Map(bichos.map(b => [b.id, b]))
    this.mov = new Menino()
    // Ninguém atravessa um bicho: só se pode ir para mais longe dele. Montado, também se desvia dos outros.
    this.outros = (x, z, raio, de) => this.bichos.some(b => {
      const p = this.posicoes[b.id], perto = b.raio * .6 + raio
      if (b === this.montada?.bicho || abs(p.x - x) > perto || abs(p.z - z) > perto) return false
      const d = hypot(p.x - x, p.z - z)
      return d < perto && d < hypot(p.x - de.x, p.z - de.z)
    })
    this.mov.outros = this.outros
    this.ritmo = AJUDA[3]
    this.reiniciar()
  }
  reiniciar() {
    this.amigos = new Set()
    this.provas = new Set()
    abrir(this.provas)
    this.petiscos = Object.fromEntries(tipos.map(t => [t, 0]))
    this.posicoes = {}
    for (const b of this.bichos) this.posicoes[b.id] = new Montada(b).pos
    this.embalo = this.terminada = false
    this.ultimo = this.montada = this.coleta = null
    this.eventos = []
    this.mov.colocar(LUGARES.inicio)
    this.seguro = { ...this.mov.pos, rumo: PI }
    this.emitir('inicio')
  }
  get feitos() { return this.provas }
  get modo() { return this.montada?.bicho.meio ?? 'pe' }
  get album() { return this.bichos.map(b => ({ ...b, amigo: this.amigos.has(b.id) })) }
  get perto() {
    if (this.montada) return null
    let melhor = null, menor = Infinity
    for (const b of this.bichos) {
      const d = dist(this.mov.pos, this.posicoes[b.id])
      if (d < menor && d <= (b.meio === 'mar' ? max(5, b.raio + 2) : b.raio + 1.7)) {
        melhor = b; menor = d
      }
    }
    return melhor
  }
  get objetivo() {
    const prova = LUGARES.provas.find(p => !this.provas.has(p.id))
    if (!prova) return { ...LUGARES.inicio, id: 'fim', texto: 'O vale é seu!' }
    if (this.montada) return LUGARES.provas.find(p => !this.provas.has(p.id) && p.dons.includes(this.montada.bicho.dom)) ?? prova
    const opcoes = this.bichos.filter(b => prova.dons.includes(b.dom))
    const b = this.perto ?? opcoes.find(b => this.amigos.has(b.id)) ?? opcoes[0]
    if (!b) return prova
    const amigo = this.amigos.has(b.id)
    if (!amigo && !this.petiscos[b.gosta]) {
      const d = p => dist(this.mov.pos, p)
      const alvo = LUGARES.petiscos.filter(p => p.tipo === b.gosta).sort((a, b) => d(a) - d(b))[0]
      return { ...alvo, id: 'petisco', texto: 'Busque um petisco' }
    }
    return { ...this.posicoes[b.id], id: amigo ? 'montar' : 'amigo', texto: amigo ? 'F • Montar' : b === this.perto ? 'O que tem no ninho dele?' : 'Vá devagar até o ninho' }
  }
  emitir(tipo, dados = {}) { this.eventos.push({ tipo, ...dados }) }
  pista(texto) { this.emitir('pista', { texto }) }

  chamar() {
    const b = this.porId.get(this.ultimo)
    if (!b) return this.pista('Faça amizade primeiro!')
    const p = this.mov.pos
    let q
    if (b.meio === 'mar') q = margem(p, -max(1, b.raio + .1))
    else for (let i = 0; i < 12; i++) {
      const a = pertoDe(p, this.mov.angulo + i * PI / 6, b.raio + .7)
      if (!bloqueia(a.x, a.z, b.raio)) { q = a; break }
    }
    if (!q) return this.pista('Vamos a um lugar mais aberto?')
    Object.assign(this.posicoes[b.id], q, { y: b.meio === 'mar' ? agua : piso(q.x, q.z) })
    this.emitir('chamar', { id: b.id, ...q })
  }
  visitar(b, petisco) {
    if (!this.amigos.has(b.id)) {
      if (this.mov.velocidade > this.ritmo.calma) return this.pista('Chegue mais devagar.')
      if (!petisco) return this.emitir('oferta', { id: b.id })
      if (b.gosta !== petisco) return this.pista('Olhe o desenho do ninho.')
      if (!this.petiscos[petisco]) return this.pista('Pegue esse petisco primeiro.')
      this.petiscos[petisco]--
      this.amigos.add(b.id)
      this.ultimo = b.id
      return this.emitir('amigo', { id: b.id })
    }
    const m = this.montada = new Montada(b)
    m.pos = this.posicoes[b.id]
    m.outros = this.outros
    m.angulo = this.mov.angulo
    this.ultimo = b.id
    this.emitir('montar', { id: b.id })
  }
  descer() {
    const m = this.montada, b = m.bicho
    if (!m.noChao && !m.mar) return this.pista('Pouse antes de descer.')
    if (m.mar && (m.pos.y < agua - .2 || distanciaLago(m.pos.x, m.pos.z) < -max(4, b.raio + 1.5)))
      return this.pista('Suba e chegue à margem.')
    for (let i = 0; i < 12; i++) {
      const q = m.mar ? margem(m.pos, .65) : pertoDe(m.pos, m.angulo + PI / 2 + i * PI / 6, b.raio + .6)
      if (!cabe(q.x, q.z)) continue
      if (m.mar) m.pos.y = agua
      this.mov.colocar({ ...q, rumo: m.angulo })
      this.montada = null
      this.embalo = false
      return this.emitir('descer', { id: b.id })
    }
    this.pista('Aqui não tem espaço. Tente mais adiante.')
  }

  provar(m, e) {
    const dom = m.bicho.dom, p = m.pos
    for (const a of LUGARES.provas) {
      if (this.provas.has(a.id)) continue
      if (a.id === 'fenda') {
        // É preciso cruzar o vão. Só apertar o botão junto à placa não conta.
        if (e.dom && dist(p, a) < 6 && !a.dons.includes(dom)) return this.pista('Quem salta longe ou voa?')
        if (p.z >= a.z - 1 && abs(p.x - a.x) < 7) this.embalo = true
        if (abs(p.x - a.x) > 10 || !(m.voando || m.salto?.longo)) this.embalo = false
        if (!this.embalo || p.z > LUGARES.fenda.z - LUGARES.fenda.vao / 2 || !a.dons.includes(dom)) continue
      } else {
        const alcance = dom === 'arco' || dom === 'fogo' ? 14 : dom === 'canto' ? 12 : this.ritmo.alcance + m.bicho.raio
        if (!e.dom || dist(a, p) > alcance) continue
        if (!a.dons.includes(dom)) return this.pista(a.texto)
        if (dom === 'mergulho' && p.y > agua - 5) return this.pista('A porta fica lá no fundo.')
        if (m.voando && p.y > piso(a.x, a.z) + 10) return this.pista('Voe mais baixo.')
      }
      this.provas.add(a.id)
      this.emitir('prova', { id: a.id, dom })
      if (this.provas.size === LUGARES.provas.length) this.emitir('fim')
    }
  }

  passo(dt, e = {}, az = 0) {
    this.eventos.length = 0
    abrir(this.provas)
    dt = min(.05, max(0, finito(dt)))
    const f = e.pescar || e.agir
    if (this.montada) {
      if (f) this.descer()
    } else {
      this.mov.passo(dt, { ...e, x: finito(e.x), z: finito(e.z) }, finito(az))
      if (this.mov.noChao) {
        const item = LUGARES.petiscos.find(p => dist(p, this.mov.pos) <= this.ritmo.apanha)
        if (item && item !== this.coleta && this.petiscos[item.tipo] < this.bichos.length) {
          this.petiscos[item.tipo]++
          this.emitir('petisco', { x: item.x, z: item.z, item: item.tipo })
        }
        this.coleta = item
        if (e.chamar) this.chamar()
        else if (f || e.petisco) {
          const b = this.perto
          if (b && (f || !this.amigos.has(b.id))) this.visitar(b, e.petisco)
        }
      }
    }
    const m = this.montada
    if (m) {
      m.passo(dt, e, az)
      this.provar(m, e)
      Object.assign(this.mov.pos, m.pos)
      this.mov.angulo = m.angulo
      this.mov.noChao = m.noChao || (m.mar && m.pos.y === agua)
      this.mov.velocidade = m.velocidade
    } else if (this.mov.noChao) this.seguro = { ...this.mov.pos, rumo: this.mov.angulo }
  }

  // O guia guarda pos no último chão seguro. Um salto interrompido volta à decolagem.
  estado() {
    const m = this.montada, locais = {}
    for (const id of this.amigos) {
      const { x, y, z } = (id === m?.bicho.id && m.salto) || this.posicoes[id]
      locais[id] = { x, y, z }
    }
    return {
      pos: { ...this.seguro }, amigos: [...this.amigos], provas: [...this.provas], petiscos: { ...this.petiscos },
      locais, ultimo: this.ultimo, montado: m?.bicho.id ?? null, rumo: m?.angulo ?? 0, voo: !!m?.voando,
    }
  }
  repor(d) {
    const p = d?.pos
    if (Array.isArray(d?.provas)) abrir(new Set(d.provas))
    if (!ponto(p) || !cabe(p.x, p.z) || abs(piso(p.x, p.z) - p.y) > .3) return false
    if (!lista(d.amigos, id => this.porId.has(id)) || !lista(d.provas, id => LUGARES.provas.some(a => a.id === id))) return false
    if (!tipos.every(t => Number.isInteger(d.petiscos?.[t]) && d.petiscos[t] >= 0 && d.petiscos[t] <= this.bichos.length)) return false
    if (d.ultimo !== null && !d.amigos.includes(d.ultimo)) return false
    if (d.montado !== null && (!d.montado || d.montado !== d.ultimo)) return false
    if (!Number.isFinite(d.rumo) || abs(d.rumo) > 1e5 || typeof d.voo !== 'boolean') return false
    if (d.voo && this.porId.get(d.montado)?.meio !== 'ar') return false
    for (const id of d.amigos) {
      const { x, y, z } = d.locais?.[id] ?? {}, b = this.porId.get(id)
      if (![x, y, z].every(Number.isFinite) || !noVale(x, z, b.raio)) return false
      if (b.meio === 'mar') {
        if (distanciaLago(x, z) > -b.raio || y < piso(x, z) + .4 || y > agua || (id !== d.montado && y < agua - .2)) return false
      } else if (d.voo && id === d.montado) {
        if (y < max(agua, piso(x, z)) || y > 58) return false
      } else if (bloqueia(x, z, b.raio) || y !== piso(x, z)) return false
    }
    this.reiniciar()
    this.eventos.length = 0
    this.mov.colocar(p)
    this.seguro = { ...p }
    this.amigos = new Set(d.amigos)
    this.provas = new Set(d.provas)
    for (const t of tipos) this.petiscos[t] = d.petiscos[t]
    for (const id of d.amigos) Object.assign(this.posicoes[id], d.locais[id])
    this.ultimo = d.ultimo
    this.coleta = LUGARES.petiscos.find(a => dist(a, p) <= this.ritmo.apanha)
    if (d.montado) {
      this.visitar(this.porId.get(d.montado))
      this.montada.angulo = d.rumo
      this.montada.voando = d.voo
      this.passo(0)
    }
    return true
  }
}

export const SAVE = 'montarias-v1'
const provas = LUGARES.provas
const fase = {
  save: SAVE, titulo: 'Vale das Montarias', ajudas: AJUDA,
  desenhos: ['folha', 'raposa', 'arco'], passoDe: id => id === 'petisco' ? 0 : id === 'amigo' ? 1 : 2,
  achados: [
    ['Primeira amizade', 'O que ele come?', 'folha', 'cristal', j => j.amigos.size > 0],
    ...provas.map(a => [a.texto, 'Que dom combina com isso?', 'arco', 'cristal', j => j.provas.has(a.id)]),
    ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
  ],
  direcoes: { petisco: 'Passe por cima do petisco', amigo: 'F • Oferecer', montar: 'F • Montar', ...Object.fromEntries(provas.map(a => [a.id, a.texto])) },
  pistas: { amigo: 'O que tem no ninho?', petisco: 'Onde está o lanche?' },
  elogios: { amigo: 'Ele confiou em você!', prova: 'Você escolheu o dom certo!', fim: 'Seis provas, seis conquistas!' },
  fecha: { prova: 90 }, desafio: j => !!j.montada, errou: (_, j) => j.eventos.some(e => e.tipo === 'pista'),
  quieto: j => !j.montada?.salto && (j.mov.noChao || j.montada?.mar),
  estado: j => j.estado(), repor: (j, d) => j.repor(d),
}
export class Passeio extends Guia { constructor(jogo, p) { super(jogo, p, fase) } }
