// Base local das peças da Fase 6 (Valdora): loft orgânico soldado com normais lisas,
// materiais de madeira pintada, bronze com pátina verde, âmbar profundo e pano sem textura,
// reutilizando base4.js/base3.js/base2.js sem os alterar.
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
export {
  criarRng, BancoCor, criarQuadro, quadroEm,
  hexLin, mistCor, envelhecer, brilhoVivo,
  criarMatPanoCor, criarMatMadeiraCor, criarMatCeramica, criarMatFerro,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
} from '../../fase4/lugares/base4.js'
import {
  envelhecer, brilhoVivo, criarMatPanoCor, criarMatMadeiraCor,
  criarMatCeramica, criarMatFerro, criarMatPedraTemplo,
} from '../../fase4/lugares/base4.js'

const { sin, cos, min, max, pow, PI } = Math

export const lim = (v, a = 0, b = 1) => min(b, max(a, v))
export const mistura = (a, b, t) => a + (b - a) * t
export function suave(a, b, x) {
  const t = lim((x - a) / (b - a || 1))
  return t * t * (3 - 2 * t)
}
export const cap = (t, r, a = 0.10, b = 0.10) => r * pow(lim(min(t / a, (1 - t) / b)), 0.5)

/** Cria curva Catmull-Rom 3D a partir de pontos [x, y, z]. */
export function curva3(T, ...pts) {
  const c = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z)))
  return (t) => c.getPoint(lim(t))
}

/**
 * Malha orgânica contínua ao longo de uma linha 3D com costura j=0/j=m soldada
 * via mergeVertices (normais 100% lisas voltadas para fora), cor nos vértices e UV em metros.
 */
export function loftCor(T, n, m, linhaFn, raioFn, salienciaFn, corFn) {
  const pos = [], uv = [], cor = [], ix = []
  const P = []
  for (let i = 0; i <= n; i++) P.push(linhaFn(i / n))

  let comp = 0
  const tg = new T.Vector3(), up = new T.Vector3(0, 1, 0), la = new T.Vector3()
  // Se a curva começa quase vertical, usa referência Z para evitar degeneração
  tg.subVectors(P[min(n, 1)], P[0]).normalize()
  if (Math.abs(tg.y) > 0.92) up.set(0, 0, 1)

  for (let i = 0; i <= n; i++) {
    const t = i / n
    if (i > 0) comp += P[i].distanceTo(P[i - 1])
    tg.subVectors(P[min(n, i + 1)], P[max(0, i - 1)]).normalize()
    up.addScaledVector(tg, -up.dot(tg))
    if (up.lengthSq() < 1e-6) up.set(0, 1, 0).addScaledVector(tg, -tg.y)
    up.normalize()
    la.crossVectors(up, tg).normalize()

    const [a, b] = raioFn(t)
    const perim = 2 * PI * max(0.02, (a + b) * 0.5)
    for (let j = 0; j <= m; j++) {
      const g = (j / m) * 2 * PI
      const s = salienciaFn ? 1 + salienciaFn(t, g) : 1
      const x = cos(g) * a * s
      const y = sin(g) * b * s
      pos.push(
        P[i].x + la.x * x + up.x * y,
        P[i].y + la.y * x + up.y * y,
        P[i].z + la.z * x + up.z * y,
      )
      uv.push((j / m) * perim, comp)
      const c = typeof corFn === 'function' ? corFn(t, g) : corFn
      cor.push(c[0], c[1], c[2])
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j, c = a + m + 1
      ix.push(a, a + 1, c, a + 1, c + 1, c)
    }
  }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(cor, 3))
  geo.setIndex(ix)
  geo = mergeVertices(geo, 1e-4)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Bronze antigo de guardião com pátina verde nas dobras e desgaste nas bordas (sem GLSL colado). */
function criarMatBronzePatina(T) {
  const m = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.72,
    clearcoat: 0.16,
    clearcoatRoughness: 0.45,
  })
  m.customProgramCacheKey = () => 'valdora-bronze-patina-v1'
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vBp, vBn;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vBp = (modelMatrix * vec4(transformed, 1.0)).xyz; vBn = normalize(mat3(modelMatrix) * objectNormal);')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec3 vBp, vBn;
        float bh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        float bn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p = vBp * 0.85;
          float n1 = bn(p) * 0.6 + bn(p * 2.4 + 3.1) * 0.4;
          float escor = bn(vec3(p.x * 2.6, p.y * 0.35, p.z * 2.6));
          float pat = smoothstep(0.42, 0.76, n1 * 0.7 + escor * 0.35 + max(0.0, vBn.y) * 0.22);
          vec3 azinhavre = vec3(0.14, 0.34, 0.28);
          diffuseColor.rgb *= (0.82 + 0.32 * n1);
          diffuseColor.rgb = mix(diffuseColor.rgb, azinhavre, pat * 0.52); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { float rp = bn(vBp * 1.4); roughnessFactor = mix(roughnessFactor, 0.84, smoothstep(0.48, 0.82, rp) * 0.6); }`)
  }
  return m
}

/** Materiais partilhados entre todas as peças da Fase 6 (poucos programas WebGL). */
export function criarMatsPecas(T, mats = {}) {
  return {
    madeira: criarMatMadeiraCor(T, mats, 0.42),
    madeiraPintada: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.48, metalness: 0.04,
    }), { manchas: 0.28, relevo: 0.18, escala: 1.4 }),
    bronze: criarMatBronzePatina(T),
    ambar: new T.MeshPhysicalMaterial({
      color: 0x7a2b06, roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.18,
      transparent: true, opacity: 0.64, emissive: 0x6e2002, emissiveIntensity: 0.20,
    }),
    pelo: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.82, metalness: 0.0,
    }), { manchas: 0.22, relevo: 0.24, escala: 4.2 }),
    pele: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.64, metalness: 0.0,
    }), { manchas: 0.12, relevo: 0.08, escala: 2.5 }),
    pano: criarMatPanoCor(T, mats),
    ferro: criarMatFerro(T),
    ceramica: criarMatCeramica(T, 0.42),
    pedra: criarMatPedraTemplo(T, mats, T.FrontSide, true),
    olhoEscuro: new T.MeshPhysicalMaterial({ color: 0x101116, roughness: 0.10, clearcoat: 1.0 }),
    olhoBrilho: new T.MeshBasicMaterial({ color: 0xfff6e6 }),
    olhoQuente: brilhoVivo(new T.MeshStandardMaterial({
      color: 0x704814, vertexColors: true, emissive: 0xffc652, emissiveIntensity: 1.45, roughness: 0.22,
    }), 0.35, 1.55),
    folha: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.72, side: T.DoubleSide,
    }), { manchas: 0.25, relevo: 0.15, escala: 3.0 }),
  }
}

/** Cria uma malha configurada com sombra e nome limpo. */
export function malhaPeca(T, geo, mat, nome, sombra = true) {
  const m = new T.Mesh(geo, mat)
  m.name = nome
  m.castShadow = sombra
  m.receiveShadow = sombra
  return m
}
