// Flocos: criaturinhas redondas de neve para multidões em InstancedMesh (Fase 9):
// floco(tipo 0..2) -> { geometrias, materiais, atualizar(t) }
// Máximo de 2 geometrias e <= 640 triângulos no total (teto: 700), com salto e achatamento
// feitos no vertex shader por 'aFase', neve com sombra azulada (sem branco estourado),
// brilho moderado respeitando mats.brilho e 3 tipos bem distintos pela FORMA (não só pela cor).
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor,
} from './base9.js'

const { sin, cos, PI } = Math

const COR_NEVE_CIMA = hexLin(0xd4e2f2)
const COR_NEVE_BAIXO = hexLin(0x88a8cc)
const COR_GORRO = hexLin(0xde3821)
const COR_POMPOM = hexLin(0xd8c688)
const COR_CRISTAL = hexLin(0x74bce6)
const COR_CACHECOL = hexLin(0xed991d)
const COR_OLHO_FL = hexLin(0x182230)

/** Injeta salto e achatamento no vertex shader pelo atributo de instância `aFase`. */
function aplicarShaderPulo(mat, uTempo, chave) {
  mat.customProgramCacheKey = () => `floco-pulo-${chave}`
  mat.userData.uTempo = uTempo
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTempo = uTempo
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute float aFase;\nuniform float uTempo;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float cic = uTempo * 3.1 + aFase * 6.28318;
          float s = sin(cic);
          float pulo = max(0.0, s);
          float achat = max(0.0, 0.0 - s);
          float sx = 1.0 + achat * 0.16 - pulo * 0.10;
          float sy = 1.0 - achat * 0.20 + pulo * 0.16;
          transformed.xz *= sx;
          transformed.y = transformed.y * sy + pulo * pulo * 0.22; }`)
  }
  return mat
}

/** Constrói geometrias e materiais cacheados dos 3 tipos distintos de floco e devolve floco(tipo 0..2). */
export function prepararFloco(T, m9) {
  const uTempo = { value: 0 }
  const cache = [null, null, null]

  // Neve com sombra azulada suave e brilho contido (nunca branco estourado!)
  const matCorpo = aplicarShaderPulo(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.04,
    emissive: 0x3b6c94,
    emissiveIntensity: 0.06 * m9.brilho,
  }), uTempo, 'corpo')

  const matOlhos = aplicarShaderPulo(new T.MeshPhysicalMaterial({
    color: 0x16202e,
    roughness: 0.14,
    clearcoat: 0.9,
  }), uTempo, 'olhos')

  // Geometria única de olhos simples partilhada pelos 3 tipos (2 esferas 7x5 = 140 triângulos!)
  const bOlhos = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOlhos, quadroEm(q0, sx * 0.068, 0.185, 0.158), 0.026, 0.028, 0.020, () => COR_OLHO_FL, 7, 5)
  }
  const geoOlhos = bOlhos.construirGeo(T)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bCorpo = new BancoCor()

    if (idx === 0) {
      // Tipo 0 — Bolinha de gorro: corpo redondo com gorro de lã inclinado e pompom (406 + 140 = 546 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.175, 0), 0.175, 0.165, 0.175,
        (_u, v) => mistCor(COR_NEVE_CIMA, COR_NEVE_BAIXO, v * 0.85), 12, 8)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.095, 0.036, 0.02), 0.044, 0.036, 0.056, () => COR_NEVE_BAIXO, 6, 4)
      }
      // Gorrinho inclinado + pompom no topo
      addTuboArcoCor(bCorpo, q0, [[0, 0.29, -0.01], [0.05, 0.40, -0.03], [0.11, 0.46, -0.05]], [0.135, 0.085, 0.025], 8, () => COR_GORRO)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0.12, 0.47, -0.05), 0.048, 0.048, 0.048, () => COR_POMPOM, 7, 5)
    } else if (idx === 1) {
      // Tipo 1 — Estrela-cristal: corpo achatado com coroa de 5 pontas de cristal de neve (~488 + 140 = 628 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.165, 0), 0.185, 0.145, 0.172,
        (_u, v) => mistCor(COR_NEVE_CIMA, COR_NEVE_BAIXO, v * 0.85), 12, 8)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2 + 0.3
        addEsferaArcoCor(bCorpo, quadroEm(q0, sin(a) * 0.22, 0.26, cos(a) * 0.22, a, 0.55, 0),
          0.06, 0.054, 0.115, () => hexLin(0x15dfdd), 5, 4)
      }
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.105, 0.034, 0.02), 0.044, 0.034, 0.056, () => COR_NEVE_BAIXO, 6, 4)
      }
    } else {
      // Tipo 2 — Pinguim-neve: corpo oval alto com duas asinhas laterais e cachecolzinho azul (448 + 140 = 588 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.21, 0), 0.155, 0.205, 0.165,
        (_u, v) => mistCor(COR_NEVE_CIMA, COR_NEVE_BAIXO, v * 0.85), 12, 8)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.165, 0.175, 0.01, 0, 0, -sx * 0.38),
          0.038, 0.095, 0.062, () => hexLin(0x23488c), 6, 4)
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.085, 0.034, 0.03), 0.044, 0.034, 0.058, () => COR_POMPOM, 6, 4)
      }
      // Cachecolzinho em volta do pescoço
      const pts = []
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * PI * 2
        pts.push([sin(a) * 0.145, 0.125, cos(a) * 0.152])
      }
      addTuboArcoCor(bCorpo, q0, pts, 0.026, 4, () => COR_CACHECOL, { fecharIni: false, fecharFim: false })
    }

    const geoCorpo = bCorpo.construirGeo(T)
    cache[idx] = {
      geometrias: [geoCorpo, geoOlhos],
      materiais: [matCorpo, matOlhos],
      atualizar(t = 0) { uTempo.value = Number.isFinite(t) ? t : 0 },
    }
    return cache[idx]
  }

  return function criarFloco(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    return montar(idx)
  }
}
