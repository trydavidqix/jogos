// Bichinhos redondos originais da Floresta dos Antigos para multidões em InstancedMesh:
// bichinho(tipo 0..2) -> { geometrias, materiais, atualizar(t) }
// Máximo de 2 geometrias e <= 640 triângulos no total (teto: 700), com salto e achatamento
// feitos no vertex shader pelo atributo de instância 'aFase' e base em y = 0.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor,
} from './base7.js'

const { sin, PI } = Math

const COR_MUSGO_B = hexLin(0x5a8c42)
const COR_MUSGO_CL = hexLin(0x86b858)
const COR_BOLOTA_C = hexLin(0xa87a48)
const COR_BOLOTA_T = hexLin(0x5c3c22)
const COR_FRUTO_A = hexLin(0xc46448)
const COR_FRUTO_B = hexLin(0xe8a468)
const COR_BROTO_B = hexLin(0x68a842)
const COR_PE_B = hexLin(0x463626)

/** Injeta salto e achatamento elástico no vertex shader por atributo de instância `aFase`. */
function aplicarShaderPulo(mat, uTempo, chave) {
  mat.customProgramCacheKey = () => `bichinho-pulo-${chave}`
  mat.userData.uTempo = uTempo
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTempo = uTempo
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute float aFase;\nuniform float uTempo;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float cic = uTempo * 3.4 + aFase * 6.28318;
          float s = sin(cic);
          float pulo = max(0.0, s);
          float achat = max(0.0, 0.0 - s);
          float sx = 1.0 + achat * 0.16 - pulo * 0.10;
          float sy = 1.0 - achat * 0.22 + pulo * 0.16;
          transformed.xz *= sx;
          transformed.y = transformed.y * sy + pulo * pulo * 0.22; }`)
  }
  return mat
}

/** Constrói geometrias e materiais cacheados dos 3 tipos de bichinho e devolve bichinho(tipo 0..2). */
export function prepararBichinho(T) {
  const uTempo = { value: 0 }
  const cache = [null, null, null]

  const matCorpo = aplicarShaderPulo(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.02,
    side: T.DoubleSide,
  }), uTempo, 'corpo')

  const matOlhos = aplicarShaderPulo(new T.MeshPhysicalMaterial({
    color: 0x101216,
    roughness: 0.08,
    clearcoat: 1.0,
  }), uTempo, 'olhos')

  // Geometria única de olhos simples partilhada pelos 3 tipos (2 esferas 7x5 = 140 triângulos!)
  const bOlhos = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOlhos, quadroEm(q0, sx * 0.068, 0.195, 0.152), 0.028, 0.032, 0.024, () => [0.04, 0.04, 0.05], 7, 5)
  }
  const geoOlhos = bOlhos.construirGeo(T)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bCorpo = new BancoCor()

    // Corpo redondo fofo assentado sobre 2 pezinhos em y = 0 (14x9 = 252 tris + 2 pés 6x4 = 96 tris -> 348 tris)
    const cA = idx === 0 ? COR_MUSGO_B : (idx === 1 ? COR_BOLOTA_C : COR_FRUTO_A)
    const cB = idx === 0 ? COR_MUSGO_CL : (idx === 1 ? COR_BOLOTA_T : COR_FRUTO_B)
    addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.175, 0), 0.175, 0.165, 0.165,
      (u, v) => mistCor(cB, cA, v), 14, 9)
    for (const sx of [-1, 1]) {
      addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.075, 0.036, 0.02), 0.046, 0.036, 0.056, () => COR_PE_B, 6, 4)
    }

    if (idx === 0) {
      // Tipo 0 — Bolinha de musgo com 2 orelhinhas de folha (+32 tris -> total 380 + 140 = 520 tris!)
      for (const sx of [-1, 1]) {
        addSuperficieArco(bCorpo, quadroEm(q0, sx * 0.10, 0.30, 0, sx * 0.3, 0, -sx * 0.45), 4, 2,
          (u, v) => [(v - 0.5) * 0.08 * sin(u * PI), u * 0.14, sin(u * PI) * 0.025], () => COR_BROTO_B, { inverter: false })
      }
    } else if (idx === 1) {
      // Tipo 1 — Bolotinha com boina castanha e cabinho (+140 tris -> total 488 + 140 = 628 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.285, -0.01), 0.172, 0.085, 0.168, () => COR_BOLOTA_T, 12, 5)
      addTuboArcoCor(bCorpo, q0, [[0, 0.35, -0.01], [0.02, 0.42, -0.02]], [0.020, 0.012], 5, () => COR_BOLOTA_T)
    } else {
      // Tipo 2 — Frutinha redonda com dois brotinhos em cima (+136 tris -> total 484 + 140 = 624 tris!)
      for (const sx of [-1, 1]) {
        addTuboArcoCor(bCorpo, q0, [[sx * 0.04, 0.31, 0], [sx * 0.09, 0.40, 0.02]], [0.014, 0.010], 5, () => COR_BROTO_B)
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.095, 0.41, 0.02), 0.032, 0.032, 0.032, () => COR_MUSGO_CL, 6, 4)
      }
    }

    const geoCorpo = bCorpo.construirGeo(T)
    cache[idx] = {
      geometrias: [geoCorpo, geoOlhos],
      materiais: [matCorpo, matOlhos],
      atualizar(t = 0) { uTempo.value = t },
    }
    return cache[idx]
  }

  return function criarBichinho(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    return montar(idx)
  }
}
