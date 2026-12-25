// Peças de biomas do Reino de A Minha Ilha (O Segredo das Oito Ilhas):
// BIOMAS = ['prado', 'outono', 'neve', 'deserto', 'vulcao', 'cristal']
// CORES_BIOMA = { [id]: { relva, terra, areia, flor } } (hexadecimais)
// criarBioma(T, bioma, qual) -> { partes: [{ geo, mat }], altura }
// qual 0 = árvore própria, 1 = planta baixa, 2 = pedra ou enfeite.
// Máx. 2 partes, base em y = 0, cabe em 2,2 x 2,2 m (copas até +0,4 m), <= 2500 triângulos.
import {
  BancoIlha, hexLin, mistCor, criarMatIlha,
} from './base.js'

const { sin, cos, max, PI } = Math

export const BIOMAS = ['prado', 'outono', 'neve', 'deserto', 'vulcao', 'cristal']

export const CORES_BIOMA = {
  prado: { relva: 0x5c9c42, terra: 0x7a5638, areia: 0xe6d09c, flor: 0xf4cf52 },
  outono: { relva: 0xc87832, terra: 0x6e442a, areia: 0xdca870, flor: 0xd84628 },
  neve: { relva: 0xe4eef6, terra: 0x6b7c92, areia: 0xc8d8e8, flor: 0x74b8e6 },
  deserto: { relva: 0xdcb062, terra: 0xa46c3c, areia: 0xf0c87e, flor: 0xe86e54 },
  vulcao: { relva: 0x3c3438, terra: 0x262228, areia: 0x54443e, flor: 0xf47624 },
  cristal: { relva: 0x5a7ca8, terra: 0x424a68, areia: 0xb6d6e8, flor: 0x68e4f6 },
}

const C_TR_E = hexLin(0x4e3522)
const C_TR_C = hexLin(0x7c5838)
const C_TR_CL = hexLin(0xc4b6a0)
const C_VERDE_E = hexLin(0x2d5e26)
const C_VERDE_M = hexLin(0x4f8e38)
const C_VERDE_C = hexLin(0x88bc4a)
const C_OUT_V = hexLin(0xc43c24)
const C_OUT_L = hexLin(0xe87c26)
const C_OUT_O = hexLin(0xf4be3c)
const C_PINHO_E = hexLin(0x224a3e)
const C_PINHO_C = hexLin(0x3a705c)
const C_NEVE_S = hexLin(0xa6c2dc)
const C_NEVE_C = hexLin(0xf0f6fc)
const C_BAGA = hexLin(0xc8342e)
const C_CATO_E = hexLin(0x366e38)
const C_CATO_C = hexLin(0x66a44e)
const C_AREN_E = hexLin(0x9a5e34)
const C_AREN_C = hexLin(0xdca66c)
const C_CORAL = hexLin(0xe86e54)
const C_BAS_E = hexLin(0x221f26)
const C_BAS_C = hexLin(0x52484c)
const C_LAVA_A = hexLin(0xd83c14)
const C_LAVA_B = hexLin(0xffb438)
const C_CR_TR = hexLin(0x4a5272)
const C_CR_MARM = hexLin(0x9eaac0)
const C_CR_AZ = hexLin(0x36b8e0)
const C_CR_CL = hexLin(0xb8f4ff)
const C_CR_ROX = hexLin(0x8a56d8)
const C_PEDRA_E = hexLin(0x5c6268)
const C_PEDRA_C = hexLin(0xaea89c)
const C_CREME = hexLin(0xf5e8ce)

/** Prisma de cristal facetado com ponta afiada para cima. */
function addPrisma(b, cx, y0, cz, r, h, rx, rz, cA, cB) {
  const cX = cos(rx), sX = sin(rx), cZ = cos(rz), sZ = sin(rz)
  const pRot = (lx, ly, lz) => {
    const x1 = lx * cZ - ly * sZ, y1 = lx * sZ + ly * cZ
    const y2 = y1 * cX - lz * sX, z2 = y1 * sX + lz * cX
    return [cx + x1, y0 + y2, cz + z2]
  }
  b.addSuperficie(6, 3, (u, v) => {
    const a = u * PI * 2
    const rad = max(0.003, v < 0.68 ? r * (1 - v * 0.14) : r * 0.90 * (1 - (v - 0.68) / 0.32))
    const y = v < 0.68 ? (v / 0.68) * h * 0.72 : h * 0.72 + ((v - 0.68) / 0.32) * h * 0.28
    return pRot(cos(a) * rad, y, -sin(a) * rad)
  }, (_u, v) => mistCor(cA, cB, v), { inverter: true })
}

/** Constrói uma peça característica de um dos 6 biomas (qual: 0 árvore, 1 planta baixa, 2 pedra/enfeite). */
export function criarBioma(T, bioma = 'prado', qual = 0) {
  const bNome = BIOMAS.includes(bioma) ? bioma : 'prado'
  const q = qual === 2 ? 2 : (qual === 1 ? 1 : 0)

  const b1 = new BancoIlha()
  const b2 = new BancoIlha()
  let mat1 = criarMatIlha(T, { roughness: 0.86 })
  let mat2 = null
  let altura = 1.2

  if (bNome === 'prado') {
    if (q === 0) {
      // Carvalho cheio de prado (~3,0 m)
      altura = 3.05
      b1.addTubo([[0, -0.04, 0], [0.06, 0.95, 0.04], [0.10, 1.90, 0.06]], [0.34, 0.24, 0.16], 8, (t) => mistCor(C_TR_E, C_TR_C, t), { seg: 16, rug: 0.10 })
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * PI * 2 + 0.4
        b1.addTubo([[cos(a) * 0.22, 0.34, sin(a) * 0.22], [cos(a) * 0.68, -0.04, sin(a) * 0.68]], [0.13, 0.04], 6, () => C_TR_E, { seg: 16 })
      }
      b2.addCopaRedonda(0.10, 2.38, 0.06, 1.08, 0.88, 1.04, [C_VERDE_E, C_VERDE_M, C_VERDE_C], 11, 10, 7, 5)
      mat2 = criarMatIlha(T, { roughness: 0.78 })
    } else if (q === 1) {
      // Moita de prado florida (~0,68 m)
      altura = 0.68
      b1.addCopaRedonda(0, 0.28, 0, 0.72, 0.34, 0.70, [C_VERDE_E, C_VERDE_M, C_VERDE_C], 19, 7, 6, 4)
      for (let i = 0; i < 8; i++) {
        const a = i * 2.399
        const r = 0.20 + (i / 8) * 0.42
        b2.addVolume(cos(a) * r, 0.48 + (i % 2) * 0.10, sin(a) * r, 0.085, 0.055, 0.085, i % 2 ? C_OUT_O : C_CREME, C_CREME, { nu: 6, nv: 4 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.65 })
    } else {
      // Pedras musgosas com 2 cogumelos vermelhos (~0,78 m)
      altura = 0.78
      b1.addVolume(-0.14, 0.26, 0, 0.62, 0.44, 0.56, C_PEDRA_E, C_PEDRA_C, { nu: 10, nv: 6, rug: 0.16, achataBase: 0.38 })
      b1.addVolume(0.42, 0.18, 0.24, 0.34, 0.26, 0.32, C_PEDRA_E, C_VERDE_M, { nu: 8, nv: 5, rug: 0.14 })
      for (const [mx, mz, s] of [[-0.48, 0.36, 1.0], [-0.26, 0.46, 0.72]]) {
        b2.addTubo([[mx, 0, mz], [mx, 0.28 * s, mz]], 0.055 * s, 6, () => C_CREME, { seg: 16 })
        b2.addVolume(mx, 0.32 * s, mz, 0.16 * s, 0.10 * s, 0.16 * s, C_OUT_V, C_OUT_L, { nu: 8, nv: 5 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.72 })
    }
  } else if (bNome === 'outono') {
    if (q === 0) {
      // Bétula/bordo de outono com copa laranja, vermelha e dourada (~3,15 m)
      altura = 3.15
      b1.addTubo([[0, -0.04, 0], [-0.10, 1.0, 0.04], [-0.14, 2.02, 0.08]], [0.30, 0.21, 0.14], 8, (t) => mistCor(C_TR_E, C_TR_CL, 0.45 + t * 0.5), { seg: 16, rug: 0.08 })
      b1.addTubo([[-0.08, 1.15, 0.04], [0.36, 1.72, -0.14]], [0.11, 0.06], 6, () => C_TR_CL, { seg: 16 })
      b2.addCopaRedonda(-0.14, 2.48, 0.08, 1.02, 0.88, 0.98, [C_OUT_V, C_OUT_L, C_OUT_O], 31, 9, 7, 5)
      b2.addCopaRedonda(0.38, 1.88, -0.14, 0.62, 0.52, 0.60, [C_OUT_L, C_OUT_O], 43, 5, 6, 4)
      mat2 = criarMatIlha(T, { roughness: 0.76 })
    } else if (q === 1) {
      // Samambaia dourada + tapete de folhas caídas (~0,70 m)
      altura = 0.70
      b1.addVolume(0, 0.08, 0, 0.82, 0.12, 0.80, C_OUT_V, C_OUT_L, { nu: 10, nv: 5, rug: 0.14 })
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2 + 0.2
        b2.addFolhaRedonda(0, 0.14, 0, a, -0.45, 0.76, 0.30, 0.40, C_OUT_L, C_OUT_O, { nu: 4, nv: 5 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.76, side: T.DoubleSide })
    } else {
      // Pedra de outono com 2 abóboras rechonchudas (~0,76 m)
      altura = 0.76
      b1.addVolume(-0.18, 0.25, -0.14, 0.58, 0.42, 0.52, C_PEDRA_E, C_PEDRA_C, { nu: 10, nv: 6, rug: 0.16, achataBase: 0.36 })
      for (const [px, pz, s] of [[0.42, 0.28, 0.28], [0.02, 0.46, 0.20]]) {
        b2.addVolume(px, s * 0.76, pz, s, s * 0.78, s, C_OUT_L, C_OUT_O, { nu: 10, nv: 6, rug: 0.10, seed: px * 11 })
        b1.addVolume(px, s * 1.56, pz, 0.04, 0.07, 0.04, C_VERDE_E, C_VERDE_M, { nu: 5, nv: 4 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.68 })
    }
  } else if (bNome === 'neve') {
    if (q === 0) {
      // Pinheiro nevado em 3 andares fofos com almofadas de neve (NUNCA cone liso!, ~3,25 m)
      altura = 3.25
      b1.addTubo([[0, -0.04, 0], [0.04, 1.3, 0], [0, 2.7, 0]], [0.26, 0.18, 0.08], 8, () => C_TR_E, { seg: 16, rug: 0.08 })
      for (const [y, r, s] of [[1.15, 0.96, 51], [1.92, 0.74, 61], [2.62, 0.48, 71]]) {
        b1.addCopaRedonda(0, y, 0, r, 0.42, r, [C_PINHO_E, C_PINHO_C], s, 6, 6, 4)
        b2.addVolume(0, y + 0.24, 0, r * 0.88, 0.24, r * 0.88, C_NEVE_S, C_NEVE_C, { nu: 10, nv: 5, rug: 0.14, seed: s + 3, achataBase: 0.45 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.74 })
    } else if (q === 1) {
      // Arbusto gelado com bagas vermelhas (~0,72 m)
      altura = 0.72
      b1.addCopaRedonda(0, 0.30, 0, 0.68, 0.38, 0.66, [C_PINHO_E, C_PINHO_C, C_NEVE_S], 77, 7, 6, 4)
      for (let i = 0; i < 10; i++) {
        const a = i * 2.399
        const r = 0.22 + (i / 10) * 0.40
        b2.addVolume(cos(a) * r, 0.42 + (i % 3) * 0.09, sin(a) * r, 0.068, 0.068, 0.068, C_BAGA, C_OUT_V, { nu: 6, nv: 4 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.48 })
    } else {
      // Pedra azulada nevada com bonequinho de neve simpático (~0,98 m)
      altura = 0.98
      b1.addVolume(-0.18, 0.28, -0.06, 0.64, 0.48, 0.56, hexLin(0x526a84), C_NEVE_S, { nu: 10, nv: 6, rug: 0.16, achataBase: 0.35 })
      // Bonequinho de neve simpático ao lado!
      b2.addVolume(0.46, 0.24, 0.24, 0.28, 0.24, 0.28, C_NEVE_S, C_NEVE_C, { nu: 10, nv: 6, rug: 0.04 })
      b2.addVolume(0.46, 0.58, 0.24, 0.20, 0.19, 0.20, C_NEVE_S, C_NEVE_C, { nu: 10, nv: 6, rug: 0.04 })
      b2.addVolume(0.46, 0.58, 0.44, 0.032, 0.030, 0.085, C_OUT_L, C_OUT_L, { nu: 6, nv: 4 })
      mat2 = criarMatIlha(T, { roughness: 0.72 })
    }
  } else if (bNome === 'deserto') {
    if (q === 0) {
      // Cato grande canelado com 2 braços curvos suaves (>= 16 pts!) e flores coral no topo (~2,85 m)
      altura = 2.85
      b1.addTubo([[0, -0.04, 0], [0.02, 1.35, 0], [0, 2.68, 0]], [0.30, 0.28, 0.24], 10, (t) => mistCor(C_CATO_E, C_CATO_C, t), { seg: 16, rug: 0.08 })
      b1.addTubo([[0.22, 1.15, 0], [0.68, 1.24, 0.04], [0.78, 1.65, 0.06], [0.76, 2.20, 0.06]], [0.19, 0.18, 0.17, 0.15], 8, () => C_CATO_C, { seg: 16, rug: 0.07 })
      b1.addTubo([[-0.22, 1.48, 0], [-0.62, 1.58, -0.04], [-0.70, 1.98, -0.05], [-0.68, 2.38, -0.05]], [0.17, 0.16, 0.15, 0.13], 8, () => C_CATO_C, { seg: 16, rug: 0.07 })
      for (const [fx, fy, fz] of [[0, 2.74, 0], [0.76, 2.26, 0.06], [-0.68, 2.44, -0.05]]) {
        b2.addVolume(fx, fy, fz, 0.13, 0.10, 0.13, C_CORAL, C_OUT_O, { nu: 7, nv: 5 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.62 })
    } else if (q === 1) {
      // Agave / figo-da-índia em roseta com flores coral (~0,64 m)
      altura = 0.64
      b1.addVolume(0, 0.11, 0, 0.22, 0.13, 0.22, C_CATO_E, C_CATO_C, { nu: 7, nv: 4, rug: 0.08 })
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2
        b1.addFolhaRedonda(0, 0.04, 0, a, -0.58 + (i % 2) * 0.22, 0.74, 0.24, 0.24, C_CATO_E, C_CATO_C, { nu: 4, nv: 5 })
      }
      b2.addVolume(0, 0.26, 0, 0.16, 0.14, 0.16, C_CORAL, C_OUT_O, { nu: 8, nv: 5 })
      mat1 = criarMatIlha(T, { roughness: 0.80, side: T.DoubleSide })
      mat2 = criarMatIlha(T, { roughness: 0.60 })
    } else {
      // Arco de arenito esculpido pelo vento (~1,20 m)
      altura = 1.20
      b1.addTubo([[-0.72, -0.04, 0], [-0.56, 0.72, 0.04], [0, 1.06, 0.06], [0.56, 0.70, -0.02], [0.72, -0.04, -0.04]],
        [0.28, 0.22, 0.20, 0.22, 0.28], 9, (t) => mistCor(C_AREN_E, C_AREN_C, sin(t * PI) * 0.7 + 0.2), { seg: 18, rug: 0.14 })
    }
  } else if (bNome === 'vulcao') {
    if (q === 0) {
      // Árvore de basalto escuro com copa de brasas acesas (~2,85 m)
      altura = 2.85
      b1.addTubo([[0, -0.04, 0], [-0.14, 0.95, 0.08], [0.08, 1.88, -0.06]], [0.32, 0.22, 0.14], 8, (t) => mistCor(C_BAS_E, C_BAS_C, t), { seg: 16, rug: 0.14 })
      b2.addCopaRedonda(0.08, 2.28, -0.06, 0.98, 0.76, 0.94, [C_LAVA_A, C_OUT_L, C_LAVA_B], 88, 9, 7, 5)
      mat2 = criarMatIlha(T, { roughness: 0.50, emissive: 0xe84814, emissiveIntensity: 0.55 })
    } else if (q === 1) {
      // Fumarola com brotos de brasa (~0,68 m)
      altura = 0.68
      b1.addVolume(0, 0.14, 0, 0.58, 0.26, 0.56, C_BAS_E, C_BAS_C, { nu: 9, nv: 5, rug: 0.18, achataBase: 0.4 })
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2
        b2.addVolume(cos(a) * 0.34, 0.30 + (i % 2) * 0.12, sin(a) * 0.34, 0.13, 0.16, 0.13, C_LAVA_A, C_LAVA_B, { nu: 7, nv: 5, rug: 0.10 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.42, emissive: 0xff6a18, emissiveIntensity: 0.70 })
    } else {
      // Rochedo de basalto negro com veio de lava brilhante (~1,16 m)
      altura = 1.16
      b1.addVolume(0, 0.42, 0, 0.74, 0.68, 0.68, C_BAS_E, C_BAS_C, { nu: 11, nv: 7, rug: 0.20, seed: 91, achataBase: 0.35 })
      b1.addVolume(0.46, 0.24, 0.24, 0.42, 0.38, 0.40, C_BAS_E, C_BAS_C, { nu: 8, nv: 5, rug: 0.18, seed: 97 })
      b2.addTubo([[-0.20, 0.80, 0.36], [0.04, 0.44, 0.56], [0.22, 0.02, 0.62]], [0.08, 0.10, 0.14], 6, (t) => mistCor(C_LAVA_B, C_LAVA_A, t), { seg: 16 })
      mat2 = criarMatIlha(T, { roughness: 0.34, emissive: 0xff6218, emissiveIntensity: 0.90 })
    }
  } else {
    // cristal: árvore de cristal, flor luminosa e geodo!
    if (q === 0) {
      // Árvore de cristal com tronco prateado-índigo e copa de cristais facetados (~3,10 m)
      altura = 3.10
      b1.addTubo([[0, -0.04, 0], [0.08, 0.98, -0.04], [0.04, 1.92, 0.04]], [0.30, 0.22, 0.16], 8, (t) => mistCor(C_CR_TR, C_CR_MARM, t), { seg: 16, rug: 0.10 })
      b1.addVolume(0.04, 1.86, 0.04, 0.28, 0.20, 0.28, C_CR_TR, C_CR_MARM, { nu: 8, nv: 5, rug: 0.12 })
      const crist = [
        [0.04, 1.84, 0.04, 0.26, 1.24, 0.04, -0.06, C_CR_AZ],
        [0.18, 1.80, 0.08, 0.21, 0.96, -0.45, -0.58, C_CR_ROX],
        [-0.12, 1.82, 0.12, 0.21, 0.94, 0.42, 0.54, C_CR_AZ],
        [0.08, 1.78, -0.14, 0.19, 0.88, -0.52, 0.26, C_CR_ROX],
        [-0.10, 1.78, -0.12, 0.18, 0.84, 0.46, -0.38, C_CR_AZ],
      ]
      for (const [cx, cy, cz, r, h, rx, rz, cA] of crist) addPrisma(b2, cx, cy, cz, r, h, rx, rz, cA, C_CR_CL)
      mat2 = criarMatIlha(T, { roughness: 0.20, emissive: 0x46c8f0, emissiveIntensity: 0.62 })
    } else if (q === 1) {
      // Flor-lótus de cristal luminoso (~0,76 m)
      altura = 0.76
      b1.addVolume(0, 0.12, 0, 0.54, 0.14, 0.52, C_CR_TR, C_CR_MARM, { nu: 9, nv: 5, rug: 0.12 })
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2
        b2.addFolhaRedonda(0, 0.22, 0, a, -0.52, 0.58, 0.26, 0.22, i % 2 ? C_CR_ROX : C_CR_AZ, C_CR_CL, { nu: 4, nv: 5 })
      }
      addPrisma(b2, 0, 0.22, 0, 0.11, 0.52, 0, 0, C_CR_AZ, C_CR_CL)
      mat2 = criarMatIlha(T, { roughness: 0.22, side: T.DoubleSide, emissive: 0x58d2f4, emissiveIntensity: 0.52 })
    } else {
      // Geodo de mármore com agulhas de cristal (~1,24 m)
      altura = 1.24
      b1.addVolume(0, 0.24, 0, 0.68, 0.42, 0.64, C_CR_TR, C_CR_MARM, { nu: 10, nv: 6, rug: 0.16, achataBase: 0.38 })
      addPrisma(b2, 0, 0.32, 0, 0.22, 0.92, 0.08, -0.06, C_CR_AZ, C_CR_CL)
      addPrisma(b2, 0.32, 0.24, 0.14, 0.16, 0.68, -0.25, -0.32, C_CR_ROX, C_CR_CL)
      addPrisma(b2, -0.28, 0.24, -0.18, 0.15, 0.62, 0.24, 0.28, C_CR_AZ, C_CR_CL)
      mat2 = criarMatIlha(T, { roughness: 0.20, emissive: 0x56ccf4, emissiveIntensity: 0.68 })
    }
  }

  const partes = [{ geo: b1.construirGeo(T), mat: mat1 }]
  if (b2.idx.length > 0 && mat2) partes.push({ geo: b2.construirGeo(T), mat: mat2 })
  return { partes, altura }
}
