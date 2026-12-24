// Regras do Mar Aberto: junta mar, barco, baleia, cardumes, recados do porto e gravação. Sem Three.js.
import { Guia, indices, lista } from '../conforto/guia.js'
import { onda, Campo } from './ondas.js'
import { Veleiro } from './veleiro.js'
import { Baleia } from './baleia.js'
import { Pesca, AJUDAS } from './pesca.js'
import { INICIO, ILHAS, RAIO, ZONAS, BRILHOS, PEIXES, PEDIDOS, peixe, terra } from './plano.js'
const { sin, cos, min, max, exp, hypot, atan2, abs, PI, round } = Math

export class JogoMar {
  constructor(sorte = Math.random) {
    this.sorte = sorte; this.t = 0; this.mar = 1; this.campo = new Campo(); this.ritmo = AJUDAS[3]; this.eventos = []
    this.mov = new Veleiro({ altura: (x, z) => onda(x, z, this.t, this.mar) + this.campo.ler(x, z), ilhas: ILHAS, raio: RAIO }); this.reiniciar()
  }
  reiniciar() {
    this.album = {}; this.tesouros = new Set(); this.feitos = new Set(); this.terminada = false; this.pesca = new Pesca(this.sorte); this.baleia = new Baleia(this.sorte); this.tarde = 0; this.querTarde = false
    this.campo.limpar(); this.mov.colocar(INICIO); this.seguro = { ...INICIO, y: 0 }; this.cardumes = []; for (const z in ZONAS) for (const m of ['vara', 'rede', 'corso']) this.nascer(z, m); this.eventos.length = 0; this.eventos.push({ tipo: 'inicio' })
  }
  get modo() { return 'barco' }
  get pedido() { return PEDIDOS.find((p) => !this.feitos.has(p.id)) ?? null }
  get objetivo() {
    const p = this.pedido, b = this.mov.pos; if (!p) return { id: 'fim', texto: 'O mar é seu!', x: b.x, z: b.z, y: 0 }
    let l = null
    if (p.id === 'brilho') l = BRILHOS.filter((k) => !this.tesouros.has(k.id))
    else if (p.id === 'baleia') l = this.cardumes.filter((s) => s.baleia).concat(this.baleia.ativa ? [this.baleia.pos] : [])
    else l = this.cardumes.filter((s) => s.zona === p.zona && s.modo === { balaio: 'rede', gaivotas: 'vara', corrida: 'corso', roxo: 'vara' }[p.id] && (p.id !== 'roxo' || peixe.get(s.especie).hora === 'tarde'))
    const d = l.sort((a, c) => hypot(a.x - b.x, a.z - b.z) - hypot(c.x - b.x, c.z - b.z))[0] ?? (p.zona ? ZONAS[p.zona] : null)
    return { id: p.id, texto: p.texto, x: d?.x ?? b.x, z: d?.z ?? b.z, y: 0, semRumo: !d }
  }
  zona(x, z) { let m = 'largo', k = 1.5; for (const n in ZONAS) { const o = ZONAS[n], d = hypot(x - o.x, z - o.z) / o.r; if (d < k) { k = d; m = n } } return m }
  especies(zona, modo) { return PEIXES.filter((p) => p.zona === zona && p.modo === modo && (!p.hora || (p.hora === 'tarde') === this.querTarde)) }
  nascer(zona, modo, onde = null) {
    const l = this.especies(zona, modo); if (!l.length) return null
    const o = ZONAS[zona]; let x, z, n = 0; do { const a = this.sorte() * 2 * PI, r = o.r * (.25 + .7 * this.sorte()); x = o.x + sin(a) * r; z = o.z + cos(a) * r } while ((terra(x, z) < 9 || this.cardumes.some((s) => hypot(s.x - x, s.z - z) < 13)) && n++ < 40)
    const s = { zona, modo, especie: l[Math.floor(this.sorte() * l.length)].id, x, z, r: modo === 'corso' ? 7 : modo === 'rede' ? 4.2 : 3.4, n: modo === 'rede' ? 16 : 5, a: this.sorte() * 6.28, gaivotas: modo === 'vara', baleia: false, casa: { x, z }, vida: Infinity, pulo: this.sorte() * 6, ...onde }
    if (s.baleia) this.cardumes.unshift(s); else this.cardumes.push(s); return s
  }
  /** Q: esperar pela tarde ou pelo dia. Os peixes de cada hora trocam. */
  esperar() {
    if (this.pesca.prende || abs(this.tarde - +this.querTarde) > .1) return false; this.querTarde = !this.querTarde; this.pesca.zerar()
    this.cardumes = this.cardumes.filter((s) => { const h = peixe.get(s.especie).hora; return !h || (h === 'tarde') === this.querTarde }); for (const z in ZONAS) for (const m of ['vara', 'rede', 'corso']) if (!this.cardumes.some((s) => s.zona === z && s.modo === m && !s.baleia)) this.nascer(z, m)
    if (!this.cardumes.some((s) => s.especie === 'aurora') && this.querTarde) this.nascer('arco', 'vara', { especie: 'aurora' }); this.eventos.push({ tipo: this.querTarde ? 'tarde' : 'dia' }); return true
  }
  passo(dt, e = {}, rumo = this.mov.angulo) {
    dt = min(dt, .05); this.t += dt; const b = this.mov, c = this.campo, f = this.pesca
    if (e.esperar) this.esperar(); if (e.trocar && f.trocar(e.trocar)) this.eventos.push({ tipo: 'trocou', id: e.trocar })
    this.tarde += max(-dt / 5, min(dt / 5, +this.querTarde - this.tarde))
    if (f.fase !== 'luta') b.puxao = null
    b.passo(dt, f.prende ? { z: f.fase === 'gancho' ? -.0 : 0, x: 0 } : e)
    if (f.fase === 'gancho') { b.vx *= exp(-dt * 2); b.vz *= exp(-dt * 2) }
    // o barco abre a água: afunda debaixo do casco, levanta na proa, espuma na popa
    c.centrar(b.pos.x, b.pos.z); const v = b.velocidade, s = sin(b.angulo), k = cos(b.angulo)
    if (!b.noAr) { c.empurrar(b.pos.x, b.pos.z, 1.7, -1.1 - v * .55, dt); c.empurrar(b.pos.x + s * 1.9, b.pos.z + k * 1.9, 1.3, v * .75, dt); if (v > 1.5) { c.espumar(b.pos.x + s * 1.7, b.pos.z + k * 1.7, 1.2, min(.62, v * .07)); c.espumar(b.pos.x - s * 1.9, b.pos.z - k * 1.9, 1.15, min(.6, v * .065)) } }
    if (b.impacto > .1) { c.empurrar(b.pos.x, b.pos.z, 3, -26 * b.impacto, 1 / 6); c.espumar(b.pos.x, b.pos.z, 3.4, .95 * b.impacto + .2); this.eventos.push({ tipo: 'aterrou', forca: b.impacto }) }
    if (b.bateu > 1) this.eventos.push({ tipo: 'bateu', forca: b.bateu })
    for (const x of this.baleia.passo(dt, b, terra)) {
      this.eventos.push(x); if (x.tipo === 'cauda') { c.empurrar(x.x, x.z, 4.5, -40, 1 / 6); c.espumar(x.x, x.z, 5.5, 1) }
      if (x.tipo === 'mergulhou' && terra(x.x, x.z) > 6 && hypot(x.x, x.z) < RAIO) { this.cardumes = this.cardumes.filter((q) => !q.baleia); const modo = f.modo === 'rede' ? 'rede' : 'vara', aqui = this.zona(x.x, x.z), zona = this.especies(aqui, modo).length ? aqui : 'porto'; this.nascer(zona, modo, { x: x.x, z: x.z, casa: { x: x.x, z: x.z }, baleia: true, gaivotas: true, vida: 95, r: 5.5 }) }
    }
    this.baleia.mexer(c, dt); c.passo(dt)
    for (const q of this.cardumes) { q.a += dt * .11; q.vida -= dt; q.pulo -= dt; q.x = q.casa.x + sin(q.a) * 5; q.z = q.casa.z + cos(q.a * .7) * 5; if (q.pulo < 0) { q.pulo = 2.5 + this.sorte() * 5; this.eventos.push({ tipo: 'pulo', id: q.especie, x: q.x + (this.sorte() - .5) * q.r, z: q.z + (this.sorte() - .5) * q.r }) } }
    for (const q of this.cardumes.filter((q) => (q.n <= 0 || q.vida < 0) && q !== f.cardume)) { this.cardumes.splice(this.cardumes.indexOf(q), 1); if (!q.baleia) this.nascer(q.zona, q.modo) }
    for (const x of f.passo(dt, { x: e.x, puxar: e.puxar }, { barco: b, rumo, cardumes: this.cardumes, tarde: this.querTarde, ajuda: this.ritmo, tesouros: this.tesouros, zona: (x, z) => this.zona(x, z) })) { this.eventos.push(x); this.conta(x) }
    if (terra(b.pos.x, b.pos.z) > 4 && hypot(b.pos.x, b.pos.z) < RAIO - 6) Object.assign(this.seguro, { x: b.pos.x, z: b.pos.z, y: 0, rumo: b.angulo })
  }
  conta(x) {
    let id = null
    if (x.tipo === 'pescou') {
      const a = this.album[x.id] ??= { n: 0, maior: 0 }; x.novo = !a.n; x.recorde = x.tam > a.maior; a.n += x.n; a.maior = max(a.maior, x.tam); x.nome = peixe.get(x.id).nome
      const p = this.pedido?.id; if (p === 'balaio' && x.modo === 'rede' && x.n >= 4 || p === 'gaivotas' && x.modo === 'vara' && x.gaivotas || p === 'corrida' && x.modo === 'corso' || p === 'roxo' && peixe.get(x.id).hora === 'tarde' || p === 'baleia' && x.baleia) id = p
    }
    if (x.tipo === 'tesouro') { this.tesouros.add(x.id); if (this.pedido?.id === 'brilho') id = 'brilho' }
    // quem já trouxe um tesouro antes do recado não o repete
    while (id) { this.feitos.add(id); this.eventos.push({ tipo: 'pedido', id }); id = this.pedido?.id === 'brilho' && this.tesouros.size ? 'brilho' : null }
    if (!this.pedido && !this.terminada) { this.terminada = true; this.eventos.push({ tipo: 'fim' }) }
  }
  estado() { return { album: this.album, tesouros: [...this.tesouros], tarde: this.querTarde, modo: this.pesca.modo } }
  repor(d) {
    if (!lista(d.feitos, (x) => PEDIDOS.some((p) => p.id === x)) || !lista(d.tesouros, (x) => BRILHOS.some((p) => p.id === x)) || !d.album || typeof d.album !== 'object') return false
    const al = {}; for (const [k, v] of Object.entries(d.album)) { if (!peixe.has(k) || !Number.isInteger(v?.n) || v.n < 1 || !Number.isFinite(v.maior)) return false; al[k] = { n: v.n, maior: v.maior } }
    this.album = al; this.feitos = new Set(d.feitos); this.tesouros = new Set(d.tesouros); if (typeof d.modo === 'string') this.pesca.trocar(d.modo); if (d.tarde === true) { this.esperar(); this.tarde = 1 } return true
  }
}

export const SAVE = 'mar-v1'
const fase = {
  save: SAVE, titulo: 'Mar Aberto', ajudas: AJUDAS, desenhos: ['peixe', 'gota', 'sol'], passoDe: (id) => (['balaio', 'gaivotas'].includes(id) ? 0 : ['brilho', 'corrida'].includes(id) ? 1 : 2),
  direcoes: Object.fromEntries(PEDIDOS.map((p) => [p.id, p.texto])), pistas: Object.fromEntries(PEDIDOS.map((p) => [p.id, p.pista])),
  juntos: { balaio: '2 • Rede. Segure F e solte em cima', gaivotas: '1 • Vara. Segure F e solte', brilho: '4 • Gancho. Pare e segure F', corrida: '3 • Corso. F e navegue', roxo: 'Q • Esperar a tarde', baleia: 'Siga a baleia até ela mergulhar' },
  achados: [
    ['Primeiro peixe', 'O que mora aqui embaixo?', 'peixe', 'cristal', (j) => Object.keys(j.album).length > 0], ['Balaio cheio', 'Quantos cabem na rede?', 'caixa', 'cristal', (j) => j.feitos.has('balaio')],
    ['Voo de barco', 'Dá para saltar de uma onda?', 'gota', 'cristal', (j) => j.mov.tempoAr > .45], ['Encontro gigante', 'Quem faz aquela onda?', 'gota', 'cristal', (j) => j.baleia.t > 4],
    ['Debaixo do arco', 'O barco passa ali?', 'arco', 'cristal', (j, p) => hypot(p.x - 64, p.z - 172) < 8], ['Fundo do mar', 'O que brilha lá?', 'sol', 'cristal', (j) => j.tesouros.size > 0], ['Céu roxo', 'E se esperar um pouco?', 'lua', 'cristal', (j) => j.tarde > .9],
    ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
  ],
  elogios: { pescou: 'Que pescaria!', tesouro: 'Você tirou do fundo do mar!', pedido: 'Recado cumprido!', fim: 'Pescador do Mar Aberto!' }, fecha: { pedido: 100 },
  desafio: (j) => j.pesca.ocupado, errou: (_, j) => j.eventos.some((e) => e.tipo === 'escapou' || e.tipo === 'vazia'),
  quieto: (j) => !j.pesca.ocupado && j.mov.velocidade < 2.5, cabe: (j, p) => !j.mov.bloqueado(p.x, p.z), estado: (j) => j.estado(), repor: (j, d) => j.repor(d), andou: (j) => j.pesca.ocupado,
}
export class Passeio extends Guia {
  constructor(jogo, p) { super(jogo, p, fase) }
  // no mar nunca se está parado: basta não estar a pescar
  get seguro() { return !this.tela && !this.jogo.terminada && fase.quieto(this.jogo) }
}
