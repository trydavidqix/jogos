import { Olhos, baralhar, limitar, giro, sin, cos, atan2, exp, hypot, min, max, PI } from './base.js'
import { Voador } from './corpo.js'
import { altura, CATEDRAL, CONCHA, conchaAberta, PEROLA_NACAR } from '../fase3/plano.js'

export const INICIO = { x: 0, y: -6, z: 50, rumo: PI }
export const PARTES = ['a0', 'a1', 'a2', 'a3', 'a4', 'lanterna', 'concha']
export const AJUDA = [null, { alcance: 20, ouve: 4 }, { alcance: 17, ouve: 6 },
  { alcance: 14, ouve: 8 }, { alcance: 12, ouve: 10 }, { alcance: 10, ouve: 12 }]

// A chegada fica na borda da concha, de frente para a pérola.
const ENTRADA = { x: CONCHA.x, y: PEROLA_NACAR.y + .5, z: CONCHA.z + 2.3 }
const distancia = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const fundo = (x, z) => ({ x, y: altura(x, z) + .62, z })
export const ESCONDERIJOS = [
  [-3.8, 48], [3.7, 46.5], [-3.3, 42], [3.8, 40.5], [-3.9, 36], [3.4, 34.5],
  [-4.6, 30], [4.1, 28.5], [-3.7, 24], [4.7, 22.5], [-4.5, 18], [3.8, 16.5],
  [-3.6, 12], [4.3, 10.5],
].map(([x, z]) => fundo(x, z))

// Uma só partitura de movimentos alimenta tanto o ouvido quanto os anéis.
const ritmos = {
  amigo: { ciclo: 2.8, batidas: [0, .39], duracao: .11, vida: 1.24, forca: .77 },
  caranguejo: { ciclo: 6.7, batidas: [0, 1.31, 3.46, 4.27, 5.94], duracao: .09, vida: .94, forca: .53 },
  lanterna: { ciclo: 3.8, batidas: [0], duracao: .35, vida: 2.4, forca: 1 },
}
function desde(t, inicio, ciclo) {
  const d = t - inicio + 1e-9
  return d - Math.floor(d / ciclo) * ciclo
}
export function toque(ritmo, t) {
  const { ciclo, batidas, duracao } = ritmos[ritmo]
  for (const b of batidas) {
    const d = desde(t, b, ciclo)
    if (d < duracao) return 1 - d / duracao
  }
  return 0
}

const cores = [0xffb53f, 0x59dcca, 0xff8274, 0x8dbdff, 0xffdd72]
const formacao = [[-.67, .56], [.67, .56], [-1.22, -.05], [1.22, -.05], [0, -1.02]]
// Ao encarar o lanterna, as duas fileiras se fecham atrás de um focinho.
const gigante = [[-.47, 1.22], [.47, 1.22], [-.81, .86], [.81, .86], [0, 1.73]]
function ronda(a) {
  return { x: 2.6 * sin(a), y: CATEDRAL.chao + 2.8 + .72 * sin(a * 2),
    z: (CATEDRAL.z0 + CONCHA.z) / 2 + 8.5 * cos(a) }
}

// A sala do templo também exporta caixas. Só os cilindros da nave entram no Voador.
export function colisoresDaNave(lista) {
  return lista.filter(o => o.r > 0 && o.z + o.r >= 5 && o.z - o.r <= 55 && Math.abs(o.x) - o.r < 9.5)
}

export class JogoPeixe extends Olhos {
  constructor({ semente, colisores = [], ajuda = AJUDA[3] } = {}) {
    const lugar = {
      colisores: colisoresDaNave(colisores), chao: altura, teto: () => -1.6,
      dentro(p) {
        p.x = limitar(p.x, -9, 9)
        p.z = limitar(p.z, 6, 54)
      },
    }
    super('peixe', new Voador(lugar, { max: 4.4, marcha: .55, trava: 5, raio: .14 }), { semente, ajuda: ajuda ?? AJUDA[3] })
  }

  iniciar(R) {
    this.INICIO = INICIO
    this.PARTES = PARTES
    this.ligado = false
    this.anemonas = [[2.35, 51.4], [-.8, 37], [1.1, 25], [-1, 15]].map(([x, z]) => ({ ...fundo(x, z), r: .8 }))
    this.esconderijos = baralhar(ESCONDERIJOS, R).slice(0, 9).map((p, i) => ({
      ...p, i, ritmo: i < 5 ? 'amigo' : 'caranguejo', fase: R() * 2.8, descanso: 0, junto: false,
    }))
    this.amigos = []
    this.cardume = []
    this.uniao = 0
    this.centro = { ...INICIO }
    this.anguloRonda = 0
    this.lanterna = { ...ronda(0), rumo: PI / 2, ritmo: 'lanterna', fase: 0, procura: 0, zanga: 0, sono: false }
    this.fontes = [...this.esconderijos, this.lanterna]
    this.limparImpulso()
  }

  limparImpulso() {
    this.mov.curva = 0
    Object.assign(this.mov.empurrao, { x: 0, y: 0, z: 0 })
  }

  voltar() {
    this.limparImpulso()
    this.perigo = this.lanterna.zanga = this.lanterna.procura = 0
    Object.assign(this.centro, this.seguro)
    super.voltar()
    this.seguir(0, true)
  }

  get concha() { return this.terminada ? 1 : conchaAberta(this.tempo) }
  get objetivo() {
    const p = this.mov.pos
    let alvo = ENTRADA, id = 'concha', texto = 'Entre quando a concha abrir'
    if (this.amigos.length < 5) {
      id = 'amigos'
      texto = 'Dois toques e uma pausa'
      let menor = Infinity
      for (const a of this.esconderijos) {
        if (a.junto || a.ritmo !== 'amigo') continue
        const d = distancia(a, p)
        if (d < menor) { menor = d; alvo = a }
      }
    } else if (!this.lanterna.sono) {
      id = 'lanterna'
      texto = 'Chegue perto com o cardume'
      alvo = this.lanterna
    } else if (this.terminada) {
      id = 'fim'
      texto = 'Todo mundo de volta!'
    }
    return { id, x: alvo.x, y: alvo.y, z: alvo.z, texto, segredo: id === 'amigos' }
  }

  // A página pode consultar os anéis várias vezes sem disparar o som de novo.
  ondas(t = this.tempo) {
    const aneis = []
    if (!this.ligado) return aneis
    for (const a of this.fontes) {
      if (a.junto || a.descanso || a.sono || distancia(this.mov.pos, a) > this.ritmo.alcance) continue
      const { ciclo, batidas, vida, forca } = ritmos[a.ritmo]
      for (const b of batidas) {
        const idade = desde(t + a.fase, b, ciclo) / vida
        if (idade < 1) aneis.push({ x: a.x, y: a.y, z: a.z, idade, ritmo: a.ritmo, forca })
      }
    }
    return aneis
  }

  escutar(dt) {
    for (const a of this.fontes) {
      if (a.junto || a.sono) continue
      if (a.descanso) { a.descanso = max(0, a.descanso - dt); continue }
      if (!this.ligado) continue
      const dist = distancia(this.mov.pos, a)
      if (dist > this.ritmo.alcance) continue
      const { ciclo, batidas } = ritmos[a.ritmo]
      for (const b of batidas) {
        if (desde(this.tempo + a.fase, b, ciclo) < dt) {
          this.emitir('onda', { ritmo: a.ritmo, dist })
        }
      }
    }
  }

  juntar(a) {
    a.junto = true
    this.amigos.push(a.i)
    this.cardume.push({ x: a.x, y: a.y, z: a.z, rumo: this.mov.rumo, cor: cores[a.i] })
  }

  chamar() {
    const m = this.mov
    const a = this.esconderijos.find(o => !o.junto && !o.descanso && distancia(o, m.pos) < 1.5)
    if (!a) return
    if (a.ritmo === 'amigo') {
      this.juntar(a)
      this.emitir('certo')
      this.emitir('juntou', { i: a.i })
      this.fazer('a' + (this.amigos.length - 1))
    } else {
      a.descanso = 4
      m.empurrao.x = -sin(m.rumo) * 3.7
      m.empurrao.z = -cos(m.rumo) * 3.7
      this.emitir('errado')
    }
  }

  seguir(dt, imediato = false) {
    // O centro e a direção têm inércia. Mesmo numa meia-volta os lados não trocam.
    const c = this.centro, m = this.mov, k = imediato ? 1 : 1 - exp(-dt * 7)
    for (const eixo of ['x', 'y', 'z']) c[eixo] += (m.pos[eixo] - c[eixo]) * k
    c.rumo += giro(m.rumo - c.rumo) * (1 - exp(-dt * 4))
    const dx = sin(c.rumo), dz = cos(c.rumo)
    const reunir = this.amigos.length === 5 && distancia(m.pos, this.lanterna) < 7
    this.uniao += (+reunir - this.uniao) * k
    for (const [i, a] of this.cardume.entries()) {
      const lado = formacao[i][0] * (1 - this.uniao) + gigante[i][0] * this.uniao
      const frente = formacao[i][1] * (1 - this.uniao) + gigante[i][1] * this.uniao
      a.x += (c.x + lado * dz + frente * dx - a.x) * k
      a.z += (c.z - lado * dx + frente * dz - a.z) * k
      a.y += (c.y + .14 * sin(this.tempo * 2 + i) - a.y) * k
      a.rumo = giro(a.rumo + giro(c.rumo - a.rumo) * k)
      for (let h = 0; h < i; h++) {
        const b = this.cardume[h], x = a.x - b.x, z = a.z - b.z, d = hypot(x, z)
        if (d < .5) {
          a.x = b.x + (d ? x / d : 1) * .5
          a.z = b.z + (d ? z / d : 0) * .5
        }
      }
      a.y = limitar(a.y, altura(a.x, a.z) + .35, -1.72)
    }
  }

  vigiar(dt, abrigo) {
    const l = this.lanterna, m = this.mov, d = distancia(l, m.pos)
    if (l.sono) return
    if (this.amigos.length === 5 && d <= 3.8) {
      this.perigo = l.procura = l.zanga = 0
      l.rumo = atan2(m.pos.x - l.x, m.pos.z - l.z)
      l.sono = true
      this.emitir('certo')
      this.fazer('lanterna')
      return
    }
    const forca = min(1, m.velocidade / m.maxima)
    const ouviu = !abrigo && m.velocidade >= .35 && d < this.ritmo.ouve * forca
    l.procura = ouviu ? 1 : max(0, l.procura - dt / 2)
    l.zanga += (l.procura - l.zanga) * (1 - exp(-dt * 3))
    this.perigo = l.procura * (1 - min(1, d / this.ritmo.ouve))
    if (ouviu && d < 1.2) { this.voltar(); return }
    // Ao parar, a última onda se desfaz. O lanterna não segue um peixe em silêncio.
    let alvo
    if (ouviu) alvo = m.pos
    else {
      this.anguloRonda = (this.anguloRonda + dt * .22) % (2 * PI)
      alvo = ronda(this.anguloRonda)
    }
    const x = alvo.x - l.x, y = alvo.y - l.y, z = alvo.z - l.z
    const k = min(1, dt * (ouviu ? 2.65 : 2) / (hypot(x, y, z) || 1))
    l.x = limitar(l.x + x * k, -5.3, 5.3)
    l.z = limitar(l.z + z * k, CONCHA.z + 3, CATEDRAL.z0 + 1)
    l.y = limitar(l.y + y * k, altura(l.x, l.z) + 1.28, -3.4)
    l.rumo = giro(l.rumo + giro(atan2(x, z) - l.rumo) * (1 - exp(-dt * 4)))
  }

  andar(dt, e) {
    this.mov.passo(dt, e)
    const p = this.mov.pos
    const abrigo = this.anemonas.find(a => distancia(a, p) <= a.r)
    if (abrigo) this.seguro = { ...abrigo, rumo: this.mov.rumo }
    this.escutar(dt)
    if (e.agiu) this.chamar()
    this.seguir(dt)
    this.vigiar(dt, abrigo)
    if (this.lanterna.sono && this.concha > .65 &&
        (distancia(p, ENTRADA) < 1 || distancia(p, PEROLA_NACAR) < CONCHA.r)) {
      this.fazer('concha')
    }
  }

  estado() {
    return { semente: this.semente, amigos: [...this.amigos], feitos: [...this.feitos] }
  }

  repor(d) {
    if (!Number.isInteger(d?.semente) || d.semente < 0 || d.semente > 0xffffffff ||
        !Array.isArray(d.amigos) || d.amigos.length > 5 || new Set(d.amigos).size !== d.amigos.length ||
        !Array.from(d.amigos).every(i => Number.isInteger(i) && i >= 0 && i < 5) || !Array.isArray(d.feitos)) return false
    const n = d.feitos.length
    if (n < d.amigos.length || n > (d.amigos.length === 5 ? 7 : d.amigos.length) ||
        !Array.from(d.feitos).every((parte, i) => parte === PARTES[i])) return false
    this.reiniciar(d.semente)
    for (const i of d.amigos) this.juntar(this.esconderijos[i])
    this.seguir(0, true)
    this.feitos = new Set(d.feitos)
    this.lanterna.sono = this.feitos.has('lanterna')
    return true
  }
}
