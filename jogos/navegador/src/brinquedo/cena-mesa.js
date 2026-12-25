// Mesa grande de madeira quente de oficina debaixo do tabuleiro + objetos artesanais
// originais perto das beiras (carrinhos de linha, lápis, tesoura, botões, rolo de fita, pincéis).
// Tudo em InstancedMesh (7 malhas ao todo), fora da área jogável (|x| >= 16 m), com sombras.
import {
  BancoIlha, hexLin, mistCor, criarMatIlha, malha,
} from './cena-base.js'

const { sin, cos, PI } = Math

const Y_MESA = -1.44
const C_MAD_A = hexLin(0x7c5434)
const C_MAD_B = hexLin(0xa87c50)
const C_MAD_CRUA = hexLin(0xc8a472)
const C_LATAO = hexLin(0xb89648)
const C_ACO_E = hexLin(0x6e747c)
const C_ACO_C = hexLin(0xa6acb4)
const C_FITA_C = hexLin(0xdac8a4)
const C_FITA_E = hexLin(0x9a7c52)
const C_BORR = hexLin(0xb87670)
const C_CERDA = hexLin(0x4c3a2a)
const C_PONTA_T = hexLin(0xc46838)
const C_NEUTRO = hexLin(0xd4ccbe)

/** Cria uma superfície plana de madeira que se estende para lá da vista em todas as direções. */
function criarGeoTampoMesa(T) {
  const b = new BancoIlha()
  b.addSuperficie(4, 4, (u, v) => {
    const x = -115 + u * 230
    const z = -195 + v * 290
    return [x, Y_MESA, z]
  }, () => [0.95, 0.92, 0.88])
  return b.construirGeo(T)
}

/** Carrinho de linha de madeira com novelo no meio (~260 tris, base em y = 0). */
function criarGeoCarrinho(T) {
  const b = new BancoIlha()
  // Flange de baixo e de cima em madeira torneada
  b.addVolume(0, 0.14, 0, 1.15, 0.16, 1.15, C_MAD_A, C_MAD_B, { nu: 12, nv: 4, achataBase: 0.4 })
  b.addVolume(0, 2.06, 0, 1.15, 0.16, 1.15, C_MAD_A, C_MAD_B, { nu: 12, nv: 4, achataBase: 0.2 })
  // Miolo de linha enrolada (cor neutra clara tingida por instanceColor!)
  b.addTubo([[0, 0.22, 0], [0, 1.10, 0], [0, 1.98, 0]], [0.84, 0.90, 0.84], 12,
    () => C_NEUTRO, { seg: 8, direto: false, rug: 0.03 })
  // Furo central no topo
  b.addVolume(0, 2.20, 0, 0.30, 0.04, 0.30, hexLin(0x3a2414), hexLin(0x3a2414), { nu: 8, nv: 3, rug: 0 })
  return b.construirGeo(T)
}

/** Lápis de madeira comprido deitado no eixo +Z (base em y = 0, ~180 tris). */
function criarGeoLapis(T) {
  const b = new BancoIlha()
  const r = 0.26
  // Corpo principal (tingido por instanceColor)
  b.addTubo([[0, r, -3.2], [0, r, 2.4]], r, 6, () => C_NEUTRO, { seg: 6, direto: true, rug: 0.01 })
  // Ponta apontada de madeira crua + grafite
  b.addTubo([[0, r, 2.4], [0, r, 3.35]], [r, 0.07], 8, () => C_MAD_CRUA, { seg: 6, direto: true })
  b.addTubo([[0, r, 3.35], [0, r, 3.72]], [0.07, 0.012], 6, () => hexLin(0x3c3430), { seg: 4, direto: true })
  // Virola dourada + borrachinha atrás
  b.addTubo([[0, r, -3.62], [0, r, -3.2]], r * 1.04, 8, () => C_LATAO, { seg: 4, direto: true })
  b.addVolume(0, r, -3.86, r * 0.95, r * 0.95, 0.26, C_BORR, C_BORR, { nu: 7, nv: 4, rug: 0.02 })
  return b.construirGeo(T)
}

/** Tesoura de oficina deitada em y = 0 (~260 tris). */
function criarGeoTesoura(T) {
  const b = new BancoIlha()
  // Duas lâminas cruzadas num pivô central
  for (const s of [-1, 1]) {
    const a = s * 0.22
    const sa = sin(a), ca = cos(a)
    b.addTubo([
      [-sa * 1.2, 0.14 + (s > 0 ? 0.06 : 0), -ca * 1.2],
      [sa * 0.6, 0.14 + (s > 0 ? 0.06 : 0), ca * 0.6],
      [sa * 3.1, 0.12 + (s > 0 ? 0.04 : 0), ca * 3.1],
    ], [[0.18, 0.06], [0.22, 0.07], [0.04, 0.03]], 6, () => mistCor(C_ACO_E, C_ACO_C, 0.6), { seg: 10 })
    // Anel do cabo pintado
    const cx = -sa * 2.15 + s * 0.34
    const cz = -ca * 2.15
    const pts = []
    for (let i = 0; i <= 12; i++) {
      const th = (i / 12) * PI * 2
      pts.push([cx + cos(th) * 0.56, 0.18, cz + sin(th) * 0.78])
    }
    b.addTubo(pts, 0.13, 6, () => hexLin(0x9a4c3e), { direto: true, fecharIni: false, fecharFim: false })
  }
  b.addVolume(0, 0.22, 0, 0.16, 0.10, 0.16, C_LATAO, C_LATAO, { nu: 7, nv: 4 })
  return b.construirGeo(T)
}

/** Botão grande de costura deitado em y = 0 (~140 tris). */
function criarGeoBotao(T) {
  const b = new BancoIlha()
  b.addVolume(0, 0.13, 0, 0.85, 0.14, 0.85, C_NEUTRO, C_NEUTRO, { nu: 12, nv: 4, achataBase: 0.45, rug: 0.01 })
  // Aro ligeiramente elevado
  const pts = []
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * PI * 2
    pts.push([cos(a) * 0.72, 0.22, -sin(a) * 0.72])
  }
  b.addTubo(pts, 0.09, 5, () => C_NEUTRO, { direto: true, fecharIni: false, fecharFim: false })
  // 4 furinhos escuros no centro
  for (const sx of [-0.18, 0.18]) {
    for (const sz of [-0.18, 0.18]) {
      b.addVolume(sx, 0.24, sz, 0.075, 0.03, 0.075, hexLin(0x3a2a1e), hexLin(0x3a2a1e), { nu: 6, nv: 3, rug: 0 })
    }
  }
  return b.construirGeo(T)
}

/** Rolo de fita adesiva de papelão/creme deitado em y = 0 (~200 tris). */
function criarGeoRoloFita(T) {
  const b = new BancoIlha()
  // Anel externo de fita creme (parede fechada em rolo grosso)
  const pts = []
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * PI * 2
    pts.push([cos(a) * 1.42, 0.56, -sin(a) * 1.42])
  }
  b.addTubo(pts, [0.42, 0.56], 8, () => C_FITA_C, { direto: true, fecharIni: false, fecharFim: false, rug: 0.01 })
  // Miolo interno de papelão escuro
  const ptsIn = []
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * PI * 2
    ptsIn.push([cos(a) * 1.02, 0.56, -sin(a) * 1.02])
  }
  b.addTubo(ptsIn, [0.09, 0.54], 6, () => C_FITA_E, { direto: true, fecharIni: false, fecharFim: false })
  return b.construirGeo(T)
}

/** Pincel artesanal de madeira e cerdas deitado no eixo +Z (~180 tris). */
function criarGeoPincel(T) {
  const b = new BancoIlha()
  const r = 0.22
  b.addTubo([[0, r, -3.6], [0, r, 0.0], [0, r, 2.2]], [0.10, 0.24, 0.20], 7,
    () => C_NEUTRO, { seg: 10, direto: false, rug: 0.01 })
  b.addTubo([[0, r, 2.2], [0, r, 2.95]], [0.21, 0.22], 7, () => C_LATAO, { seg: 4, direto: true })
  b.addTubo([[0, r, 2.95], [0, r, 3.65], [0, r, 4.18]], [0.22, 0.25, 0.04], 7,
    (t) => mistCor(C_CERDA, C_PONTA_T, t > 0.55 ? 0.85 : 0.0), { seg: 8, direto: false })
  return b.construirGeo(T)
}

/** Coloca um conjunto de instâncias estáticas com sombras e tintura suave (aspecto desfocado de oficina). */
function criarInstMesa(T, col, geo, mat, itens, nome) {
  const inst = new T.InstancedMesh(geo, mat, itens.length)
  inst.name = nome
  inst.castShadow = true
  inst.receiveShadow = true
  const m4 = new T.Matrix4()
  const p = new T.Vector3()
  const q = new T.Quaternion()
  const s = new T.Vector3()
  const e = new T.Euler()
  const c = new T.Color()
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i]
    p.set(it.x, Y_MESA + (it.dy || 0), it.z)
    e.set(it.rx || 0, it.ry || 0, it.rz || 0)
    q.setFromEuler(e)
    const sc = it.esc || 1
    s.set(sc, sc, sc)
    m4.compose(p, q, s)
    inst.setMatrixAt(i, m4)
    if (it.cor != null) {
      c.setHex(it.cor)
      inst.setColorAt(i, c)
    }
  }
  inst.instanceMatrix.needsUpdate = true
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true
  col.g(geo)
  return inst
}

/** Monta a mesa de oficina e os objetos artesanais nas beiras fora do tabuleiro. */
export function montarMesa(T, col, mats) {
  const grupo = new T.Group()
  grupo.name = 'brinquedo-mesa'

  // Tampo gigante de madeira quente (recebe sombra do tabuleiro e dos objetos!)
  const tampo = malha(T, col.g(criarGeoTampoMesa(T)), mats.mesa, 'mesa-tampo', false)
  tampo.receiveShadow = true
  grupo.add(tampo)

  // Material fosco e suave para os objetos de oficina nas margens (não compete com o tabuleiro!)
  const matOficina = col.m(criarMatIlha(T, { roughness: 0.90, metalness: 0.04 }))

  // 1. Carrinhos de linha (cores quentes ligeiramente suaves)
  grupo.add(criarInstMesa(T, col, criarGeoCarrinho(T), matOficina, [
    { x: -17.6, z: -18.5, ry: 0.4, esc: 1.05, cor: 0xb85242 },
    { x: -19.8, z: -21.2, ry: 1.1, esc: 0.92, cor: 0xc89a44 },
    { x: 18.2, z: -26.4, ry: -0.5, esc: 1.10, cor: 0x4e7c8c },
    { x: 20.6, z: -29.0, ry: 0.8, esc: 0.88, cor: 0xb8a47c },
    { x: -18.4, z: -56.5, ry: 0.2, esc: 1.00, cor: 0x6c8c54 },
    { x: 18.8, z: -64.2, ry: -0.9, esc: 1.06, cor: 0xb46246 },
    { x: -19.2, z: -78.0, ry: 1.5, esc: 0.95, cor: 0xc8923e },
  ], 'mesa-carrinhos'))

  // 2. Lápis de cor apoiados em ângulos naturais
  grupo.add(criarInstMesa(T, col, criarGeoLapis(T), matOficina, [
    { x: 17.4, z: -12.8, ry: 0.32, esc: 1.15, cor: 0xb4483a },
    { x: 19.2, z: -15.5, ry: 0.48, esc: 1.08, cor: 0xc89a3c },
    { x: -18.2, z: -36.4, ry: -0.42, esc: 1.18, cor: 0x4a7692 },
    { x: 17.8, z: -48.2, ry: -0.26, esc: 1.12, cor: 0x568248 },
    { x: -17.5, z: -68.5, ry: 0.35, esc: 1.10, cor: 0xba6a3e },
    { x: 18.6, z: -77.5, ry: 0.18, esc: 1.05, cor: 0x865c84 },
  ], 'mesa-lapis'))

  // 3. Tesoura de artesanato (2 exemplares afastados)
  grupo.add(criarInstMesa(T, col, criarGeoTesoura(T), matOficina, [
    { x: -19.5, z: -28.0, ry: 0.62, esc: 1.15 },
    { x: 19.8, z: -55.8, ry: -0.78, esc: 1.10 },
  ], 'mesa-tesouras'))

  // 4. Botões de costura espalhados em dois grupinhos simpáticos
  grupo.add(criarInstMesa(T, col, criarGeoBotao(T), matOficina, [
    { x: -16.8, z: -14.2, ry: 0.3, esc: 1.05, cor: 0xc25442 },
    { x: -18.5, z: -15.4, ry: 1.1, esc: 0.85, cor: 0xd4aa52 },
    { x: -17.3, z: -16.2, ry: 2.0, esc: 0.78, cor: 0x5c8896 },
    { x: -20.2, z: -16.8, ry: 0.7, esc: 0.92, cor: 0xd8c8a8 },
    { x: 17.2, z: -38.0, ry: 0.5, esc: 1.00, cor: 0x648a54 },
    { x: 19.0, z: -39.4, ry: 1.4, esc: 0.88, cor: 0xc86446 },
    { x: 17.6, z: -40.8, ry: 2.2, esc: 0.80, cor: 0xd8b45a },
    { x: 19.4, z: -42.2, ry: 0.9, esc: 0.95, cor: 0x4e7488 },
    { x: -17.4, z: -61.5, ry: 1.7, esc: 0.90, cor: 0xc45a46 },
    { x: -19.0, z: -63.0, ry: 0.4, esc: 0.82, cor: 0xd4be94 },
  ], 'mesa-botoes'))

  // 5. Rolos de fita de papel
  grupo.add(criarInstMesa(T, col, criarGeoRoloFita(T), matOficina, [
    { x: 18.6, z: -19.8, ry: 0.25, esc: 1.08 },
    { x: -18.8, z: -46.8, ry: -0.45, esc: 1.02 },
  ], 'mesa-fitas'))

  // 6. Pincéis de pintura
  grupo.add(criarInstMesa(T, col, criarGeoPincel(T), matOficina, [
    { x: -17.6, z: -6.5, ry: -0.35, esc: 1.12, cor: 0x9c6840 },
    { x: 18.0, z: -33.2, ry: 0.52, esc: 1.18, cor: 0x6a4428 },
    { x: -18.5, z: -51.5, ry: 0.22, esc: 1.08, cor: 0x8e5c36 },
    { x: 17.4, z: -70.4, ry: -0.42, esc: 1.15, cor: 0x7a4e2e },
  ], 'mesa-pinceis'))

  return { grupo }
}
