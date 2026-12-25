// Base local das peças 3D da Luta de Legumes (Valdora — O Segredo das Oito Ilhas):
// BancoLuta e BancoPeleLuta com setIndex sempre em array simples, texturas canvas procedurais
// leves (sem ficheiros novos) para casca natural dos 4 legumes, zero pow de número negativo
// em shaders e zero sinais negativos colados em GLSL.
export {
  criarRng, criarQuadro, quadroEm,
  hexLin, mistCor, envelhecer, brilhoVivo,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, mistura, suave, cap, curva3, malhaPeca,
} from '../../fase6/pecas/base6.js'
import {
  envelhecer, criarMatPanoCor, criarMatMadeiraCor,
  criarMatCeramica, criarMatFerro,
} from '../../fase6/pecas/base6.js'

const { sin, cos, abs, max, min, hypot, PI } = Math

/** Acumulador de geometria com cor por vértice e setIndex SEMPRE em array simples. */
export class BancoLuta {
  constructor() {
    this.pos = []
    this.uv = []
    this.cor = []
    this.idx = []
    this.tris = 0
  }

  anexar(pos, uv, cor, idx) {
    const off = this.pos.length / 3
    for (let i = 0; i < pos.length; i++) this.pos.push(pos[i])
    for (let i = 0; i < uv.length; i++) this.uv.push(uv[i])
    for (let i = 0; i < cor.length; i++) this.cor.push(cor[i])
    for (let i = 0; i < idx.length; i++) this.idx.push(idx[i] + off)
    this.tris += idx.length / 3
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

/** Acumulador de malha orgânica SkinnedMesh (para braços com cotovelo e pernas com joelho sem quebra). */
export class BancoPeleLuta {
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

  /** Tubo contínuo orgânico com pesos suaves de osso e costura suave. */
  addTubo(n, m, linhaFn, raioFn, corFn, pesoFn, opt = {}) {
    const base = this.pos.length / 3
    const passo = m + 1
    const fecharIni = opt.fecharIni ?? true
    const fecharFim = opt.fecharFim ?? true
    const P = []
    for (let i = 0; i <= n; i++) P.push(linhaFn(i / n))

    let tx0 = P[1].x - P[0].x, ty0 = P[1].y - P[0].y, tz0 = P[1].z - P[0].z
    const tm0 = hypot(tx0, ty0, tz0) || 1
    tx0 /= tm0; ty0 /= tm0; tz0 /= tm0
    const rX = abs(ty0) < 0.9 ? 0 : 1, rY = abs(ty0) < 0.9 ? 1 : 0
    let lx = rY * tz0, ly = -rX * tz0, lz = rX * ty0 - rY * tx0
    const lm0 = hypot(lx, ly, lz) || 1
    lx /= lm0; ly /= lm0; lz /= lm0

    let comp = 0
    const tangs = []
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const p0 = P[max(0, i - 1)], p1 = P[min(n, i + 1)]
      let tx = p1.x - p0.x, ty = p1.y - p0.y, tz = p1.z - p0.z
      const tm = hypot(tx, ty, tz) || 1
      tx /= tm; ty /= tm; tz /= tm
      tangs.push([tx, ty, tz])
      if (i > 0) {
        comp += hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y, P[i].z - P[i - 1].z)
        const dot = lx * tx + ly * ty + lz * tz
        lx -= tx * dot; ly -= ty * dot; lz -= tz * dot
        const lm = hypot(lx, ly, lz) || 1
        lx /= lm; ly /= lm; lz /= lm
      }
      const ux = ty * lz - tz * ly, uy = tz * lx - tx * lz, uz = tx * ly - ty * lx
      const rr = raioFn(t)
      const rx = Array.isArray(rr) ? rr[0] : rr
      const ry = Array.isArray(rr) ? rr[1] : rr
      const [b0, w0, b1 = 0, w1 = 0] = pesoFn(t)

      for (let j = 0; j <= m; j++) {
        const u = j / m
        const g = u * PI * 2
        const dx = rx * cos(g), dy = ry * sin(g)
        const vx = P[i].x + lx * dx + ux * dy
        const vy = P[i].y + ly * dx + uy * dy
        const vz = P[i].z + lz * dx + uz * dy
        const col = typeof corFn === 'function' ? corFn(t, g) : corFn
        this._v(vx, vy, vz, u, comp, col, b0, w0, b1, w1)
      }
    }

    for (let i = 0; i < n; i++) {
      const r0 = base + i * passo, r1 = base + (i + 1) * passo
      for (let j = 0; j < m; j++) this.idx.push(r0 + j, r0 + j + 1, r1 + j + 1, r0 + j, r1 + j + 1, r1 + j)
    }

    if (fecharIni) {
      const cIdx = this.pos.length / 3
      const [b0, w0, b1 = 0, w1 = 0] = pesoFn(0)
      const col = typeof corFn === 'function' ? corFn(0, 0) : corFn
      this._v(P[0].x, P[0].y, P[0].z, 0.5, 0, col, b0, w0, b1, w1)
      for (let j = 0; j < m; j++) this.idx.push(cIdx, base + j + 1, base + j)
    }
    if (fecharFim) {
      const cIdx = this.pos.length / 3
      const rUlt = base + n * passo
      const [b0, w0, b1 = 0, w1 = 0] = pesoFn(1)
      const col = typeof corFn === 'function' ? corFn(1, 0) : corFn
      this._v(P[n].x, P[n].y, P[n].z, 0.5, comp, col, b0, w0, b1, w1)
      for (let j = 0; j < m; j++) this.idx.push(cIdx, rUlt + j, rUlt + j + 1)
    }
  }

  /** Elipsoide orgânico suave com peso de osso (para luvas com polegar e botas arredondadas). */
  addElipsoide(cx, cy, cz, rx, ry, rz, corFn, peso, segU = 12, segV = 8, rotX = 0, rotY = 0, rotZ = 0) {
    const base = this.pos.length / 3
    const passo = segU + 1
    const [b0, w0, b1 = 0, w1 = 0] = peso
    const cxR = cos(rotX), sxR = sin(rotX), cyR = cos(rotY), syR = sin(rotY), czR = cos(rotZ), szR = sin(rotZ)

    for (let j = 0; j <= segV; j++) {
      const v = j / segV, phi = v * PI, sp = sin(phi), cp = cos(phi)
      for (let i = 0; i <= segU; i++) {
        const u = i / segU, th = u * PI * 2
        const x = cos(th) * sp * rx, y = cp * ry, z = -sin(th) * sp * rz
        const x1 = x * czR - y * szR, y1 = x * szR + y * czR
        const y2 = y1 * cxR - z * sxR, z2 = y1 * sxR + z * cxR
        const x3 = x1 * cyR + z2 * syR, z3 = -x1 * syR + z2 * cyR
        const col = typeof corFn === 'function' ? corFn(u, v) : corFn
        this._v(cx + x3, cy + y2, cz + z3, u, v, col, b0, w0, b1, w1)
      }
    }
    for (let j = 0; j < segV; j++) {
      const r0 = base + j * passo, r1 = base + (j + 1) * passo
      for (let i = 0; i < segU; i++) this.idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
    }
  }

  construirGeo(T) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.cor, 3))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4))
    geo.setIndex(this.idx)
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return geo
  }
}

/** Gera textura canvas procedural determinística (128x128) para casca natural dos 4 legumes, sem ficheiros novos. */
function criarTexturaCasca(T, tipo) {
  if (typeof document === 'undefined') return null
  const cv = document.createElement('canvas')
  cv.width = 128
  cv.height = 128
  const ctx = cv.getContext?.('2d')
  if (!ctx) return null

  // PRNG determinístico simples
  let s = (tipo + 1) * 9187 + 13
  const rng = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 128, 128)

  if (tipo === 0) {
    // Batata: manchas suaves de terra e pintinhas orgânicas de casca
    for (let i = 0; i < 42; i++) {
      const x = rng() * 128, y = rng() * 128, r = 6 + rng() * 16
      ctx.fillStyle = i % 3 === 0 ? 'rgba(110,78,42,0.22)' : 'rgba(155,120,76,0.16)'
      ctx.beginPath(); ctx.arc(x, y, r, 0, PI * 2); ctx.fill()
    }
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = 'rgba(72,48,24,0.28)'
      ctx.fillRect(rng() * 128, rng() * 128, 1.8, 1.8)
    }
  } else if (tipo === 1) {
    // Cenoura: anéis horizontais finos e ranhuras de raiz
    for (let y = 4; y < 128; y += 7) {
      ctx.strokeStyle = 'rgba(138,54,14,0.28)'
      ctx.lineWidth = 1.2 + rng() * 1.4
      ctx.beginPath()
      ctx.moveTo(0, y)
      for (let x = 0; x <= 128; x += 16) ctx.lineTo(x, y + (rng() - 0.5) * 2.2)
      ctx.stroke()
    }
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(255,196,120,0.14)'
      ctx.fillRect(rng() * 128, rng() * 128, 12 + rng() * 16, 1.5)
    }
  } else if (tipo === 2) {
    // Beringela: casca acetinada quase lisa com leve variação orgânica
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = 'rgba(255,235,255,0.06)'
      ctx.beginPath(); ctx.arc(rng() * 128, rng() * 128, 12 + rng() * 20, 0, PI * 2); ctx.fill()
    }
  } else {
    // Abóbora: ranhuras verticais dos gomos + pintinhas sutis de casca
    for (let x = 0; x < 128; x += 12.8) {
      ctx.fillStyle = 'rgba(116,48,12,0.22)'
      ctx.fillRect(x, 0, 2.2, 128)
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(255,210,120,0.16)'
      ctx.beginPath(); ctx.arc(rng() * 128, rng() * 128, 1.5 + rng() * 2.5, 0, PI * 2); ctx.fill()
    }
  }

  const tex = new T.CanvasTexture(cv)
  tex.wrapS = T.RepeatWrapping
  tex.wrapT = T.RepeatWrapping
  tex.colorSpace = T.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/** Materiais partilhados da Luta de Legumes (cozinha quente, sem marcas). */
export function criarMatsLuta(T, mats = {}) {
  const brilho = Number.isFinite(mats?.brilho) ? mats.brilho : 1
  const texCasca = [0, 1, 2, 3].map((tp) => criarTexturaCasca(T, tp))

  const matBatata = new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.0,
    ...(texCasca[0] ? { map: texCasca[0] } : {}),
  })
  const matCenoura = new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.68, metalness: 0.02,
    ...(texCasca[1] ? { map: texCasca[1] } : {}),
  })
  const matBeringela = new T.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.22, metalness: 0.02,
    clearcoat: 0.78, clearcoatRoughness: 0.16,
    ...(texCasca[2] ? { map: texCasca[2] } : {}),
  })
  const matAbobora = new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0.02,
    ...(texCasca[3] ? { map: texCasca[3] } : {}),
  })

  return {
    brilho,
    legumes: [matBatata, matCenoura, matBeringela, matAbobora],
    legume: matBatata,
    legumeLiso: matBeringela,
    folha: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.0, side: T.DoubleSide,
    }),
    madeira: criarMatMadeiraCor(T, mats, 0.36),
    madeiraClara: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.02,
    }), { manchas: 0.26, relevo: 0.20, escala: 2.0 }),
    ceramica: criarMatCeramica(T, 0.32),
    ferro: criarMatFerro(T),
    metal: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.30, metalness: 0.78,
    }), { manchas: 0.22, relevo: 0.14, escala: 2.2 }),
    janelaLuz: new T.MeshStandardMaterial({
      color: 0xf4dca4, vertexColors: true, emissive: 0xeeb862,
      emissiveIntensity: 0.58 * brilho, roughness: 0.45,
    }),
    pano: criarMatPanoCor(T, mats),
    olhoBranco: new T.MeshStandardMaterial({ color: 0xf5f1e6, roughness: 0.22 }),
    olhoEscuro: new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.06,
    }),
    boca: new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55 }),
    estrela: new T.MeshStandardMaterial({
      color: 0xf4cc48, vertexColors: true, emissive: 0xe6a62c,
      emissiveIntensity: 0.68 * brilho, roughness: 0.26,
    }),
  }
}
