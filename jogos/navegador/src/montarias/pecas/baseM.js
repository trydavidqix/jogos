// Base geométrica e materiais pintados à mão para o Vale das Montarias (O Segredo das Oito Ilhas).
// Todas as geometrias geradas por BancoM possuem sempre os mesmos atributos (position, uv, color)
// e índice único compatível (Uint16Array ou Uint32Array), prontas para merge e Three.js 0.188.
// Nenhuma luz nova é criada e nenhuma sombra é ligada à mão.

const { sin, cos, hypot, abs, max, min, PI } = Math

export const lim = (v, a = 0, b = 1) => min(b, max(a, v))

/** Converte hex sRGB para RGB linear [r, g, b] para vertexColors em Three.js. */
export function hexLin(hex) {
  const f = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  return [f(((hex >> 16) & 255) / 255), f(((hex >> 8) & 255) / 255), f((hex & 255) / 255)]
}

/** Mistura duas cores lineares [r, g, b]. */
export function mistCor(a, b, t) {
  const k = lim(t)
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

/** Mapeia um id de bicho (ou nome de grupo) para um dos 4 grupos: prehistoria, grecia, dragao, mar. */
const MAPA_GRUPO = {
  tirano: 'prehistoria', raptor: 'prehistoria', estego: 'prehistoria', gigante: 'prehistoria',
  pterano: 'prehistoria', pisto: 'prehistoria', mamute: 'prehistoria', trice: 'prehistoria',
  pegaso: 'grecia', grifo: 'grecia', hipocampo: 'grecia', sagitario: 'grecia',
  'dragao-longo': 'dragao', 'dragao-bronze': 'dragao', riku: 'dragao',
  'baleia-mitica': 'mar', jubarte: 'mar', arraia: 'mar',
  prehistoria: 'prehistoria', grecia: 'grecia', dragao: 'dragao', mar: 'mar',
}

export function grupoDe(idOuGrupo) {
  return MAPA_GRUPO[String(idOuGrupo || '').toLowerCase()] || 'prehistoria'
}

/** Transformação local -> pai (translação + rotação Euler YXZ leve). */
export function criarQuadro(ox = 0, oy = 0, oz = 0, rotY = 0, rotX = 0, rotZ = 0) {
  const cy = cos(rotY), sy = sin(rotY)
  const cx = cos(rotX), sx = sin(rotX)
  const cz = cos(rotZ), sz = sin(rotZ)
  const m00 = cy * cz + sy * sx * sz, m01 = -cy * sz + sy * sx * cz, m02 = sy * cx
  const m10 = cx * sz, m11 = cx * cz, m12 = -sx
  const m20 = -sy * cz + cy * sx * sz, m21 = sy * sz + cy * sx * cz, m22 = cy * cx
  return (x, y, z) => [
    ox + m00 * x + m01 * y + m02 * z,
    oy + m10 * x + m11 * y + m12 * z,
    oz + m20 * x + m21 * y + m22 * z,
  ]
}

export function quadroEm(pai, lx = 0, ly = 0, lz = 0, rotY = 0, rotX = 0, rotZ = 0) {
  const f = criarQuadro(lx, ly, lz, rotY, rotX, rotZ)
  return (x, y, z) => {
    const p = f(x, y, z)
    return pai(p[0], p[1], p[2])
  }
}

/** Acumulador de geometria com atributos uniformes (position, uv, color) e índice único. */
export class BancoM {
  constructor() {
    this.pos = []
    this.uv = []
    this.cor = []
    this.idx = []
  }

  anexar(pos, uv, cor, idx) {
    const off = this.pos.length / 3
    for (let i = 0; i < pos.length; i++) this.pos.push(pos[i])
    for (let i = 0; i < uv.length; i++) this.uv.push(uv[i])
    for (let i = 0; i < cor.length; i++) this.cor.push(cor[i])
    for (let i = 0; i < idx.length; i++) this.idx.push(idx[i] + off)
  }

  construirGeo(T) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.cor, 3))
    const nVerts = this.pos.length / 3
    const ind = nVerts > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx)
    geo.setIndex(new T.BufferAttribute(ind, 1))
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }
}

function pushV(pos, uv, cor, q, x, y, z, u, v, c) {
  const p = q(x, y, z)
  pos.push(p[0], p[1], p[2])
  uv.push(u, v)
  cor.push(c[0], c[1], c[2])
}

/** Tubo orgânico com transporte paralelo, UV em metros, cor por vértice e faces para fora. */
export function addTuboCor(banco, q, pontos, raios, lados = 8, corFn, opt = {}) {
  const n = pontos.length
  if (n < 2) return
  const fecharIni = opt.fecharIni ?? true
  const fecharFim = opt.fecharFim ?? true
  const rug = opt.rug ?? 0
  const seed = opt.seed ?? 1.7
  const pos = [], uv = [], cor = [], idx = []

  const tang = []
  for (let j = 0; j < n; j++) {
    const p0 = pontos[max(0, j - 1)], p1 = pontos[min(n - 1, j + 1)]
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2]
    const m = hypot(tx, ty, tz) || 1
    tang.push([tx / m, ty / m, tz / m])
  }

  const t0 = tang[0]
  let ref = abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
  let nx = ref[1] * t0[2] - ref[2] * t0[1]
  let ny = ref[2] * t0[0] - ref[0] * t0[2]
  let nz = ref[0] * t0[1] - ref[1] * t0[0]
  let nm = hypot(nx, ny, nz) || 1
  nx /= nm; ny /= nm; nz /= nm

  const frames = []
  let comp = 0
  for (let j = 0; j < n; j++) {
    const t = tang[j]
    if (j > 0) {
      const p0 = pontos[j - 1], p1 = pontos[j]
      comp += hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])
      const dot = nx * t[0] + ny * t[1] + nz * t[2]
      nx -= t[0] * dot; ny -= t[1] * dot; nz -= t[2] * dot
      nm = hypot(nx, ny, nz)
      if (nm < 1e-4) {
        ref = abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
        nx = ref[1] * t[2] - ref[2] * t[1]
        ny = ref[2] * t[0] - ref[0] * t[2]
        nz = ref[0] * t[1] - ref[1] * t[0]
        nm = hypot(nx, ny, nz) || 1
      }
      nx /= nm; ny /= nm; nz /= nm
    }
    const bx = t[1] * nz - t[2] * ny
    const by = t[2] * nx - t[0] * nz
    const bz = t[0] * ny - t[1] * nx
    const r = typeof raios === 'number' ? raios : raios[j]
    frames.push({ p: pontos[j], r: max(0.004, r), comp, n: [nx, ny, nz], b: [bx, by, bz] })
  }

  const passo = lados + 1
  for (let j = 0; j < n; j++) {
    const f = frames[j]
    const tj = j / (n - 1)
    const perim = 2 * PI * max(0.02, f.r)
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const ca = cos(a), sa = sin(a)
      const mod = rug ? 1 + rug * sin(a * 3 + j * 1.9 + seed) : 1
      const rr = f.r * mod
      const vx = f.p[0] + (ca * f.n[0] + sa * f.b[0]) * rr
      const vy = f.p[1] + (ca * f.n[1] + sa * f.b[1]) * rr
      const vz = f.p[2] + (ca * f.n[2] + sa * f.b[2]) * rr
      const col = typeof corFn === 'function' ? corFn(tj, i / lados) : corFn
      pushV(pos, uv, cor, q, vx, vy, vz, (i / lados) * perim, f.comp, col)
    }
  }

  for (let j = 0; j < n - 1; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < lados; i++) idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
  }

  if (fecharIni) {
    const f = frames[0]
    const cIdx = pos.length / 3
    const col = typeof corFn === 'function' ? corFn(0, 0) : corFn
    pushV(pos, uv, cor, q, f.p[0], f.p[1], f.p[2], 0, 0, col)
    for (let i = 0; i < lados; i++) idx.push(cIdx, i + 1, i)
  }
  if (fecharFim) {
    const f = frames[n - 1]
    const base = (n - 1) * passo
    const cIdx = pos.length / 3
    const col = typeof corFn === 'function' ? corFn(1, 0) : corFn
    pushV(pos, uv, cor, q, f.p[0], f.p[1], f.p[2], 0, f.comp, col)
    for (let i = 0; i < lados; i++) idx.push(cIdx, base + i, base + i + 1)
  }

  banco.anexar(pos, uv, cor, idx)
}

/** Esfera/bloco orgânico deformado com UV em metros e faces para fora. */
export function addEsferaOrg(banco, q, rx, ry, rz, corFn, segU = 10, segV = 7, rug = 0.08, seed = 1.3) {
  const pos = [], uv = [], cor = [], idx = []
  const passo = segU + 1
  for (let j = 0; j <= segV; j++) {
    const v = j / segV
    const phi = v * PI
    const sp = sin(phi), cp = cos(phi)
    for (let i = 0; i <= segU; i++) {
      const u = i / segU
      const th = u * PI * 2
      const n = rug ? 1 + rug * (sin(th * 3 + seed) * 0.6 + cos(th * 5 - phi * 2 + seed * 1.4) * 0.4) * sp : 1
      const vx = cos(th) * sp * rx * n
      const vy = cp * ry * n
      const vz = -sin(th) * sp * rz * n
      const col = typeof corFn === 'function' ? corFn(u, v) : corFn
      pushV(pos, uv, cor, q, vx, vy, vz, u * 2 * PI * rx, v * PI * ry, col)
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < segU; i++) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
  }
  banco.anexar(pos, uv, cor, idx)
}

/** Tábua ou bloco de pedra chanfrado/irregular (nunca caixa lisa!). */
export function addTabuaIrreg(banco, q, lx, ly, lz, corFn, opt = {}) {
  const segX = opt.segX ?? max(2, min(5, Math.floor(lx * 1.5)))
  const arqueia = opt.arqueia ?? 0
  const rug = opt.rug ?? 0.012
  const seed = opt.seed ?? 2.1
  const hx = lx * 0.5, hy = ly * 0.5, hz = lz * 0.5
  const pos = [], uv = [], cor = [], idx = []

  const secs = []
  for (let i = 0; i <= segX; i++) {
    const t = i / segX
    const s = (t - 0.5) * 2
    const x = -hx + lx * t
    const dy = arqueia * (1 - s * s)
    const n1 = sin(seed * 7.1 + i * 2.8) * rug
    const n2 = cos(seed * 4.7 + i * 3.3) * rug
    secs.push([
      [x, -hy + dy + n1, hz + n2],
      [x, hy + dy - n2, hz + n1],
      [x, hy + dy + n1, -hz - n2],
      [x, -hy + dy - n2, -hz - n1],
    ])
  }

  const faces = [
    { a: 0, b: 1, w: ly },
    { a: 1, b: 2, w: lz },
    { a: 2, b: 3, w: ly },
    { a: 3, b: 0, w: lz },
  ]
  for (const f of faces) {
    const base = pos.length / 3
    for (let i = 0; i <= segX; i++) {
      const u = i / segX
      const pa = secs[i][f.a], pb = secs[i][f.b]
      const ca = typeof corFn === 'function' ? corFn(u, 0) : corFn
      const cb = typeof corFn === 'function' ? corFn(u, 1) : corFn
      pushV(pos, uv, cor, q, pa[0], pa[1], pa[2], u * lx, 0, ca)
      pushV(pos, uv, cor, q, pb[0], pb[1], pb[2], u * lx, f.w, cb)
    }
    for (let i = 0; i < segX; i++) {
      const v0 = base + i * 2
      idx.push(v0, v0 + 2, v0 + 3, v0, v0 + 3, v0 + 1)
    }
  }

  const c0 = typeof corFn === 'function' ? corFn(0, 0.5) : corFn
  const c1 = typeof corFn === 'function' ? corFn(1, 0.5) : corFn
  {
    const c = secs[0], b = pos.length / 3
    pushV(pos, uv, cor, q, c[0][0], c[0][1], c[0][2], 0, 0, c0)
    pushV(pos, uv, cor, q, c[1][0], c[1][1], c[1][2], 0, ly, c0)
    pushV(pos, uv, cor, q, c[2][0], c[2][1], c[2][2], lz, ly, c0)
    pushV(pos, uv, cor, q, c[3][0], c[3][1], c[3][2], lz, 0, c0)
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  {
    const c = secs[segX], b = pos.length / 3
    pushV(pos, uv, cor, q, c[0][0], c[0][1], c[0][2], 0, 0, c1)
    pushV(pos, uv, cor, q, c[3][0], c[3][1], c[3][2], lz, 0, c1)
    pushV(pos, uv, cor, q, c[2][0], c[2][1], c[2][2], lz, ly, c1)
    pushV(pos, uv, cor, q, c[1][0], c[1][1], c[1][2], 0, ly, c1)
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }

  banco.anexar(pos, uv, cor, idx)
}

/** Superfície em grade (para mantas de sela, folhas arqueadas, pás de coral). */
export function addGradeCor(banco, q, nu, nv, fn, corFn, opt = {}) {
  const escU = opt.escalaU ?? 1
  const escV = opt.escalaV ?? 1
  const dupla = opt.dupla ?? false
  const pos = [], uv = [], cor = [], idx = []
  const passo = nu + 1

  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      const p = fn(u, v)
      const col = typeof corFn === 'function' ? corFn(u, v) : corFn
      pushV(pos, uv, cor, q, p[0], p[1], p[2], u * escU, v * escV, col)
    }
  }
  for (let j = 0; j < nv; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < nu; i++) {
      idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
      if (dupla) idx.push(r0 + i, r1 + i + 1, r1 + i, r0 + i, r0 + i + 1, r1 + i + 1)
    }
  }
  banco.anexar(pos, uv, cor, idx)
}

/** Cria uma malha sem ligar sombras à mão (conforme contrato do Vale das Montarias). */
export function malhaM(T, geo, mat, nome = 'peca') {
  const m = new T.Mesh(geo, mat)
  m.name = nome
  return m
}

/** Materiais foscos e quentes partilhados por todas as peças das montarias. */
export function criarMatsMontarias(T, mats = {}) {
  const brilho = Number.isFinite(mats?.brilho) ? mats.brilho : 1
  const fosco = (roughness = 0.90, metalness = 0.0, side = T.FrontSide) => new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness,
    metalness,
    side,
  })
  return {
    brilho,
    fosco: fosco(0.90, 0.0),
    folha: fosco(0.86, 0.0, T.DoubleSide),
    pano: fosco(0.94, 0.0, T.DoubleSide),
    pedra: fosco(0.92, 0.0),
    bronze: fosco(0.58, 0.28),
    cristal: new T.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      emissive: 0x38a6b8,
      emissiveIntensity: 0.48 * brilho,
      roughness: 0.34,
      metalness: 0.04,
    }),
    brilhoQuente: new T.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      emissive: 0xe8a83c,
      emissiveIntensity: 0.85 * brilho,
      roughness: 0.42,
      metalness: 0.0,
    }),
    fogo: new T.MeshBasicMaterial({
      color: 0xffa83e,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  }
}
