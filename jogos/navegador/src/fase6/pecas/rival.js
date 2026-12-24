// Rival da feira de Valdora: cavalinho de madeira pintada (~1,62 m de altura),
// corpo orgânico torneado, crina ondulada, sela, arreios com guizos e 4 pernas articuladas.
// Base em y = 0, virado para +z. estado: { salto 0..1, empurrado 0..1, humor }.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  curva3, loftCor, cap, malhaPeca,
} from './base6.js'

const { sin, cos, max, min, abs, PI } = Math

const COR_CAV_CORPO = hexLin(0xdcc9a2)
const COR_CAV_MANCHA = hexLin(0xa86f3e)
const COR_CAV_FOCINHO = hexLin(0xb89e78)
const COR_CRINA = hexLin(0x7c451e)
const COR_CRINA_LUZ = hexLin(0xa6642c)
const COR_CASCO = hexLin(0x3a2a1e)
const COR_SELA_VERM = hexLin(0x9e2f28)
const COR_SELA_OURO = hexLin(0xd4a03a)
const COR_ARREIO = hexLin(0x52311a)
const COR_GUIZO = hexLin(0xd8a842)

/** Constrói geometrias partilhadas do cavalinho de feira e devolve fábrica rival(). */
export function prepararRival(T, m6) {
  // 1. Corpo (torso + peito + garupa) em loft orgânico contínuo (y_centro ~ 0.88 m)
  const geoCorpo = loftCor(T, 22, 18,
    curva3(T, [0, 0.84, -0.58], [0, 0.88, -0.15], [0, 0.90, 0.25], [0, 0.95, 0.56]),
    (t) => [cap(t, 0.25 + 0.04 * sin(t * PI), 0.16, 0.18), cap(t, 0.27 + 0.04 * sin(t * PI), 0.16, 0.18)],
    (t, g) => 0.015 * sin(g * 2 + t * 5),
    (t, g) => {
      const m = sin(t * 7 + cos(g * 2)) > 0.45
      return m ? mistCor(COR_CAV_CORPO, COR_CAV_MANCHA, 0.65) : COR_CAV_CORPO
    })

  // 2. Pescoço arqueado + cabeça esculpida (ancorada em [0, 0.98, 0.44] para animar separado!)
  const geoPescoco = loftCor(T, 16, 16,
    curva3(T, [0, -0.05, -0.06], [0, 0.22, 0.10], [0, 0.46, 0.16]),
    (t) => [cap(t, 0.17 * (1 - t * 0.34), 0.06, 0.12), cap(t, 0.20 * (1 - t * 0.32), 0.06, 0.12)],
    null,
    (t) => mistCor(COR_CAV_CORPO, COR_CAV_MANCHA, t * 0.2))

  const geoCabeca = loftCor(T, 16, 16,
    curva3(T, [0, 0.48, 0.10], [0, 0.45, 0.28], [0, 0.32, 0.48], [0, 0.25, 0.56]),
    (t) => [cap(t, 0.135 * (1 - t * 0.40), 0.18, 0.18), cap(t, 0.145 * (1 - t * 0.44), 0.18, 0.18)],
    null,
    (t) => (t > 0.65 ? COR_CAV_FOCINHO : COR_CAV_CORPO))

  // Crina ondulada de madeira esculpida ao longo da nuca + orelhas + rédeas na cabeça
  const bCabExtra = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  for (let k = 0; k < 7; k++) {
    const t = k / 6
    const y = 0.08 + t * 0.48, z = -0.06 + t * 0.18 - sin(t * PI) * 0.04
    const ond = (k % 2 === 0 ? 1 : -1) * 0.03
    addEsferaArcoCor(bCabExtra, quadroEm(q0, ond, y, z, 0, 0.3, ond * 4), 0.065, 0.095, 0.085,
      (u, v) => mistCor(COR_CRINA, COR_CRINA_LUZ, v * 0.55), 8, 5)
  }
  // Topete e duas orelhinhas pontudas (topo da cabeça + orelhas em ~1,62 m!)
  addEsferaArcoCor(bCabExtra, quadroEm(q0, 0, 0.58, 0.21, 0, 0.4, 0), 0.055, 0.07, 0.09, () => COR_CRINA_LUZ, 7, 5)
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bCabExtra, quadroEm(q0, sx * 0.075, 0.54, 0.15, 0, 0.15, -sx * 0.24),
      [[0, 0, 0], [0, 0.12, 0.02]], [0.042, 0.012], 7, () => COR_CAV_MANCHA)
  }
  // Cabeçada / arreio pintado no focinho e faces
  const bArrCab = new BancoCor()
  addTuboArcoCor(bArrCab, quadroEm(q0, 0, 0.31, 0.47, 0, PI * 0.38, 0), [[0, -0.01, 0], [0, 0.025, 0]], 0.095, 12, () => COR_ARREIO)
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bArrCab, q0, [[sx * 0.09, 0.31, 0.45], [sx * 0.11, 0.48, 0.18]], 0.016, 5, () => COR_ARREIO)
    addEsferaArcoCor(bArrCab, quadroEm(q0, sx * 0.095, 0.31, 0.45), 0.026, 0.026, 0.026, () => COR_GUIZO, 6, 4)
  }
  const geoCabExtra = bCabExtra.construirGeo(T)
  const geoArrCab = bArrCab.construirGeo(T)

  // 3. Manta da sela (panoCor sem textura!) + sela de madeira pintada e estribos
  const bManta = new BancoCor()
  addSuperficieArco(bManta, criarQuadro(0, 0.90, 0.02), 10, 8, (u, v) => {
    const ang = (u - 0.5) * PI * 1.12
    const lz = (v - 0.5) * 0.56
    const rr = 0.295
    return [sin(ang) * rr, cos(ang) * rr - 0.01, lz]
  }, (u, v) => (abs(u - 0.5) > 0.40 || abs(v - 0.5) > 0.38 ? COR_SELA_OURO : COR_SELA_VERM), { inverter: false })
  const geoManta = bManta.construirGeo(T)

  const bArreio = new BancoCor()
  // Assento da sela + arção dianteiro e traseiro + peitoral com 3 guizos dourados
  addCaixaBoleada(bArreio, criarQuadro(0, 1.18, 0.02), 0.30, 0.07, 0.38, 0.025, COR_ARREIO)
  addEsferaArcoCor(bArreio, criarQuadro(0, 1.24, 0.18), 0.14, 0.08, 0.06, () => COR_SELA_OURO, 8, 5)
  addEsferaArcoCor(bArreio, criarQuadro(0, 1.25, -0.14), 0.15, 0.09, 0.06, () => COR_SELA_OURO, 8, 5)
  // Faixa peitoral e 3 guizos na frente do peito
  const ptsPeit = []
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10 - 0.5) * PI * 0.85
    ptsPeit.push([sin(a) * 0.27, 0.92 - cos(a) * 0.08, 0.34 + cos(a) * 0.26])
  }
  addTuboArcoCor(bArreio, q0, ptsPeit, 0.022, 6, () => COR_ARREIO)
  for (const a of [-0.55, 0, 0.55]) {
    addEsferaArcoCor(bArreio, criarQuadro(sin(a) * 0.28, 0.82, 0.36 + cos(a) * 0.27), 0.036, 0.036, 0.036, () => COR_GUIZO, 7, 5)
  }
  const geoArreio = bArreio.construirGeo(T)

  // 4. Perna torneada partilhada (pivô na anca/ombro em y = 0.78 m -> casco toca exatamente y = 0!)
  const geoPerna = loftCor(T, 14, 12,
    curva3(T, [0, 0, 0], [0, -0.36, 0.03], [0, -0.78, 0]),
    (t) => [cap(t, t > 0.84 ? 0.068 : 0.085 * (1 - t * 0.35), 0.08, 0.02), cap(t, t > 0.84 ? 0.072 : 0.092 * (1 - t * 0.35), 0.08, 0.02)],
    null,
    (t) => (t > 0.84 ? COR_CASCO : mistCor(COR_CAV_CORPO, COR_CAV_MANCHA, t > 0.55 ? 0.45 : 0.1)))

  // 5. Cauda esculpida fofa (pivô na garupa em [0, 0.96, -0.54])
  const geoCauda = loftCor(T, 12, 10,
    curva3(T, [0, 0, 0], [0, -0.14, -0.20], [0, -0.44, -0.24], [0, -0.62, -0.18]),
    (t) => [cap(t, 0.065 + 0.045 * sin(t * PI), 0.10, 0.14), cap(t, 0.07 + 0.05 * sin(t * PI), 0.10, 0.14)],
    (t, g) => 0.08 * sin(g * 4 + t * 8),
    (t) => mistCor(COR_CRINA, COR_CRINA_LUZ, t * 0.5))

  const geoOlho = new T.SphereGeometry(0.034, 12, 8)
  const geoBri = new T.SphereGeometry(0.011, 8, 6)

  return function criarRival() {
    const grupo = new T.Group()
    grupo.name = 'peca-rival'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoCorpo, m6.madeiraPintada, 'rival-corpo'))
    corpo.add(malhaPeca(T, geoManta, m6.pano, 'rival-manta'))
    corpo.add(malhaPeca(T, geoArreio, m6.madeiraPintada, 'rival-arreio'))

    // Cabeça + pescoço articulados
    const cab = new T.Group()
    cab.position.set(0, 0.98, 0.44)
    cab.add(malhaPeca(T, geoPescoco, m6.madeiraPintada, 'rival-pescoco'))
    cab.add(malhaPeca(T, geoCabeca, m6.madeiraPintada, 'rival-cabeca'))
    cab.add(malhaPeca(T, geoCabExtra, m6.madeiraPintada, 'rival-crina'))
    cab.add(malhaPeca(T, geoArrCab, m6.madeiraPintada, 'rival-cabecada'))
    for (const sx of [-1, 1]) {
      const o = new T.Mesh(geoOlho, m6.olhoEscuro)
      o.position.set(sx * 0.095, 0.44, 0.29)
      const b = new T.Mesh(geoBri, m6.olhoBrilho)
      b.position.set(sx * 0.014, 0.012, 0.028)
      o.add(b)
      cab.add(o)
    }
    corpo.add(cab)

    // Cauda articulada
    const cauda = malhaPeca(T, geoCauda, m6.madeiraPintada, 'rival-cauda')
    cauda.position.set(0, 0.96, -0.54)
    corpo.add(cauda)

    // 4 pernas (2 dianteiras + 2 traseiras, cascos exatamente em y = 0!)
    const posPernas = [
      [-0.17, 0.78, 0.34, true], [0.17, 0.78, 0.34, true],
      [-0.17, 0.78, -0.38, false], [0.17, 0.78, -0.38, false],
    ]
    const pernas = posPernas.map(([px, py, pz, frente], i) => {
      const pm = malhaPeca(T, geoPerna, m6.madeiraPintada, `rival-perna-${i}`)
      pm.position.set(px, py, pz)
      corpo.add(pm)
      return { mesh: pm, frente, par: i % 2 === 0 ? 1 : -1 }
    })

    grupo.add(corpo)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const salto = max(0, min(1, estado?.salto ?? 0))
      const emp = max(0, min(1, estado?.empurrado ?? 0))
      const humor = estado?.humor ?? 'calmo'
      const alegre = humor === 'alegre' || humor === 'festa' ? 1 : 0
      const atento = humor === 'atento' || humor === 'surpreso' ? 1 : 0

      // Salto em arco gracioso + recuo cômico ao ser empurrado (base volta exata a y = 0!)
      const arcoSalto = sin(salto * PI)
      const balancoAlegre = alegre * abs(sin(t * 5.2)) * 0.08
      corpo.position.y = arcoSalto * 0.85 + balancoAlegre
      corpo.position.z = -emp * 0.22
      corpo.rotation.x = -arcoSalto * 0.34 + emp * 0.28 + sin(t * 2.1) * 0.015
      corpo.rotation.z = sin(t * 14.0) * emp * 0.14 + sin(t * 2.6) * alegre * 0.06

      cab.rotation.x = -arcoSalto * 0.18 - atento * 0.14 + sin(t * (2.4 + alegre * 2.5)) * (0.045 + alegre * 0.06)
      cab.rotation.y = sin(t * 1.4) * (0.08 + atento * 0.12)
      cauda.rotation.x = 0.22 + arcoSalto * 0.55 + emp * 0.35
      cauda.rotation.z = sin(t * (3.2 + alegre * 4.0)) * (0.14 + alegre * 0.20)

      for (const p of pernas) {
        if (p.frente) {
          p.mesh.rotation.x = -arcoSalto * 0.88 - emp * 0.35 + sin(t * 4.8) * alegre * 0.22 * p.par
        } else {
          p.mesh.rotation.x = arcoSalto * 0.62 + emp * 0.25 - sin(t * 4.8) * alegre * 0.18 * p.par
        }
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
