// Peças 3D das marcas e totens de "Virar bicho no mapa" (O Segredo das Oito Ilhas).
// criarPecas(cena, { MARCAS, TOTENS, altura }) -> { atualizar(dt, tempo, formas, pos, longe), desligar() }
// Limites do contrato: <= 45.000 triângulos, <= 14 chamadas, sem luzes pontuais,
// zero alocações por quadro, tudo além de 45 m não se desenha.
import * as T from 'three'
import {
  BancoIlha, hexLin, mistCor, lim, pintarCor, criarMatIlha, criarColetor,
} from '../ilha/pecas/base.js'

const { sin, cos, max, min, PI } = Math

const RAIO_VISAO = 45
const VIDA_CACOS = 1.2
const VIDA_BRILHO = 0.38
const CACOS_POR_PEDRA = 12
const GOTAS_POR_ARCO = 14
const Y_LUZES_TOTEM = [0.88, 1.22, 1.56]

// Cores oficiais de cada bicho (contrato)
const COR_HEX = {
  urso: 0xd98a3d,
  raposa: 0xff7a3a,
  golfinho: 0x46d3e6,
  falcao: 0xffd25e,
}

// Paleta pintada à mão do Mar de Âmbar
const C_PEDRA_E = hexLin(0x4a505a)
const C_PEDRA_M = hexLin(0x767c84)
const C_PEDRA_C = hexLin(0xa8a49c)
const C_TERRA_E = hexLin(0x523620)
const C_TERRA_C = hexLin(0x88603c)
const C_MAD_E = hexLin(0x52331c)
const C_MAD_M = hexLin(0x7e522e)
const C_MAD_C = hexLin(0xb8844c)
const C_CREME = hexLin(0xf6ebd2)
const C_ESCURO = hexLin(0x1f191a)
const C_BRILHO = hexLin(0xffffff)
const C_AMBAR_E = hexLin(0xe8761c)
const C_AMBAR_C = hexLin(0xffe078)
const C_URSO_E = hexLin(0x8e5222)
const C_URSO_C = hexLin(0xd98a3d)
const C_RAPOSA_E = hexLin(0xc4481c)
const C_RAPOSA_C = hexLin(0xff7a3a)
const C_GOLF_E = hexLin(0x2284a4)
const C_GOLF_C = hexLin(0x46d3e6)
const C_FALC_E = hexLin(0xb87c24)
const C_FALC_C = hexLin(0xffd25e)
const C_OURO = hexLin(0xffd664)

// ==================== GEOMETRIAS ESCULPIDAS ====================

/** Pedra grande rachada para o urso (~600 tris). */
function criarGeoPedra() {
  const b = new BancoIlha()
  b.addVolume(-0.18, 0.40, -0.06, 0.72, 0.64, 0.64, C_PEDRA_E, C_PEDRA_C, { nu: 12, nv: 8, rug: 0.19, seed: 3, achataBase: 0.35 })
  b.addVolume(0.36, 0.29, 0.18, 0.50, 0.46, 0.48, C_PEDRA_E, C_PEDRA_M, { nu: 10, nv: 7, rug: 0.18, seed: 11, achataBase: 0.35 })
  b.addVolume(-0.34, 0.22, 0.36, 0.40, 0.34, 0.38, C_PEDRA_E, C_PEDRA_C, { nu: 9, nv: 6, rug: 0.16, seed: 19, achataBase: 0.35 })
  b.addVolume(0.18, 0.20, -0.40, 0.38, 0.32, 0.36, C_PEDRA_E, C_PEDRA_M, { nu: 8, nv: 6, rug: 0.16, seed: 29, achataBase: 0.35 })
  // Sulco escuro da fenda central
  b.addVolume(0.06, 0.64, 0.04, 0.24, 0.16, 0.38, C_ESCURO, C_PEDRA_E, { nu: 8, nv: 4, rug: 0.12, seed: 7 })
  return b.construirGeo(T)
}

/** Veios de rachas brilhantes em âmbar sobre a pedra (~340 tris). */
function criarGeoRachas() {
  const b = new BancoIlha()
  // Riscos em ziguezague [volta, altura 0..1], colados à face verdadeira da pedra:
  // vêem-se de qualquer lado e dizem logo que ela pode partir.
  const riscos = []
  for (let k = 0; k < 6; k++) {
    const a = k * PI / 3 + 0.2, l = k % 2 ? 1 : -1
    riscos.push([[a, 1], [a + 0.26 * l, 0.8], [a - 0.16 * l, 0.6], [a + 0.24 * l, 0.42], [a - 0.05 * l, 0.22]])
    if (k % 2) riscos.push([[a - 0.16 * l, 0.6], [a - 0.5 * l, 0.5], [a - 0.62 * l, 0.32]])
  }
  const geo = criarGeoPedra(), pedra = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  const raio = new T.Raycaster(), de = new T.Vector3(), para = new T.Vector3()
  const naFace = ([a, h]) => {
    const alto = 0.1 + 0.95 * h, abre = Math.sqrt(1 - h * h * 0.96)
    de.set(sin(a) * 3 * abre, alto + 2 * h * h, cos(a) * 3 * abre)
    para.set(0, alto * 0.55, 0).sub(de).normalize()
    raio.set(de, para)
    const toque = raio.intersectObject(pedra)[0]?.point
    return toque ? toque.addScaledVector(para, -0.012).toArray() : null
  }
  for (const r of riscos) {
    const pts = []
    for (let i = 0; i < r.length - 1; i++) for (let t = 0; t < 3; t++) {
      pts.push(naFace([0, 1].map((c) => r[i][c] + (r[i + 1][c] - r[i][c]) * t / 3)))
    }
    pts.push(naFace(r.at(-1)))
    const bons = pts.filter(Boolean)
    if (bons.length < 3) continue
    b.addTubo(bons, bons.map((_, i) => 0.012 + 0.026 * sin((i + 0.6) / bons.length * PI)), 4,
      (t) => mistCor(C_AMBAR_E, C_AMBAR_C, sin(t * PI)), { direto: true, rug: 0.06 })
  }
  geo.dispose(); pedra.material.dispose()
  return b.construirGeo(T)
}

/** Caco arredondado de pedra que salta ao partir (~80 tris). */
function criarGeoCaco() {
  const b = new BancoIlha()
  b.addVolume(0, 0, 0, 0.22, 0.17, 0.19, C_PEDRA_E, C_PEDRA_C, { nu: 8, nv: 5, rug: 0.22, seed: 17 })
  return b.construirGeo(T)
}

/** Monte de terra recém-cavado para a raposa (~520 tris). */
function criarGeoMonteTerra() {
  const b = new BancoIlha()
  // Monte principal orgânico com buraco escuro à frente (+z) e torrões à volta
  b.addVolume(0, 0.18, -0.14, 0.72, 0.34, 0.64, C_TERRA_E, C_TERRA_C, { nu: 12, nv: 6, rug: 0.16, seed: 5, achataBase: 0.42 })
  b.addVolume(0, 0.04, 0.34, 0.44, 0.07, 0.36, C_ESCURO, C_TERRA_E, { nu: 10, nv: 4, rug: 0.08 })
  const torroes = [
    [-0.56, 0.10, 0.22, 0.22, 0.14], [0.54, 0.11, 0.18, 0.24, 0.15],
    [-0.44, 0.09, -0.52, 0.20, 0.12], [0.46, 0.10, -0.46, 0.22, 0.13],
    [0.06, 0.08, 0.62, 0.18, 0.11],
  ]
  for (let i = 0; i < torroes.length; i++) {
    const [x, y, z, r, h] = torroes[i]
    b.addVolume(x, y, z, r, h, r * 0.9, C_TERRA_E, C_TERRA_C, { nu: 7, nv: 4, rug: 0.18, seed: 20 + i })
  }
  return b.construirGeo(T)
}

/** Pegada de luz esculpida no chão (almofada + 4 dedos, cor branca para multiplicar por instanceColor, ~272 tris). */
function criarGeoPegada() {
  const b = new BancoIlha()
  const cB = [0.78, 0.78, 0.78]
  const cT = [1.0, 1.0, 1.0]
  b.addVolume(0, 0.025, 0.10, 0.26, 0.032, 0.22, cB, cT, { nu: 10, nv: 4, rug: 0.04, varCor: 0.04 })
  const dedos = [[-0.25, -0.14], [-0.09, -0.25], [0.09, -0.25], [0.25, -0.14]]
  for (const [dx, dz] of dedos) {
    b.addVolume(dx, 0.025, dz, 0.095, 0.030, 0.115, cB, cT, { nu: 7, nv: 4, rug: 0.03, varCor: 0.04 })
  }
  return b.construirGeo(T)
}

/** Arco de luz do golfinho (raio exato 0,85 m no plano XY, centrado na origem, ~560 tris). */
function criarGeoArcoGolfinho() {
  const b = new BancoIlha()
  const cB = [0.72, 0.72, 0.72]
  const cT = [1.0, 1.0, 1.0]
  // Aro principal esculpido com leve ondulação orgânica de água (raio 0,85 m!)
  b.addSuperficie(28, 7, (u, v) => {
    const a = u * PI * 2
    const ph = v * PI * 2
    const onda = 1 + 0.045 * sin(a * 6)
    const rTub = 0.068 * (1 + 0.22 * sin(a * 3 + ph))
    const r = 0.85 * onda + cos(ph) * rTub
    const z = sin(ph) * rTub
    return [cos(a) * r, sin(a) * r, z]
  }, (_u, v) => mistCor(cB, cT, 0.5 + 0.5 * cos(v * PI * 2)), { inverter: true })
  // Halo fino interno que reforça a leitura à distância
  b.addSuperficie(24, 3, (u, v) => {
    const a = u * PI * 2
    const r = 0.74 + v * 0.22
    const z = sin(v * PI) * 0.03
    return [cos(a) * r, sin(a) * r, z]
  }, (_u, v) => mistCor([0.35, 0.35, 0.35], cT, sin(v * PI)))
  return b.construirGeo(T)
}

/** Gota brilhante dos arcos de golfinho (~40 tris). */
function criarGeoGotaArco() {
  const b = new BancoIlha()
  b.addVolume(0, 0, 0, 0.062, 0.088, 0.062, [0.72, 0.72, 0.72], [1.0, 1.0, 1.0], { nu: 5, nv: 4, rug: 0.04, varCor: 0.04 })
  return b.construirGeo(T)
}

/** Pena de luz esculpida do falcão (~0,95 m, visível em voo rasante rápido, ~216 tris). */
function criarGeoPena() {
  const b = new BancoIlha()
  // Haste central curva (raque)
  b.addTubo([[0, -0.44, 0], [0.02, -0.05, 0.03], [-0.01, 0.38, -0.02]], [0.024, 0.020, 0.010], 5,
    (t) => mistCor(C_FALC_E, C_CREME, t), { direto: true, rug: 0 })
  // Barba esculpida com espessura suave e ponta arredondada
  b.addSuperficie(8, 7, (u, v) => {
    const a = u * PI * 2
    const prof = sin(v * PI) * (1 - 0.18 * v)
    const entalhe = (v > 0.62 && v < 0.72 && cos(a) > 0.3) ? 0.74 : 1.0
    const rx = max(0.005, 0.24 * prof * entalhe)
    const rz = max(0.004, 0.042 * prof)
    const y = -0.34 + v * 0.84
    const curX = sin(v * PI) * 0.035
    const curZ = sin(v * PI) * 0.05
    return [curX + cos(a) * rx, y, curZ - sin(a) * rz]
  }, (_u, v, p) => pintarCor(mistCor(C_FALC_E, C_FALC_C, v * 0.85 + 0.15), 0.35 + v * 0.65, p[0], p[1], p[2], 0.08), { inverter: true })
  return b.construirGeo(T)
}

/** Estrela/anel curto de brilho ao apanhar uma pena (~80 tris). */
function criarGeoBrilhoPena() {
  const b = new BancoIlha()
  b.addSuperficie(10, 4, (u, v) => {
    const a = u * PI * 2
    const ph = v * PI
    const raio = (0.34 + 0.14 * sin(a * 5)) * sin(ph)
    return [cos(a) * raio, cos(ph) * 0.22, -sin(a) * raio]
  }, () => C_FALC_C)
  return b.construirGeo(T)
}

/** Gema/esfera das 3 luzes de cada totem (~80 tris, branca para multiplicar por instanceColor). */
function criarGeoLuzTotem() {
  const b = new BancoIlha()
  b.addVolume(0, 0, 0, 0.105, 0.105, 0.095, [0.78, 0.78, 0.78], [1.0, 1.0, 1.0], { nu: 8, nv: 5, rug: 0.03, varCor: 0.04 })
  return b.construirGeo(T)
}

/** Base + coluna de madeira entalhada comum aos 4 totens + 3 nichos para as luzes (+z). */
function addBaseTotem(b, corA, corB) {
  // Base de pedra redonda bem assente em y = 0
  b.addVolume(0, 0.14, 0, 0.62, 0.24, 0.60, C_PEDRA_E, C_PEDRA_C, { nu: 12, nv: 5, rug: 0.14, seed: 4, achataBase: 0.35 })
  // Coluna entalhada de madeira pintada com faixas na cor do bicho (y = 0,24..2,02)
  b.addSuperficie(14, 9, (u, v) => {
    const a = u * PI * 2
    const entalhe = 1 + 0.05 * sin(v * PI * 6) + 0.03 * cos(a * 4)
    const r = (0.37 - v * 0.06) * entalhe
    return [cos(a) * r, 0.22 + v * 1.78, -sin(a) * r]
  }, (_u, v, p) => {
    const faixa = (v > 0.14 && v < 0.24) || (v > 0.80 && v < 0.90)
    const base = faixa ? mistCor(corA, corB, 0.7) : mistCor(C_MAD_E, C_MAD_C, 0.35 + v * 0.55)
    return pintarCor(base, 0.2 + v * 0.75, p[0], p[1], p[2], 0.14)
  }, { inverter: true })
  // 3 molduras esculpidas na frente (+z) onde encaixam as 3 luzes do totem (y = 0,88; 1,22; 1,56)
  for (const yL of [0.88, 1.22, 1.56]) {
    b.addVolume(0, yL, 0.31, 0.15, 0.15, 0.08, C_MAD_E, corB, { nu: 9, nv: 5, rug: 0.03 })
  }
  // Colar entalhado no pescoço antes da cabeça (y = 1,96)
  b.addVolume(0, 1.96, 0, 0.44, 0.12, 0.42, corA, corB, { nu: 12, nv: 5, rug: 0.06 })
}

/** Constrói um dos 4 totens com cabeça de bicho inconfundível de longe (~2,3 a 2,7 mil tris). */
function criarGeoTotem(forma) {
  const b = new BancoIlha()

  if (forma === 'urso') {
    addBaseTotem(b, C_URSO_E, C_URSO_C)
    // Cabeça redonda e larga de urso + focinho forte + orelhas redondas altas!
    b.addVolume(0, 2.34, 0.02, 0.46, 0.42, 0.44, C_URSO_E, C_URSO_C, { nu: 14, nv: 9, rug: 0.05, seed: 2 })
    // Focinho largo saliente (+z) e nariz escuro
    b.addVolume(0, 2.24, 0.40, 0.24, 0.18, 0.22, C_CREME, C_URSO_C, { nu: 10, nv: 6, rug: 0.03 })
    b.addVolume(0, 2.32, 0.58, 0.11, 0.08, 0.08, C_ESCURO, C_ESCURO, { nu: 8, nv: 5, rug: 0 })
    // Duas orelhas redondas bem marcadas no alto (silhueta imediata de urso!)
    for (const sx of [-1, 1]) {
      b.addVolume(sx * 0.36, 2.68, -0.02, 0.17, 0.17, 0.11, C_URSO_E, C_URSO_C, { nu: 9, nv: 6, rug: 0.04 })
      b.addVolume(sx * 0.36, 2.68, 0.05, 0.095, 0.095, 0.05, C_CREME, C_URSO_C, { nu: 7, nv: 4, rug: 0 })
      // Olhos expressivos com brilho
      b.addVolume(sx * 0.18, 2.44, 0.38, 0.068, 0.072, 0.048, C_ESCURO, C_ESCURO, { nu: 7, nv: 5, rug: 0, varCor: 0 })
      b.addVolume(sx * 0.16, 2.46, 0.42, 0.024, 0.024, 0.018, C_BRILHO, C_BRILHO, { nu: 5, nv: 3, rug: 0, varCor: 0 })
      // Patinhas esculpidas nos ombros do totem
      b.addVolume(sx * 0.36, 1.80, 0.22, 0.15, 0.13, 0.14, C_URSO_E, C_URSO_C, { nu: 8, nv: 5 })
    }
  } else if (forma === 'raposa') {
    addBaseTotem(b, C_RAPOSA_E, C_RAPOSA_C)
    // Cabeça triangular suave + bochechas brancas abertas + orelhas pontudas ENORMES!
    b.addVolume(0, 2.30, 0.00, 0.38, 0.32, 0.36, C_RAPOSA_E, C_RAPOSA_C, { nu: 14, nv: 8, rug: 0.04, seed: 5 })
    // Focinho fino e comprido (+z) + pontinha escura do nariz
    b.addTubo([[0, 2.24, 0.22], [0, 2.20, 0.48], [0, 2.18, 0.68]], [[0.20, 0.16], [0.13, 0.11], [0.06, 0.055]], 8,
      (t) => (t > 0.8 ? C_ESCURO : mistCor(C_RAPOSA_C, C_CREME, t * 0.45)), { direto: true, rug: 0.02 })
    // Tufos brancos nas bochechas + orelhas altas pontudas (silhueta imediata de raposa!)
    for (const sx of [-1, 1]) {
      b.addVolume(sx * 0.34, 2.22, 0.14, 0.20, 0.12, 0.16, C_CREME, C_CREME, { nu: 8, nv: 5, rotZ: sx * 0.25 })
      // Orelha grande pontuda (0,44 m de altura!)
      b.addTubo([
        [sx * 0.22, 2.48, -0.02], [sx * 0.30, 2.74, 0.02], [sx * 0.34, 2.94, 0.05],
      ], [[0.14, 0.09], [0.10, 0.06], [0.02, 0.02]], 7,
      (t) => (t > 0.72 ? C_ESCURO : mistCor(C_RAPOSA_E, C_RAPOSA_C, 0.6)), { direto: true, rug: 0.02 })
      b.addVolume(sx * 0.26, 2.66, 0.07, 0.065, 0.14, 0.03, C_CREME, C_CREME, { nu: 6, nv: 4, rotZ: -sx * 0.20 })
      // Olhos expressivos
      b.addVolume(sx * 0.16, 2.36, 0.30, 0.060, 0.065, 0.042, C_ESCURO, C_ESCURO, { nu: 7, nv: 5, rug: 0, varCor: 0 })
      b.addVolume(sx * 0.14, 2.38, 0.34, 0.022, 0.022, 0.016, C_BRILHO, C_BRILHO, { nu: 5, nv: 3, rug: 0, varCor: 0 })
    }
    // Cauda fofa enrolada na base da coluna
    b.addTubo([[0, 0.42, -0.36], [0.36, 0.56, -0.20], [0.42, 0.78, 0.16]], [0.16, 0.19, 0.10], 7,
      (t) => (t > 0.7 ? C_CREME : C_RAPOSA_C), { direto: true, rug: 0.05 })
  } else if (forma === 'golfinho') {
    addBaseTotem(b, C_GOLF_E, C_GOLF_C)
    // Pescoço arqueado em salto + testa redonda (melão) + bico comprido (+z) + barbatana dorsal!
    b.addTubo([
      [0, 1.94, -0.14], [0, 2.26, -0.06], [0, 2.46, 0.12], [0, 2.42, 0.38], [0, 2.34, 0.72],
    ], [[0.34, 0.34], [0.34, 0.36], [0.30, 0.34], [0.16, 0.17], [0.065, 0.055]], 10,
    (t, g) => (sin(g) < -0.25 ? C_CREME : mistCor(C_GOLF_E, C_GOLF_C, 0.3 + t * 0.6)), { seg: 16, rug: 0.02 })
    // Barbatana dorsal elegante curvada para trás (silhueta imediata de golfinho!)
    b.addTubo([[0, 2.52, -0.12], [0, 2.78, -0.24], [0, 2.92, -0.40]], [[0.06, 0.14], [0.04, 0.10], [0.015, 0.03]], 6,
      () => C_GOLF_E, { direto: true, rug: 0.02 })
    // Barbatanas laterais em forma de onda + olhos simpáticos
    for (const sx of [-1, 1]) {
      b.addVolume(sx * 0.38, 2.08, 0.04, 0.24, 0.07, 0.15, C_GOLF_E, C_GOLF_C, { nu: 8, nv: 5, rotZ: -sx * 0.45, rotY: sx * 0.25 })
      b.addVolume(sx * 0.25, 2.42, 0.26, 0.055, 0.058, 0.042, C_ESCURO, C_ESCURO, { nu: 7, nv: 4, rug: 0, varCor: 0 })
      b.addVolume(sx * 0.27, 2.44, 0.29, 0.020, 0.020, 0.015, C_BRILHO, C_BRILHO, { nu: 5, nv: 3, rug: 0, varCor: 0 })
    }
  } else {
    // falcao: cabeça nobre com bico adunco dourado (+z), penacho atrás e asas abertas nos ombros!
    addBaseTotem(b, C_FALC_E, C_FALC_C)
    b.addVolume(0, 2.34, 0.02, 0.34, 0.34, 0.38, C_FALC_E, C_FALC_C, { nu: 13, nv: 8, rug: 0.04, seed: 9 })
    // Bico adunco forte curvado para baixo (+z)
    b.addTubo([[0, 2.34, 0.32], [0, 2.30, 0.56], [0, 2.14, 0.66]], [[0.13, 0.14], [0.08, 0.09], [0.018, 0.024]], 7,
      (t) => mistCor(C_OURO, C_AMBAR_E, t * 0.7), { direto: true, rug: 0.01 })
    // Penacho aerodinâmico de 3 penas para trás
    for (const [ox, oy, oz] of [[0, 2.66, -0.34], [-0.14, 2.58, -0.30], [0.14, 2.58, -0.30]]) {
      b.addTubo([[ox * 0.5, 2.46, -0.10], [ox, oy, oz], [ox * 1.1, oy + 0.06, oz - 0.22]], [0.08, 0.05, 0.015], 5,
        () => C_FALC_C, { direto: true, rug: 0.02 })
    }
    // Asas esculpidas abertas nos ombros (leitura imediata de falcão ao longe!) + olhos com sobrancelha
    for (const sx of [-1, 1]) {
      b.addVolume(sx * 0.56, 1.94, -0.06, 0.36, 0.14, 0.16, C_FALC_E, C_FALC_C, { nu: 9, nv: 5, rotZ: sx * 0.36, rotY: -sx * 0.18 })
      b.addVolume(sx * 0.80, 2.08, -0.12, 0.26, 0.09, 0.12, C_FALC_C, C_CREME, { nu: 7, nv: 4, rotZ: sx * 0.48, rotY: -sx * 0.22 })
      b.addVolume(sx * 0.22, 2.40, 0.26, 0.062, 0.064, 0.044, C_ESCURO, C_ESCURO, { nu: 7, nv: 5, rug: 0, varCor: 0 })
      b.addVolume(sx * 0.24, 2.42, 0.29, 0.022, 0.022, 0.016, C_BRILHO, C_BRILHO, { nu: 5, nv: 3, rug: 0, varCor: 0 })
      b.addVolume(sx * 0.20, 2.48, 0.27, 0.11, 0.036, 0.06, C_FALC_E, C_FALC_E, { nu: 6, nv: 3, rotZ: -sx * 0.24 })
    }
  }
  return b.construirGeo(T)
}

// ==================== CONSTRUTOR PRINCIPAL ====================

/**
 * Monta as marcas (pedras, montes, pegadas, arcos, penas) e os 4 totens na cena.
 * Máximo: 14 chamadas de desenho, <= 45.000 triângulos, zero luzes pontuais.
 */
// Altura de uma criança com o braço levantado: vê-se bem sem tapar a praça.
const TAM_TOTEM = 0.68

export function criarPecas(cena, { MARCAS = [], TOTENS = [], altura = () => 0 } = {}) {
  const col = criarColetor()
  const raiz = new T.Group()
  raiz.name = 'formas-pecas'

  const chao = (x, z, fallback = 0) => {
    const h = typeof altura === 'function' ? altura(x, z) : fallback
    return Number.isFinite(h) ? h : (Number.isFinite(fallback) ? fallback : 0)
  }

  // Separa marcas por tipo (dados recebidos por parâmetro!)
  const ursos = []
  const raposas = []
  const golfinhos = []
  const falcoes = []
  const penasLista = [] // { x, y, z, marcaIdx, penaIdx, id }

  for (const m of MARCAS) {
    if (!m || !m.forma) continue
    if (m.forma === 'urso') {
      ursos.push({ ...m, yBase: chao(m.x, m.z, m.y) })
    } else if (m.forma === 'raposa') {
      raposas.push({ ...m, yBase: chao(m.x, m.z, m.y) })
    } else if (m.forma === 'golfinho') {
      golfinhos.push({ ...m, yBase: Number.isFinite(m.y) ? m.y : 0.95 })
    } else if (m.forma === 'falcao') {
      const mIdx = falcoes.length
      falcoes.push(m)
      const ps = Array.isArray(m.penas) ? m.penas : []
      for (let k = 0; k < ps.length; k++) {
        const p = ps[k]
        if (!p) continue
        penasLista.push({
          id: m.id,
          marcaIdx: mIdx,
          penaIdx: k,
          x: p.x ?? m.x,
          y: Number.isFinite(p.y) ? p.y : 0.75,
          z: p.z ?? m.z,
        })
      }
    }
  }

  const pegadasLista = [
    ...ursos.map((m) => ({ id: m.id, forma: 'urso', x: m.x, y: m.yBase, z: m.z, giro: m.giro || 0 })),
    ...raposas.map((m) => ({ id: m.id, forma: 'raposa', x: m.x, y: m.yBase, z: m.z, giro: m.giro || 0 })),
  ]

  // Objetos temporários reutilizados (ZERO alocações em atualizar()!)
  const _m = new T.Matrix4()
  const _p = new T.Vector3()
  const _q = new T.Quaternion()
  const _s = new T.Vector3()
  const _e = new T.Euler()
  const _c = new T.Color()
  const _zero = new T.Matrix4().makeScale(0, 0, 0)

  const criarInst = (geo, mat, count, nome, sombra = false) => {
    if (count <= 0) return null
    const inst = new T.InstancedMesh(col.g(geo), col.m(mat), count)
    inst.name = nome
    inst.castShadow = sombra
    inst.receiveShadow = sombra
    inst.frustumCulled = false
    for (let i = 0; i < count; i++) inst.setMatrixAt(i, _zero)
    inst.instanceMatrix.needsUpdate = true
    raiz.add(inst)
    return inst
  }

  // Materiais suaves (luz aditiva contida, sem estourar! Todos registados no coletor)
  const matPedra = col.m(criarMatIlha(T, { roughness: 0.88 }))
  const matRachas = col.m(new T.MeshBasicMaterial({
    color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.92,
    depthWrite: false, blending: T.AdditiveBlending,
  }))
  const matTerra = col.m(criarMatIlha(T, { roughness: 0.94 }))
  const matPegada = col.m(new T.MeshBasicMaterial({
    color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.76,
    depthWrite: false, blending: T.AdditiveBlending,
  }))
  const matArco = col.m(new T.MeshBasicMaterial({
    color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.72,
    depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
  }))
  const matGota = col.m(new T.MeshBasicMaterial({
    color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.82,
    depthWrite: false, blending: T.AdditiveBlending,
  }))
  const matPena = col.m(criarMatIlha(T, {
    roughness: 0.34, emissive: 0xffb830, emissiveIntensity: 0.48,
  }))
  const matBrilhoPena = col.m(new T.MeshBasicMaterial({
    color: 0xffe488, vertexColors: true, transparent: true, opacity: 0.78,
    depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
  }))
  const matTotem = col.m(criarMatIlha(T, { roughness: 0.76 }))
  const matLuzTotem = col.m(new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }))

  // === CHAMADAS 1..9: MARCAS (todas em InstancedMesh!) ===
  const instPedras = criarInst(criarGeoPedra(), matPedra, ursos.length, 'formas-pedras', true)
  const instRachas = criarInst(criarGeoRachas(), matRachas, ursos.length, 'formas-rachas', false)
  const instCacos = criarInst(criarGeoCaco(), matPedra, ursos.length * CACOS_POR_PEDRA, 'formas-cacos', false)
  const instMontes = criarInst(criarGeoMonteTerra(), matTerra, raposas.length, 'formas-montes', true)
  const instPegadas = criarInst(criarGeoPegada(), matPegada, pegadasLista.length, 'formas-pegadas', false)
  const instArcos = criarInst(criarGeoArcoGolfinho(), matArco, golfinhos.length, 'formas-arcos', false)
  const instGotas = criarInst(criarGeoGotaArco(), matGota, golfinhos.length * GOTAS_POR_ARCO, 'formas-arcos-gotas', false)
  const instPenas = criarInst(criarGeoPena(), matPena, penasLista.length, 'formas-penas', false)
  const instBrilhoPena = criarInst(criarGeoBrilhoPena(), matBrilhoPena, penasLista.length, 'formas-penas-brilho', false)

  // === CHAMADAS 10..13: OS 4 TOTENS ESCULPIDOS (até 4 malhas!) ===
  const totensDados = []
  const listaTotens = Array.isArray(TOTENS) ? TOTENS.slice(0, 4) : []
  for (let i = 0; i < listaTotens.length; i++) {
    const td = listaTotens[i]
    if (!td) continue
    const forma = td.forma || 'urso'
    const yBase = chao(td.x, td.z, td.y)
    const geo = col.g(criarGeoTotem(forma))
    const m = new T.Mesh(geo, matTotem)
    m.name = `formas-totem-${forma}`
    m.castShadow = true
    m.receiveShadow = true
    m.position.set(td.x, yBase, td.z)
    m.rotation.y = td.giro || 0
    m.scale.setScalar(TAM_TOTEM)
    raiz.add(m)
    totensDados.push({ forma, x: td.x, yBase, z: td.z, giro: td.giro || 0, malha: m })
  }

  // === CHAMADA 14: AS 3 LUZES DE CADA TOTEM (1 único InstancedMesh!) ===
  const instLuzesTotem = criarInst(criarGeoLuzTotem(), matLuzTotem, totensDados.length * 3, 'formas-totens-luzes', false)

  if (cena?.add) cena.add(raiz)

  // ==================== ESTADO DE ANIMAÇÃO (ARRAYS TIPADOS, ZERO ALOCAÇÃO!) ====================
  const ursoFeito = new Uint8Array(ursos.length)
  const ursoGolpeAnt = new Uint8Array(ursos.length)
  const ursoTreme = new Float32Array(ursos.length)

  const nCacos = ursos.length * CACOS_POR_PEDRA
  const cx = new Float32Array(nCacos)
  const cy = new Float32Array(nCacos)
  const cz = new Float32Array(nCacos)
  const cvx = new Float32Array(nCacos)
  const cvy = new Float32Array(nCacos)
  const cvz = new Float32Array(nCacos)
  const cChao = new Float32Array(nCacos)
  const cIdade = new Float32Array(nCacos).fill(VIDA_CACOS + 1)

  const raposaFeita = new Uint8Array(raposas.length)
  const raposaCresce = new Float32Array(raposas.length)

  const penaApanhada = new Uint8Array(penasLista.length)
  const penaBrilho = new Float32Array(penasLista.length).fill(VIDA_BRILHO + 1)

  let inicializado = false
  let _temPos = false
  let _px = 0
  let _pz = 0
  let _raio2 = RAIO_VISAO * RAIO_VISAO
  let _feitas = null
  let _formas = null

  function pertoDe(x, z) {
    if (!_temPos) return true
    const dx = x - _px, dz = z - _pz
    return dx * dx + dz * dz <= _raio2
  }

  function estaFeita(id) {
    return Boolean(_feitas && typeof _feitas.has === 'function' && _feitas.has(id))
  }

  function golpesDe(id) {
    return _formas && typeof _formas.golpes === 'function' ? lim(_formas.golpes(id) || 0, 0, 3) : 0
  }

  function dispararCacos(uIdx) {
    const u = ursos[uIdx]
    const base = uIdx * CACOS_POR_PEDRA
    for (let k = 0; k < CACOS_POR_PEDRA; k++) {
      const i = base + k
      const a = (k / CACOS_POR_PEDRA) * PI * 2 + uIdx * 0.7
      const velH = 1.6 + (k % 3) * 0.85
      cx[i] = u.x + cos(a) * 0.35
      cy[i] = u.yBase + 0.35 + (k % 4) * 0.22
      cz[i] = u.z + sin(a) * 0.35
      cvx[i] = cos(a) * velH
      cvy[i] = 2.6 + (k % 4) * 0.95
      cvz[i] = sin(a) * velH
      cChao[i] = u.yBase
      cIdade[i] = 0
    }
  }

  function atualizar(dt = 0, tempo = 0, formas = undefined, pos = undefined, longe = false) {
    if (longe === true) {
      raiz.visible = false
      return
    }
    raiz.visible = true

    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const tt = Number.isFinite(tempo) ? tempo : 0
    const raio = typeof longe === 'number' && Number.isFinite(longe) && longe > 0 ? min(RAIO_VISAO, longe) : RAIO_VISAO
    _raio2 = raio * raio
    _temPos = pos != null && Number.isFinite(pos.x) && Number.isFinite(pos.z)
    _px = _temPos ? pos.x : 0
    _pz = _temPos ? pos.z : 0
    _feitas = formas?.feitas || null
    _formas = formas || null

    // --- 1 & 2: PEDRAS RACHADAS + RACHAS EM ÂMBAR ---
    if (instPedras && instRachas) {
      let visPedra = false
      for (let i = 0; i < ursos.length; i++) {
        const u = ursos[i]
        const feita = estaFeita(u.id)
        const g = golpesDe(u.id)
        if (!inicializado) {
          ursoFeito[i] = feita ? 1 : 0
          ursoGolpeAnt[i] = g
        } else {
          if (feita && !ursoFeito[i]) {
            ursoFeito[i] = 1
            dispararCacos(i)
          } else if (!feita) {
            ursoFeito[i] = 0
          }
          if (g > ursoGolpeAnt[i]) ursoTreme[i] = 0.26
          ursoGolpeAnt[i] = g
        }
        if (ursoTreme[i] > 0) ursoTreme[i] = max(0, ursoTreme[i] - d)

        if (feita || !pertoDe(u.x, u.z)) {
          instPedras.setMatrixAt(i, _zero)
          instRachas.setMatrixAt(i, _zero)
        } else {
          visPedra = true
          const tr = ursoTreme[i] > 0 ? sin(tt * 55) * 0.06 * (ursoTreme[i] / 0.26) : 0
          _p.set(u.x + tr, u.yBase, u.z)
          _e.set(0, u.giro || 0, tr * 0.6)
          _q.setFromEuler(_e)
          _s.set(1, 1, 1)
          _m.compose(_p, _q, _s)
          instPedras.setMatrixAt(i, _m)
          instRachas.setMatrixAt(i, _m)

          // Brilho âmbar sobe com golpes(id): 0 -> pista fraca, 1 -> médio, 2 -> forte pulsante
          const pulso = 0.88 + 0.12 * sin(tt * (2.2 + g * 2.4) + i)
          const k = (g === 0 ? 0.62 : (g === 1 ? 1.1 : 1.7)) * pulso
          _c.setRGB(0.95 * k, 0.56 * k, 0.14 * k)
          instRachas.setColorAt(i, _c)
        }
      }
      instPedras.visible = visPedra
      instRachas.visible = visPedra
      if (visPedra) {
        instPedras.instanceMatrix.needsUpdate = true
        instRachas.instanceMatrix.needsUpdate = true
        if (instRachas.instanceColor) instRachas.instanceColor.needsUpdate = true
      }
    }

    // --- 3: CACOS DAS PEDRAS PARTIDAS (somem em 1,2 s) ---
    if (instCacos) {
      let visCaco = false
      for (let i = 0; i < nCacos; i++) {
        if (cIdade[i] < VIDA_CACOS) {
          cIdade[i] += d
          const u = cIdade[i] / VIDA_CACOS
          if (u < 1 && pertoDe(cx[i], cz[i])) {
            cvy[i] -= 11.5 * d
            cx[i] += cvx[i] * d
            cy[i] += cvy[i] * d
            cz[i] += cvz[i] * d
            if (cy[i] < cChao[i] + 0.10) {
              cy[i] = cChao[i] + 0.10
              cvy[i] = max(0, -cvy[i] * 0.34)
              cvx[i] *= 0.72
              cvz[i] *= 0.72
            }
            const esc = (1 - u * u) * (0.75 + (i % 3) * 0.22)
            _p.set(cx[i], cy[i], cz[i])
            _e.set(tt * 4.2 + i, tt * 3.1 + i * 0.7, tt * 2.7)
            _q.setFromEuler(_e)
            _s.set(esc, esc, esc)
            _m.compose(_p, _q, _s)
            instCacos.setMatrixAt(i, _m)
            visCaco = true
            continue
          }
        }
        instCacos.setMatrixAt(i, _zero)
      }
      instCacos.visible = visCaco
      if (visCaco) instCacos.instanceMatrix.needsUpdate = true
    }

    // --- 4: MONTES DE TERRA CAVADOS (raposa; antes de cavar, nada se vê!) ---
    if (instMontes) {
      let visMonte = false
      for (let i = 0; i < raposas.length; i++) {
        const r = raposas[i]
        const feita = estaFeita(r.id)
        if (!inicializado) {
          raposaFeita[i] = feita ? 1 : 0
          raposaCresce[i] = feita ? 1 : 0
        } else if (feita) {
          raposaFeita[i] = 1
          raposaCresce[i] = min(1, raposaCresce[i] + d * 2.6)
        } else {
          raposaFeita[i] = 0
          raposaCresce[i] = 0
        }

        if (!feita || !pertoDe(r.x, r.z)) {
          instMontes.setMatrixAt(i, _zero)
        } else {
          visMonte = true
          const s = max(0.05, raposaCresce[i])
          _p.set(r.x, r.yBase, r.z)
          _e.set(0, r.giro || 0, 0)
          _q.setFromEuler(_e)
          _s.set(0.24 + 0.34 * s, 0.58 * s, 0.24 + 0.34 * s)
          _m.compose(_p, _q, _s)
          instMontes.setMatrixAt(i, _m)
        }
      }
      instMontes.visible = visMonte
      if (visMonte) instMontes.instanceMatrix.needsUpdate = true
    }

    // --- 5: PEGADAS DE LUZ NO CHÃO (urso partido e raposa cavada) ---
    if (instPegadas) {
      let visPeg = false
      for (let i = 0; i < pegadasLista.length; i++) {
        const pg = pegadasLista[i]
        if (!estaFeita(pg.id) || !pertoDe(pg.x, pg.z)) {
          instPegadas.setMatrixAt(i, _zero)
        } else {
          visPeg = true
          const resp = 0.94 + 0.08 * sin(tt * 2.4 + i)
          const offZ = pg.forma === 'raposa' ? 0.34 : 0.0
          _p.set(pg.x + sin(pg.giro) * offZ, pg.y + 0.03, pg.z + cos(pg.giro) * offZ)
          _e.set(0, pg.giro, 0)
          _q.setFromEuler(_e)
          _s.set(resp, 1, resp)
          _m.compose(_p, _q, _s)
          instPegadas.setMatrixAt(i, _m)
          _c.setHex(COR_HEX[pg.forma] || COR_HEX.urso).multiplyScalar(0.70 + 0.14 * sin(tt * 2.4 + i))
          instPegadas.setColorAt(i, _c)
        }
      }
      instPegadas.visible = visPeg
      if (visPeg) {
        instPegadas.instanceMatrix.needsUpdate = true
        if (instPegadas.instanceColor) instPegadas.instanceColor.needsUpdate = true
      }
    }

    // --- 6 & 7: ARCOS DE LUZ E GOTAS DO GOLFINHO (feito -> dourado e calmo!) ---
    if (instArcos && instGotas) {
      let visArco = false
      for (let i = 0; i < golfinhos.length; i++) {
        const g = golfinhos[i]
        const perto = pertoDe(g.x, g.z)
        const feita = estaFeita(g.id)
        if (!perto) {
          instArcos.setMatrixAt(i, _zero)
          for (let k = 0; k < GOTAS_POR_ARCO; k++) instGotas.setMatrixAt(i * GOTAS_POR_ARCO + k, _zero)
          continue
        }
        visArco = true
        const velPulso = feita ? 1.1 : 2.6
        const pulso = 1 + sin(tt * velPulso + i) * (feita ? 0.015 : 0.04)
        _p.set(g.x, g.yBase, g.z)
        _e.set(0, g.giro || 0, 0)
        _q.setFromEuler(_e)
        _s.set(pulso, pulso, pulso)
        _m.compose(_p, _q, _s)
        instArcos.setMatrixAt(i, _m)

        if (feita) _c.setHex(0xffd466).multiplyScalar(0.52)
        else _c.setHex(COR_HEX.golfinho).multiplyScalar(0.76 + 0.14 * sin(tt * 2.8 + i))
        instArcos.setColorAt(i, _c)

        const cG = cos(g.giro || 0), sG = sin(g.giro || 0)
        for (let k = 0; k < GOTAS_POR_ARCO; k++) {
          const idxG = i * GOTAS_POR_ARCO + k
          const ang = (k / GOTAS_POR_ARCO) * PI * 2 + tt * (feita ? 0.35 : 1.15) * (k % 2 ? 1 : -1)
          const rG = 0.88 + sin(tt * (feita ? 1.2 : 3.2) + k * 1.7) * (feita ? 0.04 : 0.12)
          const lx = cos(ang) * rG
          const ly = sin(ang) * rG
          const lz = sin(tt * 2.2 + k * 2.1) * (feita ? 0.05 : 0.14)
          _p.set(g.x + lx * cG + lz * sG, max(0.06, g.yBase + ly), g.z - lx * sG + lz * cG)
          _e.set(0, ang, 0)
          _q.setFromEuler(_e)
          const eg = feita ? 0.65 : (0.85 + 0.35 * sin(tt * 3.5 + k))
          _s.set(eg, eg, eg)
          _m.compose(_p, _q, _s)
          instGotas.setMatrixAt(idxG, _m)
          if (feita) _c.setHex(0xffe084).multiplyScalar(0.55)
          else _c.setHex(0x88f2ff).multiplyScalar(0.82)
          instGotas.setColorAt(idxG, _c)
        }
      }
      instArcos.visible = visArco
      instGotas.visible = visArco
      if (visArco) {
        instArcos.instanceMatrix.needsUpdate = true
        instGotas.instanceMatrix.needsUpdate = true
        if (instArcos.instanceColor) instArcos.instanceColor.needsUpdate = true
        if (instGotas.instanceColor) instGotas.instanceColor.needsUpdate = true
      }
    }

    // --- 8 & 9: PENAS DE LUZ DO FALCÃO + BRILHO CURTO AO APANHAR ---
    if (instPenas && instBrilhoPena) {
      const passada = formas?.penas
      let visPena = false
      let visBrilho = false

      for (let i = 0; i < penasLista.length; i++) {
        const pn = penasLista[i]
        const feita = estaFeita(pn.id)
        const apanhadaNaPassada = Boolean(passada && passada.id === pn.id && passada.apanhadas?.has?.(pn.penaIdx))
        const sumida = feita || apanhadaNaPassada

        if (!inicializado) {
          penaApanhada[i] = sumida ? 1 : 0
        } else {
          if (sumida && !penaApanhada[i]) penaBrilho[i] = 0
          penaApanhada[i] = sumida ? 1 : 0
        }

        const perto = pertoDe(pn.x, pn.z)
        if (sumida || !perto) {
          instPenas.setMatrixAt(i, _zero)
        } else {
          visPena = true
          const flut = sin(tt * 2.8 + i * 0.7) * 0.10
          _p.set(pn.x, pn.y + flut, pn.z)
          _e.set(0.18 * sin(tt * 2.0 + i), tt * 1.4 + i * 0.6, 0.14 * cos(tt * 1.8 + i))
          _q.setFromEuler(_e)
          _s.set(1, 1, 1)
          _m.compose(_p, _q, _s)
          instPenas.setMatrixAt(i, _m)
        }

        if (penaBrilho[i] < VIDA_BRILHO) {
          penaBrilho[i] += d
          const u = penaBrilho[i] / VIDA_BRILHO
          if (u < 1 && perto) {
            visBrilho = true
            const esc = (0.5 + u * 2.2) * (1 - u * 0.45)
            _p.set(pn.x, pn.y, pn.z)
            _e.set(0, tt * 5.0 + i, 0)
            _q.setFromEuler(_e)
            _s.set(esc, esc, esc)
            _m.compose(_p, _q, _s)
            instBrilhoPena.setMatrixAt(i, _m)
            const k = (1 - u) * 0.95
            _c.setRGB(1.0 * k, 0.86 * k, 0.44 * k)
            instBrilhoPena.setColorAt(i, _c)
            continue
          }
        }
        instBrilhoPena.setMatrixAt(i, _zero)
      }

      instPenas.visible = visPena
      instBrilhoPena.visible = visBrilho
      if (visPena) instPenas.instanceMatrix.needsUpdate = true
      if (visBrilho) {
        instBrilhoPena.instanceMatrix.needsUpdate = true
        if (instBrilhoPena.instanceColor) instBrilhoPena.instanceColor.needsUpdate = true
      }
    }

    // --- 10..14: OS 4 TOTENS + AS 3 LUZES DE CADA UM ---
    let visLuzTotem = false
    for (let i = 0; i < totensDados.length; i++) {
      const td = totensDados[i]
      const perto = pertoDe(td.x, td.z)
      td.malha.visible = perto

      if (!instLuzesTotem) continue
      if (!perto) {
        for (let j = 0; j < 3; j++) instLuzesTotem.setMatrixAt(i * 3 + j, _zero)
        continue
      }

      // Conta quantas marcas deste bicho estão feitas (0..3)
      let feitasForma = 0
      for (let m = 0; m < MARCAS.length; m++) {
        if (MARCAS[m]?.forma === td.forma && estaFeita(MARCAS[m].id)) feitasForma++
      }
      const dourada = feitasForma >= 3 || Boolean(typeof formas?.dourada === 'function' && formas.dourada(td.forma))
      const sG = sin(td.giro), cG = cos(td.giro)

      visLuzTotem = true
      for (let j = 0; j < 3; j++) {
        const idx = i * 3 + j
        const acesa = j < feitasForma
        const pul = acesa ? (1.0 + 0.08 * sin(tt * 2.6 + i + j)) : 0.88
        _p.set(td.x + sG * 0.36 * TAM_TOTEM, td.yBase + Y_LUZES_TOTEM[j] * TAM_TOTEM, td.z + cG * 0.36 * TAM_TOTEM)
        _e.set(0, td.giro, 0)
        _q.setFromEuler(_e)
        _s.setScalar(pul * TAM_TOTEM)
        _m.compose(_p, _q, _s)
        instLuzesTotem.setMatrixAt(idx, _m)
        if (acesa) {
          _c.setHex(dourada ? 0xffdf72 : (COR_HEX[td.forma] || 0xffd25e))
        } else {
          _c.setRGB(0.16, 0.17, 0.20)
        }
        instLuzesTotem.setColorAt(idx, _c)
      }
    }

    if (instLuzesTotem) {
      instLuzesTotem.visible = visLuzTotem
      if (visLuzTotem) {
        instLuzesTotem.instanceMatrix.needsUpdate = true
        if (instLuzesTotem.instanceColor) instLuzesTotem.instanceColor.needsUpdate = true
      }
    }

    inicializado = true
  }

  function desligar() {
    if (raiz.parent) raiz.parent.remove(raiz)
    col.desligar()
  }

  return { atualizar, desligar }
}
