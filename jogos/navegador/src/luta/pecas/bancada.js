// Cenário da Luta de Legumes:
// - bancada(): bancada de cozinha realista de luz quente, com tábua de corte em y = 0,
//   azulejos ao fundo, pano dobrado sem textura e utensílios sem marcas.
// - publico(tipo 0..2): legumes pequenos a assistir em InstancedMesh (<= 2 geos, <= 500 tris).
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  malhaPeca,
} from './baseLuta.js'

const { sin, PI } = Math

const COR_PEDRA_B = hexLin(0xccbca4)
const COR_TABUA_A = hexLin(0xa27446)
const COR_TABUA_B = hexLin(0x825a34)
const COR_AZUL_A = hexLin(0xe6dcc8)
const COR_AZUL_B = hexLin(0xd4c6ae)
const COR_PANO_A = hexLin(0xb8463a)
const COR_PANO_B = hexLin(0xe6dac4)
const COR_CERAM = hexLin(0x467486)
const COR_COBRE = hexLin(0xc47e3c)
const COR_ERVA = hexLin(0x4e7c36)

const COR_PUB_0 = hexLin(0xc0925a)
const COR_PUB_1 = hexLin(0xd86b24)
const COR_PUB_2 = hexLin(0xc84038)
const COR_FOLHA_P = hexLin(0x4c7e34)
const COR_OLHO_P = hexLin(0x181a22)

/** 1) Bancada de cozinha acolhedora com tábua de corte em y = 0 e utensílios sem marcas. */
export function prepararBancada(T, mL) {
  const q0 = criarQuadro(0, 0, 0)

  // Tampo da bancada (topo em y = -0,08) + tábua de corte central com topo exato em y = 0!
  const bMad = new BancoCor()
  // Tábua de corte larga onde os legumes lutam (x = -4,6..+4,6 m, topo exatamente em y = 0!)
  addCaixaBoleada(bMad, quadroEm(q0, 0, -0.06, 0), 9.4, 0.12, 3.2, 0.03,
    (nx) => (Math.abs(nx) > 0.85 ? COR_TABUA_B : COR_TABUA_A))
  // Rolo de massa de madeira atrás à esquerda (todo no mesmo quadro para cabos 100% alinhados!)
  const qRolo = quadroEm(q0, -4.8, 0.14, -1.65, 0.25, 0, PI * 0.5)
  addTuboArcoCor(bMad, qRolo, [[0, -0.92, 0], [0, 0.92, 0]], 0.22, 12, () => COR_TABUA_A)
  addTuboArcoCor(bMad, qRolo, [[0, -1.32, 0], [0, -0.90, 0]], 0.08, 8, () => COR_TABUA_B)
  addTuboArcoCor(bMad, qRolo, [[0, 0.90, 0], [0, 1.32, 0]], 0.08, 8, () => COR_TABUA_B)
  // Colher de pau encostada atrás à direita (cabo e concha no mesmo quadro, assente no tampo y = -0,08!)
  const qColher = quadroEm(q0, 4.9, -0.015, -1.55, -0.35)
  addTuboArcoCor(bMad, qColher, [[-1.05, 0, 0], [0.88, 0, 0]], 0.065, 8, () => COR_TABUA_A)
  addEsferaArcoCor(bMad, quadroEm(qColher, 1.05, 0.01, 0), 0.32, 0.08, 0.22, () => COR_TABUA_B, 9, 6)
  const geoMad = bMad.construirGeo(T)

  // Tampo de pedra quente + parede de azulejos ao fundo + tigela e pote de sal
  const bCer = new BancoCor()
  addCaixaBoleada(bCer, quadroEm(q0, 0, -0.44, -0.35), 14.0, 0.72, 5.2, 0.06, COR_PEDRA_B)
  addCaixaBoleada(bCer, quadroEm(q0, 0, 2.20, -2.80), 14.0, 5.20, 0.30, 0.04,
    (nx, ny) => (((Math.floor((nx + 1) * 7) + Math.floor((ny + 1) * 4)) % 2 === 0) ? COR_AZUL_A : COR_AZUL_B))
  // Tigela cerâmica azulada atrás à esquerda + pote de sal à direita (assentes no tampo y = -0,08!)
  addTuboArcoCor(bCer, quadroEm(q0, -5.6, -0.08, -0.55), [[0, 0, 0], [0, 0.38, 0], [0, 0.76, 0]], [0.58, 0.84, 0.92], 14, () => COR_CERAM)
  addTuboArcoCor(bCer, quadroEm(q0, 5.4, -0.08, -0.55), [[0, 0, 0], [0, 0.88, 0]], [0.52, 0.48], 12, () => COR_AZUL_A)
  const geoCer = bCer.construirGeo(T)

  // Pano de cozinha dobrado listrado (sem textura, cor nos vértices!)
  const bPano = new BancoCor()
  addCaixaBoleada(bPano, quadroEm(q0, 5.25, -0.02, 0.78, 0.14), 1.85, 0.12, 1.45, 0.04,
    (nx) => (Math.floor((nx + 1) * 4) % 2 === 0 ? COR_PANO_A : COR_PANO_B))
  const geoPano = bPano.construirGeo(T)

  // Panela de cobre pequena + vasinho de tempero verde no fundo
  const bMet = new BancoCor()
  addTuboArcoCor(bMet, quadroEm(q0, 2.4, -0.08, -2.05), [[0, 0, 0], [0, 0.78, 0]], [0.68, 0.72], 14, () => COR_COBRE)
  addTuboArcoCor(bMet, quadroEm(q0, 2.4, 0.46, -2.05, 0.3, 0, PI * 0.5), [[0, 0.68, 0], [0, 1.55, 0]], 0.07, 7, () => COR_COBRE)
  const geoMet = bMet.construirGeo(T)

  const bErva = new BancoCor()
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2
    addEsferaArcoCor(bErva, quadroEm(q0, 5.4 + Math.sin(a) * 0.20, 0.86, -0.55 + Math.cos(a) * 0.20, a, 0.3, 0),
      0.16, 0.28, 0.10, () => COR_ERVA, 7, 4)
  }
  const geoErva = bErva.construirGeo(T)

  return function criarBancada() {
    const grupo = new T.Group()
    grupo.name = 'luta-bancada'
    grupo.add(malhaPeca(T, geoMad, mL.madeiraClara, 'bancada-madeira'))
    grupo.add(malhaPeca(T, geoCer, mL.ceramica, 'bancada-ceramica'))
    grupo.add(malhaPeca(T, geoPano, mL.pano, 'bancada-pano'))
    grupo.add(malhaPeca(T, geoMet, mL.metal, 'bancada-cobre'))
    grupo.add(malhaPeca(T, geoErva, mL.folha, 'bancada-ervas'))

    function atualizar() {}

    return { grupo, atualizar, alturaTabua: 0, larguraTabua: 9.4 }
  }
}

/** 2) Público de legumes pequenos torcendo, para InstancedMesh (2 geos, 488..500 tris <= 700!). */
export function prepararPublico(T, mL) {
  const q0 = criarQuadro(0, 0, 0)
  const uTempo = { value: 0 }
  const cache = [null, null, null]

  function aplicarTorcida(mat, chave) {
    mat.customProgramCacheKey = () => `luta-publico-${chave}`
    mat.userData.uTempo = uTempo
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTempo = uTempo
      s.vertexShader = s.vertexShader
        .replace('void main() {', 'attribute float aFase;\nuniform float uTempo;\nvoid main() {')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { float cic = uTempo * 4.4 + aFase * 6.28318;
            float s = sin(cic);
            float pulo = max(0.0, s);
            float achat = max(0.0, 0.0 - s);
            transformed.xz *= (1.0 + achat * 0.14 - pulo * 0.08);
            transformed.y = transformed.y * (1.0 - achat * 0.16 + pulo * 0.12) + pulo * pulo * 0.18; }`)
    }
    return mat
  }

  const matCorpo = aplicarTorcida(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.72, metalness: 0.02,
  }), 'corpo')
  const matOlhos = aplicarTorcida(new T.MeshPhysicalMaterial({
    color: 0x161820, roughness: 0.12, clearcoat: 0.9,
  }), 'olhos')

  // Olhos partilhados (2 esferas 6x4 = 96 tris!)
  const bOlhos = new BancoCor()
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOlhos, quadroEm(q0, sx * 0.058, 0.22, 0.145), 0.024, 0.026, 0.018, () => COR_OLHO_P, 6, 4)
  }
  const geoOlhos = bOlhos.construirGeo(T)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bCorpo = new BancoCor()
    if (idx === 0) {
      // Tipo 0 — Batatinha espectadora (392 + 96 = 488 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.20, 0), 0.155, 0.175, 0.15, () => COR_PUB_0, 12, 8)
      addTuboArcoCor(bCorpo, q0, [[0, 0.36, 0], [0.04, 0.44, 0]], [0.024, 0.012], 4, () => COR_FOLHA_P)
    } else if (idx === 1) {
      // Tipo 1 — Cenourinha espectadora (400 + 96 = 496 tris!)
      addTuboArcoCor(bCorpo, q0, [[0, 0.06, 0], [0, 0.24, 0], [0, 0.38, 0]], [0.08, 0.14, 0.15], 10, () => COR_PUB_1)
      for (const sx of [-0.05, 0, 0.05]) {
        addEsferaArcoCor(bCorpo, quadroEm(q0, sx, 0.44, 0), 0.036, 0.072, 0.036, () => COR_FOLHA_P, 6, 4)
      }
    } else {
      // Tipo 2 — Tomatinho espectador (404 + 96 = 500 tris!)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.19, 0), 0.17, 0.155, 0.165,
        (_u, v) => mistCor(COR_PUB_2, COR_PUB_1, v * 0.2), 12, 8)
      addTuboArcoCor(bCorpo, q0, [[0, 0.33, 0], [0, 0.40, 0]], [0.05, 0.02], 6, () => COR_FOLHA_P)
    }
    // Braços erguidos torcendo + pezinhos tocando y = 0
    for (const sx of [-1, 1]) {
      addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.18, 0.28, 0.04, 0, 0, -sx * 0.65), 0.036, 0.085, 0.036, () => COR_PUB_0, 5, 4)
      addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.08, 0.032, 0.02), 0.042, 0.032, 0.055, () => COR_PUB_0, 6, 4)
    }

    cache[idx] = {
      geometrias: [bCorpo.construirGeo(T), geoOlhos],
      materiais: [matCorpo, matOlhos],
      atualizar(t = 0) { uTempo.value = Number.isFinite(t) ? t : 0 },
    }
    return cache[idx]
  }

  return function criarPublico(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    return montar(idx)
  }
}
