// Cenário da Luta de Legumes: cozinha de feira de Valdora rica e acolhedora!
// - bancada(): tábua de corte em y = 0, pano dobrado e caído com dobras macias, janela com luz
//   da tarde, prateleiras com potes/temperos, tachos de cobre e alho pendurados, azulejos mais
//   escuros ao fundo, bandeirinhas da feira e fogão rústico. Expõe assentosPublico sobre potes.
// - publico(tipo 0..2): legumes pequenos torcendo em InstancedMesh (2 geos, 488..500 tris <= 700),
//   com reação a golpes via uAnimacao no shader (no modo calmo, só balançar suave).
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  malhaPeca,
} from './baseLuta.js'

const { sin, cos, PI } = Math

// Cores da bancada (frente quente e nítida; fundo propositalmente mais escuro para destacar os lutadores!)
const COR_PEDRA_B = hexLin(0xb8a48c)
const COR_TABUA_A = hexLin(0xa87848)
const COR_TABUA_B = hexLin(0x845a34)
const COR_MAD_FUNDO = hexLin(0x4c3422)
const COR_MAD_PRAT = hexLin(0x5e402a)
const COR_AZUL_A = hexLin(0x8c7e6c)
const COR_AZUL_B = hexLin(0x746858)
const COR_REBOCO = hexLin(0x5e5246)
const COR_PANO_A = hexLin(0xa84638)
const COR_PANO_B = hexLin(0xe2d4b8)
const COR_PANO_C = hexLin(0x28665a)
const COR_PANO_D = hexLin(0xd89c3c)
const COR_CERAM_A = hexLin(0x3a6474)
const COR_CERAM_B = hexLin(0x8c4e36)
const COR_CERAM_C = hexLin(0x9e8258)
const COR_COBRE = hexLin(0xb87034)
const COR_COBRE_CL = hexLin(0xd6904c)
const COR_FERRO_F = hexLin(0x2c2e34)
const COR_ALHO = hexLin(0xddd2be)
const COR_ERVA = hexLin(0x467232)
const COR_JANELA_SOL = hexLin(0xf4d694)

const COR_PUB_0 = hexLin(0xc0925a)
const COR_PUB_1 = hexLin(0xd86b24)
const COR_PUB_2 = hexLin(0xc84038)
const COR_FOLHA_P = hexLin(0x4c7e34)
const COR_OLHO_P = hexLin(0x181a22)

/** 1) Cozinha de feira de Valdora rica com fundo mais escuro e formas arredondadas. */
export function prepararBancada(T, mL) {
  const q0 = criarQuadro(0, 0, 0)

  const bMad = new BancoCor()
  const bCer = new BancoCor()
  const bPano = new BancoCor()
  const bMet = new BancoCor()
  const bFerro = new BancoCor()
  const bErva = new BancoCor()
  const bJanela = new BancoCor()

  // === 1. TÁBUA DE CORTE CENTRAL (topo exato y = 0, x = -3,8..+3,8 m) + TAMPO DE PEDRA (y = -0,10) ===
  addCaixaBoleada(bMad, quadroEm(q0, 0, -0.05, 0), 7.6, 0.10, 2.55, 0.03,
    (nx) => (Math.abs(nx) > 0.88 ? COR_TABUA_B : COR_TABUA_A))
  addCaixaBoleada(bCer, quadroEm(q0, 0, -0.46, -0.75), 16.4, 0.72, 6.2, 0.06, COR_PEDRA_B)

  // Rolo de massa à esquerda (fora da área de luta [-2,85..+2,85])
  const qRolo = quadroEm(q0, -4.75, 0.12, -0.85, 0.28, 0, PI * 0.5)
  addTuboArcoCor(bMad, qRolo, [[0, -0.82, 0], [0, 0.82, 0]], 0.21, 12, () => COR_TABUA_A)
  addTuboArcoCor(bMad, qRolo, [[0, -1.18, 0], [0, -0.80, 0]], 0.075, 8, () => COR_TABUA_B)
  addTuboArcoCor(bMad, qRolo, [[0, 0.80, 0], [0, 1.18, 0]], 0.075, 8, () => COR_TABUA_B)

  // Colher de pau atrás à direita
  const qColher = quadroEm(q0, 4.75, -0.03, -1.25, -0.32)
  addTuboArcoCor(bMad, qColher, [[-0.95, 0, 0], [0.80, 0, 0]], 0.06, 8, () => COR_TABUA_A)
  addEsferaArcoCor(bMad, quadroEm(qColher, 0.96, 0.01, 0), 0.30, 0.08, 0.21, () => COR_TABUA_B, 9, 6)

  // === 2. TOALHA DOBRADA COM DOBRAS SUAVES CAINDO SOBRE A BORDA DIREITA (sem placa dura!) ===
  addSuperficieArco(bPano, q0, 14, 10, (u, v) => {
    const x = 4.10 + u * 1.45
    const dobra = sin(u * PI * 4.0) * 0.045 + sin(v * PI * 2.0) * 0.025
    // Parte de cima repousa sobre o tampo (v = 0..0,58) e depois cai macia na frente da bancada!
    if (v <= 0.58) {
      const f = v / 0.58
      return [x, -0.085 + 0.055 + dobra * (0.4 + 0.6 * f), -0.45 + f * 2.75]
    }
    const f = (v - 0.58) / 0.42
    return [x, -0.04 - f * 0.82, 2.30 + sin(f * PI * 0.5) * 0.08 + dobra * 0.8]
  }, (u) => {
    const faixa = Math.abs(u - 0.22) < 0.08 || Math.abs(u - 0.78) < 0.08
    return faixa ? COR_PANO_A : COR_PANO_B
  }, { inverter: false })

  // === 3. POTES E CAIXOTES ATRÁS DA TÁBUA (onde parte do público senta para assistir!) ===
  const assentosPublico = [
    { x: -3.25, y: 0.42, z: -1.85 },
    { x: -1.55, y: 0.34, z: -2.05 },
    { x: 0.95, y: 0.48, z: -2.18 },
    { x: 2.85, y: 0.38, z: -1.92 },
  ]
  // Tigela invertida + potes cerâmicos + caixote de madeira
  addTuboArcoCor(bCer, quadroEm(q0, -3.25, -0.10, -1.85), [[0, 0, 0], [0, 0.52, 0]], [0.44, 0.38], 12, () => COR_CERAM_A)
  addCaixaBoleada(bMad, quadroEm(q0, -1.55, 0.12, -2.05, 0.12), 0.82, 0.44, 0.62, 0.04, COR_MAD_PRAT)
  addTuboArcoCor(bCer, quadroEm(q0, 0.95, -0.10, -2.18), [[0, 0, 0], [0, 0.58, 0]], [0.46, 0.40], 12, () => COR_CERAM_B)
  addTuboArcoCor(bCer, quadroEm(q0, 2.85, -0.10, -1.92), [[0, 0, 0], [0, 0.48, 0]], [0.42, 0.36], 12, () => COR_CERAM_C)

  // Vaso de ervas no canto distante direito (bem longe dos lutadores!)
  addTuboArcoCor(bCer, quadroEm(q0, 5.15, -0.10, -1.95), [[0, 0, 0], [0, 0.72, 0]], [0.42, 0.48], 12, () => COR_CERAM_B)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2
    addEsferaArcoCor(bErva, quadroEm(q0, 5.15 + sin(a) * 0.22, 0.72, -1.95 + cos(a) * 0.22, a, 0.35, 0),
      0.16, 0.28, 0.10, () => COR_ERVA, 7, 4)
  }

  // === 4. PAREDE DE AZULEJOS 3D E REBOCO MAIS ESCUROS AO FUNDO (z = -4,15) ===
  addCaixaBoleada(bCer, quadroEm(q0, 0, 1.05, -4.24), 16.4, 2.35, 0.24, 0.04, COR_REBOCO)
  for (let col = 0; col < 24; col++) {
    for (let lin = 0; lin < 4; lin++) {
      const tx = -5.75 + col * 0.50
      const ty = 0.22 + lin * 0.50
      const par = (col + lin) % 2 === 0
      const corAz = par ? COR_AZUL_A : ((col + lin * 3) % 5 === 0 ? COR_CERAM_A : COR_AZUL_B)
      addCaixaBoleada(bCer, quadroEm(q0, tx, ty, -4.09), 0.46, 0.46, 0.06, 0.016, corAz)
    }
  }
  addCaixaBoleada(bCer, quadroEm(q0, 0, 3.65, -4.25), 16.4, 3.10, 0.24, 0.04, COR_REBOCO)
  addCaixaBoleada(bMad, quadroEm(q0, 0, 2.22, -4.02), 16.4, 0.16, 0.18, 0.03, COR_MAD_FUNDO)

  // === 5. JANELA ARQUEADA COM LUZ DA TARDE A ENTRAR (esquerda-fundo x = -3,1, z = -4,0) ===
  addCaixaBoleada(bJanela, quadroEm(q0, -3.1, 3.05, -4.06), 2.25, 2.25, 0.08, 0.02, COR_JANELA_SOL)
  // Moldura grossa de madeira + cruzeta + peitoril
  addCaixaBoleada(bMad, quadroEm(q0, -3.1, 1.88, -3.92), 2.65, 0.22, 0.42, 0.04, COR_MAD_FUNDO)
  addCaixaBoleada(bMad, quadroEm(q0, -3.1, 4.22, -3.96), 2.60, 0.22, 0.28, 0.04, COR_MAD_FUNDO)
  for (const sx of [-1.18, 1.18]) {
    addCaixaBoleada(bMad, quadroEm(q0, -3.1 + sx, 3.05, -3.96), 0.22, 2.35, 0.28, 0.04, COR_MAD_FUNDO)
  }
  addCaixaBoleada(bMad, quadroEm(q0, -3.1, 3.05, -3.96), 0.12, 2.25, 0.16, 0.02, COR_MAD_PRAT)
  addCaixaBoleada(bMad, quadroEm(q0, -3.1, 3.05, -3.96), 2.25, 0.12, 0.16, 0.02, COR_MAD_PRAT)

  // === 6. PRATELEIRAS DE MADEIRA COM POTES E TEMPEROS (centro e direita, z = -3,72) ===
  for (const [px, py, pw] of [[0.65, 1.95, 3.8], [0.55, 3.02, 3.4]]) {
    addCaixaBoleada(bMad, quadroEm(q0, px, py, -3.72), pw, 0.16, 0.72, 0.03, COR_MAD_PRAT)
    for (const sx of [-pw * 0.38, pw * 0.38]) {
      addTuboArcoCor(bMad, q0, [[px + sx, py - 0.52, -4.04], [px + sx, py - 0.06, -3.48]], 0.08, 6, () => COR_MAD_FUNDO)
    }
  }
  // Potes redondos, garrafinhas de azeite e tigelas empilhadas nas prateleiras
  const potes = [
    [-0.72, 2.03, 0.26, 0.56, COR_CERAM_A], [-0.08, 2.03, 0.22, 0.42, COR_CERAM_C],
    [0.52, 2.03, 0.28, 0.62, COR_CERAM_B], [1.22, 2.03, 0.24, 0.46, COR_CERAM_A],
    [1.86, 2.03, 0.20, 0.54, COR_CERAM_C],
    [-0.55, 3.10, 0.24, 0.48, COR_CERAM_B], [0.18, 3.10, 0.30, 0.36, COR_CERAM_A],
    [0.95, 3.10, 0.22, 0.52, COR_CERAM_C], [1.62, 3.10, 0.26, 0.42, COR_CERAM_B],
  ]
  for (const [jx, jy, jr, jh, jc] of potes) {
    addTuboArcoCor(bCer, quadroEm(q0, jx, jy, -3.72), [[0, 0, 0], [0, jh * 0.75, 0], [0, jh, 0]], [jr, jr * 0.96, jr * 0.62], 10, () => jc)
    addEsferaArcoCor(bMad, quadroEm(q0, jx, jy + jh + 0.04, -3.72), jr * 0.58, 0.08, jr * 0.58, () => COR_MAD_FUNDO, 7, 4)
  }

  // === 7. BARRA SUPERIOR COM TACHOS DE COBRE E RÉSTEAS DE ALHO PENDURADOS ===
  addTuboArcoCor(bFerro, q0, [[-4.8, 3.72, -2.92], [4.8, 3.72, -2.92]], 0.055, 6, () => COR_FERRO_F)
  for (const [tx, tr] of [[-1.65, 0.46], [-0.45, 0.38], [1.95, 0.50]]) {
    // Gancho de ferro + tacho redondo de cobre pendurado
    addTuboArcoCor(bFerro, q0, [[tx, 3.72, -2.92], [tx, 3.30, -2.92]], 0.025, 5, () => COR_FERRO_F)
    addTuboArcoCor(bMet, quadroEm(q0, tx, 2.86, -2.92, 0, PI * 0.5, 0), [[0, -0.14, 0], [0, 0.14, 0]], [tr, tr * 0.92], 14,
      (t) => mistCor(COR_COBRE, COR_COBRE_CL, t))
    addTuboArcoCor(bFerro, q0, [[tx, 2.86 + tr * 0.9, -2.92], [tx, 3.34, -2.92]], 0.038, 6, () => COR_FERRO_F)
  }
  // Duas résteas de alho penduradas com bulbos redondos
  for (const ax of [-2.45, 0.95]) {
    addTuboArcoCor(bPano, q0, [[ax, 3.72, -2.92], [ax, 2.75, -2.92]], 0.026, 5, () => COR_PANO_B)
    for (let k = 0; k < 5; k++) {
      const a = k * 1.4
      addEsferaArcoCor(bCer, quadroEm(q0, ax + sin(a) * 0.09, 3.36 - k * 0.15, -2.92 + cos(a) * 0.09), 0.11, 0.10, 0.11, () => COR_ALHO, 7, 5)
    }
  }

  // === 8. BANDEIRINHAS DA FEIRA DE VALDORA EM CURVA SUAVE NO ALTO ===
  const coresBand = [COR_PANO_A, COR_PANO_D, COR_PANO_C, COR_PANO_B]
  const ptsFio = []
  for (let i = 0; i <= 12; i++) {
    const u = i / 12
    const bx = -5.6 + u * 11.2
    const by = 3.72 - sin(u * PI) * 0.56
    ptsFio.push([bx, by, -3.22])
    if (i > 0 && i < 12) {
      const cB = coresBand[i % coresBand.length]
      addSuperficieArco(bPano, q0, 2, 2, (fu, fv) => [
        bx + (fu - 0.5) * 0.44 * (1 - fv),
        by - fv * 0.46,
        -3.22 + sin(fv * PI) * 0.04,
      ], () => cB, { inverter: false })
    }
  }
  addTuboArcoCor(bFerro, q0, ptsFio, 0.018, 5, () => COR_MAD_FUNDO)

  // === 9. FOGÃO RÚSTICO DE FERRO AO FUNDO-DIREITA (x = 4,0, z = -3,45) COM CHALEIRA DE COBRE ===
  addCaixaBoleada(bFerro, quadroEm(q0, 4.0, 0.85, -3.45), 2.35, 1.95, 1.30, 0.08, COR_FERRO_F)
  // Portinha de forno com aro de cobre + chaminé subindo
  addCaixaBoleada(bMet, quadroEm(q0, 3.85, 0.72, -2.78), 1.05, 0.76, 0.08, 0.03, COR_COBRE)
  addTuboArcoCor(bFerro, q0, [[4.45, 1.80, -3.65], [4.45, 4.95, -3.65]], 0.24, 10, () => COR_FERRO_F)
  // Chaleira redonda de cobre sobre o fogão
  addEsferaArcoCor(bMet, quadroEm(q0, 3.45, 2.08, -3.35), 0.36, 0.28, 0.36, () => COR_COBRE_CL, 10, 7)
  addTuboArcoCor(bFerro, q0, [[3.45, 2.32, -3.35], [3.45, 2.58, -3.35]], 0.04, 6, () => COR_FERRO_F)

  const geoMad = bMad.construirGeo(T)
  const geoCer = bCer.construirGeo(T)
  const geoPano = bPano.construirGeo(T)
  const geoMet = bMet.construirGeo(T)
  const geoFerro = bFerro.construirGeo(T)
  const geoErva = bErva.construirGeo(T)
  const geoJanela = bJanela.construirGeo(T)

  return function criarBancada() {
    const grupo = new T.Group()
    grupo.name = 'luta-bancada'
    grupo.add(malhaPeca(T, geoMad, mL.madeiraClara, 'bancada-madeira'))
    grupo.add(malhaPeca(T, geoCer, mL.ceramica, 'bancada-ceramica'))
    grupo.add(malhaPeca(T, geoPano, mL.pano, 'bancada-pano'))
    grupo.add(malhaPeca(T, geoMet, mL.metal, 'bancada-cobre'))
    grupo.add(malhaPeca(T, geoFerro, mL.ferro, 'bancada-fogao'))
    grupo.add(malhaPeca(T, geoErva, mL.folha, 'bancada-ervas'))
    grupo.add(malhaPeca(T, geoJanela, mL.janelaLuz, 'bancada-janela', false))

    function atualizar() {}

    return {
      grupo,
      atualizar,
      alturaTabua: 0,
      larguraTabua: 7.6,
      assentosPublico: assentosPublico.map((p) => ({ ...p })),
    }
  }
}

/** 2) Público de legumes pequenos torcendo, para InstancedMesh (2 geos, 488..500 tris <= 700!). */
export function prepararPublico(T, mL) {
  const q0 = criarQuadro(0, 0, 0)
  const uTempo = { value: 0 }
  const uAnimacao = { value: 0 }
  const cache = [null, null, null]

  function aplicarTorcida(mat, chave) {
    mat.customProgramCacheKey = () => `luta-publico-v2-${chave}`
    mat.userData.uTempo = uTempo
    mat.userData.uAnimacao = uAnimacao
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTempo = uTempo
      s.uniforms.uAnimacao = uAnimacao
      s.vertexShader = s.vertexShader
        .replace('void main() {', 'attribute float aFase;\nuniform float uTempo;\nuniform float uAnimacao;\nvoid main() {')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { float cic = uTempo * 3.8 + aFase * 6.28318;
            float s = sin(cic);
            float pulo = max(0.0, s);
            float achat = max(0.0, 0.0 - s);
            float empolga = 0.35 + uAnimacao * 1.15;
            transformed.xz *= (1.0 + achat * 0.10 * empolga - pulo * 0.06 * empolga);
            transformed.y = transformed.y * (1.0 - achat * 0.12 * empolga + pulo * 0.10 * empolga) + pulo * pulo * (0.06 + uAnimacao * 0.24); }`)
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
      atualizar(t = 0, animacao = 0) {
        uTempo.value = Number.isFinite(t) ? t : 0
        uAnimacao.value = Number.isFinite(animacao) ? Math.max(0, Math.min(1, animacao)) : 0
      },
    }
    return cache[idx]
  }

  return function criarPublico(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    return montar(idx)
  }
}
