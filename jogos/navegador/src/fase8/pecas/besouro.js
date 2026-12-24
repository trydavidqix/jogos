// Besouros redondos de carvão e brasa para multidões em InstancedMesh:
// besouro(tipo 0..2) -> { geometrias, materiais, atualizar(t) }
// Máximo de 2 geometrias e <= 600 triângulos no total (teto: 700), com salto e achatamento
// feitos no vertex shader por 'aFase', emissão moderada respeitando mats.brilho (sem clarões)
// e os 3 tipos bem distintos pela FORMA (não só pela cor).
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
} from './base8.js'

const COR_CARVAO_A = hexLin(0x28262a)
const COR_CARVAO_B = hexLin(0x3e3a40)
const COR_BRASA_Q = hexLin(0xd65e18)
const COR_BRONZE_CH = hexLin(0xa87638)
const COR_OLHO_BS = hexLin(0xffb444)

/** Injeta salto e achatamento no vertex shader pelo atributo de instância `aFase`. */
function aplicarShaderPulo(mat, uTempo, chave) {
  mat.customProgramCacheKey = () => `besouro-pulo-${chave}`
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

/** Constrói geometrias e materiais cacheados dos 3 tipos distintos de besouro e devolve besouro(tipo 0..2). */
export function prepararBesouro(T, m8) {
  const uTempo = { value: 0 }
  const cache = [null, null, null]

  const matCorpo = aplicarShaderPulo(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.18,
  }), uTempo, 'corpo')

  const matOlhos = aplicarShaderPulo(new T.MeshStandardMaterial({
    color: 0x804210,
    emissive: 0xffa634,
    emissiveIntensity: 0.85 * m8.brilho,
    roughness: 0.24,
  }), uTempo, 'olhos')

  // Geometria única de olhos simples partilhada pelos 3 tipos (2 esferas 7x5 = 140 triângulos!)
  const bOlhos = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOlhos, quadroEm(q0, sx * 0.062, 0.147, 0.189), 0.028, 0.026, 0.022, () => COR_OLHO_BS, 7, 5)
  }
  const geoOlhos = bOlhos.construirGeo(T)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bCorpo = new BancoCor()

    if (idx === 0) {
      // Tipo 0 — Carvão-bolinha: carapaça redonda lisa com duas pinças-chifre curvas na frente (~388 + 140 = 528 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.155, 0), 0.18, 0.145, 0.19,
        (u, v) => (v < 0.34 ? hexLin(0x24bba2) : mistCor(COR_CARVAO_B, COR_CARVAO_A, v)), 14, 8)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.11, 0.036, 0.02), 0.044, 0.036, 0.055, () => COR_CARVAO_A, 6, 4)
        addTuboArcoCor(bCorpo, q0, [[sx * 0.12, 0.1, 0.13], [sx * 0.16, 0.18, 0.23], [sx * 0.12, 0.26, 0.26]], [0.024, 0.018, 0.008], 5, () => COR_BRONZE_CH)
      }
    } else if (idx === 1) {
      // Tipo 1 — Carapaça-placas: corpo mais largo e achatado com 3 cristas transversais de basalto (~444 + 140 = 584 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.135, 0), 0.22, 0.125, 0.21,
        (u, v) => (v > 0.68 ? COR_BRASA_Q : COR_CARVAO_A), 14, 8)
      for (let k = -1; k <= 1; k++) {
        addCaixaBoleada(bCorpo, quadroEm(q0, 0, 0.267 - Math.abs(k) * 0.025, k * 0.09), 0.30 - Math.abs(k) * 0.04, 0.055, 0.055, 0.014, COR_BRONZE_CH)
      }
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.14, 0.034, 0), 0.045, 0.034, 0.060, () => COR_CARVAO_A, 6, 4)
      }
    } else {
      // Tipo 2 — Fagulha-rinoceronte: cúpula alta com um único chifre curvo grande voltado para cima (~404 + 140 = 544 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.175, -0.01), 0.165, 0.175, 0.185,
        (u, v) => (v < 0.33 ? hexLin(0x95c336) : mistCor(COR_CARVAO_A, COR_CARVAO_B, v)), 14, 8)
      addTuboArcoCor(bCorpo, q0, [[0, 0.16, 0.15], [0, 0.24, 0.25], [0, 0.38, 0.24]], [0.038, 0.026, 0.008], 6, () => COR_BRONZE_CH)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.10, 0.036, 0.02), 0.044, 0.036, 0.056, () => COR_CARVAO_A, 6, 4)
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

  return function criarBesouro(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    return montar(idx)
  }
}
