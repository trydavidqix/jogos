// Cenário da Luta de Legumes: cozinha de feira de Valdora rica e acolhedora!
// - bancada(): tábua de corte em y = 0, pano dobrado com dobras macias, janela com luz da tarde,
//   prateleiras com potes/temperos, tachos de cobre e alho pendurados, azulejos mais escuros ao fundo,
//   bandeirinhas da feira e fogão rústico. Expõe assentosPublico sem sobrepor nenhum espectador do chão!
// - publico(tipo 0..2): legumes pequenos torcendo em versão leve dos lutadores (batatinha, cenourinha
//   de topo redondo e aboborinha com gomos, botinhas, olhos com brilho e sorriso), InstancedMesh
//   com 2 geometrias e 630..648 tris (<= 700), setIndex em array simples e shader sem pow negativo.
import {
  BancoLuta, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  malhaPeca,
} from './baseLuta.js'

const { sin, cos, abs, max, PI } = Math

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
const COR_TAMPA = hexLin(0x78563a)
const COR_COBRE = hexLin(0xb87034)
const COR_COBRE_CL = hexLin(0xd6904c)
const COR_FERRO_F = hexLin(0x2c2e34)
const COR_ALHO = hexLin(0xddd2be)
const COR_ERVA = hexLin(0x467232)
const COR_JANELA_SOL = hexLin(0xf4d694)

const COR_PUB_0 = hexLin(0xc4975e)
const COR_PUB_0_SEC = hexLin(0x92683a)
const COR_PUB_1 = hexLin(0xe06d22)
const COR_PUB_1_SEC = hexLin(0xac4614)
const COR_PUB_2 = hexLin(0xde721c)
const COR_PUB_2_SEC = hexLin(0xa24412)
const COR_FOLHA_P = hexLin(0x4c8234)
const COR_FOLHA_CL = hexLin(0x74aa48)
const COR_BOTA_P = hexLin(0x5e3e26)
const COR_LUVA_P = hexLin(0xb24a3c)
const COR_OLHO_B = hexLin(0xf5f1e6)
const COR_OLHO_P = hexLin(0x16141a)
const COR_BRILHO_P = hexLin(0xffffff)
const COR_BOCA_P = hexLin(0x361c16)

/** 1) Cozinha de feira de Valdora rica com fundo mais escuro e formas arredondadas. */
export function prepararBancada(T, mL) {
  const q0 = criarQuadro(0, 0, 0)

  const bMad = new BancoLuta()
  const bCer = new BancoLuta()
  const bPano = new BancoLuta()
  const bMet = new BancoLuta()
  const bFerro = new BancoLuta()
  const bErva = new BancoLuta()
  const bJanela = new BancoLuta()

  // === 1. TÁBUA DE CORTE CENTRAL (topo exato y = 0, x = -3,8..+3,8 m) + TAMPO DE PEDRA (y = -0,10) ===
  addCaixaBoleada(bMad, quadroEm(q0, 0, -0.05, 0), 7.6, 0.10, 2.55, 0.03,
    (nx) => (abs(nx) > 0.88 ? COR_TABUA_B : COR_TABUA_A))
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

  // === 2. TOALHA DOBRADA COM DOBRAS SUAVES CAINDO SOBRE A BORDA DIREITA ===
  addSuperficieArco(bPano, q0, 14, 10, (u, v) => {
    const x = 4.10 + u * 1.45
    const dobra = sin(u * PI * 4.0) * 0.045 + sin(v * PI * 2.0) * 0.025
    if (v <= 0.58) {
      const f = v / 0.58
      return [x, -0.085 + 0.055 + dobra * (0.4 + 0.6 * f), -0.45 + f * 2.75]
    }
    const f = (v - 0.58) / 0.42
    return [x, -0.04 - f * 0.82, 2.30 + sin(f * PI * 0.5) * 0.08 + dobra * 0.8]
  }, (u) => {
    const faixa = abs(u - 0.22) < 0.08 || abs(u - 0.78) < 0.08
    return faixa ? COR_PANO_A : COR_PANO_B
  }, { inverter: false })

  // === 3. POTES COM TAMPA E CAIXOTE ATRÁS DA TÁBUA (posições livres dos 16 espectadores do chão!) ===
  // Cada assento fica exatamente no topo da tampa/caixote, com folga >= 0,46 m de todo espectador em posChao.
  const assentosPublico = [
    { x: -3.46, y: 0.40, z: -1.94 },
    { x: -1.52, y: 0.32, z: -2.08 },
    { x: 0.96, y: 0.44, z: -1.88 },
    { x: 2.66, y: 0.38, z: -2.14 },
  ]
  // Pote 0 (azul-petróleo, base y=-0,10 -> topo da tampa y=0,40)
  addTuboArcoCor(bCer, quadroEm(q0, -3.46, -0.10, -1.94), [[0, 0, 0], [0, 0.24, 0], [0, 0.46, 0]], [0.28, 0.30, 0.26], 12, () => COR_CERAM_A)
  addTuboArcoCor(bMad, quadroEm(q0, -3.46, 0.36, -1.94), [[0, 0, 0], [0, 0.04, 0]], [0.27, 0.25], 12, () => COR_TAMPA)
  // Caixote 1 (madeira, base y=-0,10 -> topo y=0,32)
  addCaixaBoleada(bMad, quadroEm(q0, -1.52, 0.11, -2.08, 0.10), 0.56, 0.42, 0.44, 0.04, COR_MAD_PRAT)
  // Pote 2 (terracota, base y=-0,10 -> topo da tampa y=0,44)
  addTuboArcoCor(bCer, quadroEm(q0, 0.96, -0.10, -1.88), [[0, 0, 0], [0, 0.26, 0], [0, 0.50, 0]], [0.28, 0.30, 0.26], 12, () => COR_CERAM_B)
  addTuboArcoCor(bMad, quadroEm(q0, 0.96, 0.40, -1.88), [[0, 0, 0], [0, 0.04, 0]], [0.27, 0.25], 12, () => COR_TAMPA)
  // Pote 3 (ocre à direita, base y=-0,10 -> topo da tampa y=0,38, bem afastado do espectador em (2.72,-1.66)!)
  addTuboArcoCor(bCer, quadroEm(q0, 2.66, -0.10, -2.14), [[0, 0, 0], [0, 0.22, 0], [0, 0.44, 0]], [0.28, 0.30, 0.26], 12, () => COR_CERAM_C)
  addTuboArcoCor(bMad, quadroEm(q0, 2.66, 0.34, -2.14), [[0, 0, 0], [0, 0.04, 0]], [0.27, 0.25], 12, () => COR_TAMPA)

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
    addTuboArcoCor(bFerro, q0, [[tx, 3.72, -2.92], [tx, 3.30, -2.92]], 0.025, 5, () => COR_FERRO_F)
    addTuboArcoCor(bMet, quadroEm(q0, tx, 2.86, -2.92, 0, PI * 0.5, 0), [[0, -0.14, 0], [0, 0.14, 0]], [tr, tr * 0.92], 14,
      (t) => mistCor(COR_COBRE, COR_COBRE_CL, t))
    addTuboArcoCor(bFerro, q0, [[tx, 2.86 + tr * 0.9, -2.92], [tx, 3.34, -2.92]], 0.038, 6, () => COR_FERRO_F)
  }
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
  addCaixaBoleada(bMet, quadroEm(q0, 3.85, 0.72, -2.78), 1.05, 0.76, 0.08, 0.03, COR_COBRE)
  addTuboArcoCor(bFerro, q0, [[4.45, 1.80, -3.65], [4.45, 4.95, -3.65]], 0.24, 10, () => COR_FERRO_F)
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

/** Superfície de revolução leve para corpinhos do público com silhueta reconhecível (<= 144 tris!). */
function addMiniLegume(banco, q, nu, nv, posFn, corFn) {
  const passo = nu + 1
  const pos = [], uv = [], cor = [], idx = []
  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      const p = posFn(u, v)
      const c = corFn(u, v)
      const w = q(p[0], p[1], p[2])
      pos.push(w[0], w[1], w[2])
      uv.push(u, v)
      cor.push(c[0], c[1], c[2])
    }
  }
  for (let j = 0; j < nv; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < nu; i++) {
      idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
    }
  }
  banco.anexar(pos, uv, cor, idx)
}

/** 2) Público de legumes pequenos torcendo, para InstancedMesh (2 geos, 630..648 tris <= 700!). */
export function prepararPublico(T, _mL) {
  const q0 = criarQuadro(0, 0, 0)
  const uTempo = { value: 0 }
  const uAnimacao = { value: 0 }
  const cache = [null, null, null]

  function aplicarTorcida(mat, chave) {
    mat.customProgramCacheKey = () => `luta-publico-v3-${chave}`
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
    color: 0xffffff, vertexColors: true, roughness: 0.70, metalness: 0.02,
  }), 'corpo')
  const matOlhos = aplicarTorcida(new T.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.08, clearcoat: 0.95, clearcoatRoughness: 0.06,
  }), 'olhos')

  // Olhos brilhantes partilhados (pupila escura + pontinho de brilho branco = 144 tris!)
  const bOlhos = new BancoLuta()
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOlhos, quadroEm(q0, sx * 0.056, 0.24, 0.164), 0.022, 0.025, 0.015, () => COR_OLHO_P, 6, 4)
    addEsferaArcoCor(bOlhos, quadroEm(q0, sx * 0.056 - 0.008, 0.250, 0.175), 0.008, 0.008, 0.005, () => COR_BRILHO_P, 4, 3)
  }
  const geoOlhos = bOlhos.construirGeo(T)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bCorpo = new BancoLuta()

    if (idx === 0) {
      // Tipo 0 — Batatinha irregular com manchas de terra + broto de 2 folhas (~648 tris total)
      addMiniLegume(bCorpo, q0, 10, 6, (u, v) => {
        const phi = v * PI, th = u * PI * 2, sp = sin(phi), cp = cos(phi)
        const r = 1.0 + 0.07 * sp * sin(th * 2 + 0.6) + 0.04 * sp * cos(th * 3)
        return [cos(th) * sp * 0.155 * r, 0.22 + cp * 0.178, -sin(th) * sp * 0.148 * r]
      }, (u, v) => mistCor(COR_PUB_0, COR_PUB_0_SEC, (sin(u * PI * 4 + v * 5) * 0.5 + 0.5) * 0.35))
      addTuboArcoCor(bCorpo, q0, [[0, 0.38, 0], [0.02, 0.44, 0], [0.05, 0.48, 0.01]], [0.022, 0.016, 0.010], 4, () => COR_FOLHA_P)
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0.08, 0.48, 0.01, 0, 0, -0.4), 0.048, 0.022, 0.028, () => COR_FOLHA_CL, 4, 3)
      addEsferaArcoCor(bCorpo, quadroEm(q0, -0.04, 0.47, -0.01, 0, 0, 0.4), 0.042, 0.020, 0.024, () => COR_FOLHA_CL, 4, 3)
    } else if (idx === 1) {
      // Tipo 1 — Cenourinha com anéis, ponta arredondada, topo cheio e 3 folhinhas (~648 tris total)
      addMiniLegume(bCorpo, q0, 10, 6, (u, v) => {
        const th = u * PI * 2
        const y = 0.41 - v * 0.35
        let r
        if (v < 0.20) r = 0.152 * sin((v / 0.20) * PI * 0.5)
        else if (v < 0.82) r = 0.152 * (1.0 - 0.42 * ((v - 0.20) / 0.62))
        else r = 0.088 * cos(((v - 0.82) / 0.18) * PI * 0.5)
        const rf = max(0.0001, r)
        return [cos(th) * rf, y, -sin(th) * rf * 0.96]
      }, (_u, v) => {
        const s = sin(v * PI * 7.0)
        return mistCor(COR_PUB_1, COR_PUB_1_SEC, (s * s) * 0.32)
      })
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2 + 0.3
        addTuboArcoCor(bCorpo, q0, [[0, 0.39, 0], [sin(a) * 0.055, 0.47, cos(a) * 0.055], [sin(a) * 0.10, 0.50, cos(a) * 0.10]],
          [0.024, 0.026, 0.008], 4, (t) => mistCor(COR_FOLHA_P, COR_FOLHA_CL, t))
      }
    } else {
      // Tipo 2 — Aboborinha com 6 gomos macios + talinho curvado (~630 tris total)
      addMiniLegume(bCorpo, q0, 12, 6, (u, v) => {
        const phi = v * PI, th = u * PI * 2, sp = sin(phi), cp = cos(phi)
        const gomo = 1.0 + 0.095 * abs(sin(th * 3.0)) * sp
        return [cos(th) * sp * 0.168 * gomo, 0.21 + cp * 0.158, -sin(th) * sp * 0.146 * gomo]
      }, (u) => mistCor(COR_PUB_2_SEC, COR_PUB_2, 0.25 + 0.75 * abs(sin(u * PI * 6.0))))
      addTuboArcoCor(bCorpo, q0, [[0, 0.35, 0], [0.02, 0.42, 0], [-0.02, 0.46, 0.02]], [0.042, 0.028, 0.016], 5, () => COR_FOLHA_P)
    }

    // Sclera branca dos olhos + sorriso alegre + bracinhos com luva erguidos + botinhas assentes em y = 0!
    for (const sx of [-1, 1]) {
      addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.056, 0.24, 0.146), 0.036, 0.040, 0.024, () => COR_OLHO_B, 6, 4)
      addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.185, 0.29, 0.04, 0, 0, -sx * 0.62), 0.040, 0.082, 0.040,
        (_u, v) => (v < 0.45 ? COR_LUVA_P : COR_PUB_0), 6, 4)
      addEsferaArcoCor(bCorpo, quadroEm(q0, sx * 0.075, 0.032, 0.028), 0.044, 0.032, 0.064, () => COR_BOTA_P, 6, 4)
    }
    addTuboArcoCor(bCorpo, q0, [[-0.048, 0.184, 0.154], [0, 0.166, 0.166], [0.048, 0.184, 0.154]], 0.011, 4, () => COR_BOCA_P)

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
