// Utilitários de geometria, sorteio fixo, posicionamento e instâncias para o Porto das Velas.
import { altura, normal, perto, TRILHA, GIGANTES, PALCO, CABANAS, BARRACA, INICIO } from '../plano.js'

const { sin, cos, sqrt, hypot, abs, min, max, floor, PI } = Math

/** PRNG determinístico (Mulberry32) para que a aldeia seja idêntica a cada execução. */
export function criarRng(semente = 1337) {
  let a = semente >>> 0
  const rng = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  rng.faixa = (lo, hi) => lo + (hi - lo) * rng()
  rng.int = (lo, hi) => floor(lo + (hi - lo + 1) * rng())
  rng.item = (arr) => arr[floor(rng() * arr.length)]
  rng.sinal = () => (rng() < 0.5 ? -1 : 1)
  return rng
}

/** Distância horizontal até a trilha principal. */
export const distTrilha = (x, z) => perto(TRILHA, x, z).d

/** Verifica se um ponto está livre da trilha (mínimo 2 m + raio) e da zona de nascimento. */
export function longeDaTrilha(x, z, raio = 0) {
  if (distTrilha(x, z) < 2.05 + raio) return false
  if (hypot(x - INICIO.x, z - INICIO.z) < 2.8 + raio) return false
  return true
}

/** Verifica se um ponto está livre de cabanas, palco, barraca, gigantes e trilha. */
export function pontoLivre(x, z, raio = 0.5) {
  if (!longeDaTrilha(x, z, raio)) return false
  if (hypot(x - PALCO.x, z - PALCO.z) < PALCO.r + 1.1 + raio) return false
  if (hypot(x - BARRACA.x, z - BARRACA.z) < 2.2 + raio) return false
  for (let i = 0; i < CABANAS.length; i++) {
    const c = CABANAS[i]
    if (hypot(x - c.x, z - c.z) < c.r + 0.75 + raio) return false
  }
  for (let i = 0; i < GIGANTES.length; i++) {
    const g = GIGANTES[i]
    if (hypot(x - g.x, z - g.z) < g.r + 0.6 + raio) return false
  }
  return true
}

/** Altura do terreno com segurança. */
export const chao = (x, z) => altura(x, z)

/** Inclinação suave do terreno (pitch/roll aproximado) para assentar tábuas e adereços. */
export function inclinarNoChao(x, z) {
  const n = normal(x, z, 0.35)
  return { nx: n.x, ny: n.y, nz: n.z }
}

/** Acumulador de geometrias por material, com UV em metros e faces voltadas para fora. */
export class BancoMalhas {
  constructor() {
    this.lotes = new Map()
  }

  _lote(chave) {
    let b = this.lotes.get(chave)
    if (!b) {
      b = { pos: [], uv: [], idx: [], tris: 0 }
      this.lotes.set(chave, b)
    }
    return b
  }

  /** Adiciona vértices e índices já em coordenadas de mundo. */
  anexar(chave, pos, uv, idx) {
    const b = this._lote(chave)
    const off = b.pos.length / 3
    for (let i = 0; i < pos.length; i++) b.pos.push(pos[i])
    for (let i = 0; i < uv.length; i++) b.uv.push(uv[i])
    for (let i = 0; i < idx.length; i++) b.idx.push(idx[i] + off)
    b.tris += idx.length / 3
  }

  /** Constrói as malhas Three.js mescladas (1 chamada por material usado). */
  finalizar(T, mats) {
    const grupo = new T.Group()
    grupo.name = 'aldeia-estatica'
    let totalTris = 0
    let chamadas = 0
    for (const [chave, b] of this.lotes.entries()) {
      if (b.idx.length === 0) continue
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
      const nVerts = b.pos.length / 3
      const ind = nVerts > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx)
      geo.setIndex(new T.BufferAttribute(ind, 1))
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
      const mat = pegarMaterial(T, mats, chave)
      const mesh = new T.Mesh(geo, mat)
      mesh.name = `aldeia-${chave}`
      const emissivo = chave === 'papelAceso'
      mesh.castShadow = !emissivo
      mesh.receiveShadow = !emissivo
      grupo.add(mesh)
      totalTris += b.tris
      chamadas++
    }
    return { grupo, totalTris, chamadas }
  }
}

const COR_FALLBACK = {
  galho: 0x5d442d,
  palha: 0xc29e53,
  madeira: 0x6f4b2c,
  tabua: 0x8a6139,
  casca: 0x4c3624,
  musgo: 0x4a6b31,
  folha: 0x4b7733,
  pano: 0xd9cdb3,
  corda: 0xa68b5b,
  barro: 0x9b5a3c,
  papelAceso: 0xffd28a,
  metal: 0x3b3d40,
  escuro: 0x1c1510,
}

/** Obtém material de mats com fallback seguro caso algum venha ausente. */
export function pegarMaterial(T, mats, chave) {
  if (mats && mats[chave]) return mats[chave]
  const opt = { color: COR_FALLBACK[chave] ?? 0x888888, roughness: 0.85 }
  if (chave === 'papelAceso') {
    opt.emissive = 0xffb347
    opt.emissiveIntensity = 1.6
  }
  if (chave === 'folha') {
    opt.side = T.DoubleSide
  }
  return new T.MeshStandardMaterial(opt)
}

/** Transformação local -> mundo (translação + rotação Euler YXZ leve). */
export function criarQuadro(ox, oy, oz, rotY = 0, rotX = 0, rotZ = 0) {
  const cy = cos(rotY), sy = sin(rotY)
  const cx = cos(rotX), sx = sin(rotX)
  const cz = cos(rotZ), sz = sin(rotZ)
  // Matriz R = Ry * Rx * Rz
  const m00 = cy * cz + sy * sx * sz
  const m01 = -cy * sz + sy * sx * cz
  const m02 = sy * cx
  const m10 = cx * sz
  const m11 = cx * cz
  const m12 = -sx
  const m20 = -sy * cz + cy * sx * sz
  const m21 = sy * sz + cy * sx * cz
  const m22 = cy * cx
  return (x, y, z) => [
    ox + m00 * x + m01 * y + m02 * z,
    oy + m10 * x + m11 * y + m12 * z,
    oz + m20 * x + m21 * y + m22 * z,
  ]
}

/** Compõe um quadro filho dentro de um quadro pai. */
export function quadroEm(pai, lx, ly, lz, rotY = 0, rotX = 0, rotZ = 0) {
  const f = criarQuadro(lx, ly, lz, rotY, rotX, rotZ)
  return (x, y, z) => {
    const p = f(x, y, z)
    return pai(p[0], p[1], p[2])
  }
}

/** Empurra um vértice transformado para o array pos e uv. */
function pushV(pos, uv, q, x, y, z, u, v) {
  const p = q(x, y, z)
  pos.push(p[0], p[1], p[2])
  uv.push(u, v)
}

/**
 * Tábua ou bloco orgânico com leve arqueamento, chanfro implícito via segmentação
 * e variação irregular nas bordas. UV em metros (veio ao longo de lx).
 * Centrado em x e z, com base em y = -ly/2 e topo em +ly/2.
 */
export function addTabua(banco, chave, q, lx, ly, lz, opt = {}) {
  const segX = opt.segX ?? max(1, min(5, floor(lx * 1.4)))
  const arqueia = opt.arqueia ?? 0
  const torta = opt.torta ?? 0
  const rug = opt.rug ?? 0.008
  const seed = opt.seed ?? 1.7
  const pos = []
  const uv = []
  const idx = []

  // Gera seções transversais ao longo de X (4 cantos por seção, com UV separado por face)
  const hx = lx * 0.5, hy = ly * 0.5, hz = lz * 0.5
  const sec = (i) => {
    const t = i / segX
    const s = (t - 0.5) * 2
    const x = -hx + lx * t
    const dy = arqueia * (1 - s * s)
    const dz = torta * (1 - s * s)
    const n1 = sin(seed * 7.3 + i * 2.9) * rug
    const n2 = cos(seed * 5.1 + i * 3.7) * rug
    return {
      x,
      // 4 cantos: 0=(-y,+z), 1=(+y,+z), 2=(+y,-z), 3=(-y,-z)
      c: [
        [x, -hy + dy + n1, hz + dz + n2],
        [x, hy + dy - n2, hz + dz + n1],
        [x, hy + dy + n1, -hz + dz - n2],
        [x, -hy + dy - n2, -hz + dz - n1],
      ],
    }
  }

  const secoes = []
  for (let i = 0; i <= segX; i++) secoes.push(sec(i))

  // 4 faces laterais ao longo de X, com faces voltadas para fora (CCW olhando de fora)
  const faces = [
    { a: 0, b: 1, w: ly }, // +z: baixo -> cima
    { a: 1, b: 2, w: lz }, // +y: frente -> tras
    { a: 2, b: 3, w: ly }, // -z: cima -> baixo
    { a: 3, b: 0, w: lz }, // -y: tras -> frente
  ]
  for (const f of faces) {
    const base = pos.length / 3
    for (let i = 0; i <= segX; i++) {
      const u = (i / segX) * lx
      const pa = secoes[i].c[f.a]
      const pb = secoes[i].c[f.b]
      pushV(pos, uv, q, pa[0], pa[1], pa[2], u, 0)
      pushV(pos, uv, q, pb[0], pb[1], pb[2], u, f.w)
    }
    for (let i = 0; i < segX; i++) {
      const v0 = base + i * 2
      const v1 = v0 + 1
      const v2 = v0 + 2
      const v3 = v0 + 3
      // v0=(i,a), v1=(i,b), v2=(i+1,a), v3=(i+1,b)
      // Para +z: a=(-y,+z), b=(+y,+z). (v2-v0)=(+x), (v1-v0)=(+y) => (+x)x(+y)=(+z) FORA!
      idx.push(v0, v2, v3, v0, v3, v1)
    }
  }

  // Tampa -x (i = 0): normal -x. (0,3,2,1) -> (3-0)=(-z), (1-0)=(+y) => (-z)x(+y)=(+x) DENTRO, logo inverter: (0,1,2,3)
  {
    const c = secoes[0].c
    const b = pos.length / 3
    pushV(pos, uv, q, c[0][0], c[0][1], c[0][2], 0, 0)
    pushV(pos, uv, q, c[1][0], c[1][1], c[1][2], 0, ly)
    pushV(pos, uv, q, c[2][0], c[2][1], c[2][2], lz, ly)
    pushV(pos, uv, q, c[3][0], c[3][1], c[3][2], lz, 0)
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  // Tampa +x (i = segX): normal +x. Ordem (0,3,2,1)
  {
    const c = secoes[segX].c
    const b = pos.length / 3
    pushV(pos, uv, q, c[0][0], c[0][1], c[0][2], 0, 0)
    pushV(pos, uv, q, c[3][0], c[3][1], c[3][2], lz, 0)
    pushV(pos, uv, q, c[2][0], c[2][1], c[2][2], lz, ly)
    pushV(pos, uv, q, c[1][0], c[1][1], c[1][2], 0, ly)
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }

  banco.anexar(chave, pos, uv, idx)
}

/**
 * Tubo orgânico seguindo uma lista de pontos 3D com raios por ponto.
 * Usa transporte paralelo (frame sem torção) e UV em metros. Faces voltadas para fora.
 */
export function addTubo(banco, chave, q, pontos, raios, lados = 6, opt = {}) {
  const n = pontos.length
  if (n < 2) return
  const fecharIni = opt.fecharIni ?? true
  const fecharFim = opt.fecharFim ?? true
  const rug = opt.rug ?? 0
  const seed = opt.seed ?? 2.3
  const achatarY = opt.achatarY ?? 1

  const pos = []
  const uv = []
  const idx = []

  // Tangentes suavizadas
  const tang = []
  for (let j = 0; j < n; j++) {
    const p0 = pontos[max(0, j - 1)]
    const p1 = pontos[min(n - 1, j + 1)]
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2]
    const m = hypot(tx, ty, tz) || 1
    tang.push([tx / m, ty / m, tz / m])
  }

  // Frame inicial destro (T x N = B)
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
      // Ortogonaliza N contra novo T (transporte paralelo aproximado)
      const dot = nx * t[0] + ny * t[1] + nz * t[2]
      nx -= t[0] * dot
      ny -= t[1] * dot
      nz -= t[2] * dot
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
    // B = T x N (frame destro: N x B = T)
    const bx = t[1] * nz - t[2] * ny
    const by = t[2] * nx - t[0] * nz
    const bz = t[0] * ny - t[1] * nx
    frames.push({ p: pontos[j], r: typeof raios === 'number' ? raios : raios[j], comp, n: [nx, ny, nz], b: [bx, by, bz] })
  }

  const passo = lados + 1
  for (let j = 0; j < n; j++) {
    const f = frames[j]
    const perim = 2 * PI * max(0.02, f.r)
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const ca = cos(a), sa = sin(a)
      const mod = rug ? 1 + rug * sin(a * 3 + j * 1.7 + seed) : 1
      const rr = f.r * mod
      const vx = f.p[0] + (ca * f.n[0] + sa * f.b[0]) * rr
      const vy = f.p[1] + (ca * f.n[1] + sa * f.b[1]) * rr * achatarY
      const vz = f.p[2] + (ca * f.n[2] + sa * f.b[2]) * rr
      pushV(pos, uv, q, vx, vy, vz, (i / lados) * perim, f.comp)
    }
  }

  // Winding: dP/da x dP/ds aponta para fora -> (p00, p10, p11) e (p00, p11, p01)
  for (let j = 0; j < n - 1; j++) {
    const row0 = j * passo
    const row1 = (j + 1) * passo
    for (let i = 0; i < lados; i++) {
      const p00 = row0 + i
      const p10 = row0 + i + 1
      const p01 = row1 + i
      const p11 = row1 + i + 1
      idx.push(p00, p10, p11, p00, p11, p01)
    }
  }

  if (fecharIni) {
    const f = frames[0]
    const cIdx = pos.length / 3
    pushV(pos, uv, q, f.p[0], f.p[1], f.p[2], 0, 0)
    // Normal apontando para -T: (c, p_i, p_{i+1}) -> N x B = +T, logo (c, p_{i+1}, p_i) dá -T
    for (let i = 0; i < lados; i++) idx.push(cIdx, i + 1, i)
  }
  if (fecharFim) {
    const f = frames[n - 1]
    const base = (n - 1) * passo
    const cIdx = pos.length / 3
    pushV(pos, uv, q, f.p[0], f.p[1], f.p[2], 0, 0)
    // Normal apontando para +T: (c, p_i, p_{i+1})
    for (let i = 0; i < lados; i++) idx.push(cIdx, base + i, base + i + 1)
  }

  banco.anexar(chave, pos, uv, idx)
}

/**
 * Cilindro ou cone orgânico vertical (eixo Y, base em y0 até topo em y1),
 * com ondulação radial, barriga e inclinação opcional. Faces para fora.
 */
export function addCilindroOrg(banco, chave, q, opt) {
  const {
    rBase = 0.5,
    rTopo = 0.5,
    y0 = 0,
    y1 = 1,
    lados = 12,
    aneis = 4,
    barriga = 0,
    tortoX = 0,
    tortoZ = 0,
    rug = 0,
    freq = 4,
    seed = 1.1,
    tampaBase = true,
    tampaTopo = true,
  } = opt
  const pos = []
  const uv = []
  const idx = []
  const passo = lados + 1
  const h = y1 - y0
  const perimRef = 2 * PI * ((rBase + rTopo) * 0.5)

  for (let j = 0; j <= aneis; j++) {
    const t = j / aneis
    const y = y0 + h * t
    const rMed = rBase + (rTopo - rBase) * t + barriga * sin(t * PI)
    const cx = tortoX * t * t
    const cz = tortoZ * t * t
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const mod = rug ? 1 + rug * (sin(a * freq + seed + t * 2.5) * 0.65 + cos(a * (freq + 2) - seed * 1.4) * 0.35) : 1
      const r = max(0.01, rMed * mod)
      const vx = cx + cos(a) * r
      const vz = cz - sin(a) * r
      pushV(pos, uv, q, vx, y, vz, (i / lados) * perimRef, y - y0)
    }
  }

  for (let j = 0; j < aneis; j++) {
    const r0 = j * passo
    const r1 = (j + 1) * passo
    for (let i = 0; i < lados; i++) {
      idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
    }
  }

  if (tampaBase) {
    const c = pos.length / 3
    pushV(pos, uv, q, 0, y0, 0, 0, 0)
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const r = rBase * (rug ? 1 + rug * (sin(a * freq + seed) * 0.65 + cos(a * (freq + 2) - seed * 1.4) * 0.35) : 1)
      pushV(pos, uv, q, cos(a) * r, y0, -sin(a) * r, cos(a) * r, -sin(a) * r)
    }
    for (let i = 0; i < lados; i++) idx.push(c, c + 1 + i + 1, c + 1 + i)
  }
  if (tampaTopo) {
    const c = pos.length / 3
    pushV(pos, uv, q, tortoX, y1, tortoZ, 0, 0)
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const r = rTopo * (rug ? 1 + rug * (sin(a * freq + seed + 2.5) * 0.65 + cos(a * (freq + 2) - seed * 1.4) * 0.35) : 1)
      pushV(pos, uv, q, tortoX + cos(a) * r, y1, tortoZ - sin(a) * r, cos(a) * r, -sin(a) * r)
    }
    for (let i = 0; i < lados; i++) idx.push(c, c + 1 + i, c + 1 + i + 1)
  }

  banco.anexar(chave, pos, uv, idx)
}

/**
 * Tufo orgânico irregular (para musgo no telhado/base, almofadas de erva, montes).
 * Esfera deformada achatada em Y, UV em metros, faces para fora.
 */
export function addTufo(banco, chave, q, rx, ry, rz, seed = 1.3, segU = 8, segV = 5) {
  const pos = []
  const uv = []
  const idx = []
  const passo = segU + 1

  for (let j = 0; j <= segV; j++) {
    const phi = (j / segV) * PI // 0 = topo (+y), PI = base (-y)
    const sp = sin(phi), cp = cos(phi)
    for (let i = 0; i <= segU; i++) {
      const th = (i / segU) * PI * 2
      const n = 1 + 0.22 * sin(th * 3 + seed) * sp + 0.14 * cos(th * 5 - phi * 2 + seed * 1.7) * sp
      const vx = cos(th) * sp * rx * n
      const vy = cp * ry * (cp < 0 ? 0.55 : n)
      const vz = -sin(th) * sp * rz * n
      pushV(pos, uv, q, vx, vy, vz, vx + vz * 0.5, vy + vz * 0.5)
    }
  }

  // phi cresce de topo (+y) para base (-y), th cresce anti-horário visto de +y
  // dP/dth = (-sin, 0, -cos), dP/dphi = (cos*cp, -sp, -sin*cp)
  // dP/dphi x dP/dth aponta PARA FORA -> (p00, p01, p11) e (p00, p11, p10)
  for (let j = 0; j < segV; j++) {
    const r0 = j * passo
    const r1 = (j + 1) * passo
    for (let i = 0; i < segU; i++) {
      const p00 = r0 + i
      const p10 = r0 + i + 1
      const p01 = r1 + i
      const p11 = r1 + i + 1
      idx.push(p00, p01, p11, p00, p11, p10)
    }
  }
  banco.anexar(chave, pos, uv, idx)
}

/**
 * Superfície em grade (usada para pano de toldo, redes drapeadas, tábuas de casco curvadas).
 * `fn(u, v) -> [x, y, z]`. `espessura > 0` duplica a face inferior para não ficar invisível por baixo.
 */
export function addGrade(banco, chave, q, nu, nv, fn, opt = {}) {
  const escalaU = opt.escalaU ?? 1
  const escalaV = opt.escalaV ?? 1
  const dupla = opt.dupla ?? false
  const esp = opt.espessura ?? 0.015
  const inv = opt.inverter ?? false
  const pos = []
  const uv = []
  const idx = []
  const passo = nu + 1

  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      const p = fn(u, v)
      pushV(pos, uv, q, p[0], p[1], p[2], u * escalaU, v * escalaV)
    }
  }
  for (let j = 0; j < nv; j++) {
    const r0 = j * passo
    const r1 = (j + 1) * passo
    for (let i = 0; i < nu; i++) {
      if (!inv) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
      else idx.push(r0 + i, r1 + i + 1, r1 + i, r0 + i, r0 + i + 1, r1 + i + 1)
    }
  }

  if (dupla) {
    const off = pos.length / 3
    for (let j = 0; j <= nv; j++) {
      const v = j / nv
      for (let i = 0; i <= nu; i++) {
        const u = i / nu
        const p = fn(u, v)
        pushV(pos, uv, q, p[0], p[1] - esp, p[2], u * escalaU, v * escalaV)
      }
    }
    for (let j = 0; j < nv; j++) {
      const r0 = off + j * passo
      const r1 = off + (j + 1) * passo
      for (let i = 0; i < nu; i++) {
        if (!inv) idx.push(r0 + i, r1 + i + 1, r1 + i, r0 + i, r0 + i + 1, r1 + i + 1)
        else idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
      }
    }
  }

  banco.anexar(chave, pos, uv, idx)
}

/** Cria geometria de tubo curvado de 5 lados (galho fino para paredes trançadas). UV em metros. */
export function geoGalhoFino(T) {
  const lados = 5
  const segs = 4
  const pos = []
  const uv = []
  const idx = []
  const passo = lados + 1
  const r0 = 0.032

  for (let j = 0; j <= segs; j++) {
    const t = j / segs
    const y = t - 0.5 // comprimento unitário [-0.5, 0.5]
    // Leve curvatura em arco e afinamento nas pontas
    const arcoX = sin(t * PI) * 0.045
    const arcoZ = sin(t * PI * 2) * 0.015
    const r = r0 * (0.78 + 0.34 * sin(t * PI))
    const perim = 2 * PI * r0
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      pos.push(arcoX + cos(a) * r, y, arcoZ - sin(a) * r)
      uv.push((i / lados) * perim, t)
    }
  }
  for (let j = 0; j < segs; j++) {
    const rA = j * passo
    const rB = (j + 1) * passo
    for (let i = 0; i < lados; i++) {
      idx.push(rA + i, rA + i + 1, rB + i + 1, rA + i, rB + i + 1, rB + i)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Cria geometria de feixe de palha desfiada (3 palhetas em leque para beirais). */
export function geoFeixePalha(T) {
  const pos = []
  const uv = []
  const idx = []
  const palhetas = [
    { dx: 0, dz: 0, ang: 0, comp: 0.42, larg: 0.055 },
    { dx: -0.04, dz: 0.015, ang: 0.22, comp: 0.36, larg: 0.048 },
    { dx: 0.045, dz: -0.012, ang: -0.20, comp: 0.38, larg: 0.050 },
  ]
  for (const p of palhetas) {
    const ca = cos(p.ang), sa = sin(p.ang)
    const w0 = p.larg * 0.5, w1 = p.larg * 0.28
    const b = pos.length / 3
    // 3 secções ao longo de -y (pendendo para baixo e curvando para +z)
    const pts = [
      [p.dx - w0 * ca, 0, p.dz - w0 * sa, 0, 0],
      [p.dx + w0 * ca, 0, p.dz + w0 * sa, p.larg, 0],
      [p.dx - w1 * ca, -p.comp * 0.55, p.dz - w1 * sa + 0.035, 0, p.comp * 0.55],
      [p.dx + w1 * ca, -p.comp * 0.55, p.dz + w1 * sa + 0.035, p.larg, p.comp * 0.55],
      [p.dx, -p.comp, p.dz + 0.09, p.larg * 0.5, p.comp],
    ]
    for (const v of pts) {
      pos.push(v[0], v[1], v[2])
      uv.push(v[3], v[4])
    }
    // Frente e verso (espessura visual de beiral)
    idx.push(b, b + 2, b + 3, b, b + 3, b + 1, b + 2, b + 4, b + 3)
    idx.push(b, b + 3, b + 2, b, b + 1, b + 3, b + 2, b + 3, b + 4)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Cria geometria de folha/ramo curvo para trepadeiras e vasos (UV em [0, 1] para recorte alfa). */
export function geoFolhaTrepadeira(T) {
  // Folha ligeiramente dobrada em V ao longo da nervura e arqueada para baixo
  const pos = [
    0, 0, 0,            // 0 base
    -0.14, -0.05, 0.03, // 1 esq meio-cima
    0, -0.06, -0.01,    // 2 nervura meio-cima
    0.14, -0.05, 0.03,  // 3 dir meio-cima
    -0.11, -0.22, 0.07, // 4 esq meio-baixo
    0, -0.24, 0.03,     // 5 nervura meio-baixo
    0.11, -0.22, 0.07,  // 6 dir meio-baixo
    0, -0.34, 0.10,     // 7 ponta
  ]
  const uv = [
    0.5, 1.0,
    0.05, 0.72,
    0.5, 0.70,
    0.95, 0.72,
    0.12, 0.30,
    0.5, 0.28,
    0.88, 0.30,
    0.5, 0.02,
  ]
  const idx = [
    0, 1, 2, 0, 2, 3,
    1, 4, 5, 1, 5, 2,
    2, 5, 6, 2, 6, 3,
    4, 7, 5, 5, 7, 6,
  ]
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Cria geometria de bandeirinha de vela (fendida e levemente ondulada, pivô na borda superior y = 0). */
export function geoBandeirinha(T) {
  const pos = [
    -0.14, 0, 0,        // 0 canto sup esq
    0, 0, 0.008,        // 1 topo meio
    0.14, 0, 0,         // 2 canto sup dir
    -0.09, -0.18, 0.022,// 3 meio esq
    0, -0.19, -0.012,   // 4 meio centro
    0.09, -0.18, 0.022, // 5 meio dir
    0, -0.37, 0.025,    // 6 ponta
  ]
  const uv = [
    0, 0.37,
    0.14, 0.37,
    0.28, 0.37,
    0.05, 0.19,
    0.14, 0.18,
    0.23, 0.19,
    0.14, 0,
  ]
  // Duas faces para ficar visível de ambos os lados mesmo com material FrontSide
  const idx = [
    0, 3, 4, 0, 4, 1,
    1, 4, 5, 1, 5, 2,
    3, 6, 4, 4, 6, 5,
    // Verso
    0, 4, 3, 0, 1, 4,
    1, 5, 4, 1, 2, 5,
    3, 4, 6, 4, 5, 6,
  ]
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Cria geometria de boia de cortiça / pescador (cilindro abaulado furado). */
export function geoBoia(T) {
  const segU = 8, segV = 4
  const pos = [], uv = [], idx = []
  const passo = segU + 1
  for (let j = 0; j <= segV; j++) {
    const phi = (j / segV) * PI
    const y = cos(phi) * 0.11
    const r = 0.03 + sin(phi) * 0.075
    for (let i = 0; i <= segU; i++) {
      const a = (i / segU) * PI * 2
      pos.push(cos(a) * r, y, -sin(a) * r)
      uv.push((i / segU) * 0.45, (j / segV) * 0.25)
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < segU; i++) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Cria geometria simples e elegante de peixe (comprimento ~0.34 m ao longo de X). */
export function geoPeixe(T) {
  const pos = []
  const uv = []
  const idx = []
  const aneis = [
    { x: -0.17, ry: 0.010, rz: 0.008 },
    { x: -0.10, ry: 0.044, rz: 0.024 },
    { x: -0.01, ry: 0.056, rz: 0.028 },
    { x: 0.08, ry: 0.034, rz: 0.018 },
    { x: 0.13, ry: 0.014, rz: 0.008 },
    { x: 0.18, ry: 0.048, rz: 0.006 }, // cauda
  ]
  const lados = 6
  const passo = lados + 1
  for (let j = 0; j < aneis.length; j++) {
    const an = aneis[j]
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      pos.push(an.x, cos(a) * an.ry, sin(a) * an.rz)
      uv.push(an.x + 0.17, (i / lados) * 0.18)
    }
  }
  for (let j = 0; j < aneis.length - 1; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < lados; i++) idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Cria geometria de fruta redonda levemente irregular (raio ~0.075 m). */
export function geoFruta(T) {
  const segU = 7, segV = 4
  const pos = [], uv = [], idx = []
  const passo = segU + 1
  for (let j = 0; j <= segV; j++) {
    const phi = (j / segV) * PI
    const sp = sin(phi), cp = cos(phi)
    for (let i = 0; i <= segU; i++) {
      const a = (i / segU) * PI * 2
      const r = 0.075 * (1 + 0.06 * sin(a * 3))
      pos.push(cos(a) * sp * r, cp * 0.072, -sin(a) * sp * r)
      uv.push((i / segU) * 0.25, (j / segV) * 0.25)
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < segU; i++) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/**
 * Cria as duas geometrias de lanterna artesanal pendurada (pivô no gancho y = 0, pende até y = -0.44):
 * - gaiola (metal): argola, chapéu cônico, base e 4 hastes
 * - miolo (papelAceso): cilindro de papel/vidro aceso no meio
 */
export function geoLanterna(T) {
  const bMetal = new BancoMalhas()
  const bLuz = new BancoMalhas()
  const q = criarQuadro(0, 0, 0)

  // Haste do gancho
  addCilindroOrg(bMetal, 'metal', q, { rBase: 0.012, rTopo: 0.012, y0: -0.09, y1: 0, lados: 5, aneis: 1 })
  // Chapéu da lanterna
  addCilindroOrg(bMetal, 'metal', q, { rBase: 0.145, rTopo: 0.032, y0: -0.17, y1: -0.08, lados: 7, aneis: 1 })
  // Base da lanterna
  addCilindroOrg(bMetal, 'metal', q, { rBase: 0.075, rTopo: 0.115, y0: -0.43, y1: -0.37, lados: 7, aneis: 1 })
  // 4 hastes da gaiola
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * PI * 2 + 0.4
    const x0 = cos(a) * 0.118, z0 = -sin(a) * 0.118
    const x1 = cos(a) * 0.095, z1 = -sin(a) * 0.095
    addTubo(bMetal, 'metal', q, [[x0, -0.16, z0], [x1, -0.38, z1]], 0.011, 4)
  }
  // Miolo aceso
  addCilindroOrg(bLuz, 'papelAceso', q, { rBase: 0.082, rTopo: 0.096, y0: -0.37, y1: -0.17, lados: 7, aneis: 1 })

  const extrair = (banco, chave) => {
    const l = banco.lotes.get(chave)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(l.pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(l.uv, 2))
    geo.setIndex(l.idx)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }
  return { gaiola: extrair(bMetal, 'metal'), miolo: extrair(bLuz, 'papelAceso') }
}

/** Constrói um InstancedMesh a partir de uma lista de itens { pos, rot, esc, cor }. */
export function criarInstancias(T, geo, mat, itens, opt = {}) {
  const n = itens.length
  if (n === 0) return null
  const mesh = new T.InstancedMesh(geo, mat, n)
  mesh.name = opt.nome ?? 'instancias'
  mesh.castShadow = opt.sombra ?? true
  mesh.receiveShadow = opt.recebeSombra ?? true

  const m = new T.Matrix4()
  const p = new T.Vector3()
  const e = new T.Euler()
  const q = new T.Quaternion()
  const s = new T.Vector3()
  const vx = new T.Vector3()
  const vy = new T.Vector3()
  const vz = new T.Vector3()
  const c = new T.Color()

  for (let i = 0; i < n; i++) {
    const it = itens[i]
    if (it.dir && it.out) {
      vy.set(it.dir[0], it.dir[1], it.dir[2]).normalize()
      vz.set(it.out[0], it.out[1], it.out[2]).normalize()
      vx.crossVectors(vy, vz)
      if (vx.lengthSq() < 1e-6) vx.set(1, 0, 0)
      else vx.normalize()
      vz.crossVectors(vx, vy).normalize()
      const sx = it.sx ?? 1, sy = it.sy ?? 1, sz = it.sz ?? 1
      vx.multiplyScalar(sx)
      vy.multiplyScalar(sy)
      vz.multiplyScalar(sz)
      m.makeBasis(vx, vy, vz)
      m.setPosition(it.x, it.y, it.z)
    } else {
      p.set(it.x, it.y, it.z)
      e.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0, it.ordem ?? 'YXZ')
      q.setFromEuler(e)
      s.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1)
      m.compose(p, q, s)
    }
    mesh.setMatrixAt(i, m)
    if (it.cor !== undefined) {
      c.set(it.cor)
      mesh.setColorAt(i, c)
    }
  }
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.computeBoundingSphere()
  return mesh
}

/**
 * Extrai sub-malhas de uma peça pronta (`pecas[nome]`) para instanciar em 1 chamada por sub-malha.
 * Retorna lista de `{ geo, mat, matriz }` ou null se a peça não existir ou não tiver malhas.
 */
export function extrairPeca(T, peca) {
  if (!peca) return null
  peca.updateMatrixWorld(true)
  const invRaiz = new T.Matrix4().copy(peca.matrixWorld).invert()
  const partes = []
  peca.traverse((o) => {
    if (!o.isMesh || !o.geometry) return
    const rel = new T.Matrix4().multiplyMatrices(invRaiz, o.matrixWorld)
    const mat = Array.isArray(o.material) ? o.material[0] : o.material
    if (!mat) return
    partes.push({ geo: o.geometry, mat, matriz: rel })
  })
  return partes.length > 0 ? partes : null
}

/** Instancia uma peça externa (`pecas[nome]`) em múltiplas transformações (máx 1 chamada por sub-malha). */
export function instanciarPeca(T, grupo, partes, itens, nome) {
  if (!partes || itens.length === 0) return { chamadas: 0, tris: 0 }
  const n = itens.length
  const m = new T.Matrix4()
  const mFinal = new T.Matrix4()
  const p = new T.Vector3()
  const e = new T.Euler()
  const q = new T.Quaternion()
  const s = new T.Vector3()
  let chamadas = 0
  let tris = 0

  for (let k = 0; k < partes.length; k++) {
    const parte = partes[k]
    const mesh = new T.InstancedMesh(parte.geo, parte.mat, n)
    mesh.name = `${nome}-${k}`
    mesh.castShadow = true
    mesh.receiveShadow = true
    for (let i = 0; i < n; i++) {
      const it = itens[i]
      p.set(it.x, it.y, it.z)
      e.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0, 'YXZ')
      q.setFromEuler(e)
      s.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1)
      m.compose(p, q, s)
      mFinal.multiplyMatrices(m, parte.matriz)
      mesh.setMatrixAt(i, mFinal)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
    grupo.add(mesh)
    chamadas++
    const g = parte.geo
    const tParte = g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0)
    tris += tParte * n
  }
  return { chamadas, tris }
}

/** Calcula quantos triângulos há numa BufferGeometry. */
export function contarTris(geo) {
  if (!geo) return 0
  if (geo.index) return geo.index.count / 3
  return geo.attributes.position ? geo.attributes.position.count / 3 : 0
}
