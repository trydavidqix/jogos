// A Minha Ilha: construir de cima e andar lá dentro. Junta as regras (regras.js), o chão e o corpo do menino. Sem Three.js.
import { Passo } from '../casa/jogo.js'
import { Ilha, COISAS, ANDAR } from './regras.js'
import { N, CELULA, TERRA, altura, cel, centro } from './relevo.js'
import { Recados } from './recados.js'
import { papeis, porta, vizinha } from './planta.js'
const { abs, hypot, max, min, floor, PI, sin, cos } = Math, F = 1.05
export const FERRAMENTAS = ['terra', 'casa', 'pintar', ...COISAS, 'apagar']
/** Raio de cada coisa para os pés: 0 atravessa-se. */
const GROSSO = { arvore: .34, palmeira: .26, flores: 0, horta: 0, banco: .5, lampiao: .2, banca: .85, barco: 0, fogueira: .5 }, ALTO = { arvore: 3, palmeira: 4, banco: .5, lampiao: 3, banca: 2.2, fogueira: .5 }

/** O chão tal como os pés o veem. */
class Chao {
  constructor(jogo) { this.jogo = jogo; this.plano = { inicio: { x: 0, z: 0 } } }
  rampa(x, z) { const c = cel(x, z), e = this.jogo.papel.escada.get(c); return e && this.naEscada(e, c, x, z) != null ? true : null }
  naEscada(e, c, x, z) { const p = centro(c), a = e.rumo * PI / 2, d = (x - p.x) * sin(a) + (z - p.z) * cos(a), u = (x - p.x) * cos(a) - (z - p.z) * sin(a); if (abs(u) > .8 || d < -1.2) return null; return TERRA + e.y + ANDAR * min(1, max(0, (d + 1) / 2.2)) }
  terra(x, z) { return altura(this.jogo.ilha, x, z) }
  piso(x, z, y = Infinity) {
    const { ilha, papel } = this.jogo, c = cel(x, z); let h = this.terra(x, z); if (h > y) h = null
    if (c < 0) return h
    const por = (v) => { if (v <= y && (h == null || v > h)) h = v }
    if (ilha.alto[c]) por(TERRA + ilha.alto[c] * ANDAR)
    const e = papel.escada.get(c); if (e) { const v = this.naEscada(e, c, x, z); if (v != null) por(v) }
    return h
  }
  agua(x, z, h) { return h == null || h >= 0 ? 0 : 1 + floor(-h / .025) }
  /** Paredes entre y0 e y1. Telhados inclinados não se pisam por baixo. */
  ocupado(x, z, y0, y1) {
    const { ilha, papel } = this.jogo, c = cel(x, z); if (c < 0) return true
    for (let r = -1; r < 4; r++) { // a casa da célula e as que passam da linha
      const v = r < 0 ? c : vizinha(c, r); if (v < 0 || !ilha.alto[v]) continue
      const p = centro(v), a = F + (r < 0 ? .15 : 0); if (abs(x - p.x) > a || abs(z - p.z) > a) continue
      const topo = TERRA + ilha.alto[v] * ANDAR; if (y0 < topo - .05 && y1 > TERRA - .3) return true
    }
    const s = papel.passagem.get(c); return !!s && y0 < TERRA + 2 * ANDAR && y1 > TERRA + 2.05 && y0 > TERRA + 1
  }
  solido(x, y, z) { return this.ocupado(x, z, y - .1, y + .1) }
}

export class JogoIlha {
  constructor({ semente } = {}) {
    this.semente = semente; this.efeitos = { tem: () => false }; this.volumes = []; this.ouvintes = new Set(); this.eventos = []; this.feitos = new Set(); this.terminada = false; this.ritmo = { avisa: 0 }; this.recados = new Recados(); this.tempo = 0
    this.chao = new Chao(this); this.novo(); this.mov = new Passo(this); this.modo = 'cima'; this.colocar()
  }
  novo() { this.ilha = new Ilha({ semente: this.semente }); this.lida = -1; this.lidaE = -2; this.esperas = new Map(); this.ferramenta = 'casa'; this.cor = 0; this.ler() }
  reiniciar() { this.eventos = []; this.feitos = new Set(); this.recados = new Recados(); this.modo = 'cima'; this.novo(); this.colocar(); this.emitir('inicio'); this.emitir('refez') }
  ouvir(fn) { this.ouvintes.add(fn); return () => this.ouvintes.delete(fn) }
  emitir(tipo, dados = {}) { const e = { tipo, ...dados }; this.eventos.push(e); for (const f of this.ouvintes) f(e) }
  marcar(id) { if (!this.feitos.has(id)) { this.feitos.add(id); this.emitir(id) } }
  /** Passa para o jogo o que as regras contaram e refaz obstáculos. */
  ler() {
    if (this.ilha.versao !== this.lida) {
      this.lida = this.ilha.versao; this.papel = papeis(this.ilha); this.volumes = []
      for (let c = 0; c < N * N; c++) { const n = COISAS[this.ilha.coisa[c] - 1]; if (!n || !GROSSO[n]) continue; const p = centro(c); this.volumes.push({ x: p.x, z: p.z, r: GROSSO[n], y0: 0, y1: TERRA + ALTO[n] }) }
    }
    if (this.lidaE !== this.lida) { // quem ainda não tem casa espera na praia da frente
      this.lidaE = this.lida; this.esperas = new Map(); const { ilha } = this, praias = []; for (let c = 0; c < N * N; c++) if (ilha.terra[c] && !ilha.alto[c] && !ilha.coisa[c]) { const p = centro(c); praias.push([p.z + p.x * .4 + (ilha.praia(c) ? 6 : 0), p]) } praias.sort((a, b) => b[0] - a[0])
      let i = 0; for (const v of ilha.vizinhos) if (v.chegou && v.casa < 0) { const p = praias[min(i++, praias.length - 1)]?.[1] ?? { x: 0, z: 0 }; this.esperas.set(v.id, { x: p.x, z: p.z, y: TERRA, rumo: .6 }) }
    }
    const l = [...this.ilha.eventos]; this.ilha.limpar(); for (const e of l) this.emitir(e.tipo, e)
  }
  /** Um gesto do jogador numa célula. */
  usar(c, ferramenta = this.ferramenta) {
    if (c < 0) return { ok: false, motivo: '' }
    const a = { tipo: COISAS.includes(ferramenta) ? 'coisa' : ferramenta, x: c % N, z: floor(c / N), cor: this.cor, qual: ferramenta }, r = this.ilha.fazer(a); this.ler(); return r
  }
  desfazer(frente = false) { const l = frente ? this.ilha.refazer() : this.ilha.desfazer(); this.ler(); if (l) this.emitir('desfez'); return l }
  get objetivo() {
    const v = this.ilha.vizinhos, a = this.recados.atual, p = this.mov.pos
    if (this.modo === 'pe') { const q = a ? v.find((x) => x.id === a.de) : null; return { id: a ? 'recado' : 'visitar', x: p.x, z: p.z, y: p.y, de: q?.id } }
    const semCasa = v.some((x) => x.chegou && x.casa < 0), triste = v.find((x) => x.chegou && !x.contente); return { id: semCasa ? 'casa' : triste ? 'pedidos' : 'livre', x: p.x, z: p.z, y: 0 }
  }
  /** Onde fica cada vizinho: ao lado da porta, em chão que se pisa. */
  lugar(v) {
    if (v.casa < 0) return this.esperas.get(v.id) ?? { x: 0, z: 0, y: TERRA, rumo: .6 }; const r = porta(this.ilha, v.casa), p = centro(v.casa), a = max(0, r) * PI / 2, u = .78, d = this.ilha.terra[v.casa] ? 1.5 : 1.24
    if (r < 0) return { x: p.x, z: p.z, y: TERRA + this.ilha.alto[v.casa] * ANDAR + (this.papel.raso.has(v.casa) ? 0 : 1.1), rumo: 0, teto: true }
    const x = p.x + sin(a) * d + cos(a) * u, z = p.z + cos(a) * d - sin(a) * u; return { x, z, y: this.ilha.terra[v.casa] ? max(.05, altura(this.ilha, x, z)) : TERRA + .02, rumo: a }
  }
  /** Um sítio seguro perto do meio da ilha, ou do ponto pedido. */
  colocar(perto = { x: 0, z: 0 }) {
    let m = null, n = Infinity; for (let c = 0; c < N * N; c++) { if (!this.ilha.terra[c] || this.ilha.alto[c]) continue; const p = centro(c); if (this.mov.bloqueado(p.x, p.z, this.chao.piso(p.x, p.z, 1.2) ?? 0)) continue; const d = hypot(p.x - perto.x, p.z - perto.z) - (this.ilha.praia(c) ? 0 : 1); if (d < n) { n = d; m = p } }
    m = { ...(m ?? perto), rumo: 0 }; this.seguro = { ...m, y: this.chao.piso(m.x, m.z, 1.2) ?? TERRA }; this.mov.colocar(this.seguro); return !!m
  }
  descer(perto) { const livre = Array.from({ length: N * N }, (_, c) => c).some((c) => this.ilha.terra[c] && !this.ilha.alto[c]); if (!livre) return false; this.modo = 'pe'; this.colocar(perto); this.emitir('desceu'); this.marcar('desceu1'); return true }
  subir() { this.modo = 'cima'; this.perto = null; this.emitir('subiu') }
  voltar() { this.mov.colocar(this.seguro); this.emitir('voltar') }
  passo(dt, e = {}, az = 0) {
    dt = max(0, min(dt, .05)); this.tempo += dt; if (this.modo !== 'pe') return; if (e.voltar) return this.voltar()
    const m = this.mov; m.passo(dt, e, az); const p = m.pos; if (m.noChao && !m.molhado && !m.bloqueado(p.x, p.z, p.y)) this.seguro = { ...p, rumo: m.angulo }
    if (p.y < -1.2) this.voltar()
    this.perto = null; let d0 = 1.7; for (const v of this.ilha.vizinhos) { if (!v.chegou) continue; const q = this.lugar(v), d = hypot(q.x - p.x, q.z - p.z); if (d < d0 && abs(q.y - p.y) < 1.2) { d0 = d; this.perto = v.id } }
    if (e.pescar && this.perto) { const v = this.ilha.vizinhos.find((x) => x.id === this.perto), r = v.casa < 0 ? { tipo: 'pedido', texto: `Ainda não achei a minha casa. ${(v.pedidos.find((p) => !p.certo) ?? v.pedidos[0]).texto}` } : this.recados.falar(this.ilha, this.perto); this.emitir('falou', { quem: this.perto, texto: r.texto, fala: r.tipo }); if (r.tipo === 'entregou') this.emitir('entregou') }
  }
  estado() { return { ilha: this.ilha.estado(), recados: this.recados.estado(), cor: this.cor } }
  repor(d) { if (!d?.ilha || !this.ilha.repor(d.ilha)) return false; this.recados.repor(d.recados); this.cor = Number.isInteger(d.cor) && d.cor >= 0 && d.cor < 6 ? d.cor : 0; this.ilha.limpar(); this.lida = -1; this.ler(); this.colocar(); this.eventos.length = 0; return true }
}
export { N, CELULA }
