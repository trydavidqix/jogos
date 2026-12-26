// Flora e marcos pré-históricos do Vale das Montarias (O Segredo das Oito Ilhas):
// feto (~2,2 x 1,5 m), cicadacea (~2,8 x 2,6 m), araucaria (~5,4 x 11,5 m) e osso (~2,8 x 0,95 m).
// Formas orgânicas com geometria e materiais partilhados, abaixo de 6 mil triângulos cada.
import {
  BancoM, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboCor, addEsferaOrg, addGradeCor, malhaM,
} from './baseM.js'

const { sin, cos, PI } = Math

const TRONCO_A = hexLin(0x6b472c)
const TRONCO_B = hexLin(0x4a311e)
const VERDE_ESC = hexLin(0x345c2c)
const VERDE_MED = hexLin(0x4c7c34)
const VERDE_CL = hexLin(0x76a246)
const OSSO_A = hexLin(0xe2d4b8)
const OSSO_B = hexLin(0xbfa984)

/** 1) feto(): samambaia gigante pré-histórica (~2,2 x 1,5 x 2,2 m), balança suave ao vento. */
export function prepararFeto(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoM()
  // Miolo escuro no chão
  addEsferaOrg(b, quadroEm(q0, 0, 0.16, 0), 0.28, 0.22, 0.28, () => TRONCO_B, 7, 5, 0.14, 1.1)

  // 11 frondes arqueadas em duas camadas (1.100 tris no total)
  const camadas = [
    { n: 6, comp: 1.15, alt: 0.78, larg: 0.34, y0: 0.14, off: 0.0 },
    { n: 5, comp: 0.92, alt: 1.38, larg: 0.28, y0: 0.22, off: 0.52 },
  ]
  for (const cam of camadas) {
    for (let i = 0; i < cam.n; i++) {
      const a = (i / cam.n) * PI * 2 + cam.off
      addGradeCor(b, quadroEm(q0, 0, cam.y0, 0, a), 2, 6, (u, v) => {
        const w = sin(v * PI) * cam.larg * (1 - v * 0.25)
        const dobra = Math.abs(u - 0.5) * 0.06
        const y = sin(v * PI * 0.72) * cam.alt - v * v * 0.32 - dobra
        return [(u - 0.5) * 2 * w, y, v * cam.comp]
      }, (_u, v) => mistCor(VERDE_ESC, VERDE_CL, v * 0.85), { dupla: true })
    }
  }
  const geo = b.construirGeo(T)

  return function criarFeto() {
    const root = new T.Group()
    root.name = 'mont-feto'
    const m = malhaM(T, geo, mM.folha, 'feto-malha')
    root.add(m)
    root.userData.atualizar = (_dt = 0, t = 0) => {
      const tt = Number.isFinite(t) ? t : 0
      m.rotation.z = sin(tt * 1.45) * 0.035
      m.rotation.x = cos(tt * 1.15) * 0.025
    }
    return root
  }
}

/** 2) cicadacea(): palmeira-cica pré-histórica (~2,8 x 2,6 x 2,8 m). */
export function prepararCicadacea(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const bTronco = new BancoM()
  const bCopa = new BancoM()

  // Tronco atarracado e escamoso (altura 1,75 m)
  addTuboCor(bTronco, q0, [
    [0, 0, 0], [0.06, 0.55, 0.04], [-0.04, 1.15, -0.02], [0.02, 1.72, 0.02],
  ], [0.42, 0.36, 0.32, 0.28], 9, (t) => mistCor(TRONCO_B, TRONCO_A, (Math.floor(t * 7) % 2) * 0.6 + 0.2), { rug: 0.14, seed: 2.8 })
  addEsferaOrg(bTronco, quadroEm(q0, 0.02, 1.82, 0.02), 0.22, 0.26, 0.22, () => hexLin(0xa8763c), 7, 5, 0.12, 3.2)

  // Coroa de 12 folhas rijas arqueadas para fora (~1,4 m de raio)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2 + (i % 2) * 0.18
    const incl = i % 2 === 0 ? 0.22 : 0.56
    addGradeCor(bCopa, quadroEm(q0, 0.02, 1.74, 0.02, a, -incl, 0), 2, 6, (u, v) => {
      const w = sin(v * PI) * 0.24 * (1 - v * 0.2)
      return [(u - 0.5) * 2 * w, sin(v * PI * 0.78) * 0.42 - v * v * 0.38, v * 1.42]
    }, (_u, v) => mistCor(VERDE_ESC, VERDE_MED, v), { dupla: true })
  }

  const geoTronco = bTronco.construirGeo(T)
  const geoCopa = bCopa.construirGeo(T)

  return function criarCicadacea() {
    const root = new T.Group()
    root.name = 'mont-cicadacea'
    root.add(malhaM(T, geoTronco, mM.fosco, 'cicadacea-tronco'))
    const copa = malhaM(T, geoCopa, mM.folha, 'cicadacea-copa')
    root.add(copa)
    root.userData.atualizar = (_dt = 0, t = 0) => {
      const tt = Number.isFinite(t) ? t : 0
      copa.rotation.z = sin(tt * 1.1) * 0.022
    }
    return root
  }
}

/** 3) araucaria(): araucária pré-histórica alta (~5,4 x 11,5 x 5,4 m, < 3,5 mil tris). */
export function prepararAraucaria(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const bTronco = new BancoM()
  const bCopa = new BancoM()

  // Raízes na base + tronco reto levemente torto até 10,8 m
  addTuboCor(bTronco, q0, [
    [0, -0.1, 0], [0.10, 3.2, -0.06], [-0.08, 6.8, 0.08], [0.04, 10.6, 0],
  ], [0.76, 0.48, 0.36, 0.16], 9, (t) => mistCor(TRONCO_B, TRONCO_A, t), { rug: 0.09, seed: 4.1 })
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.4
    addTuboCor(bTronco, q0, [
      [cos(a) * 0.40, 0.65, sin(a) * 0.40],
      [cos(a) * 1.15, 0.12, sin(a) * 1.15],
      [cos(a) * 1.55, -0.08, sin(a) * 1.55],
    ], [0.28, 0.18, 0.08], 6, () => TRONCO_B)
  }

  // 3 andares de galhos em candelabro (forma clássica de araucária!) com tufos achatados nas pontas
  const andares = [
    { y: 6.8, n: 5, raio: 2.35, sobe: 0.85, tufR: 1.05, off: 0.1 },
    { y: 8.8, n: 6, raio: 2.65, sobe: 0.95, tufR: 1.12, off: 0.6 },
    { y: 10.4, n: 5, raio: 1.75, sobe: 0.65, tufR: 0.98, off: 1.1 },
  ]
  for (const an of andares) {
    for (let i = 0; i < an.n; i++) {
      const a = (i / an.n) * PI * 2 + an.off
      const ca = cos(a), sa = sin(a)
      addTuboCor(bTronco, q0, [
        [ca * 0.20, an.y, sa * 0.20],
        [ca * an.raio * 0.60, an.y - 0.18, sa * an.raio * 0.60],
        [ca * an.raio, an.y + an.sobe, sa * an.raio],
      ], [0.14, 0.10, 0.06], 5, () => TRONCO_A)
      addEsferaOrg(bCopa, quadroEm(q0, ca * an.raio, an.y + an.sobe + 0.18, sa * an.raio),
        an.tufR, 0.36, an.tufR * 0.92, (_u, v) => mistCor(VERDE_CL, VERDE_ESC, v), 8, 5, 0.18, i + an.y)
    }
  }
  // Copa central no cimo (altura total ~11,5 m)
  addEsferaOrg(bCopa, quadroEm(q0, 0.04, 11.15, 0), 1.45, 0.42, 1.40, (_u, v) => mistCor(VERDE_CL, VERDE_ESC, v), 9, 5, 0.16, 9.2)

  const geoTronco = bTronco.construirGeo(T)
  const geoCopa = bCopa.construirGeo(T)

  return function criarAraucaria() {
    const root = new T.Group()
    root.name = 'mont-araucaria'
    root.add(malhaM(T, geoTronco, mM.fosco, 'araucaria-tronco'))
    root.add(malhaM(T, geoCopa, mM.fosco, 'araucaria-copa'))
    return root
  }
}

/** 4) osso(): ossada fóssil pré-histórica (~2,8 x 0,95 x 1,6 m) assentada no chão. */
export function prepararOsso(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoM()

  // Fêmur gigante deitado ao centro (2,8 m)
  addTuboCor(b, q0, [[-1.25, 0.26, 0.18], [-0.4, 0.20, 0.05], [0.5, 0.22, -0.06], [1.22, 0.28, -0.15]],
    [0.20, 0.14, 0.15, 0.22], 8, (t) => mistCor(OSSO_B, OSSO_A, sin(t * PI) * 0.6 + 0.3), { rug: 0.08, seed: 2.2 })
  for (const [x, y, z] of [[-1.32, 0.34, 0.28], [-1.30, 0.22, 0.05], [1.30, 0.36, -0.24], [1.28, 0.20, -0.02]]) {
    addEsferaOrg(b, quadroEm(q0, x, y, z), 0.18, 0.16, 0.16, () => OSSO_A, 7, 5, 0.10, x + 5)
  }
  // 3 costelas curvas saindo meio enterradas ao lado (marco visual pré-histórico!)
  for (let i = 0; i < 3; i++) {
    const ox = -0.65 + i * 0.62
    addTuboCor(b, q0, [
      [ox, -0.05, -0.58], [ox + 0.06, 0.62, -0.35], [ox + 0.10, 0.92, 0.12], [ox + 0.05, 0.68, 0.56],
    ], [0.11, 0.095, 0.075, 0.042], 7, (t) => mistCor(OSSO_B, OSSO_A, t), { rug: 0.07, seed: i + 4 })
  }
  const geo = b.construirGeo(T)

  return function criarOsso() {
    const root = new T.Group()
    root.name = 'mont-osso'
    root.add(malhaM(T, geo, mM.pedra, 'osso-malha'))
    return root
  }
}
