// Base local das peças do Final — Porto das Velas ao anoitecer (O Segredo das Oito Ilhas).
// BancoF usa sempre setIndex com array simples (nunca Uint16Array).
// Materiais quentes: madeira gasta pelo mar, corda, latão, pedra e vidro com luz por dentro.
// Zero sinais negativos colados em GLSL.
export { ILHAS } from '../plano.js'
export {
  criarRng, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, mistura, suave, cap, curva3, malhaPeca,
} from '../../fase6/pecas/base6.js'
import { hexLin } from '../../fase6/pecas/base6.js'

/** Converte cor CSS '#rrggbb' (de ILHAS[i].cor) em número inteiro 0xrrggbb. */
export function cssParaHex(str, padrao = 0xffc864) {
  if (typeof str === 'number' && Number.isFinite(str)) return str
  const m = String(str || '').trim().match(/^#?([0-9a-f]{6})$/i)
  return m ? parseInt(m[1], 16) : padrao
}

/** Converte cor CSS '#rrggbb' diretamente em [r, g, b] linear para vertexColors. */
export function cssLin(str, padrao = 0xffc864) {
  return hexLin(cssParaHex(str, padrao))
}

/** Acumulador de geometria com cor por vértice e setIndex SEMPRE em array simples. */
export class BancoF {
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

/** Materiais partilhados da festa de encerramento no Porto das Velas. */
export function criarMatsFinal(T, mats = {}) {
  const brilho = Number.isFinite(mats?.brilho) ? mats.brilho : 1
  return {
    brilho,
    madeira: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.82, metalness: 0.02,
    }),
    pedra: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.90, metalness: 0.02,
    }),
    fosco: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.02,
    }),
    corda: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.95, metalness: 0.0,
    }),
    pano: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.92, metalness: 0.0, side: T.DoubleSide,
    }),
    ferro: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.54, metalness: 0.64,
    }),
    latao: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.74,
    }),
    cobre: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.38, metalness: 0.70,
    }),
    vidro: new T.MeshPhysicalMaterial({
      color: 0xd4d8dc, roughness: 0.22, metalness: 0.04, clearcoat: 0.85,
      transparent: true, opacity: 0.78, emissive: 0x000000, emissiveIntensity: 0,
    }),
    lente: new T.MeshPhysicalMaterial({
      color: 0xfff0d4, roughness: 0.14, metalness: 0.04, clearcoat: 0.95,
      transparent: true, opacity: 0.84, emissive: 0xffd27a, emissiveIntensity: 0.22 * brilho,
    }),
    obsidiana: new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.18, metalness: 0.12, clearcoat: 0.92,
    }),
    madreperola: new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.22, metalness: 0.14, clearcoat: 0.88,
    }),
    ambar: new T.MeshPhysicalMaterial({
      color: 0xdca030, roughness: 0.16, clearcoat: 0.92, transparent: true, opacity: 0.82,
      emissive: 0xd88818, emissiveIntensity: 0.42 * brilho,
    }),
    luz: new T.MeshStandardMaterial({
      color: 0xfff0cc, emissive: 0xffc664, emissiveIntensity: 1.05 * brilho, roughness: 0.26,
    }),
  }
}
