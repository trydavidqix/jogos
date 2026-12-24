// Mira, a feirante de Valdora (~1,50 m, estilizada como o herói, com avental, lenço e bolsa de moedas)
// e a cenoura pequena com rama folhuda. Ambas com base exata em y = 0 e frente em +z.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  curva3, loftCor, cap, lim, malhaPeca,
} from './base6.js'

const { sin, cos, max, abs, PI } = Math

const COR_PELE = hexLin(0xe8be98)
const COR_BOCHECHA = hexLin(0xdc8878)
const COR_CABELO = hexLin(0x4a2c1c)
const COR_LENCO = hexLin(0xb84634)
const COR_VESTIDO = hexLin(0x3a6476)
const COR_MANGA = hexLin(0xeae0cc)
const COR_AVENTAL = hexLin(0xf0eadc)
const COR_BOLSA = hexLin(0x7c4a26)
const COR_FECHO = hexLin(0xdca842)
const COR_BOTA = hexLin(0x4e321e)
const COR_CENOURA = hexLin(0xe47424)
const COR_CENOURA_ESC = hexLin(0xb84c14)
const COR_RAMA_A = hexLin(0x4e8c36)
const COR_RAMA_B = hexLin(0x72b046)

/** Constrói geometrias partilhadas da feirante Mira e devolve fábrica mira(). */
export function prepararMira(T, m6) {
  const q0 = criarQuadro(0, 0, 0)

  // 1. Botas firmes em y = 0 + saia/túnica rodada de feirante (altura cintura ~ 0.68 m, ombros ~ 1.04 m)
  const bCorpo = new BancoCor()
  for (const sx of [-1, 1]) {
    addCaixaBoleada(bCorpo, quadroEm(q0, sx * 0.12, 0.08, 0.03), 0.14, 0.16, 0.22, 0.04, COR_BOTA)
  }
  const geoBotas = bCorpo.construirGeo(T)

  // Saia rodada + blusa em loft suave (y = 0.14..1.05 m)
  const geoVestido = loftCor(T, 18, 16,
    curva3(T, [0, 0.14, 0], [0, 0.48, 0], [0, 0.72, 0], [0, 1.05, 0]),
    (t) => {
      const r = t < 0.55 ? (0.34 - t * 0.24) : (0.19 + sin((t - 0.55) / 0.45 * PI) * 0.06)
      return [cap(t, r, 0.04, 0.08), cap(t, r * 0.88, 0.04, 0.08)]
    },
    null, (t) => (t > 0.62 ? COR_MANGA : COR_VESTIDO))

  // Avental creme na frente + bolsa de moedas gorducha pendurada no cinto!
  const bAvental = new BancoCor()
  addSuperficieArco(bAvental, criarQuadro(0, 0.70, 0), 10, 8, (u, v) => {
    const a = (u - 0.5) * PI * 0.78
    const rr = 0.229 + v * 0.13
    return [sin(a) * rr, -v * 0.52, cos(a) * rr]
  }, (u, v) => (v > 0.86 ? COR_LENCO : COR_AVENTAL), { inverter: false })
  // Peitilho do avental sobre a blusa
  addCaixaBoleada(bAvental, criarQuadro(0, 0.86, 0.175), 0.24, 0.24, 0.04, 0.015, COR_AVENTAL)
  const geoAvental = bAvental.construirGeo(T)

  const bBolsa = new BancoCor()
  // Cinto de couro + bolsa redonda de moedas no quadril esquerdo (+x local) com fecho dourado
  addTuboArcoCor(bBolsa, criarQuadro(0, 0.71, 0), [[0, -0.025, 0], [0, 0.025, 0]], 0.215, 14, () => COR_BOLSA)
  addTuboArcoCor(bBolsa, criarQuadro(0.24, 0.54, 0.09, 0, 0, -0.18), [[0, 0, 0], [0, 0.09, 0], [0, 0.16, 0]], [0.105, 0.095, 0.045], 10, () => COR_BOLSA)
  addEsferaArcoCor(bBolsa, criarQuadro(0.24, 0.69, 0.11), 0.036, 0.036, 0.036, () => COR_FECHO, 7, 5)
  const geoBolsa = bBolsa.construirGeo(T)

  // 2. Cabeça estilizada expressiva (proporção fofa estilo herói, centro ~ 1.28 m -> topo ~ 1.50 m!)
  const bCab = new BancoCor()
  addTuboArcoCor(bCab, q0, [[0, -0.05, 0], [0, 0.08, 0]], [0.068, 0.062], 10, () => COR_PELE)
  addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.21, 0.01), 0.185, 0.195, 0.185, () => COR_PELE, 16, 12)
  // Narizinho + bochechas rosadas
  addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.19, 0.19), 0.028, 0.024, 0.028, () => COR_PELE, 7, 5)
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bCab, quadroEm(q0, sx * 0.105, 0.165, 0.15), 0.042, 0.026, 0.022, () => COR_BOCHECHA, 7, 5)
  }
  addTuboArcoCor(bCab, q0, [[-.04,.148,.182],[0,.138,.184],[.04,.148,.182]],.006,6,()=>hexLin(0x9b4838))
  const geoCab = bCab.construirGeo(T)

  // Cabelo com coque + lenço de feirante
  const bCabPano = new BancoCor()
  addEsferaArcoCor(bCabPano, quadroEm(q0, 0, 0.25, -0.02), 0.198, 0.192, 0.198, () => COR_CABELO, 14, 10)
  addEsferaArcoCor(bCabPano, quadroEm(q0, 0, 0.26, -0.22), 0.095, 0.092, 0.088, () => COR_CABELO, 10, 7)
  // Faixa do lenço vermelho ao redor da cabeça + laço lateral
  addTuboArcoCor(bCabPano, quadroEm(q0, 0, 0.30, -0.01, 0, -0.22, 0), [[0, -0.045, 0], [0, 0.045, 0]], [0.204, 0.196], 16, () => COR_LENCO)
  addEsferaArcoCor(bCabPano, quadroEm(q0, 0.18, 0.29, 0.04, 0, 0, -0.4), 0.06, 0.04, 0.04, () => COR_LENCO, 7, 5)
  const geoCabelo = bCabPano.construirGeo(T)

  // 3. Braço simples articulado (ombro em 0, mão em y = -0.38)
  const geoBraco = loftCor(T, 10, 10,
    curva3(T, [0, 0, 0], [0, -0.18, 0.03], [0, -0.37, 0.06]),
    (t) => [cap(t, t < 0.45 ? 0.072 : 0.048, 0.08, 0.10), cap(t, t < 0.45 ? 0.072 : 0.048, 0.08, 0.10)],
    null, (t) => (t > 0.72 ? COR_PELE : COR_MANGA))

  const geoOlho = new T.SphereGeometry(0.028, 10, 8)
  const geoBri = new T.SphereGeometry(0.010, 7, 5)

  return function criarMira() {
    const grupo = new T.Group()
    grupo.name = 'peca-mira'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoBotas, m6.madeiraPintada, 'mira-botas'))
    corpo.add(malhaPeca(T, geoVestido, m6.pano, 'mira-vestido'))
    corpo.add(malhaPeca(T, geoAvental, m6.pano, 'mira-avental'))
    corpo.add(malhaPeca(T, geoBolsa, m6.madeiraPintada, 'mira-bolsa'))

    // Cabeça articulada
    const cab = new T.Group()
    cab.position.set(0, 1.05, 0)
    cab.add(malhaPeca(T, geoCab, m6.pele, 'mira-cabeca'))
    cab.add(malhaPeca(T, geoCabelo, m6.pano, 'mira-cabelo'))
    const olhos = [-1, 1].map((sx) => {
      const o = new T.Mesh(geoOlho, m6.olhoEscuro)
      o.position.set(sx * 0.068, 0.22, 0.165)
      const b = new T.Mesh(geoBri, m6.olhoBrilho)
      b.position.set(sx * 0.010, 0.011, 0.024)
      o.add(b)
      cab.add(o)
      return o
    })
    corpo.add(cab)

    // Braço direito (-x local, acena!) e esquerdo (+x local, junto à bolsa de moedas!)
    const bracoDir = malhaPeca(T, geoBraco, m6.pano, 'mira-braco-d')
    bracoDir.position.set(-0.24, 0.99, 0.02)
    const bracoEsq = malhaPeca(T, geoBraco, m6.pano, 'mira-braco-e')
    bracoEsq.position.set(0.24, 0.99, 0.02)
    corpo.add(bracoDir, bracoEsq)

    grupo.add(corpo)

    let pisca = 2.6, fPisca = 0

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const d = dt || 0.016
      const aceno = typeof estado?.aceno === 'number' ? lim(estado.aceno) : (estado?.aceno ? 1 : 0)
      const fala = typeof estado?.fala === 'number' ? lim(estado.fala) : (estado?.fala ? 1 : 0)

      const resp = sin(t * 2.1)
      corpo.scale.y = 1 + sin(t * 5.2) * fala * 0.009
      corpo.rotation.y = sin(t * 1.1) * (0.04 + fala * 0.08)
      corpo.rotation.z = sin(t * 2.8) * fala * 0.04

      // Aceno simpático com o braço direito erguido!
      if (aceno > 0.05) {
        bracoDir.rotation.z = -2.45 * aceno + sin(t * 7.5) * 0.34 * aceno
        bracoDir.rotation.x = -0.35 * aceno
      } else {
        bracoDir.rotation.z = -0.18 - fala * (0.35 + sin(t * 6.0) * 0.22)
        bracoDir.rotation.x = -0.10 - fala * (0.45 + cos(t * 5.4) * 0.25) + resp * 0.04
      }
      bracoEsq.rotation.z = 0.22 + fala * (0.25 + cos(t * 5.6) * 0.16)
      bracoEsq.rotation.x = -0.12 - fala * 0.35 - resp * 0.04

      cab.rotation.z = sin(t * 2.2) * (0.04 + aceno * 0.10)
      cab.rotation.x = sin(t * (2.0 + fala * 4.5)) * (0.03 + fala * 0.09)

      pisca -= d
      if (pisca < 0) { pisca = 2.4 + (sin(t * 6.1) + 1) * 1.4; fPisca = 1 }
      fPisca = max(0, fPisca - d * 6.0)
      const ey = max(0.12, 1 - sin(fPisca * PI) * 0.88)
      for (const o of olhos) o.scale.set(1, ey, 1)
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** Constrói geometria partilhada da cenoura pequena com rama folhuda e devolve fábrica cenoura(). */
export function prepararCenoura(T, m6) {
  // Raiz gordinha de cenoura (~0,26 m) com sulcos leves e ponta assentada em y = 0
  const geoRaiz = loftCor(T, 14, 12,
    curva3(T, [0, 0, 0], [0.01, 0.13, 0.01], [0, 0.26, 0]),
    (t) => [cap(t, 0.016 + t * 0.048, 0.06, 0.18), cap(t, 0.016 + t * 0.048, 0.06, 0.18)],
    (t) => 0.06 * sin(t * 26),
    (t) => mistCor(COR_CENOURA_ESC, COR_CENOURA, 0.35 + 0.65 * (0.5 + 0.5 * sin(t * 26))))

  // Rama verde de 5 folhas arqueadas saindo do topo (y = 0.24..0.40 m)
  const bRama = new BancoCor()
  const qTopo = criarQuadro(0, 0.24, 0)
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * PI * 2 + 0.3
    const qf = quadroEm(qTopo, 0, 0, 0, a)
    addSuperficieArco(bRama, qf, 5, 3, (u, v) => {
      const larg = sin(u * PI) * 0.038 * (v * 2 - 1)
      const alt = u * 0.16 - u * u * 0.03
      const fora = u * u * 0.09 + 0.01
      return [larg, alt, fora]
    }, (u) => mistCor(COR_RAMA_A, COR_RAMA_B, u), { inverter: false })
  }
  const geoRama = bRama.construirGeo(T)

  return function criarCenoura() {
    const grupo = new T.Group()
    grupo.name = 'peca-cenoura'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoRaiz, m6.ceramica, 'cenoura-raiz'))
    corpo.add(malhaPeca(T, geoRama, m6.folha, 'cenoura-rama'))
    grupo.add(corpo)

    function atualizar(t = 0) {
      corpo.rotation.z = sin(t * 2.4) * 0.05
      corpo.rotation.y = sin(t * 1.1) * 0.06
    }

    atualizar(0)
    return { grupo, atualizar }
  }
}
