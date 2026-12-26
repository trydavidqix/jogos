// Regras da abelha no Bosque de Âmbar. Sem Three.js nem DOM.
// A dança: para cima no favo é o sol. O ângulo da dança é o ângulo do voo a partir do sol; o número de abanos é a distância.
import { Olhos, sin, cos, min, max, hypot, atan2, PI, limitar, giro, sorte, baralhar } from './base.js'
import { Voador } from './corpo.js'

/** Direção do sol no chão, igual à luz da fase 1 (SOL = -.74, .62, -.36). */
export const SOL_RUMO = atan2(-.74, -.36)
export const CENTRO = { x: 0, z: 36 }, RAIO = 19
/** Tronco da colmeia, com a boca virada para +z. A dança é no favo, 0,9 m para dentro. */
export const COLMEIA = { x: 0, z: 34.9, r: 1.5 }, PORTA = { x: 0, z: 37.1 }, PALCO = { x: 0, z: 36.15, alto: 1.5 }
export const PASSO = PI / 4, LONGE = [0, 6, 10, 14], PRECISA = 3
/** Dois canteiros nas direções pares, um nas ímpares: a direção não chega, é preciso contar. */
export const CANTEIROS = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => (k % 2 ? [2] : [1, 3]).map((n) => { const r = SOL_RUMO - k * PASSO; return { k, n, x: CENTRO.x + sin(r) * LONGE[n], z: CENTRO.z + cos(r) * LONGE[n] } })).filter((c) => hypot(c.x - COLMEIA.x, c.z - COLMEIA.z) > 3.4)
export const qualCanteiro = (k, n) => CANTEIROS.findIndex((c) => c.k === k && c.n === n)
/** 1 fácil … 5 difícil; o 3 é o jogo como foi pensado. pousa: a que distância a flor puxa; bebe: segundos; desenho: ajuda da dança no ecrã. */
export const AJUDA = [null, { pousa: .95, bebe: .8, desenho: 2 }, { pousa: .85, bebe: .9, desenho: 1 }, { pousa: .75, bebe: 1, desenho: 1 }, { pousa: .65, bebe: 1.1, desenho: 0 }, { pousa: .55, bebe: 1.2, desenho: 0 }]
export const PARTES = ['d0', 'd1', 'd2', 'achou', 'ensinou']

/** Volta da dança: abana n vezes a subir na direção certa e regressa em arco, ora pela direita, ora pela esquerda. Coordenadas no favo. */
const ABANO = .52, ARCO = 1.7
export const duracaoDanca = (n) => n * ABANO + ARCO
export function danca(k, n, t) {
  const d = duracaoDanca(n), volta = Math.floor(t / d), u = t - volta * d, lado = volta % 2 ? -1 : 1, a = k * PASSO, comp = .22 + n * .16, dx = sin(a), dy = cos(a)
  if (u < n * ABANO) { const s = u / (n * ABANO) - .5; return { x: dx * comp * s, y: dy * comp * s, ang: a, abana: 1, i: Math.floor(u / ABANO) + 1, volta } }
  const s = (u - n * ABANO) / ARCO, w = s * PI, larg = .34 * lado, along = cos(w) * comp * .5, fora = sin(w) * larg
  return { x: dx * along + dy * fora, y: dy * along - dx * fora, ang: a + lado * w, abana: 0, i: 0, volta }
}

export function semear(R, altura) {
  const lista = []
  CANTEIROS.forEach((c, canteiro) => {
    const tipos = baralhar([0, 1, 2, 3, 4], R).slice(0, 2), l = []
    for (let i = 0; i < 900 && l.length < 15; i++) { const a = R() * 2 * PI, d = Math.sqrt(R()) * 1.75, x = c.x + cos(a) * d, z = c.z + sin(a) * d; if (l.every((f) => hypot(f.x - x, f.z - z) > .6)) l.push({ x, z }) }
    const alvos = new Set(baralhar(l.map((_, i) => i), R).slice(0, 4))
    l.forEach((f, i) => lista.push({ ...f, y: altura(f.x, f.z), tipo: tipos[R() < .6 ? 0 : 1], escala: .85 + R() * .35, rumo: R() * 2 * PI, alvo: alvos.has(i), canteiro }))
  })
  return lista
}

export class JogoAbelha extends Olhos {
  constructor({ semente, colisores = [], altura = () => 2.6, ajuda = AJUDA[3] } = {}) {
    const troncos = [...colisores, { x: COLMEIA.x, z: COLMEIA.z - .1, r: COLMEIA.r - .35 }]
    super('abelha', new Voador({ colisores: troncos, chao: altura, teto: (x, z) => altura(x, z) + 6.5, dentro: (p) => { const d = hypot(p.x - CENTRO.x, p.z - CENTRO.z); if (d > RAIO) { p.x = CENTRO.x + (p.x - CENTRO.x) / d * RAIO; p.z = CENTRO.z + (p.z - CENTRO.z) / d * RAIO } } }, { max: 4.4 }), { semente, ajuda })
    this.altura = altura
  }
  get PARTES() { return PARTES }
  iniciar(R) {
    const y = this.mov.lugar.chao(PORTA.x, PORTA.z); this.INICIO = { x: 1.2, y: y + 1.7, z: 41, rumo: PI + .2 }
    this.flores = semear(sorte(7), this.mov.lugar.chao); this.pousos = this.flores.map((f) => ({ x: f.x, y: f.y + 1.2 * f.escala, z: f.z }))
    const l = baralhar(CANTEIROS.map((_, i) => i), R), usa = []
    // três danças de distâncias diferentes, a crescer; a quarta é o canteiro que só o jogador conhece
    for (const n of [1, 2, 3]) { const i = l.find((i) => CANTEIROS[i].n === n && !usa.some((u) => CANTEIROS[u].k === CANTEIROS[i].k)); usa.push(i) }
    usa.push(l.find((i) => !usa.includes(i) && CANTEIROS[i].n > 1)); this.roteiro = usa
    this.lida = false; this.nectar = 0; this.bebidas = new Set(); this.flor = -1; this.bebe = 0; this.descansa = 0; this.relogio = 0; this.erros = 0; this.conta = 0; this.passoVisto = 0
    this.minha = { k: 0, n: 1 }; this.resposta = null
  }
  get ronda() { return ['d0', 'd1', 'd2'].filter((p) => this.feitos.has(p)).length }
  get certo() { return this.roteiro[this.feitos.has('achou') ? 3 : this.ronda] }
  get mel() { return this.ronda / 4 + (this.feitos.has('ensinou') ? .25 : 0) }
  /** Flores com néctar agora. */
  get cheias() { const c = this.certo; return new Set(this.terminada ? this.flores.map((_, i) => i) : this.flores.flatMap((f, i) => f.canteiro === c && f.alvo && !this.bebidas.has(i) && !this.feitos.has('achou') ? [i] : [])) }
  /** O que a irmã dança agora, ou null quando não há dança. */
  get dancando() { return this.ronda < 3 && this.nectar < PRECISA ? CANTEIROS[this.roteiro[this.ronda]] : null }
  get noPalco() { const p = this.mov.pos; return hypot(p.x - PALCO.x, p.z - PALCO.z) < 3.2 && p.z > PALCO.z - .3 }
  get objetivo() {
    const y = this.mov.lugar.chao(PORTA.x, PORTA.z) + PALCO.alto, casa = { x: PORTA.x, y, z: PORTA.z }, c = CANTEIROS[this.certo], la = c && { x: c.x, y: y + .4, z: c.z }
    if (this.terminada) return { id: 'fim', ...casa, texto: 'A colmeia aprendeu com você!' }
    if (this.feitos.has('achou')) return { id: 'ensinar', ...casa, texto: this.modo === 'ensinar' ? 'Dance para as irmãs' : 'Volte e dance para as irmãs' }
    if (this.ronda === 3) return { id: 'achar', ...la, texto: 'Flores novas por ali!' }
    if (this.nectar >= PRECISA) return { id: 'voltar', ...casa, texto: 'Leve o néctar para casa' }
    return this.lida ? { id: 'colher', ...la, segredo: true, texto: 'Siga a dança' } : { id: 'dancar', ...casa, texto: 'Veja a irmã dançar' }
  }
  andar(dt, e) {
    const m = this.mov, p = m.pos; this.relogio += dt; this.descansa = max(0, this.descansa - dt)
    if (this.modo === 'ensinar') return this.ensinar(dt, e)
    if (this.flor >= 0) return this.beber(dt, e)
    m.passo(dt, e)
    const perto = this.noPalco, d = this.dancando
    if (d) {
      const q = danca(d.k, d.n, this.relogio), longe = hypot(p.x - PALCO.x, p.z - PALCO.z)
      if (q.abana && longe < 6 && this.conta !== q.volta * 10 + q.i) { this.conta = q.volta * 10 + q.i; this.emitir('abano', { n: q.i, dist: longe }) }
      if (perto && !this.lida && (this.passoVisto += dt) > duracaoDanca(d.n) * 1.3) { this.lida = true; this.emitir('viu') } else if (!perto) this.passoVisto = 0
    }
    if (perto && this.nectar >= PRECISA) { const r = this.ronda; this.nectar = 0; this.lida = false; this.passoVisto = 0; this.erros = 0; this.relogio = 0; this.seguro = { x: PORTA.x, y: p.y, z: PORTA.z + 1.6, rumo: PI }; this.emitir('mel'); this.fazer('d' + r) }
    if (perto && this.feitos.has('achou') && !this.terminada && e.agiu) { this.modo = 'ensinar'; this.minha = { k: 0, n: 1 }; this.resposta = null; this.relogio = 0; m.preso = true; this.emitir('palco'); return }
    if (this.ronda === 3 && !this.feitos.has('achou')) { const c = CANTEIROS[this.certo]; if (hypot(p.x - c.x, p.z - c.z) < 2) { this.fazer('achou'); this.emitir('certo') } }
    // pousar: a flor puxa quando se chega perto dela
    if (!this.descansa && !this.terminada) { const r = this.ritmo?.pousa ?? .75; let qual = -1, menor = r; this.pousos.forEach((f, i) => { const q = hypot(f.x - p.x, f.y + .12 - p.y, f.z - p.z); if (q < menor && !this.bebidas.has(i)) { menor = q; qual = i } }); if (qual >= 0) { this.flor = qual; this.bebe = 0; m.preso = true; this.emitir('pousar', { i: qual }) } }
  }
  beber(dt, e) {
    const m = this.mov, f = this.pousos[this.flor], k = 1 - Math.exp(-dt * 6), alvo = this.flores[this.flor]; m.passo(dt, e)
    m.pos.x += (f.x - m.pos.x) * k * .8; m.pos.y += (f.y + .34 - m.pos.y) * k; m.pos.z += (f.z - m.pos.z) * k * .8; this.bebe += dt
    const larga = () => { this.flor = -1; this.descansa = .9; m.preso = false; m.empurrao.y = 2.4 }
    if (this.bebe > .25 && (e.sobe > 0 || e.salta)) return larga()
    if (this.bebe < (this.ritmo?.bebe ?? 1)) return
    const i = this.flor; larga()
    if (this.cheias.has(i)) {
      if (this.nectar >= PRECISA) return
      this.nectar++; this.bebidas.add(i); this.emitir('nectar', { n: this.nectar }); if (this.nectar === PRECISA) this.emitir('certo')
    } else { const noCerto = alvo.canteiro === this.certo && this.ronda < 3; this.emitir('vazia', { alvo: alvo.alvo, noCerto }); if (!noCerto && this.lida && this.nectar < PRECISA) { this.erros++; this.emitir('errado', { motivo: 'canteiro' }) } }
  }
  ensinar(dt, e) {
    const m = this.mov, k = 1 - Math.exp(-dt * 5); m.passo(dt, e); m.pos.x += (PALCO.x - m.pos.x) * k; m.pos.z += (PALCO.z + 1.15 - m.pos.z) * k; m.pos.y += (this.mov.lugar.chao(PALCO.x, PALCO.z) + PALCO.alto - m.pos.y) * k; m.rumo = giro(m.rumo + giro(PI - m.rumo) * k); m.olha *= 1 - k
    if (this.resposta) { // as irmãs voaram para onde se dançou
      if ((this.resposta.t += dt) < 2.6) return
      const c = CANTEIROS[this.certo], r = this.resposta; this.resposta = null; this.relogio = 0
      if (r.k === c.k && r.n === c.n) { m.preso = false; this.modo = 'livre'; this.emitir('certo'); this.fazer('ensinou') } else { this.erros++; this.emitir('errado', { motivo: r.k !== c.k ? 'rumo' : 'distancia' }) }
      return
    }
    if (e.passoX) { this.minha.k = (this.minha.k + e.passoX + 8) % 8; this.relogio = 0; this.emitir('muda') }
    if (e.passoY) { this.minha.n = limitar(this.minha.n + e.passoY, 1, 3); this.relogio = 0; this.emitir('muda') }
    const q = danca(this.minha.k, this.minha.n, this.relogio); if (q.abana && this.conta !== q.volta * 10 + q.i) { this.conta = q.volta * 10 + q.i; this.emitir('abano', { n: q.i, dist: 0 }) }
    if (e.agiu) { this.resposta = { ...this.minha, t: 0 }; this.emitir('voam', this.minha) } else if (e.salta) { m.preso = false; this.modo = 'livre'; m.empurrao.z = 3 }
  }
  estado() { return { semente: this.semente, nectar: this.nectar, bebidas: [...this.bebidas], lida: this.lida } }
  repor(d) {
    const n = this.flores.length, ok = Number.isInteger(d.semente) && Array.isArray(d.feitos) && d.feitos.every((f, i) => f === PARTES[i]) && Array.isArray(d.bebidas) && d.bebidas.every((i) => Number.isInteger(i) && i >= 0 && i < n) && [0, 1, 2, 3].includes(d.nectar)
    if (!ok) return false
    this.reiniciar(d.semente); this.feitos = new Set(d.feitos); this.bebidas = new Set(d.bebidas); this.nectar = d.feitos.length < 3 ? d.nectar : 0; this.lida = !!d.lida; return true
  }
}
