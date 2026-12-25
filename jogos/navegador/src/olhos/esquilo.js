// Regras do esquilo na Floresta dos Antigos. Sem Three.js nem DOM.
// Cinco bolotas nos galhos, para esconder em montinhos junto de marcos, sem o gaio ver. Depois as folhas caem e é preciso lembrar.
import { Olhos, sin, cos, min, max, hypot, atan2, PI, giro, baralhar } from './base.js'
import { Trepador } from './corpo.js'

export const CENTRO = { x: 0, z: -143 }, RAIO = 17.5
const em = (g, d) => { const a = g * PI / 180; return { x: +(CENTRO.x + sin(a) * d).toFixed(2), z: +(CENTRO.z + cos(a) * d).toFixed(2) } }
/** Tronco 0 é a casa; os outros fazem um anel de sete à volta. */
export const TRONCOS = [{ id: 0, x: CENTRO.x, z: CENTRO.z, r: 1.05, alto: 9 }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ id: i + 1, ...em(i * 60 + 30, 9.4), r: .62 + (i % 3) * .1, alto: 8 }))]
/** De tronco a tronco, com alturas diferentes nas pontas. */
const liga = (i, j, yi, yj, r = .2) => { const A = TRONCOS[i], B = TRONCOS[j], d = hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d, a = [A.x + ux * A.r * .7, yi, A.z + uz * A.r * .7], b = [B.x - ux * B.r * .7, yj, B.z - uz * B.r * .7]; return [{ a, b, r, tronco: i }, { a: b, b: a, r, tronco: j, par: true }] }
const solto = (i, g, comp, y, sobe) => { const t = TRONCOS[i], a = g * PI / 180; return [{ a: [t.x + sin(a) * t.r * .7, y, t.z + cos(a) * t.r * .7], b: [t.x + sin(a) * comp, y + sobe, t.z + cos(a) * comp], r: .15, tronco: i }] }
/** Cada galho entre dois troncos aparece duas vezes, uma por ponta; `par` marca a segunda, que não se desenha. */
export const GALHOS = [...liga(0, 1, 2.6, 2.9), ...liga(0, 3, 3.3, 2.7), ...liga(0, 5, 2.9, 3.4), ...liga(1, 2, 3.8, 3.5, .17), ...liga(3, 4, 3.6, 4.2, .17), ...liga(5, 6, 4.3, 3.7, .17), ...solto(2, 90, 4, 2.7, .3), ...solto(4, 210, 4.2, 3, .2), ...solto(6, 330, 4, 2.8, .4), ...solto(0, 330, 3.6, 5.2, .3)]
export const DESENHO = GALHOS.filter((g) => !g.par)
/** A toca abre no tronco 0, no fim do galho mais alto. */
export const TOCA = { x: CENTRO.x + sin(330 * PI / 180) * 1.5, y: 5.45, z: CENTRO.z + cos(330 * PI / 180) * 1.5 }
/** Onde nascem as bolotas: no meio dos galhos. */
export const NINHOS = [[0, .62], [1, .6], [2, .6], [3, .5], [4, .5], [5, .5], [6, .85], [7, .85], [8, .85]].map(([i, t]) => { const g = DESENHO[i]; return { x: g.a[0] + (g.b[0] - g.a[0]) * t, y: g.a[1] + (g.b[1] - g.a[1]) * t + g.r + .1, z: g.a[2] + (g.b[2] - g.a[2]) * t } })
const NOMES = ['cogumelo', 'arco', 'toco', 'ninho', 'seixos', 'feto', 'regador', 'osso', 'raiz', 'lanterna']
export const MARCOS = NOMES.map((tipo, i) => { const p = em(i * 36 + 12, i % 2 ? 14 : 5.2); return { tipo, ...p, rumo: atan2(CENTRO.x - p.x, CENTRO.z - p.z) + (i % 2 ? 0 : PI) } })
export const MONTES = MARCOS.map((m) => ({ x: m.x + sin(m.rumo) * .75, z: m.z + cos(m.rumo) * .75 }))
export const AJUDA = [null, { faro: 4.5, distrai: 6.5, olha: 2.5, cava: .9 }, { faro: 3.4, distrai: 5.5, olha: 3, cava: 1.1 }, { faro: 2.6, distrai: 4.6, olha: 3.4, cava: 1.3 }, { faro: 2.1, distrai: 3.8, olha: 3.8, cava: 1.4 }, { faro: 1.7, distrai: 3.2, olha: 4.2, cava: 1.5 }]
export const QUANTAS = 5
export const PARTES = ['e1', 'e2', 'e3', 'e4', 'e5', 'dormir', 'r1', 'r2', 'r3', 'r4', 'r5']
/** Galho só do gaio, no tronco do meio, longe dos caminhos do esquilo. */
export const GALHO_GAIO = { a: [CENTRO.x + .8, 4.5, CENTRO.z], b: [CENTRO.x + 2.7, 4.75, CENTRO.z], r: .09, tronco: 0 }
const POLEIRO = { x: CENTRO.x + 2.35, y: 4.80, z: CENTRO.z }

export class JogoEsquilo extends Olhos {
  constructor({ semente, ajuda = AJUDA[3], colisores = [] } = {}) {
    super('esquilo', new Trepador({ troncos: TRONCOS, galhos: GALHOS, raio: RAIO, centro: CENTRO, colisores: [...colisores, ...MARCOS.map((m) => ({ x: m.x, z: m.z, r: .34, y1: 1 }))] }), { semente, ajuda })
  }
  get PARTES() { return PARTES }
  iniciar(R) {
    this.INICIO = { x: CENTRO.x + 1, y: 0, z: CENTRO.z + 4, rumo: PI }
    const l = baralhar(NINHOS.map((_, i) => i), R); this.bolotas = l.slice(0, QUANTAS).map((n) => ({ ninho: n, onde: 'galho', monte: -1 }))
    this.leva = -1; this.cava = 0; this.monte = -1; this.gaio = { ...POLEIRO, rumo: 0, olha: 1, alerta: true, t: 0, engano: 0, alvo: -1, voa: 0, rouba: -1 }; this.remexe = MONTES.map(() => 0); this.vazios = new Set(); this.outono = 0; this.erros = 0; this.escolhas = []
  }
  get guardadas() { return this.bolotas.filter((b) => b.onde === 'monte').length }
  get achadas() { return ['r1', 'r2', 'r3', 'r4', 'r5'].filter((p) => this.feitos.has(p)).length }
  get lembrar() { return this.feitos.has('dormir') }
  get montePerto() { const p = this.mov.pos; if (p.y > .4) return -1; let q = -1, d = .8; MONTES.forEach((m, i) => { const k = hypot(p.x - m.x, p.z - m.z); if (k < d) { d = k; q = i } }); return q }
  /** Cheiro de 0 a 1 em cada montinho com bolota, só de muito perto. */
  cheiro(i) { if (!this.lembrar || !this.bolotas.some((b) => b.monte === i && b.onde === 'monte')) return 0; const p = this.mov.pos, d = hypot(p.x - MONTES[i].x, p.z - MONTES[i].z), r = this.ritmo?.faro ?? 2.6; return max(0, 1 - d / r) * this.sentido }
  get objetivo() {
    if (this.terminada) return { id: 'fim', x: TOCA.x, y: TOCA.y, z: TOCA.z, texto: 'Inverno sem fome!' }
    const p = this.mov.pos, perto = (l) => l.reduce((a, b) => hypot(b.x - p.x, b.z - p.z) < hypot(a.x - p.x, a.z - p.z) ? b : a)
    if (this.lembrar) { const l = this.bolotas.filter((b) => b.onde === 'monte').map((b) => MONTES[b.monte]); return { id: 'lembrar', ...perto(l), y: .3, segredo: true, texto: 'Onde você escondeu?' } }
    if (this.leva >= 0) { const l = MONTES.filter((_, i) => !this.bolotas.some((b) => b.monte === i)); return { id: 'esconder', ...perto(l), y: .3, segredo: true, texto: 'Esconda perto de um marco' } }
    const l = this.bolotas.filter((b) => b.onde === 'galho').map((b) => NINHOS[b.ninho])
    return l.length ? { id: 'apanhar', ...perto(l), texto: 'Bolota nos galhos' } : { id: 'toca', ...TOCA, texto: 'Suba para a toca' }
  }
  andar(dt, e) {
    const m = this.mov, p = m.pos, a = this.ritmo ?? AJUDA[3]; m.preso = this.cava > 0
    m.passo(dt, m.preso ? { ...e, frente: 0, vira: 0, salta: false } : e)
    if (m.saltou) { m.saltou = false; this.emitir('saltar') } if (m.pousou) { m.pousou = false; this.emitir('pousar') } if (m.agarrou) { m.agarrou = false; this.emitir('agarrar') }
    if (m.noChao && Math.floor(m.fase / .55) !== this.pata) { this.pata = Math.floor(m.fase / .55); this.emitir('passo') }
    if (!this.lembrar) this.vigiar(dt, a)
    if (this.leva < 0 && !this.lembrar) { const i = this.bolotas.findIndex((b) => b.onde === 'galho' && hypot(p.x - NINHOS[b.ninho].x, p.y + .15 - NINHOS[b.ninho].y, p.z - NINHOS[b.ninho].z) < .62); if (i >= 0) { this.leva = i; this.bolotas[i].onde = 'boca'; this.emitir('pegou') } }
    // cavar: segurar F em cima de um montinho
    const q = this.montePerto; this.monte = q
    if (e.agir && q >= 0 && m.noChao && !(this.espera > 0)) {
      if (!this.cava) this.emitir('cavar'); this.cava += dt / a.cava; this.remexe[q] = max(this.remexe[q], min(1, this.cava)); if (this.cava >= 1) { this.cava = 0; this.espera = .6; this.cavou(q) }
    } else { this.cava = 0; if (!e.agir) this.espera = max(0, this.espera - dt) }
    this.perigo = this.cava > 0 && !this.lembrar && this.gaio.alerta ? 1 : 0
    // dormir na toca
    if (!this.lembrar && this.guardadas === QUANTAS && hypot(p.x - TOCA.x, p.z - TOCA.z) < .95 && abs2(p.y - TOCA.y) < .7) { this.vazios.clear(); this.remexe.fill(0); this.fazer('dormir'); this.emitir('folhas'); this.seguro = { x: TOCA.x, y: TOCA.y, z: TOCA.z, rumo: 330 * PI / 180 } }
    if (this.lembrar) this.outono = min(1, this.outono + dt / 3.5)
  }
  /** O gaio olha e distrai-se por turnos. O que ele vir esconder, rouba; um buraco vazio engana-o. */
  vigiar(dt, a) {
    const g = this.gaio, p = this.mov.pos
    if (g.voa) { // vai ao buraco, remexe e volta
      const alvo = MONTES[g.alvo]; g.voa += dt; const ida = min(1, g.voa / 1.6), fica = g.rouba >= 0 ? 2.4 : 8, volta = max(0, (g.voa - fica) / 1.6), k = volta > 0 ? 1 - min(1, volta) : ida, s = k * k * (3 - 2 * k)
      g.x = POLEIRO.x + (alvo.x - POLEIRO.x) * s; g.z = POLEIRO.z + (alvo.z - POLEIRO.z) * s; g.y = POLEIRO.y + (.05 - POLEIRO.y) * s + sin(PI * s) * .8; g.alerta = false; g.olha = 0; g.rumo = atan2(alvo.x - POLEIRO.x, alvo.z - POLEIRO.z) + (volta > 0 ? PI : 0)
      if (g.rouba >= 0 && g.voa > 1.6) { const b = this.bolotas[g.rouba]; const livres = NINHOS.map((_, i) => i).filter((i) => !this.bolotas.some((o) => o !== b && o.onde === 'galho' && o.ninho === i)); b.ninho = livres[(g.alvo * 7 + this.erros) % livres.length]; b.onde = 'galho'; b.monte = -1; this.remexe[g.alvo] = 1; g.rouba = -1; g.voa = max(g.voa, 2.4); this.emitir('errado', { motivo: 'gaio' }) }
      if (volta >= 1) { Object.assign(g, POLEIRO, { voa: 0, alvo: -1, t: 0, alerta: false }) }
      return
    }
    g.t += dt; const troca = g.alerta ? a.olha : a.distrai; if (g.t > troca) { g.t = 0; g.alerta = !g.alerta; this.emitir('gaio', { olha: g.alerta }) }
    g.olha += (+g.alerta - g.olha) * (1 - Math.exp(-dt * 6)); if (g.alerta) g.rumo = giro(g.rumo + giro(atan2(p.x - g.x, p.z - g.z) - g.rumo) * (1 - Math.exp(-dt * 4)))
  }
  cavou(q) {
    const g = this.gaio, viu = g.alerta && !g.voa, dela = this.bolotas.findIndex((b) => b.monte === q && b.onde === 'monte')
    if (this.lembrar) {
      if (dela >= 0) { const b = this.bolotas[dela]; b.onde = 'comida'; this.emitir('certo'); this.fazer('r' + (this.achadas + 1)) } else if (!this.vazios.has(q)) { this.vazios.add(q); this.erros++; this.emitir('errado', { motivo: 'vazio' }) }
      return
    }
    if (this.leva < 0 || dela >= 0) { if (dela < 0 && viu) { g.voa = 1e-3; g.alvo = q; g.rouba = -1; this.emitir('enganou') } else this.emitir('nada'); return }
    const i = this.leva, b = this.bolotas[i]; this.leva = -1; b.onde = 'monte'; b.monte = q; this.emitir('enterrar', { monte: q })
    if (viu) { this.erros++; g.voa = 1e-3; g.alvo = q; g.rouba = i; this.emitir('viram') } else { const n = this.guardadas; for (let k = 1; k <= n; k++) this.fazer('e' + k); this.emitir('guardou', { n }) }
  }
  estado() { return { semente: this.semente, bolotas: this.bolotas.map((b) => ({ ninho: b.ninho, onde: b.onde, monte: b.monte })), vazios: [...this.vazios] } }
  repor(d) {
    const n = MONTES.length, l = d.bolotas, F = d.feitos
    const ok = Number.isInteger(d.semente) && Array.isArray(F) && F.every((f, i) => f === PARTES[i]) && Array.isArray(l) && l.length === QUANTAS && l.every((b) => b && Number.isInteger(b.ninho) && b.ninho >= 0 && b.ninho < NINHOS.length && ['galho', 'boca', 'monte', 'comida'].includes(b.onde) && Number.isInteger(b.monte) && b.monte >= -1 && b.monte < n && (b.onde !== 'monte' || b.monte >= 0)) && new Set(l.filter((b) => b.onde === 'monte').map((b) => b.monte)).size === l.filter((b) => b.onde === 'monte').length && l.filter((b) => b.onde === 'boca').length < 2 && Array.isArray(d.vazios) && d.vazios.every((i) => Number.isInteger(i) && i >= 0 && i < n)
    if (!ok) return false
    const dormiu = F.includes('dormir'), monte = l.filter((b) => b.onde === 'monte').length, comidas = l.filter((b) => b.onde === 'comida').length
    if (dormiu ? monte + comidas !== QUANTAS || comidas !== F.length - 6 : comidas || F.length > QUANTAS) return false
    this.reiniciar(d.semente); this.feitos = new Set(F); this.bolotas = l.map((b) => ({ ...b })); this.leva = l.findIndex((b) => b.onde === 'boca'); this.vazios = new Set(d.vazios); this.outono = dormiu ? 1 : 0; return true
  }
}
const abs2 = Math.abs
