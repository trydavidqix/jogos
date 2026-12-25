// Recursos coletáveis do Reino de A Minha Ilha (O Segredo das Oito Ilhas):
// RECURSOS = ['madeira', 'pedra', 'fruta', 'peixe', 'trigo', 'brasa', 'cristal']
// criarRecurso(T, nome, estado) -> { partes: [{ geo, mat }], altura }
// estado 0 = fonte cheia (<= 2,2 m, <= 2500 tris), estado 1 = fonte apanhada (<= 2500 tris),
// estado 2 = fardo pequeno carregável (<= 0,45 m, <= 500 tris), estado 3 = fonte adormecida (<= 2500 tris).
// Máx. 2 partes para InstancedMesh.
import {
  BancoIlha, criarRng, hexLin, mistCor, pintarCor, criarMatIlha,
} from './base.js'

const { sin, cos, max, hypot, PI } = Math

export const RECURSOS = ['madeira', 'pedra', 'fruta', 'peixe', 'trigo', 'brasa', 'cristal']

const C_CASCA_E = hexLin(0x4c3320)
const C_CASCA_C = hexLin(0x7c5838)
const C_MIOLO = hexLin(0xd8b482)
const C_CORDA = hexLin(0xc6a66e)
const C_MUSGO = hexLin(0x4b7e34)
const C_VERDE_E = hexLin(0x2d5e26)
const C_VERDE_M = hexLin(0x4e8c36)
const C_VERDE_C = hexLin(0x84b848)
const C_MURCHO_E = hexLin(0x5a482c)
const C_MURCHO_M = hexLin(0x7c6438)
const C_MURCHO_C = hexLin(0x9e8452)
const C_BOTAO_E = hexLin(0x6c5434)
const C_BOTAO_C = hexLin(0xa48e5a)
const C_PEDRA_E = hexLin(0x585e66)
const C_PEDRA_M = hexLin(0x848a90)
const C_PEDRA_C = hexLin(0xb8b4a8)
const C_TERRA = hexLin(0x66462c)
const C_TERRA_C = hexLin(0x8a6440)
const C_TRIGO_B = hexLin(0xc88e2c)
const C_TRIGO_C = hexLin(0xf6cf4c)
const C_TRIGO_F = hexLin(0x9ca43a)
const C_PALHA = hexLin(0xdca846)
const C_SECO_E = hexLin(0x84704c)
const C_SECO_C = hexLin(0xc4b288)
const C_AGUA_B = hexLin(0x206e96)
const C_AGUA_C = hexLin(0x68c4e4)
const C_ESPUMA = hexLin(0xe8fbff)
const C_GELO_F = hexLin(0x28506a)
const C_GELO_M = hexLin(0x7ec4e2)
const C_GELO_C = hexLin(0xdcf6ff)
const C_SOMBRA_P = hexLin(0x162b3c)
const C_PEIXE_A = hexLin(0x3a8ec4)
const C_PEIXE_B = hexLin(0x9ee0f4)
const C_PEIXE_L = hexLin(0xf4681c)
const C_PEIXE_O = hexLin(0xffb63e)
const C_FRUTA_V = hexLin(0xd63620)
const C_FRUTA_L = hexLin(0xf46c22)
const C_FRUTA_O = hexLin(0xf8a62c)
const C_CESTO = hexLin(0xa87644)
const C_ROCHA_E = hexLin(0x363b48)
const C_ROCHA_C = hexLin(0x626a7a)
const C_BAS_E = hexLin(0x222028)
const C_BAS_C = hexLin(0x4a444c)
const C_CINZA_E = hexLin(0x525864)
const C_CINZA_C = hexLin(0x8e94a0)
const C_FUMO_E = hexLin(0x787e88)
const C_FUMO_C = hexLin(0xcad0d8)
const C_BRASA_E = hexLin(0xdc3410)
const C_BRASA_C = hexLin(0xffb62c)
const C_BARRO_E = hexLin(0x7c3e26)
const C_BARRO_C = hexLin(0xb8663e)
const C_CRIS_A = hexLin(0x32b8d8)
const C_CRIS_CL = hexLin(0x7ae6ff)
const C_CRIS_B = hexLin(0xd4fbff)
const C_CRIS_M = hexLin(0x9e62e0)

/** Constrói prisma de cristal orgânico facetado com ponta afiada para cima. */
function addCristal(b, cx, y0, cz, r, h, rx, rz, corBase, corPonta, lados = 6) {
  const cX = cos(rx), sX = sin(rx), cZ = cos(rz), sZ = sin(rz)
  const pRot = (lx, ly, lz) => {
    const x1 = lx * cZ - ly * sZ, y1 = lx * sZ + ly * cZ
    const y2 = y1 * cX - lz * sX, z2 = y1 * sX + lz * cX
    return [cx + x1, y0 + y2, cz + z2]
  }
  b.addSuperficie(lados, 3, (u, v) => {
    const a = u * PI * 2
    // v = 0 base, v = 0,68 ombro, v = 1 ponta
    const rad = max(0.003, v < 0.68 ? r * (1.0 - v * 0.14) : r * 0.90 * (1 - (v - 0.68) / 0.32))
    const y = v < 0.68 ? (v / 0.68) * h * 0.72 : h * 0.72 + ((v - 0.68) / 0.32) * h * 0.28
    return pRot(cos(a) * rad, y, -sin(a) * rad)
  }, (_u, v) => mistCor(corBase, corPonta, v), { inverter: true })
}

/** Monte baixo de terra arável com borda irregular orgânica e sulcos suaves (160 tris). */
function addMonteTerra(b, seed = 1) {
  b.addSuperficie(20, 4, (u, v) => {
    const a = u * PI * 2
    const borda = 0.86 + 0.12 * sin(a * 3 + seed) + 0.07 * cos(a * 5 - seed * 1.7) + 0.04 * sin(a * 7 + 0.9)
    const r = max(0.004, v * borda)
    const x = cos(a) * r
    const z = -sin(a) * r
    const sulco = (1 - v) * 0.022 * cos(z * 18.0)
    const y = (1 - v * v) * 0.13 - 0.02 + sulco
    return [x, y, z]
  }, (_u, v, p) => {
    const crista = 0.5 + 0.5 * cos(p[2] * 18.0)
    return pintarCor(mistCor(C_TERRA, C_TERRA_C, crista * (1 - v * 0.45)), 1 - v * 0.7, p[0], p[1], p[2], 0.18)
  })
}

/** Folha fina curvada de trigo (4 tris, DoubleSide no material). */
function addFolhaTrigo(b, x0, y0, z0, yaw, comp, larg) {
  const cy = cos(yaw), sy = sin(yaw)
  const largs = [0.014, larg * 0.5, 0.006]
  b.addSuperficie(1, 2, (u, v) => {
    const s = u * 2 - 1
    const idx = v < 0.25 ? 0 : (v < 0.75 ? 1 : 2)
    const lx = s * largs[idx]
    const lz = v * comp
    const ly = sin(v * PI * 0.85) * comp * 0.36 - v * v * comp * 0.14
    return [x0 + lx * cy + lz * sy, y0 + ly, z0 - lx * sy + lz * cy]
  }, (_u, v) => mistCor(C_TRIGO_F, C_PALHA, v))
}

/** Anel claro na superfície da água (56 tris, normal para cima). */
function addAnelAgua(b, cx, y0, cz, r, esp) {
  b.addSuperficie(14, 2, (u, v) => {
    const a = u * PI * 2
    const rad = r + (v - 0.5) * 2 * esp
    const crista = v > 0.25 && v < 0.75
    const y = y0 + (crista ? 0.018 : 0)
    return [cx + cos(a) * rad, y, cz - sin(a) * rad]
  }, (_u, v) => mistCor(C_AGUA_C, C_ESPUMA, v > 0.25 && v < 0.75 ? 0.95 : 0.45))
}

/** Peixe laranja de ~0,45 m em arco fora d'água, com cauda bifurcada e barbatanas (330 tris). */
function addPeixeArco(b, cx, cy, cz, yaw) {
  const cY = cos(yaw), sY = sin(yaw)
  const pt = (lx, ly, lz) => [cx + lx * cY + lz * sY, cy + ly, cz - lx * sY + lz * cY]

  // Corpo arqueado suave em 9 pontos diretos (comprimento 0,36 m; com cauda = 0,46 m!)
  const pts = []
  const raios = []
  for (let i = 0; i <= 8; i++) {
    const t = i / 8
    const lx = -0.18 + t * 0.36
    const ly = sin(t * PI) * 0.085 - t * 0.025
    const perf = sin(t * PI * 0.88 + 0.16)
    pts.push(pt(lx, ly, 0))
    raios.push([0.018 + perf * 0.048, 0.026 + perf * 0.072])
  }
  b.addTubo(pts, raios, 7, (t, g) => mistCor(C_PEIXE_O, C_PEIXE_L, sin(g) > 0 ? 0.85 : 0.25 + t * 0.2), { direto: true, rug: 0.02 })

  // Cauda bifurcada aberta (2 lobos bem legíveis de cima!)
  for (const sy of [-1, 1]) {
    const cL = pt(-0.23, sy * 0.045 - 0.005, 0)
    b.addVolume(cL[0], cL[1], cL[2], 0.068, 0.044, 0.018, C_PEIXE_L, C_PEIXE_O, { nu: 6, nv: 4, rotY: yaw, rotZ: -sy * 0.48, rug: 0.02 })
  }
  // Barbatana dorsal alta no topo do arco
  const cD = pt(-0.01, 0.145, 0)
  b.addVolume(cD[0], cD[1], cD[2], 0.072, 0.052, 0.018, C_PEIXE_L, C_FRUTA_V, { nu: 6, nv: 4, rotY: yaw, rotZ: -0.25, rug: 0.02 })
  // Duas barbatanas peitorais laterais abertas (leitura imediata a 12 m de cima!)
  for (const sz of [-1, 1]) {
    const cP = pt(0.03, 0.025, sz * 0.074)
    b.addVolume(cP[0], cP[1], cP[2], 0.052, 0.020, 0.054, C_PEIXE_O, C_PEIXE_L, { nu: 5, nv: 3, rotY: yaw + sz * 0.45, rug: 0.02 })
  }
}

/** Disco grosso e opaco que enche a poça até às pedras (fundo em y = 0, superfície em y = 0,16; 108 tris). */
function addDiscoPoca(b, rX, rZ, yTopo, corBase, corTopo) {
  b.addSuperficie(18, 3, (u, v) => {
    const a = u * PI * 2
    let esc = 1.0
    let y = -0.01
    if (v > 0.16 && v < 0.50) { esc = 1.0; y = yTopo }
    else if (v >= 0.50 && v < 0.84) { esc = 0.52; y = yTopo + 0.008 }
    else if (v >= 0.84) { esc = 0.005; y = yTopo + 0.012 }
    return [cos(a) * rX * esc, y, -sin(a) * rZ * esc]
  }, (_u, v, p) => pintarCor(mistCor(corBase, corTopo, max(0, (v - 0.25) / 0.75)), 0.45 + v * 0.5, p[0], p[1], p[2], 0.10), { inverter: true })
}

/** Tigela de barro aberta para o fardo de brasa (100 tris, normais todas para fora). */
function addTigelaBarro(b) {
  const perf = [
    [0.004, 0.00], [0.105, 0.00], [0.155, 0.125], [0.130, 0.132], [0.095, 0.055], [0.004, 0.050],
  ]
  b.addSuperficie(10, 5, (u, v) => {
    const a = u * PI * 2
    const idx = Math.round(v * 5)
    const [r, y] = perf[idx]
    return [cos(a) * r, y, -sin(a) * r]
  }, (_u, v, p) => pintarCor(mistCor(C_BARRO_E, C_BARRO_C, v < 0.6 ? v / 0.6 : 0.45), 0.35 + (1 - v) * 0.55, p[0], p[1], p[2], 0.12), { inverter: true })
}

/** Constrói o recurso 3D pedido no estado 0 (fonte), 1 (apanhada), 2 (fardo <= 0,45 m) ou 3 (adormecida). */
export function criarRecurso(T, nome = 'madeira', estado = 0) {
  const est = estado === 3 ? 3 : (estado === 2 ? 2 : (estado === 1 ? 1 : 0))
  const chave = RECURSOS.includes(nome) ? nome : 'madeira'
  const rng = criarRng(chave.charCodeAt(0) * 31 + est * 17)

  const b1 = new BancoIlha()
  const b2 = new BancoIlha()
  let mat1 = criarMatIlha(T, { roughness: 0.86 })
  let mat2 = null
  let altura = 0.8

  // ==================== ESTADO 2: FARDO PEQUENO PARA CARREGAR (<= 0,45 m, <= 500 tris) ====================
  if (est === 2) {
    if (chave === 'madeira') {
      // Feixe de 3 torinhas amarradas com corda (~0,38 m, ~152 tris)
      altura = 0.22
      for (const [oy, oz] of [[0.050, -0.055], [0.050, 0.055], [0.140, 0.0]]) {
        b1.addTubo([[-0.18, oy, oz], [0.18, oy, oz]], 0.052, 6, (t) => (t < 0.06 || t > 0.94 ? C_MIOLO : C_CASCA_C), { seg: 6, direto: true, rug: 0.04 })
      }
      b2.addVolume(0, 0.095, 0, 0.042, 0.115, 0.13, C_CORDA, C_CORDA, { nu: 8, nv: 5, rug: 0.02 })
      mat2 = criarMatIlha(T, { roughness: 0.92 })
    } else if (chave === 'pedra') {
      // Bloco + pedrinha de cantaria (~0,32 m, ~166 tris)
      altura = 0.26
      b1.addBlocoBoleado(0, 0, 0, 0.30, 0.22, 0.24, 0.15, C_PEDRA_E, C_PEDRA_C, { nu: 8, nv: 6, rug: 0.08 })
      b1.addVolume(0.11, 0.10, 0.09, 0.11, 0.09, 0.10, C_PEDRA_M, C_PEDRA_C, { nu: 7, nv: 5, rug: 0.10 })
    } else if (chave === 'trigo') {
      // Feixe dourado de trigo amarrado no meio (~0,40 m, ~340 tris)
      altura = 0.30
      b1.addVolume(0, 0.14, 0, 0.19, 0.14, 0.14, C_TRIGO_B, C_TRIGO_C, { nu: 10, nv: 6, rug: 0.10 })
      b1.addVolume(-0.14, 0.15, 0, 0.10, 0.12, 0.12, C_TRIGO_C, C_PALHA, { nu: 7, nv: 5, rug: 0.12 })
      b1.addVolume(0.14, 0.15, 0, 0.10, 0.12, 0.12, C_TRIGO_B, C_TRIGO_C, { nu: 7, nv: 5, rug: 0.12 })
      b2.addVolume(0, 0.145, 0, 0.045, 0.145, 0.15, C_CORDA, C_CORDA, { nu: 8, nv: 5 })
      mat2 = criarMatIlha(T, { roughness: 0.90 })
    } else if (chave === 'peixe') {
      // Peixe gordinho fresco (~0,40 m, ~248 tris)
      altura = 0.20
      b1.addVolume(0, 0.092, 0, 0.18, 0.095, 0.072, C_PEIXE_A, C_PEIXE_B, { nu: 10, nv: 6, rug: 0.03 })
      b1.addVolume(-0.18, 0.092, 0, 0.065, 0.085, 0.024, C_PEIXE_A, C_PEIXE_B, { nu: 6, nv: 4 })
      b2.addVolume(0.10, 0.112, 0.056, 0.022, 0.022, 0.014, C_FRUTA_O, C_FRUTA_O, { nu: 5, nv: 4 })
      b2.addVolume(0.10, 0.112, -0.056, 0.022, 0.022, 0.014, C_FRUTA_O, C_FRUTA_O, { nu: 5, nv: 4 })
      mat1 = criarMatIlha(T, { roughness: 0.42 })
      mat2 = criarMatIlha(T, { roughness: 0.22 })
    } else if (chave === 'fruta') {
      // Cestinho com 5 frutas redondas (~0,34 m, ~330 tris)
      altura = 0.25
      b1.addVolume(0, 0.062, 0, 0.16, 0.10, 0.16, C_CASCA_E, C_CESTO, { nu: 9, nv: 5, achataBase: 0.35 })
      const fPos = [[0, 0.175, 0], [-0.08, 0.145, 0.05], [0.08, 0.145, 0.04], [-0.05, 0.145, -0.07], [0.06, 0.155, -0.06]]
      for (let i = 0; i < fPos.length; i++) {
        const [fx, fy, fz] = fPos[i]
        b2.addVolume(fx, fy, fz, 0.062, 0.058, 0.062, i % 2 ? C_FRUTA_O : C_FRUTA_V, C_FRUTA_O, { nu: 6, nv: 4, rug: 0.04 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.58 })
    } else if (chave === 'brasa') {
      // Pedaço de brasa acesa dentro de uma tigela de barro (~0,32 m, ~266 tris)
      altura = 0.24
      addTigelaBarro(b1)
      b2.addVolume(0, 0.135, 0, 0.088, 0.075, 0.082, C_BRASA_E, C_BRASA_C, { nu: 7, nv: 5, rug: 0.14, seed: 5 })
      b2.addVolume(0.055, 0.120, 0.035, 0.052, 0.048, 0.050, C_BRASA_E, C_BRASA_C, { nu: 6, nv: 4, rug: 0.12, seed: 9 })
      b2.addVolume(-0.050, 0.118, -0.032, 0.048, 0.044, 0.048, C_BRASA_E, C_BRASA_C, { nu: 6, nv: 4, rug: 0.12, seed: 13 })
      mat1 = criarMatIlha(T, { roughness: 0.86 })
      mat2 = criarMatIlha(T, { roughness: 0.36, emissive: 0xff5a12, emissiveIntensity: 0.75 })
    } else {
      // cristal: raminho de 3 cristais luminosos (~0,36 m, ~164 tris)
      altura = 0.32
      b1.addVolume(0, 0.040, 0, 0.14, 0.07, 0.13, C_ROCHA_E, C_ROCHA_C, { nu: 7, nv: 4, rug: 0.14, achataBase: 0.4 })
      addCristal(b2, 0, 0.045, 0, 0.068, 0.28, 0.08, -0.10, C_CRIS_A, C_CRIS_B, 6)
      addCristal(b2, 0.07, 0.035, 0.04, 0.050, 0.20, -0.22, -0.28, C_CRIS_M, C_CRIS_B, 6)
      addCristal(b2, -0.06, 0.035, -0.03, 0.048, 0.18, 0.18, 0.26, C_CRIS_A, C_CRIS_B, 6)
      mat2 = criarMatIlha(T, { roughness: 0.24, emissive: 0x36c8e8, emissiveIntensity: 0.55 })
    }
    const partes = [{ geo: b1.construirGeo(T), mat: mat1 }]
    if (b2.idx.length > 0 && mat2) partes.push({ geo: b2.construirGeo(T), mat: mat2 })
    return { partes, altura }
  }

  // ==================== ESTADOS 0 (CHEIA) E 1 (APANHADA), <= 2,2 m, <= 2500 TRIS ====================
  if (chave === 'madeira') {
    if (est === 0) {
      // Tronco caído grosso com ramos e tufinhos de folhas redondas (~1,15 m)
      altura = 1.12
      b1.addTubo([[-0.88, 0.24, -0.14], [-0.20, 0.28, 0.05], [0.42, 0.26, -0.06], [0.88, 0.22, 0.12]],
        [0.27, 0.25, 0.22, 0.18], 8, (t) => (t < 0.04 || t > 0.96 ? C_MIOLO : mistCor(C_CASCA_E, C_CASCA_C, 0.4 + 0.4 * sin(t * PI))), { seg: 16, rug: 0.10 })
      b1.addTubo([[-0.18, 0.34, 0.05], [-0.04, 0.68, 0.24], [0.16, 0.92, 0.36]], [0.11, 0.08, 0.04], 6, () => C_CASCA_C, { seg: 16, rug: 0.08 })
      b1.addTubo([[0.36, 0.30, -0.06], [0.58, 0.58, -0.26]], [0.09, 0.04], 6, () => C_CASCA_C, { seg: 16, rug: 0.08 })
      b2.addCopaRedonda(0.18, 0.92, 0.36, 0.34, 0.24, 0.32, [C_VERDE_E, C_VERDE_M, C_VERDE_C], 12, 5, 6, 4)
      b2.addCopaRedonda(0.58, 0.58, -0.26, 0.26, 0.20, 0.24, [C_VERDE_E, C_VERDE_C], 24, 4, 6, 4)
      mat2 = criarMatIlha(T, { roughness: 0.80 })
    } else {
      // Toco cortado com anéis claros, raízes e lascas (~0,56 m)
      altura = 0.56
      b1.addTubo([[0, -0.02, 0], [0.02, 0.26, 0], [0, 0.52, 0]], [0.36, 0.28, 0.27], 10, (t) => (t > 0.92 ? C_MIOLO : mistCor(C_CASCA_E, C_CASCA_C, t)), { seg: 16, rug: 0.10 })
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * PI * 2 + 0.5
        b1.addTubo([[cos(a) * 0.24, 0.24, sin(a) * 0.24], [cos(a) * 0.62, -0.02, sin(a) * 0.62]], [0.12, 0.04], 6, () => C_CASCA_E, { seg: 16 })
      }
      for (let k = 0; k < 4; k++) {
        const a = k * 1.6 + 0.2
        b2.addVolume(cos(a) * 0.58, 0.04, sin(a) * 0.58, 0.09, 0.03, 0.06, C_MIOLO, C_CASCA_C, { nu: 6, nv: 4, rotY: a })
      }
      mat2 = criarMatIlha(T, { roughness: 0.88 })
    }
  } else if (chave === 'pedra') {
    if (est === 0) {
      // Rochedo grande em 3 volumes arredondados com musgo na base (~1,12 m)
      altura = 1.12
      b1.addVolume(-0.10, 0.40, -0.05, 0.78, 0.68, 0.68, C_PEDRA_E, C_PEDRA_C, { nu: 12, nv: 8, rug: 0.18, seed: 3, achataBase: 0.35 })
      b1.addVolume(0.46, 0.25, 0.24, 0.48, 0.42, 0.44, C_PEDRA_E, C_PEDRA_M, { nu: 10, nv: 7, rug: 0.16, seed: 9, achataBase: 0.35 })
      b1.addVolume(-0.52, 0.20, 0.34, 0.34, 0.28, 0.32, C_PEDRA_M, C_PEDRA_C, { nu: 8, nv: 6, rug: 0.14, seed: 15 })
      b2.addVolume(-0.22, 0.08, 0.54, 0.36, 0.12, 0.28, C_VERDE_E, C_MUSGO, { nu: 8, nv: 5, rug: 0.14 })
      b2.addVolume(0.54, 0.07, -0.34, 0.32, 0.11, 0.26, C_VERDE_E, C_MUSGO, { nu: 8, nv: 5, rug: 0.14 })
      mat2 = criarMatIlha(T, { roughness: 0.90 })
    } else {
      // Pedrinhas espalhadas num monte baixo (~0,36 m)
      altura = 0.36
      const peds = [[0, 0.14, 0, 0.34, 0.18], [-0.46, 0.10, 0.26, 0.22, 0.13], [0.42, 0.11, -0.22, 0.24, 0.14], [0.24, 0.08, 0.44, 0.18, 0.10], [-0.34, 0.08, -0.40, 0.20, 0.11]]
      for (let i = 0; i < peds.length; i++) {
        const [px, py, pz, pr, ph] = peds[i]
        b1.addVolume(px, py, pz, pr, ph, pr * 0.9, C_PEDRA_E, C_PEDRA_C, { nu: 8, nv: 5, rug: 0.16, seed: 20 + i })
      }
    }
  } else if (chave === 'trigo') {
    // Monte baixo de terra arável com borda irregular nos dois estados!
    addMonteTerra(b1, est === 0 ? 1.3 : 2.7)
    if (est === 0) {
      // Mancha cheia de 46 pés grossos em 6 filas alternadas com espigas gordas douradas e 2 a 3 folhas (~0,94 m, ~2276 tris)
      altura = 0.94
      let k = 0
      for (let fila = 0; fila < 6; fila++) {
        const zBase = (fila - 2.5) * 0.25
        for (let col = -4; col <= 4; col++) {
          const xBase = col * 0.19 + (fila % 2 ? 0.04 : -0.04)
          if (hypot(xBase * 0.96, zBase * 1.04) > 0.85) continue
          const x = xBase + (rng() - 0.5) * 0.06
          const z = zBase + (rng() - 0.5) * 0.06
          const h = 0.60 + rng() * 0.12
          const ang = (rng() - 0.5) * 0.8 + (x * 0.6)
          const lx = cos(ang) * (0.06 + rng() * 0.05)
          const lz = sin(ang) * (0.06 + rng() * 0.05)
          // Colmo grosso de 3 lados (12 tris)
          b2.addSuperficie(3, 2, (u, v) => {
            const a = u * PI * 2
            const r = 0.026 - v * 0.007
            const cx = x + lx * v * v
            const cz = z + lz * v * v
            const cy = 0.06 + v * h
            return [cx + cos(a) * r, cy, cz - sin(a) * r]
          }, (_u, v) => mistCor(C_TRIGO_F, C_PALHA, v), { inverter: true })
          // Espiga gorda dourada no topo (24 tris)
          const tx = x + lx, ty = 0.06 + h - 0.02, tz = z + lz
          const compEsp = 0.25 + rng() * 0.05
          b2.addSuperficie(4, 3, (u, v) => {
            const a = u * PI * 2
            const perf = v < 0.05 ? 0.018 : (v > 0.95 ? 0.005 : (v < 0.5 ? 0.066 : 0.054))
            const ex = tx + lx * 0.55 * v
            const ey = ty + v * compEsp
            const ez = tz + lz * 0.55 * v
            return [ex + cos(a) * perf, ey, ez - sin(a) * perf]
          }, (_u, v) => mistCor(C_TRIGO_B, C_TRIGO_C, v), { inverter: true })
          // 2 a 3 folhas curvadas por pé (8 a 12 tris)
          const nFol = k % 2 === 0 ? 3 : 2
          for (let f = 0; f < nFol; f++) {
            const fYaw = k * 1.7 + f * 2.1 + rng() * 0.4
            addFolhaTrigo(b2, x + lx * 0.25, 0.14 + f * 0.14, z + lz * 0.25, fYaw, 0.22 + rng() * 0.06, 0.052)
          }
          k++
        }
      }
      mat2 = criarMatIlha(T, { roughness: 0.74, side: T.DoubleSide })
    } else if (est === 1) {
      // Restolho em 6 filas curtas de talos cortados (não bolas!, ~0,30 m, ~896 tris)
      altura = 0.30
      for (let fila = 0; fila < 6; fila++) {
        const zBase = (fila - 2.5) * 0.25
        for (let col = -4; col <= 4; col++) {
          const xBase = col * 0.19 + (fila % 2 ? 0.04 : -0.04)
          if (hypot(xBase * 0.96, zBase * 1.04) > 0.85) continue
          const x = xBase + (rng() - 0.5) * 0.05
          const z = zBase + (rng() - 0.5) * 0.05
          const h = 0.14 + rng() * 0.10
          const incX = (rng() - 0.5) * 0.05
          const incZ = (rng() - 0.5) * 0.05
          // Talo curto cortado com topo claro (16 tris)
          b2.addSuperficie(4, 2, (u, v) => {
            const a = u * PI * 2
            const r = v > 0.8 ? 0.004 : 0.032 - v * 0.006
            const vf = v > 0.8 ? 1 : v / 0.8
            return [x + incX * vf + cos(a) * r, 0.05 + vf * h, z + incZ * vf - sin(a) * r]
          }, (_u, v) => (v > 0.7 ? C_TRIGO_C : mistCor(C_TRIGO_B, C_PALHA, v)), { inverter: true })
        }
      }
      mat2 = criarMatIlha(T, { roughness: 0.84 })
    } else {
      // Estado 3 (adormecida): seara seca e caída nas mesmas filas (~0,40 m, ~1420 tris)
      altura = 0.40
      for (let fila = 0; fila < 6; fila++) {
        const zBase = (fila - 2.5) * 0.25
        for (let col = -4; col <= 4; col++) {
          if ((fila + col) % 4 === 0) continue
          const xBase = col * 0.19 + (fila % 2 ? 0.04 : -0.04)
          if (hypot(xBase * 0.96, zBase * 1.04) > 0.82) continue
          const x = xBase + (rng() - 0.5) * 0.05
          const z = zBase + (rng() - 0.5) * 0.05
          const ang = 0.4 + (rng() - 0.5) * 0.9
          const lx = cos(ang) * (0.34 + rng() * 0.08)
          const lz = sin(ang) * (0.34 + rng() * 0.08)
          const h = 0.20 + rng() * 0.08
          // Colmo seco caído (12 tris)
          b2.addSuperficie(3, 2, (u, v) => {
            const a = u * PI * 2
            const r = 0.022 - v * 0.006
            const cy = 0.06 + sin(v * PI * 0.65) * h
            return [x + lx * v + cos(a) * r, cy, z + lz * v - sin(a) * r]
          }, (_u, v) => mistCor(C_SECO_E, C_SECO_C, v), { inverter: true })
          // Espiga murcha deitada (24 tris)
          const tx = x + lx, ty = 0.06 + sin(PI * 0.65) * h, tz = z + lz
          b2.addSuperficie(4, 3, (u, v) => {
            const a = u * PI * 2
            const perf = v < 0.05 ? 0.014 : (v > 0.95 ? 0.004 : 0.044)
            return [tx + lx * 0.45 * v + cos(a) * perf, ty - v * 0.08, tz + lz * 0.45 * v - sin(a) * perf]
          }, (_u, v) => mistCor(C_SECO_E, C_SECO_C, v), { inverter: true })
        }
      }
      mat2 = criarMatIlha(T, { roughness: 0.94 })
    }
  } else if (chave === 'peixe') {
    // Poça costeira cercada de pedrinhas; disco opaco grosso (y = 0..0,16) até às pedras!
    altura = est === 0 ? 0.80 : (est === 3 ? 0.34 : 0.28)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2 + 0.2
      b1.addVolume(cos(a) * 0.85, 0.12, sin(a) * 0.81, 0.23, 0.15, 0.19, C_PEDRA_E, est === 3 ? C_GELO_C : C_PEDRA_C, { nu: 7, nv: 4, rug: 0.14, rotY: -a })
    }
    if (est === 3) {
      // Estado 3 (adormecida): poça gelada com fundo opaco (y = 0..0,16), peixe em sombra dentro e gelo claro por cima!
      addDiscoPoca(b1, 0.88, 0.84, 0.16, C_GELO_F, C_GELO_M)
      // Sombra de um peixe preso logo abaixo da crosta de gelo (visível de cima!)
      b1.addVolume(-0.04, 0.166, 0.02, 0.23, 0.018, 0.095, C_SOMBRA_P, C_SOMBRA_P, { nu: 9, nv: 4, rotY: 0.45, rug: 0 })
      b1.addVolume(-0.26, 0.166, 0.12, 0.09, 0.016, 0.11, C_SOMBRA_P, C_SOMBRA_P, { nu: 6, nv: 3, rotY: 0.45, rug: 0 })
      // Camada translúcida de gelo claro por cima + 3 pontinhas de gelo na beira
      b2.addVolume(0, 0.190, 0, 0.83, 0.018, 0.79, C_GELO_M, C_GELO_C, { nu: 16, nv: 4, rug: 0.03 })
      for (const [gx, gz, rx, rz] of [[-0.58, -0.34, 0.20, -0.18], [0.54, 0.32, -0.22, 0.16], [0.18, -0.60, -0.15, -0.20]]) {
        addCristal(b2, gx, 0.17, gz, 0.09, 0.17, rx, rz, C_GELO_M, C_GELO_C, 5)
      }
      mat2 = criarMatIlha(T, { roughness: 0.16, transparent: true, opacity: 0.56, emissive: 0x7ac6ea, emissiveIntensity: 0.16 })
    } else {
      // Disco opaco grosso (fundo em y = 0, superfície em y = 0,16) para a relva não furar!
      addDiscoPoca(b2, 0.88, 0.84, 0.16, C_AGUA_B, C_AGUA_C)
      if (est === 0) {
        // 3 peixes laranja de ~0,46 m em arco fora d'água + anéis claros por baixo!
        const saltos = [
          [-0.26, 0.46, -0.16, 0.35],
          [0.26, 0.54, 0.08, 2.45],
          [-0.04, 0.38, 0.28, -1.65],
        ]
        for (const [px, py, pz, ry] of saltos) {
          addPeixeArco(b1, px, py, pz, ry)
          addAnelAgua(b2, px, 0.172, pz, 0.12, 0.026)
          addAnelAgua(b2, px, 0.170, pz, 0.23, 0.022)
          b2.addVolume(px, 0.21, pz, 0.048, 0.052, 0.048, C_ESPUMA, C_ESPUMA, { nu: 5, nv: 4 })
        }
        mat1 = criarMatIlha(T, { roughness: 0.56 })
      } else {
        addAnelAgua(b2, 0.08, 0.172, -0.06, 0.22, 0.020)
      }
      mat2 = criarMatIlha(T, { roughness: 0.18, emissive: 0x2e8cb0, emissiveIntensity: 0.18 })
    }
  } else if (chave === 'fruta') {
    if (est === 3) {
      // Estado 3 (adormecida): arbusto murcho acastanhado com 14 botões fechados (~0,96 m, ~1410 tris)
      altura = 0.96
      b1.addCopaRedonda(0, 0.42, 0, 0.80, 0.46, 0.78, [C_MURCHO_E, C_MURCHO_M, C_MURCHO_C], 55, 9, 7, 5)
      for (let i = 0; i < 14; i++) {
        const a = i * 2.399
        const r = i < 5 ? 0.32 : 0.74
        const y = i < 5 ? 0.88 + (i % 2) * 0.04 : 0.54 + (i % 3) * 0.10
        b2.addVolume(cos(a) * r, y, sin(a) * r, 0.056, 0.072, 0.056, C_BOTAO_E, C_BOTAO_C, { nu: 6, nv: 4, rug: 0.04 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.88 })
    } else {
      // Arbusto redondo cheio (estado 0 com 22 frutas grandes vermelho-alaranjadas saindo ~60% da folhagem!)
      altura = est === 0 ? 1.20 : 1.08
      b1.addCopaRedonda(0, 0.48, 0, 0.84, 0.56, 0.82, [C_VERDE_E, C_VERDE_M, C_VERDE_C], 55, 9, 7, 5)
      if (est === 0) {
        // 3 anéis na metade de cima e por todos os lados (9 + 8 + 5 = 22 frutas, raio ~0,105 m)
        const aneis = [
          { n: 9, rX: 0.88, rZ: 0.86, y0: 0.62, dy: 0.10, off: 0.15 },
          { n: 8, rX: 0.66, rZ: 0.64, y0: 0.88, dy: 0.08, off: 0.52 },
          { n: 5, rX: 0.30, rZ: 0.29, y0: 1.04, dy: 0.06, off: 0.30 },
        ]
        let idx = 0
        for (const an of aneis) {
          for (let i = 0; i < an.n; i++) {
            const a = (i / an.n) * PI * 2 + an.off + (rng() - 0.5) * 0.16
            const rad = 0.102 + (idx % 3) * 0.006
            const fx = cos(a) * an.rX
            const fy = an.y0 + (i % 2 ? an.dy : 0) + (rng() - 0.5) * 0.03
            const fz = sin(a) * an.rZ
            b2.addVolume(fx, fy, fz, rad, rad * 0.96, rad, idx % 2 ? C_FRUTA_V : C_FRUTA_L, C_FRUTA_O, { nu: 7, nv: 5, rug: 0.03, seed: idx + 1 })
            idx++
          }
        }
        mat2 = criarMatIlha(T, { roughness: 0.44 })
      }
    }
  } else if (chave === 'brasa') {
    if (est === 0) {
      // Estado 0: rocha escura rachada com brasas laranja vivas saindo por cima (~1,18 m, ~1180 tris)
      altura = 1.18
      b1.addVolume(-0.32, 0.34, -0.14, 0.58, 0.56, 0.54, C_BAS_E, C_BAS_C, { nu: 10, nv: 6, rug: 0.20, seed: 31, achataBase: 0.35 })
      b1.addVolume(0.36, 0.30, 0.16, 0.54, 0.50, 0.52, C_BAS_E, C_BAS_C, { nu: 9, nv: 6, rug: 0.18, seed: 41, achataBase: 0.35 })
      b1.addVolume(0.08, 0.26, -0.44, 0.46, 0.44, 0.42, C_BAS_E, C_BAS_C, { nu: 8, nv: 5, rug: 0.18, seed: 53, achataBase: 0.35 })
      b1.addVolume(-0.34, 0.22, 0.44, 0.36, 0.30, 0.34, C_BAS_E, C_BAS_C, { nu: 7, nv: 5, rug: 0.16, seed: 61 })
      // Miolo quente + 9 pedaços de brasa laranja a irromper pelas rachaduras no topo
      b2.addVolume(0.02, 0.52, -0.02, 0.46, 0.34, 0.42, C_BRASA_E, C_BRASA_C, { nu: 9, nv: 5, rug: 0.16, seed: 7 })
      const brasas = [
        [0.00, 0.96, -0.04, 0.18, 0.22], [-0.22, 0.86, 0.14, 0.15, 0.18], [0.24, 0.82, -0.16, 0.16, 0.18],
        [0.14, 0.78, 0.26, 0.14, 0.15], [-0.28, 0.74, -0.26, 0.13, 0.15], [0.42, 0.68, 0.04, 0.12, 0.14],
        [-0.08, 0.72, -0.38, 0.12, 0.14], [-0.40, 0.62, 0.02, 0.11, 0.13], [0.06, 0.66, 0.42, 0.11, 0.12],
      ]
      for (let i = 0; i < brasas.length; i++) {
        const [bx, by, bz, br, bh] = brasas[i]
        b2.addVolume(bx, by, bz, br, bh, br * 0.92, C_BRASA_E, C_BRASA_C, { nu: 7, nv: 5, rug: 0.14, seed: i * 5 + 3 })
      }
      mat2 = criarMatIlha(T, { roughness: 0.34, emissive: 0xff5a12, emissiveIntensity: 0.78 })
    } else if (est === 1) {
      // Estado 1 (apanhada): rocha escura apagada com pedrinhas (~0,58 m, ~400 tris)
      altura = 0.58
      b1.addVolume(-0.10, 0.24, -0.06, 0.62, 0.36, 0.58, C_BAS_E, C_BAS_C, { nu: 10, nv: 6, rug: 0.20, seed: 35, achataBase: 0.38 })
      const peds = [[0.48, 0.10, 0.26, 0.22, 0.14], [-0.52, 0.09, 0.30, 0.20, 0.12], [0.32, 0.08, -0.44, 0.19, 0.11], [-0.36, 0.08, -0.40, 0.18, 0.11], [0.08, 0.07, 0.50, 0.17, 0.10]]
      for (let i = 0; i < peds.length; i++) {
        const [px, py, pz, pr, ph] = peds[i]
        b1.addVolume(px, py, pz, pr, ph, pr * 0.9, C_BAS_E, C_CINZA_E, { nu: 7, nv: 4, rug: 0.16, seed: 70 + i })
      }
    } else {
      // Estado 3 (adormecida): mesma rocha escura com crosta fria por cima e fumo a subir (sem brasas!, ~1,54 m, ~820 tris)
      altura = 1.54
      b1.addVolume(-0.30, 0.32, -0.12, 0.58, 0.54, 0.54, C_BAS_E, C_BAS_C, { nu: 10, nv: 6, rug: 0.20, seed: 31, achataBase: 0.35 })
      b1.addVolume(0.34, 0.28, 0.14, 0.54, 0.48, 0.52, C_BAS_E, C_BAS_C, { nu: 9, nv: 6, rug: 0.18, seed: 41, achataBase: 0.35 })
      b1.addVolume(0.06, 0.24, -0.42, 0.46, 0.42, 0.42, C_BAS_E, C_BAS_C, { nu: 8, nv: 5, rug: 0.18, seed: 53, achataBase: 0.35 })
      // Crosta acinzentada selando o topo (tapa as brasas!)
      b1.addVolume(0.02, 0.68, -0.02, 0.58, 0.24, 0.54, C_BAS_C, C_CINZA_C, { nu: 10, nv: 5, rug: 0.18, seed: 11 })
      // 5 nuvenzinhas suaves de fumo cinzento a subir do topo
      const fumos = [
        [0.00, 0.96, 0.00, 0.18, 0.14], [0.12, 1.14, -0.06, 0.22, 0.16],
        [-0.08, 1.32, 0.08, 0.26, 0.18], [0.06, 1.48, -0.02, 0.20, 0.14],
        [-0.24, 0.92, 0.18, 0.15, 0.12],
      ]
      for (let i = 0; i < fumos.length; i++) {
        const [fx, fy, fz, fr, fh] = fumos[i]
        b2.addVolume(fx, fy, fz, fr, fh, fr * 0.95, C_FUMO_E, C_FUMO_C, { nu: 8, nv: 5, rug: 0.12, seed: 80 + i })
      }
      mat2 = criarMatIlha(T, { roughness: 0.96, transparent: true, opacity: 0.72 })
    }
  } else {
    // cristal: rocha escura com 8 cristais brilhantes (0), 5 brotos claros no topo (1) ou 6 cristais cinzentos fechados sem brilho (3)!
    altura = est === 0 ? 1.52 : (est === 3 ? 1.04 : 0.86)
    b1.addVolume(0, 0.24, 0, 0.76, 0.42, 0.72, C_ROCHA_E, C_ROCHA_C, { nu: 10, nv: 6, rug: 0.18, seed: 71, achataBase: 0.38 })
    b1.addVolume(0.42, 0.18, 0.28, 0.40, 0.28, 0.38, C_ROCHA_E, C_ROCHA_C, { nu: 8, nv: 5, rug: 0.16, seed: 79 })
    if (est === 0) {
      const sp = [
        [0, 0.42, 0, 0.21, 1.10, 0.06, -0.08, C_CRIS_A],
        [0.34, 0.34, 0.16, 0.15, 0.80, -0.22, -0.30, C_CRIS_M],
        [-0.32, 0.36, 0.18, 0.16, 0.86, 0.20, 0.26, C_CRIS_A],
        [0.14, 0.34, -0.34, 0.14, 0.74, -0.26, 0.14, C_CRIS_A],
        [-0.24, 0.32, -0.26, 0.13, 0.66, 0.24, -0.20, C_CRIS_M],
        [0.44, 0.24, 0.30, 0.12, 0.54, -0.32, -0.24, C_CRIS_A],
        // Mais 2 cristais médios para silhueta bem cheia de cima!
        [0.28, 0.34, -0.18, 0.14, 0.70, -0.24, -0.28, C_CRIS_CL],
        [-0.08, 0.36, 0.34, 0.13, 0.62, 0.28, 0.12, C_CRIS_M],
      ]
      for (const [cx, cy, cz, r, h, rx, rz, cA] of sp) {
        addCristal(b2, cx, cy, cz, r, h, rx, rz, cA, C_CRIS_B, 6)
      }
      mat2 = criarMatIlha(T, { roughness: 0.22, emissive: 0x38cce8, emissiveIntensity: 0.65 })
    } else if (est === 1) {
      // 5 brotos pequenos (0,18 a 0,25 m visíveis acima da rocha), claros, no topo!
      const brotos = [
        [0.00, 0.56, 0.00, 0.105, 0.30, 0.06, -0.06],
        [0.26, 0.50, 0.20, 0.088, 0.27, -0.18, -0.22],
        [-0.26, 0.50, -0.18, 0.092, 0.28, 0.20, 0.20],
        [-0.20, 0.50, 0.26, 0.084, 0.24, 0.22, -0.16],
        [0.42, 0.39, 0.28, 0.085, 0.25, -0.24, -0.22],
      ]
      for (const [cx, cy, cz, r, h, rx, rz] of brotos) {
        addCristal(b2, cx, cy, cz, r, h, rx, rz, C_CRIS_CL, C_CRIS_B, 6)
      }
      mat2 = criarMatIlha(T, { roughness: 0.22, emissive: 0x5ce0ff, emissiveIntensity: 0.62 })
    } else {
      // Estado 3 (adormecida): 6 cristais fechados inclinados para o centro, cinzentos e foscos (sem brilho!)
      const fechados = [
        [0.00, 0.42, 0.00, 0.19, 0.62, 0.02, -0.02],
        [0.28, 0.36, 0.14, 0.14, 0.54, 0.18, 0.22],
        [-0.26, 0.36, 0.14, 0.14, 0.52, -0.18, -0.20],
        [0.12, 0.36, -0.28, 0.13, 0.50, 0.22, -0.12],
        [-0.22, 0.34, -0.20, 0.13, 0.48, -0.20, 0.16],
        [0.36, 0.26, 0.22, 0.11, 0.40, 0.24, 0.20],
      ]
      for (const [cx, cy, cz, r, h, rx, rz] of fechados) {
        addCristal(b2, cx, cy, cz, r, h, rx, rz, C_CINZA_E, C_CINZA_C, 6)
      }
      mat2 = criarMatIlha(T, { roughness: 0.88 })
    }
  }

  const partes = [{ geo: b1.construirGeo(T), mat: mat1 }]
  if (b2.idx.length > 0 && mat2) partes.push({ geo: b2.construirGeo(T), mat: mat2 })
  return { partes, altura }
}
