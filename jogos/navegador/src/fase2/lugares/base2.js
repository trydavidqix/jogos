// Base local da Fase 2: terreno/trilhas do plano da fase 2, banco de malhas com cor por vértice
// (para pano sem textura, nenúfares, cogumelos e rocha da gruta) e reexportação de base.js da fase 1.
import { altura, normal, distTrilha, INICIO, CLAREIRA, GIGANTES } from '../plano.js'
export {
  criarRng, BancoMalhas, pegarMaterial, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo, addGrade,
  geoGalhoFino, geoFeixePalha, geoFolhaTrepadeira, geoBandeirinha,
  geoBoia, geoLanterna, criarInstancias, extrairPeca, instanciarPeca, contarTris,
} from '../../fase1/aldeia/base.js'

const { sin, cos, hypot, max, min, abs, PI } = Math

/** Altura do terreno da Fase 2. */
export const chao = (x, z) => altura(x, z)

/** Normal do terreno da Fase 2. */
export function inclinarNoChao(x, z) {
  const n = normal(x, z, 0.35)
  return { nx: n.x, ny: n.y, nz: n.z }
}

/** Verifica folga mínima em relação às duas trilhas e à zona de chegada/câmera em INICIO. */
export function longeDasTrilhas(x, z, raio = 0) {
  if (distTrilha(x, z) < 2.0 + raio) return false
  if (hypot(x - INICIO.x, z - INICIO.z) < 3.2 + raio) return false
  // Mantém o corredor visual INICIO -> CLAREIRA livre para a câmera
  if (z > 43 && z < 60 && abs(x) < 2.6 + raio) return false
  for (let i = 0; i < GIGANTES.length; i++) {
    const g = GIGANTES[i]
    if (hypot(x - g.x, z - g.z) < g.r + 0.5 + raio) return false
  }
  return true
}

/** Distância ao centro da clareira do acampamento. */
export const distClareira = (x, z) => hypot(x - CLAREIRA.x, z - CLAREIRA.z)

/** Converte hex (0xrrggbb) em [r, g, b] linear aproximado para cor de vértice (sRGB -> linear). */
export function hexLin(hex) {
  const s = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  return [
    s(((hex >> 16) & 255) / 255),
    s(((hex >> 8) & 255) / 255),
    s((hex & 255) / 255),
  ]
}

/** Interpola duas cores lineares [r, g, b]. */
export function mistCor(a, b, t) {
  const k = max(0, min(1, t))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

/** Acumulador de geometrias com cor por vértice (position, uv, color, index). */
export class BancoCor {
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
    if (this.idx.length === 0) return null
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

  finalizar(T, mat, nome, opt = {}) {
    const geo = this.construirGeo(T)
    if (!geo) return null
    const mesh = new T.Mesh(geo, mat)
    mesh.name = nome
    mesh.castShadow = opt.sombra ?? true
    mesh.receiveShadow = opt.recebeSombra ?? true
    return mesh
  }
}

/** Empurra vértice colorido. */
function pushVC(pos, uv, cor, q, x, y, z, u, v, rgb) {
  const p = q(x, y, z)
  pos.push(p[0], p[1], p[2])
  uv.push(u, v)
  cor.push(rgb[0], rgb[1], rgb[2])
}

/** Grade paramétrica com cor por vértice: fn(u, v) -> [x, y, z], corFn(u, v) -> [r, g, b]. */
export function addGradeCor(banco, q, nu, nv, fn, corFn, opt = {}) {
  const escalaU = opt.escalaU ?? 1
  const escalaV = opt.escalaV ?? 1
  const inv = opt.inverter ?? false
  const pos = [], uv = [], cor = [], idx = []
  const passo = nu + 1

  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      const p = fn(u, v)
      const c = corFn(u, v)
      pushVC(pos, uv, cor, q, p[0], p[1], p[2], u * escalaU, v * escalaV, c)
    }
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

/** Prisma hexagonal facetado pontudo (para cristais de âmbar e cristais verde-azulados da gruta). */
export function addCristalCor(banco, q, rBase, h, corBase, corPonta, lados = 6) {
  const pos = [], uv = [], cor = [], idx = []
  const yOmbro = h * 0.72
  const rOmbro = rBase * 0.88
  const passo = lados + 1

  // Corpo prismático (base -> ombro)
  for (let j = 0; j <= 1; j++) {
    const y = j === 0 ? 0 : yOmbro
    const r = j === 0 ? rBase : rOmbro
    const c = j === 0 ? corBase : mistCor(corBase, corPonta, 0.7)
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      pushVC(pos, uv, cor, q, cos(a) * r, y, -sin(a) * r, (i / lados) * rBase * 6, y, c)
    }
  }
  for (let i = 0; i < lados; i++) {
    idx.push(i, i + 1, passo + i + 1, i, passo + i + 1, passo + i)
  }

  // Pirâmide da ponta (ombro -> vértice superior)
  const pTip = pos.length / 3
  pushVC(pos, uv, cor, q, 0, h, 0, 0, h, corPonta)
  for (let i = 0; i < lados; i++) {
    idx.push(passo + i, passo + i + 1, pTip)
  }

  // Base fechada (normal -y)
  const pBot = pos.length / 3
  pushVC(pos, uv, cor, q, 0, 0, 0, 0, 0, corBase)
  for (let i = 0; i < lados; i++) {
    idx.push(pBot, i + 1, i)
  }

  banco.anexar(pos, uv, cor, idx)
}

const RUIDO = `float s1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float s2(vec3 p){ vec3 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(mix(s1(i),s1(i+vec3(1,0,0)),q.x),mix(s1(i+vec3(0,1,0)),s1(i+vec3(1,1,0)),q.x),q.y),mix(mix(s1(i+vec3(0,0,1)),s1(i+vec3(1,0,1)),q.x),mix(s1(i+vec3(0,1,1)),s1(i+vec3(1,1,1)),q.x),q.y),q.z); }`

/** Manchas e relevo fino no lugar da textura; luz: quanto o sol atravessa; trama: fios de pano. */
export function envelhecer(m, { manchas = 0.5, relevo = 0.4, escala = 1, luz = 0, trama = false } = {}) {
  const f = (n) => n.toFixed(3)
  m.customProgramCacheKey = () => `velho${manchas},${relevo},${escala},${luz},${trama}`
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vMu;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vMu = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vMu; ${RUIDO}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p = vMu * ${f(escala)}; float a = s2(p*1.7)*.55 + s2(p*6.3)*.30 + s2(p*21.)*.15; diffuseColor.rgb *= mix(1., .45 + 1.05*a, ${f(manchas)});
          ${trama ? 'vec2 w = sin(vec2(vMu.x+vMu.z*.7, vMu.y)*190.); float d = length(vMu-cameraPosition); diffuseColor.rgb *= 1. + .10*w.x*w.y*smoothstep(7.,2.,d);' : ''} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 p = vMu * ${f(escala)} * ${trama ? '3.2' : '9.'}; vec3 g = vec3(s2(p+vec3(.2,0,0))-s2(p-vec3(.2,0,0)), s2(p+vec3(0,.2,0))-s2(p-vec3(0,.2,0)), s2(p+vec3(0,0,.2))-s2(p-vec3(0,0,.2))); normal = normalize(normal - (viewMatrix*vec4(g,0.)).xyz * ${f(relevo)}); }`)
    if (luz) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      void RE_Pano(const in IncidentLight l, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial mt, inout ReflectedLight rl){
        RE_Direct_Physical(l,gp,gn,gv,gc,mt,rl); rl.directDiffuse += l.color*mt.diffuseColor*vec3(1.1,.95,.7)*RECIPROCAL_PI*saturate(dot(-gn,l.direction))*${f(luz)}; }
      #undef RE_Direct
      #define RE_Direct RE_Pano`)
  }
  return m
}

/** Brilho de âmbar e cristal: fundo escuro e fechado, borda acesa. A cor do vértice também tinge o brilho. */
export function brilhoVivo(m, fundo = 0.3, borda = 1.7) {
  m.customProgramCacheKey = () => `vivo${fundo},${borda}`
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float k = pow(1. - saturate(abs(dot(normal, normalize(vViewPosition)))), 1.6); totalEmissiveRadiance *= mix(vec3(${fundo.toFixed(3)}), vec3(1.15,1.,.9)*${borda.toFixed(3)}, k);
      #ifdef USE_COLOR
        totalEmissiveRadiance *= vColor.rgb * 1.6;
      #endif
      }`)
  }
  return m
}

/** Material pano com cor nos vértices (sem textura, conforme contrato da fase 2). */
export function criarMatPanoCor(T, mats) {
  if (mats?.pano) {
    const m = mats.pano.clone()
    m.color.setHex(0xffffff)
    m.vertexColors = true
    m.side = T.DoubleSide
    return envelhecer(m, { manchas: 0.55, relevo: 0.5, escala: 0.9, luz: 0.8, trama: true })
  }
  return new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: T.DoubleSide, vertexColors: true })
}

/** Material orgânico com vertexColors (para nenúfares e cogumelos detalhados). */
export function criarMatOrganicoCor(T, opt = {}) {
  const m = new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: opt.roughness ?? 0.68,
    metalness: opt.metalness ?? 0.0,
    side: opt.side ?? T.FrontSide,
    emissive: opt.emissive ?? 0x000000,
    emissiveIntensity: opt.emissiveIntensity ?? 0,
  })
  return opt.emissive ? brilhoVivo(m, 0.5, 1.8) : envelhecer(m, { manchas: 0.6, relevo: 0.35, escala: 1.6, luz: 0.35 })
}

/** Material da rocha interna da gruta: azul-esverdeado fresco, só lado de dentro (FrontSide), UV em metros. */
export function criarMatRochaGruta(T, mats) {
  const opt = {
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.80,
    metalness: 0.04,
    side: T.FrontSide,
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
      opt.normalScale = new T.Vector2(1.15, 1.15)
    }
  } else if (mats?.barro?.map) {
    opt.map = mats.barro.map
    if (mats.barro.normalMap) opt.normalMap = mats.barro.normalMap
  }
  return new T.MeshStandardMaterial(opt)
}

/** Material âmbar brilhante para resina escorrendo e bolhas flutuantes. */
export function criarMatResina(T, intenso = 1.65) {
  return brilhoVivo(new T.MeshStandardMaterial({
    color: 0xc4600c,
    emissive: 0xff8a18,
    emissiveIntensity: intenso,
    roughness: 0.12,
    metalness: 0,
    side: T.DoubleSide,
  }), 0.22, 1.5)
}

/** Material de cristal/fungo bioluminescente verde-azulado da gruta. */
export function criarMatCristalGruta(T, intenso = 1.9) {
  return brilhoVivo(new T.MeshStandardMaterial({
    color: 0x4fb8a8,
    vertexColors: true,
    flatShading: true,
    emissive: 0x3fe0c4,
    emissiveIntensity: intenso,
    roughness: 0.16,
    metalness: 0.0,
  }), 0.13, 1.15)
}
