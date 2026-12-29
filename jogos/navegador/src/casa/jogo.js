// A casa do Porto das Velas: andar, apanhar, pescar, cozinhar, guardar e dormir. Sem Three.js.
import { A_PE, Movimento } from '../heroi/controlo.js'
import { Pesca } from '../sistemas/pesca.js'
import { CORPO, DEGRAU, FUNDO } from './plano.js'
import { COMIDA, Efeitos, ITENS, receita, receitasDe, sortear } from './regras.js'

const { abs, atan2, cos, exp, hypot, max, min, sin } = Math
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z), alturaPulo = 1.16, FOLGA = .17

export class Passo extends Movimento {
  constructor(jogo) { super({ raio: Infinity, altura: alturaPulo }); this.jogo = jogo; this.colocar(jogo.chao.plano.inicio) }
  colocar(p) {
    const y = p.y ?? this.jogo.chao.piso(p.x, p.z) ?? 0
    Object.assign(this.fisica, { x: p.x, y, z: p.z }); Object.assign(this.pos, this.fisica); Object.assign(this.publicada, this.pos)
    this.angulo = p.rumo ?? 0; this.acumulador = this.saltoPendente = this.impacto = this.acelera = this.velocidade = this.vx = this.vy = this.vz = this.tempoAceno = this.fundo = 0
    this.coyote = .12; this.noChao = true; this.fracaoSalto = 1; this.derrapa = this.molhado = false; this.estado = 'parado'; this.base = y; this.livre = null
  }
  /** Altura onde a sola assenta: chão, móveis e, dentro de água, um pouco mais fundo. */
  piso(x, z, y = Infinity) {
    let h = this.jogo.chao.piso(x, z, y + DEGRAU)
    for (const c of this.jogo.volumes) if (c.y1 <= y + DEGRAU && (h == null || c.y1 > h) && fora(c, x, z) < .1) h = c.y1
    return h == null ? null : h - .045 * min(8, this.jogo.chao.agua(x, z, h))
  }
  bloqueado(x, z, y = 0) {
    const { chao, volumes } = this.jogo
    const h = this.piso(x, z, y); if (h == null || chao.agua(x, z, h) > FUNDO) return true
    if (chao.rampa(x, z) == null) for (const [a, b] of [[FOLGA, 0], [-FOLGA, 0], [0, FOLGA], [0, -FOLGA]]) if (chao.rampa(x + a, z + b) == null && chao.ocupado(x + a, z + b, y + DEGRAU + .1, y + CORPO)) return true
    for (const c of volumes) if (y < c.y1 - .03 && y + CORPO > c.y0 && fora(c, x, z) < FOLGA) return true
    return false
  }
  passo(dt, e, az) {
    if (this.noChao) this.limiteAereo = this.jogo.efeitos.tem('vento') ? (e.correr ? 6.2 : 2.3) : (e.correr ? 4.2 : 1.7)
    super.passo(dt, e, az)
    if (this.bloqueado(this.pos.x, this.pos.z, this.pos.y)) Object.assign(this.pos, this.fisica)
    Object.assign(this.publicada, this.pos)
  }
  iniciarSalto() { super.iniciarSalto(); this.tempoMinimo = .13; this.limiteCorte = this.altura > 1.5 ? 4.6 : 2.9; this.jogo.emitir('salto') }
  atualizarSalto(dt) {
    const p = this.fisica, base = this.noChao ? p.y : this.piso(p.x, p.z, p.y - DEGRAU + .0001) ?? this.base
    p.y -= base; this.apice = max(0, this.apice - base); super.atualizarSalto(dt); this.apice += base; p.y += base; if (this.noChao) this.base = p.y
    if (this.jogo.efeitos.tem('pluma') && this.vy < -1.7) this.vy = -1.7
    if (this.vy > 0 && this.jogo.chao.rampa(p.x, p.z) == null && this.jogo.chao.ocupado(p.x, p.z, p.y + CORPO, p.y + CORPO + .1)) this.vy = 0
  }
  mover(dt, alvo, direcao) {
    const p = this.fisica, { x, y, z } = p; this.fundo = this.noChao ? this.jogo.chao.agua(x, z, y) : 0; this.molhado = this.fundo > 1
    super.mover(dt, this.molhado ? alvo * .6 : alvo, direcao)
    // a andar para na borda do deck; para descer dali, salta-se
    const cabe = (a, b) => { const h = this.piso(a, b, y); return h != null && !(!this.noChao && h > y + .02) && !(this.noChao && h < y - .9 && this.jogo.chao.rampa(a, b) == null) && !this.bloqueado(a, b, this.noChao ? max(h, y - .05) : y) }
    if (cabe(p.x, p.z)) this.livre = { x: p.x, z: p.z }
    else if (!cabe(x, z)) {
      // Na descida, uma coluna do deque pode ficar ao lado da sola.
      // Permitir sair da quina, sem avançar sobre o fundo.
      if (this.livre && cabe(this.livre.x, this.livre.z)) {
        p.x = this.livre.x; p.z = this.livre.z; this.vx = this.vz = this.velocidade = 0
      } else if (this.jogo.chao.agua(p.x, p.z, y) > FUNDO || this.piso(p.x,p.z,y) > y + DEGRAU) {
        p.x = x; p.z = z
      }
    }
    else {
      const dx = p.x - x, dz = p.z - z
      if (abs(dx) >= abs(dz) ? cabe(x + dx, z) : !cabe(x, z + dz) && cabe(x + dx, z)) p.z = z; else if (cabe(x, z + dz)) p.x = x; else { p.x = x; p.z = z }
      this.vx = (p.x - x) / dt; this.vz = (p.z - z) / dt; this.velocidade = hypot(this.vx, this.vz)
    }
    const h = this.piso(p.x, p.z, p.y) ?? this.base
    if (this.noChao && p.y - h > .5) { this.noChao = false; this.coyote = .12 }
    // as colunas do chão têm degraus de poucos centímetros: a sola segue-os com suavidade
    else if (this.noChao) { p.y += (h - p.y) * (1 - exp(-dt * 22)); this.vy = 0; this.base = p.y }
    else if (p.y <= h && this.vy <= 0) { this.impacto = -this.vy; this.noChao = true; p.y = this.base = h; this.vy = 0; this.fracaoSalto = 1 }
  }
}
function fora(c, x, z) { if (c.r != null) return hypot(x - c.x, z - c.z) - c.r; const a = max(c.x0 - x, x - c.x1), b = max(c.z0 - z, z - c.z1); return hypot(max(0, a), max(0, b)) + min(0, max(a, b)) }

const textos = { lagostas: 'Quem está à mesa lá atrás?', juntar: 'O que falta para o prato?', cozinhar: 'Experimente na panela', bau: 'Guarde alguma coisa no baú', cama: 'A cama está pronta', fim: 'A casa é sua' }
const ESCADAS = { frente: { x: 2.4, y: .8, z: -10.6 }, tras: { x: 5.9, y: 1.2, z: 12.2 } }
export const PARTES = ['lagostas', 'cozinhar', 'bau', 'cama']

export class JogoCasa {
  /** pontos: {bau, cama, bancada, fogao}; volumes: móveis {x0,x1,z0,z1,y0,y1} ou {x,z,r,y0,y1}. */
  constructor({ chao, mochila, pontos, volumes = [], cana = null }) {
    Object.assign(this, { chao, mochila, pontos, volumes, cana }); this.ilha = chao.plano.id; this.receitas = this.ilha === 'porto' ? RECEITAS_ORDEM : receitasDe(this.ilha)
    this.textos = chao.casa ? { ...textos, lagostas: chao.casa.pergunta, bau: 'O baú é o mesmo em todas as casas' } : textos
    // o que os sons perguntam: que chão se pisa e se se está debaixo de teto
    this.casa = { id: this.ilha, piso: (p) => { const t = chao.terra(p.x, p.z); return t != null && p.y < t + .15 ? chao.casa.chaoTipo : 'madeira' }, dentro: () => false }
    this.ouvintes = new Set(); this.ritmo = { apanha: .8, morde: 0 }; this.efeitos = new Efeitos(); this.pesca = new Pesca(); this.mov = new Passo(this); this.reiniciar()
  }
  /** Começar de novo nunca tira o que está guardado: só refaz a visita. */
  reiniciar() {
    this.eventos = []; this.feitos = new Set(); this.terminada = false; this.tempo = this.margem = this.aviso = 0; this.perto = null; this.efeitos.ativos.clear(); if (this.cana) this.pesca.largar(this.cana); this.pesca.fase = null; this.forca = 0
    const { inicio } = this.chao.plano; this.lados = new Set(); this.semear(); this.mov.colocar(inicio); this.seguro = { ...inicio, y: this.mov.pos.y }; this.emitir('inicio')
  }
  get lugares() { return this.chao.plano.lugares ??= espalhar(this) }
  semear(ja = []) { this.itens = sortear(this.lugares, this.mochila.visitas, this.ilha).map((p) => ({ ...p, x0: p.x, y0: p.y, z0: p.z, levado: ja.includes(p.i) })) }
  ouvir(fn) { this.ouvintes.add(fn); return () => this.ouvintes.delete(fn) }
  emitir(tipo, dados = {}) { const e = { tipo, ...dados }; this.eventos.push(e); for (const f of this.ouvintes) f(e) }
  marcar(id) { if (!this.feitos.has(id)) { this.feitos.add(id); this.emitir(id) } }
  voltar(pedido = false) { this.largar(); this.mov.colocar(this.seguro); this.emitir('voltar', pedido ? { pedido } : {}) }
  largar() { if (this.pesca.fase && this.cana) this.pesca.largar(this.cana); this.forca = 0 }
  get modo() { return this.pesca.fase ? 'pesca' : this.mov.molhado ? 'agua' : 'pe' }
  /** Prato que as lagostas querem agora. */
  get pedido() { return this.feitos.has('lagostas') ? this.receitas.find((r) => !this.mochila.receitas.includes(r.id)) ?? null : null }
  /** O que falta e já se sabe: os ingredientes da pista e a lenha. O resto é para descobrir. */
  get falta() { const r = this.pedido; return r ? [...r.pista, 'madeira'].filter((t) => this.mochila.tem(t) < 1) : [] }
  get objetivo() {
    const f = this.feitos, { fogao, bau, cama } = this.pontos; let id = 'fim', a = fogao
    if (!f.has('lagostas')) id = 'lagostas'
    else if (f.has('cozinhar') && !f.has('bau')) { id = 'bau'; a = bau } else if (f.has('cozinhar') && !f.has('cama')) { id = 'cama'; a = cama }
    else if (this.pedido) {
      id = 'cozinhar'; const p = this.mov.pos, l = this.falta
      // sem comida que chegue, mostra a mais próxima, seja qual for: a escolha é de quem joga
      const pouca = COMIDA.reduce((n, t) => n + min(1, this.mochila.tem(t)), 0) < this.pedido.com.length, serve = l.length ? l : COMIDA
      if (l.length || pouca) { id = 'juntar'; const v = this.itens.filter((i) => !i.levado && serve.includes(i.tipo) && (l.length || !this.mochila.tem(i.tipo))).sort((x, y) => dist(x, p) - dist(y, p)); a = v[0] ?? (l.includes('peixe') && this.ilha === 'porto' ? { x: 2, y: .9, z: -14 } : fogao) }
    }
    // a seta leva primeiro à escada certa, em vez de apontar através da casa
    const p = this.mov.pos, zona = (q) => q.y < 2.6 ? '' : q.z > 3 ? 'tras' : 'frente', la = zona(a); if (this.ilha === 'porto' && la && la !== zona(p)) a = ESCADAS[la]
    return { id, texto: this.textos[id], x: a.x, y: a.y ?? 0, z: a.z }
  }
  /** Água à frente onde a boia pode cair. */
  aguaAFrente() {
    const { pos: p, angulo: a } = this.mov
    for (const d of [2.3, 2.8, 1.9, 3.3]) { const x = p.x + sin(a) * d, z = p.z + cos(a) * d, y = this.chao.piso(x, z, p.y + .5); if (y != null && y > .1 && this.chao.agua(x, z, y) > 2) return { d, y } }
    return null
  }
  cozinhou(r) { if (!r.ok) { this.emitir('mistura', r); return } this.efeitos.comer(r.receita); this.emitir('prato', r); this.marcar('cozinhar'); if (r.nova && this.receitas.includes(r.receita) && this.receitas.every((q) => this.mochila.receitas.includes(q.id))) this.emitir('fim') }
  guardou() { this.marcar('bau') }
  dormir() { this.largar(); this.mochila.dormir(); this.efeitos.ativos.clear(); this.semear(); const c = this.pontos.cama; this.seguro = { x: c.x, y: c.y, z: c.z, rumo: (c.rumo ?? 0) + Math.PI }; this.mov.colocar(this.seguro); this.emitir('dormiu'); this.marcar('cama') }
  passo(dt, e = {}, az = 0) {
    if (e.voltar || e.repor) { this.voltar(true); return }
    dt = max(0, min(dt, .05)); this.tempo += dt; const m = this.mov, ef = this.efeitos; ef.passo(dt)
    m.correr = ef.tem('vento') ? A_PE.correr * 1.35 : A_PE.correr; m.andar = ef.tem('vento') ? A_PE.andar * 1.35 : A_PE.andar; m.altura = ef.tem('mola') ? 2.3 : alturaPulo
    if (this.pesca.fase) {
      if (e.x || e.z || e.saltar) this.largar(); else e = { ...e, x: 0, z: 0 }
      if (e.pescar && this.pesca.puxar(this.cana) === 'fuga') this.emitir('fugiu')
      const antes = this.pesca.fase, r = this.pesca.passo(dt, this.cana, m.angulo, this.boia.d, this.boia.y); this.forca = r.forca
      if (antes === 'lancar' && this.pesca.fase === 'esperar') this.pesca.morde += this.ritmo.morde
      if (r.evento === 'mordida') this.emitir('mordida')
      if (r.xp) { this.mochila.apanhar('peixe'); if (r.xp > 20) this.mochila.apanhar('concha'); this.emitir('pescou', { bonus: r.xp > 20 }) }
    } else if (e.pescar && m.noChao) this.agir()
    m.passo(dt, e, az); const p = m.pos
    if (m.noChao && !m.molhado && this.tempo > this.margem) { this.margem = this.tempo + .3; if (!m.bloqueado(p.x, p.z, p.y)) this.seguro = { ...p, rumo: m.angulo } }
    // apanhar: basta passar perto; com o assado as coisas vêm ter com o menino
    const ima = ef.tem('ima') ? 4.5 : 0; this.aviso = max(0, this.aviso - dt)
    for (const i of this.itens) {
      if (i.levado) continue
      const d = hypot(i.x - p.x, i.z - p.z), dy = abs(i.y - p.y)
      if (d < this.ritmo.apanha && dy < 1.1) { if (this.mochila.apanhar(i.tipo)) { i.levado = true; this.emitir('item', { item: i.tipo, x: i.x, y: i.y, z: i.z }) } else if (!this.aviso) { this.aviso = 3; this.emitir('cheia') } }
      else if (d < ima && dy < 1.6 && (this.mochila.livre || ITENS[i.tipo].recurso)) { const k = 1 - exp(-dt * 3.5); i.x += (p.x - i.x) * k; i.y += (p.y - i.y) * k; i.z += (p.z - i.z) * k }
    }
    this.perto = null; let menor = 1.15; for (const [n, q] of Object.entries(this.pontos)) { if (n === 'porta') continue; const d = dist(p, q); if (d < menor && abs(q.y - p.y) < .9) { menor = d; this.perto = n } }
    if (!this.perto && m.noChao && !this.pesca.fase && m.velocidade < .3 && this.cana && this.aguaAFrente()) this.perto = 'agua'
    if (this.perto === 'fogao') this.marcar('lagostas')
    if (this.lados.size < 4 && hypot(p.x - 2.5, p.z - 2.5) > 3) this.lados.add((p.x > 2.5 ? 1 : 0) + (p.z > 2.5 ? 2 : 0))
  }
  agir() {
    if (this.perto === 'agua') { this.boia = this.aguaAFrente(); if (this.boia) { this.pesca.lancar(this.cana); this.emitir('lancou') } return }
    if (this.perto === 'cama') this.dormir(); else if (this.perto) this.emitir('abrir', { ecra: { bau: 'bau', bancada: 'bancada', fogao: 'cozinha' }[this.perto] })
  }
}
// Do prato mais fácil de adivinhar ao que pede mais voltas.
const RECEITAS_ORDEM = ['salada', 'espetinho', 'suco', 'assado', 'bolo', 'moqueca'].map(receita)

/** Lugares dos itens nas ilhas: só onde se chega a andar ou com um salto, bem espalhados. Sempre os mesmos. */
export function espalhar({ mov, chao, pontos }, quantos = 24) {
  const { inicio } = chao.plano, P = .36, casas = new Map(), de = { i: 0, j: 0, y: mov.piso(inicio.x, inicio.z) ?? 0 }, fila = [de]; casas.set('0,0', de)
  for (const q of fila) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i = q.i + a, j = q.j + b, k = i + ',' + j; if (casas.has(k)) continue
    const x = inicio.x + i * P, z = inicio.z + j * P, y = mov.piso(x, z, q.y + .4); if (y == null || y < q.y - 2.2 || chao.agua(x, z, y) > 2 || mov.bloqueado(x, z, y)) continue
    const c = { i, j, x, y, z }; casas.set(k, c); fila.push(c)
  }
  const livre = fila.filter((c) => c.x != null && Object.values(pontos).every((p) => dist(p, c) > 1.3)), escolhidos = [], perto = livre.map((c) => dist(c, inicio) * .8)
  while (escolhidos.length < quantos && livre.length) {
    let k = 0; for (let n = 1; n < livre.length; n++) if (perto[n] > perto[k]) k = n
    if (perto[k] < 1.2) break
    const c = livre[k]; escolhidos.push({ x: c.x, y: c.y, z: c.z }); livre.forEach((o, n) => { perto[n] = min(perto[n], hypot(o.x - c.x, o.z - c.z, (o.y - c.y) * 1.6)) })
  }
  return escolhidos
}
