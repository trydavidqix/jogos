// Base partilhada dos arredores das 7 ilhas de O Segredo das Oito Ilhas (20 a 160 m).
// Estilo pintado e quente (fases 5 a 11): cor por vértice e altura, formas orgânicas deformadas,
// materiais com ruído procedural sem texturas externas, setIndex SEMPRE em array simples,
// pow() só com base positiva, vColor.rgb seguro e liberar() completo.
const { sin, cos, abs, max, min, hypot, floor, PI } = Math

/** Centro da casa (círculo reservado de 17 m; estruturas sólidas ficam >= 20 m). */
export const CX = 2.5
export const CZ = 2.5

export const lim = (v, a = 0, b = 1) => min(b, max(a, v))
export const mistura = (a, b, t) => a + (b - a) * t
export function suave(a, b, x) {
  const t = lim((x - a) / (b - a || 1))
  return t * t * (3 - 2 * t)
}

/** Gerador determinístico Mulberry32. */
export function criarRng(seed = 1) {
  let s = (seed >>> 0) || 1
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Converte hex (0xrrggbb) em [r, g, b] linear aproximado para vertexColors. */
export function hexLin(hex) {
  const s = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  return [s(((hex >> 16) & 255) / 255), s(((hex >> 8) & 255) / 255), s((hex & 255) / 255)]
}

/** Interpola duas cores lineares [r, g, b]. */
export function mistCor(a, b, t) {
  const k = lim(t)
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

/** Ruído 2D determinístico suave (-1..1) para deformação orgânica de malhas. */
export function ruido2(x, z) {
  const xi = floor(x), zi = floor(z)
  const fx = x - xi, fz = z - zi
  const ux = fx * fx * (3 - 2 * fx)
  const uz = fz * fz * (3 - 2 * fz)
  const h = (ix, iz) => {
    const n = sin(ix * 127.1 + iz * 311.7) * 43758.5453
    return (n - floor(n)) * 2 - 1
  }
  const a = h(xi, zi), b = h(xi + 1, zi), c = h(xi, zi + 1), d = h(xi + 1, zi + 1)
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uz
}

export function fbm2(x, z) {
  return ruido2(x, z) * 0.62 + ruido2(x * 2.13 + 7.4, z * 2.13 - 3.9) * 0.28 + ruido2(x * 4.3 - 5.1, z * 4.3 + 9.2) * 0.10
}

/** Converte coordenadas polares relativas ao centro da casa (2.5, 2.5). */
export function pontoAnel(ang, dist) {
  return [CX + cos(ang) * dist, CZ + sin(ang) * dist]
}

/** Garante distância mínima ao centro da casa (2.5, 2.5). */
export function longeDaCasa(x, z, rMin = 21) {
  return hypot(x - CX, z - CZ) >= rMin
}

/** Acumulador de geometrias com cor por vértice e setIndex SEMPRE em array simples. */
export class BancoArredor {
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

  /** Rocha / pico / montanha orgânica deformada com cor por altura e ruído. */
  addRocha(cx, cy, cz, rx, ry, rz, corBase, corTopo, seed = 1, nu = 10, nv = 7, rug = 0.24, opt = {}) {
    const base = this.pos.length / 3
    const passo = nu + 1
    const achataBase = opt.achataBase ?? 0.35
    const crista = opt.crista ?? 0 // >0 afunila topo para pico ou estalagmite
    const achataTopo = opt.achataTopo ?? 0

    for (let j = 0; j <= nv; j++) {
      const v = j / nv
      const phi = v * PI
      const sp = sin(phi), cp = cos(phi)
      // Altura normalizada 0 (base) -> 1 (topo)
      const hNorm = 0.5 + 0.5 * cp
      const afin = crista > 0 ? mistura(1, 0.22, Math.pow(max(0.0001, hNorm), 1.4) * crista) : 1
      for (let i = 0; i <= nu; i++) {
        const u = i / nu
        const th = u * PI * 2
        const dx = cos(th) * sp, dz = -sin(th) * sp
        const n = fbm2(dx * 2.1 + seed * 3.7, dz * 2.1 + cp * 2.3 - seed * 1.9)
        const fac = 1 + n * rug
        let py = cp * ry * (1 + n * rug * 0.45)
        if (py < 0) py *= (1 - achataBase)
        if (achataTopo > 0 && py > ry * (1 - achataTopo)) {
          py = ry * (1 - achataTopo) + (py - ry * (1 - achataTopo)) * 0.22
        }
        const px = dx * rx * fac * afin
        const pz = dz * rz * fac * afin
        const c = mistCor(corBase, corTopo, lim(hNorm * 1.12 + n * 0.16))
        this._v(cx + px, cy + py, cz + pz, u * rx * 0.5, hNorm * ry * 0.5, c)
      }
    }
    for (let j = 0; j < nv; j++) {
      const r0 = base + j * passo, r1 = base + (j + 1) * passo
      for (let i = 0; i < nu; i++) {
        this.idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
      }
    }
    this.tris += nu * nv * 2
  }

  /** Tubo orgânico deformado ao longo de uma lista de pontos [x,y,z] (troncos, raízes, colunas, arcos). */
  addTuboOrg(pts, raios, m = 8, corFn, opt = {}) {
    const n = pts.length - 1
    if (n < 1) return
    const base = this.pos.length / 3
    const passo = m + 1
    const rug = opt.rug ?? 0.08
    const seed = opt.seed ?? 1.7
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
      const rVal = typeof raios === 'function'
        ? raios(t)
        : (Array.isArray(raios) ? raios[min(raios.length - 1, i)] : raios)

      for (let j = 0; j <= m; j++) {
        const u = j / m
        const g = u * PI * 2
        const def = 1 + rug * sin(g * 3 + t * 7.2 + seed) * cos(g * 2 - t * 4.1)
        const r = max(0.01, rVal * def)
        const dx = r * cos(g), dy = r * sin(g)
        const vx = pts[i][0] + lx * dx + ux * dy
        const vy = pts[i][1] + ly * dx + uy * dy
        const vz = pts[i][2] + lz * dx + uz * dy
        const c = typeof corFn === 'function' ? corFn(t, g, vy) : corFn
        this._v(vx, vy, vz, u * rVal * 3, comp * 0.5, c)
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
      this._v(pts[n][0], pts[n][1], pts[n][2], 0.5, comp * 0.5, c)
      for (let j = 0; j < m; j++) this.idx.push(ci, rU + j, rU + j + 1)
      this.tris += m
    }
  }

  /** Bloco esculpido e irregular (muralhas, casas, torres, ruínas — nunca caixa lisa!). */
  addBlocoOrg(cx, yBase, cz, w, h, d, rotY, corBase, corTopo, seed = 1, opt = {}) {
    const segX = opt.segX ?? 2
    const segY = opt.segY ?? 2
    const segZ = opt.segZ ?? 2
    const rug = opt.rug ?? 0.06
    const afin = opt.afin ?? 0.04 // leve afunilamento para cima
    const cr = cos(rotY), sr = sin(rotY)

    const pLocal = (lx, ly, lz) => {
      const hy = ly / (h || 1)
      const esc = 1 - hy * afin
      const n = ruido2(lx * 0.45 + seed * 4.1, ly * 0.55 + lz * 0.45 - seed * 2.3) * rug
      const x = lx * esc + n * (0.25 + 0.1 * w)
      const z = lz * esc + ruido2(lz * 0.45 - seed * 2.9, ly * 0.5 + seed) * rug * (0.25 + 0.1 * d)
      const y = yBase + ly + n * 0.08 * h
      return [cx + x * cr + z * sr, y, cz - x * sr + z * cr, hy]
    }

    const addFace = (su, sv, fn, inv = false) => {
      const base = this.pos.length / 3
      const passo = su + 1
      for (let j = 0; j <= sv; j++) {
        const v = j / sv
        for (let i = 0; i <= su; i++) {
          const u = i / su
          const [lx, ly, lz] = fn(u, v)
          const [wx, wy, wz, hy] = pLocal(lx, ly, lz)
          const c = mistCor(corBase, corTopo, lim(hy * 0.95 + 0.05 + ruido2(wx * 0.25, wz * 0.25) * 0.12))
          this._v(wx, wy, wz, u, v, c)
        }
      }
      for (let j = 0; j < sv; j++) {
        const r0 = base + j * passo, r1 = base + (j + 1) * passo
        for (let i = 0; i < su; i++) {
          if (!inv) this.idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
          else this.idx.push(r0 + i, r1 + i + 1, r0 + i + 1, r0 + i, r1 + i, r1 + i + 1)
        }
      }
      this.tris += su * sv * 2
    }

    const hw = w * 0.5, hd = d * 0.5
    // +Z (frente), -Z (trás), +X (direita), -X (esquerda), +Y (topo)
    addFace(segX, segY, (u, v) => [(u - 0.5) * w, v * h, hd], false)
    addFace(segX, segY, (u, v) => [(0.5 - u) * w, v * h, -hd], false)
    addFace(segZ, segY, (u, v) => [hw, v * h, (0.5 - u) * d], false)
    addFace(segZ, segY, (u, v) => [-hw, v * h, (u - 0.5) * d], false)
    if (opt.topo !== false) {
      addFace(segX, segZ, (u, v) => [(u - 0.5) * w, h, (0.5 - v) * d], false)
    }
  }

  /** Telhado de duas águas com beiral e leve curva orgânica (nunca prisma reto). */
  addTelhado(cx, yBase, cz, w, h, d, rotY, corBase, corTopo, seed = 1) {
    const cr = cos(rotY), sr = sin(rotY)
    const hw = w * 0.5, hd = d * 0.5
    const seg = 4
    const pM = (lx, ly, lz) => [cx + lx * cr + lz * sr, yBase + ly, cz - lx * sr + lz * cr]

    // Duas águas inclinadas com leve selamento na cumeeira
    for (const lado of [-1, 1]) {
      const base = this.pos.length / 3
      const passo = seg + 1
      for (let j = 0; j <= 3; j++) {
        const v = j / 3 // 0 = beiral, 1 = cumeeira
        for (let i = 0; i <= seg; i++) {
          const u = i / seg
          const lz = (u - 0.5) * d
          const sela = -sin(u * PI) * h * 0.08 * v
          const curva = sin(v * PI) * h * 0.07
          const lx = lado * hw * (1 - v)
          const ly = v * h - curva + sela + ruido2(u * 3 + seed, v * 3) * 0.06
          const [wx, wy, wz] = pM(lx, ly, lz)
          const c = mistCor(corBase, corTopo, lim(v * 0.9 + (lado > 0 ? 0.08 : -0.05)))
          this._v(wx, wy, wz, u * d * 0.5, v * h, c)
        }
      }
      for (let j = 0; j < 3; j++) {
        const r0 = base + j * passo, r1 = base + (j + 1) * passo
        for (let i = 0; i < seg; i++) {
          if (lado > 0) this.idx.push(r0 + i, r1 + i + 1, r0 + i + 1, r0 + i, r1 + i, r1 + i + 1)
          else this.idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
        }
      }
      this.tris += seg * 3 * 2
    }

    // Dois oitões triangulares fechando frente (+z) e trás (-z)
    for (const sz of [-1, 1]) {
      const base = this.pos.length / 3
      const p0 = pM(-hw * 0.95, 0, sz * hd * 0.96)
      const p1 = pM(hw * 0.95, 0, sz * hd * 0.96)
      const p2 = pM(0, h, sz * hd * 0.96)
      this._v(p0[0], p0[1], p0[2], 0, 0, corBase)
      this._v(p1[0], p1[1], p1[2], 1, 0, corBase)
      this._v(p2[0], p2[1], p2[2], 0.5, 1, corTopo)
      if (sz > 0) this.idx.push(base, base + 1, base + 2)
      else this.idx.push(base, base + 2, base + 1)
      this.tris += 1
    }
  }

  /** Telhado cônico curvado de torre (com ponta levemente torta, cor por altura). */
  addTelhadoTorre(cx, yBase, cz, raio, h, corBase, corTopo, seed = 1, lados = 9) {
    const base = this.pos.length / 3
    const aneis = 4
    const passo = lados + 1
    const tortoX = sin(seed * 3.1) * raio * 0.14
    const tortoZ = cos(seed * 2.7) * raio * 0.14

    for (let j = 0; j <= aneis; j++) {
      const v = j / aneis
      // Perfil côncavo de conto de fadas (nunca cone geométrico reto!)
      const r = max(0.02, raio * Math.pow(max(0.0001, 1 - v), 1.32))
      const y = yBase + v * h
      for (let i = 0; i <= lados; i++) {
        const u = i / lados
        const th = u * PI * 2
        const px = cx + cos(th) * r + tortoX * v * v
        const pz = cz - sin(th) * r + tortoZ * v * v
        const c = mistCor(corBase, corTopo, lim(v * 0.95 + sin(th * 2 + seed) * 0.08))
        this._v(px, y, pz, u * 2, v * 2, c)
      }
    }
    for (let j = 0; j < aneis; j++) {
      const r0 = base + j * passo, r1 = base + (j + 1) * passo
      for (let i = 0; i < lados; i++) {
        this.idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
      }
    }
    this.tris += lados * aneis * 2
  }

  /** Fita 3D dupla face (cascatas, rios de lava, bandeirolas, auroras, espuma). */
  addFita(pts, larguras, corFn, eixo = 'horizontal') {
    const n = pts.length - 1
    if (n < 1) return
    const base = this.pos.length / 3
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const p = pts[i]
      const w = Array.isArray(larguras) ? larguras[min(larguras.length - 1, i)] : larguras
      const p0 = pts[max(0, i - 1)], p1 = pts[min(n, i + 1)]
      const tx = p1[0] - p0[0], tz = p1[2] - p0[2]
      const m = hypot(tx, tz) || 1
      let ox = 0, oy = 0, oz = 0
      if (eixo === 'vertical') {
        oy = w * 0.5
      } else {
        ox = (-tz / m) * w * 0.5
        oz = (tx / m) * w * 0.5
      }
      const cA = typeof corFn === 'function' ? corFn(t, 0) : corFn
      const cB = typeof corFn === 'function' ? corFn(t, 1) : corFn
      this._v(p[0] - ox, p[1] - oy, p[2] - oz, 0, t, cA)
      this._v(p[0] + ox, p[1] + oy, p[2] + oz, 1, t, cB)
    }
    for (let i = 0; i < n; i++) {
      const r0 = base + i * 2, r1 = r0 + 2
      this.idx.push(r0, r0 + 1, r1 + 1, r0, r1 + 1, r1)
    }
    this.tris += n * 2
  }

  /** Grade de terreno / dunas / nuvens (fn(u, v) -> [x, y, z], corFn(u, v, x, y, z) -> [r,g,b]). */
  addGrade(nu, nv, posFn, corFn, inv = false) {
    const base = this.pos.length / 3
    const passo = nu + 1
    for (let j = 0; j <= nv; j++) {
      const v = j / nv
      for (let i = 0; i <= nu; i++) {
        const u = i / nu
        const p = posFn(u, v)
        const c = corFn(u, v, p[0], p[1], p[2])
        this._v(p[0], p[1], p[2], u, v, c)
      }
    }
    for (let j = 0; j < nv; j++) {
      const r0 = base + j * passo, r1 = base + (j + 1) * passo
      for (let i = 0; i < nu; i++) {
        if (!inv) this.idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
        else this.idx.push(r0 + i, r1 + i + 1, r1 + i, r0 + i, r0 + i + 1, r1 + i + 1)
      }
    }
    this.tris += nu * nv * 2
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

/**
 * Material pintado quente com ruído procedural de mundo (fases 5..11) que escurece
 * suavemente à noite via uniform compartilhado uNoite. Zero pow de base negativa!
 */
export function criarMatPintado(T, uNoite, opt = {}) {
  const escala = opt.escala ?? 0.09
  const manchas = opt.manchas ?? 0.24
  const tintaNoite = opt.tintaNoite ?? [0.22, 0.28, 0.44]
  const mat = new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: opt.roughness ?? 0.88,
    metalness: opt.metalness ?? 0.02,
    side: opt.side ?? T.FrontSide,
    transparent: Boolean(opt.transparent),
    opacity: opt.opacity ?? 1,
    depthWrite: opt.depthWrite ?? !opt.transparent,
  })
  const chave = opt.chave ?? `arr-pint-${escala}-${manchas}-${tintaNoite[0]}`
  mat.customProgramCacheKey = () => chave
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNoite = uNoite
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vArrPos;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vec4 arrWp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    arrWp = instanceMatrix * arrWp;
  #endif
  vArrPos = (modelMatrix * arrWp).xyz;`)
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec3 vArrPos;
        uniform float uNoite;
        float arrH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        float arrN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(arrH(i), arrH(i + vec3(1,0,0)), f.x), mix(arrH(i + vec3(0,1,0)), arrH(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(arrH(i + vec3(0,0,1)), arrH(i + vec3(1,0,1)), f.x), mix(arrH(i + vec3(0,1,1)), arrH(i + vec3(1,1,1)), f.x), f.y), f.z); }
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float n = arrN(vArrPos * ${escala.toFixed(4)}) * 0.65 + arrN(vArrPos * ${(escala * 2.4).toFixed(4)} + 4.3) * 0.35;
          // pincel fino e camadas nas encostas: de perto há pormenor, ao longe só a mancha grande
          float d = length(vArrPos - cameraPosition), perto = 1.0 - smoothstep(30.0, 110.0, d);
          vec3 gn = normalize(cross(dFdx(vArrPos), dFdy(vArrPos))); float cima = smoothstep(0.35, 0.8, abs(gn.y));
          float risca = arrN(vArrPos * vec3(1.6, 3.4, 1.6) + n * 5.0), fio = arrN(vArrPos * vec3(6.5, 2.0, 6.5));
          float camada = arrN(vec3(vArrPos.x * 0.12, vArrPos.y * 1.15 + n * 3.0, vArrPos.z * 0.12));
          diffuseColor.rgb *= mix(1.0, mix(0.70 + 0.55 * camada, 0.82 + 0.34 * risca, cima), 0.45 + 0.55 * perto) * (1.0 + (fio - 0.5) * 0.34 * perto);
          diffuseColor.rgb *= (1.0 - ${(manchas * 0.5).toFixed(3)} + n * ${manchas.toFixed(3)});
          vec3 escNoite = vec3(${tintaNoite[0].toFixed(3)}, ${tintaNoite[1].toFixed(3)}, ${tintaNoite[2].toFixed(3)});
          diffuseColor.rgb *= mix(vec3(1.0), escNoite, clamp(uNoite, 0.0, 1.0)); }`)
  }
  return mat
}

/** Material emissivo que acende à noite (janelas quentes, lanternas, brasas). */
export function criarMatAceso(T, corDia, corNoite, opt = {}) {
  return new T.MeshStandardMaterial({
    color: corDia,
    emissive: corNoite,
    emissiveIntensity: opt.diaForca ?? 0.12,
    roughness: opt.roughness ?? 0.55,
    metalness: 0.0,
    vertexColors: Boolean(opt.vertexColors),
    transparent: Boolean(opt.transparent),
    opacity: opt.opacity ?? 1,
    side: opt.side ?? T.FrontSide,
    depthWrite: opt.depthWrite ?? !opt.transparent,
  })
}

/** Cria malha estática e regista geometria e material para liberar(). */
export function adicionarMalha(T, grupo, geo, mat, nome, recursos, sombra = false) {
  const m = new T.Mesh(geo, mat)
  m.name = nome
  m.castShadow = sombra
  m.receiveShadow = false
  grupo.add(m)
  recursos.geos.add(geo)
  recursos.mats.add(mat)
  return m
}

/** Cria InstancedMesh com matrizes e cores por instância já preenchidas e regista recursos. */
export function criarInstanciasArredor(T, grupo, geo, mat, lista, nome, recursos) {
  const im = new T.InstancedMesh(geo, mat, lista.length)
  im.name = nome
  im.castShadow = false
  im.receiveShadow = false
  const m4 = new T.Matrix4()
  const q = new T.Quaternion()
  const eu = new T.Euler()
  const pos = new T.Vector3()
  const esc = new T.Vector3()
  const cor = new T.Color()
  const temCor = lista.some((it) => it.cor != null)

  for (let i = 0; i < lista.length; i++) {
    const it = lista[i]
    pos.set(it.x, it.y, it.z)
    eu.set(it.rx || 0, it.ry || 0, it.rz || 0)
    q.setFromEuler(eu)
    esc.set(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1)
    m4.compose(pos, q, esc)
    im.setMatrixAt(i, m4)
    if (temCor) {
      cor.setHex(it.cor ?? 0xffffff)
      im.setColorAt(i, cor)
    }
  }
  im.instanceMatrix.needsUpdate = true
  if (im.instanceColor) im.instanceColor.needsUpdate = true
  grupo.add(im)
  recursos.geos.add(geo)
  recursos.mats.add(mat)
  return im
}

/** Cria saco de rastreamento de recursos e função liberar() segura. */
export function criarRecursos() {
  const geos = new Set()
  const mats = new Set()
  return {
    geos,
    mats,
    liberar() {
      for (const g of geos) g?.dispose?.()
      for (const m of mats) m?.dispose?.()
      geos.clear()
      mats.clear()
    },
  }
}

/**
 * Cria partículas GPU em InstancedMesh (folhas, neve, faíscas, fumo, pirilampos, areia, balões).
 * ZERO alocações em atualizar(); calmo=true reduz para metade e abranda o movimento.
 * Usa vColor.rgb seguro (nunca assume vec3).
 */
export function criarParticulasGPU(T, grupo, geoBase, qtd, cfg, recursos) {
  const geo = geoBase
  const rng = criarRng(cfg.seed || 77)
  const fases = new Float32Array(qtd)
  const centros = new Float32Array(qtd * 3)
  const escalas = new Float32Array(qtd)
  const ra = cfg.rMin ?? 4
  const rb = cfg.rMax ?? 65
  const y0 = cfg.yMin ?? 0.5
  const y1 = cfg.yMax ?? 18

  const m4 = new T.Matrix4()
  const idQ = new T.Quaternion()
  const p0 = new T.Vector3()
  const s1 = new T.Vector3(1, 1, 1)

  for (let i = 0; i < qtd; i++) {
    const ang = rng() * PI * 2
    const dist = ra + Math.sqrt(rng()) * (rb - ra)
    centros[i * 3] = CX + cos(ang) * dist
    centros[i * 3 + 1] = y0 + rng() * (y1 - y0)
    centros[i * 3 + 2] = CZ + sin(ang) * dist
    fases[i] = rng()
    escalas[i] = (cfg.escMin ?? 0.7) + rng() * ((cfg.escMax ?? 1.35) - (cfg.escMin ?? 0.7))
  }
  geo.setAttribute('aFase', new T.InstancedBufferAttribute(fases, 1))
  geo.setAttribute('aCentro', new T.InstancedBufferAttribute(centros, 3))
  geo.setAttribute('aEsc', new T.InstancedBufferAttribute(escalas, 1))

  const uFase = { value: 0 }
  const uNoite = { value: 0 }
  const modo = cfg.modo || 'cai' // 'cai' | 'sobe' | 'flutua' | 'vento' | 'circula'
  const alturaCiclo = max(1, (y1 - y0))
  const corDia = cfg.corDia ?? [0.95, 0.92, 0.85]
  const corNoite = cfg.corNoite ?? corDia
  const ampX = cfg.ampX ?? 2.4
  const ampY = cfg.ampY ?? 1.2
  const velCiclo = cfg.velCiclo ?? 0.14
  const alfaDia = cfg.alfaDia ?? 0.85
  const alfaNoite = cfg.alfaNoite ?? alfaDia

  let movGLSL = ''
  if (modo === 'cai') {
    movGLSL = `
      float cy = fract(aFase - uFase * ${velCiclo.toFixed(4)});
      vec3 wp = vec3(
        aCentro.x + sin(uFase * 1.1 + aFase * 25.13) * ${ampX.toFixed(3)},
        ${y0.toFixed(2)} + cy * ${alturaCiclo.toFixed(2)},
        aCentro.z + cos(uFase * 0.9 + aFase * 19.7) * ${ampX.toFixed(3)}
      );
      float ang = uFase * 1.4 + aFase * 12.56;
      float ca = cos(ang), sa = sin(ang);
      vec3 lp = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);
      float borda = smoothstep(0.0, 0.12, cy) * smoothstep(1.0, 0.86, cy);
      vAlfa = borda;
    `
  } else if (modo === 'sobe') {
    movGLSL = `
      float cy = fract(aFase + uFase * ${velCiclo.toFixed(4)});
      vec3 wp = vec3(
        aCentro.x + sin(uFase * 0.8 + aFase * 21.0 + cy * 4.0) * ${ampX.toFixed(3)},
        ${y0.toFixed(2)} + cy * ${alturaCiclo.toFixed(2)},
        aCentro.z + cos(uFase * 0.7 + aFase * 17.3 + cy * 3.5) * ${ampX.toFixed(3)}
      );
      vec3 lp = p * (0.7 + 0.6 * sin(cy * 3.14159));
      vAlfa = smoothstep(0.0, 0.15, cy) * smoothstep(1.0, 0.75, cy);
    `
  } else if (modo === 'vento') {
    movGLSL = `
      float cy = fract(aFase + uFase * ${velCiclo.toFixed(4)});
      vec3 wp = vec3(
        ${(CX - rb).toFixed(2)} + cy * ${(rb * 2).toFixed(2)},
        aCentro.y + sin(uFase * 1.5 + aFase * 18.0 + cy * 6.28318) * ${ampY.toFixed(3)},
        aCentro.z + cos(uFase * 0.7 + aFase * 14.0) * ${ampX.toFixed(3)}
      );
      vec3 lp = p;
      vAlfa = smoothstep(0.0, 0.14, cy) * smoothstep(1.0, 0.86, cy);
    `
  } else if (modo === 'circula') {
    movGLSL = `
      float rC = length(aCentro.xz - vec2(${CX.toFixed(2)}, ${CZ.toFixed(2)}));
      float ang0 = atan(aCentro.z - ${CZ.toFixed(2)}, aCentro.x - ${CX.toFixed(2)});
      float ang = ang0 + uFase * ${velCiclo.toFixed(4)} * (0.75 + 0.5 * aFase);
      vec3 wp = vec3(
        ${CX.toFixed(2)} + cos(ang) * rC,
        aCentro.y + sin(uFase * 1.2 + aFase * 15.0) * ${ampY.toFixed(3)},
        ${CZ.toFixed(2)} + sin(ang) * rC
      );
      // Orientado na tangente do voo com batida suave de asas (p.x = envergadura)
      float bate = sin(uFase * 6.5 + aFase * 31.4) * 0.34 * abs(p.x);
      vec3 bp = vec3(p.x, p.y + bate, p.z);
      float ca = cos(ang), sa = sin(ang);
      vec3 lp = vec3(bp.x * ca - bp.z * sa, bp.y, bp.x * sa + bp.z * ca);
      vAlfa = 1.0;
    `
  } else {
    // 'flutua' (pirilampos / balões suaves)
    movGLSL = `
      vec3 wp = vec3(
        aCentro.x + sin(uFase * 0.75 + aFase * 22.0) * ${ampX.toFixed(3)},
        aCentro.y + sin(uFase * 1.05 + aFase * 17.0) * ${ampY.toFixed(3)},
        aCentro.z + cos(uFase * 0.65 + aFase * 19.0) * ${ampX.toFixed(3)}
      );
      float pulso = 0.78 + 0.22 * sin(uFase * 2.2 + aFase * 31.4);
      vec3 lp = p * pulso;
      vAlfa = 0.75 + 0.25 * pulso;
    `
  }

  const mat = new T.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: Boolean(cfg.depthWrite),
    side: T.DoubleSide,
    blending: cfg.aditivo ? T.AdditiveBlending : T.NormalBlending,
    uniforms: { uFase, uNoite },
    vertexShader: `
      attribute float aFase;
      attribute vec3 aCentro;
      attribute float aEsc;
      uniform float uFase;
      varying float vAlfa;
      varying vec3 vCorV;
      void main() {
        vec3 p = position * aEsc;
        ${movGLSL}
        vCorV = color.rgb;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(wp + lp, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNoite;
      varying float vAlfa;
      varying vec3 vCorV;
      void main() {
        vec3 cDia = vec3(${corDia[0].toFixed(3)}, ${corDia[1].toFixed(3)}, ${corDia[2].toFixed(3)});
        vec3 cNoi = vec3(${corNoite[0].toFixed(3)}, ${corNoite[1].toFixed(3)}, ${corNoite[2].toFixed(3)});
        vec3 base = mix(cDia, cNoi, clamp(uNoite, 0.0, 1.0)) * vCorV;
        float alfa = vAlfa * mix(${alfaDia.toFixed(3)}, ${alfaNoite.toFixed(3)}, clamp(uNoite, 0.0, 1.0));
        if (alfa < 0.015) discard;
        gl_FragColor = vec4(base, clamp(alfa, 0.0, 0.96));
      }
    `,
  })

  const im = new T.InstancedMesh(geo, mat, qtd)
  im.name = cfg.nome || 'arr-particulas'
  im.frustumCulled = false
  for (let i = 0; i < qtd; i++) {
    p0.set(0, 0, 0)
    m4.compose(p0, idQ, s1)
    im.setMatrixAt(i, m4)
  }
  im.instanceMatrix.needsUpdate = true
  grupo.add(im)
  recursos.geos.add(geo)
  recursos.mats.add(mat)

  let faseAcum = 0
  return {
    mesh: im,
    atualizar(dt, noite, calmo) {
      const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
      faseAcum += d * (calmo ? 0.35 : 1.0)
      uFase.value = faseAcum
      uNoite.value = lim(Number.isFinite(noite) ? noite : 0)
      im.count = calmo ? max(1, floor(qtd * 0.5)) : qtd
    },
  }
}

/** Constrói geometria leve de pássaro/gaivota com asas abertas (para criarParticulasGPU modo 'circula'). */
export function geoPassaro(T, corCorpo, corAsa) {
  const b = new BancoArredor()
  // Corpo alongado em +z
  b.addTuboOrg([[0, 0, -0.42], [0, 0.04, 0], [0, 0.02, 0.38]], [0.04, 0.11, 0.03], 5, () => corCorpo)
  // Duas asas arqueadas ao longo de X (o shader bate p.y proporcional a abs(p.x)!)
  b.addFita([[-1.15, 0.08, -0.05], [-0.55, 0.12, 0.08], [0, 0.05, 0.05], [0.55, 0.12, 0.08], [1.15, 0.08, -0.05]],
    [0.14, 0.34, 0.38, 0.34, 0.14], (t) => mistCor(corAsa, corCorpo, sin(t * PI) * 0.5))
  return b.construirGeo(T)
}

/** Constrói geometria leve de folha/pétala/floco/faísca. */
export function geoParticulaSimples(T, rx, ry, rz, cor = [1, 1, 1], tipo = 'elipse') {
  const b = new BancoArredor()
  if (tipo === 'folha') {
    b.addFita([[0, 0, -rz], [0, ry * 0.4, 0], [0, 0, rz]], [rx * 0.2, rx * 2, rx * 0.15], () => cor)
  } else {
    b.addRocha(0, 0, 0, rx, ry, rz, cor, cor, 1.3, 6, 4, 0.08, { achataBase: 0 })
  }
  return b.construirGeo(T)
}
