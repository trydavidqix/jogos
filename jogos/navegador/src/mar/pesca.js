// As quatro maneiras de pescar. Sem Three.js nem teclado: recebe o que está carregado e devolve o que aconteceu.
import { PEIXES, TESOUROS, BRILHOS, MODOS } from './plano.js'
const { sin, cos, min, max, exp, hypot, atan2, abs, round, PI } = Math
const lim = (v, a, b) => min(b, max(a, v))

/** Degraus de ajuda do conforto; o 3 é o normal. */
export const AJUDAS = [null, { largo: 1.6, tempo: 1.8, linha: 2 }, { largo: 1.3, tempo: 1.35, linha: 1.45 }, { largo: 1, tempo: 1, linha: 1 }, { largo: .9, tempo: .85, linha: .85 }, { largo: .8, tempo: .7, linha: .7 }]
export const DEPRESSA = [3.2, 11] // m/s em que o corso funciona

export class Pesca {
  constructor(sorte = Math.random) { this.sorte = sorte; this.modo = 'vara'; this.zerar() }
  zerar() { this.fase = null; this.t = 0; this.boia = null; this.forca = 0; this.alvo = null; this.cardume = null; this.antesF = false }
  get ocupado() { return !!this.fase }
  /** O barco só fica preso quando as mãos estão na linha. */
  get prende() { return ['morde', 'luta', 'puxarede', 'gancho'].includes(this.fase) }
  trocar(m) { if (this.modo === m || !MODOS.some((x) => x.id === m)) return false; if (this.prende) return false; this.zerar(); this.modo = m; return true }
  /** c: { barco, rumo, cardumes, tarde, ajuda, feitosBrilho } ; e: { x, puxar } */
  passo(dt, e, c) {
    const ev = [], F = !!e.puxar, toque = F && !this.antesF, largou = !F && this.antesF; this.antesF = F; this.t += dt; const b = c.barco, aj = c.ajuda ?? AJUDAS[3]
    const diz = (tipo, x = {}) => ev.push({ tipo, ...x }), muda = (f) => { this.fase = f; this.t = 0 }
    if (this.modo === 'vara') this.vara(dt, e, c, F, toque, largou, diz, muda, aj)
    if (this.modo === 'corso') {
      if (!this.fase && toque) { muda('corso'); this.isca = 0; this.boia = { x: b.pos.x, z: b.pos.z }; diz('lancou') }
      else if (this.fase === 'corso') {
        // a isca segue atrás, presa pela linha
        const d = hypot(this.boia.x - b.pos.x, this.boia.z - b.pos.z), L = min(15, 3 + this.t * 5); if (d > L) { const k = (d - L) / d; this.boia.x += (b.pos.x - this.boia.x) * k; this.boia.z += (b.pos.z - this.boia.z) * k }
        const v = b.velocidade, boa = v >= DEPRESSA[0] && v <= DEPRESSA[1]; this.boa = boa
        const s = c.cardumes.find((s) => s.modo === 'corso' && hypot(s.x - this.boia.x, s.z - this.boia.z) < s.r + 9 * aj.largo); this.isca = boa ? this.isca + dt * (s ? 1 : .16) : max(0, this.isca - dt * .5)
        if (toque && this.t > .4) { this.zerar(); diz('recolheu') } else if (this.isca > 2.2) { const q = this.escolher(c, 'corso', s); if (q) { this.fisgar(q, s, 13, muda); diz('mordida', { id: q.id }) } else this.isca = 0 }
      } else this.luta(dt, e, c, F, diz, muda, aj)
    }
    if (this.modo === 'rede') {
      if (!this.fase && toque) { muda('mira'); this.longe = 4 }
      else if (this.fase === 'mira') {
        this.longe = min(13, this.longe + dt * 5.5); this.boia = { x: b.pos.x + sin(c.rumo) * this.longe, z: b.pos.z + cos(c.rumo) * this.longe }
        if (largou) { muda('voa'); diz('rede') }
      } else if (this.fase === 'voa' && this.t > .75) {
        // apanha tanto mais quanto mais em cheio cair
        const s = c.cardumes.filter((s) => s.modo === 'rede').map((s) => [s, hypot(s.x - this.boia.x, s.z - this.boia.z)]).sort((a, b) => a[1] - b[1])[0], R = 3.1 * aj.largo
        this.apanha = s && s[1] < s[0].r + R ? max(1, min(s[0].n, round(6 * (1 - s[1] / (s[0].r + R)) + .8))) : 0; this.cardume = this.apanha ? s[0] : null; this.puxada = 0; diz('caiu', { x: this.boia.x, z: this.boia.z, n: this.apanha })
        if (this.apanha) muda('puxarede'); else { diz('vazia'); this.zerar() }
      } else if (this.fase === 'puxarede') {
        this.puxada = lim(this.puxada + dt * (F ? .75 : -.12), 0, 1); const k = 1 - this.puxada; this.boia.x = b.pos.x + (this.boia.x - b.pos.x) * (F ? exp(-dt * 1.4) : 1); this.boia.z = b.pos.z + (this.boia.z - b.pos.z) * (F ? exp(-dt * 1.4) : 1); this.forca = F ? .4 + .3 * k : .1
        if (this.puxada >= 1) { const s = this.cardume, q = PEIXES.find((x) => x.id === s.especie); s.n -= this.apanha; diz('pescou', { id: q.id, n: this.apanha, tam: this.medir(q), modo: 'rede', gaivotas: s.gaivotas, baleia: s.baleia }); this.zerar(); this.antesF = F }
      }
    }
    if (this.modo === 'gancho') {
      const o = BRILHOS.find((k) => !c.tesouros.has(k.id) && hypot(k.x - b.pos.x, k.z - b.pos.z) < 6 * aj.largo); this.brilho = o ?? null
      if (!this.fase && toque) { if (!o) diz('nada'); else if (b.velocidade > 3) diz('devagar'); else { muda('gancho'); this.fundo = 0; this.vf = 0; this.certo = 0; this.meta = .6; this.alvo = o; diz('gancho') } }
      else if (this.fase === 'gancho') {
        // F desce, soltar sobe: manter o gancho junto do brilho
        this.vf += ((F ? .62 : -.5) - this.vf) * (1 - exp(-dt * 3.4)); this.fundo = lim(this.fundo + this.vf * dt, 0, 1); if (this.fundo === 0 || this.fundo === 1) this.vf = 0
        this.meta = .58 + .27 * sin(this.t * .7) * min(1, this.t / 3); this.larga = .13 * aj.largo; const dentro = abs(this.fundo - this.meta) < this.larga; this.dentro = dentro; this.certo = lim(this.certo + dt * (dentro ? .42 : -.12), 0, 1); this.forca = .25 + .3 * this.certo; this.boia = { x: b.pos.x - cos(b.angulo) * 1.2, z: b.pos.z + sin(b.angulo) * 1.2 }
        if (this.certo >= 1) { diz('tesouro', { id: this.alvo.id, nome: TESOUROS.find((t) => t.id === this.alvo.id).nome }); this.zerar(); this.antesF = F } else if (this.t > 2 && this.fundo === 0 && !this.certo) { diz('recolheu'); this.zerar() }
      }
    }
    return ev
  }
  medir(q) { return round(q.tam[0] + (q.tam[1] - q.tam[0]) * this.sorte() ** 1.4) }
  /** Que peixe vem: o do cardume, se for desta pesca; senão um da zona. */
  escolher(c, modo, s) {
    if (s) return PEIXES.find((p) => p.id === s.especie)
    const z = c.zona(this.boia.x, this.boia.z), l = PEIXES.filter((p) => p.modo === modo && p.zona === z && (!p.hora || (p.hora === 'tarde') === c.tarde)); return l.length ? l[Math.floor(this.sorte() * l.length)] : null
  }
  fisgar(q, s, longe, muda) { muda('luta'); this.peixe = q; this.cardume = s ?? null; this.tam = this.medir(q); this.folego = 1; this.tensao = .35; this.perigo = 0; this.longe = longe; this.inicio = longe; this.puxa = 0; this.troca = .8; this.salto = 0 }
  vara(dt, e, c, F, toque, largou, diz, muda, aj) {
    const b = c.barco
    if (!this.fase && toque) { muda('carrega'); this.longe = 5 }
    else if (this.fase === 'carrega') { this.longe = min(14, this.longe + dt * 6.5); this.boia = { x: b.pos.x + sin(c.rumo) * this.longe, z: b.pos.z + cos(c.rumo) * this.longe }; if (largou) { muda('voa'); diz('lancou') } }
    else if (this.fase === 'voa') { if (this.t > .8) { const s = c.cardumes.find((s) => s.modo === 'vara' && hypot(s.x - this.boia.x, s.z - this.boia.z) < s.r + 2.2 * aj.largo); this.cardume = s ?? null; this.demora = s ? 1.2 + this.sorte() * 1.6 : 5 + this.sorte() * 4; muda('espera'); diz('caiu', { x: this.boia.x, z: this.boia.z }) } }
    else if (this.fase === 'espera') {
      this.forca = .1; if (toque) { this.zerar(); diz('recolheu'); return } if (hypot(this.boia.x - b.pos.x, this.boia.z - b.pos.z) > 20) { this.zerar(); diz('recolheu'); return }
      if (this.t > this.demora) { this.alvo = this.escolher(c, 'vara', this.cardume); if (this.alvo) { muda('morde'); diz('mordida', { id: this.alvo.id }) } else { this.t = 0; this.demora = 6; diz('semPeixe') } }
    } else if (this.fase === 'morde') { this.forca = .6; if (toque) { this.fisgar(this.alvo, this.cardume, hypot(this.boia.x - b.pos.x, this.boia.z - b.pos.z), muda); diz('fisgou', { id: this.peixe.id }) } else if (this.t > 1.5 * aj.tempo) { this.zerar(); diz('escapou', { porque: 'tarde' }) } }
    else this.luta(dt, e, c, F, diz, muda, aj)
  }
  /** A luta: F recolhe; para o lado contrário do peixe a linha descansa e ele cansa-se mais depressa. */
  luta(dt, e, c, F, diz, muda, aj) {
    if (this.fase !== 'luta') return; const b = c.barco, q = this.peixe, x = Math.sign(e.x ?? 0)
    if ((this.troca -= dt) < 0) { this.puxa = this.puxa ? (this.sorte() < .4 ? 0 : -this.puxa) : this.sorte() < .5 ? 1 : -1; this.troca = 1.3 + this.sorte() * 1.8; if (this.puxa && this.sorte() < .35 + q.forca * .3) { this.salto = 1; diz('salto', { id: q.id }) } }
    this.salto = max(0, this.salto - dt / .95); const certo = this.puxa && x === -this.puxa, errado = this.puxa && x === this.puxa, vigor = q.forca * (.35 + .65 * this.folego) * (this.puxa ? 1.15 : .6)
    this.certo = certo; const quer = (F ? .42 + .85 * vigor : .06 + .32 * vigor) * (certo ? .62 : errado ? 1.3 : 1); this.tensao += (quer - this.tensao) * (1 - exp(-dt * 2.6)); this.forca = min(1, .25 + this.tensao * .8)
    this.longe += (F ? -(2.6 - 1.5 * vigor) * (certo ? 1.35 : 1) : 1.5 * vigor + .1) * dt; this.folego = max(0, this.folego - dt * (F ? .085 : .03) * (certo ? 1.9 : 1) / (.4 + q.forca))
    this.perigo = lim(this.perigo + dt * (this.tensao > .84 ? 1 / (1.15 * aj.linha) : -.8), 0, 1)
    // o peixe corre à volta do barco e puxa-o consigo
    const a = atan2(this.boia.x - b.pos.x, this.boia.z - b.pos.z) - this.puxa * vigor * .75 * dt; this.boia.x = b.pos.x + sin(a) * this.longe; this.boia.z = b.pos.z + cos(a) * this.longe
    b.puxao = { x: sin(a) * vigor * 2.6 * this.tensao, z: cos(a) * vigor * 2.6 * this.tensao }
    if (this.perigo >= 1 || this.longe > this.inicio + 14) { diz('escapou', { porque: this.perigo >= 1 ? 'linha' : 'longe' }); this.zerar(); this.antesF = F; b.puxao = null }
    else if (this.longe < 1.9) { const s = this.cardume; if (s) s.n--; diz('pescou', { id: q.id, n: 1, tam: this.tam, modo: this.modo, gaivotas: !!s?.gaivotas, baleia: !!s?.baleia }); this.zerar(); this.antesF = F; b.puxao = null }
  }
}
