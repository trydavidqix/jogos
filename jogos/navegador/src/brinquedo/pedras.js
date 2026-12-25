// Bando de pedras vivas simpáticas de "O Caminho de Brinquedo" (O Segredo das Oito Ilhas).
// export function criarPedras(T, cena, maximo = 12) -> { mostrar(lista, t, dt), liberar() }
// lista = [{ x, y, z, rumo, passo: 0..1, modo: 'dorme'|'segue'|'tonta'|'cai'|'fixa' }]
// Olhos maiores e mais altos (lêem-se claramente da câmera a 60°!), variação por pedra
// (tom, tamanho 0,92..1,05 e folhinha ou flor em cima), tudo em InstancedMesh e zero alocações.
import {
  BancoIlha, criarRng, hexLin, mistCor, lim, criarMatIlha, criarColetor,
} from './cena-base.js'
import { AGUA } from './plano.js'

const { sin, cos, abs, max, min, PI } = Math

const C_PEDRA_E = hexLin(0x64686e)
const C_PEDRA_M = hexLin(0x8e9296)
const C_PEDRA_C = hexLin(0xc8c2b8)
const C_MUSGO_E = hexLin(0x3a6e2c)
const C_MUSGO_C = hexLin(0x78b446)
const C_BOCHECHA = hexLin(0xe89c94)
const C_OLHO_B = hexLin(0xfbf7ee)
const C_OLHO_P = hexLin(0x16141a)
const C_BRILHO = hexLin(0xffffff)
const C_ESTRELA = hexLin(0xffd44c)
const C_CHAPE_A = hexLin(0x6cd2ea)
const C_CHAPE_B = hexLin(0xf0fbff)
const C_FOLHA_A = hexLin(0x4c8a34)
const C_FOLHA_B = hexLin(0x88c44c)
const C_PETALA_N = hexLin(0xf4f0e8)
const C_MIOLO = hexLin(0xf2b838)

const VIDA_CHAPE = 0.72

/** Corpo redondo e gordinho da pedra viva com chapéu de musgo e bochechas levantadas (~360 tris). */
function criarGeoCorpo(T) {
  const b = new BancoIlha()
  b.addVolume(0, 0.32, 0, 0.34, 0.27, 0.32, C_PEDRA_E, C_PEDRA_C, { nu: 12, nv: 7, rug: 0.11, seed: 3, achataBase: 0.22 })
  b.addVolume(0, 0.51, -0.04, 0.26, 0.10, 0.24, C_MUSGO_E, C_MUSGO_C, { nu: 10, nv: 5, rug: 0.15, seed: 7, achataBase: 0.45 })
  b.addVolume(0.14, 0.53, -0.02, 0.11, 0.065, 0.10, C_MUSGO_E, C_MUSGO_C, { nu: 6, nv: 4, rug: 0.12, seed: 11 })
  b.addVolume(-0.12, 0.54, -0.08, 0.11, 0.06, 0.10, C_MUSGO_E, C_MUSGO_C, { nu: 6, nv: 4, rug: 0.12, seed: 15 })
  // Bochechinhas rosadas ligeiramente mais altas para acompanhar os olhos vistos de cima
  for (const sx of [-1, 1]) {
    b.addVolume(sx * 0.21, 0.35, 0.265, 0.056, 0.036, 0.026, C_BOCHECHA, C_BOCHECHA, { nu: 5, nv: 3, rug: 0, varCor: 0 })
  }
  return b.construirGeo(T)
}

/** Par de olhos maiores com duplo brilho, desenhados para se lerem muito bem da câmera a 60°. */
function criarGeoOlhos(T) {
  const b = new BancoIlha()
  for (const sx of [-1, 1]) {
    b.addVolume(sx * 0.126, 0, 0, 0.094, 0.102, 0.048, C_OLHO_B, C_OLHO_B, { nu: 8, nv: 5, rug: 0, varCor: 0 })
    b.addVolume(sx * 0.122, 0.008, 0.034, 0.056, 0.062, 0.030, C_OLHO_P, C_OLHO_P, { nu: 7, nv: 4, rug: 0, varCor: 0 })
    b.addVolume(sx * 0.122 - 0.018, 0.028, 0.058, 0.021, 0.021, 0.012, C_BRILHO, C_BRILHO, { nu: 5, nv: 3, rug: 0, varCor: 0 })
    b.addVolume(sx * 0.122 + 0.016, -0.014, 0.056, 0.011, 0.011, 0.008, C_BRILHO, C_BRILHO, { nu: 4, nv: 3, rug: 0, varCor: 0 })
  }
  return b.construirGeo(T)
}

/** Broto simpático de duas folhinhas redondas no topo da cabeça da pedra (~90 tris). */
function criarGeoFolhinha(T) {
  const b = new BancoIlha()
  b.addTubo([[0, -0.02, 0], [0.01, 0.09, 0.01]], [0.020, 0.015], 4, () => C_FOLHA_A, { seg: 3, direto: true })
  b.addFolhaRedonda(0.01, 0.08, 0.01, 0.45, -0.45, 0.17, 0.10, 0.28, C_FOLHA_A, C_FOLHA_B, { nu: 2, nv: 4 })
  b.addFolhaRedonda(0.01, 0.08, 0.01, -2.55, -0.55, 0.14, 0.085, 0.25, C_FOLHA_A, C_FOLHA_B, { nu: 2, nv: 4 })
  return b.construirGeo(T)
}

/** Florzinha de 5 pétalas no topo da cabeça da pedra (tingida por instanceColor, ~140 tris). */
function criarGeoFlorTopo(T) {
  const b = new BancoIlha()
  b.addTubo([[0, -0.02, 0], [0, 0.08, 0]], [0.018, 0.014], 4, () => C_FOLHA_A, { seg: 3, direto: true })
  b.addVolume(0, 0.095, 0, 0.045, 0.032, 0.045, C_MIOLO, C_MIOLO, { nu: 6, nv: 3, rug: 0, varCor: 0 })
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2
    b.addVolume(cos(a) * 0.078, 0.09, -sin(a) * 0.078, 0.052, 0.026, 0.052, C_PETALA_N, C_PETALA_N, { nu: 5, nv: 3, rug: 0, varCor: 0 })
  }
  return b.construirGeo(T)
}

/** Pezinho redondo de pedrinha (base em y = 0). */
function criarGeoPe(T) {
  const b = new BancoIlha()
  b.addVolume(0, 0.055, 0.02, 0.082, 0.062, 0.115, C_PEDRA_E, C_PEDRA_M, { nu: 7, nv: 4, rug: 0.06, achataBase: 0.28 })
  return b.construirGeo(T)
}

/** Trio de estrelinhas girando em cima da cabeça quando a pedra está tonta. */
function criarGeoEstrelas(T) {
  const b = new BancoIlha()
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2
    b.addVolume(cos(a) * 0.26, sin(a * 2) * 0.04, -sin(a) * 0.26, 0.065, 0.065, 0.065, C_ESTRELA, C_BRILHO, { nu: 5, nv: 4, rug: 0.18, seed: i * 4 })
  }
  return b.construirGeo(T)
}

/** Coroa e anel de água do chape quando a pedra cai no rio (~180 tris). */
function criarGeoChape(T) {
  const b = new BancoIlha()
  b.addSuperficie(14, 2, (u, v) => {
    const a = u * PI * 2
    const r = 0.28 + v * 0.42
    const y = v > 0.25 && v < 0.75 ? 0.07 : 0.01
    return [cos(a) * r, y, -sin(a) * r]
  }, (_u, v) => mistCor(C_CHAPE_A, C_CHAPE_B, v > 0.25 && v < 0.75 ? 0.95 : 0.4))
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2
    b.addVolume(cos(a) * 0.40, 0.24 + (i % 2) * 0.12, -sin(a) * 0.40, 0.075, 0.11, 0.075, C_CHAPE_A, C_CHAPE_B, { nu: 5, nv: 4 })
  }
  return b.construirGeo(T)
}

/**
 * Cria o bando de pedras vivas em InstancedMesh (até `maximo`, 8 chamadas no total).
 * mostrar(lista, t, dt) atualiza posições, pulinhos, sono, tontura, queda com chape e encaixe fixo.
 */
export function criarPedras(T, cena, maximo = 12) {
  const cap = max(1, Math.floor(Number.isFinite(maximo) ? maximo : 12))
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'brinquedo-pedras'

  const matPedra = col.m(criarMatIlha(T, { roughness: 0.84 }))
  const matOlhos = col.m(criarMatIlha(T, { roughness: 0.20 }))
  const matFolha = col.m(criarMatIlha(T, { roughness: 0.82, side: T.DoubleSide }))
  const matFlor = col.m(criarMatIlha(T, { roughness: 0.72 }))
  const matEstrela = col.m(criarMatIlha(T, { roughness: 0.28, emissive: 0xffc83c, emissiveIntensity: 0.65 }))
  const matChape = col.m(criarMatIlha(T, {
    roughness: 0.18,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    side: T.DoubleSide,
    emissive: 0x70d4ec,
    emissiveIntensity: 0.25,
  }))

  const geoCorpo = col.g(criarGeoCorpo(T))
  const geoOlhos = col.g(criarGeoOlhos(T))
  const geoFolha = col.g(criarGeoFolhinha(T))
  const geoFlor = col.g(criarGeoFlorTopo(T))
  const geoPe = col.g(criarGeoPe(T))
  const geoEstrela = col.g(criarGeoEstrelas(T))
  const geoChape = col.g(criarGeoChape(T))

  const criarInst = (geo, mat, nome, sombra = true) => {
    const inst = new T.InstancedMesh(geo, mat, cap)
    inst.name = nome
    inst.castShadow = sombra
    inst.receiveShadow = sombra
    inst.frustumCulled = false
    inst.visible = false
    grupo.add(inst)
    return inst
  }

  const instCorpo = criarInst(geoCorpo, matPedra, 'pedras-corpo', true)
  const instOlhos = criarInst(geoOlhos, matOlhos, 'pedras-olhos', false)
  const instFolha = criarInst(geoFolha, matFolha, 'pedras-folha', true)
  const instFlor = criarInst(geoFlor, matFlor, 'pedras-flor', true)
  const instPeE = criarInst(geoPe, matPedra, 'pedras-pe-e', true)
  const instPeD = criarInst(geoPe, matPedra, 'pedras-pe-d', true)
  const instEstrelas = criarInst(geoEstrela, matEstrela, 'pedras-estrelas', false)
  const instChape = criarInst(geoChape, matChape, 'pedras-chape', false)

  // Variação individual determinística por pedra: tamanho 0,92..1,05, tom sutil e folhinha ou flor no topo!
  const rng = criarRng(9137)
  const escalaBase = new Float32Array(cap)
  const temFlor = new Uint8Array(cap) // 0 = folhinha, 1 = florzinha
  const rotTopo = new Float32Array(cap)
  const tonsPedra = [0xffffff, 0xf6eedf, 0xe8ece8, 0xf2e6da, 0xeae6f0, 0xf8f2e4]
  const tonsFlor = [0xffcf48, 0xf48894, 0x88c8f4, 0xd49ce8, 0xffa65c]
  const _cor = new T.Color()

  for (let i = 0; i < cap; i++) {
    escalaBase[i] = 0.92 + rng() * 0.13 // [0.92, 1.05]
    temFlor[i] = i % 2 === 1 ? 1 : 0
    rotTopo[i] = rng() * PI * 2
    _cor.setHex(tonsPedra[i % tonsPedra.length])
    instCorpo.setColorAt(i, _cor)
    instPeE.setColorAt(i, _cor)
    instPeD.setColorAt(i, _cor)
    _cor.setHex(tonsFlor[i % tonsFlor.length])
    instFlor.setColorAt(i, _cor)
  }
  if (instCorpo.instanceColor) instCorpo.instanceColor.needsUpdate = true
  if (instPeE.instanceColor) instPeE.instanceColor.needsUpdate = true
  if (instPeD.instanceColor) instPeD.instanceColor.needsUpdate = true
  if (instFlor.instanceColor) instFlor.instanceColor.needsUpdate = true

  if (cena?.add) cena.add(grupo)

  // Arrays planos de estado interno (zero alocações por quadro!)
  const modoCodAnt = new Uint8Array(cap)
  const yAnt = new Float32Array(cap)
  const giroQueda = new Float32Array(cap)
  const chapeIdade = new Float32Array(cap).fill(VIDA_CHAPE + 1)
  const chapeX = new Float32Array(cap)
  const chapeZ = new Float32Array(cap)

  const _m = new T.Matrix4()
  const _mCorpo = new T.Matrix4()
  const _mLoc = new T.Matrix4()
  const _p = new T.Vector3()
  const _q = new T.Quaternion()
  const _s = new T.Vector3()
  const _e = new T.Euler()
  const _zero = new T.Matrix4().makeScale(0, 0, 0)

  const codModo = (m) => (m === 'dorme' ? 1 : (m === 'segue' ? 2 : (m === 'tonta' ? 3 : (m === 'cai' ? 4 : (m === 'fixa' ? 5 : 1)))))

  function dispararChape(i, x, z) {
    chapeIdade[i] = 0
    chapeX[i] = x
    chapeZ[i] = z
  }

  function mostrar(lista = [], t = 0, dt = 0) {
    const tt = Number.isFinite(t) ? t : 0
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const arr = Array.isArray(lista) ? lista : []
    const n = min(cap, arr.length)

    let visCorpo = false
    let visFolha = false
    let visFlor = false
    let visEst = false
    let visChape = false

    for (let i = 0; i < cap; i++) {
      if (i >= n || !arr[i]) {
        instCorpo.setMatrixAt(i, _zero)
        instOlhos.setMatrixAt(i, _zero)
        instFolha.setMatrixAt(i, _zero)
        instFlor.setMatrixAt(i, _zero)
        instPeE.setMatrixAt(i, _zero)
        instPeD.setMatrixAt(i, _zero)
        instEstrelas.setMatrixAt(i, _zero)
        modoCodAnt[i] = 0
      } else {
        visCorpo = true
        const it = arr[i]
        const x = Number.isFinite(it.x) ? it.x : 0
        const y = Number.isFinite(it.y) ? it.y : 0
        const z = Number.isFinite(it.z) ? it.z : 0
        const rumo = Number.isFinite(it.rumo) ? it.rumo : 0
        const passo = lim(Number.isFinite(it.passo) ? it.passo : 0)
        const modo = it.modo || 'dorme'
        const cod = codModo(modo)
        const eb = escalaBase[i]

        if (cod === 4) {
          giroQueda[i] += d * 4.8
          if ((y <= AGUA + 0.18 && yAnt[i] > AGUA + 0.18) || (modoCodAnt[i] !== 4 && y <= AGUA + 0.25)) {
            dispararChape(i, x, z)
          }
        } else {
          if (modoCodAnt[i] === 4 && cod === 5) dispararChape(i, x, z)
          giroQueda[i] = 0
        }
        modoCodAnt[i] = cod
        yAnt[i] = y

        let dy = 0
        let rx = 0
        let rz = 0
        let sx = 1
        let sy = 1
        let sz = 1
        let olhoSy = 1
        let olhoRz = 0
        let peA = 0
        let peEsc = 1

        if (cod === 1) {
          const resp = sin(tt * 1.7 + i * 1.3)
          sx = 1.04 + resp * 0.03
          sy = 0.84 - resp * 0.03
          sz = 1.04 + resp * 0.03
          dy = -0.04
          olhoSy = 0.16
          peEsc = 0.2
        } else if (cod === 2) {
          const pulo = abs(sin(passo * PI))
          dy = pulo * 0.17
          rz = sin(passo * PI * 2) * 0.14
          rx = 0.06 + pulo * 0.05
          sy = 0.94 + pulo * 0.12
          sx = 1.03 - pulo * 0.06
          sz = sx
          const pisca = sin(tt * 1.4 + i * 2.1) > 0.96 ? 0.18 : 1.0
          olhoSy = pisca
          peA = sin(passo * PI * 2)
        } else if (cod === 3) {
          rx = sin(tt * 7.5 + i) * 0.22
          rz = cos(tt * 7.5 + i) * 0.24
          dy = abs(sin(tt * 5.0 + i)) * 0.05
          olhoSy = 1.15
          olhoRz = sin(tt * 9.0 + i) * 0.35
          peA = sin(tt * 8.0 + i) * 0.5
        } else if (cod === 4) {
          rx = giroQueda[i]
          rz = sin(tt * 9.0 + i) * 0.3
          sy = 1.12
          sx = 0.92
          sz = 0.92
          olhoSy = 1.25
          peA = sin(tt * 14.0 + i) * 0.8
        } else {
          sx = 1.14
          sy = 0.88
          sz = 1.14
          dy = -0.06
          olhoSy = 0.24
          peEsc = 0.0
        }

        // 1. Corpo (com escala individual eb em 0,92..1,05)
        _p.set(x, y + dy, z)
        _e.set(rx, rumo, rz, 'YXZ')
        _q.setFromEuler(_e)
        _s.set(sx * eb, sy * eb, sz * eb)
        _mCorpo.compose(_p, _q, _s)
        instCorpo.setMatrixAt(i, _mCorpo)

        // 2. Olhos mais altos na frente (+z) e inclinados para cima (-0,46 rad) para leitura a 60°!
        _p.set(0, 0.44, 0.252)
        _e.set(-0.46, 0, olhoRz, 'YXZ')
        _q.setFromEuler(_e)
        _s.set(1, olhoSy, 1)
        _mLoc.compose(_p, _q, _s)
        _m.multiplyMatrices(_mCorpo, _mLoc)
        instOlhos.setMatrixAt(i, _m)

        // 3. Folhinha ou florzinha no topo da cabeça balançando de leve
        const balTopo = sin(tt * 3.0 + i * 1.7 + passo * PI * 2) * 0.12
        _p.set(0, 0.56, -0.05)
        _e.set(balTopo, rotTopo[i], -balTopo * 0.7, 'YXZ')
        _q.setFromEuler(_e)
        _s.set(1, 1, 1)
        _mLoc.compose(_p, _q, _s)
        _m.multiplyMatrices(_mCorpo, _mLoc)
        if (temFlor[i]) {
          visFlor = true
          instFlor.setMatrixAt(i, _m)
          instFolha.setMatrixAt(i, _zero)
        } else {
          visFolha = true
          instFolha.setMatrixAt(i, _m)
          instFlor.setMatrixAt(i, _zero)
        }

        // 4 e 5. Pezinhos alternando no passo
        if (peEsc > 0.05) {
          const sr = sin(rumo), cr = cos(rumo)
          const dzE = peA * 0.11 * eb, dyE = max(0, peA) * 0.06 * eb
          const dzD = -peA * 0.11 * eb, dyD = max(0, -peA) * 0.06 * eb
          const escP = peEsc * eb

          _p.set(x + cr * 0.14 * eb + sr * dzE, y + dyE, z - sr * 0.14 * eb + cr * dzE)
          _e.set(-peA * 0.35, rumo, 0, 'YXZ')
          _q.setFromEuler(_e)
          _s.set(escP, escP, escP)
          _m.compose(_p, _q, _s)
          instPeE.setMatrixAt(i, _m)

          _p.set(x - cr * 0.14 * eb + sr * dzD, y + dyD, z + sr * 0.14 * eb + cr * dzD)
          _e.set(peA * 0.35, rumo, 0, 'YXZ')
          _q.setFromEuler(_e)
          _m.compose(_p, _q, _s)
          instPeD.setMatrixAt(i, _m)
        } else {
          instPeE.setMatrixAt(i, _zero)
          instPeD.setMatrixAt(i, _zero)
        }

        // 6. Estrelinhas de tontura rodando acima da cabeça
        if (cod === 3) {
          visEst = true
          _p.set(x, y + 0.78 * eb, z)
          _e.set(0.18, tt * 4.2 + i, 0)
          _q.setFromEuler(_e)
          _s.set(eb, eb, eb)
          _m.compose(_p, _q, _s)
          instEstrelas.setMatrixAt(i, _m)
        } else {
          instEstrelas.setMatrixAt(i, _zero)
        }
      }

      // 7. Chape de água ao cair no rio
      if (chapeIdade[i] < VIDA_CHAPE) {
        chapeIdade[i] += d
        const u = chapeIdade[i] / VIDA_CHAPE
        if (u < 1) {
          visChape = true
          const escH = 0.55 + u * 1.45
          const escV = sin(u * PI) * 1.25
          _p.set(chapeX[i], AGUA + 0.03, chapeZ[i])
          _e.set(0, i * 1.1 + u * 0.8, 0)
          _q.setFromEuler(_e)
          _s.set(escH, max(0.05, escV), escH)
          _m.compose(_p, _q, _s)
          instChape.setMatrixAt(i, _m)
        } else {
          instChape.setMatrixAt(i, _zero)
        }
      } else {
        instChape.setMatrixAt(i, _zero)
      }
    }

    instCorpo.visible = visCorpo
    instOlhos.visible = visCorpo
    instFolha.visible = visFolha
    instFlor.visible = visFlor
    instPeE.visible = visCorpo
    instPeD.visible = visCorpo
    instEstrelas.visible = visEst
    instChape.visible = visChape

    if (visCorpo) {
      instCorpo.instanceMatrix.needsUpdate = true
      instOlhos.instanceMatrix.needsUpdate = true
      instPeE.instanceMatrix.needsUpdate = true
      instPeD.instanceMatrix.needsUpdate = true
    }
    if (visFolha) instFolha.instanceMatrix.needsUpdate = true
    if (visFlor) instFlor.instanceMatrix.needsUpdate = true
    if (visEst) instEstrelas.instanceMatrix.needsUpdate = true
    if (visChape) instChape.instanceMatrix.needsUpdate = true
  }

  function liberar() {
    if (grupo.parent) grupo.parent.remove(grupo)
    col.desligar()
  }

  return { mostrar, liberar }
}
