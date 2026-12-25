// Construções e o Grande Farol do Reino de A Minha Ilha (O Segredo das Oito Ilhas):
// criarConstrucao(T, tipo, variante) -> { partes: [{ geo, mat }], altura }
//   tipos: 'armazem', 'poco', 'cabana' (variante 0..3), 'caminho' (variante 0..2), 'placa'
// criarFarol(T) -> { grupo, etapa(n), atualizar(t, dt, { noite, calmo }), desligar() }
// Frente e porta viradas a +z, base em y = 0. Normais para fora, sem alocações em atualizar().
import {
  BancoIlha, criarRng, hexLin, mistCor, lim, suave, pintarCor, criarMatIlha, malha, criarColetor,
} from './base.js'

const { sin, cos, max, min, PI } = Math

export const CONSTRUCOES = ['armazem', 'poco', 'cabana', 'caminho', 'placa']

// Paleta pintada à mão da ilha (combinada com os ajudantes!)
const C_PEDRA_E = hexLin(0x5a6068)
const C_PEDRA_M = hexLin(0x888d92)
const C_PEDRA_C = hexLin(0xc2bcb0)
const C_REBOCO_E = hexLin(0xd6c4a0)
const C_REBOCO_C = hexLin(0xf6ead0)
const C_MAD_E = hexLin(0x583820)
const C_MAD_M = hexLin(0x885c34)
const C_MAD_C = hexLin(0xc08c50)
const C_INTERIOR = hexLin(0x281a12)
const C_PALHA_E = hexLin(0xbd8428)
const C_PALHA_C = hexLin(0xf0c652)
const C_SACO_E = hexLin(0xa68456)
const C_SACO_C = hexLin(0xdec290)
const C_CORDA = hexLin(0xd4bc8a)
const C_AGUA_E = hexLin(0x226e94)
const C_AGUA_C = hexLin(0x6ac4e2)
const C_TELHA_E = hexLin(0x9a422c)
const C_TELHA_C = hexLin(0xd26a48)
const C_FERRO = hexLin(0x3a404c)
const C_FERRO_C = hexLin(0x6e7886)
const C_OURO = hexLin(0xebb640)
const C_CREME = hexLin(0xf6ead0)
const C_VERM_E = hexLin(0xb8382c)
const C_VERM_C = hexLin(0xe25a48)
const C_AZUL_E = hexLin(0x2c5c88)
const C_AZUL_C = hexLin(0x5ca4d4)
const C_AMAR_E = hexLin(0xdca024)
const C_AMAR_C = hexLin(0xf6cc3e)
const C_VERDE_E = hexLin(0x2d5e26)
const C_VERDE_M = hexLin(0x4e8e38)
const C_VERDE_C = hexLin(0x86bc4c)
const C_COBRE_E = hexLin(0x2e6e68)
const C_COBRE_C = hexLin(0x52a69c)
const C_JANELA = hexLin(0xffd268)
const C_VIDRO = hexLin(0xd8f0fa)
const C_LUZ = hexLin(0xffe694)
const C_TERRA = hexLin(0x6c4c32)
const C_TERRA_C = hexLin(0x966e48)
const C_ROSA = hexLin(0xe86882)

/** Telhado orgânico em forma de sino/cogumelo com beiral ondulado (normais para fora). */
function addTelhadoSino(b, cx, y0, cz, rX, rZ, h, cBase, cTopo, opt = {}) {
  const nu = opt.nu ?? 16
  const nv = opt.nv ?? 6
  const onda = opt.onda ?? 0.045
  const freq = opt.freq ?? 7
  const faixa = opt.faixa || null
  b.addSuperficie(nu, nv, (u, v) => {
    const a = u * PI * 2
    // Perfil abaulado suave com beiral ligeiramente arrebitado (nunca cone duro!)
    const f = 1 - v
    const perfil = f < 0.01 ? 0.005 : Math.pow(f, 0.72) * (1 + 0.14 * sin(v * PI))
    const babado = (1 - v) * onda * sin(a * freq + 0.4)
    const rx = rX * perfil * (1 + babado)
    const rz = rZ * perfil * (1 + babado)
    const y = y0 + v * h + (1 - v) * 0.03 * cos(a * freq)
    return [cx + cos(a) * rx, y, cz - sin(a) * rz]
  }, (_u, v, p) => {
    const baseC = (faixa && v > 0.12 && v < 0.28) ? faixa : mistCor(cBase, cTopo, v)
    return pintarCor(baseC, 0.25 + v * 0.75, p[0], p[1], p[2], 0.14)
  }, { inverter: true })
}

/** Tambor cilíndrico/cônico fechado no topo (evita buraco visto de cima entre etapas!). */
function addTamborFechado(b, cx, y0, cz, r0, r1, h, corFn, nu = 18, nv = 5, fecharTopo = true) {
  b.addSuperficie(nu, nv, (u, v) => {
    const a = u * PI * 2
    const r = r0 + (r1 - r0) * v
    return [cx + cos(a) * r, y0 + v * h, cz - sin(a) * r]
  }, (u, v, p) => {
    const c = typeof corFn === 'function' ? corFn(u, v, p) : corFn
    return pintarCor(c, 0.2 + v * 0.75, p[0], p[1], p[2], 0.12)
  }, { inverter: true })
  if (fecharTopo) {
    b.addSuperficie(nu, 2, (u, v) => {
      const a = u * PI * 2
      const r = max(0.005, r1 * (1 - v))
      return [cx + cos(a) * r, y0 + h + v * 0.015, cz - sin(a) * r]
    }, (_u, v, p) => {
      const c = typeof corFn === 'function' ? corFn(0.5, 1, p) : corFn
      return pintarCor(c, 0.85 + v * 0.15, p[0], p[1], p[2], 0.08)
    }, { inverter: true })
  }
}

/** Anel horizontal boleado (cornija, corrimão ou borda de balcão). */
function addAnelToroidal(b, cx, cy, cz, rMaior, rMenor, cBase, cTopo, nu = 18, nv = 6) {
  b.addSuperficie(nu, nv, (u, v) => {
    const a = u * PI * 2
    const ph = v * PI * 2
    const r = rMaior + cos(ph) * rMenor
    const y = cy + sin(ph) * rMenor
    return [cx + cos(a) * r, y, cz - sin(a) * r]
  }, (_u, v, p) => {
    const yn = 0.5 + 0.5 * sin(v * PI * 2)
    return pintarCor(mistCor(cBase, cTopo, yn), yn, p[0], p[1], p[2], 0.12)
  }, { inverter: true })
}

/** Degrau curvo em arco voltado para +z (frente + piso limpos, normais para fora). */
function addDegrauArco(b, yBase, rInt, rExt, h, aMeio, cBase, cTopo, nu = 8) {
  b.addSuperficie(nu, 2, (u, v) => {
    const a = -PI * 0.5 + (u - 0.5) * 2 * aMeio
    const topoFrente = v > 0.25 && v < 0.75
    const topoTras = v >= 0.75
    const r = topoTras ? rInt : rExt
    const y = (topoFrente || topoTras) ? yBase + h : yBase - 0.02
    return [cos(a) * r, y, -sin(a) * r]
  }, (_u, v, p) => pintarCor(mistCor(cBase, cTopo, v), 0.35 + v * 0.6, p[0], p[1], p[2], 0.14), { inverter: true })
}

/** Bandeirola colorida pendurada num cordão (4 tris, DoubleSide no material). */
function addBandeirola(b, ax, ay, az, bx, by, bz, queda, cor) {
  const mx = (ax + bx) * 0.5
  const my = (ay + by) * 0.5 - queda
  const mz = (az + bz) * 0.5
  b.addSuperficie(1, 2, (u, v) => {
    const xTop = ax + (bx - ax) * u
    const yTop = ay + (by - ay) * u
    const zTop = az + (bz - az) * u
    const f = v * v
    return [xTop + (mx - xTop) * f, yTop + (my - yTop) * v, zTop + (mz - zTop) * f]
  }, (_u, v) => mistCor(cor, C_CREME, (1 - v) * 0.22))
}

/** Constrói uma das 5 construções do Reino (frente +z, base em y = 0). */
export function criarConstrucao(T, tipo = 'armazem', variante = 0) {
  const chave = CONSTRUCOES.includes(tipo) ? tipo : 'armazem'
  const vNum = Number.isFinite(variante) ? Math.abs(Math.floor(variante)) : 0
  const b1 = new BancoIlha()
  const b2 = new BancoIlha()
  let mat1 = criarMatIlha(T, { roughness: 0.84 })
  let mat2 = null
  let altura = 1.8

  if (chave === 'armazem') {
    // Celeiro redondo e gorducho com telhado de palha, porta aberta (+z) e sacos (<= 2,2 m, alt 2,38 m, ~1840 tris)
    altura = 2.38
    // Parte 1: embasamento de pedra, parede barrigudinha de reboco, vigas, porta aberta e 4 sacos
    b1.addVolume(0, 0.14, 0, 0.94, 0.22, 0.90, C_PEDRA_E, C_PEDRA_C, { nu: 14, nv: 5, rug: 0.08, achataBase: 0.35 })
    b1.addVolume(0, 0.86, 0, 0.88, 0.72, 0.85, C_REBOCO_E, C_REBOCO_C, { nu: 16, nv: 8, rug: 0.04, seed: 3 })
    for (let k = 0; k < 5; k++) {
      const a = 0.65 + k * 1.05
      b1.addBlocoBoleado(cos(a) * 0.83, 0.22, -sin(a) * 0.80, 0.12, 1.08, 0.12, a, C_MAD_E, C_MAD_M, { nu: 6, nv: 4 })
    }
    // Porta aberta virada para +z (vão escuro, moldura de madeira e folha aberta de lado)
    b1.addBlocoBoleado(0, 0.18, 0.78, 0.56, 0.86, 0.16, 0, C_INTERIOR, C_INTERIOR, { nu: 6, nv: 4, rug: 0 })
    b1.addBlocoBoleado(-0.31, 0.16, 0.84, 0.11, 0.92, 0.14, 0, C_MAD_E, C_MAD_M, { nu: 6, nv: 4 })
    b1.addBlocoBoleado(0.31, 0.16, 0.84, 0.11, 0.92, 0.14, 0, C_MAD_E, C_MAD_M, { nu: 6, nv: 4 })
    b1.addBlocoBoleado(0, 1.02, 0.85, 0.78, 0.13, 0.16, 0, C_MAD_E, C_MAD_C, { nu: 7, nv: 4 })
    b1.addBlocoBoleado(0.50, 0.18, 1.00, 0.46, 0.84, 0.08, 0.82, C_MAD_M, C_MAD_C, { nu: 7, nv: 4 })
    // 4 sacos gordinhos de grãos encostados junto à porta (+z)
    const sacos = [
      [-0.64, 0.16, 0.78, 0.20, 0.24], [-0.46, 0.13, 0.92, 0.16, 0.19],
      [0.68, 0.15, 0.72, 0.19, 0.22], [-0.14, 0.12, 0.74, 0.15, 0.18],
    ]
    for (let i = 0; i < sacos.length; i++) {
      const [sx, sy, sz, sr, sh] = sacos[i]
      b1.addVolume(sx, sy, sz, sr, sh, sr * 0.92, C_SACO_E, C_SACO_C, { nu: 8, nv: 5, rug: 0.09, seed: i * 5 + 1, achataBase: 0.30 })
      b1.addVolume(sx, sy + sh * 0.86, sz, sr * 0.42, 0.06, sr * 0.42, C_CORDA, C_SACO_C, { nu: 6, nv: 3 })
    }
    // Parte 2: telhado gordinho de palha com beiral ondulado e cume (~560 tris)
    addTelhadoSino(b2, 0, 1.24, 0, 1.07, 1.04, 1.06, C_PALHA_E, C_PALHA_C, { nu: 18, nv: 7, onda: 0.055, freq: 8 })
    addAnelToroidal(b2, 0, 1.26, 0, 1.02, 0.075, C_PALHA_E, C_PALHA_C, 18, 4)
    b2.addVolume(0, 2.30, 0, 0.13, 0.10, 0.13, C_MAD_E, C_MAD_C, { nu: 8, nv: 5 })
    mat2 = criarMatIlha(T, { roughness: 0.90 })
  } else if (chave === 'poco') {
    // Poço de pedras arredondadas, água por dentro, telhadinho e balde pendurado (~2,06 m, ~1480 tris)
    altura = 2.06
    // Parte 1: anel de pedras + água + postes + sarilho + balde
    b1.addVolume(0, 0.08, 0, 0.80, 0.12, 0.80, C_PEDRA_E, C_PEDRA_M, { nu: 12, nv: 4, rug: 0.08, achataBase: 0.35 })
    for (let camada = 0; camada < 2; camada++) {
      const yC = 0.24 + camada * 0.26
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2 + camada * 0.38
        b1.addVolume(cos(a) * 0.56, yC, sin(a) * 0.56, 0.22, 0.15, 0.19, C_PEDRA_E, C_PEDRA_C, { nu: 7, nv: 4, rug: 0.12, rotY: -a, seed: i + camada * 11 })
      }
    }
    // Água escura brilhante lá dentro
    b1.addVolume(0, 0.44, 0, 0.44, 0.04, 0.44, C_AGUA_E, C_AGUA_C, { nu: 10, nv: 4, rug: 0.02 })
    // Dois postes de madeira laterais + eixo sarilho + manivela + corda + balde pendurado
    for (const sx of [-1, 1]) {
      b1.addBlocoBoleado(sx * 0.64, 0.46, 0, 0.13, 1.12, 0.13, 0, C_MAD_E, C_MAD_M, { nu: 6, nv: 5 })
    }
    b1.addTubo([[-0.66, 1.24, 0], [0.66, 1.24, 0]], 0.052, 6, () => C_MAD_C, { seg: 6, direto: true })
    b1.addTubo([[0.66, 1.24, 0], [0.80, 1.24, 0], [0.80, 1.38, 0.08]], 0.026, 5, () => C_FERRO_C, { seg: 6, direto: true })
    b1.addTubo([[0, 1.24, 0], [0, 0.90, 0.02]], 0.018, 5, () => C_CORDA, { seg: 6, direto: true })
    b1.addVolume(0, 0.78, 0.03, 0.14, 0.14, 0.14, C_MAD_E, C_MAD_C, { nu: 8, nv: 5, achataBase: 0.30 })
    // Parte 2: telhadinho simpático de duas águas em telha quente com travessas (~190 tris)
    for (const sx of [-1, 1]) {
      b2.addBlocoBoleado(sx * 0.64, 1.56, 0, 0.10, 0.10, 1.18, 0, C_MAD_E, C_MAD_M, { nu: 6, nv: 4 })
    }
    b2.addSuperficie(10, 4, (u, v) => {
      const lx = (u - 0.5) * 1.58
      const s = (v - 0.5) * 2
      const lz = s * 0.74
      const ly = 2.02 - Math.abs(s) * 0.46 + (1 - Math.abs(s)) * 0.04
      return [lx, ly, lz]
    }, (_u, v, p) => pintarCor(mistCor(C_TELHA_E, C_TELHA_C, 1 - Math.abs(v - 0.5) * 2), 1 - Math.abs(v - 0.5), p[0], p[1], p[2], 0.14))
    b2.addTubo([[-0.82, 2.04, 0], [0.82, 2.04, 0]], 0.06, 6, () => C_MAD_E, { seg: 6, direto: true })
    mat2 = criarMatIlha(T, { roughness: 0.80, side: T.DoubleSide })
  } else if (chave === 'cabana') {
    // Casinha pequena e redonda (<= 1,9 x 1,9 m, alt 1,96 m), telhado nas cores do chapéu do ofício 0..3 + sinal à porta (+z)!
    altura = 1.96
    const of = vNum % 4
    const telhados = [
      { cB: C_VERM_E, cT: C_VERM_C, faixa: C_CREME, topo: C_CREME },     // 0 lenhador
      { cB: C_FERRO, cT: C_AZUL_C, faixa: C_OURO, topo: C_OURO },        // 1 pedreiro
      { cB: C_PALHA_E, cT: C_AMAR_C, faixa: C_VERM_E, topo: C_CREME },   // 2 agricultor
      { cB: C_AMAR_E, cT: C_AMAR_C, faixa: C_AZUL_E, topo: C_AZUL_C },   // 3 pescador
    ]
    const pal = telhados[of]
    // Parte 1: base de pedras, parede redonda, porta (+z), janelinhas e sinal do ofício à porta!
    b1.addVolume(0, 0.12, 0, 0.78, 0.18, 0.76, C_PEDRA_E, C_PEDRA_C, { nu: 14, nv: 4, rug: 0.08, achataBase: 0.35 })
    b1.addVolume(0, 0.66, 0, 0.72, 0.56, 0.70, C_REBOCO_E, C_REBOCO_C, { nu: 14, nv: 7, rug: 0.04, seed: of * 7 + 2 })
    // Porta redondinha virada para +z com moldura, maçaneta e degrau
    b1.addBlocoBoleado(0, 0.00, 0.74, 0.54, 0.12, 0.24, 0, C_PEDRA_E, C_PEDRA_C, { nu: 6, nv: 4 })
    b1.addBlocoBoleado(0, 0.12, 0.67, 0.44, 0.74, 0.12, 0, C_MAD_E, C_MAD_M, { nu: 7, nv: 5 })
    b1.addVolume(0.14, 0.48, 0.74, 0.032, 0.032, 0.032, C_OURO, C_OURO, { nu: 6, nv: 4 })
    // Duas janelinhas redondas quentes nas laterais
    for (const sx of [-1, 1]) {
      b1.addVolume(sx * 0.68, 0.70, 0.12, 0.06, 0.16, 0.16, C_MAD_E, C_MAD_C, { nu: 8, nv: 5 })
      b1.addVolume(sx * 0.71, 0.70, 0.12, 0.04, 0.12, 0.12, C_JANELA, C_JANELA, { nu: 7, nv: 4 })
    }
    // Sinal do ofício bem legível ao lado da porta (+z)!
    if (of === 0) {
      // Lenhador: cepo de madeira com machado cravado e 2 torinhas
      b1.addVolume(0.58, 0.12, 0.60, 0.16, 0.19, 0.16, C_MAD_E, C_MAD_C, { nu: 8, nv: 5, achataBase: 0.35 })
      b1.addTubo([[0.58, 0.30, 0.60], [0.70, 0.58, 0.68]], 0.024, 5, () => C_MAD_C, { seg: 6, direto: true })
      b1.addBlocoBoleado(0.56, 0.24, 0.60, 0.06, 0.14, 0.16, 0.3, C_FERRO, C_FERRO_C, { nu: 6, nv: 4 })
    } else if (of === 1) {
      // Pedreiro: pilha de 2 blocos de pedra talhada e marreta em cima
      b1.addBlocoBoleado(0.58, 0.00, 0.58, 0.30, 0.22, 0.24, 0.2, C_PEDRA_E, C_PEDRA_C, { nu: 7, nv: 4 })
      b1.addBlocoBoleado(0.56, 0.20, 0.58, 0.22, 0.18, 0.20, -0.3, C_PEDRA_M, C_PEDRA_C, { nu: 7, nv: 4 })
      b1.addTubo([[0.46, 0.42, 0.54], [0.72, 0.44, 0.68]], 0.022, 5, () => C_MAD_C, { seg: 6, direto: true })
      b1.addBlocoBoleado(0.68, 0.38, 0.66, 0.10, 0.10, 0.18, 0.4, C_FERRO, C_FERRO_C, { nu: 6, nv: 4 })
    } else if (of === 2) {
      // Agricultor: feixe dourado de trigo e cesto com frutas à porta
      b1.addVolume(0.58, 0.24, 0.58, 0.17, 0.26, 0.16, C_PALHA_E, C_PALHA_C, { nu: 8, nv: 5, rug: 0.10 })
      b1.addVolume(0.58, 0.24, 0.58, 0.18, 0.04, 0.17, C_VERM_E, C_VERM_E, { nu: 8, nv: 3 })
      b1.addVolume(-0.56, 0.11, 0.62, 0.16, 0.12, 0.16, C_VERM_E, C_AMAR_C, { nu: 7, nv: 4 })
    } else {
      // Pescador: boia vermelha e creme + varinha de pesca encostada
      b1.addVolume(0.58, 0.16, 0.60, 0.16, 0.18, 0.16, C_VERM_E, C_CREME, { nu: 8, nv: 5 })
      b1.addTubo([[0.48, 0.02, 0.56], [0.62, 0.66, 0.64], [0.76, 1.18, 0.76]], [0.020, 0.015, 0.008], 5, () => C_PALHA_C, { seg: 8, direto: true })
    }
    // Parte 2: telhado colorido com a faixa do chapéu do ajudante e pompom/chaminé (r <= 0,92 -> <= 1,84 m!)
    addTelhadoSino(b2, 0, 1.00, 0, 0.92, 0.90, 0.88, pal.cB, pal.cT, { nu: 16, nv: 6, onda: 0.04, freq: 7, faixa: pal.faixa })
    b2.addVolume(0, 1.88, 0, 0.10, 0.09, 0.10, pal.topo, pal.topo, { nu: 8, nv: 5 })
    mat2 = criarMatIlha(T, { roughness: 0.74 })
  } else if (chave === 'caminho') {
    // 7 a 9 lajes redondas quase rasas (<= 0,07 m), 3 variantes, 1 parte, <= 600 tris!
    altura = 0.07
    const layouts = [
      [
        [-0.56, -0.52, 0.34, 0.28], [0.18, -0.60, 0.30, 0.25], [0.64, -0.22, 0.26, 0.30],
        [-0.08, -0.04, 0.38, 0.32], [-0.66, 0.12, 0.26, 0.24], [0.52, 0.36, 0.32, 0.28],
        [-0.24, 0.58, 0.34, 0.26], [0.22, 0.74, 0.22, 0.20],
      ],
      [
        [-0.64, -0.60, 0.28, 0.26], [-0.04, -0.46, 0.36, 0.28], [0.56, -0.52, 0.26, 0.24],
        [0.42, 0.04, 0.36, 0.30], [-0.36, 0.08, 0.32, 0.26], [-0.62, 0.56, 0.26, 0.24],
        [0.04, 0.58, 0.34, 0.28], [0.64, 0.54, 0.24, 0.22],
      ],
      [
        [-0.62, -0.46, 0.28, 0.24], [0.02, -0.64, 0.28, 0.24], [0.60, -0.44, 0.26, 0.26],
        [-0.38, 0.02, 0.30, 0.28], [0.24, -0.06, 0.32, 0.28], [0.68, 0.16, 0.22, 0.24],
        [-0.56, 0.52, 0.26, 0.24], [-0.02, 0.56, 0.30, 0.26], [0.50, 0.62, 0.26, 0.22],
      ],
    ]
    const pedras = layouts[vNum % 3]
    const nuP = pedras.length > 8 ? 7 : 8
    for (let i = 0; i < pedras.length; i++) {
      const [px, pz, rx, rz] = pedras[i]
      const cA = i % 3 === 0 ? C_PEDRA_M : C_PEDRA_E
      const cB = i % 2 === 0 ? C_PEDRA_C : C_REBOCO_E
      b1.addVolume(px, 0.026, pz, rx, 0.038, rz, cA, cB, { nu: nuP, nv: 4, rug: 0.08, rotY: i * 0.7, seed: i * 9 + vNum * 3, achataBase: 0.30 })
    }
    mat1 = criarMatIlha(T, { roughness: 0.88 })
  } else {
    // placa: letreiro de madeira com ponto de interrogação em relevo (+z), 1 parte, <= 600 tris!
    altura = 1.54
    // Base de pedrinhas + poste + travessa + tábua chanfrada
    b1.addVolume(0, 0.07, 0, 0.26, 0.10, 0.24, C_PEDRA_E, C_PEDRA_C, { nu: 7, nv: 4, rug: 0.12, achataBase: 0.35 })
    b1.addBlocoBoleado(0, 0.02, -0.02, 0.14, 1.44, 0.14, 0, C_MAD_E, C_MAD_M, { nu: 6, nv: 5 })
    b1.addBlocoBoleado(0, 0.78, 0.04, 0.92, 0.70, 0.11, 0, C_MAD_M, C_MAD_C, { nu: 8, nv: 5, rug: 0.03 })
    b1.addBlocoBoleado(0, 1.44, 0.03, 1.00, 0.10, 0.15, 0, C_MAD_E, C_MAD_M, { nu: 6, nv: 4 })
    // Ponto de interrogação (?) grande em relevo dourado-creme na frente (+z)
    b1.addTubo([
      [-0.14, 1.24, 0.115], [-0.08, 1.35, 0.120], [0.06, 1.36, 0.120],
      [0.15, 1.27, 0.120], [0.10, 1.15, 0.120], [0.00, 1.09, 0.120], [0.00, 1.01, 0.118],
    ], 0.046, 6, () => C_OURO, { direto: true, rug: 0.01 })
    b1.addVolume(0, 0.90, 0.118, 0.052, 0.052, 0.046, C_OURO, C_CREME, { nu: 7, nv: 5, rug: 0 })
    mat1 = criarMatIlha(T, { roughness: 0.76 })
  }

  const partes = [{ geo: b1.construirGeo(T), mat: mat1 }]
  if (b2.idx.length > 0 && mat2) partes.push({ geo: b2.construirGeo(T), mat: mat2 })
  return { partes, altura }
}

/**
 * O Grande Farol do Reino (4,4 x 4,4 m, 9,0 m de altura final, 6 etapas cumulativas).
 * Até 14 mil triângulos e 10 malhas. etapa(n) mostra até à etapa n; novas etapas crescem em 1 s (ou logo se calmo).
 */
export function criarFarol(T) {
  const col = criarColetor()
  const rng = criarRng(7711)
  const grupo = new T.Group()
  grupo.name = 'grande-farol'

  const matPedra = col.m(criarMatIlha(T, { roughness: 0.86 }))
  const matTorre = col.m(criarMatIlha(T, { roughness: 0.78 }))
  const matMadeira = col.m(criarMatIlha(T, { roughness: 0.82 }))
  const matMetal = col.m(criarMatIlha(T, { roughness: 0.46, metalness: 0.25 }))
  const matVidro = col.m(criarMatIlha(T, { roughness: 0.14, transparent: true, opacity: 0.48, emissive: 0xffd880, emissiveIntensity: 0.12 }))
  const matLuz = col.m(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending, fog: false }))
  const matBandeiras = col.m(criarMatIlha(T, { roughness: 0.72, side: T.DoubleSide }))
  const matFlores = col.m(criarMatIlha(T, { roughness: 0.74 }))

  // === ETAPA 0 (sempre visível): chão marcado com pedras, terra batida e 8 estacas com corda (Malha 1, ~720 tris) ===
  const b0 = new BancoIlha()
  b0.addVolume(0, 0.02, 0, 1.98, 0.05, 1.98, C_TERRA, C_TERRA_C, { nu: 18, nv: 4, rug: 0.06, achataBase: 0.5 })
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2
    b0.addVolume(cos(a) * 1.94, 0.06, sin(a) * 1.94, 0.24, 0.10, 0.20, C_PEDRA_E, C_PEDRA_C, { nu: 7, nv: 4, rug: 0.14, rotY: -a })
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.2
    const x = cos(a) * 2.04, z = sin(a) * 2.04
    b0.addBlocoBoleado(x, 0.00, z, 0.09, 0.48, 0.09, a, C_MAD_E, C_MAD_C, { nu: 5, nv: 4 })
  }
  addAnelToroidal(b0, 0, 0.36, 0, 2.04, 0.022, C_CORDA, C_CORDA, 16, 4)
  grupo.add(malha(T, col.g(b0.construirGeo(T)), matPedra, 'farol-marco'))

  // === ETAPA 1: base redonda de pedra com degraus para +z (Malha 2, ~1180 tris) ===
  const g1 = new T.Group()
  g1.position.set(0, 0, 0)
  const b1 = new BancoIlha()
  addTamborFechado(b1, 0, -0.02, 0, 1.92, 1.70, 1.44, (_u, v) => mistCor(C_PEDRA_E, C_PEDRA_C, v * 0.8), 20, 5, true)
  addAnelToroidal(b1, 0, 1.42, 0, 1.72, 0.10, C_PEDRA_M, C_PEDRA_C, 20, 5)
  for (let i = 0; i < 5; i++) {
    const a = -0.35 + (i / 4) * (PI + 0.70)
    b1.addBlocoBoleado(cos(a) * 1.78, 0.00, -sin(a) * 1.78, 0.38, 1.10, 0.42, a, C_PEDRA_E, C_PEDRA_M, { nu: 6, nv: 4 })
  }
  // 4 degraus curvos subindo na frente (+z)
  for (let d = 0; d < 4; d++) {
    addDegrauArco(b1, d * 0.34, 1.48, 2.18 - d * 0.14, 0.34, 0.46 - d * 0.04, C_PEDRA_E, C_PEDRA_C, 8)
  }
  g1.add(malha(T, col.g(b1.construirGeo(T)), matPedra, 'farol-base'))

  // === ETAPA 2: torre baixa com faixa coral, porta azul (+z) e escotilhas (Malha 3, ~1050 tris) ===
  const g2 = new T.Group()
  g2.position.set(0, 1.42, 0)
  const b2 = new BancoIlha()
  addTamborFechado(b2, 0, -0.04, 0, 1.54, 1.32, 2.28, (_u, v) => {
    if (v > 0.38 && v < 0.72) return mistCor(C_VERM_E, C_VERM_C, (v - 0.38) / 0.34)
    return mistCor(C_REBOCO_E, C_REBOCO_C, 0.6)
  }, 20, 6, true)
  // Porta azul arqueada no topo dos degraus (+z)
  b2.addBlocoBoleado(0, 0.00, 1.42, 0.74, 1.32, 0.24, 0, C_PEDRA_M, C_PEDRA_C, { nu: 7, nv: 5 })
  b2.addBlocoBoleado(0, 0.02, 1.48, 0.56, 1.18, 0.14, 0, C_AZUL_E, C_AZUL_C, { nu: 7, nv: 5 })
  b2.addVolume(0.18, 0.62, 1.56, 0.042, 0.042, 0.042, C_OURO, C_OURO, { nu: 6, nv: 4 })
  // Duas vigias redondas laterais
  for (const sx of [-1, 1]) {
    b2.addVolume(sx * 1.42, 1.24, 0, 0.09, 0.22, 0.22, C_MAD_E, C_MAD_C, { nu: 8, nv: 5 })
    b2.addVolume(sx * 1.46, 1.24, 0, 0.06, 0.16, 0.16, C_JANELA, C_JANELA, { nu: 7, nv: 4 })
  }
  g2.add(malha(T, col.g(b2.construirGeo(T)), matTorre, 'farol-torre-baixa'))

  // === ETAPA 3: torre alta com 2.ª faixa coral e 4 janelas arqueadas (Malha 4, ~1180 tris) ===
  const g3 = new T.Group()
  g3.position.set(0, 3.66, 0)
  const b3 = new BancoIlha()
  addTamborFechado(b3, 0, -0.04, 0, 1.32, 1.06, 2.52, (_u, v) => {
    if (v > 0.36 && v < 0.70) return mistCor(C_VERM_E, C_VERM_C, (v - 0.36) / 0.34)
    return mistCor(C_REBOCO_E, C_REBOCO_C, 0.65)
  }, 20, 6, true)
  addAnelToroidal(b3, 0, 2.46, 0, 1.12, 0.10, C_PEDRA_M, C_PEDRA_C, 18, 5)
  // 4 janelas arqueadas acesas em cruz
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2
    const wx = cos(a) * 1.18, wz = -sin(a) * 1.18
    b3.addBlocoBoleado(wx, 0.90, wz, 0.16, 0.74, 0.44, a, C_MAD_E, C_MAD_M, { nu: 6, nv: 5 })
    b3.addBlocoBoleado(cos(a) * 1.22, 0.96, -sin(a) * 1.22, 0.10, 0.58, 0.32, a, C_JANELA, C_LUZ, { nu: 6, nv: 4 })
  }
  g3.add(malha(T, col.g(b3.construirGeo(T)), matTorre, 'farol-torre-alta'))

  // === ETAPA 4: varanda de madeira com mãos-francesas, balaustres e corrimão (Malha 5, ~1420 tris) ===
  const g4 = new T.Group()
  g4.position.set(0, 6.14, 0)
  const b4 = new BancoIlha()
  addTamborFechado(b4, 0, -0.02, 0, 1.48, 1.50, 0.24, () => C_MAD_M, 20, 2, true)
  addAnelToroidal(b4, 0, 0.20, 0, 1.48, 0.06, C_MAD_E, C_MAD_C, 20, 4)
  // 8 mãos-francesas de apoio por baixo + 12 balaustres + corrimão circular
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    b4.addTubo([
      [cos(a) * 1.04, -0.44, -sin(a) * 1.04],
      [cos(a) * 1.40, 0.02, -sin(a) * 1.40],
    ], 0.065, 5, () => C_MAD_E, { seg: 6, direto: true })
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2
    b4.addBlocoBoleado(cos(a) * 1.40, 0.20, -sin(a) * 1.40, 0.08, 0.68, 0.08, a, C_MAD_E, C_MAD_C, { nu: 5, nv: 4 })
  }
  addAnelToroidal(b4, 0, 0.88, 0, 1.40, 0.055, C_MAD_M, C_MAD_C, 22, 5)
  g4.add(malha(T, col.g(b4.construirGeo(T)), matMadeira, 'farol-varanda'))

  // === ETAPA 5: lanterna de vidro com armação de ferro e telhado cúpula até y = 9,0 m (Malhas 6 e 7, ~1360 tris) ===
  const g5 = new T.Group()
  g5.position.set(0, 6.36, 0)
  const b5Arm = new BancoIlha()
  addTamborFechado(b5Arm, 0, -0.02, 0, 0.94, 0.92, 0.42, () => C_FERRO, 16, 2, true)
  // 8 montantes verticais da lanterna
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    b5Arm.addBlocoBoleado(cos(a) * 0.88, 0.36, -sin(a) * 0.88, 0.07, 1.14, 0.07, a, C_FERRO, C_FERRO_C, { nu: 5, nv: 4 })
  }
  addAnelToroidal(b5Arm, 0, 1.48, 0, 0.92, 0.07, C_FERRO, C_FERRO_C, 18, 4)
  // Cúpula em cobre verde-azulado + bola dourada + pináculo (topo em 6,36 + 2,64 = 9,00 m exatos!)
  addTelhadoSino(b5Arm, 0, 1.48, 0, 1.06, 1.06, 0.94, C_COBRE_E, C_COBRE_C, { nu: 18, nv: 6, onda: 0.02, freq: 8 })
  b5Arm.addVolume(0, 2.46, 0, 0.14, 0.14, 0.14, C_OURO, C_LUZ, { nu: 9, nv: 5 })
  b5Arm.addTubo([[0, 2.54, 0], [0, 2.64, 0]], [0.032, 0.008], 6, () => C_OURO, { seg: 4, direto: true })
  g5.add(malha(T, col.g(b5Arm.construirGeo(T)), matMetal, 'farol-lanterna-armacao'))

  const b5Vid = new BancoIlha()
  addTamborFechado(b5Vid, 0, 0.38, 0, 0.84, 0.84, 1.10, () => C_VIDRO, 16, 3, false)
  g5.add(malha(T, col.g(b5Vid.construirGeo(T)), matVidro, 'farol-lanterna-vidro', false))

  // === ETAPA 6: luz acesa a rodar, bandeirinhas festivas e flores em baixo (Malhas 8, 9 e 10, ~2180 tris) ===
  const g6 = new T.Group()
  g6.position.set(0, 0, 0)

  // Malha 8: núcleo luminoso + dois fachos suaves opostos que rodam no pivô gLuz (y = 7,30 m)
  const gLuz = new T.Group()
  gLuz.position.set(0, 7.30, 0)
  const bLuz = new BancoIlha()
  bLuz.addVolume(0, 0, 0, 0.36, 0.40, 0.36, C_LUZ, C_CREME, { nu: 10, nv: 6, rug: 0 })
  for (const dir of [-1, 1]) {
    bLuz.addSuperficie(16, 6, (u, v) => {
      const a = u * PI * 2
      const r = 0.20 + v * 1.30
      const z = dir * (0.28 + v * 7.0)
      return [cos(a) * r, sin(a) * r * 0.72, z]
    }, (_u, v) => mistCor(C_LUZ, [0, 0, 0], 1 - (1 - v) ** 1.6), { inverter: dir > 0 })
  }
  gLuz.add(malha(T, col.g(bLuz.construirGeo(T)), matLuz, 'farol-luz', false))
  g6.add(gLuz)

  // Malha 9: 4 cordões de bandeirinhas da varanda até à base + grinalda na varanda (~520 tris)
  const bBand = new BancoIlha()
  const coresB = [C_VERM_C, C_AMAR_C, C_AZUL_C, C_VERDE_C, C_ROSA, C_OURO]
  for (let c = 0; c < 4; c++) {
    const aTop = (c / 4) * PI * 2 + 0.55
    const aBot = aTop + 0.38
    const p0 = [cos(aTop) * 1.42, 7.00, -sin(aTop) * 1.42]
    const p1 = [cos(aBot) * 1.98, 1.56, -sin(aBot) * 1.98]
    const nB = 7
    for (let i = 0; i < nB; i++) {
      const t0 = i / nB, t1 = (i + 0.88) / nB
      const cat = (t) => -sin(t * PI) * 0.45
      const ax = p0[0] + (p1[0] - p0[0]) * t0, ay = p0[1] + (p1[1] - p0[1]) * t0 + cat(t0), az = p0[2] + (p1[2] - p0[2]) * t0
      const bx = p0[0] + (p1[0] - p0[0]) * t1, by = p0[1] + (p1[1] - p0[1]) * t1 + cat(t1), bz = p0[2] + (p1[2] - p0[2]) * t1
      addBandeirola(bBand, ax, ay, az, bx, by, bz, 0.30, coresB[(c * 3 + i) % coresB.length])
    }
  }
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * PI * 2
    const a1 = ((i + 0.85) / 16) * PI * 2
    addBandeirola(bBand, cos(a0) * 1.44, 6.96, -sin(a0) * 1.44, cos(a1) * 1.44, 6.96, -sin(a1) * 1.44, 0.26, coresB[i % coresB.length])
  }
  g6.add(malha(T, col.g(bBand.construirGeo(T)), matBandeiras, 'farol-bandeirinhas'))

  // Malha 10: canteiros de folhas e flores coloridas em volta da base (deixando livre a escada +z!, ~1160 tris)
  const bFlor = new BancoIlha()
  const coresF = [C_VERM_C, C_AMAR_C, C_ROSA, C_AZUL_C, C_CREME]
  for (let i = 0; i < 11; i++) {
    // Arco de -20° a +200° (deixa livre a entrada +z, que está em a = -PI/2!)
    const a = -0.35 + (i / 10) * (PI + 0.70)
    const r = 1.96 + (i % 2) * 0.12
    const fx = cos(a) * r, fz = -sin(a) * r
    bFlor.addVolume(fx, 0.18, fz, 0.30, 0.22, 0.28, C_VERDE_E, C_VERDE_C, { nu: 7, nv: 4, rug: 0.14, seed: i * 3 + 1 })
    for (let f = 0; f < 2; f++) {
      const fa = a + (f - 0.5) * 0.35
      const corF = coresF[(i + f * 2) % coresF.length]
      bFlor.addVolume(fx + cos(fa) * 0.14, 0.36 + f * 0.06, fz - sin(fa) * 0.14, 0.095, 0.070, 0.095, corF, C_CREME, { nu: 6, nv: 4, seed: i + f + rng() })
    }
  }
  g6.add(malha(T, col.g(bFlor.construirGeo(T)), matFlores, 'farol-flores'))

  const gruposEtapa = [null, g1, g2, g3, g4, g5, g6]
  for (let k = 1; k <= 6; k++) {
    gruposEtapa[k].visible = false
    grupo.add(gruposEtapa[k])
  }

  const alvo = [1, 0, 0, 0, 0, 0, 0]
  const prog = [1, 0, 0, 0, 0, 0, 0]
  let ultimoCalmo = false

  function etapa(n = 0) {
    const nv = lim(Math.floor(Number.isFinite(n) ? n : 0), 0, 6)
    for (let k = 1; k <= 6; k++) {
      const quer = k <= nv ? 1 : 0
      alvo[k] = quer
      if (quer === 0) {
        prog[k] = 0
        gruposEtapa[k].visible = false
        gruposEtapa[k].scale.set(1, 1, 1)
      } else if (prog[k] === 0) {
        if (ultimoCalmo) {
          prog[k] = 1
          gruposEtapa[k].visible = true
          gruposEtapa[k].scale.set(1, 1, 1)
        } else {
          prog[k] = 0.001
          gruposEtapa[k].visible = true
          gruposEtapa[k].scale.set(0.35, 0.001, 0.35)
        }
      }
    }
  }

  function atualizar(t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)
    const calmo = Boolean(estado?.calmo)
    ultimoCalmo = calmo

    for (let k = 1; k <= 6; k++) {
      const g = gruposEtapa[k]
      if (alvo[k] > 0) {
        if (calmo) prog[k] = 1
        else if (prog[k] < 1) prog[k] = min(1, prog[k] + d)
        const s = max(0.001, suave(0, 1, prog[k]))
        g.visible = true
        g.scale.set(0.35 + 0.65 * s, s, 0.35 + 0.65 * s)
      } else {
        prog[k] = 0
        g.visible = false
      }
    }

    const aceso = prog[6]
    if (aceso > 0) {
      gLuz.rotation.y += d * (calmo ? 0.35 : 0.95)
      matLuz.opacity = (0.05 + noite * 0.3) * aceso
    }
    matVidro.emissiveIntensity = 0.10 + noite * 0.15 + aceso * (0.42 + noite * 0.45)
    // Suave balanço vertical quase imperceptível do brilho se não estiver em modo calmo
    if (aceso >= 1 && !calmo && Number.isFinite(t)) {
      const pulso = 1 + sin(t * 2.2) * 0.04
      gLuz.scale.set(pulso, 1, pulso)
    } else {
      gLuz.scale.set(1, 1, 1)
    }
  }

  atualizar(0, 0, undefined)
  return { grupo, etapa, atualizar, desligar: () => col.desligar() }
}
