// Base local das peças da Fase 12 — Abismo Esquecido (O Segredo das Oito Ilhas).
// Banco12 usa sempre setIndex com array simples, atributos uniformes (position, uv, color)
// e materiais limpos/foscos com cor por vértice e sombra pintada para realçar os 4 estilos.
// Zero sinais negativos colados em GLSL.
export {
  criarRng, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, mistura, suave, cap, curva3, malhaPeca,
} from '../../fase6/pecas/base6.js'

/** Acumulador de geometria com cor por vértice e setIndex sempre em array simples. */
export class Banco12 {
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

/** Cria os materiais partilhados da Fase 12 com cores limpas e brilhos respeitando mats.brilho. */
export function criarMatsFase12(T, mats = {}) {
  const brilho = Number.isFinite(mats?.brilho) ? mats.brilho : 1
  return {
    brilho,
    fosco: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.02,
    }),
    pedra: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.90, metalness: 0.03,
    }),
    madeira: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.72, metalness: 0.02,
    }),
    ouro: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.30, metalness: 0.72,
    }),
    laca: new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.24, metalness: 0.08,
      clearcoat: 0.65, clearcoatRoughness: 0.22,
    }),
    pano: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.92, metalness: 0.0, side: T.DoubleSide,
    }),
    folha: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.80, metalness: 0.0, side: T.DoubleSide,
    }),
    ferro: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.56, metalness: 0.62,
    }),
    cristal: new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.22, metalness: 0.06,
      clearcoat: 0.75, emissive: 0x3b6ca8, emissiveIntensity: 0.35 * brilho,
    }),
    luz: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, emissive: 0xf0be58,
      emissiveIntensity: 0.90 * brilho, roughness: 0.28,
    }),
    tela: new T.MeshStandardMaterial({
      color: 0xf7f2e4, roughness: 0.90, metalness: 0.0,
    }),
    olhoEscuro: new T.MeshPhysicalMaterial({
      color: 0x161418, roughness: 0.10, clearcoat: 0.95,
    }),
    olhoBranco: new T.MeshStandardMaterial({
      color: 0xf6f2e8, roughness: 0.26,
    }),
  }
}
