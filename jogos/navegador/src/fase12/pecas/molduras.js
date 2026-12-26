// 4 Molduras gigantes atravessáveis da Fase 12 — Abismo Esquecido (O Segredo das Oito Ilhas):
// Passagem livre exata: 4,9 m de largura (x = -2,45..+2,45) x 4,3 m de altura (y = 0..4,3),
// fundo ~0,5 m, ornamentadas nos DOIS lados (+z e -z). Até 14 mil triângulos cada.
// estado = { aberta: 0..1 }: fechada tem um pano dobrado que sobe ao abrir.
import {
  Banco12, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './base12.js'

const { sin, cos, PI } = Math

const MEIA = 2.45 // 4,9 m de largura livre
const ALTO = 4.30 // 4,3 m de altura livre

const OURO_A = hexLin(0xe2b444)
const OURO_B = hexLin(0xb88424)
const OURO_CL = hexLin(0xf4d272)
const LACA_A = hexLin(0xb82e24)
const LACA_B = hexLin(0x7c1c16)
const PRETO_L = hexLin(0x282220)
const HQ_AMAR = hexLin(0xf0c22e)
const HQ_VERM = hexLin(0xd43832)
const HQ_AZUL = hexLin(0x2d6eb8)
const HQ_TINTA = hexLin(0x201e26)
const MAD_LOUSA = hexLin(0x9a6b3e)
const MAD_ESC = hexLin(0x6b4624)
const LOUSA = hexLin(0x2b3c36)
const GIZ_BR = hexLin(0xf2efe6)
const GIZ_AM = hexLin(0xf4d64c)
const GIZ_AZ = hexLin(0x62b6ec)
const GIZ_RS = hexLin(0xef82aa)

const CORES_PANO = [
  null,
  [hexLin(0x7e2a36), hexLin(0x521822)], // 1: veludo vinho de galeria
  [hexLin(0xe8dec4), hexLin(0xc8b896)], // 2: papel de gravura creme
  [hexLin(0x2d6eb8), hexLin(0xf0c22e)], // 3: lona pop azul/amarela
  [hexLin(0x2a3d36), hexLin(0x1d2b26)], // 4: pano de lousa escuro
]

/** Cria geometria partilhada do pano de passagem (4,9 x 4,3 m, pivô no topo y = 0 -> desce até -4,3 m). */
function criarGeoPano(T, cA, cB) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new Banco12()
  addSuperficieArco(b, q0, 14, 8, (u, v) => {
    const x = (u - 0.5) * (MEIA * 2 + 0.04)
    const y = -v * (ALTO + 0.02)
    const dobra = sin(u * PI * 9) * 0.055 * (0.3 + 0.7 * v)
    return [x, y, dobra]
  }, (u, v) => mistCor(cA, cB, (sin(u * PI * 9) * 0.35 + 0.35) + v * 0.25), { inverter: false })
  return b.construirGeo(T)
}

/** Constrói uma das 4 molduras gigantes (ambos os lados +z e -z decorados). */
export function prepararMoldura(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null, null, null]

  function montar(tipo) {
    if (cache[tipo]) return cache[tipo]
    const pecas = []

    if (tipo === 1) {
      // === 1) OURO TALHADO COM VOLUTAS E FOLHAS EM RELEVO (~4,8k tris) ===
      const bOuro = new Banco12()
      // Ombreiras com moldura escalonada (profundidade 0,50 m) e topo
      for (const sx of [-1, 1]) {
        const bx = sx * (MEIA + 0.36)
        addCaixaBoleada(bOuro, quadroEm(q0, bx, (ALTO + 0.76) * 0.5, 0), 0.72, ALTO + 0.76, 0.48, 0.08,
          (_nx, ny) => mistCor(OURO_B, OURO_A, ny * 0.4 + 0.5))
        // Friso interno escalonado nos dois lados (+z e -z)
        addCaixaBoleada(bOuro, quadroEm(q0, sx * (MEIA + 0.14), (ALTO + 0.28) * 0.5, 0), 0.26, ALTO + 0.28, 0.54, 0.04, OURO_CL)
        // Base esculpida firme no chão
        addCaixaBoleada(bOuro, quadroEm(q0, bx, 0.22, 0), 0.94, 0.44, 0.64, 0.07, OURO_B)
      }
      addCaixaBoleada(bOuro, quadroEm(q0, 0, ALTO + 0.40, 0), MEIA * 2 + 1.56, 0.78, 0.50, 0.09, OURO_A)
      addCaixaBoleada(bOuro, quadroEm(q0, 0, ALTO + 0.12, 0), MEIA * 2 + 0.64, 0.24, 0.56, 0.04, OURO_CL)

      // Volutas e folhas de acanto em relevo nos DOIS lados (+z e -z)!
      for (const sz of [-1, 1]) {
        const fz = sz * 0.27
        // Volutas laterais subindo e espirais nos cantos superiores
        for (const sx of [-1, 1]) {
          for (let k = 0; k < 4; k++) {
            const fy = 0.85 + k * 0.92
            addTuboArcoCor(bOuro, q0, [
              [sx * (MEIA + 0.22), fy - 0.25, fz],
              [sx * (MEIA + 0.52), fy, fz + sz * 0.08],
              [sx * (MEIA + 0.26), fy + 0.26, fz + sz * 0.03],
            ], [0.055, 0.082, 0.045], 7, () => OURO_CL)
            // Folha esculpida abraçando a voluta
            addEsferaArcoCor(bOuro, quadroEm(q0, sx * (MEIA + 0.42), fy + 0.12, fz + sz * 0.05, 0, 0, sx * 0.5),
              0.16, 0.08, 0.06, () => OURO_A, 7, 4)
          }
          // Grande voluta de canto no topo
          const ptsC = []
          for (let i = 0; i <= 10; i++) {
            const u = i / 10
            const a = u * PI * 1.85
            const r = 0.44 * (1 - u * 0.65)
            ptsC.push([sx * (MEIA + 0.58 + cos(a) * r), ALTO + 0.62 + sin(a) * r, fz + sz * 0.04])
          }
          addTuboArcoCor(bOuro, q0, ptsC, [0.09, 0.08, 0.075, 0.07, 0.065, 0.06, 0.055, 0.05, 0.045, 0.04, 0.035], 7, () => OURO_CL)
        }
        // Coroa/brasão floral no centro superior (y = 5,15 m)
        addEsferaArcoCor(bOuro, quadroEm(q0, 0, ALTO + 0.88, fz), 0.52, 0.34, 0.12, () => OURO_CL, 10, 6)
        for (const sx of [-1, 1]) {
          addTuboArcoCor(bOuro, q0, [
            [0, ALTO + 0.82, fz], [sx * 0.68, ALTO + 0.96, fz + sz * 0.05], [sx * 1.38, ALTO + 0.72, fz],
          ], [0.09, 0.07, 0.04], 7, () => OURO_A)
        }
      }
      pecas.push({ geo: bOuro.construirGeo(T), mat: m12.ouro, nome: 'moldura-ouro' })
    } else if (tipo === 2) {
      // === 2) MADEIRA VERMELHA LACADA COM PONTAS (GRAVURA, ~3,2k tris) ===
      const bLaca = new Banco12()
      const bEsc = new Banco12()
      for (const sx of [-1, 1]) {
        const px = sx * (MEIA + 0.34)
        // Base de pedra escura + coluna lacada levemente afilada
        addCaixaBoleada(bEsc, quadroEm(q0, px, 0.24, 0), 0.78, 0.48, 0.62, 0.06, PRETO_L)
        addTuboArcoCor(bLaca, q0, [[px, 0.42, 0], [px - sx * 0.04, ALTO + 0.72, 0]], [0.27, 0.23], 12,
          (t) => mistCor(LACA_B, LACA_A, t))
        // Anel dourado no topo da coluna
        addTuboArcoCor(bEsc, q0, [[px - sx * 0.03, ALTO + 0.18, 0], [px - sx * 0.03, ALTO + 0.34, 0]], 0.26, 12, () => PRETO_L)
      }
      // Viga inferior reta atravessando e saindo dos lados + viga superior com PONTAS curvas para cima!
      addCaixaBoleada(bLaca, quadroEm(q0, 0, ALTO + 0.24, 0), MEIA * 2 + 2.1, 0.36, 0.46, 0.05, LACA_A)
      const ptsTopo = []
      const ptsEsc = []
      for (let i = 0; i <= 16; i++) {
        const u = i / 16
        const x = (u - 0.5) * (MEIA * 2 + 3.1)
        const s = (u - 0.5) * 2
        const ponta = s * s * s * s * 0.52
        ptsTopo.push([x, ALTO + 0.74 + ponta, 0])
        ptsEsc.push([x, ALTO + 0.96 + ponta, 0])
      }
      addTuboArcoCor(bLaca, q0, ptsTopo, 0.24, 8, () => LACA_A)
      addTuboArcoCor(bEsc, q0, ptsEsc, 0.13, 8, () => PRETO_L)
      // Placa central gravada nos DOIS lados + travessas verticais
      addCaixaBoleada(bEsc, quadroEm(q0, 0, ALTO + 0.52, 0), 0.62, 0.56, 0.52, 0.04, PRETO_L)
      for (const sx of [-1.25, 1.25]) {
        addCaixaBoleada(bLaca, quadroEm(q0, sx, ALTO + 0.50, 0), 0.18, 0.44, 0.36, 0.03, LACA_B)
      }
      pecas.push({ geo: bLaca.construirGeo(T), mat: m12.laca, nome: 'moldura-laca' })
      pecas.push({ geo: bEsc.construirGeo(T), mat: m12.fosco, nome: 'moldura-det' })
    } else if (tipo === 3) {
      // === 3) PAINEL DE BANDA DESENHADA (AMARELO, VERMELHO E AZUL COM CANTOS GROSSOS, ~2,9k tris) ===
      const bHQ = new Banco12()
      // Borda grossa preta de quadradinhos + painéis coloridos nos dois lados
      for (const sx of [-1, 1]) {
        const px = sx * (MEIA + 0.34)
        addCaixaBoleada(bHQ, quadroEm(q0, px, ALTO * 0.5, 0), 0.64, ALTO, 0.44, 0.06, HQ_TINTA)
        addCaixaBoleada(bHQ, quadroEm(q0, px, 1.35, 0), 0.44, 1.65, 0.52, 0.04, sx < 0 ? HQ_AZUL : HQ_VERM)
        addCaixaBoleada(bHQ, quadroEm(q0, px, 3.20, 0), 0.44, 1.55, 0.52, 0.04, HQ_AMAR)
      }
      // Barra superior em quadrinhos alternados (vermelho, amarelo, azul)
      addCaixaBoleada(bHQ, quadroEm(q0, 0, ALTO + 0.36, 0), MEIA * 2 + 1.32, 0.70, 0.44, 0.06, HQ_TINTA)
      addCaixaBoleada(bHQ, quadroEm(q0, -1.55, ALTO + 0.36, 0), 1.45, 0.46, 0.52, 0.04, HQ_VERM)
      addCaixaBoleada(bHQ, quadroEm(q0, 0, ALTO + 0.36, 0), 1.45, 0.46, 0.52, 0.04, HQ_AMAR)
      addCaixaBoleada(bHQ, quadroEm(q0, 1.55, ALTO + 0.36, 0), 1.45, 0.46, 0.52, 0.04, HQ_AZUL)

      // Cantos GROSSOS salientes (em baixo e em cima, bonitos dos dois lados!)
      for (const sx of [-1, 1]) {
        addCaixaBoleada(bHQ, quadroEm(q0, sx * (MEIA + 0.40), 0.36, 0), 0.96, 0.72, 0.64, 0.07, HQ_TINTA)
        addCaixaBoleada(bHQ, quadroEm(q0, sx * (MEIA + 0.40), 0.36, 0), 0.74, 0.50, 0.70, 0.05, sx < 0 ? HQ_AMAR : HQ_AZUL)
        addCaixaBoleada(bHQ, quadroEm(q0, sx * (MEIA + 0.42), ALTO + 0.42, 0), 1.02, 0.92, 0.66, 0.08, HQ_TINTA)
        addCaixaBoleada(bHQ, quadroEm(q0, sx * (MEIA + 0.42), ALTO + 0.42, 0), 0.76, 0.68, 0.72, 0.05, sx < 0 ? HQ_VERM : HQ_AMAR)
      }
      // Rebites/pontos de retícula pop nos cantos superiores em ambos os lados
      for (const sz of [-0.36, 0.36]) {
        for (const sx of [-1, 1]) {
          addEsferaArcoCor(bHQ, quadroEm(q0, sx * (MEIA + 0.42), ALTO + 0.42, sz), 0.14, 0.14, 0.06, () => HQ_AZUL, 8, 5)
        }
      }
      pecas.push({ geo: bHQ.construirGeo(T), mat: m12.fosco, nome: 'moldura-hq' })
    } else {
      // === 4) MADEIRA DE LOUSA COM CALHA DE GIZ E PEDAÇOS DE GIZ (~2,8k tris) ===
      const bMad = new Banco12()
      const bGiz = new Banco12()
      for (const sx of [-1, 1]) {
        const px = sx * (MEIA + 0.30)
        addCaixaBoleada(bMad, quadroEm(q0, px, (ALTO + 0.62) * 0.5, 0), 0.58, ALTO + 0.62, 0.46, 0.05,
          (_nx, ny) => mistCor(MAD_ESC, MAD_LOUSA, ny * 0.35 + 0.55))
        // Friso interno cor de lousa
        addCaixaBoleada(bMad, quadroEm(q0, sx * (MEIA + 0.07), (ALTO + 0.14) * 0.5, 0), 0.14, ALTO + 0.14, 0.50, 0.02, LOUSA)
      }
      addCaixaBoleada(bMad, quadroEm(q0, 0, ALTO + 0.32, 0), MEIA * 2 + 1.24, 0.62, 0.48, 0.05, MAD_LOUSA)
      addCaixaBoleada(bMad, quadroEm(q0, 0, ALTO + 0.08, 0), MEIA * 2 + 0.28, 0.14, 0.52, 0.02, LOUSA)

      // Calhas de giz nos DOIS lados (+z e -z) nas ombreiras + pedaços de giz coloridos pousados!
      const coresGiz = [GIZ_BR, GIZ_AM, GIZ_AZ, GIZ_RS]
      for (const sz of [-1, 1]) {
        const cz = sz * 0.34
        for (const sx of [-1, 1]) {
          const cx = sx * (MEIA + 0.34)
          // Calha de madeira em L com rebordo frontal
          addCaixaBoleada(bMad, quadroEm(q0, cx, 0.88, cz), 0.86, 0.10, 0.24, 0.02, MAD_ESC)
          addCaixaBoleada(bMad, quadroEm(q0, cx, 0.96, cz + sz * 0.10), 0.86, 0.12, 0.06, 0.015, MAD_LOUSA)
          // 4 pedaços de giz coloridos deitados na calha!
          for (let k = 0; k < 4; k++) {
            const gx = cx - 0.28 + k * 0.19
            const corG = coresGiz[(k + (sx > 0 ? 1 : 0)) % coresGiz.length]
            addTuboArcoCor(bGiz, quadroEm(q0, gx, 0.96, cz, 0.12 * (k - 1.5), 0, PI * 0.5),
              [[0, -0.075, 0], [0, 0.075, 0]], 0.026, 7, () => corG)
          }
        }
        // Calha comprida superior com mais gizes coloridos visíveis de longe!
        addCaixaBoleada(bMad, quadroEm(q0, 0, ALTO + 0.64, cz * 0.78), MEIA * 2 + 0.80, 0.10, 0.18, 0.02, MAD_ESC)
        for (let k = 0; k < 6; k++) {
          const gx = -2.0 + k * 0.80
          addTuboArcoCor(bGiz, quadroEm(q0, gx, ALTO + 0.72, cz * 0.78, 0.08 * k, 0, PI * 0.5),
            [[0, -0.14, 0], [0, 0.14, 0]], 0.036, 7, () => coresGiz[k % coresGiz.length])
        }
      }
      pecas.push({ geo: bMad.construirGeo(T), mat: m12.madeira, nome: 'moldura-lousa' })
      pecas.push({ geo: bGiz.construirGeo(T), mat: m12.fosco, nome: 'moldura-gizes' })
    }

    const [cA, cB] = CORES_PANO[tipo]
    const geoPano = criarGeoPano(T, cA, cB)
    cache[tipo] = { pecas, geoPano }
    return cache[tipo]
  }

  return function criarMoldura(tipo = 1) {
    const idx = Math.max(1, Math.min(4, Math.round(Number(tipo) || 1)))
    const dados = montar(idx)
    const grupo = new T.Group()
    grupo.name = `fase12-moldura-${idx}`
    for (const p of dados.pecas) grupo.add(malhaPeca(T, p.geo, p.mat, p.nome))

    // Pano que fecha a passagem (4,9 x 4,3 m) e sobe recolhendo quando aberta -> 1!
    const pano = malhaPeca(T, dados.geoPano, m12.pano, 'moldura-pano')
    pano.position.set(0, ALTO, 0)
    grupo.add(pano)

    let abAtual = 0
    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = lim(Number.isFinite(estado?.aberta) ? estado.aberta : 0)
      abAtual += (alvo - abAtual) * (d > 0 ? Math.min(1, d * 5.0) : 1)
      const vis = abAtual < 0.97
      pano.visible = vis
      if (vis) {
        pano.scale.set(1, Math.max(0.04, 1 - abAtual * 0.96), 1)
        pano.rotation.x = sin(tt * 1.4 + idx) * 0.025 * (1 - abAtual)
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
