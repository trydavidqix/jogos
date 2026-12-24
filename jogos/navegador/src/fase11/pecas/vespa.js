// Vespas das dunas: multidão de bichinhos do deserto para InstancedMesh (Fase 11):
// vespa(tipo 0..2) -> { geometrias, materiais, atualizar(t) }
// Máximo de 2 geometrias e 512 a 584 triângulos no total (teto: 700), com flutuação
// e bater de asas no vertex shader por 'aFase', brilho moderado respeitando mats.brilho
// e os 3 tipos bem distintos pela FORMA.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor,
} from './base11.js'

const { sin, cos, PI } = Math

const COR_AREIA_V = hexLin(0xdca854)
const COR_BRONZE_V = hexLin(0x7c5024)
const COR_TURQ_V = hexLin(0x4c9a8e)
const COR_ESCURO_V = hexLin(0x3a2a1e)
const COR_OLHO_V = hexLin(0x161820)
const COR_ASA_D = hexLin(0xf0deb8)

/** Injeta movimento de voo no deserto (e bater de asas opcional) via atributo `aFase`. */
function aplicarShaderDeserto(mat, uTempo, chave, bateAsa) {
  mat.customProgramCacheKey = () => `vespa11-duna-${chave}`
  mat.userData.uTempo = uTempo
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTempo = uTempo
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute float aFase;\nuniform float uTempo;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float cic = uTempo * 3.6 + aFase * 6.28318;
          float flut = sin(cic);
          float achat = max(0.0, 0.0 - flut);
          float sob = max(0.0, flut);
          transformed.xz *= (1.0 + achat * 0.12 - sob * 0.08);
          transformed.y = transformed.y * (1.0 - achat * 0.14 + sob * 0.10) + (flut * 0.10 + 0.12);
          ${bateAsa ? 'float bat = sin(uTempo * 13.5 + aFase * 6.28318) * 0.40; transformed.y += abs(transformed.x) * bat;' : ''} }`)
  }
  return mat
}

/** Constrói geometrias e materiais cacheados dos 3 tipos distintos de vespa do deserto. */
export function prepararVespa(T, m11) {
  const uTempo = { value: 0 }
  const cache = [null, null, null]
  const q0 = criarQuadro(0, 0, 0)

  const matCorpo = aplicarShaderDeserto(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.56, metalness: 0.18,
  }), uTempo, 'corpo', false)

  const matAsas = aplicarShaderDeserto(new T.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.24, clearcoat: 0.65,
    transparent: true, opacity: 0.72, emissive: 0xdca44c, emissiveIntensity: 0.20 * m11.brilho,
  }), uTempo, 'asas', true)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bCorpo = new BancoCor()
    const bAsas = new BancoCor()

    if (idx === 0) {
      // Tipo 0 — Escaravelho-vespa: carapaça dourada com listra turquesa e 2 pinças frontais (384 + 128 = 512 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.22, 0), 0.175, 0.145, 0.195,
        (_u, v) => (v > 0.38 && v < 0.54 ? COR_TURQ_V : COR_AREIA_V), 12, 8)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.068, 0.245, 0.172), 0.028, 0.028, 0.022, () => COR_OLHO_V, 6, 4)
        addTuboArcoCor(bCorpo, q0, [[sx * 0.06, 0.20, 0.16], [sx * 0.10, 0.22, 0.25], [sx * 0.05, 0.24, 0.29]], [0.020, 0.014, 0.008], 4, () => COR_BRONZE_V)
        addEsferaArcoCor(bAsas, quadroEm(q0, sx * 0.20, 0.31, -0.02, 0, 0, -sx * 0.22), 0.15, 0.018, 0.082, () => COR_ASA_D, 8, 4)
      }
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.18, -0.21), 0.048, 0.048, 0.064, () => COR_BRONZE_V, 6, 4)
    } else if (idx === 1) {
      // Tipo 1 — Rodamoinho de areia: corpo largo com saia de poeira e 4 pás de brisa (376 + 192 = 568 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.23, 0), 0.185, 0.140, 0.185,
        (_u, v) => mistCor(COR_AREIA_V, COR_BRONZE_V, v * 0.75), 12, 8)
      const pts = []
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * PI * 2
        pts.push([sin(a) * 0.205, 0.19, cos(a) * 0.205])
      }
      addTuboArcoCor(bCorpo, q0, pts, 0.028, 4, () => COR_TURQ_V, { fecharIni: false, fecharFim: false })
      addTuboArcoCor(bCorpo, q0, [[0, 0.10, 0], [0, 0.02, 0]], [0.068, 0.014], 6, () => COR_ESCURO_V)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.070, 0.26, 0.168), 0.028, 0.028, 0.020, () => COR_OLHO_V, 6, 4)
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + PI * 0.25
        addEsferaArcoCor(bAsas, quadroEm(q0, sin(a) * 0.21, 0.31, cos(a) * 0.21, a, 0, 0),
          0.052, 0.016, 0.125, () => COR_ASA_D, 6, 4)
      }
    } else {
      // Tipo 2 — Mosca-duna chifruda: corpo fino com chifre curvo na testa e 4 asas (376 + 208 = 584 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.22, 0.01), 0.145, 0.160, 0.210,
        (_u, v) => (v > 0.5 ? COR_BRONZE_V : COR_AREIA_V), 12, 8)
      addTuboArcoCor(bCorpo, q0, [[0, 0.28, 0.15], [0, 0.36, 0.23], [0, 0.44, 0.20], [0, 0.46, 0.15]], [0.036, 0.026, 0.018, 0.010], 5, () => COR_ESCURO_V)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.20, -0.22), 0.052, 0.048, 0.068, () => COR_TURQ_V, 6, 4)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.064, 0.25, 0.190), 0.026, 0.028, 0.020, () => COR_OLHO_V, 6, 4)
        addEsferaArcoCor(bAsas, quadroEm(q0, sx * 0.21, 0.33, -0.02, -sx * 0.32, 0, -sx * 0.28), 0.165, 0.016, 0.072, () => COR_ASA_D, 8, 4)
        addEsferaArcoCor(bAsas, quadroEm(q0, sx * 0.13, 0.26, -0.10, -sx * 0.42, 0, -sx * 0.14), 0.095, 0.014, 0.048, () => COR_TURQ_V, 5, 4)
      }
    }

    cache[idx] = {
      geometrias: [bCorpo.construirGeo(T), bAsas.construirGeo(T)],
      materiais: [matCorpo, matAsas],
      atualizar(t = 0) { uTempo.value = Number.isFinite(t) ? t : 0 },
    }
    return cache[idx]
  }

  return function criarVespa(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    return montar(idx)
  }
}
