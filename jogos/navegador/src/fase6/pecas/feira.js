// Bancas de feira (3 tipos: frutas/hortifrúti, tecidos/fitas e cerâmica/especiarias)
// e casas do tabuleiro de 2 m ('clara' | 'escura') com borda luminosa reativa a { possivel, aviso, pisada }.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  brilhoVivo, lim, malhaPeca,
} from './base6.js'

const { sin, max, abs, PI } = Math

const COR_MAD_A = hexLin(0x8a5e36)
const COR_MAD_B = hexLin(0x634124)
const COR_CAIXA = hexLin(0xa87c4a)
const COR_CREME = hexLin(0xede2c8)
const COR_VERM = hexLin(0xb83a2c)
const COR_AZUL = hexLin(0x325e8c)
const COR_OURO = hexLin(0xd8a63c)
const COR_TERRA = hexLin(0xa85834)
const COR_VERDE = hexLin(0x4e8a38)
const COR_ABOB = hexLin(0xdc7224)
const COR_ROXO = hexLin(0x7c426e)
const COR_BARRO = hexLin(0x9e5e3a)
const COR_VIDRADO = hexLin(0x46788e)
const COR_LUZ_B = hexLin(0xffcc64)

const COR_LAJE_CLARA_A = hexLin(0xc8beaa)
const COR_LAJE_CLARA_B = hexLin(0xa89e8c)
const COR_LAJE_ESCURA_A = hexLin(0x525860)
const COR_LAJE_ESCURA_B = hexLin(0x3a4048)

const NOMES_BANCA = { frutas: 0, hortifruti: 0, legumes: 0, tecidos: 1, fitas: 1, panos: 1, ceramica: 2, ferragens: 2, especiarias: 2 }

/** Normaliza tipo de banca (número ou nome) em 0, 1 ou 2. */
function indiceBanca(tipo) {
  if (typeof tipo === 'number' && Number.isFinite(tipo)) return ((Math.round(tipo) % 3) + 3) % 3
  if (typeof tipo === 'string') {
    const k = tipo.trim().toLowerCase()
    if (NOMES_BANCA[k] !== undefined) return NOMES_BANCA[k]
    const n = parseInt(k, 10)
    if (Number.isFinite(n)) return ((n % 3) + 3) % 3
  }
  return 0
}

/** Constrói geometrias cacheadas para os 3 tipos de banca de feira e devolve fábrica banca(tipo). */
export function prepararBanca(T, m6) {
  const cache = [null, null, null]
  const matLanterna = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x704818, vertexColors: true, emissive: 0xffb84c, emissiveIntensity: 1.5, roughness: 0.32,
  }), 0.28, 1.65)

  function montarGeos(idx) {
    if (cache[idx]) return cache[idx]
    const bMad = new BancoCor()
    const bPano = new BancoCor()
    const bMerc = new BancoCor()
    const bFer = new BancoCor()
    const bLuz = new BancoCor()
    const q0 = criarQuadro(0, 0, 0)

    // 1. Estrutura de madeira comum: 4 postes firmes em y = 0, balcão de tábuas e travessas (3,1 m x 1,6 m)
    const hx = 1.50, hz = 0.72
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const altP = sz > 0 ? 2.28 : 2.62 // toldo inclinado para frente (+z)!
        addTuboArcoCor(bMad, quadroEm(q0, sx * hx, 0, sz * hz), [[0, 0, 0], [0, altP, 0]], [0.085, 0.068], 7, () => COR_MAD_B)
      }
      // Mão-francesa lateral
      addTuboArcoCor(bMad, q0, [[sx * hx, 1.95, hz], [sx * hx, 2.38, -hz]], 0.055, 5, () => COR_MAD_A)
    }
    // Travessa superior dianteira e traseira
    addTuboArcoCor(bMad, q0, [[-hx - 0.15, 2.26, hz], [hx + 0.15, 2.26, hz]], 0.06, 6, () => COR_MAD_B)
    addTuboArcoCor(bMad, q0, [[-hx - 0.15, 2.60, -hz], [hx + 0.15, 2.60, -hz]], 0.06, 6, () => COR_MAD_B)

    // Balcão frontal (y = 0..0.92 m) + prateleira inferior + saia de tábuas
    addCaixaBoleada(bMad, quadroEm(q0, 0, 0.90, 0.24), hx * 2 + 0.12, 0.10, 0.96, 0.025, COR_MAD_A)
    addCaixaBoleada(bMad, quadroEm(q0, 0, 0.44, 0.66), hx * 2 - 0.14, 0.86, 0.08, 0.02, COR_MAD_B)
    addCaixaBoleada(bMad, quadroEm(q0, 0, 0.26, 0.22), hx * 2 - 0.16, 0.08, 0.82, 0.02, COR_MAD_B)

    // 2. Toldo listrado em panoCor (sem textura!) com curva suave e babado frontal recortado
    const corListra = idx === 0 ? COR_VERM : (idx === 1 ? COR_AZUL : COR_TERRA)
    const corListra2 = idx === 1 ? COR_OURO : COR_CREME
    addSuperficieArco(bPano, q0, 14, 8, (u, v) => {
      const lx = (u - 0.5) * (hx * 2 + 0.52)
      const lz = -hz - 0.18 + v * (hz * 2 + 0.56)
      const ly = 2.64 - v * 0.40 + sin(v * PI) * 0.14
      return [lx, ly, lz]
    }, (u) => (Math.floor(u * 9) % 2 === 0 ? corListra : corListra2), { inverter: false })
    // Babado frontal ondulado pendurado na beira do toldo (+z)
    addSuperficieArco(bPano, q0, 18, 3, (u, v) => {
      const lx = (u - 0.5) * (hx * 2 + 0.52)
      const onda = abs(sin(u * PI * 9)) * 0.12
      const ly = 2.24 - v * (0.24 + onda)
      const lz = hz + 0.38 + sin(v * PI) * 0.04
      return [lx, ly, lz]
    }, (u) => (Math.floor(u * 9) % 2 === 0 ? corListra : corListra2), { inverter: false })

    // 3. Caixotes e mercadoria própria de cada tipo de banca!
    if (idx === 0) {
      // TIPO 0 — Frutas, legumes e abóboras da feira
      for (let c = -1; c <= 1; c++) {
        const qC = quadroEm(q0, c * 0.92, 1.06, 0.30, 0, 0.18, 0)
        addCaixaBoleada(bMad, qC, 0.78, 0.24, 0.62, 0.025, COR_CAIXA)
        // Frutas empilhadas dentro de cada caixote (maçãs vermelhas, verduras, abóboras)
        const corF = c === -1 ? COR_VERM : (c === 0 ? COR_VERDE : COR_ABOB)
        for (let k = 0; k < 6; k++) {
          const fx = ((k % 3) - 1) * 0.22, fz = (Math.floor(k / 3) - 0.5) * 0.22
          addEsferaArcoCor(bMerc, quadroEm(qC, fx, 0.16, fz), 0.11, 0.10, 0.11, () => corF, 8, 5)
        }
      }
      // Abóbora grande no chão ao lado do balcão (base em y = 0!)
      addEsferaArcoCor(bMerc, quadroEm(q0, -1.15, 0.22, 0.92), 0.26, 0.22, 0.26, () => COR_ABOB, 10, 6)
    } else if (idx === 1) {
      // TIPO 1 — Tecidos enrolados, fitas e tapetes coloridos
      const coresRolo = [COR_VERM, COR_AZUL, COR_OURO, COR_ROXO, COR_VERDE]
      for (let k = 0; k < 5; k++) {
        const rx = -1.05 + k * 0.52
        addTuboArcoCor(bPano, quadroEm(q0, rx, 1.08, 0.28, 0.12 * (k - 2), 0, PI * 0.5),
          [[0, -0.32, 0], [0, 0.32, 0]], 0.12, 10, () => coresRolo[k])
      }
      // Fitas coloridas penduradas na lateral direita
      for (let k = 0; k < 3; k++) {
        addSuperficieArco(bPano, quadroEm(q0, hx - 0.04, 2.20, -0.25 + k * 0.28), 3, 5,
          (u, v) => [sin(v * PI) * 0.06, -v * 0.85, (u - 0.5) * 0.16], () => coresRolo[k], { inverter: false })
      }
    } else {
      // TIPO 2 — Cerâmica vidrada, barris de especiarias e lampião aceso!
      for (let k = 0; k < 4; k++) {
        const ax = -1.05 + k * 0.68
        const qJar = quadroEm(q0, ax, 0.95, 0.25)
        addTuboArcoCor(bMerc, qJar, [[0, 0, 0], [0, 0.18, 0], [0, 0.38, 0], [0, 0.48, 0]], [0.12, 0.19, 0.10, 0.13], 10,
          () => (k % 2 === 0 ? COR_BARRO : COR_VIDRADO))
      }
      // Barril de especiarias encostado na frente esquerda (base em y = 0)
      addTuboArcoCor(bMad, quadroEm(q0, -1.15, 0, 0.96), [[0, 0, 0], [0, 0.32, 0], [0, 0.64, 0]], [0.22, 0.27, 0.22], 10, () => COR_MAD_A)
      addTuboArcoCor(bFer, quadroEm(q0, -1.15, 0.18, 0.96), [[0, 0, 0], [0, 0.05, 0]], 0.26, 10, () => COR_MAD_B)
      // Lampião de ferro pendurado no canto superior direito
      addTuboArcoCor(bFer, quadroEm(q0, hx - 0.25, 2.26, hz), [[0, 0, 0], [0, -0.32, 0]], 0.018, 4, () => COR_MAD_B)
      addCaixaBoleada(bLuz, quadroEm(q0, hx - 0.25, 1.82, hz), 0.18, 0.26, 0.18, 0.03, COR_LUZ_B)
    }

    cache[idx] = {
      mad: bMad.construirGeo(T),
      pano: bPano.construirGeo(T),
      merc: bMerc.construirGeo(T),
      fer: bFer.construirGeo(T),
      luz: bLuz.construirGeo(T),
    }
    return cache[idx]
  }

  return function criarBanca(tipo = 0) {
    const idx = indiceBanca(tipo)
    const g = montarGeos(idx)
    const grupo = new T.Group()
    grupo.name = `peca-banca-${idx}`

    if (g.mad) grupo.add(malhaPeca(T, g.mad, m6.madeira, `banca-${idx}-mad`))
    const mPano = g.pano ? malhaPeca(T, g.pano, m6.pano, `banca-${idx}-toldo`) : null
    if (mPano) grupo.add(mPano)
    if (g.merc) grupo.add(malhaPeca(T, g.merc, m6.ceramica, `banca-${idx}-merc`))
    if (g.fer) grupo.add(malhaPeca(T, g.fer, m6.ferro, `banca-${idx}-fer`))
    if (g.luz) grupo.add(malhaPeca(T, g.luz, matLanterna, `banca-${idx}-luz`, false))

    function atualizar(t = 0) {
      if (idx === 2) matLanterna.emissiveIntensity = 1.45 + sin(t * 3.8) * 0.18
    }

    atualizar(0)
    return { grupo, atualizar }
  }
}

/** Constrói geometrias partilhadas da laje de 2 m do tabuleiro e devolve fábrica casa(tipo). */
export function prepararCasa(T, m6) {
  // Laje chanfrada de 2 m x 2 m (1,96 m para deixar junta fina de argamassa), base em y = 0, topo em y = 0,14 m!
  const criarGeoLaje = (clara) => {
    const b = new BancoCor()
    const cA = clara ? COR_LAJE_CLARA_A : COR_LAJE_ESCURA_A
    const cB = clara ? COR_LAJE_CLARA_B : COR_LAJE_ESCURA_B
    const q0 = criarQuadro(0, 0, 0)
    addCaixaBoleada(b, quadroEm(q0, 0, 0.07, 0), 1.96, 0.14, 1.96, 0.03,
      (nx, ny, nz) => (ny > 0.5 ? mistCor(cA, cB, (abs(nx) + abs(nz)) * 0.25) : cB))
    // Relevo central esculpido sutil (evita face lisa chapada!)
    addCaixaBoleada(b, quadroEm(q0, 0, 0.142, 0), 1.46, 0.016, 1.46, 0.008, cA)
    return b.construirGeo(T)
  }

  const geoClara = criarGeoLaje(true)
  const geoEscura = criarGeoLaje(false)

  // Moldura de borda luminosa embutida no topo (4 tiras chanfradas formando anel de 1,86 m)
  const bBorda = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  const corBorda = hexLin(0xffffff)
  addCaixaBoleada(bBorda, quadroEm(q0, 0, 0.145, 0.88), 1.88, 0.018, 0.11, 0.005, corBorda)
  addCaixaBoleada(bBorda, quadroEm(q0, 0, 0.145, -0.88), 1.88, 0.018, 0.11, 0.005, corBorda)
  addCaixaBoleada(bBorda, quadroEm(q0, 0.88, 0.145, 0), 0.11, 0.018, 1.66, 0.005, corBorda)
  addCaixaBoleada(bBorda, quadroEm(q0, -0.88, 0.145, 0), 0.11, 0.018, 1.66, 0.005, corBorda)
  const geoBorda = bBorda.construirGeo(T)

  const C_IDLE = new T.Color(0x6e6a60)
  const C_POSSIVEL = new T.Color(0x3ce4a0)
  const C_AVISO = new T.Color(0xff5e24)
  const C_PISADA = new T.Color(0xffd466)

  return function criarCasa(tipo = 'clara') {
    const clara = String(tipo || 'clara').toLowerCase() !== 'escura'
    const grupo = new T.Group()
    grupo.name = `peca-casa-${clara ? 'clara' : 'escura'}`

    const base = new T.Group()
    base.add(malhaPeca(T, clara ? geoClara : geoEscura, m6.pedra, 'casa-laje'))

    // Material próprio da borda para cada laje acender de forma independente (brilho vivo, nunca chapado!)
    const matBorda = brilhoVivo(new T.MeshStandardMaterial({
      color: clara ? 0x9c9484 : 0x424850,
      emissive: 0x000000,
      emissiveIntensity: 0.0,
      roughness: 0.35,
      metalness: 0.12,
    }), 0.32, 1.65)
    const mBorda = malhaPeca(T, geoBorda, matBorda, 'casa-borda', false)
    base.add(mBorda)
    grupo.add(base)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const aviso = typeof estado?.aviso === 'number' ? lim(estado.aviso) : (estado?.aviso ? 1 : 0)
      const pisada = typeof estado?.pisada === 'number' ? lim(estado.pisada) : (estado?.pisada ? 1 : 0)
      const possivel = typeof estado?.possivel === 'number' ? lim(estado.possivel) : (estado?.possivel ? 1 : 0)

      // Leve afundamento tátil ao pisar na casa
      base.position.y = -pisada * 0.022

      if (aviso > 0.02) {
        matBorda.emissive.copy(C_AVISO)
        matBorda.emissiveIntensity = aviso * (1.35 + 0.55 * sin(t * 9.0))
      } else if (pisada > 0.02) {
        matBorda.emissive.copy(C_PISADA)
        matBorda.emissiveIntensity = pisada * (1.15 + 0.20 * sin(t * 3.5))
      } else if (possivel > 0.02) {
        matBorda.emissive.copy(C_POSSIVEL)
        matBorda.emissiveIntensity = possivel * (0.95 + 0.30 * sin(t * 4.2))
      } else {
        matBorda.emissive.copy(C_IDLE)
        matBorda.emissiveIntensity = 0.0
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
