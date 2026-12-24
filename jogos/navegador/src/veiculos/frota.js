// Frota de veículos no mapa do Mar de Âmbar (mundo.html).
// - `Frota`: regras puras sem Three.js nem DOM (passo fixo 1/120 s, paridade 30/144 fps).
// - `criarFrota(cena, regras)`: carregamento sob demanda (< 45 m), assentos para o herói
//   (piloto e copiloto originais escondidos), câmera por veículo e <= 12 chamadas / <= 60k tris.
//
// Lugares no arquipélago (herói ~1 m):
// - Kart: Porto das Velas (-3, -5), na relva ao lado do caminho da ponte central.
// - Barco: praia sul do Porto (1.5, 10.6), flutuando junto à areia para entrar/sair fácil.
// - Nave: Alto do Moinho (0, -32.5), clareira plana virada para os aros dourados (-Z).
// - Vagonete: deixado fora do arquipélago porque todas as 5 ilhas (r = 9..12 m) têm
//   pontes, casas, cristais, picos e quedas d'água sem espaço para um trilho fechado limpo.

import { Kart } from './kart.js'
import { Barco } from './barco.js'
import { Nave } from './nave.js'
import { mar } from '../mapa/lugares.js'
import { piso as pisoPadrao } from '../mapa/relevo.js'

const { sin, cos, abs, min, max, hypot, exp } = Math

export const PASSO = 1 / 120
export const DIST_ENTRAR = 1.6
export const DIST_CARGA = 45
export const DIST_VISIVEL = 52
export const VEL_MAX_SAIR = 3.5

const EPS = 1e-12
const num = (v, padrao = 0) => (Number.isFinite(v) ? v : padrao)

// Origens e escalas adaptadas ao herói (~1 m) e às pontes (2,26 m de largura)
export const ORIGENS = Object.freeze({
  kart: Object.freeze({
    id: 'kart', nome: 'Kart',
    x: -3, z: -5, angulo: 2.36,
    escala: 0.78, raio: 0.85,
    assentoPadrao: [0.29, 0.34, -0.08],
    camera: Object.freeze({ distancia: 4.4, altura: 2.0, avanco: 1.8 }),
    url: 'veiculos/kart1.glb',
  }),
  barco: Object.freeze({
    id: 'barco', nome: 'Barco',
    x: 1.5, z: 10.6, angulo: 0,
    escala: 0.82, raio: 1.05,
    assentoPadrao: [0.22, 0.42, -0.62],
    camera: Object.freeze({ distancia: 5.8, altura: 2.5, avanco: 2.2 }),
    url: 'veiculos/barco1.glb',
  }),
  nave: Object.freeze({
    id: 'nave', nome: 'Nave-estrela',
    x: 0, z: -32.5, angulo: Math.PI,
    escala: 0.78, raio: 1.05,
    assentoPadrao: [0, 0.38, 0.30],
    camera: Object.freeze({ distancia: 6.4, altura: 2.4, avanco: 2.8 }),
    url: 'veiculos/nave1.glb',
  }),
})

export const ORDEM_FROTA = Object.freeze(['kart', 'barco', 'nave'])

const CAMERAS_EXTRA = Object.freeze({
  vagonete: Object.freeze({ distancia: 5.0, altura: 2.2, avanco: 2.2 }),
})

// Pontos de teste ao redor do casco para não atravessar obstáculos ou bordas
const CASCO_4 = Object.freeze([[1, 0], [-1, 0], [0, 1], [0, -1]])

export class Frota {
  constructor({ piso = pisoPadrao, bloqueado = () => false, onda = () => 0 } = {}) {
    this._pisoRaw = typeof piso === 'function' ? piso : pisoPadrao
    this._bloqRaw = typeof bloqueado === 'function' ? bloqueado : () => false
    this._ondaRaw = typeof onda === 'function' ? onda : () => 0

    this._tempo = 0
    this._acum = 0
    this._ativoId = null
    this._modelos = new Map()
    this.veiculos = []

    this._inicializar()
  }

  _piso(x, z) {
    const h = this._pisoRaw(x, z)
    return typeof h === 'number' && Number.isFinite(h) ? h : null
  }

  _bloqueado(x, z, y) {
    return Boolean(this._bloqRaw(x, z, y))
  }

  _onda(x, z, t = this._tempo) {
    const h = this._ondaRaw(x, z, t)
    return typeof h === 'number' && Number.isFinite(h) ? h : 0
  }

  _soloOuMar(x, z, t = this._tempo) {
    const h = this._piso(x, z)
    return h !== null ? h : this._onda(x, z, t)
  }

  _inicializar() {
    this.veiculos = []
    this._modelos.clear()

    // 1) Kart — adaptado ao herói (~1 m) e pontes (2,26 m)
    const ok = ORIGENS.kart
    const kartF = new Kart({
      altura: (x, z) => this._piso(x, z) ?? this._modelos.get('kart')?.y ?? 0,
      raio: Infinity,
      x: ok.x, z: ok.z, angulo: ok.angulo,
      escala: ok.escala,
      velMax: 8.5, velTurbo: 12.5, velRe: 3.5, acel: 11, acelTurbo: 18, giro: 2.35,
    })
    const regK = {
      id: ok.id, nome: ok.nome, raio: ok.raio, escala: ok.escala,
      x: ok.x, y: this._piso(ok.x, ok.z) ?? 0, z: ok.z,
      angulo: ok.angulo, inclinacao: 0, rolagem: 0, velocidade: 0,
      _fisica: kartF,
    }
    this._modelos.set('kart', regK)
    this.veiculos.push(regK)

    // 2) Barco — só anda na água, encosta nas praias
    const ob = ORIGENS.barco
    const barcoF = new Barco({
      onda: (x, z, t) => this._onda(x, z, t),
      raio: Infinity,
      x: ob.x, z: ob.z, angulo: ob.angulo,
      escala: ob.escala,
      velBase: 7.2, velRe: 3.0, ventoTurbo: 5.2, ventoNormal: 1.8, giro: 1.95,
    })
    const regB = {
      id: ob.id, nome: ob.nome, raio: ob.raio, escala: ob.escala,
      x: ob.x, y: this._onda(ob.x, ob.z, 0), z: ob.z,
      angulo: ob.angulo, inclinacao: 0, rolagem: 0, velocidade: 0,
      _fisica: barcoF,
    }
    this._modelos.set('barco', regB)
    this.veiculos.push(regB)

    // 3) Nave-estrela — voa entre 1,5 e 22 m sobre o chão e pousa em sítios planos
    const on = ORIGENS.nave
    const hNave = this._soloOuMar(on.x, on.z, 0)
    const naveF = new Nave({
      solo: (x, z) => this._soloOuMar(x, z, this._tempo),
      raio: Infinity,
      x: on.x, y: hNave, z: on.z, angulo: on.angulo,
      velMax: 12.5, velTurbo: 18.5, velRe: 5.0, velSubir: 6.5, giro: 2.1,
      alturaMin: 1.5, alturaMax: 22.0, tetoRelativo: true,
    })
    naveF.y = hNave
    const regN = {
      id: on.id, nome: on.nome, raio: on.raio, escala: on.escala,
      x: on.x, y: hNave, z: on.z,
      angulo: on.angulo, inclinacao: 0, rolagem: 0, velocidade: 0,
      pousada: true,
      _fisica: naveF,
    }
    this._modelos.set('nave', regN)
    this.veiculos.push(regN)

    for (const id of ORDEM_FROTA) this.repor(id)
  }

  get ativo() {
    return this._ativoId ? (this._modelos.get(this._ativoId) ?? null) : null
  }

  /** O que `motores.js` precisa de saber do veículo ativo. */
  som(acelerar = 0) {
    const v = this.ativo
    if (!v) return null
    const f = v._fisica
    return {
      velocidade: f.velocidade, velMax: f.velMax ?? f.velBase, acelerar,
      turbo: f.turbo && !v.pousada, energia: f.energia, pousada: v.pousada,
      // No ar, a nave está a voar: só o kart e o barco perdem o chão.
      noChao: v.id === 'nave' ? v.pousada : f.noChao, noMar: f.noMar,
      vela: f.vela, derrapa: f.derrapa,
    }
  }

  obter(id) {
    return this._modelos.get(id) ?? null
  }

  /** Devolve id do veículo a menos de 1,6 m do casco, ou null. */
  perto(pos) {
    if (!pos) return null
    const px = num(pos.x, NaN), pz = num(pos.z, NaN)
    if (!Number.isFinite(px) || !Number.isFinite(pz)) return null
    const temY = typeof pos.y === 'number' && Number.isFinite(pos.y)
    let melhorId = null
    let melhorDist = Infinity
    for (const v of this.veiculos) {
      if (temY && abs(pos.y - v.y) > 2.6) continue
      const folga = hypot(px - v.x, pz - v.z) - v.raio
      if (folga < DIST_ENTRAR && folga < melhorDist) {
        melhorDist = folga
        melhorId = v.id
      }
    }
    return melhorId
  }

  /** Entra no veículo indicado e torna-o o ativo. */
  entrar(id) {
    const v = this._modelos.get(id)
    if (!v) return null
    this._ativoId = v.id
    return v
  }

  /** Tenta sair num sítio pisável e livre ao lado; devolve {x,y,z,angulo} ou null. */
  sair() {
    const v = this.ativo
    if (!v) return null
    const f = v._fisica
    const rap = hypot(f.vx ?? 0, f.vz ?? 0)
    if (rap > VEL_MAX_SAIR || abs(v.velocidade) > VEL_MAX_SAIR) return null

    if (v.id === 'nave') {
      const chao = this._piso(v.x, v.z)
      if (chao === null) return null
      if (!v.pousada && v.y - chao > 1.55) return null
    }

    const fx = sin(v.angulo), fz = cos(v.angulo)
    const rx = -cos(v.angulo), rz = sin(v.angulo)
    const dirs = [
      [rx, rz], [-rx, -rz],
      [-fx, -fz], [fx, fz],
      [(rx - fx) * 0.707, (rz - fz) * 0.707],
      [(-rx - fx) * 0.707, (-rz - fz) * 0.707],
      [(rx + fx) * 0.707, (rz + fz) * 0.707],
      [(-rx + fx) * 0.707, (-rz + fz) * 0.707],
    ]
    const dists = [v.raio + 0.55, v.raio + 0.95, v.raio + 1.45, v.raio + 2.0]

    for (const d of dists) {
      for (const [dx, dz] of dirs) {
        const ex = v.x + dx * d
        const ez = v.z + dz * d
        const ey = this._piso(ex, ez)
        if (ey === null) continue
        if (abs(ey - v.y) > 1.85) continue
        if (this._bloqueado(ex, ez, ey)) continue
        // Parar o veículo no lugar onde está
        f.vx = 0; f.vz = 0; f.vy = 0
        if (v.id === 'nave') {
          const chao = this._piso(v.x, v.z)
          if (chao !== null) { f.y = chao; v.y = chao; v.pousada = true }
          f.inclina = 0; f.rola = 0
        }
        v.velocidade = 0
        this._sincronizar(v)
        this._ativoId = null
        return { x: ex, y: ey, z: ez, angulo: v.angulo }
      }
    }
    return null
  }

  /** Volta o veículo `id` (ou todos se omitido) ao lugar de origem, parado. */
  repor(id) {
    const lista = id ? [this._modelos.get(id)].filter(Boolean) : this.veiculos
    for (const v of lista) {
      const o = ORIGENS[v.id]
      if (!o) continue
      const f = v._fisica
      if (v.id === 'kart') {
        const h = this._piso(o.x, o.z) ?? 0
        f.repor(o.x, o.z, o.angulo)
        f.y = h
      } else if (v.id === 'barco') {
        f.repor(o.x, o.z, o.angulo)
        f.y = this._onda(o.x, o.z, this._tempo)
      } else if (v.id === 'nave') {
        const h = this._soloOuMar(o.x, o.z, this._tempo)
        f.repor(o.x, o.z, o.angulo, h)
        f.y = h
        f.inclina = 0; f.rola = 0
        v.pousada = true
      }
      this._sincronizar(v)
    }
  }

  _sincronizar(v) {
    const f = v._fisica
    v.x = f.x
    v.y = f.y
    v.z = f.z
    v.angulo = f.angulo
    v.inclinacao = f.inclina ?? 0
    v.rolagem = f.rola ?? 0
    v.velocidade = f.velocidade ?? 0
  }

  /** Verifica se (x, z) é chão pisável, livre e sem degrau íngreme para o kart. */
  _kartValido(x, z, yRef) {
    const h = this._piso(x, z)
    if (h === null) return false
    if (h - yRef > 0.55) return false
    if (this._bloqueado(x, z, h)) return false
    const r = 0.42
    for (let i = 0; i < CASCO_4.length; i++) {
      const qx = x + CASCO_4[i][0] * r
      const qz = z + CASCO_4[i][1] * r
      const qh = this._piso(qx, qz)
      if (qh === null) return false
      if (qh - h > 0.55) return false
      if (this._bloqueado(qx, qz, qh)) return false
    }
    return true
  }

  /** Verifica se (x, z) é água livre (não terra, não bloqueado, dentro do mar). */
  _aguaValida(x, z, y) {
    if (x < mar.esquerda + 1.5 || x > mar.direita - 1.5 || z < mar.norte + 1.5 || z > mar.sul - 1.5) return false
    if (this._piso(x, z) !== null) return false
    if (this._bloqueado(x, z, y)) return false
    const r = 0.50
    for (let i = 0; i < CASCO_4.length; i++) {
      const qx = x + CASCO_4[i][0] * r
      const qz = z + CASCO_4[i][1] * r
      if (this._piso(qx, qz) !== null) return false
      if (this._bloqueado(qx, qz, y)) return false
    }
    return true
  }

  /** Verifica se (x, z) é um sítio plano e pisável para pouso da nave. */
  _planoParaPouso(x, z) {
    const h = this._piso(x, z)
    if (h === null) return false
    if (this._bloqueado(x, z, h)) return false
    const r = 0.65
    for (let i = 0; i < CASCO_4.length; i++) {
      const qx = x + CASCO_4[i][0] * r
      const qz = z + CASCO_4[i][1] * r
      const qh = this._piso(qx, qz)
      if (qh === null) return false
      if (abs(qh - h) > 0.28) return false
      if (this._bloqueado(qx, qz, qh)) return false
    }
    return true
  }

  /** Verifica bloqueio horizontal da nave no ar. */
  _naveBloqueada(x, z, y) {
    if (x < mar.esquerda - 2 || x > mar.direita + 2 || z < mar.norte - 2 || z > mar.sul + 2) return true
    if (this._bloqueado(x, z, y)) return true
    const r = 0.62
    for (let i = 0; i < CASCO_4.length; i++) {
      if (this._bloqueado(x + CASCO_4[i][0] * r, z + CASCO_4[i][1] * r, y)) return true
    }
    return false
  }

  /** Avança simulação em passo fixo 1/120 s (igual a 30 e 144 fps). */
  passo(dt, entrada = {}) {
    const h = Number.isFinite(dt) && dt > 0 ? min(dt, 0.05) : 0
    this._acum += h
    while (this._acum + EPS >= PASSO) {
      this._acum -= PASSO
      this._passoFixo(PASSO, entrada)
    }
    return this.ativo
  }

  _passoFixo(dt, entrada) {
    this._tempo += dt
    const ex = num(entrada?.x, 0)
    const ez = num(entrada?.z, 0)
    const saltar = Boolean(entrada?.saltar)
    const correr = Boolean(entrada?.correr)
    const segurarSalto = Boolean(entrada?.segurarSalto)
    const descerExtra = Boolean(entrada?.descer || entrada?.deslizar)

    // Barco parado balança suavemente na onda mesmo sem piloto
    const barco = this._modelos.get('barco')
    if (barco && this._ativoId !== 'barco') {
      const f = barco._fisica
      f.tempo = this._tempo
      const s = f.superficie(f.x, f.z, f.angulo, this._tempo)
      f.y = s.g
      f.inclina += (s.inclina - f.inclina) * (1 - exp(-8 * dt))
      f.rola += (s.rola - f.rola) * (1 - exp(-8 * dt))
      f.vx = 0; f.vz = 0; f.vy = 0
      this._sincronizar(barco)
    }

    const v = this.ativo
    if (!v) return

    if (v.id === 'kart') {
      this._passoKart(v, dt, { acelerar: ez, direcao: ex, travar: saltar || segurarSalto, turbo: correr })
    } else if (v.id === 'barco') {
      this._passoBarco(v, dt, { acelerar: ez, direcao: ex, travar: saltar || segurarSalto, turbo: correr })
    } else if (v.id === 'nave') {
      this._passoNave(v, dt, { x: ex, z: ez, saltar, correr, segurarSalto, descerExtra })
    }
  }

  _passoKart(v, dt, e) {
    const f = v._fisica
    const px = f.x, pz = f.z, py = f.y
    f.um(dt, e)
    const nx = f.x, nz = f.z

    // A ponta que avança também precisa de chão: as rodas não ficam no ar sobre a água.
    const anda = hypot(nx - px, nz - pz)
    const ponta = anda > 1e-7 ? 0.8 / anda : 0
    const semChao = ponta > 0 && this._piso(nx + (nx - px) * ponta, nz + (nz - pz) * ponta) === null

    if (semChao) {
      f.x = px; f.z = pz
      f.vx = 0; f.vz = 0
    } else if (!this._kartValido(nx, nz, py)) {
      if (abs(nx - px) > 1e-7 && this._kartValido(nx, pz, py)) {
        f.x = nx; f.z = pz; f.vz = 0; f.vx *= 0.8
      } else if (abs(nz - pz) > 1e-7 && this._kartValido(px, nz, py)) {
        f.x = px; f.z = nz; f.vx = 0; f.vz *= 0.8
      } else {
        f.x = px; f.z = pz
        f.vx = 0; f.vz = 0
      }
    }
    const chao = this._piso(f.x, f.z)
    if (chao !== null) {
      if (f.noChao || f.y <= chao + 0.02) {
        f.y = chao
        f.noChao = true
        if (f.vy < 0) f.vy = 0
      }
    }
    this._sincronizar(v)
  }

  _passoBarco(v, dt, e) {
    const f = v._fisica
    const px = f.x, pz = f.z
    f.um(dt, e)
    const nx = f.x, nz = f.z

    if (!this._aguaValida(nx, nz, f.y)) {
      if (abs(nx - px) > 1e-7 && this._aguaValida(nx, pz, f.y)) {
        f.x = nx; f.z = pz; f.vz = 0; f.vx *= 0.8
      } else if (abs(nz - pz) > 1e-7 && this._aguaValida(px, nz, f.y)) {
        f.x = px; f.z = nz; f.vx = 0; f.vz *= 0.8
      } else {
        f.x = px; f.z = pz
        f.vx = 0; f.vz = 0
      }
      const s = f.superficie(f.x, f.z, f.angulo, f.tempo)
      f.y = s.g
    }
    this._sincronizar(v)
  }

  _passoNave(v, dt, { x, z, saltar, correr, segurarSalto, descerExtra }) {
    const f = v._fisica
    const querSubir = saltar || segurarSalto
    const querPousar = descerExtra || (correr && z <= 0.15) || (z < -0.25 && hypot(f.vx, f.vz) < 2.6)

    // Pousada no chão plano: decola ao subir ou acelerar à frente
    if (v.pousada) {
      const chao = this._soloOuMar(f.x, f.z, this._tempo)
      if (querSubir || z > 0.15) {
        v.pousada = false
        f.y = max(f.y, chao + 0.12)
        f.vy = 5.5
      } else {
        f.vx = 0; f.vz = 0; f.vy = 0
        f.y = chao
        f.inclina += (0 - f.inclina) * (1 - exp(-10 * dt))
        f.rola += (0 - f.rola) * (1 - exp(-10 * dt))
        this._sincronizar(v)
        return
      }
    }

    const px = f.x, pz = f.z, py = f.y
    const soloAntes = this._soloOuMar(px, pz, this._tempo)
    const podePousar = querPousar && !querSubir && this._planoParaPouso(px, pz)
    const turboVoo = correr && z > 0.15

    // Permitir descer até o chão só quando quer pousar em sítio plano; senão piso rígido de 1,5 m!
    f.alturaMin = podePousar ? 0 : 1.5
    f.alturaMax = 22.0
    f.tetoRelativo = true

    f.um(dt, {
      acelerar: podePousar && z <= 0 ? 0 : z,
      direcao: x,
      subir: querSubir,
      descer: querPousar && !querSubir,
      turbo: turboVoo,
    })

    // Travagem suave horizontal ao pousar
    if (podePousar) {
      const k = exp(-6.5 * dt)
      f.vx *= k; f.vz *= k
    }

    // Bloqueio contra pedras/construções/bordas no ar
    if (this._naveBloqueada(f.x, f.z, f.y)) {
      if (abs(f.x - px) > 1e-7 && !this._naveBloqueada(f.x, pz, f.y)) {
        f.z = pz; f.vz = 0
      } else if (abs(f.z - pz) > 1e-7 && !this._naveBloqueada(px, f.z, f.y)) {
        f.x = px; f.vx = 0
      } else {
        f.x = px; f.z = pz; f.vx = 0; f.vz = 0
      }
    }

    const soloAgora = this._soloOuMar(f.x, f.z, this._tempo)
    const planoAgora = podePousar && this._planoParaPouso(f.x, f.z)
    const minY = planoAgora ? soloAgora : soloAgora + 1.5
    const maxY = soloAgora + 22.0

    // Subida inicial de decolagem garante entrar logo na faixa [1.5..22] quando não pousando
    if (!planoAgora && py < soloAntes + 1.5 && f.y < minY) {
      f.y = min(minY, max(f.y, py + 7.0 * dt))
      if (f.y >= minY) f.vy = max(0, f.vy)
    } else if (f.y < minY) {
      f.y = minY
      if (f.vy < 0) f.vy = 0
    }
    if (f.y > maxY) {
      f.y = maxY
      if (f.vy > 0) f.vy = 0
    }

    if (planoAgora && f.y <= soloAgora + 0.08 && hypot(f.vx, f.vz) < 2.8) {
      v.pousada = true
      f.y = soloAgora
      f.vx = 0; f.vz = 0; f.vy = 0
      f.inclina = 0; f.rola = 0
    }

    this._sincronizar(v)
  }
}

// ---------------------------------------------------------------- RENDERIZAÇÃO LEVE PARA MUNDO.HTML
// Carrega cada veículo só a < 45 m do herói/câmera e funde malhas estáticas por veículo
// (1–2 chamadas de desenho por veículo => <= 6–7 chamadas e <= 30k triângulos no total).

function amostrarCanvas(imagem) {
  if (typeof document === 'undefined' || !imagem) return null
  const w = imagem.width || imagem.naturalWidth || 0
  const h = imagem.height || imagem.naturalHeight || 0
  if (!w || !h) return null
  try {
    const cw = min(64, w), ch = min(64, h)
    const c = document.createElement('canvas')
    c.width = cw; c.height = ch
    const ctx = c.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(imagem, 0, 0, cw, ch)
    return { data: ctx.getImageData(0, 0, cw, ch).data, w: cw, h: ch }
  } catch {
    return null
  }
}

function srgbParaLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function prepararGeometriaComCor(T, mesh, matriz, cachePix) {
  const raw = mesh.geometry
  if (!raw || !raw.attributes?.position) return null
  const geo = raw.index ? raw.toNonIndexed() : raw.clone()
  geo.applyMatrix4(matriz)
  if (!geo.attributes.normal) geo.computeVertexNormals()
  // Manter só position e normal antes de fundir (evita incompatibilidade de atributos entre malhas)
  for (const k of Object.keys(geo.attributes)) {
    if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k)
  }

  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
  const cor = mat?.color ? mat.color.clone() : new T.Color(0xd8dfe6)
  let pix = null
  if (mat?.map?.image) {
    if (!cachePix.has(mat.map)) cachePix.set(mat.map, amostrarCanvas(mat.map.image))
    pix = cachePix.get(mat.map)
  }

  const pos = geo.attributes.position
  const uv = raw.attributes.uv
  const rawIdx = raw.index
  const cores = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    let r = cor.r, g = cor.g, b = cor.b
    if (pix && uv) {
      const ui = rawIdx ? rawIdx.getX(i) : i
      const u = ((uv.getX(ui) % 1) + 1) % 1
      const v = ((1 - (uv.getY(ui) % 1)) + 1) % 1
      const ix = min(pix.w - 1, Math.max(0, Math.floor(u * (pix.w - 1))))
      const iy = min(pix.h - 1, Math.max(0, Math.floor(v * (pix.h - 1))))
      const o = (iy * pix.w + ix) * 4
      r *= srgbParaLinear(pix.data[o] / 255)
      g *= srgbParaLinear(pix.data[o + 1] / 255)
      b *= srgbParaLinear(pix.data[o + 2] / 255)
    }
    cores[i * 3] = r
    cores[i * 3 + 1] = g
    cores[i * 3 + 2] = b
  }
  geo.setAttribute('color', new T.BufferAttribute(cores, 3))
  return geo
}

function fundirSubarvore(T, mergeGeometries, raizObj, excluirSet = new Set(), cachePix = new Map()) {
  raizObj.updateMatrixWorld(true)
  const invRaiz = raizObj.matrixWorld.clone().invert()
  const geos = []
  const mTmp = new T.Matrix4()

  raizObj.traverse((o) => {
    if (!o.isMesh || !o.visible) return
    let cur = o
    while (cur && cur !== raizObj) {
      if (excluirSet.has(cur) || cur.visible === false) return
      cur = cur.parent
    }
    mTmp.multiplyMatrices(invRaiz, o.matrixWorld)
    const g = prepararGeometriaComCor(T, o, mTmp, cachePix)
    if (g) geos.push(g)
  })
  if (!geos.length) return null
  const unida = mergeGeometries(geos, false)
  for (const g of geos) g.dispose()
  return unida
}

function liberarGlb(obj, manterMats = null) {
  obj.traverse((o) => {
    if (!o.isMesh) return
    o.geometry?.dispose?.()
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats) {
      if (!m || manterMats?.has(m)) continue
      m.map?.dispose?.(); m.normalMap?.dispose?.(); m.roughnessMap?.dispose?.()
      m.dispose?.()
    }
  })
}

/**
 * Monta os veículos da Frota na cena do mapa (mundo.html), carregando cada GLB sob demanda
 * (< 45 m), mantendo piloto/copiloto originais escondidos e orçamento <= 12 chamadas / <= 60k tris.
 */
export async function criarFrota(cena, regras = {}) {
  const [T, { GLTFLoader }, { mergeGeometries }] = await Promise.all([
    import('three'),
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/utils/BufferGeometryUtils.js'),
  ])

  const frota = new Frota(regras)
  const loader = new GLTFLoader()
  const raizGeral = new T.Group()
  raizGeral.name = 'frota_veiculos'
  cena.add(raizGeral)

  const entradas = new Map()
  const disposables = []
  let desligado = false

  for (const v of frota.veiculos) {
    const o = ORIGENS[v.id]
    const raiz = new T.Group()
    raiz.name = `veiculo_${v.id}`
    raiz.rotation.order = 'YXZ'
    raiz.position.set(v.x, v.y, v.z)
    raiz.rotation.set(-v.inclinacao, v.angulo, v.rolagem)

    // Assento do condutor sem escala (1:1) virado para +Z para encaixar o herói
    const assento = new T.Object3D()
    assento.name = `assento_${v.id}`
    assento.position.set(...o.assentoPadrao)
    raiz.add(assento)

    // Subgrupo escalado para o modelo 3D
    const corpo = new T.Group()
    corpo.scale.setScalar(o.escala)
    raiz.add(corpo)

    raizGeral.add(raiz)
    entradas.set(v.id, {
      id: v.id, v, origem: o, raiz, assento, corpo,
      estado: 'ocioso', // 'ocioso' | 'carregando' | 'pronto' | 'erro'
      extras: null,
      chamadas: 0,
      triangulos: 0,
    })
  }

  async function carregarModelo(item) {
    if (item.estado !== 'ocioso' || desligado) return
    item.estado = 'carregando'
    try {
      const gltf = await loader.loadAsync(item.origem.url)
      if (desligado) { liberarGlb(gltf.scene); return }

      const cenaGlb = gltf.scene
      cenaGlb.updateMatrixWorld(true)

      // Alinhar assento do herói exatamente na ancora_piloto (em escala real) e esconder piloto/copiloto
      const ap = cenaGlb.getObjectByName('ancora_piloto')
      const ac = cenaGlb.getObjectByName('ancora_copiloto')
      if (ap) {
        const pLocal = new T.Vector3()
        ap.getWorldPosition(pLocal)
        cenaGlb.worldToLocal(pLocal)
        item.assento.position.copy(pLocal).multiplyScalar(item.origem.escala)
        ap.visible = false
      }
      if (ac) ac.visible = false

      const cachePix = new Map()
      const matBase = new T.MeshStandardMaterial({
        vertexColors: true, roughness: 0.40, metalness: 0.24,
      })
      disposables.push(matBase)

      const excluir = new Set()
      const manterMats = new Set()
      if (ap) excluir.add(ap)
      if (ac) excluir.add(ac)

      if (item.id === 'kart') {
        // 1 chamada: carroceria + 1 chamada: InstancedMesh com as 4 rodas girando/esterçando
        const nomesRodas = ['roda_TE', 'roda_TD', 'roda_FE', 'roda_FD']
        const rodasNos = nomesRodas.map((k) => cenaGlb.getObjectByName(k)).filter(Boolean)
        for (const r of rodasNos) excluir.add(r)

        const geoCorpo = fundirSubarvore(T, mergeGeometries, cenaGlb, excluir, cachePix)
        if (geoCorpo) {
          disposables.push(geoCorpo)
          const mCorpo = new T.Mesh(geoCorpo, matBase)
          mCorpo.castShadow = mCorpo.receiveShadow = true
          item.corpo.add(mCorpo)
          item.chamadas += 1
          item.triangulos += geoCorpo.attributes.position.count / 3
        }

        if (rodasNos.length === 4) {
          const geoRoda = fundirSubarvore(T, mergeGeometries, rodasNos[0], new Set(), cachePix)
          if (geoRoda) {
            disposables.push(geoRoda)
            const invCena = cenaGlb.matrixWorld.clone().invert()
            const posRodas = rodasNos.map((rn) => {
              const p = new T.Vector3()
              rn.getWorldPosition(p)
              p.applyMatrix4(invCena)
              return p
            })
            const instRodas = new T.InstancedMesh(geoRoda, matBase, 4)
            instRodas.castShadow = instRodas.receiveShadow = true
            instRodas.instanceMatrix.setUsage(T.DynamicDrawUsage)
            item.corpo.add(instRodas)
            item.chamadas += 1
            item.triangulos += (geoRoda.attributes.position.count / 3) * 4
            item.extras = {
              tipo: 'kart', instRodas, posRodas,
              m4: new T.Matrix4(), q: new T.Quaternion(), eu: new T.Euler(0, 0, 0, 'YXZ'),
              escT: new T.Vector3(1, 1, 1), escF: new T.Vector3(0.72, 0.72, 0.72),
            }
          }
        }
      } else if (item.id === 'barco') {
        // 1 chamada: casco/mastro/timão fundidos + 1 chamada: vela texturizada original
        const vela = cenaGlb.getObjectByName('vela_malha')
        if (vela) excluir.add(vela)
        const geoCasco = fundirSubarvore(T, mergeGeometries, cenaGlb, excluir, cachePix)
        if (geoCasco) {
          disposables.push(geoCasco)
          const mCasco = new T.Mesh(geoCasco, matBase)
          mCasco.castShadow = mCasco.receiveShadow = true
          item.corpo.add(mCasco)
          item.chamadas += 1
          item.triangulos += geoCasco.attributes.position.count / 3
        }
        if (vela) {
          // A vela tem três materiais: vem como grupo e guarda as texturas originais.
          const invCena = cenaGlb.matrixWorld.clone().invert()
          const mVela = vela.clone()
          mVela.matrix.multiplyMatrices(invCena, vela.matrixWorld)
          mVela.matrix.decompose(mVela.position, mVela.quaternion, mVela.scale)
          mVela.traverse((o) => {
            if (!o.isMesh) return
            o.geometry = o.geometry.clone()
            o.castShadow = o.receiveShadow = true
            const m = o.material
            manterMats.add(m)
            disposables.push(o.geometry, m, m.map, m.normalMap, m.roughnessMap)
            item.chamadas += 1
            item.triangulos += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3
          })
          item.corpo.add(mVela)
          item.extras = { tipo: 'barco', vela: mVela, escalaBase: mVela.scale.clone() }
        }
      } else if (item.id === 'nave') {
        // 1 chamada: casco/asas/turbinas fundidos + 1 chamada: estrela giratória dorsal
        const estrela = cenaGlb.getObjectByName('giro_estrela')
        if (estrela) excluir.add(estrela)
        const geoNave = fundirSubarvore(T, mergeGeometries, cenaGlb, excluir, cachePix)
        if (geoNave) {
          disposables.push(geoNave)
          const mNave = new T.Mesh(geoNave, matBase)
          mNave.castShadow = mNave.receiveShadow = true
          item.corpo.add(mNave)
          item.chamadas += 1
          item.triangulos += geoNave.attributes.position.count / 3
        }
        if (estrela) {
          const geoEst = fundirSubarvore(T, mergeGeometries, estrela, new Set(), cachePix)
          if (geoEst) {
            disposables.push(geoEst)
            const invCena = cenaGlb.matrixWorld.clone().invert()
            const pEst = new T.Vector3()
            estrela.getWorldPosition(pEst)
            pEst.applyMatrix4(invCena)
            const mEst = new T.Mesh(geoEst, matBase)
            mEst.position.copy(pEst)
            mEst.castShadow = true
            item.corpo.add(mEst)
            item.chamadas += 1
            item.triangulos += geoEst.attributes.position.count / 3
            item.extras = { tipo: 'nave', estrela: mEst }
          }
        }
      }

      liberarGlb(cenaGlb, manterMats)
      item.estado = 'pronto'
    } catch (erro) {
      console.error(`O veículo ${item.id} não carregou.`, erro)
      item.estado = 'erro'
    }
  }

  function atualizar(dt, tempo = 0, camera = null) {
    if (desligado) return
    const ref = frota.ativo ?? camera?.position ?? null

    for (const item of entradas.values()) {
      const v = item.v
      const f = v._fisica
      item.raiz.position.set(v.x, v.y, v.z)
      if (v.id === 'nave') {
        item.raiz.rotation.set(v.inclinacao, v.angulo, -v.rolagem)
      } else if (v.id === 'barco') {
        item.raiz.rotation.set(-v.inclinacao, v.angulo, -v.rolagem)
      } else {
        item.raiz.rotation.set(-v.inclinacao, v.angulo, v.rolagem)
      }

      if (ref) {
        const d = hypot((ref.x ?? 0) - v.x, (ref.z ?? 0) - v.z)
        if (d < DIST_CARGA && item.estado === 'ocioso') {
          carregarModelo(item)
        }
        item.raiz.visible = d <= DIST_VISIVEL || frota.ativo?.id === v.id
      }

      if (!item.raiz.visible || !item.extras) continue
      if (item.extras.tipo === 'kart') {
        const { instRodas, posRodas, m4, q, eu, escT, escF } = item.extras
        const rotT = (f.distancia ?? 0) / (0.365 * item.origem.escala)
        const rotF = (f.distancia ?? 0) / (0.255 * item.origem.escala)
        const est = -(f.esterco ?? 0) * 0.5
        for (let i = 0; i < 4; i++) {
          const dianteira = i >= 2
          const direita = i === 1 || i === 3
          const spin = dianteira ? rotF : rotT
          eu.set(direita ? -spin : spin, (dianteira ? est : 0) + (direita ? Math.PI : 0), 0)
          q.setFromEuler(eu)
          m4.compose(posRodas[i], q, dianteira ? escF : escT)
          instRodas.setMatrixAt(i, m4)
        }
        instRodas.instanceMatrix.needsUpdate = true
      } else if (item.extras.tipo === 'barco') {
        const folga = 0.85 + 0.35 * (f.vela ?? 0) + 0.04 * sin(tempo * 7.5)
        item.extras.vela.scale.set(
          item.extras.escalaBase.x * folga,
          item.extras.escalaBase.y,
          item.extras.escalaBase.z,
        )
      } else if (item.extras.tipo === 'nave') {
        item.extras.estrela.rotation.z = tempo * (v.pousada ? 1.2 : (f.turbo ? 12 : 4.2))
      }
    }
  }

  function assento(id) {
    return entradas.get(id)?.assento ?? null
  }

  function camera(id) {
    const c = ORIGENS[id]?.camera ?? CAMERAS_EXTRA[id] ?? { distancia: 5.0, altura: 2.2, avanco: 2.0 }
    return { distancia: c.distancia, altura: c.altura, avanco: c.avanco }
  }

  function desligar() {
    desligado = true
    cena.remove(raizGeral)
    for (const d of disposables) d?.dispose?.()
    disposables.length = 0
  }

  return { frota, atualizar, assento, camera, desligar }
}
