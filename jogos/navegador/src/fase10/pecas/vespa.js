// Vespas: bichinhos redondos de vento para multidões em InstancedMesh (Fase 10):
// vespa(tipo 0..2) -> { geometrias, materiais, atualizar(t) }
// Máximo de 2 geometrias e 512 a 584 triângulos no total (teto: 700), com flutuação de vento
// e bater de asas no vertex shader por 'aFase', brilho moderado respeitando mats.brilho
// e os 3 tipos bem distintos pela FORMA (não só pela cor).
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor,
} from './base10.js'

const { sin, cos, PI } = Math

const COR_OURO_V = hexLin(0xe2a83c)
const COR_LISTRA = hexLin(0x463426)
const COR_NUVEM_V = hexLin(0xe6d8be)
const COR_TURQ_V = hexLin(0x6cb8b4)
const COR_OLHO_V = hexLin(0x161a24)
const COR_ASA_V = hexLin(0xf0e2c6)

/** Injeta flutuação no vento (e bater de asas opcional) no vertex shader via atributo `aFase`. */
function aplicarShaderVento(mat, uTempo, chave, bateAsa) {
  mat.customProgramCacheKey = () => `vespa-vento-${chave}`
  mat.userData.uTempo = uTempo
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTempo = uTempo
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute float aFase;\nuniform float uTempo;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float cic = uTempo * 3.4 + aFase * 6.28318;
          float flut = sin(cic);
          float achat = max(0.0, 0.0 - flut);
          float sob = max(0.0, flut);
          transformed.xz *= (1.0 + achat * 0.12 - sob * 0.08);
          transformed.y = transformed.y * (1.0 - achat * 0.14 + sob * 0.10) + (flut * 0.10 + 0.12);
          ${bateAsa ? 'float bat = sin(uTempo * 14.0 + aFase * 6.28318) * 0.42; transformed.y += abs(transformed.x) * bat;' : ''} }`)
  }
  return mat
}

/** Constrói geometrias e materiais cacheados dos 3 tipos distintos de vespa de vento e devolve vespa(tipo 0..2). */
export function prepararVespa(T, m10) {
  const uTempo = { value: 0 }
  const cache = [null, null, null]
  const q0 = criarQuadro(0, 0, 0)

  const matCorpo = aplicarShaderVento(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.12,
  }), uTempo, 'corpo', false)

  const matAsas = aplicarShaderVento(new T.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.24,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.72,
    emissive: 0xdca854,
    emissiveIntensity: 0.22 * m10.brilho,
  }), uTempo, 'asas', true)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bCorpo = new BancoCor()
    const bAsas = new BancoCor()

    if (idx === 0) {
      // Tipo 0 — Zumbinha-bolha: corpo redondo listrado, 2 anteninhas curvas e par de asas redondas (384 + 128 = 512 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.22, 0), 0.165, 0.155, 0.185,
        (_u, v) => (v > 0.36 && v < 0.54 ? COR_LISTRA : (v > 0.72 ? COR_LISTRA : COR_OURO_V)), 12, 8)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.068, 0.255, 0.160), 0.028, 0.030, 0.022, () => COR_OLHO_V, 6, 4)
        addTuboArcoCor(bCorpo, q0, [[sx * 0.04, 0.34, 0.10], [sx * 0.08, 0.43, 0.16], [sx * 0.10, 0.46, 0.20]], [0.016, 0.012, 0.008], 4, () => COR_LISTRA)
        addEsferaArcoCor(bAsas, quadroEm(q0, sx * 0.19, 0.32, -0.02, 0, 0, -sx * 0.25), 0.145, 0.018, 0.085, () => COR_ASA_V, 8, 4)
      }
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.19, -0.20), 0.048, 0.048, 0.068, () => COR_NUVEM_V, 6, 4)
    } else if (idx === 1) {
      // Tipo 1 — Vento-pião: corpo achatado com anel equatorial giratório e 4 aletas de brisa (376 + 192 = 568 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.22, 0), 0.195, 0.135, 0.195,
        (_u, v) => mistCor(COR_TURQ_V, COR_NUVEM_V, v * 0.7), 12, 8)
      // Colarinho de vento em volta do meio + pontinha de pião embaixo
      const pts = []
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * PI * 2
        pts.push([sin(a) * 0.20, 0.22, cos(a) * 0.20])
      }
      addTuboArcoCor(bCorpo, q0, pts, 0.028, 4, () => COR_OURO_V, { fecharIni: false, fecharFim: false })
      addTuboArcoCor(bCorpo, q0, [[0, 0.10, 0], [0, 0.02, 0]], [0.065, 0.012], 6, () => COR_LISTRA)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.072, 0.255, 0.175), 0.028, 0.028, 0.020, () => COR_OLHO_V, 6, 4)
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + PI * 0.25
        addEsferaArcoCor(bAsas, quadroEm(q0, sin(a) * 0.22, 0.30, cos(a) * 0.22, a, 0, 0),
          0.055, 0.016, 0.125, () => COR_ASA_V, 6, 4)
      }
    } else {
      // Tipo 2 — Brisa-cauda: corpo gota aerodinâmico, cauda de nuvem encaracolada e asas duplas em flecha (376 + 208 = 584 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.22, 0.02), 0.145, 0.155, 0.215,
        (_u, v) => (v > 0.52 ? COR_OURO_V : COR_NUVEM_V), 12, 8)
      addTuboArcoCor(bCorpo, q0, [[0, 0.20, -0.17], [0, 0.25, -0.29], [0, 0.35, -0.34], [0, 0.40, -0.28]], [0.045, 0.032, 0.022, 0.014], 5, () => COR_NUVEM_V)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.40, -0.28), 0.046, 0.046, 0.046, () => COR_OURO_V, 6, 4)
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.064, 0.255, 0.195), 0.026, 0.028, 0.020, () => COR_OLHO_V, 6, 4)
        addEsferaArcoCor(bAsas, quadroEm(q0, sx * 0.21, 0.33, -0.02, -sx * 0.35, 0, -sx * 0.32), 0.165, 0.016, 0.072, () => COR_ASA_V, 8, 4)
        addEsferaArcoCor(bAsas, quadroEm(q0, sx * 0.13, 0.26, -0.10, -sx * 0.45, 0, -sx * 0.15), 0.095, 0.014, 0.048, () => COR_TURQ_V, 5, 4)
      }
    }

    const geoCorpo = bCorpo.construirGeo(T)
    const geoAsas = bAsas.construirGeo(T)
    cache[idx] = {
      geometrias: [geoCorpo, geoAsas],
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
