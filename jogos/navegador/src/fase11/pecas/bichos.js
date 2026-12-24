// Bichos vivos da Fase 11 — Deserto dos Ecos (O Segredo das Oito Ilhas):
// prepararFeneco(T, m11), prepararCamelo(T, m11), prepararLagarto(T, m11), prepararFalcao(T, m11).
// Cada um devolve () => { grupo, atualizar(t, dt, estado) }, origem em y = 0, virado para +z.
// Corpos contínuos em SkinnedMesh (<= 4 malhas por bicho), mistura suave entre ações (~0,3 s),
// patas com joelho pela distância andada (v * dt), molas em cauda/orelhas, respiração e pestanejar.
import { hexLin, mistCor, lim, curva3, cap } from './base11.js'

const { sin, cos, max, min, abs, hypot, PI } = Math

const ACOES = ['dorme', 'acorda', 'olha', 'anda', 'corre', 'rola', 'brinca', 'cava', 'senta', 'espreguica', 'voa']
const IDX_ACAO = Object.fromEntries(ACOES.map((a, i) => [a, i]))

// === AJUDANTES DE MALHA CONTÍNUA SKINNED (ZERO COSTURAS, ZERO CAIXAS) ===

class BancoPele {
  constructor() {
    this.pos = []
    this.uv = []
    this.cor = []
    this.si = []
    this.sw = []
    this.idx = []
  }

  _v(x, y, z, u, v, c, b0, w0, b1 = 0, w1 = 0) {
    const soma = (w0 + w1) || 1
    this.pos.push(x, y, z)
    this.uv.push(u, v)
    this.cor.push(c[0], c[1], c[2])
    this.si.push(b0, b1, 0, 0)
    this.sw.push(w0 / soma, w1 / soma, 0, 0)
  }

  /** Loft contínuo elíptico ao longo de `linhaFn(t)` com pesos suaves de osso. */
  addLoft(n, m, linhaFn, raioFn, corFn, pesoFn, salienciaFn = null) {
    const base = this.pos.length / 3
    const passo = m + 1
    const P = []
    for (let i = 0; i <= n; i++) P.push(linhaFn(i / n))

    // Transporte paralelo simples para frame estável sem torção
    let tx0 = P[1].x - P[0].x, ty0 = P[1].y - P[0].y, tz0 = P[1].z - P[0].z
    const tm0 = hypot(tx0, ty0, tz0) || 1
    tx0 /= tm0; ty0 /= tm0; tz0 /= tm0
    let refX = abs(ty0) < 0.9 ? 0 : 1, refY = abs(ty0) < 0.9 ? 1 : 0, refZ = 0
    // lado = ref x tang
    let lx = refY * tz0 - refZ * ty0
    let ly = refZ * tx0 - refX * tz0
    let lz = refX * ty0 - refY * tx0
    const lm0 = hypot(lx, ly, lz) || 1
    lx /= lm0; ly /= lm0; lz /= lm0

    let comp = 0
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const p0 = P[max(0, i - 1)], p1 = P[min(n, i + 1)]
      let tx = p1.x - p0.x, ty = p1.y - p0.y, tz = p1.z - p0.z
      const tm = hypot(tx, ty, tz) || 1
      tx /= tm; ty /= tm; tz /= tm

      if (i > 0) {
        comp += hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y, P[i].z - P[i - 1].z)
        const dot = lx * tx + ly * ty + lz * tz
        lx -= tx * dot; ly -= ty * dot; lz -= tz * dot
        const lm = hypot(lx, ly, lz) || 1
        lx /= lm; ly /= lm; lz /= lm
      }
      // up = tang x lado
      const ux = ty * lz - tz * ly
      const uy = tz * lx - tx * lz
      const uz = tx * ly - ty * lx

      const rr = raioFn(t)
      const rx = Array.isArray(rr) ? rr[0] : rr
      const ry = Array.isArray(rr) ? rr[1] : rr
      const [b0, w0, b1 = 0, w1 = 0] = pesoFn(t)

      for (let j = 0; j <= m; j++) {
        const u = j / m
        const g = u * PI * 2
        const cg = cos(g), sg = sin(g)
        const sal = salienciaFn ? salienciaFn(t, g) : 0
        const dx = (rx + sal) * cg
        const dy = (ry + sal) * sg
        const vx = P[i].x + lx * dx + ux * dy
        const vy = P[i].y + ly * dx + uy * dy
        const vz = P[i].z + lz * dx + uz * dy
        const c = corFn(t, g, vy)
        this._v(vx, vy, vz, u * 2 * PI * max(0.02, rx), comp, c, b0, w0, b1, w1)
      }
    }

    for (let i = 0; i < n; i++) {
      const r0 = base + i * passo
      const r1 = base + (i + 1) * passo
      for (let j = 0; j < m; j++) {
        this.idx.push(r0 + j, r0 + j + 1, r1 + j + 1, r0 + j, r1 + j + 1, r1 + j)
      }
    }
  }

  /** Esfera/elipsoide orgânico com peso de osso (para orelhas, focinho, patas, corcova). */
  addElipsoide(cx, cy, cz, rx, ry, rz, corFn, peso, segU = 10, segV = 6, rug = 0.04, rotX = 0, rotY = 0, rotZ = 0) {
    const base = this.pos.length / 3
    const passo = segU + 1
    const [b0, w0, b1 = 0, w1 = 0] = peso
    const cxR = cos(rotX), sxR = sin(rotX), cyR = cos(rotY), syR = sin(rotY), czR = cos(rotZ), szR = sin(rotZ)

    for (let j = 0; j <= segV; j++) {
      const v = j / segV
      const phi = v * PI
      const sp = sin(phi), cp = cos(phi)
      for (let i = 0; i <= segU; i++) {
        const u = i / segU
        const th = u * PI * 2
        const mod = rug ? 1 + rug * sin(th * 3 + phi * 2) * sp : 1
        let x = cos(th) * sp * rx * mod
        let y = cp * ry * mod
        let z = -sin(th) * sp * rz * mod
        // Rz -> Rx -> Ry
        const x1 = x * czR - y * szR, y1 = x * szR + y * czR
        const y2 = y1 * cxR - z * sxR, z2 = y1 * sxR + z * cxR
        const x3 = x1 * cyR + z2 * syR, z3 = -x1 * syR + z2 * cyR
        const c = typeof corFn === 'function' ? corFn(u, v, y2) : corFn
        this._v(cx + x3, cy + y2, cz + z3, u * 2 * PI * rx, v * PI * ry, c, b0, w0, b1, w1)
      }
    }
    for (let j = 0; j < segV; j++) {
      const r0 = base + j * passo, r1 = base + (j + 1) * passo
      for (let i = 0; i < segU; i++) {
        this.idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
      }
    }
  }

  /** Asa ou folha com espessura (face superior e inferior) para o falcão e orelhas. */
  addSuperficieEspessa(nu, nv, fn, espFn, corFn, pesoFn) {
    const baseSup = this.pos.length / 3
    const passo = nu + 1
    for (let j = 0; j <= nv; j++) {
      const v = j / nv
      for (let i = 0; i <= nu; i++) {
        const u = i / nu
        const p = fn(u, v)
        const e = espFn(u, v)
        const [b0, w0, b1 = 0, w1 = 0] = pesoFn(u, v)
        this._v(p[0], p[1] + e, p[2], u, v, corFn(u, v, 1), b0, w0, b1, w1)
      }
    }
    const baseInf = this.pos.length / 3
    for (let j = 0; j <= nv; j++) {
      const v = j / nv
      for (let i = 0; i <= nu; i++) {
        const u = i / nu
        const p = fn(u, v)
        const e = espFn(u, v)
        const [b0, w0, b1 = 0, w1 = 0] = pesoFn(u, v)
        this._v(p[0], p[1] - e, p[2], u, v, corFn(u, v, -1), b0, w0, b1, w1)
      }
    }
    for (let j = 0; j < nv; j++) {
      const r0 = baseSup + j * passo, r1 = baseSup + (j + 1) * passo
      const q0 = baseInf + j * passo, q1 = baseInf + (j + 1) * passo
      for (let i = 0; i < nu; i++) {
        this.idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
        this.idx.push(q0 + i, q1 + i + 1, q1 + i, q0 + i, q0 + i + 1, q1 + i + 1)
      }
    }
  }

  construir(T) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.cor, 3))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4))
    const nV = this.pos.length / 3
    const ind = nV > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx)
    geo.setIndex(new T.BufferAttribute(ind, 1))
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }
}

/** Constrói malha simples (não-skinned) de olhos brilhantes + ponto de luz e pálpebras para anexar à cabeça. */
function criarOlhosEPalpebras(T, posEsq, posDir, raio, corPalp) {
  const bOlho = new BancoPele()
  const bPalp = new BancoPele()
  const COR_ESCURO = hexLin(0x161210)
  const COR_BRILHO = hexLin(0xffffff)
  for (const [x, y, z] of [posEsq, posDir]) {
    bOlho.addElipsoide(x, y, z, raio, raio * 1.05, raio * 0.85, () => COR_ESCURO, [0, 1], 9, 6, 0)
    // Reflexo suave de brilho vivo nos olhos
    bOlho.addElipsoide(x + (x > 0 ? -raio * 0.25 : raio * 0.25), y + raio * 0.34, z + raio * 0.65,
      raio * 0.32, raio * 0.32, raio * 0.25, () => COR_BRILHO, [0, 1], 6, 4, 0)
    // Pálpebra superior que cobre o olho ao pestanejar/dormir
    bPalp.addElipsoide(x, y + raio * 0.14, z + raio * 0.08, raio * 1.16, raio * 1.12, raio * 1.05, () => corPalp, [0, 1], 8, 5, 0)
  }
  const toSimple = (b) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(b.cor, 3))
    g.setIndex(b.idx)
    g.computeVertexNormals()
    return g
  }
  return { geoOlhos: toSimple(bOlho), geoPalp: toSimple(bPalp) }
}

function criarMatsBicho(T) {
  return {
    pelo: new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.0 }),
    escama: new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.60, metalness: 0.05 }),
    pena: new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.78, metalness: 0.0, side: T.DoubleSide }),
    olho: new T.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.08, metalness: 0.02, clearcoat: 1.0, clearcoatRoughness: 0.06 }),
    manta: new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.90, metalness: 0.0, side: T.DoubleSide }),
  }
}

/** Constrói esqueleto a partir de definições [{ nome, pai, x, y, z }] e liga à SkinnedMesh. */
function criarCorpoSkinned(T, geo, mat, defs, nome) {
  const ossos = defs.map((d) => {
    const b = new T.Bone()
    b.name = d.nome
    b.position.set(d.x, d.y, d.z)
    return b
  })
  for (let i = 0; i < defs.length; i++) {
    if (defs[i].pai >= 0) ossos[defs[i].pai].add(ossos[i])
  }
  ossos[0].updateMatrixWorld(true)
  const skel = new T.Skeleton(ossos)
  const malha = new T.SkinnedMesh(geo, mat)
  malha.name = nome
  malha.castShadow = true
  malha.receiveShadow = true
  malha.frustumCulled = false
  malha.add(ossos[0])
  malha.bind(skel)
  return { malha, ossos }
}

/** Misturador suave de pesos entre ações (~0,3 s, zero saltos e zero alocações). */
function criarMisturador(inicial = 'olha') {
  const pesos = new Float32Array(ACOES.length)
  pesos[IDX_ACAO[inicial] ?? 2] = 1
  return {
    pesos,
    atualizar(acao, dt) {
      const alvo = IDX_ACAO[acao] ?? 2
      const taxa = dt > 0 ? min(1, dt / 0.28) : 1
      let soma = 0
      for (let i = 0; i < pesos.length; i++) {
        const dest = i === alvo ? 1 : 0
        pesos[i] += (dest - pesos[i]) * taxa
        if (pesos[i] < 1e-4) pesos[i] = 0
        soma += pesos[i]
      }
      if (soma > 0) for (let i = 0; i < pesos.length; i++) pesos[i] /= soma
      return pesos
    },
  }
}

/** Mola amortecida simples (pré-alocada) para atraso natural de orelhas e cauda. */
function passoMola(m, alvo, dt, rigidez = 36, amort = 8.5) {
  const d = min(0.04, dt > 0 ? dt : 0.016)
  const a = (alvo - m.p) * rigidez - m.v * amort
  m.v += a * d
  m.p += m.v * d
  return m.p
}

/** Fator de pestanejar natural (0 = olho aberto, 1 = fechado) + fechamento ao dormir. */
function fatorPestanejar(t, fase, dormindo) {
  const cic = (t + fase) % 4.3
  const pisca = cic < 0.14 ? sin((cic / 0.14) * PI) : 0
  return max(pisca, dormindo)
}

// =========================================================================
// 1) FENECO — raposinha do deserto com orelhas enormes (~0,55 m, ~2,1k tris, 3 malhas)
// =========================================================================
export function prepararFeneco(T, _m11) {
  const mats = criarMatsBicho(T)
  const AREIA = hexLin(0xdeb982)
  const AREIA_DORSO = hexLin(0xc49356)
  const CREME = hexLin(0xf6ead2)
  const ROSA_ORELHA = hexLin(0xe8baa0)
  const PONTA = hexLin(0x6e4e34)
  const FOCINHO = hexLin(0x281e18)

  // Esqueleto (16 ossos): raiz em y = 0,25 m
  const DEFS = [
    { nome: 'raiz', pai: -1, x: 0, y: 0.25, z: -0.02 },       // 0
    { nome: 'peito', pai: 0, x: 0, y: 0.01, z: 0.13 },        // 1
    { nome: 'pescoco', pai: 1, x: 0, y: 0.05, z: 0.10 },      // 2
    { nome: 'cabeca', pai: 2, x: 0, y: 0.07, z: 0.06 },       // 3 (mundo: 0, 0.38, 0.27)
    { nome: 'orelhaE', pai: 3, x: 0.06, y: 0.07, z: -0.01 },  // 4
    { nome: 'orelhaD', pai: 3, x: -0.06, y: 0.07, z: -0.01 }, // 5
    { nome: 'cauda1', pai: 0, x: 0, y: 0.02, z: -0.15 },      // 6
    { nome: 'cauda2', pai: 6, x: 0, y: 0.02, z: -0.16 },      // 7
    { nome: 'coxaFE', pai: 1, x: 0.065, y: -0.03, z: 0.02 },  // 8 (mundo: 0.065, 0.23, 0.13)
    { nome: 'joelhoFE', pai: 8, x: 0, y: -0.11, z: 0.01 },    // 9
    { nome: 'coxaFD', pai: 1, x: -0.065, y: -0.03, z: 0.02 }, // 10
    { nome: 'joelhoFD', pai: 10, x: 0, y: -0.11, z: 0.01 },   // 11
    { nome: 'coxaTE', pai: 0, x: 0.068, y: -0.02, z: -0.11 }, // 12 (mundo: 0.068, 0.23, -0.13)
    { nome: 'joelhoTE', pai: 12, x: 0, y: -0.11, z: -0.02 },  // 13
    { nome: 'coxaTD', pai: 0, x: -0.068, y: -0.02, z: -0.11 },// 14
    { nome: 'joelhoTD', pai: 14, x: 0, y: -0.11, z: -0.02 },  // 15
  ]

  const b = new BancoPele()
  // Tronco contínuo + pescoço + cabeça + focinho delicado
  b.addLoft(16, 12,
    curva3(T, [0, 0.25, -0.19], [0, 0.26, -0.02], [0, 0.28, 0.13], [0, 0.36, 0.23], [0, 0.38, 0.30], [0, 0.35, 0.42]),
    (t) => {
      if (t < 0.55) return [cap(t, 0.105 + 0.012 * sin(t * PI * 2), 0.08, 0.05), cap(t, 0.098, 0.08, 0.05)]
      if (t < 0.72) return [0.072, 0.076]
      if (t < 0.86) return [0.092, 0.084]
      return [max(0.018, 0.082 * (1 - (t - 0.86) / 0.16)), max(0.016, 0.068 * (1 - (t - 0.86) / 0.16))]
    },
    (t, g) => (sin(g) < -0.25 ? CREME : mistCor(AREIA, AREIA_DORSO, max(0, sin(g)) * (0.45 + 0.25 * (1 - t)))),
    (t) => (t < 0.34 ? [0, 1 - t / 0.34, 1, t / 0.34] : (t < 0.58 ? [1, 1 - (t - 0.34) / 0.24, 2, (t - 0.34) / 0.24] : (t < 0.72 ? [2, 1 - (t - 0.58) / 0.14, 3, (t - 0.58) / 0.14] : [3, 1]))),
  )
  // Bochechas fofas + focinho preto delicado
  for (const sx of [-1, 1]) {
    b.addElipsoide(sx * 0.058, 0.36, 0.30, 0.048, 0.042, 0.055, () => CREME, [3, 1], 7, 5, 0.03)
  }
  b.addElipsoide(0, 0.352, 0.425, 0.020, 0.017, 0.018, () => FOCINHO, [3, 1], 7, 5, 0)

  // Orelhas ENORMES de feneco em loft 3D contínuo (atingem y ~ 0,57 m!) com interior rosado-creme
  for (const [sx, osso] of [[1, 4], [-1, 5]]) {
    b.addLoft(8, 10,
      curva3(T, [sx * 0.055, 0.43, 0.26], [sx * 0.105, 0.51, 0.25], [sx * 0.145, 0.585, 0.235]),
      (t) => [0.016 * (1 - t * 0.55), cap(t, 0.068 * (0.65 + 0.55 * sin(t * PI)), 0.08, 0.22)],
      (t, g) => (t > 0.84 ? PONTA : (cos(g) > 0.15 ? mistCor(ROSA_ORELHA, CREME, t * 0.35) : mistCor(AREIA, AREIA_DORSO, t * 0.55))),
      (t) => [3, max(0, 1 - t * 2.2), osso, min(1, t * 2.2)],
    )
  }

  // Cauda fofa e comprida com ponta escura
  b.addLoft(12, 10,
    curva3(T, [0, 0.27, -0.17], [0, 0.28, -0.33], [0, 0.24, -0.50]),
    (t) => [cap(t, 0.068 * (0.7 + 0.55 * sin(t * PI)), 0.1, 0.15), cap(t, 0.064 * (0.7 + 0.55 * sin(t * PI)), 0.1, 0.15)],
    (t, g) => (t > 0.76 ? PONTA : (sin(g) < -0.2 ? CREME : AREIA)),
    (t) => (t < 0.48 ? [6, 1 - t / 0.48, 7, t / 0.48] : [7, 1]),
  )

  // 4 patas esguias com joelho e patinha arredondada tocando exatamente y = 0
  const patas = [
    [0.065, 0.23, 0.13, 8, 9],
    [-0.065, 0.23, 0.13, 10, 11],
    [0.068, 0.23, -0.13, 12, 13],
    [-0.068, 0.23, -0.13, 14, 15],
  ]
  for (const [px, py, pz, bC, bJ] of patas) {
    const zJ = pz > 0 ? pz + 0.01 : pz - 0.02
    b.addLoft(8, 8,
      curva3(T, [px, py, pz], [px, py - 0.11, zJ], [px, 0.018, pz + 0.01]),
      (t) => [0.030 - t * 0.008, 0.032 - t * 0.008],
      (t) => mistCor(AREIA, CREME, t * 0.7),
      (t) => (t < 0.5 ? [bC, 1 - t, bJ, t] : [bC, max(0, 1 - t * 1.4), bJ, min(1, t * 1.4)]),
    )
    b.addElipsoide(px, 0.018, pz + 0.022, 0.026, 0.018, 0.036, () => CREME, [bJ, 1], 7, 4, 0.02)
  }

  const geoCorpo = b.construir(T)
  const { geoOlhos, geoPalp } = criarOlhosEPalpebras(T, [0.048, 0.018, 0.072], [-0.048, 0.018, 0.072], 0.021, AREIA)

  return function criarFeneco() {
    const grupo = new T.Group()
    grupo.name = 'bicho-feneco'
    const { malha, ossos } = criarCorpoSkinned(T, geoCorpo, mats.pelo, DEFS, 'feneco-corpo')
    const olhos = new T.Mesh(geoOlhos, mats.olho)
    olhos.name = 'feneco-olhos'
    const palp = new T.Mesh(geoPalp, mats.pelo)
    palp.name = 'feneco-palpebras'
    ossos[3].add(olhos, palp)
    grupo.add(malha)

    const mist = criarMisturador('olha')
    let fase = 0
    const mOrelhaE = { p: 0, v: 0 }, mOrelhaD = { p: 0, v: 0 }
    const mCaudaY = { p: 0, v: 0 }, mCaudaX = { p: 0, v: 0 }

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.05) : 0.016
      const acao = estado?.acao ?? 'olha'
      const vel = Number.isFinite(estado?.v) ? abs(estado.v) : 0
      const olha = lim(Number.isFinite(estado?.olha) ? estado.olha : 0, -1.0, 1.0)
      const w = mist.atualizar(acao, d)

      // Fase da passada pela distância real (v * dt) -> patas não deslizam!
      fase += (vel * d) / 0.56

      const wDorme = w[0], wAcorda = w[1], wAnda = w[3], wCorre = w[4]
      const wRola = w[5], wBrinca = w[6], wCava = w[7], wSenta = w[8], wEspreg = w[9]
      const wMove = lim(wAnda + wCorre)
      const resp = sin(tt * (1.4 + wMove * 1.8))

      // Raiz: altura, inclinação e rolamento de costas!
      const bobPasso = wMove * abs(sin(fase * PI * 2)) * (0.024 + wCorre * 0.032)
      const bobBrinca = wBrinca * abs(sin(tt * 7.2)) * 0.075
      const yBase = 0.25 + bobPasso + bobBrinca - wDorme * 0.14 - wSenta * 0.08 - wRola * 0.11 - wEspreg * 0.05
      ossos[0].position.y = yBase
      ossos[0].rotation.z = wRola * (PI - 0.12 + sin(tt * 5.2) * 0.28)
      ossos[0].rotation.x = -wSenta * 0.58 + wCava * 0.34 + wEspreg * 0.36 + wBrinca * 0.24 - wCorre * sin(fase * PI * 2) * 0.14
      ossos[0].rotation.y = wDorme * 0.42

      // Peito + respiração suave
      ossos[1].scale.set(1 + resp * 0.03, 1 + resp * (0.025 + wDorme * 0.045), 1)
      ossos[1].rotation.x = wSenta * 0.48 - wEspreg * 0.42 + wDorme * 0.18

      // Pescoço e cabeça com rastreamento de `olha`
      ossos[2].rotation.x = -wCava * 0.25 - wSenta * 0.15 + wDorme * 0.35 + wAcorda * -0.15
      ossos[2].rotation.y = olha * 0.45 + wDorme * 0.52
      ossos[3].rotation.y = olha * 0.55 + wBrinca * sin(tt * 5) * 0.22
      ossos[3].rotation.x = wCava * 0.35 + wDorme * 0.22 - wEspreg * 0.24
      ossos[3].rotation.z = olha * 0.16 + wBrinca * sin(tt * 3.2) * 0.18

      // Orelhas com mola amortecida
      const alvoOr = -wDorme * 0.52 - wCorre * 0.24 + wBrinca * 0.18 + sin(tt * 2.2) * 0.05
      const oE = passoMola(mOrelhaE, alvoOr + olha * 0.18, d, 42, 7.5)
      const oD = passoMola(mOrelhaD, alvoOr - olha * 0.18, d, 42, 7.5)
      ossos[4].rotation.z = -0.10 + oE
      ossos[5].rotation.z = 0.10 - oD
      ossos[4].rotation.x = wDorme * 0.35 + wCorre * 0.25
      ossos[5].rotation.x = wDorme * 0.35 + wCorre * 0.25

      // Cauda fofa com mola atrasada
      const abano = (wBrinca * 0.65 + wRola * 0.45 + wSenta * 0.22 + wAnda * 0.16) * sin(tt * (6.5 + wBrinca * 3.5))
      const cY = passoMola(mCaudaY, abano - olha * 0.35 + wDorme * 0.85, d, 28, 6.2)
      const cX = passoMola(mCaudaX, wBrinca * 0.45 + wEspreg * 0.55 - wSenta * 0.42 - wDorme * 0.35, d, 26, 6.5)
      ossos[6].rotation.set(cX, cY, 0)
      ossos[7].rotation.set(cX * 0.65 + 0.15, cY * 0.85, 0)

      // 4 patas com joelhos (passo sem deslizar, cavar rápido, rolar com patas no ar!)
      const offs = [0, 0.5, 0.75, 0.25]
      const galope = [0, 0.14, 0.54, 0.68]
      const bCoxas = [8, 10, 12, 14]
      const bJoelhos = [9, 11, 13, 15]
      for (let i = 0; i < 4; i++) {
        const frente = i < 2
        const ph = (fase + offs[i] * (1 - wCorre) + galope[i] * wCorre) * PI * 2
        const bal = sin(ph) * (0.48 * wAnda + 0.82 * wCorre)
        const lev = max(0, cos(ph)) * (0.65 * wAnda + 1.05 * wCorre)

        let rxC = bal
        let rxJ = frente ? -lev : lev * 0.85

        // Rolar de costas: patas chutando alegres no ar!
        if (wRola > 0.01) {
          const chute = sin(tt * 9.5 + i * 1.55) * 0.52
          rxC += wRola * (-0.55 + chute)
          rxJ += wRola * (frente ? -0.75 : 0.75)
        }
        // Cavar: patas da frente alternando rápido!
        if (wCava > 0.01 && frente) {
          const cav = sin(tt * 14 + i * PI)
          rxC += wCava * (-0.45 + cav * 0.65)
          rxJ += wCava * (-0.55 - max(0, cav) * 0.65)
        }
        // Sentar, dormir e espreguiçar
        if (wSenta > 0.01) {
          rxC += wSenta * (frente ? 0.38 : -1.05)
          rxJ += wSenta * (frente ? 0.05 : 1.35)
        }
        if (wDorme > 0.01) {
          rxC += wDorme * (frente ? -1.15 : -1.25)
          rxJ += wDorme * (frente ? -1.15 : 1.35)
        }
        if (wEspreg > 0.01) {
          rxC += wEspreg * (frente ? -0.82 : 0.22)
          rxJ += wEspreg * (frente ? 0.12 : 0.10)
        }
        ossos[bCoxas[i]].rotation.x = rxC
        ossos[bJoelhos[i]].rotation.x = rxJ
      }

      // Pestanejar natural + olhos fechados ao dormir
      const pest = fatorPestanejar(tt, 0.7, wDorme * 0.96)
      palp.scale.set(1, max(0.06, pest), 1)
      palp.visible = pest > 0.08
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

// =========================================================================
// 2) CAMELO — manso (~2,2 m), manta e pompons originais (~3,3k tris, 4 malhas)
// =========================================================================
export function prepararCamelo(T, _m11) {
  const mats = criarMatsBicho(T)
  const AREIA = hexLin(0xd2a468)
  const AREIA_ESC = hexLin(0xa67842)
  const CREME = hexLin(0xecd8b0)
  const CASCO = hexLin(0x4a3828)
  const MANTA_A = hexLin(0xa8463c)
  const MANTA_B = hexLin(0x3f6f96)
  const MANTA_OURO = hexLin(0xe8b64a)

  const DEFS = [
    { nome: 'raiz', pai: -1, x: 0, y: 1.24, z: -0.05 },       // 0
    { nome: 'peito', pai: 0, x: 0, y: 0.04, z: 0.45 },        // 1
    { nome: 'pesc1', pai: 1, x: 0, y: 0.06, z: 0.36 },        // 2
    { nome: 'pesc2', pai: 2, x: 0, y: 0.56, z: 0.28 },        // 3
    { nome: 'cabeca', pai: 3, x: 0, y: 0.24, z: 0.12 },       // 4 (mundo: 0, 2.14, 1.16)
    { nome: 'queixo', pai: 4, x: 0, y: -0.08, z: 0.14 },      // 5 (para ruminar!)
    { nome: 'cauda', pai: 0, x: 0, y: 0.06, z: -0.68 },       // 6
    { nome: 'coxaFE', pai: 1, x: 0.26, y: -0.14, z: 0.14 },   // 7 (mundo: 0.26, 1.14, 0.54)
    { nome: 'joelhoFE', pai: 7, x: 0, y: -0.56, z: 0.02 },    // 8
    { nome: 'coxaFD', pai: 1, x: -0.26, y: -0.14, z: 0.14 },  // 9
    { nome: 'joelhoFD', pai: 9, x: 0, y: -0.56, z: 0.02 },    // 10
    { nome: 'coxaTE', pai: 0, x: 0.27, y: -0.10, z: -0.56 },  // 11 (mundo: 0.27, 1.14, -0.61)
    { nome: 'joelhoTE', pai: 11, x: 0, y: -0.56, z: -0.04 },  // 12
    { nome: 'coxaTD', pai: 0, x: -0.27, y: -0.10, z: -0.56 }, // 13
    { nome: 'joelhoTD', pai: 13, x: 0, y: -0.56, z: -0.04 },  // 14
  ]

  const b = new BancoPele()
  // Corpo + pescoço em S clássico de camelo + cabeça suave
  b.addLoft(22, 14,
    curva3(T, [0, 1.24, -0.78], [0, 1.32, -0.08], [0, 1.30, 0.52], [0, 1.36, 0.88], [0, 1.88, 1.06], [0, 2.14, 1.18], [0, 2.08, 1.56]),
    (t) => {
      if (t < 0.45) return [cap(t, 0.46 + 0.06 * sin(t * PI * 2), 0.10, 0.05), cap(t, 0.44 + 0.05 * sin(t * PI * 2), 0.10, 0.05)]
      if (t < 0.72) return [0.18 + (0.72 - t) * 0.35, 0.21 + (0.72 - t) * 0.30]
      if (t < 0.86) return [0.17, 0.19]
      return [0.13 - (t - 0.86) * 0.25, 0.14 - (t - 0.86) * 0.22]
    },
    (t, g) => (sin(g) < -0.30 ? CREME : mistCor(AREIA, AREIA_ESC, max(0, sin(g)) * 0.45)),
    (t) => (t < 0.26 ? [0, 1 - t / 0.26, 1, t / 0.26]
      : (t < 0.48 ? [1, 1 - (t - 0.26) / 0.22, 2, (t - 0.26) / 0.22]
        : (t < 0.70 ? [2, 1 - (t - 0.48) / 0.22, 3, (t - 0.48) / 0.22]
          : (t < 0.82 ? [3, 1 - (t - 0.70) / 0.12, 4, (t - 0.70) / 0.12] : [4, 1])))),
  )
  // Corcova redonda acolhedora no dorso (topo y ~ 2,02 m)
  b.addElipsoide(0, 1.66, 0.02, 0.36, 0.38, 0.44, (_u, v) => mistCor(AREIA_ESC, AREIA, v), [0, 0.55, 1, 0.45], 12, 8, 0.05)
  // Queixo/lábio inferior articulado para ruminar + orelhinhas redondas
  b.addElipsoide(0, 1.98, 1.44, 0.10, 0.075, 0.16, () => CREME, [5, 1], 8, 5, 0.03)
  for (const sx of [-1, 1]) {
    b.addElipsoide(sx * 0.14, 2.26, 1.12, 0.045, 0.068, 0.036, () => AREIA_ESC, [4, 1], 6, 4, 0.04, 0, 0, -sx * 0.35)
  }
  // Cauda com tufo
  b.addLoft(8, 7,
    curva3(T, [0, 1.30, -0.74], [0, 1.02, -0.84], [0, 0.68, -0.80]),
    (t) => [0.045 * (1 - t * 0.3) + (t > 0.75 ? 0.035 : 0), 0.045 * (1 - t * 0.3) + (t > 0.75 ? 0.035 : 0)],
    (t) => (t > 0.72 ? AREIA_ESC : AREIA),
    () => [6, 1],
  )
  // 4 pernas compridas de deserto com joelhos e patas largas almofadadas em y = 0
  const patas = [
    [0.26, 1.14, 0.54, 7, 8],
    [-0.26, 1.14, 0.54, 9, 10],
    [0.27, 1.14, -0.61, 11, 12],
    [-0.27, 1.14, -0.61, 13, 14],
  ]
  for (const [px, py, pz, bC, bJ] of patas) {
    const zJ = pz > 0 ? pz + 0.02 : pz - 0.04
    b.addLoft(10, 8,
      curva3(T, [px, py, pz], [px, py - 0.56, zJ], [px, 0.06, pz + 0.02]),
      (t) => [0.115 - t * 0.045 + (abs(t - 0.5) < 0.1 ? 0.022 : 0), 0.12 - t * 0.045 + (abs(t - 0.5) < 0.1 ? 0.022 : 0)],
      (t) => mistCor(AREIA, CREME, t * 0.55),
      (t) => (t < 0.5 ? [bC, 1 - t, bJ, t] : [bC, max(0, 1 - t * 1.4), bJ, min(1, t * 1.4)]),
    )
    b.addElipsoide(px, 0.055, pz + 0.04, 0.11, 0.055, 0.14, () => CASCO, [bJ, 1], 8, 5, 0.03)
  }
  const geoCorpo = b.construir(T)

  // Manta tecida original sobre a corcova + 10 pompons coloridos na barra (anexada ao osso raiz!)
  const bManta = new BancoPele()
  bManta.addSuperficieEspessa(10, 10, (u, v) => {
    const x = (u - 0.5) * 1.18
    const z = (v - 0.5) * 1.04
    const rx = (u - 0.5) * 2, rz = (v - 0.5) * 2
    const cupula = max(0, 1 - (rx * rx * 0.72 + rz * rz * 0.65))
    const y = 0.04 + cupula * 0.78 - (1 - cupula) * 0.18
    return [x, y, z + 0.06]
  }, () => 0.018, (u, v) => {
    if (u < 0.14 || u > 0.86 || v < 0.14 || v > 0.86) return MANTA_OURO
    return (Math.floor(u * 8) + Math.floor(v * 6)) % 2 === 0 ? MANTA_A : MANTA_B
  }, () => [0, 1])
  for (let i = 0; i < 5; i++) {
    const lz = -0.36 + i * 0.21
    const corP = i % 3 === 0 ? MANTA_OURO : (i % 3 === 1 ? MANTA_A : MANTA_B)
    for (const sx of [-0.57, 0.57]) {
      bManta.addElipsoide(sx, -0.15, lz + 0.06, 0.052, 0.056, 0.052, () => corP, [0, 1], 6, 4, 0.12)
    }
  }
  const geoManta = new T.BufferGeometry()
  geoManta.setAttribute('position', new T.Float32BufferAttribute(bManta.pos, 3))
  geoManta.setAttribute('color', new T.Float32BufferAttribute(bManta.cor, 3))
  geoManta.setIndex(bManta.idx)
  geoManta.computeVertexNormals()

  const { geoOlhos, geoPalp } = criarOlhosEPalpebras(T, [0.145, 0.04, 0.12], [-0.145, 0.04, 0.12], 0.042, AREIA)

  return function criarCamelo() {
    const grupo = new T.Group()
    grupo.name = 'bicho-camelo'
    const { malha, ossos } = criarCorpoSkinned(T, geoCorpo, mats.pelo, DEFS, 'camelo-corpo')
    const manta = new T.Mesh(geoManta, mats.manta)
    manta.name = 'camelo-manta'
    manta.castShadow = true
    ossos[0].add(manta)
    const olhos = new T.Mesh(geoOlhos, mats.olho)
    const palp = new T.Mesh(geoPalp, mats.pelo)
    ossos[4].add(olhos, palp)
    grupo.add(malha)

    const mist = criarMisturador('olha')
    let fase = 0
    const mCauda = { p: 0, v: 0 }

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.05) : 0.016
      const acao = estado?.acao ?? 'olha'
      const vel = Number.isFinite(estado?.v) ? abs(estado.v) : 0
      const olha = lim(Number.isFinite(estado?.olha) ? estado.olha : 0, -0.9, 0.9)
      const w = mist.atualizar(acao, d)
      fase += (vel * d) / 1.85

      const wDorme = w[0], wAcorda = w[1], wOlha = w[2], wAnda = w[3], wCorre = w[4], wSenta = w[8], wEspreg = w[9]
      const wMove = lim(wAnda + wCorre)
      const wDeitado = lim(wDorme + wSenta)
      const resp = sin(tt * 1.1)

      ossos[0].position.y = 1.24 - wDeitado * 0.72 + wMove * abs(sin(fase * PI * 2)) * 0.065 + resp * 0.015
      ossos[0].rotation.z = wMove * sin(fase * PI * 2) * 0.045
      ossos[1].scale.set(1 + resp * 0.02, 1 + resp * (0.02 + wDorme * 0.03), 1)
      manta.rotation.z = -ossos[0].rotation.z * 0.6 + sin(tt * 2.1) * 0.015 * wMove

      // Pescoço manso + ruminar rítmico no queixo quando parado ou sentado!
      ossos[2].rotation.x = wDorme * 0.42 - wEspreg * 0.25 + wMove * sin(fase * PI * 2) * 0.08
      ossos[2].rotation.y = olha * 0.45
      ossos[3].rotation.x = -wDorme * 0.22 - wEspreg * 0.18
      ossos[4].rotation.y = olha * 0.55
      ossos[4].rotation.x = wDorme * 0.32 + sin(tt * 0.9) * 0.04
      const rumina = lim(wOlha + wSenta) * sin(tt * 4.2)
      ossos[5].rotation.x = max(0, rumina) * 0.16
      ossos[5].rotation.y = cos(tt * 4.2) * 0.12 * lim(wOlha + wSenta)

      // Cauda com mola suave espantando mosquinhas
      ossos[6].rotation.z = passoMola(mCauda, sin(tt * 2.4) * 0.28 + wMove * sin(fase * PI * 2) * 0.20, d, 22, 5.5)

      // Passo lateral clássico de camelo (andadura) + joelhos dobrando ao sentar/dormir
      const offs = [0, 0.5, 0.12, 0.62]
      const bCoxas = [7, 9, 11, 13], bJoelhos = [8, 10, 12, 14]
      for (let i = 0; i < 4; i++) {
        const frente = i < 2
        const ph = (fase + offs[i]) * PI * 2
        const bal = sin(ph) * (0.42 * wAnda + 0.62 * wCorre)
        const lev = max(0, cos(ph)) * (0.58 * wAnda + 0.85 * wCorre)
        ossos[bCoxas[i]].rotation.x = bal + wDeitado * (frente ? -1.18 : 1.12) - wAcorda * 0.28
        ossos[bJoelhos[i]].rotation.x = (frente ? -lev : lev) + wDeitado * (frente ? 2.15 : -2.05)
      }

      const pest = fatorPestanejar(tt, 1.9, wDorme * 0.95 + wSenta * 0.28)
      palp.scale.set(1, max(0.06, pest), 1)
      palp.visible = pest > 0.08
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

// =========================================================================
// 3) LAGARTO — ágil do deserto (~0,52 m, ~1,2k tris, 3 malhas)
// =========================================================================
export function prepararLagarto(T, _m11) {
  const mats = criarMatsBicho(T)
  const VERDE_A = hexLin(0x7c8e46)
  const AREIA_L = hexLin(0xc48e4c)
  const BARRIGA = hexLin(0xe8dab4)

  const DEFS = [
    { nome: 'raiz', pai: -1, x: 0, y: 0.055, z: -0.02 },      // 0
    { nome: 'peito', pai: 0, x: 0, y: 0.005, z: 0.09 },       // 1
    { nome: 'cabeca', pai: 1, x: 0, y: 0.015, z: 0.08 },      // 2 (mundo: 0, 0.075, 0.15)
    { nome: 'cauda1', pai: 0, x: 0, y: -0.005, z: -0.10 },    // 3
    { nome: 'cauda2', pai: 3, x: 0, y: -0.01, z: -0.12 },     // 4
    { nome: 'coxaFE', pai: 1, x: 0.042, y: -0.01, z: 0.03 },  // 5
    { nome: 'joelhoFE', pai: 5, x: 0.045, y: -0.01, z: 0.01 },// 6
    { nome: 'coxaFD', pai: 1, x: -0.042, y: -0.01, z: 0.03 }, // 7
    { nome: 'joelhoFD', pai: 7, x: -0.045, y: -0.01, z: 0.01 },// 8
    { nome: 'coxaTE', pai: 0, x: 0.045, y: -0.01, z: -0.07 }, // 9
    { nome: 'joelhoTE', pai: 9, x: 0.050, y: -0.01, z: -0.01 },// 10
    { nome: 'coxaTD', pai: 0, x: -0.045, y: -0.01, z: -0.07 },// 11
    { nome: 'joelhoTD', pai: 11, x: -0.050, y: -0.01, z: -0.01 },// 12
  ]

  const b = new BancoPele()
  // Corpo contínuo da ponta da cauda (-0,30 m) até o focinho (+0,24 m) -> ~0,54 m
  b.addLoft(20, 10,
    curva3(T, [0, 0.018, -0.31], [0, 0.038, -0.17], [0, 0.056, -0.02], [0, 0.064, 0.11], [0, 0.082, 0.17], [0, 0.068, 0.24]),
    (t) => {
      if (t < 0.42) return [0.008 + t * 0.075, 0.007 + t * 0.055]
      if (t < 0.78) return [0.048 * (0.85 + 0.25 * sin((t - 0.42) * PI / 0.36)), 0.036]
      return [max(0.010, 0.044 * (1 - (t - 0.78) / 0.24)), max(0.009, 0.032 * (1 - (t - 0.78) / 0.24))]
    },
    (t, g) => (sin(g) < -0.25 ? BARRIGA : mistCor(VERDE_A, AREIA_L, sin(t * PI * 7) * 0.35 + 0.45)),
    (t) => (t < 0.22 ? [4, 1] : (t < 0.44 ? [4, 1 - (t - 0.22) / 0.22, 3, (t - 0.22) / 0.22]
      : (t < 0.62 ? [0, 1] : (t < 0.80 ? [1, 1] : [2, 1])))),
  )

  // 4 patinhas abertas com joelho lateral tocando y = 0
  const patas = [
    [1, 0.042, 0.05, 0.10, 5, 6],
    [-1, -0.042, 0.05, 0.10, 7, 8],
    [1, 0.045, 0.045, -0.09, 9, 10],
    [-1, -0.045, 0.045, -0.09, 11, 12],
  ]
  for (const [sx, px, py, pz, bC, bJ] of patas) {
    b.addLoft(6, 6,
      curva3(T, [px, py, pz], [px + sx * 0.046, py - 0.008, pz + 0.01], [px + sx * 0.055, 0.008, pz + 0.025]),
      (t) => [0.014 - t * 0.004, 0.013 - t * 0.004],
      () => AREIA_L,
      (t) => (t < 0.5 ? [bC, 1, bJ, 0] : [bC, 0, bJ, 1]),
    )
    b.addElipsoide(px + sx * 0.058, 0.008, pz + 0.032, 0.016, 0.008, 0.022, () => VERDE_A, [bJ, 1], 6, 4, 0.05)
  }

  const geoCorpo = b.construir(T)
  const { geoOlhos, geoPalp } = criarOlhosEPalpebras(T, [0.028, 0.015, 0.035], [-0.028, 0.015, 0.035], 0.011, VERDE_A)

  return function criarLagarto() {
    const grupo = new T.Group()
    grupo.name = 'bicho-lagarto'
    const { malha, ossos } = criarCorpoSkinned(T, geoCorpo, mats.escama, DEFS, 'lagarto-corpo')
    const olhos = new T.Mesh(geoOlhos, mats.olho)
    const palp = new T.Mesh(geoPalp, mats.escama)
    ossos[2].add(olhos, palp)
    grupo.add(malha)

    const mist = criarMisturador('olha')
    let fase = 0
    const mC1 = { p: 0, v: 0 }, mC2 = { p: 0, v: 0 }

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.05) : 0.016
      const acao = estado?.acao ?? 'olha'
      const vel = Number.isFinite(estado?.v) ? abs(estado.v) : 0
      const olha = lim(Number.isFinite(estado?.olha) ? estado.olha : 0, -0.9, 0.9)
      const w = mist.atualizar(acao, d)
      fase += (vel * d) / 0.34

      const wDorme = w[0], wOlha = w[2], wAnda = w[3], wCorre = w[4], wEspreg = w[9]
      const wMove = lim(wAnda + wCorre)
      const sOnda = sin(fase * PI * 2) * (0.18 * wAnda + 0.32 * wCorre)

      ossos[0].position.y = 0.055 - wDorme * 0.022 + wEspreg * 0.025 + wOlha * max(0, sin(tt * 3.8)) * 0.008
      ossos[0].rotation.y = sOnda * 0.55
      ossos[1].rotation.y = -sOnda * 0.85
      ossos[1].rotation.x = -wEspreg * 0.25 + wDorme * 0.12
      ossos[2].rotation.y = olha * 0.85 + sOnda * 0.45
      ossos[2].rotation.x = -wOlha * 0.12 + wDorme * 0.14

      // Cauda sinuosa atrasada com molas
      const c1 = passoMola(mC1, -sOnda * 1.15, d, 38, 7.2)
      const c2 = passoMola(mC2, c1 * 0.95, d, 32, 6.8)
      ossos[3].rotation.y = c1
      ossos[4].rotation.y = c2

      // Patas laterais em movimento alternado rápido
      const offs = [0, 0.5, 0.5, 0]
      const bCoxas = [5, 7, 9, 11], bJoelhos = [6, 8, 10, 12]
      for (let i = 0; i < 4; i++) {
        const sx = i % 2 === 0 ? 1 : -1
        const ph = (fase + offs[i]) * PI * 2
        ossos[bCoxas[i]].rotation.y = sin(ph) * (0.48 * wAnda + 0.78 * wCorre)
        ossos[bJoelhos[i]].rotation.z = sx * max(0, cos(ph)) * 0.52 * wMove
      }

      const pest = fatorPestanejar(tt, 2.7, wDorme * 0.95)
      palp.scale.set(1, max(0.06, pest), 1)
      palp.visible = pest > 0.08
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

// =========================================================================
// 4) FALCÃO — envergadura ~1,04 m (~1,35k tris, 3 malhas)
// =========================================================================
export function prepararFalcao(T, _m11) {
  const mats = criarMatsBicho(T)
  const PENA_A = hexLin(0x9a6034)
  const PENA_ESC = hexLin(0x423026)
  const PEITO = hexLin(0xecdcb8)
  const BICO = hexLin(0xe0a238)

  const DEFS = [
    { nome: 'raiz', pai: -1, x: 0, y: 0.22, z: 0 },          // 0
    { nome: 'cabeca', pai: 0, x: 0, y: 0.11, z: 0.13 },      // 1 (mundo: 0, 0.33, 0.13)
    { nome: 'cauda', pai: 0, x: 0, y: -0.02, z: -0.16 },     // 2
    { nome: 'asaE1', pai: 0, x: 0.075, y: 0.03, z: 0.04 },   // 3
    { nome: 'asaE2', pai: 3, x: 0.24, y: 0, z: -0.02 },      // 4
    { nome: 'asaD1', pai: 0, x: -0.075, y: 0.03, z: 0.04 },  // 5
    { nome: 'asaD2', pai: 5, x: -0.24, y: 0, z: -0.02 },     // 6
    { nome: 'pernaE', pai: 0, x: 0.045, y: -0.07, z: -0.01 },// 7
    { nome: 'pernaD', pai: 0, x: -0.045, y: -0.07, z: -0.01 },// 8
  ]

  const b = new BancoPele()
  // Corpo aerodinâmico + cabeça + bico curvo
  b.addLoft(14, 10,
    curva3(T, [0, 0.20, -0.17], [0, 0.22, 0.0], [0, 0.26, 0.11], [0, 0.33, 0.14], [0, 0.32, 0.22]),
    (t) => (t < 0.65 ? [cap(t, 0.088, 0.14, 0.08), cap(t, 0.082, 0.14, 0.08)] : [max(0.014, 0.062 * (1 - (t - 0.65) / 0.38)), max(0.014, 0.056 * (1 - (t - 0.65) / 0.38))]),
    (t, g) => (sin(g) < -0.15 ? PEITO : mistCor(PENA_A, PENA_ESC, max(0, sin(g)) * 0.45)),
    (t) => (t < 0.58 ? [0, 1] : [0, max(0, 1 - (t - 0.58) / 0.20), 1, min(1, (t - 0.58) / 0.20)]),
  )
  b.addLoft(5, 6, curva3(T, [0, 0.325, 0.195], [0, 0.32, 0.245], [0, 0.295, 0.265]),
    (t) => [0.024 * (1 - t * 0.78), 0.024 * (1 - t * 0.78)], () => BICO, () => [1, 1])

  // Cauda em leque
  b.addSuperficieEspessa(4, 5, (u, v) => [(u - 0.5) * (0.07 + v * 0.12), 0.20 - v * 0.02, -0.16 - v * 0.22],
    () => 0.006, (_u, v) => (v > 0.7 ? PENA_ESC : PENA_A), () => [2, 1])

  // Duas asas articuladas (envergadura total ~1,04 m: cada asa 0,075 -> 0,52 m!)
  for (const [sx, b1, b2] of [[1, 3, 4], [-1, 5, 6]]) {
    b.addSuperficieEspessa(8, 5, (u, v) => {
      const span = 0.075 + u * 0.45
      const corda = 0.18 * (1 - u * 0.42) * sin((0.15 + v * 0.85) * PI)
      const arco = sin(u * PI * 0.85) * 0.028
      return [sx * span, 0.25 + arco, 0.09 - v * corda - u * 0.07]
    }, (u, v) => 0.011 * (1 - u * 0.65) * sin(v * PI),
    (u, v, face) => (u > 0.68 || v > 0.75 ? PENA_ESC : (face > 0 ? PENA_A : PEITO)),
    (u) => (u < 0.48 ? [b1, 1 - u / 0.48, b2, u / 0.48] : [b2, 1]))
  }

  // Duas pernas com garras tocando exatamente y = 0
  for (const [sx, bP] of [[1, 7], [-1, 8]]) {
    const px = sx * 0.045
    b.addLoft(5, 6, curva3(T, [px, 0.15, -0.01], [px, 0.07, -0.02], [px, 0.015, 0.01]),
      (t) => [0.020 - t * 0.008, 0.020 - t * 0.008], (t) => (t < 0.4 ? PEITO : BICO), () => [bP, 1])
    b.addElipsoide(px, 0.014, 0.026, 0.024, 0.012, 0.034, () => BICO, [bP, 1], 6, 4, 0.05)
  }

  const geoCorpo = b.construir(T)
  const { geoOlhos, geoPalp } = criarOlhosEPalpebras(T, [0.036, 0.014, 0.042], [-0.036, 0.014, 0.042], 0.014, PENA_A)

  return function criarFalcao() {
    const grupo = new T.Group()
    grupo.name = 'bicho-falcao'
    const { malha, ossos } = criarCorpoSkinned(T, geoCorpo, mats.pena, DEFS, 'falcao-corpo')
    const olhos = new T.Mesh(geoOlhos, mats.olho)
    const palp = new T.Mesh(geoPalp, mats.pena)
    ossos[1].add(olhos, palp)
    grupo.add(malha)

    const mist = criarMisturador('olha')
    const mPonta = { p: 0, v: 0 }

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.05) : 0.016
      const acao = estado?.acao ?? 'olha'
      const olha = lim(Number.isFinite(estado?.olha) ? estado.olha : 0, -1.0, 1.0)
      const w = mist.atualizar(acao, d)

      const wDorme = w[0], wEspreg = w[9], wVoa = w[10]
      const wPousado = 1 - wVoa
      const resp = sin(tt * 1.5)

      // Postura: ereto quando pousado, horizontal e planando/batendo quando em 'voa'
      ossos[0].position.y = 0.22 - wDorme * 0.03 + wVoa * sin(tt * 5.2) * 0.04
      ossos[0].rotation.x = -0.34 * wPousado + wVoa * 0.06
      ossos[0].rotation.z = wVoa * (-olha * 0.38 + sin(tt * 0.9) * 0.12)

      // Cabeça alerta com giro firme
      ossos[1].rotation.y = olha * 0.85
      ossos[1].rotation.x = 0.30 * wPousado + wDorme * 0.22 + resp * 0.03

      // Cauda estabilizadora
      ossos[2].rotation.x = wVoa * (0.08 + sin(tt * 2.1) * 0.06) + wEspreg * -0.25

      // Asas: alterna batidas fortes e planeio suave no voo; dobradas junto ao corpo quando pousado!
      const batida = sin(tt * 6.8) * (sin(tt * 0.7) > 0.15 ? 0.52 : 0.08)
      const pontaFlex = passoMola(mPonta, -batida * 0.65, d, 36, 6.5)

      const dobraY = wPousado * 1.18 - wEspreg * 0.85
      const dobraZ = wPousado * -0.92 + wEspreg * 0.65
      ossos[3].rotation.set(0, -dobraY, wVoa * batida + dobraZ)
      ossos[4].rotation.set(0, -wPousado * 0.35, wVoa * pontaFlex - wPousado * 0.28)
      ossos[5].rotation.set(0, dobraY, -wVoa * batida - dobraZ)
      ossos[6].rotation.set(0, wPousado * 0.35, -wVoa * pontaFlex + wPousado * 0.28)

      // Pernas recolhidas para trás durante o voo, firmes no chão quando pousado
      ossos[7].rotation.x = wVoa * -1.15 + 0.34 * wPousado
      ossos[8].rotation.x = wVoa * -1.15 + 0.34 * wPousado

      const pest = fatorPestanejar(tt, 3.1, wDorme * 0.95)
      palp.scale.set(1, max(0.06, pest), 1)
      palp.visible = pest > 0.08
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
