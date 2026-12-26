// Base partilhada das peças 3D de "Olhos de bicho" (O Segredo das Oito Ilhas).
// Foco em qualidade de curta distância (câmera a centímetros): superfícies curvas contínuas,
// texturas procedurais em canvas (pelo em camadas, penas, asas com nervuras, barbatanas, folhas),
// materiais MeshStandardMaterial com contraluz (subsurface), vento e musgo, setIndex em array simples,
// zero Math.random sem semente, pow() só com base positiva e desligar() com contagem de referências.
import {
  criarRng, hexLin, mistCor, lim, mistura, suave, ruido2, fbm2,
} from '../../casa/arredores/base.js'

export { criarRng, hexLin, mistCor, lim, mistura, suave, ruido2, fbm2 }

const { sin, cos, abs, max, min, hypot, PI } = Math

/** Acumulador de geometria de alto detalhe para curta distância (setIndex SEMPRE em array simples). */
export class BancoOlhos {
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

  /** Superfície paramétrica suave com costura opcional em U para zero arestas visíveis de perto. */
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
        this._v(p[0], p[1], p[2], opt.uvFn ? opt.uvFn(u, v)[0] : u, opt.uvFn ? opt.uvFn(u, v)[1] : v, c)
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

  /** Tubo orgânico contínuo ao longo de pontos [x,y,z], com seção elíptica opcional e normais para fora. */
  addTubo(pts, raios, m = 10, corFn, opt = {}) {
    const n = pts.length - 1
    if (n < 1) return
    const base = this.pos.length / 3
    const passo = m + 1
    const rug = opt.rug ?? 0
    const seed = opt.seed ?? 1.3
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
      const rr = typeof raios === 'function' ? raios(t) : (Array.isArray(raios) ? raios[min(raios.length - 1, i)] : raios)
      const rx0 = Array.isArray(rr) ? rr[0] : rr
      const ry0 = Array.isArray(rr) ? rr[1] : rr

      for (let j = 0; j <= m; j++) {
        const u = j / m
        const g = u * PI * 2
        const def = rug ? (1 + rug * sin(g * 3 + t * 8.0 + seed) * cos(g * 2 - t * 4.5)) : 1
        const dx = max(0.0005, rx0 * def) * cos(g)
        const dy = max(0.0005, ry0 * def) * sin(g)
        const vx = pts[i][0] + lx * dx + ux * dy
        const vy = pts[i][1] + ly * dx + uy * dy
        const vz = pts[i][2] + lz * dx + uz * dy
        const c = typeof corFn === 'function' ? corFn(t, g, vy) : corFn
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

  /** Elipsoide orgânico suave com rotação e relevo opcional (dedos, unhas, olhos, frutas, corpos). */
  addElipsoide(cx, cy, cz, rx, ry, rz, corFn, opt = {}) {
    const segU = opt.segU ?? 12
    const segV = opt.segV ?? 8
    const rotX = opt.rotX ?? 0
    const rotY = opt.rotY ?? 0
    const rotZ = opt.rotZ ?? 0
    const rug = opt.rug ?? 0
    const seed = opt.seed ?? 1.7
    const cxR = cos(rotX), sxR = sin(rotX)
    const cyR = cos(rotY), syR = sin(rotY)
    const czR = cos(rotZ), szR = sin(rotZ)

    this.addSuperficie(segU, segV, (u, v) => {
      const phi = v * PI, th = u * PI * 2
      const sp = sin(phi), cp = cos(phi)
      const n = rug ? 1 + rug * fbm2(cos(th) * sp * 2.2 + seed, sin(th) * sp * 2.2 + cp * 2.2) : 1
      const x = cos(th) * sp * rx * n
      const y = cp * ry * n
      const z = -sin(th) * sp * rz * n
      const x1 = x * czR - y * szR, y1 = x * szR + y * czR
      const y2 = y1 * cxR - z * sxR, z2 = y1 * sxR + z * cxR
      const x3 = x1 * cyR + z2 * syR, z3 = -x1 * syR + z2 * cyR
      return [cx + x3, cy + y2, cz + z3]
    }, corFn)
  }

  /** Cartão curvado de pelo/pena/folha com UVs 0..1 (para alphaTest em camadas!). */
  addCartao(cx, cy, cz, larg, alt, rx, ry, rz, corBase, corPonta, dobra = 0.22, segV = 3) {
    const base = this.pos.length / 3
    const cxR = cos(rx), sxR = sin(rx), cyR = cos(ry), syR = sin(ry), czR = cos(rz), szR = sin(rz)
    for (let j = 0; j <= segV; j++) {
      const v = j / segV
      for (let i = 0; i <= 2; i++) {
        const u = i / 2
        const lx = (u - 0.5) * larg
        const ly = v * alt
        const lz = -v * v * alt * dobra - abs(u - 0.5) * larg * 0.14
        const x1 = lx * czR - ly * szR, y1 = lx * szR + ly * czR
        const y2 = y1 * cxR - lz * sxR, z2 = y1 * sxR + lz * cxR
        const x3 = x1 * cyR + z2 * syR, z3 = -x1 * syR + z2 * cyR
        const c = mistCor(corBase, corPonta, v)
        this._v(cx + x3, cy + y2, cz + z3, u, v, c)
      }
    }
    for (let j = 0; j < segV; j++) {
      const r0 = base + j * 3, r1 = base + (j + 1) * 3
      for (let i = 0; i < 2; i++) {
        this.idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
      }
    }
    this.tris += segV * 4
  }

  /** Pétala 3D com espessura real, curvatura suave e nervura central (para flores gigantes de perto). */
  addPetala(cx, cy, cz, yaw, incl, comp, larg, esp, curva, corBase, corPonta, corNerv = null, redonda = 0) {
    const nu = redonda > 1 ? 9 : 4, nv = redonda > 1 ? 10 : redonda ? 7 : 5
    const cyR = cos(yaw), syR = sin(yaw)
    const ci = cos(incl), si = sin(incl)
    const cn = corNerv || mistCor(corBase, corPonta, 0.35)

    const pM = (lx, ly, lz) => {
      // Inclina no eixo X local e gira no eixo Y
      const y1 = ly * ci - lz * si
      const z1 = ly * si + lz * ci
      return [cx + lx * cyR + z1 * syR, cy + y1, cz - lx * syR + z1 * cyR]
    }

    const forma = (u, v, lado) => {
      // u = 0..1 largura (-0,5..+0,5), v = 0..1 comprimento da base até a ponta
      const s = (u - 0.5) * 2 // -1..+1
      const perfilL = redonda ? Math.pow(max(0.0001, v), 0.55) * Math.sqrt(max(0, 1 - Math.pow(v, redonda > 1 ? 5 : 4))) * (redonda > 1 ? 1 + 0.05 * sin(s * 9 + v * 5) : 1) + 0.04 : sin(Math.pow(max(0.0001, v), 0.72) * PI)
      const lx = s * larg * 0.5 * perfilL
      const zArc = v * comp
      const calha = (1 - s * s) * larg * 0.08 * sin(v * PI)
      const nerv = (1 - min(1, abs(s) * 4.5)) * esp * 0.55 * (1 - v * 0.5)
      const yArc = sin(v * PI * 0.85) * curva * comp - v * v * curva * comp * 0.45
      const yEsp = lado * (esp * 0.5 * (1 - v * 0.65) * (1 - s * s * 0.6) + (lado > 0 ? nerv : 0))
      return pM(lx, yArc + calha + yEsp, zArc)
    }

    // Face superior (+1) e inferior (-1) para espessura real de perto
    for (const lado of [1, -1]) {
      this.addSuperficie(nu, nv, (u, v) => forma(u, v, lado), (u, v) => {
        const s = abs((u - 0.5) * 2)
        const baseC = mistCor(corBase, corPonta, lim(v * 1.05))
        return s < 0.16 ? mistCor(baseC, cn, (1 - s / 0.16) * 0.45) : baseC
      }, { inverter: lado < 0 })
    }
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

/** Cria textura procedural determinística em canvas (segura sem DOM em testes headless). */
function criarCanvasTex(T, w, h, desenhar, srgb = true) {
  if (typeof document === 'undefined') return null
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext?.('2d')
  if (!ctx) return null
  desenhar(ctx, w, h)
  const tex = new T.CanvasTexture(cv)
  if (srgb) tex.colorSpace = T.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/** Cartão de tufo de pelo (alphaTest) — fios finos e macios em camadas (esquilo e abelha). */
export function texPelo(T, seed = 11) {
  return criarCanvasTex(T, 128, 128, (ctx, w, h) => {
    const rng = criarRng(seed)
    ctx.clearRect(0, 0, w, h)
    // Base densa na raiz (em baixo) afinando em 38 fios curvos até o topo
    for (let i = 0; i < 42; i++) {
      const x0 = w * (0.16 + rng() * 0.68)
      const comp = h * (0.48 + rng() * 0.48)
      const curva = (rng() - 0.5) * w * 0.28
      const esp = 3.2 + rng() * 4.2
      const br = Math.round(188 + rng() * 64)
      ctx.strokeStyle = `rgb(${br},${Math.round(br * 0.96)},${Math.round(br * 0.90)})`
      ctx.lineWidth = esp
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x0, h * 0.98)
      ctx.quadraticCurveTo(x0 + curva * 0.5, h * 0.98 - comp * 0.55, x0 + curva, h * 0.98 - comp)
      ctx.stroke()
    }
  })
}

/** Cartão de pena detalhada com raque central e barbas finas (gaio-azul). */
export function texPena(T, seed = 23) {
  return criarCanvasTex(T, 128, 128, (ctx, w, h) => {
    const rng = criarRng(seed)
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#e8edf2'
    ctx.beginPath()
    ctx.moveTo(w * 0.5, h * 0.96)
    ctx.bezierCurveTo(w * 0.14, h * 0.72, w * 0.12, h * 0.24, w * 0.5, h * 0.04)
    ctx.bezierCurveTo(w * 0.88, h * 0.24, w * 0.86, h * 0.72, w * 0.5, h * 0.96)
    ctx.fill()
    // Barbas finas e leve recorte nas bordas
    for (let i = 0; i < 34; i++) {
      const y = h * (0.10 + (i / 34) * 0.80)
      const larg = sin((i / 34) * PI) * w * 0.36
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(180,196,214,0.65)' : 'rgba(255,255,255,0.55)'
      ctx.lineWidth = 1.6 + rng() * 0.8
      ctx.beginPath()
      ctx.moveTo(w * 0.5, y)
      ctx.lineTo(w * 0.5 - larg, y - 8)
      ctx.moveTo(w * 0.5, y)
      ctx.lineTo(w * 0.5 + larg, y - 8)
      ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.moveTo(w * 0.5, h * 0.95)
    ctx.lineTo(w * 0.5, h * 0.08)
    ctx.stroke()
  })
}

/** Textura de asa de abelha translúcida com células de nervuras delicadas. */
export function texAsaAbelha(T) {
  return criarCanvasTex(T, 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    const grad = ctx.createRadialGradient(w * 0.25, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.52)
    grad.addColorStop(0, 'rgba(255,248,224,0.62)')
    grad.addColorStop(0.65, 'rgba(224,244,255,0.34)')
    grad.addColorStop(1, 'rgba(255,240,210,0.08)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(w * 0.06, h * 0.55)
    ctx.bezierCurveTo(w * 0.24, h * 0.08, w * 0.86, h * 0.08, w * 0.95, h * 0.44)
    ctx.bezierCurveTo(w * 0.96, h * 0.78, w * 0.45, h * 0.92, w * 0.06, h * 0.55)
    ctx.fill()
    // Nervuras de quitina dourada-escura
    ctx.strokeStyle = 'rgba(92,66,34,0.68)'
    ctx.lineWidth = 2.2
    ctx.stroke()
    const nervs = [
      [[0.08, 0.54], [0.48, 0.28], [0.88, 0.36]],
      [[0.08, 0.54], [0.54, 0.52], [0.90, 0.54]],
      [[0.12, 0.56], [0.46, 0.72], [0.76, 0.72]],
      [[0.48, 0.28], [0.54, 0.52], [0.46, 0.72]],
      [[0.68, 0.32], [0.72, 0.54], [0.64, 0.72]],
    ]
    ctx.lineWidth = 1.6
    for (const seg of nervs) {
      ctx.beginPath()
      ctx.moveTo(seg[0][0] * w, seg[0][1] * h)
      for (let k = 1; k < seg.length; k++) ctx.lineTo(seg[k][0] * w, seg[k][1] * h)
      ctx.stroke()
    }
  })
}

/** Textura de barbatana translúcida com raios radiais finos (peixe). */
export function texBarbatana(T) {
  return criarCanvasTex(T, 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    const grad = ctx.createLinearGradient(0, h, w, 0)
    grad.addColorStop(0, 'rgba(255,244,224,0.88)')
    grad.addColorStop(0.55, 'rgba(255,232,202,0.52)')
    grad.addColorStop(1, 'rgba(255,250,240,0.12)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(w * 0.08, h * 0.88)
    ctx.bezierCurveTo(w * 0.06, h * 0.22, w * 0.54, h * 0.04, w * 0.94, h * 0.24)
    ctx.bezierCurveTo(w * 0.96, h * 0.68, w * 0.56, h * 0.94, w * 0.08, h * 0.88)
    ctx.fill()
    // 11 raios cartilaginosos curvados
    for (let i = 0; i < 11; i++) {
      const f = i / 10
      ctx.strokeStyle = 'rgba(255,246,228,0.72)'
      ctx.lineWidth = 2.0 - f * 0.5
      ctx.beginPath()
      ctx.moveTo(w * 0.10, h * 0.85)
      const ex = w * (0.22 + f * 0.70)
      const ey = h * (0.14 + f * 0.62)
      ctx.quadraticCurveTo(w * (0.24 + f * 0.32), h * (0.44 + f * 0.22), ex, ey)
      ctx.stroke()
    }
  })
}

/** Textura de ramo/cacho de folhas (alphaTest) para copas de outono e raminhos nas árvores. */
export function texFolhaCopa(T, seed = 41) {
  return criarCanvasTex(T, 128, 128, (ctx, w, h) => {
    const rng = criarRng(seed)
    ctx.clearRect(0, 0, w, h)
    // 9 folhas ovais agrupadas num raminho vivo
    const folhas = [
      [0.50, 0.22, 0.0, 22, 34], [0.28, 0.34, -0.55, 20, 32], [0.72, 0.34, 0.55, 20, 32],
      [0.20, 0.56, -0.95, 19, 30], [0.80, 0.56, 0.95, 19, 30], [0.36, 0.68, -0.42, 20, 30],
      [0.64, 0.68, 0.42, 20, 30], [0.50, 0.50, 0.1, 22, 32], [0.50, 0.82, 0.0, 16, 24],
    ]
    for (const [fx, fy, ang, rx, ry] of folhas) {
      ctx.save()
      ctx.translate(fx * w, fy * h)
      ctx.rotate(ang + (rng() - 0.5) * 0.2)
      const v = Math.round(212 + rng() * 42)
      ctx.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`
      ctx.beginPath()
      ctx.moveTo(0, ry * 0.55)
      ctx.bezierCurveTo(-rx, ry * 0.15, -rx * 0.85, -ry * 0.45, 0, -ry * 0.65)
      ctx.bezierCurveTo(rx * 0.85, -ry * 0.45, rx, ry * 0.15, 0, ry * 0.55)
      ctx.fill()
      ctx.strokeStyle = 'rgba(130,130,115,0.45)'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(0, ry * 0.45)
      ctx.lineTo(0, -ry * 0.50)
      ctx.stroke()
      ctx.restore()
    }
  })
}

/**
 * MeshStandardMaterial orgânico (recebe luz e sombra da cena) com contraluz (subsurface),
 * ruído fino de superfície e musgo opcional. Zero pow() de base negativa!
 */
export function criarMatOrganico(T, opt = {}) {
  const mat = new T.MeshStandardMaterial({
    color: opt.color ?? 0xffffff,
    vertexColors: opt.vertexColors ?? true,
    roughness: opt.roughness ?? 0.78,
    metalness: opt.metalness ?? 0.02,
    side: opt.side ?? T.FrontSide,
    transparent: Boolean(opt.transparent),
    opacity: opt.opacity ?? 1,
    alphaTest: opt.alphaTest ?? 0,
    depthWrite: opt.depthWrite ?? !opt.transparent,
    ...(opt.map ? { map: opt.map } : {}),
    ...(opt.emissive != null ? { emissive: opt.emissive, emissiveIntensity: opt.emissiveIntensity ?? 0.5 } : {}),
  })
  const luzPassa = opt.luzPassa ?? 0
  const ruido = opt.ruido ?? 0
  const escalaR = opt.escalaR ?? 6.0
  const musgo = opt.musgo ?? 0
  if (!luzPassa && !ruido && !musgo) return mat

  const chave = `olhos-org-${luzPassa}-${ruido}-${escalaR}-${musgo}-${opt.chave || ''}`
  mat.customProgramCacheKey = () => chave
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vOlPos, vOlNor;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 olWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          olWp = instanceMatrix * olWp;
        #endif
        vOlPos = (modelMatrix * olWp).xyz;
        vOlNor = normalize(mat3(modelMatrix) * objectNormal);`)
    let fr = s.fragmentShader.replace('void main() {', `varying vec3 vOlPos, vOlNor;
      float olH(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      float olN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(olH(i), olH(i + vec3(1,0,0)), f.x), mix(olH(i + vec3(0,1,0)), olH(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(olH(i + vec3(0,0,1)), olH(i + vec3(1,0,1)), f.x), mix(olH(i + vec3(0,1,1)), olH(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {`)

    if (ruido || musgo) {
      fr = fr.replace('#include <color_fragment>', `#include <color_fragment>
        { float n = olN(vOlPos * ${escalaR.toFixed(3)}) * 0.65 + olN(vOlPos * ${(escalaR * 2.5).toFixed(3)} + 3.1) * 0.35;
          ${ruido ? `diffuseColor.rgb *= (1.0 - ${(ruido * 0.5).toFixed(3)} + n * ${ruido.toFixed(3)});` : ''}
          ${musgo ? `float mk = smoothstep(0.32, 0.78, vOlNor.y + (n - 0.5) * 0.65); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.24, 0.07) * (0.75 + 0.5 * n), mk * ${musgo.toFixed(3)});` : ''} }`)
    }
    if (luzPassa) {
      fr = fr.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_OlhosLuz(const in IncidentLight l, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial mt, inout ReflectedLight rl) {
          RE_Direct_Physical(l, gp, gn, gv, gc, mt, rl);
          float a = clamp(dot(0.0 - gn, l.direction) * 0.72 + 0.28, 0.0, 1.0);
          float vDot = clamp(dot(0.0 - gv, l.direction), 0.0, 1.0);
          float b = vDot * vDot * vDot;
          rl.directDiffuse += l.color * mt.diffuseColor * vec3(1.22, 1.12, 0.58) * RECIPROCAL_PI * (a * 0.75 + b * 1.15) * ${luzPassa.toFixed(3)};
        }
        #undef RE_Direct
        #define RE_Direct RE_OlhosLuz`)
    }
    s.fragmentShader = fr
  }
  return mat
}

/** Cria malha padrão configurada para receber luz e sombra. */
export function malha(T, geo, mat, nome, sombra = true) {
  const m = new T.Mesh(geo, mat)
  m.name = nome
  m.castShadow = sombra
  m.receiveShadow = true
  return m
}

/** Gestor de recursos próprios para desligar() seguro (libera geos, mats e texturas). */
export function criarColetor() {
  const geos = new Set()
  const mats = new Set()
  const texs = new Set()
  return {
    g(geo) { if (geo) geos.add(geo); return geo },
    m(mat) { if (mat) mats.add(mat); return mat },
    t(tex) { if (tex) texs.add(tex); return tex },
    desligar() {
      for (const x of geos) x?.dispose?.()
      for (const x of mats) x?.dispose?.()
      for (const x of texs) x?.dispose?.()
      geos.clear()
      mats.clear()
      texs.clear()
    },
  }
}

/** Cache partilhado por módulo com contagem de referências (ideal para 14 abelhas / 40 peixinhos / bolotas). */
export function criarCachePartilhado(construir) {
  let dados = null
  let refs = 0
  return {
    adquirir(T) {
      if (!dados) dados = construir(T)
      refs++
      return dados
    },
    liberar() {
      refs = max(0, refs - 1)
      if (refs === 0 && dados) {
        dados.col?.desligar?.()
        dados = null
      }
    },
  }
}
