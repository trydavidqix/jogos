// Peças de memória afetiva do Final — Porto das Velas (O Segredo das Oito Ilhas):
// - porta(): porta de madeira que serviu de jangada, encostada e com a vara presa
// - botas(): duas botas pequenas de menino, vazias, viradas para o mar (+z)
// - boia(): boia de cortiça vermelha e branca com dois furinhos que brilham (estado = { luz: 0..1 })
// - biscoito(): biscoito dourado da festa
// Superfícies suaves e chanfradas, setIndex sempre em array simples.
import {
  BancoF, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './baseF.js'

const { sin, cos, PI } = Math

const MAD_A = hexLin(0x8a5e38)
const MAD_B = hexLin(0x644022)
const MAD_QUEIM = hexLin(0x3a281c)
const BAMBU = hexLin(0xc49c52)
const CORDA = hexLin(0xbca06e)
const LATAO = hexLin(0xd4a442)
const BOTA_A = hexLin(0x7c4626)
const BOTA_SOLA = hexLin(0x3a2618)
const BOTA_INT = hexLin(0x281c14)
const BOIA_V = hexLin(0xc84638)
const BOIA_B = hexLin(0xf2e8d4)
const BISC_A = hexLin(0xdca052)
const BISC_B = hexLin(0xbc7c34)
const ACUCAR = hexLin(0xf4ead2)

/** 1) porta(): porta de madeira que virou jangada (~1,05 x 2,05 m), encostada e com a vara presa. */
export function prepararPorta(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const bMad = new BancoF(), bMet = new BancoF(), bCorda = new BancoF()

  // Porta levemente inclinada para trás como encostada numa parede (pivô na base y = 0)
  const qP = quadroEm(q0, 0, 0, 0, 0, -0.14, 0)
  for (let i = 0; i < 4; i++) {
    const px = -0.37 + i * 0.246
    addCaixaBoleada(bMad, quadroEm(qP, px, 1.02, 0), 0.23, 2.02, 0.085, 0.018,
      (_nx, ny) => mistCor(i % 2 ? MAD_B : MAD_A, MAD_A, ny * 0.3 + 0.5))
  }
  for (const ty of [0.42, 1.62]) {
    addCaixaBoleada(bMad, quadroEm(qP, 0, ty, 0.055), 0.96, 0.14, 0.045, 0.014, MAD_B)
  }
  // Dobradiça nova de latão brilhante + um prego queimado de Brasa!
  addCaixaBoleada(bMet, quadroEm(qP, -0.44, 0.42, 0.075), 0.24, 0.09, 0.03, 0.01, LATAO)
  addCaixaBoleada(bMet, quadroEm(qP, -0.44, 1.62, 0.075), 0.24, 0.09, 0.03, 0.01, LATAO)
  addEsferaArcoCor(bMad, quadroEm(qP, 0.34, 1.62, 0.082), 0.045, 0.045, 0.025, () => MAD_QUEIM, 7, 4)

  // Vara de pescar de bambu presa na diagonal com duas amarrações de corda
  addTuboArcoCor(bMad, qP, [[-0.24, 0.12, 0.11], [0.06, 1.15, 0.12], [0.34, 2.28, 0.10]], [0.028, 0.022, 0.010], 7, () => BAMBU)
  for (const [cx, cy] of [[-0.14, 0.42], [0.16, 1.62]]) {
    addTuboArcoCor(bCorda, qP, [[cx - 0.06, cy, 0.04], [cx, cy, 0.14], [cx + 0.06, cy, 0.04]], 0.020, 5, () => CORDA)
  }

  const geoMad = bMad.construirGeo(T)
  const geoMet = bMet.construirGeo(T)
  const geoCorda = bCorda.construirGeo(T)

  return function criarPorta() {
    const grupo = new T.Group()
    grupo.name = 'final-memoria-porta'
    grupo.add(malhaPeca(T, geoMad, mF.madeira, 'porta-madeira'))
    grupo.add(malhaPeca(T, geoMet, mF.latao, 'porta-dobradica'))
    grupo.add(malhaPeca(T, geoCorda, mF.corda, 'porta-amarracao'))
    return { grupo, atualizar() {} }
  }
}

/** 2) botas(): duas botas pequenas de menino (~0,36 x 0,30 x 0,32 m), vazias, viradas para o mar (+z). */
export function prepararBotas(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoF()

  const pares = [
    { x: -0.105, z: 0.02, ry: 0.12 },
    { x: 0.110, z: -0.02, ry: -0.18 },
  ]
  for (const p of pares) {
    const qb = quadroEm(q0, p.x, 0, p.z, p.ry)
    // Sola arredondada (base exata y = 0) + biqueira + cano macio com borda dobrada
    addCaixaBoleada(b, quadroEm(qb, 0, 0.024, 0.04), 0.12, 0.048, 0.25, 0.02, BOTA_SOLA)
    addEsferaArcoCor(b, quadroEm(qb, 0, 0.068, 0.08), 0.062, 0.050, 0.11, () => BOTA_A, 9, 5)
    addTuboArcoCor(b, qb, [[0, 0.06, -0.03], [0, 0.18, -0.04], [0, 0.28, -0.03]], [0.062, 0.056, 0.064], 10,
      (t) => mistCor(BOTA_A, MAD_A, t * 0.35))
    // Interior escuro da bota vazia no topo
    addEsferaArcoCor(b, quadroEm(qb, 0, 0.275, -0.03), 0.046, 0.018, 0.046, () => BOTA_INT, 8, 4)
  }

  const geo = b.construirGeo(T)
  return function criarBotas() {
    const grupo = new T.Group()
    grupo.name = 'final-memoria-botas'
    grupo.add(malhaPeca(T, geo, mF.fosco, 'botas-malha'))
    return { grupo, atualizar() {} }
  }
}

/** 3) boia(): boia de cortiça vermelha e branca (~0,52 x 0,56 m) com dois furinhos que brilham (estado = { luz }). */
export function prepararBoia(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const bBoia = new BancoF(), bFuros = new BancoF()

  // Boia gordinha de pescador (base y = 0, topo 0,56 m) com faixa branca central
  addTuboArcoCor(bBoia, q0, [[0, 0.02, 0], [0, 0.14, 0], [0, 0.28, 0], [0, 0.42, 0], [0, 0.54, 0]],
    [0.10, 0.23, 0.26, 0.23, 0.10], 14, (t) => (t > 0.36 && t < 0.64 ? BOIA_B : BOIA_V))
  addTuboArcoCor(bBoia, q0, [[0, 0.52, 0], [0, 0.58, 0]], 0.055, 8, () => CORDA)

  // Dois furinhos luminosos na frente (+z) que brilham como olhinhos gentis quando acendem!
  for (const sx of [-0.078, 0.078]) {
    addEsferaArcoCor(bFuros, quadroEm(q0, sx, 0.30, 0.242), 0.032, 0.032, 0.024, () => ACUCAR, 8, 5)
  }

  const geoBoia = bBoia.construirGeo(T)
  const geoFuros = bFuros.construirGeo(T)

  return function criarBoia() {
    const grupo = new T.Group()
    grupo.name = 'final-memoria-boia'
    grupo.add(malhaPeca(T, geoBoia, mF.fosco, 'boia-corpo'))

    const matLuz = mF.luz.clone()
    matLuz.color.setHex(0xffe6a4)
    matLuz.emissive.setHex(0xffc048)
    const furos = malhaPeca(T, geoFuros, matLuz, 'boia-furos', false)
    grupo.add(furos)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const luz = lim(Number.isFinite(estado?.luz) ? estado.luz : 0)
      const pulso = 0.90 + sin(tt * 2.4) * 0.10
      matLuz.emissiveIntensity = (0.08 + luz * 1.45 * pulso) * mF.brilho
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** 4) biscoito(): biscoito dourado da festa (~0,24 x 0,06 x 0,24 m). */
export function prepararBiscoito(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoF()
  // Disco dourado macio com borda ondulada e pontinhas de açúcar
  addEsferaArcoCor(b, quadroEm(q0, 0, 0.028, 0), 0.12, 0.028, 0.12,
    (u, v) => mistCor(BISC_B, BISC_A, sin(v * PI) * 0.7 + sin(u * PI * 8) * 0.15 + 0.15), 12, 6)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2
    addEsferaArcoCor(b, quadroEm(q0, cos(a) * 0.055, 0.052, sin(a) * 0.055), 0.016, 0.010, 0.016, () => ACUCAR, 5, 3)
  }
  const geo = b.construirGeo(T)

  return function criarBiscoito() {
    const grupo = new T.Group()
    grupo.name = 'final-memoria-biscoito'
    grupo.add(malhaPeca(T, geo, mF.fosco, 'biscoito-malha'))
    return { grupo, atualizar() {} }
  }
}
