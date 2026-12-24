// Base local da Fase 3: terreno do plano da fase 3, geometrias com UV por comprimento real de arco,
// materiais de nácar iridescente, bronze envelhecido e pedra do templo, reutilizando base2.js.
import { altura, normal } from '../plano.js'
export {
  criarRng, BancoMalhas, BancoCor, pegarMaterial, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo, addGrade, addGradeCor, addCristalCor,
  hexLin, mistCor, envelhecer, brilhoVivo,
  criarMatPanoCor, criarMatOrganicoCor,
  criarInstancias, extrairPeca, instanciarPeca, contarTris,
} from '../../fase2/lugares/base2.js'
import { envelhecer, brilhoVivo } from '../../fase2/lugares/base2.js'

const { sin, cos, hypot, max, min, abs, PI } = Math

/** Altura do terreno da Fase 3. */
export const chao = (x, z) => altura(x, z)

/** Normal do terreno da Fase 3. */
export function inclinarNoChao(x, z) {
  const n = normal(x, z, 0.35)
  return { nx: n.x, ny: n.y, nz: n.z }
}

/**
 * Superfície paramétrica com cor nos vértices e UV medido pelo comprimento REAL do arco
 * em metros (sem esticar textura em arcos, cúpulas ou paredes).
 */
export function addSuperficieArco(banco, q, nu, nv, fn, corFn, opt = {}) {
  const inv = opt.inverter ?? false
  const escU = opt.escalaU ?? 1
  const escV = opt.escalaV ?? 1
  const passo = nu + 1

  // 1. Amostra pontos e cores
  const pts = new Array((nv + 1) * passo)
  const cols = new Array((nv + 1) * passo)
  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      const k = j * passo + i
      const p = fn(u, v)
      pts[k] = q(p[0], p[1], p[2])
      cols[k] = corFn(u, v)
    }
  }

  // 2. Calcula UV acumulado pelo comprimento real em metros ao longo de i e de j
  const uAcum = new Float32Array((nv + 1) * passo)
  const vAcum = new Float32Array((nv + 1) * passo)
  for (let j = 0; j <= nv; j++) {
    let s = 0
    for (let i = 1; i <= nu; i++) {
      const a = pts[j * passo + i - 1]
      const b = pts[j * passo + i]
      s += hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      uAcum[j * passo + i] = s * escU
    }
  }
  for (let i = 0; i <= nu; i++) {
    let s = 0
    for (let j = 1; j <= nv; j++) {
      const a = pts[(j - 1) * passo + i]
      const b = pts[j * passo + i]
      s += hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      vAcum[j * passo + i] = s * escV
    }
  }

  const pos = [], uv = [], cor = [], idx = []
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k], c = cols[k]
    pos.push(p[0], p[1], p[2])
    uv.push(uAcum[k], vAcum[k])
    cor.push(c[0], c[1], c[2])
  }
  for (let j = 0; j < nv; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < nu; i++) {
      if (!inv) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
      else idx.push(r0 + i, r1 + i + 1, r1 + i, r0 + i, r0 + i + 1, r1 + i + 1)
    }
  }
  banco.anexar(pos, uv, cor, idx)
}

/**
 * Tubo colorido ao longo de uma curva 3D com transporte paralelo, estrias opcionais
 * (ex: costelas de concha nos arcos de nácar) e UV em metros reais. Faces para fora.
 */
export function addTuboArcoCor(banco, q, pontos, raios, lados, corFn, opt = {}) {
  const n = pontos.length
  if (n < 2) return
  const fecharIni = opt.fecharIni ?? true
  const fecharFim = opt.fecharFim ?? true
  const estrias = opt.estrias ?? 0
  const ampEstria = opt.ampEstria ?? 0.08
  const achatar = opt.achatar ?? 1 // escala ao longo de N (ex: 1.3 para arco achatado como costela)

  const tang = []
  for (let j = 0; j < n; j++) {
    const p0 = pontos[max(0, j - 1)], p1 = pontos[min(n - 1, j + 1)]
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2]
    const tm = hypot(tx, ty, tz) || 1
    tang.push([tx / tm, ty / tm, tz / tm])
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
    frames.push({ p: pontos[j], r: typeof raios === 'number' ? raios : raios[j], comp, n: [nx, ny, nz], b: [bx, by, bz] })
  }

  const pos = [], uv = [], cor = [], idx = []
  const passo = lados + 1
  for (let j = 0; j < n; j++) {
    const f = frames[j]
    const tj = j / (n - 1)
    const perim = 2 * PI * max(0.03, f.r)
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const mod = estrias ? 1 + ampEstria * sin(a * estrias) : 1
      const rr = f.r * mod
      const ca = cos(a) * achatar, sa = sin(a)
      const vx = f.p[0] + (ca * f.n[0] + sa * f.b[0]) * rr
      const vy = f.p[1] + (ca * f.n[1] + sa * f.b[1]) * rr
      const vz = f.p[2] + (ca * f.n[2] + sa * f.b[2]) * rr
      const pw = q(vx, vy, vz)
      const c = corFn(tj, a)
      pos.push(pw[0], pw[1], pw[2])
      uv.push((i / lados) * perim, f.comp)
      cor.push(c[0], c[1], c[2])
    }
  }
  for (let j = 0; j < n - 1; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < lados; i++) {
      idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
    }
  }
  if (fecharIni) {
    const f = frames[0], c = corFn(0, 0), cIdx = pos.length / 3
    const pw = q(f.p[0], f.p[1], f.p[2])
    pos.push(pw[0], pw[1], pw[2]); uv.push(0, 0); cor.push(c[0], c[1], c[2])
    for (let i = 0; i < lados; i++) idx.push(cIdx, i + 1, i)
  }
  if (fecharFim) {
    const f = frames[n - 1], base = (n - 1) * passo, c = corFn(1, 0), cIdx = pos.length / 3
    const pw = q(f.p[0], f.p[1], f.p[2])
    pos.push(pw[0], pw[1], pw[2]); uv.push(0, 0); cor.push(c[0], c[1], c[2])
    for (let i = 0; i < lados; i++) idx.push(cIdx, base + i, base + i + 1)
  }
  banco.anexar(pos, uv, cor, idx)
}

/** Esfera/elipsoide colorido com UV por arco real e faces voltadas para fora. */
export function addEsferaArcoCor(banco, q, rx, ry, rz, corFn, segU = 12, segV = 8) {
  const pos = [], uv = [], cor = [], idx = []
  const passo = segU + 1
  const perim = 2 * PI * ((rx + rz) * 0.5)
  const arcoV = PI * ry
  for (let j = 0; j <= segV; j++) {
    const t = j / segV
    const phi = t * PI
    const sp = sin(phi), cp = cos(phi)
    for (let i = 0; i <= segU; i++) {
      const u = i / segU
      const a = u * PI * 2
      const pw = q(cos(a) * sp * rx, cp * ry, -sin(a) * sp * rz)
      const c = corFn(u, t)
      pos.push(pw[0], pw[1], pw[2])
      uv.push(u * perim, t * arcoV)
      cor.push(c[0], c[1], c[2])
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < segU; i++) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
  }
  banco.anexar(pos, uv, cor, idx)
}

/**
 * Material de nácar iridescente: brilho que muda de cor conforme o ângulo de visão
 * (creme-pérola, rosa-lavanda, azul-celeste e verde-água) + estrias finas de concha.
 */
export function criarMatNacar(T, mats) {
  const opt = {
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.26,
    metalness: 0.14,
    side: T.FrontSide,
  }
  if (mats?.tx?.rochaN) {
    const nor = mats.tx.rochaN.clone()
    nor.repeat.setScalar(0.35)
    nor.needsUpdate = true
    opt.normalMap = nor
    opt.normalScale = new T.Vector2(0.45, 0.45)
  }
  const m = new T.MeshStandardMaterial(opt)
  m.customProgramCacheKey = () => 'nacar-iridescente-v4'
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vNacarW;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vNacarW = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'varying vec3 vNacarW;\nvoid main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float w = sin(vNacarW.x * 1.7) + sin(vNacarW.z * 2.1), e1 = sin(vNacarW.y * 9. + w * 2.4), e2 = sin(vNacarW.y * 31. + w * 6.);
          diffuseColor.rgb *= mix(vec3(.92,.84,.80), vec3(1.30,1.10,1.02), smoothstep(-.9,.7,e1)) * (.93 + .07 * e2);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.40,.46,.34), smoothstep(-9.5,-14.,vNacarW.y + w * .5) * .8); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 V = normalize(vViewPosition); float ndv = saturate(abs(dot(normal, V)));
          vec3 irid = .5 + .5 * cos(6.2832 * (ndv * .75 + vNacarW.y * .03 + vNacarW.x * .02 + vec3(0., .33, .62)));
          diffuseColor.rgb *= mix(vec3(1.), irid * .9 + .55, .30);
          totalEmissiveRadiance += irid * irid * (.01 + pow(1. - ndv, 3.) * .26); }`)
  }
  return m
}

/** Bronze antigo envelhecido com pátina e relevo fino (nunca metal liso junto à luz!). */
export function criarMatBronze(T) {
  const m = new T.MeshStandardMaterial({
    color: 0x8f6f44,
    roughness: 0.48,
    metalness: 0.68,
  })
  return envelhecer(m, { manchas: 0.55, relevo: 0.35, escala: 2.2 })
}

/** Pedra clara gasta do templo e da sala (UV em metros, vertexColors, envelhecimento orgânico). */
export function criarMatPedraTemplo(T, mats, side = T.FrontSide, mundo = false) {
  const opt = {
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.03,
    side,
  }
  if (mats?.tx?.rocha) {
    const mapa = mats.tx.rocha.clone()
    mapa.repeat.setScalar(0.32)
    mapa.needsUpdate = true
    opt.map = mapa
    if (mats.tx.rochaN) {
      const nor = mats.tx.rochaN.clone()
      nor.repeat.setScalar(0.32)
      nor.needsUpdate = true
      opt.normalMap = nor
      opt.normalScale = new T.Vector2(0.9, 0.9)
    }
  } else if (mats?.barro?.map) {
    opt.map = mats.barro.map
    if (mats.barro.normalMap) opt.normalMap = mats.barro.normalMap
  }
  const m = new T.MeshStandardMaterial(opt)
  if (!opt.map || !opt.normalMap) return m
  // Faces deitadas (ou tudo, com `mundo`) leem a pedra em metros do mundo: sem isto as bordas curvas esticam e parecem madeira
  m.customProgramCacheKey = () => 'pedra-mundo' + mundo
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vPm, vNm;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vPm=(modelMatrix*vec4(position,1.)).xyz; vNm=mat3(modelMatrix)*normal;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vPm, vNm; vec2 uvT;
      #define vMapUv uvT
      #define vNormalMapUv uvT
      void main() {`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { vec3 a=abs(normalize(vNm)); uvT=a.y>.5?vPm.xz*.32:${mundo ? '(a.x>a.z?vPm.zy:vPm.xy)*.32' : 'uvO'}; }`)
      .replace('varying vec3 vPm, vNm;', 'varying vec3 vPm, vNm, vUo;').replaceAll('uvO', 'vUo.xy')
    s.vertexShader = s.vertexShader.replace('varying vec3 vPm, vNm;', 'varying vec3 vPm, vNm, vUo;').replace(' vPm=(model', ' vUo=vec3(uv*.32,0.); vPm=(model')
  }
  return m
}

/** Pérola com fundo escuro e borda acesa (nunca chapada). */
export function criarMatPerola(T, corDifusa, corEmissiva, intensidade = 1.65, fundo = 0.22, borda = 1.65) {
  return brilhoVivo(new T.MeshStandardMaterial({
    color: corDifusa,
    emissive: corEmissiva,
    emissiveIntensity: intensidade,
    roughness: 0.16,
    metalness: 0.15,
  }), fundo, borda)
}
