// Base partilhada das peças 3D de "A Minha Ilha" (O Segredo das Oito Ilhas).
// Regras de qualidade aplicadas em todas as peças:
// - Malhas cheias e orgânicas com ruído suave na forma e na cor por vértice (contacto escuro em baixo, luz quente em cima).
// - ZERO cartões de pelo, ZERO folhas em losango, ZERO caixas lisas.
// - Curvas suaves com pelo menos 16 pontos por tubo (Catmull-Rom) -> sem cotovelos aos bicos.
// - setIndex SEMPRE em array simples; pow() só com base positiva; zero Math.random sem semente.
import {
  criarRng, hexLin, mistCor, lim, mistura, suave, ruido2, fbm2,
} from '../../casa/arredores/base.js'

export { criarRng, hexLin, mistCor, lim, mistura, suave, ruido2, fbm2 }

const { sin, cos, abs, max, min, hypot, PI } = Math

/** Avalia spline Catmull-Rom centrípeta suave em N >= 16 pontos (elimina cotovelos aos bicos!). */
export function amostrarCurva(pts, nSeg = 16) {
  const n = max(16, nSeg)
  if (!pts || pts.length < 2) return pts || []
  const m = pts.length - 1
  const out = []
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * m
    const seg = min(m - 1, Math.floor(u))
    const t = u - seg
    const p0 = pts[max(0, seg - 1)]
    const p1 = pts[seg]
    const p2 = pts[min(m, seg + 1)]
    const p3 = pts[min(m, seg + 2)]
    const t2 = t * t, t3 = t2 * t
    const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
    const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    const z = 0.5 * ((2 * p1[2]) + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3)
    out.push([x, y, z])
  }
  return out
}

/** Aplica iluminação pintada à mão na cor por vértice: contacto escuro em baixo, sol quente em cima + ruído. */
export function pintarCor(cor, yNorm, x = 0, y = 0, z = 0, forca = 0.24) {
  const n = fbm2(x * 3.1 + y * 2.3, z * 3.1 - y * 1.9)
  const sombraChao = mistura(0.70, 1.0, suave(0.0, 0.45, yNorm))
  const solTopo = mistura(0.94, 1.14, suave(0.35, 1.0, yNorm))
  const k = lim(sombraChao * solTopo * (1 + n * forca), 0.35, 1.32)
  // Leve aquecimento dourado no topo e esfriamento suave na sombra de baixo
  const r = lim(cor[0] * k * (0.98 + 0.06 * yNorm), 0, 1)
  const g = lim(cor[1] * k * (0.98 + 0.03 * yNorm), 0, 1)
  const b = lim(cor[2] * k * (1.04 - 0.06 * yNorm), 0, 1)
  return [r, g, b]
}

/** Acumulador de geometrias orgânicas pintadas (setIndex SEMPRE em array simples, normais para fora). */
export class BancoIlha {
  constructor() {
    this.pos = []
    this.uv = []
    this.cor = []
    this.idx = []
    this.tris = 0
  }

  _v(x, y, z, u, v, c) {
    this.pos.push(x, y, z)
    this.uv.push(u, v)
    this.cor.push(c[0], c[1], c[2])
  }

  /** Superfície paramétrica com costura opcional e normais verificadas. */
  addSuperficie(nu, nv, posFn, corFn, opt = {}) {
    const base = this.pos.length / 3
    const passo = nu + 1
    const inv = Boolean(opt.inverter)
    for (let j = 0; j <= nv; j++) {
      const v = j / nv
      for (let i = 0; i <= nu; i++) {
        const u = i / nu
        const p = posFn(u, v)
        const c = typeof corFn === 'function' ? corFn(u, v, p) : corFn
        this._v(p[0], p[1], p[2], u, v, c)
      }
    }
    for (let j = 0; j < nv; j++) {
      const r0 = base + j * passo
      const r1 = base + (j + 1) * passo
      for (let i = 0; i < nu; i++) {
        if (!inv) this.idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
        else this.idx.push(r0 + i, r1 + i + 1, r1 + i, r0 + i, r0 + i + 1, r1 + i + 1)
      }
    }
    this.tris += nu * nv * 2
  }

  /**
   * Volume cheio arredondado com ruído suave na forma e sombreado pintado (contacto em baixo, sol em cima).
   * Ideal para corpos de moradores, rochas, troncos, frutos e massas de copa!
   */
  addVolume(cx, cy, cz, rx, ry, rz, corBase, corTopo = null, opt = {}) {
    const nu = opt.nu ?? 12
    const nv = opt.nv ?? 8
    const rug = opt.rug ?? 0.07
    const seed = opt.seed ?? 1.7
    const rotX = opt.rotX ?? 0, rotY = opt.rotY ?? 0, rotZ = opt.rotZ ?? 0
    const cxR = cos(rotX), sxR = sin(rotX), cyR = cos(rotY), syR = sin(rotY), czR = cos(rotZ), szR = sin(rotZ)
    const achataBase = opt.achataBase ?? 0
    const corT = corTopo || corBase

    this.addSuperficie(nu, nv, (u, v) => {
      const phi = v * PI, th = u * PI * 2
      const sp = sin(phi), cp = cos(phi)
      const n = rug ? fbm2(cos(th) * sp * 2.1 + seed * 3.1, sin(th) * sp * 2.1 + cp * 2.2 - seed * 1.7) : 0
      const f = 1 + n * rug
      const x = cos(th) * sp * rx * f
      let y = cp * ry * f
      if (achataBase && y < 0) y *= (1 - achataBase)
      const z = -sin(th) * sp * rz * f
      const x1 = x * czR - y * szR, y1 = x * szR + y * czR
      const y2 = y1 * cxR - z * sxR, z2 = y1 * sxR + z * cxR
      const x3 = x1 * cyR + z2 * syR, z3 = -x1 * syR + z2 * cyR
      return [cx + x3, cy + y2, cz + z3]
    }, (u, v, p) => {
      const yNorm = 1 - v // v=0 topo (+y), v=1 base (-y)
      const baseC = typeof corBase === 'function' ? corBase(u, v, p) : mistCor(corBase, corT, yNorm)
      return pintarCor(baseC, yNorm, p[0], p[1], p[2], opt.varCor ?? 0.16)
    })
  }

  /**
   * Tubo orgânico suave ao longo de uma curva reamostrada para >= 16 pontos (sem cotovelos aos bicos!).
   * Aceita raio constante, array de raios ou função raioFn(t) -> r | [rx, ry].
   */
  addTubo(ptsCtrl, raios, m = 8, corFn, opt = {}) {
    const seg = opt.seg ?? max(16, (ptsCtrl.length - 1) * 4)
    const pts = opt.direto ? ptsCtrl : amostrarCurva(ptsCtrl, seg)
    const n = pts.length - 1
    if (n < 1) return
    const base = this.pos.length / 3
    const passo = m + 1
    const rug = opt.rug ?? 0.05
    const seed = opt.seed ?? 2.1
    const fecharIni = opt.fecharIni ?? true
    const fecharFim = opt.fecharFim ?? true

    let tx0 = pts[1][0] - pts[0][0], ty0 = pts[1][1] - pts[0][1], tz0 = pts[1][2] - pts[0][2]
    const tm0 = hypot(tx0, ty0, tz0) || 1
    tx0 /= tm0; ty0 /= tm0; tz0 /= tm0
    const rX = abs(ty0) < 0.9 ? 0 : 1, rY = abs(ty0) < 0.9 ? 1 : 0
    let lx = rY * tz0, ly = -rX * tz0, lz = rX * ty0 - rY * tx0
    const lm0 = hypot(lx, ly, lz) || 1
    lx /= lm0; ly /= lm0; lz /= lm0

    let comp = 0
    const interpRaio = (t) => {
      if (typeof raios === 'function') return raios(t)
      if (!Array.isArray(raios)) return raios
      const k = t * (raios.length - 1)
      const i0 = min(raios.length - 1, Math.floor(k))
      const i1 = min(raios.length - 1, i0 + 1)
      const f = k - i0
      const a = raios[i0], b = raios[i1]
      if (Array.isArray(a) && Array.isArray(b)) return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
      return a + (b - a) * f
    }

    for (let i = 0; i <= n; i++) {
      const t = i / n
      const p0 = pts[max(0, i - 1)], p1 = pts[min(n, i + 1)]
      let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2]
      const tm = hypot(tx, ty, tz) || 1
      tx /= tm; ty /= tm; tz /= tm
      if (i > 0) {
        comp += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])
        const dot = lx * tx + ly * ty + lz * tz
        lx -= tx * dot; ly -= ty * dot; lz -= tz * dot
        const lm = hypot(lx, ly, lz) || 1
        lx /= lm; ly /= lm; lz /= lm
      }
      const ux = ty * lz - tz * ly, uy = tz * lx - tx * lz, uz = tx * ly - ty * lx
      const rr = interpRaio(t)
      const rx0 = Array.isArray(rr) ? rr[0] : rr
      const ry0 = Array.isArray(rr) ? rr[1] : rr

      for (let j = 0; j <= m; j++) {
        const u = j / m
        const g = u * PI * 2
        const def = rug ? (1 + rug * sin(g * 3 + t * 9.0 + seed) * cos(g * 2 - t * 5.0)) : 1
        const dx = max(0.002, rx0 * def) * cos(g)
        const dy = max(0.002, ry0 * def) * sin(g)
        const vx = pts[i][0] + lx * dx + ux * dy
        const vy = pts[i][1] + ly * dx + uy * dy
        const vz = pts[i][2] + lz * dx + uz * dy
        const cRaw = typeof corFn === 'function' ? corFn(t, g, vy) : corFn
        const c = pintarCor(cRaw, lim(t * 0.6 + 0.25 + sin(g) * 0.2), vx, vy, vz, opt.varCor ?? 0.14)
        this._v(vx, vy, vz, u, comp, c)
      }
    }

    for (let i = 0; i < n; i++) {
      const r0 = base + i * passo, r1 = base + (i + 1) * passo
      for (let j = 0; j < m; j++) {
        this.idx.push(r0 + j, r0 + j + 1, r1 + j + 1, r0 + j, r1 + j + 1, r1 + j)
      }
    }
    this.tris += n * m * 2

    if (fecharIni) {
      const ci = this.pos.length / 3
      const c = typeof corFn === 'function' ? corFn(0, 0, pts[0][1]) : corFn
      this._v(pts[0][0], pts[0][1], pts[0][2], 0.5, 0, c)
      for (let j = 0; j < m; j++) this.idx.push(ci, base + j + 1, base + j)
      this.tris += m
    }
    if (fecharFim) {
      const ci = this.pos.length / 3
      const rU = base + n * passo
      const c = typeof corFn === 'function' ? corFn(1, 0, pts[n][1]) : corFn
      this._v(pts[n][0], pts[n][1], pts[n][2], 0.5, comp, c)
      for (let j = 0; j < m; j++) this.idx.push(ci, rU + j, rU + j + 1)
      this.tris += m
    }
  }

  /**
   * Copa arredondada cheia com pequenas massas de folhas de ponta redonda em vários tons!
   * (Nunca folhas em losango nem esferas lisas.)
   */
  addCopaRedonda(cx, cy, cz, rx, ry, rz, cores, seed = 1, nPufes = 9, nuP = 7, nvP = 5) {
    const rng = criarRng(seed)
    // Massa nuclear macia que dá volume cheio visto de 25 m
    this.addVolume(cx, cy, cz, rx * 0.86, ry * 0.84, rz * 0.86, cores[0], cores[1] || cores[0], {
      nu: nuP + 2, nv: nvP + 1, rug: 0.14, seed: seed + 1,
    })
    // Coroa de tufos redondos de folhagem em tons variados (sombra em baixo, sol em cima!)
    for (let i = 0; i < nPufes; i++) {
      const f = (i + 0.5) / nPufes
      const a = i * 2.39996 + rng() * 0.3
      const elev = -0.35 + f * 1.15
      const rHor = cos(elev * 0.9) * (0.58 + rng() * 0.28)
      const px = cx + cos(a) * rx * rHor
      const py = cy + sin(elev) * ry * 0.72
      const pz = cz + sin(a) * rz * rHor
      const tP = 0.32 + rng() * 0.22
      const cA = cores[i % cores.length]
      const cB = cores[(i + 1) % cores.length]
      this.addVolume(px, py, pz, rx * tP, ry * tP * 0.88, rz * tP, cA, cB, {
        nu: nuP, nv: nvP, rug: 0.12, seed: seed + 10 + i * 3,
      })
    }
  }

  /** Bloco chanfrado/orgânico de madeira ou pedra (nunca caixa lisa!), assente em yBase. */
  addBlocoBoleado(cx, yBase, cz, w, h, d, rotY, corBase, corTopo = null, opt = {}) {
    const nu = opt.nu ?? 8, nv = opt.nv ?? 6
    const cT = corTopo || corBase
    const cr = cos(rotY), sr = sin(rotY)
    const rug = opt.rug ?? 0.04
    const seed = opt.seed ?? 3.1
    const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5

    // Superelipsoide suave (canto arredondado contínuo, zero arestas duras de caixa!)
    const sgnPow = (val, p) => (val >= 0 ? Math.pow(max(0.0001, val), p) : -Math.pow(max(0.0001, -val), p))
    const pExp = opt.quadrado ?? 0.42

    this.addSuperficie(nu, nv, (u, v) => {
      const phi = v * PI, th = u * PI * 2
      const sp = sin(phi), cp = cos(phi)
      const lx = sgnPow(cos(th) * sp, pExp) * hw
      const ly = sgnPow(cp, pExp) * hh
      const lz = sgnPow(-sin(th) * sp, pExp) * hd
      const n = rug ? fbm2(lx * 3.5 + seed, lz * 3.5 + ly * 2.5) * rug : 0
      const wx = cx + (lx * cr + lz * sr) * (1 + n)
      const wy = yBase + hh + ly * (1 + n * 0.5)
      const wz = cz + (-lx * sr + lz * cr) * (1 + n)
      return [wx, wy, wz]
    }, (_u, v, p) => {
      const yn = 1 - v
      return pintarCor(mistCor(corBase, cT, yn), yn, p[0], p[1], p[2], 0.14)
    })
  }

  /** Folha ou pétala redonda na ponta (nunca losango!) com curvatura e espessura/DoubleSide. */
  addFolhaRedonda(cx, cy, cz, yaw, incl, comp, larg, curva, corBase, corPonta, opt = {}) {
    const nu = opt.nu ?? 3, nv = opt.nv ?? 5
    const cyR = cos(yaw), syR = sin(yaw), ci = cos(incl), si = sin(incl)
    this.addSuperficie(nu, nv, (u, v) => {
      const s = (u - 0.5) * 2
      // Ponta bem arredondada (sem bico de losango!)
      const perfil = Math.pow(max(0.0001, sin(Math.pow(max(0.0001, v), 0.72) * PI)), 0.72)
      const lx = s * larg * 0.5 * perfil
      const lz = v * comp
      const ly = sin(v * PI * 0.85) * curva * comp - v * v * curva * comp * 0.55 - s * s * larg * 0.08
      const y1 = ly * ci - lz * si
      const z1 = ly * si + lz * ci
      return [cx + lx * cyR + z1 * syR, cy + y1, cz - lx * syR + z1 * cyR]
    }, (_u, v, p) => pintarCor(mistCor(corBase, corPonta, lim(v)), lim(0.35 + v * 0.65), p[0], p[1], p[2], 0.12))
  }

  construirGeo(T) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.cor, 3))
    geo.setIndex(this.idx)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }
}

/** Material pintado à mão padrão (MeshStandardMaterial com cor por vértice e ruído suave). */
export function criarMatIlha(T, opt = {}) {
  const mat = new T.MeshStandardMaterial({
    color: opt.color ?? 0xffffff,
    vertexColors: true,
    roughness: opt.roughness ?? 0.84,
    metalness: opt.metalness ?? 0.02,
    side: opt.side ?? T.FrontSide,
    transparent: Boolean(opt.transparent),
    opacity: opt.opacity ?? 1,
    depthWrite: opt.depthWrite ?? !opt.transparent,
    ...(opt.emissive != null ? { emissive: opt.emissive, emissiveIntensity: opt.emissiveIntensity ?? 0.25 } : {}),
  })
  return mat
}

/** Cria malha com sombra ligada por omissão. */
export function malha(T, geo, mat, nome, sombra = true) {
  const m = new T.Mesh(geo, mat)
  m.name = nome
  m.castShadow = sombra
  m.receiveShadow = true
  return m
}

/** Coletor de recursos para desligar() limpo e seguro. */
export function criarColetor() {
  const geos = new Set()
  const mats = new Set()
  return {
    g(geo) { if (geo) geos.add(geo); return geo },
    m(mat) { if (mat) mats.add(mat); return mat },
    desligar() {
      for (const x of geos) x?.dispose?.()
      for (const x of mats) x?.dispose?.()
      geos.clear()
      mats.clear()
    },
  }
}
