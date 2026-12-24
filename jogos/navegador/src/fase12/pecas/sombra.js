// Sombras de tinta: multidão de bichinhos redondos e travessos com olhos claros para InstancedMesh.
// API idêntica à vespa.js: sombra(tipo 0..2) -> { geometrias, materiais, atualizar(t) }.
// Máximo de 2 geometrias e 496..528 triângulos no total (teto: 700), movimento em vertex shader
// via 'aFase', setIndex sempre com array simples e zero sinais negativos colados em GLSL.
import {
  Banco12, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor,
} from './base12.js'

const { sin, cos, PI } = Math

const TINTA_ESC = hexLin(0x181622)
const TINTA_AZ = hexLin(0x2c2842)
const OLHO_CLARO = hexLin(0xf8f0c6)

/** Injeta salto travesso e achatamento no vertex shader por atributo `aFase`. */
function aplicarShaderSombra(mat, uTempo, chave) {
  mat.customProgramCacheKey = () => `sombra12-tinta-${chave}`
  mat.userData.uTempo = uTempo
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTempo = uTempo
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute float aFase;\nuniform float uTempo;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float cic = uTempo * 4.2 + aFase * 6.28318;
          float s = sin(cic);
          float sob = max(0.0, s);
          float achat = max(0.0, 0.0 - s);
          transformed.xz *= (1.0 + achat * 0.16 - sob * 0.10);
          transformed.y = transformed.y * (1.0 - achat * 0.18 + sob * 0.14) + sob * sob * 0.24; }`)
  }
  return mat
}

/** Prepara os 3 tipos distintos de bichinho de tinta redondo e travesso (<= 2 geos, <= 700 tris). */
export function prepararSombra(T, m12) {
  const uTempo = { value: 0 }
  const cache = [null, null, null]
  const q0 = criarQuadro(0, 0, 0)

  const matCorpo = aplicarShaderSombra(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.42, metalness: 0.08,
  }), uTempo, 'corpo')

  const matOlhos = aplicarShaderSombra(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, emissive: 0xf4e49c,
    emissiveIntensity: 0.95 * m12.brilho, roughness: 0.22,
  }), uTempo, 'olhos')

  // Olhos claros partilhados (2 esferas 6x4 = 96 tris!)
  const bOlhos = new Banco12()
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOlhos, quadroEm(q0, sx * 0.072, 0.24, 0.155), 0.036, 0.042, 0.024, () => OLHO_CLARO, 6, 4)
  }
  const geoOlhos = bOlhos.construirGeo(T)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bCorpo = new Banco12()

    if (idx === 0) {
      // Tipo 0 — Gotinha travessa com 2 chifrinhos curvos de tinta (400 + 96 = 496 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.20, 0), 0.185, 0.185, 0.180,
        (_u, v) => mistCor(TINTA_AZ, TINTA_ESC, v), 12, 8)
      for (const sx of [-1, 1]) {
        addTuboArcoCor(bCorpo, q0, [[sx * 0.07, 0.34, 0], [sx * 0.13, 0.44, -0.02]], [0.040, 0.012], 5, () => TINTA_ESC)
      }
    } else if (idx === 1) {
      // Tipo 1 — Pingão achatado com coroa de 3 respingos (432 + 96 = 528 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.17, 0), 0.215, 0.165, 0.205,
        (_u, v) => mistCor(TINTA_ESC, TINTA_AZ, v * 0.7), 12, 8)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2 + 0.4
        addEsferaArcoCor(bCorpo, quadroEm(q0, cos(a) * 0.11, 0.33, sin(a) * 0.11), 0.052, 0.068, 0.052, () => TINTA_AZ, 6, 4)
      }
    } else {
      // Tipo 2 — Bolinha de nanquim com topete enrolado e rabinho (420 + 96 = 516 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.21, 0), 0.170, 0.205, 0.175,
        (_u, v) => mistCor(TINTA_AZ, TINTA_ESC, v * 0.85), 12, 8)
      addTuboArcoCor(bCorpo, q0, [[0, 0.39, 0], [0.03, 0.49, 0.04], [0.07, 0.46, 0.09]], [0.045, 0.028, 0.012], 5, () => TINTA_ESC)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.14, -0.20), 0.055, 0.050, 0.075, () => TINTA_ESC, 6, 4)
    }

    cache[idx] = {
      geometrias: [bCorpo.construirGeo(T), geoOlhos],
      materiais: [matCorpo, matOlhos],
      atualizar(t = 0) { uTempo.value = Number.isFinite(t) ? t : 0 },
    }
    return cache[idx]
  }

  return function criarSombra(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    return montar(idx)
  }
}
