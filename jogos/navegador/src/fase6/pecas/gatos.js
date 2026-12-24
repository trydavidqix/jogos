// Gatos compridos e fofos da feira de Valdora:
// gatos(comprimento em casas de 0,5 m, forma 'reta'|'L'|'S', cor) -> { grupo, atualizar(t, dt, estado), celulas }
// Ocupam casas exatas de 0,5 m, base assentada em y = 0, cara virada para +z, com orelhas e cauda.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor,
  curva3, loftCor, cap, lim, malhaPeca,
} from './base6.js'

const { sin, cos, max, abs, round, PI } = Math

const CASA = 0.5 // lado exato de cada casa em metros
const PALETA_NOMES = {
  laranja: 0xd9863c,
  canela: 0xb86d38,
  creme: 0xe6d4b0,
  branco: 0xeae4d8,
  cinza: 0x868c94,
  preto: 0x2e2e36,
  azul: 0x627c96,
  rosa: 0xd89aa4,
  malhado: 0xd8b482,
}

const COR_BARRIGA = hexLin(0xf0e6d2)
const COR_NARIZ = hexLin(0xdc7880)
const COR_BIGODE = hexLin(0xebe4d4)

/** Converte cor (hex numérico, '#rrggbb' ou nome) em cor linear [r, g, b]. */
function corGatoLin(cor) {
  if (typeof cor === 'number' && Number.isFinite(cor)) return hexLin(cor)
  if (typeof cor === 'string') {
    const s = cor.trim().toLowerCase()
    if (PALETA_NOMES[s] !== undefined) return hexLin(PALETA_NOMES[s])
    const limpo = s.startsWith('#') ? s.slice(1) : s
    const n = parseInt(limpo, 16)
    if (Number.isFinite(n)) return hexLin(n)
  }
  return hexLin(0xd9863c)
}

/** Gera a lista de casas [ix, iz] (em unidades de 0,5 m) para 'reta', 'L' ou 'S'. */
function gerarCelulas(comprimento, forma) {
  const n = max(2, round(comprimento || 3))
  const f = String(forma || 'reta').toUpperCase()
  const cels = []
  if (f === 'L') {
    for (let k = 0; k < n - 1; k++) cels.push([0, k])
    cels.push([1, n - 2])
  } else if (f === 'S') {
    if (n === 2) {
      cels.push([0, 0], [1, 0])
    } else if (n === 3) {
      cels.push([0, 0], [0, 1], [1, 1])
    } else {
      const meio = Math.floor(n / 2)
      for (let k = 0; k < meio; k++) cels.push([0, k])
      for (let k = 0; k < n - meio; k++) cels.push([1, meio - 1 + k])
    }
  } else {
    for (let k = 0; k < n; k++) cels.push([0, k])
  }
  return cels
}

/** Constrói geometrias partilhadas (olhos, nariz, cauda) e devolve fábrica gatos(). */
export function prepararGatos(T, m6) {
  const geoOlho = new T.SphereGeometry(0.036, 12, 8)
  const geoBri = new T.SphereGeometry(0.012, 8, 6)

  // Cauda fofa em S erguida (pivô na base da garupa)
  const geoCaudaBase = (corBase, corEscura) => loftCor(T, 14, 10,
    curva3(T, [0, 0, 0], [0, 0.14, -0.14], [0, 0.34, -0.10], [0, 0.44, -0.20]),
    (t) => [cap(t, 0.056 * (1 - t * 0.25), 0.06, 0.18), cap(t, 0.056 * (1 - t * 0.25), 0.06, 0.18)],
    null, (t) => (sin(t * 18) > 0.35 ? corEscura : corBase))

  return function criarGato(comprimento = 3, forma = 'reta', cor = 0xd9863c) {
    const grupo = new T.Group()
    grupo.name = `peca-gato-${forma}-${comprimento}`

    const corBase = corGatoLin(cor)
    const corEscura = [corBase[0] * 0.58, corBase[1] * 0.56, corBase[2] * 0.55]
    const corClara = mistCor(corBase, COR_BARRIGA, 0.55)

    // 1. Casas exatas de 0,5 m centradas na origem (0, 0)
    const raw = gerarCelulas(comprimento, forma)
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9
    for (const [ix, iz] of raw) {
      if (ix < minX) minX = ix; if (ix > maxX) maxX = ix
      if (iz < minZ) minZ = iz; if (iz > maxZ) maxZ = iz
    }
    const cx = (minX + maxX) * 0.5
    const cz = (minZ + maxZ) * 0.5
    const celulas = raw.map(([ix, iz]) => [(ix - cx) * CASA, (iz - cz) * CASA])

    // 2. Espinha suave percorrendo o centro exato de cada casa (base assentada em y = 0!)
    const ptsEspinha = []
    for (let i = 0; i < celulas.length; i++) {
      const [px, pz] = celulas[i]
      // Estende um tiquinho nas pontas para preencher os 0,5 m inteiros da primeira e última casa
      if (i === 0 && celulas.length > 1) {
        const dx = celulas[1][0] - px, dz = celulas[1][1] - pz
        const m = Math.hypot(dx, dz) || 1
        ptsEspinha.push([px - (dx / m) * 0.14, 0.19, pz - (dz / m) * 0.14])
      }
      ptsEspinha.push([px, 0.20, pz])
      if (i === celulas.length - 1 && celulas.length > 1) {
        const dx = px - celulas[i - 1][0], dz = pz - celulas[i - 1][1]
        const m = Math.hypot(dx, dz) || 1
        ptsEspinha.push([px + (dx / m) * 0.10, 0.21, pz + (dz / m) * 0.10])
      }
    }

    const corpoGrupo = new T.Group()
    const nSeg = max(20, celulas.length * 10)
    const geoCorpo = loftCor(T, nSeg, 16,
      curva3(T, ...ptsEspinha),
      (t) => [cap(t, 0.215, 0.10, 0.12), cap(t, 0.205, 0.10, 0.12)],
      // Achata suavemente a barriga contra y = 0 para assentar no chão como um pãozinho!
      (t, g) => (sin(g) < -0.35 ? -0.10 * abs(sin(g) + 0.35) : 0.015 * sin(t * PI * 4)),
      (t, g) => {
        if (sin(g) < -0.45) return COR_BARRIGA
        const listra = sin(t * celulas.length * 11.0 + cos(g) * 1.4) > 0.55
        return listra ? corEscura : corBase
      })
    corpoGrupo.add(malhaPeca(T, geoCorpo, m6.pelo, 'gato-corpo'))

    // Patinhas fofas dobradas tocando y = 0 ao longo das casas
    const bPatas = new BancoCor()
    for (let i = 0; i < celulas.length; i++) {
      const [px, pz] = celulas[i]
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bPatas, criarQuadro(px + sx * 0.14, 0.055, pz + 0.04), 0.068, 0.055, 0.082, () => corClara, 8, 5)
      }
    }
    const mPatas = bPatas.finalizar(T, m6.pelo, 'gato-patas', { sombra: true, recebeSombra: true })
    if (mPatas) corpoGrupo.add(mPatas)

    // 3. Cabeça redonda fofa na última casa, SEMPRE virada para +z!
    const [hx, hz] = celulas[celulas.length - 1]
    const cab = new T.Group()
    cab.position.set(hx, 0.32, hz + 0.05)

    const bCab = new BancoCor()
    const q0 = criarQuadro(0, 0, 0)
    // Crânio + bochechas fofinhas
    addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.04, 0), 0.20, 0.185, 0.185, (u, v) => (v > 0.65 ? corClara : corBase), 14, 10)
    for (const sx of [-1, 1]) {
      addEsferaArcoCor(bCab, quadroEm(q0, sx * 0.085, -0.02, 0.135), 0.072, 0.055, 0.062, () => COR_BARRIGA, 8, 6)
      // Orelha pontuda + interior rosado
      addTuboArcoCor(bCab, quadroEm(q0, sx * 0.115, 0.16, 0.01, 0, 0.08, -sx * 0.30),
        [[0, 0, 0], [0, 0.125, 0.01]], [0.068, 0.014], 7, () => corEscura)
      addEsferaArcoCor(bCab, quadroEm(q0, sx * 0.115, 0.20, 0.045, 0, 0, -sx * 0.30), 0.032, 0.048, 0.015, () => COR_NARIZ, 6, 4)
      // Bigodes finos (3 por lado)
      for (const ang of [-0.22, 0, 0.22]) {
        addTuboArcoCor(bCab, quadroEm(q0, sx * 0.09, -0.02, 0.16, 0, 0, ang),
          [[0, 0, 0], [sx * 0.14, -0.01, 0.02]], 0.005, 4, () => COR_BIGODE)
      }
    }
    // Narizinho rosa triangular
    addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.015, 0.182), 0.026, 0.018, 0.020, () => COR_NARIZ, 7, 5)
    const mCab = bCab.finalizar(T, m6.pelo, 'gato-cabeca', { sombra: true, recebeSombra: true })
    if (mCab) cab.add(mCab)

    // Dois olhinhos redondos brilhantes
    for (const sx of [-1, 1]) {
      const o = new T.Mesh(geoOlho, m6.olhoEscuro)
      o.position.set(sx * 0.078, 0.068, 0.155)
      const b = new T.Mesh(geoBri, m6.olhoBrilho)
      b.position.set(sx * 0.012, 0.014, 0.030)
      o.add(b)
      cab.add(o)
    }
    corpoGrupo.add(cab)

    // 4. Cauda fofa articulada na primeira casa
    const [tx, tz] = celulas[0]
    const cauda = malhaPeca(T, geoCaudaBase(corBase, corEscura), m6.pelo, 'gato-cauda')
    cauda.position.set(tx, 0.24, tz - 0.11)
    corpoGrupo.add(cauda)

    grupo.add(corpoGrupo)

    const fase = (celulas.length * 1.3 + (corBase[0] * 7.0)) % (PI * 2)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const festa = lim(estado?.festa ?? 0)
      const ag = Boolean(estado?.agarrado) ? 1 : 0

      // Respiração fofa + pulinhos alegres em festa + balanço mole quando agarrado!
      const resp = sin(t * 2.4 + fase)
      const pulo = festa * abs(sin(t * 6.5 + fase)) * 0.24
      corpoGrupo.position.y = pulo + ag * 0.08
      corpoGrupo.scale.set(
        1 + resp * 0.025 - pulo * 0.18,
        1 - resp * 0.02 + pulo * 0.28,
        1 + resp * 0.02,
      )
      corpoGrupo.rotation.z = ag * sin(t * 8.5 + fase) * 0.12 + festa * sin(t * 6.5 + fase) * 0.08
      corpoGrupo.rotation.x = ag * 0.08

      cab.rotation.order = 'XYZ'
      cab.rotation.x = estado?.olhar ? -1.27 : 0
      cab.rotation.z = (estado?.deitado ? -1.57 : 0) + sin(t * (1.8 + festa * 4.5) + fase) * (0.06 + festa * 0.16)
      cab.rotation.x += sin(t * 2.2 + fase) * 0.04 - ag * 0.14
      cauda.rotation.z = sin(t * (2.6 + festa * 5.0 + ag * 4.0) + fase) * (0.20 + festa * 0.35 + ag * 0.25)
      cauda.rotation.x = (estado?.olhar ? .55 : -.10) - festa * .13
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, celulas }
  }
}
