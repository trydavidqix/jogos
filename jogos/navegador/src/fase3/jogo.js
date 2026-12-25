// Regras e física da fase 3: nadar, andar na sala seca, pérolas, portão, jato e altar. Sem Three.js nem DOM.
import { Movimento } from '../heroi/controlo.js'
import { ALTAR, BOMBA, CONCHA, CORRENTES, FENDA, INICIO, LIMITES, MEDUSAS, MIUDAS, MOSAICOS, PEROLA_FOGO, PEROLA_NACAR,
  PORTAO, SALA, TANQUE, TETO_NADO, altura, conchaAberta, medusaY, mistura, naSala, normal, suave } from './plano.js'
import { apontar, criarMascara } from './mascara.js'

const { abs, atan2, cos, exp, hypot, max, min, sin, sqrt, PI } = Math
const PASSO = 1 / 120, RAIO = .34, CORPO = 1.25, G = 17
const FLUTUA = SALA.agua - .45 // pés de quem nada à tona na sala
const giro = (a, b, l) => { const d = atan2(sin(b - a), cos(b - a)); return a + max(-l, min(l, d)) }
const dist3 = (p, a, dy = .6) => hypot(p.x - a.x, p.y + dy - a.y, p.z - a.z)

/** Altura máxima dos pés de quem nada. */
export function tecto(x, z) {
  if (z <= SALA.z0) return FLUTUA
  if (z < PORTAO.z + 3) return mistura(PORTAO.chao + PORTAO.alto - 1, FENDA.topo - 1.2, suave(PORTAO.z + .3, PORTAO.z + 3, z))
  return mistura(FENDA.topo - 1.2, TETO_NADO, suave(-1, 7, z))
}

class Corpo extends Movimento {
  constructor(jogo, { andar,correr, colisores = [] }) {
    super({ andar, correr, raio: Infinity, altura: 1.05 }); this.limiteAereo=4.2; this.jogo = jogo
    this.volumes = [{ x: CONCHA.x, z: CONCHA.z, r: 1.5, y0: -20, y1: -13.1 }, ...colisores].map((c) => ({ y0: -Infinity, y1: Infinity, ...c, co: cos(c.rot ?? 0), se: sin(c.rot ?? 0), alcance: (c.r ?? hypot(c.hx, c.hz)) + RAIO }))
    this.colocar(INICIO)
  }

  colocar(p) {
    Object.assign(this.fisica, { x: p.x, y: p.y ?? altura(p.x, p.z), z: p.z }); Object.assign(this.pos, this.fisica); Object.assign(this.publicada, this.pos)
    this.angulo = p.rumo ?? INICIO.rumo; this.acumulador = this.sobra = this.saltoPendente = this.impacto = this.acelera = this.velocidade = this.vx = this.vy = this.vz = this.tempoAceno = 0
    this.fracaoSalto = 1; this.derrapa = false; this.estado = 'parado'; this.inclina = 0; this.faseNado ??= 0
    this.nadando = !naSala(p.x, p.z) || altura(p.x, p.z) < SALA.agua - .75; this.noChao = !this.nadando
  }

  get imersao() { return this.nadando ? max(0, (naSala(this.pos.x, this.pos.z) ? FLUTUA : 0) - this.pos.y) : 0 }
  piso(x, z) { return altura(x, z) }

  /** Distância à borda e direção para fora. */
  toca(c, x, z) {
    const dx = x - c.x, dz = z - c.z
    if (c.r != null) { const d = hypot(dx, dz) || 1e-4; return { d: d - c.r, nx: dx / d, nz: dz / d } }
    const a = dx * c.co - dz * c.se, b = dx * c.se + dz * c.co, qa = abs(a) - c.hx, qb = abs(b) - c.hz; let u, v, d
    if (qa > 0 && qb > 0) { d = hypot(qa, qb); u = qa / d * Math.sign(a); v = qb / d * Math.sign(b) } else if (qa > qb) { d = qa; u = Math.sign(a) || 1; v = 0 } else { d = qb; u = 0; v = Math.sign(b) || 1 }
    return { d, nx: u * c.co + v * c.se, nz: -u * c.se + v * c.co }
  }

  bloqueado(x, z, y = this.pos.y) { return x < LIMITES.x0 || x > LIMITES.x1 || z < LIMITES.z0 || z > LIMITES.z1 || altura(x, z) > y + .3 }

  /** Afasta de colunas, pedras, paredes do templo e portão fechado. */
  afastar(antes) {
    const p = this.fisica, alto = this.nadando ? .7 : CORPO
    for (const c of this.volumes) {
      if (abs(p.x - c.x) > c.alcance || abs(p.z - c.z) > c.alcance || p.y >= c.y1 - .02 || p.y + alto <= c.y0) continue
      const t = this.toca(c, p.x, p.z), falta = RAIO - t.d
      if (falta > 0) { p.x += t.nx * falta; p.z += t.nz * falta; const v = this.vx * t.nx + this.vz * t.nz; if (v < 0) { this.vx -= v * t.nx; this.vz -= v * t.nz } }
    }
    // parede do templo: só o vão deixa passar
    const sul = PORTAO.z + .45, norte = SALA.z0 - .25, l = PORTAO.meia - .4, topo = PORTAO.chao + PORTAO.alto - 1
    if (p.z < sul && p.z > norte) {
      const eraVao = antes.z < sul && antes.z > norte, cabe = abs(p.x) < l && p.y < topo + .01 && this.jogo.portao > .8
      if (eraVao) { p.x = max(-l, min(l, p.x)); p.y = min(p.y, topo) } else if (!cabe) { p.z = antes.z >= sul ? sul : norte; this.vz = 0 }
    }
    if (p.z <= norte) { p.x = max(-SALA.meia + .5, min(SALA.meia - .5, p.x)); p.z = max(SALA.z1 + .6, p.z) } else { p.x = max(LIMITES.x0 + .5, min(LIMITES.x1 - .5, p.x)); p.z = min(LIMITES.z1 - 2, p.z) }
    if (!this.nadando) { // a borda do tanque segura quem anda
      const dx = p.x - TANQUE.x, dz = p.z - TANQUE.z, d = hypot(dx, dz), r = TANQUE.r + .55; if (d < r) { p.x = TANQUE.x + dx / d * r; p.z = TANQUE.z + dz / d * r }
    }
  }

  nadar(dt, e, az) {
    const p = this.fisica, { x = 0, z = 0 } = e, m = min(1, hypot(x, z)), rumo = atan2(x, -z) + az
    const vel = (e.correr ? 4.7 : 3.3) * m, vert = (e.subir ? 1 : 0) - (e.descer ? 1 : 0)
    let vy = vert * 2.7
    if (!vert && m > .2) { // quem só usa WASD vai sendo levado à altura certa
      const a = this.jogo.objetivo, d = hypot(a.x - p.x, a.z - p.z), frente = d < 1.2 ? 1 : ((a.x - p.x) * sin(rumo) + (a.z - p.z) * cos(rumo)) / d
      vy = max(-1.9, min(1.9, (a.ny - p.y) * (d < 6 ? 1.5 : .55))) * suave(-.1, .5, frente) * m
    }
    const k = 1 - exp(-dt * (m || vert ? 3.6 : 2.3)), antes = { x: p.x, y: p.y, z: p.z }, vv = this.velocidade
    this.vx += (sin(rumo) * vel - this.vx) * k; this.vz += (cos(rumo) * vel - this.vz) * k; this.vy += (vy - this.vy) * (1 - exp(-dt * 4))
    let ex = 0, ey = 0, ez = 0
    for (const c of CORRENTES) { // a corrente leva para o fim do troço
      const [ax, ay, a3] = c.de, [bx, by, b3] = c.ate, dx = bx - ax, dy = by - ay, dz = b3 - a3, q = dx * dx + dy * dy + dz * dz, t = max(0, min(1, ((p.x - ax) * dx + (p.y - ay) * dy + (p.z - a3) * dz) / q)), d = hypot(p.x - ax - dx * t, p.y - ay - dy * t, p.z - a3 - dz * t), f = c.forca * suave(c.r + .6, c.r * .4, d) / sqrt(q); ex += dx * f; ey += dy * f; ez += dz * f
    }
    p.x += (this.vx + ex) * dt; p.y += (this.vy + ey) * dt; p.z += (this.vz + ez) * dt
    this.afastar(antes)
    // fundo e paredes: encosta suave deixa subir, parede desvia
    const alto = tecto(p.x, p.z); let h = altura(p.x, p.z) + .22; const anda = hypot(p.x - antes.x, p.z - antes.z)
    if (p.y < h && (h - p.y > anda * 1.7 + .004 || h > alto)) {
      const n = normal(p.x, p.z), l = hypot(n.x, n.z) || 1, nx = n.x / l, nz = n.z / l, v = this.vx * nx + this.vz * nz, dx = p.x - antes.x, dz = p.z - antes.z, u = min(0, dx * nx + dz * nz); if (v < 0) { this.vx -= v * nx; this.vz -= v * nz }
      p.x = antes.x + dx - nx * u + nx * .004; p.z = antes.z + dz - nz * u + nz * .004; h = altura(p.x, p.z) + .22
      if (p.y < h && (h - p.y > anda * 1.7 + .02 || h > alto)) { p.x = antes.x; p.z = antes.z; h = altura(p.x, p.z) + .22 }
    }
    if (p.y < h) { p.y = h; this.vy = max(0, this.vy) }
    if (p.y > alto) { p.y = mistura(p.y, alto, min(1, dt * 14)); if (p.y > alto + .4) p.y = alto + .4; this.vy = min(0, this.vy) }
    this.velocidade = hypot(this.vx, this.vz); this.acelera += ((this.velocidade - vv) / dt - this.acelera) * (1 - exp(-dt / .05))
    if (m > .1) this.angulo = giro(this.angulo, rumo, dt * 5.5 * (.4 + m))
    this.inclina += (atan2(this.vy, 1 + this.velocidade) - this.inclina) * (1 - exp(-dt * 6)); this.faseNado += dt * (1.7 + this.velocidade * 1.15 + abs(this.vy) * .6)
    // na rampa os pés tocam o chão e ele levanta-se
    if (naSala(p.x, p.z) && altura(p.x, p.z) > SALA.agua - .72 && p.y > SALA.agua - .85) { this.nadando = false; this.noChao = true; this.vy = 0; this.inclina = 0; p.y = altura(p.x, p.z); this.jogo.emitir('ar') }
  }

  atualizarSalto(dt) {
    const p = this.fisica
    if (this.noChao) { if (this.saltoPendente > 0) { this.vy = this.inicial = sqrt(2 * G * this.altura); this.noChao = false; this.fracaoSalto = 0; this.saltos++; this.saltoPendente = 0 } else return }
    p.y += this.vy * dt; this.vy = max(-9, this.vy - G * dt); this.fracaoSalto = min(.98, .5 - .5 * this.vy / (this.inicial || 4)); const h = altura(p.x, p.z)
    if (h < SALA.agua - .95 && p.y < FLUTUA + .1) { this.nadando = true; this.noChao = false; this.vy *= .35; this.fracaoSalto = 1; this.jogo.emitir('agua'); return }
    if (p.y <= h) { p.y = h; this.impacto = max(0, -this.vy); this.vy = 0; this.noChao = true; this.fracaoSalto = 1 }
  }

  mover(dt, alvo, direcao) {
    if (this.nadando) return
    const p = this.fisica, antes = { ...p }, raso = max(0, SALA.agua - p.y); super.mover(dt, alvo * (1 - .45 * min(1, raso * 2)) * (this.jogo.pega ? .62 : 1), direcao); this.afastar(antes); const h = altura(p.x, p.z)
    if (this.noChao && h < SALA.agua - .95) { this.nadando = true; this.noChao = false; this.vy = 0; p.y = min(p.y, FLUTUA); this.jogo.emitir('agua'); return } // a pé para dentro de água funda
    if (this.noChao) { if (h - p.y > .3) { p.x = antes.x; p.z = antes.z; this.vx = this.vz = this.velocidade = 0 } else if (p.y - h > .12) { this.noChao = false; this.vy = 0; this.inicial = 4 } else p.y = h } else if (h > p.y + .02 && h > antes.y + .3) { p.x = antes.x; p.z = antes.z }
  }

  passo(dt, e, az) {
    if (!this.nadando) { super.passo(dt, e, az); this.pos.y = this.publicada.y = this.fisica.y; if (this.jogo.pega) this.angulo = giro(this.angulo, az + PI, dt * 9); return }
    this.sobra = min(.05, (this.sobra ?? 0) + dt); this.impacto = 0; this.estado = 'nadar'; this.derrapa = false
    while (this.sobra >= PASSO - 1e-9 && this.nadando) { this.sobra -= PASSO; this.nadar(PASSO, e, az) }
    Object.assign(this.pos, this.fisica); Object.assign(this.publicada, this.pos)
  }
}

// pontos por onde a fase passa, de sul para norte, à altura boa para nadar
const ROTA = [[0, -6.5, 42], [0, -9.5, 28], [0, -11.5, 16], ...FENDA.linha.slice(0, -1).map(([x, z], i) => [x, i ? -14.5 : -12.5, z]), [0, -15.6, -37], [0, -14, -47], [0, PORTAO.chao + 1, -54.5], [0, -8.3, -62]]

export class JogoFase3 {
  constructor(opcoes = {}) {
    this.opcoes = opcoes; this.ouvintes = new Set()
    // ritmo.js troca estes valores conforme o ritmo escolhido; estes são os originais
    this.ritmo = { concha: .5, medusa: 3.1, folga: .4, jato: 1, faixa: 70, volta: 3.2, anda: 0 }; this.reiniciar()
  }

  reiniciar() {
    this.eventos = []; this.feitos = new Set(); this.perolas = new Set(); this.miudas = new Set(); this.tempo = this.retorno = this.portao = 0; this.terminada = false
    this.medusas = MEDUSAS.map((m) => ({ y: medusaY(m, 0), toque: 0, pausa: 0 })); this.mascaras = MOSAICOS.map(criarMascara); this.jato = null; this.pega = this.solto = false; this.antesAgir = false
    this.altar = { ativo: false, angulo: 0, faixa: [0, 0], voltas: 0, volta: 0, ultima: -1, trava: 0 }; this.concha = 0; this.seguro = { ...INICIO }; this.proximo = 0; this.fimEm = 0; this.medirFaixa()
    const m = new Corpo(this, this.opcoes); if (this.mov) Object.assign(this.mov, m); else this.mov = m; this.emitir('inicio')
  }
  /** O dourado do altar: largo ou estreito, e noutro sítio depois de cada acerto se o ritmo pedir. */
  medirFaixa() { const r = this.ritmo, meio = 2.2 + 35 * PI / 180 + min(2, this.altar.voltas) * r.anda, l = r.faixa * PI / 360; this.altar.faixa[0] = meio - l; this.altar.faixa[1] = meio + l }
  ouvir(fn) { this.ouvintes.add(fn); return () => this.ouvintes.delete(fn) }
  emitir(tipo, dados = {}) { const v = { tipo, ...dados }; this.eventos.push(v); for (const f of this.ouvintes) f(v) }
  marcar(id) { if (this.feitos.has(id)) return; this.feitos.add(id); this.emitir(id) }
  voltar() { if (this.retorno > 0) return; this.retorno = .46; this.emitir('voltar') }

  get limpeza() { return this.mascaras.map((m) => m.progresso) }
  get limpos() { return this.mascaras.every((m) => m.limpa) }
  get juntoBomba() { const p = this.mov.pos; return !this.pega && !this.limpos && this.mov.noChao && hypot(p.x - BOMBA.x, p.z - BOMBA.z) < 2.4 }
  get juntoAltar() { const p = this.mov.pos; return this.mov.noChao && hypot(p.x - ALTAR.x, p.z - ALTAR.z) < ALTAR.r + 1.3 }
  get modo() { return this.mov.nadando ? 'nadar' : this.pega ? 'jato' : this.altar.ativo && this.juntoAltar ? 'altar' : 'pe' }

  /** { id, texto, x, y, z, ny }: ny é a altura a que os pés devem ir para lá chegar. */
  get objetivo() {
    const p = this.mov.fisica; let id, texto, a, ny
    if (!this.perolas.has('nacar')) { id = 'nacar'; texto = 'Toque a pérola quando a concha abrir'; a = PEROLA_NACAR; ny = a.y - .5; if (p.z > 34) texto = 'Nade até a Catedral de Nácar' }
    else if (!this.perolas.has('fogo')) { id = 'fogo'; texto = p.z > 2 ? 'Entre na Fenda das Medusas' : 'Encontre a pérola de fogo'; a = PEROLA_FOGO; ny = a.y - .5 }
    else if (p.z > SALA.z0) { id = 'portao'; texto = 'Leve as pérolas ao templo'; a = { x: 0, y: PORTAO.chao + 1.4, z: PORTAO.z - 1.6 }; ny = PORTAO.chao + 1 }
    else if (this.mov.nadando) { id = 'ar'; texto = 'Suba a rampa'; a = { x: 0, y: SALA.chao, z: SALA.rampa[1] - 1 }; ny = SALA.agua - .5 }
    else if (!this.limpos) {
      if (!this.pega) { id = 'bomba'; texto = 'Pegue a mangueira'; a = BOMBA } else { id = 'lavar'; const q = p, l = MOSAICOS.map((m, i) => ({ ...m, i })).filter((m) => !this.mascaras[m.i].limpa).sort((m, n) => hypot(m.x - q.x, m.z - q.z) - hypot(n.x - q.x, n.z - q.z)); a = l[0]; texto = `Lave os mosaicos  ·  ${3 - l.length}/3` }
      ny = SALA.chao
    } else { id = 'altar'; texto = this.terminada ? 'A água abre caminho' : 'Vá ao altar da raia'; a = ALTAR; ny = SALA.chao }
    const o = { id, texto, x: a.x, y: a.y, z: a.z, ny }
    if (this.mov.nadando) { // guiar pelo caminho, não através da rocha
      const norte = a.z < p.z, meio = (norte ? ROTA : [...ROTA].reverse()).find((r) => norte ? r[2] < p.z - 1.2 && r[2] > a.z + 1.5 : r[2] > p.z + 1.2 && r[2] < a.z - 1.5); if (meio) { o.x = meio[0]; o.y = meio[1]; o.z = meio[2]; o.ny = meio[1] }
    }
    return o
  }

  passo(dt, e = {}, az = 0) {
    dt = min(.05, max(0, dt)); this.tempo += dt; const t = this.tempo, m = this.mov; if (e.voltar || e.repor) this.voltar()
    this.concha = conchaAberta(t); this.medusas.forEach((q, i) => { q.y = medusaY(MEDUSAS[i], t); q.toque *= exp(-dt * 1.3); q.pausa = max(0, q.pausa - dt) })
    if (this.perolas.size === 2 && this.portao < 1 && (this.portao > 0 || hypot(m.pos.x, m.pos.z - PORTAO.z) < 11)) { this.marcar('portao'); this.portao = min(1, this.portao + dt / 2.4) }
    if (this.fimEm && t > this.fimEm && !this.terminada) { this.terminada = true; this.marcar('fim') }
    if (this.retorno > 0) { const a = this.retorno; this.retorno = max(0, a - dt); if (a > .23 && this.retorno <= .23) m.colocar(this.seguro); this.jato = null; return }
    m.passo(dt, this.pega ? { ...e, saltar: false, correr: false } : e, az); this.agir(dt, e, m.pos); this.observar(dt, m.pos)
  }

  agir(dt, e, p) {
    const agir = !!e.agir, toque = agir && !this.antesAgir; this.antesAgir = agir; if (!agir) this.solto = true
    if (this.pega && (this.mov.nadando || p.z > SALA.rampa[1] + 1.5)) this.pega = false
    if (toque && this.juntoBomba) { this.pega = true; this.solto = false; this.emitir('bomba') }
    this.jato = this.pega && this.solto && agir ? apontar(p, this.mov.angulo, e.mira) : null
    if (this.jato?.mosaico >= 0) { const i = this.jato.mosaico, k = this.mascaras[i]; if (!k.limpa) { k.lavar(this.jato.u, this.jato.v, dt * this.ritmo.jato); if (k.limpa) { this.emitir('mosaico', { indice: i }); if (this.limpos) { this.pega = false; this.jato = null; this.altar.ativo = true; this.marcar('raia') } } } }
    const a = this.altar; if (!a.ativo || a.voltas === 3) return
    this.medirFaixa(); a.angulo += dt * 2 * PI / this.ritmo.volta; if (a.angulo >= 2 * PI) { a.angulo -= 2 * PI; a.volta++ } a.trava = max(0, a.trava - dt)
    if (!toque || !this.juntoAltar) return
    const certo = !a.trava && a.angulo >= a.faixa[0] && a.angulo <= a.faixa[1] && a.volta !== a.ultima
    if (certo) { a.voltas++; a.ultima = a.volta } else a.trava = .9
    this.emitir('pulso', { certo, indice: a.voltas }); if (a.voltas === 3) this.fimEm = this.tempo + 2.6
  }

  observar(dt, p) {
    const m = this.mov
    MIUDAS.forEach((a, i) => { if (!this.miudas.has(i) && dist3(p, a) < 1.15) { this.miudas.add(i); this.emitir('miuda', { indice: i }) } })
    if (!this.perolas.has('nacar') && this.concha > this.ritmo.concha && dist3(p, PEROLA_NACAR) < 1.95) { this.perolas.add('nacar'); this.marcar('nacar') }
    if (!this.perolas.has('fogo') && dist3(p, PEROLA_FOGO) < 1.5) { this.perolas.add('fogo'); this.marcar('fogo') }
    if (m.nadando) MEDUSAS.forEach((q, i) => {
      const s = this.medusas[i], dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || .01, dy = p.y + .35 - s.y; if (d > q.r + this.ritmo.folga || dy > q.r * .7 || dy < -q.r * 1.9 || s.pausa) return
      const f = this.ritmo.medusa; m.vx = dx / d * f; m.vz = dz / d * f; m.vy += dy > 0 ? 1 : -.8; s.toque = 1; s.pausa = .7; this.emitir('medusa', { indice: i })
    })
    if (this.tempo > this.proximo && this.medusas.every((s) => s.toque < .3)) { this.proximo = this.tempo + .7; const h = altura(p.x, p.z); if (m.nadando ? p.y > h + .4 && p.y < tecto(p.x, p.z) - .02 + (naSala(p.x, p.z) ? .1 : 0) : m.noChao && p.y > SALA.agua + .3) this.seguro = { x: p.x, y: p.y, z: p.z, rumo: m.angulo } }
  }
}
