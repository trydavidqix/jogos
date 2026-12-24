// Santuário da Guardiã — Sala seca sob a cúpula (SALA, MOSAICOS, TANQUE) e Bomba de bronze com mangueira (BOMBA).
// Normais das paredes e cúpula viradas PARA DENTRO (FrontSide) com sombra ligada (castShadow = true),
// juntas cosidas sem buracos, óculo aberto no topo, molduras de bronze nos 3 mosaicos (desenho fica livre pro Codex).
import { SALA, PORTAO, TANQUE, MOSAICOS, BOMBA } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  BancoMalhas, BancoCor, hexLin, mistCor,
  addTabua, addTubo, addCilindroOrg,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor,
  criarMatBronze, criarMatPedraTemplo,
} from './base3.js'

const { sin, cos, hypot, max, min, abs, PI } = Math

// Paleta ouro quente e pedra clara da sala seca (com lodo verde-escuro nas juntas baixas!)
const COR_SALA_PEDRA = hexLin(0xd9cfb8)
const COR_SALA_QUENTE = hexLin(0xe6d6b0)
const COR_SALA_SOMBRA = hexLin(0xa3977f)
const COR_LODO = hexLin(0x526348)
const COR_CUPULA = hexLin(0xcabca0)

/** Constrói a sala seca, cúpula, molduras dos mosaicos e bomba de bronze com mangueira animada. */
export function construirSalaEBomba(ctx) {
  const { T, mats, grupo, colisores, luzes } = ctx
  const rng = criarRng(7321)

  const matPedra = criarMatPedraTemplo(T, mats, T.FrontSide)
  const matBronze = criarMatBronze(T)
  const bSala = new BancoCor()
  const bBronze = new BancoMalhas()

  construirParedesECupula(bSala, bBronze, rng)
  construirColunasSala(bSala, bBronze, colisores, luzes)
  construirPisoRampaETanque(bSala, bBronze, colisores, rng)
  construirMoldurasMosaicos(bBronze)

  // Sombra LIGADA na sala e cúpula para que a luz do sol entre só pelo óculo no topo!
  const meshSala = bSala.finalizar(T, matPedra, 'sala-arquitetura', { sombra: true, recebeSombra: true })
  if (meshSala) {
    meshSala.frustumCulled = false
    grupo.add(meshSala)
  }
  const resBronze = bBronze.finalizar(T, { bronze: matBronze })
  resBronze.grupo.name = 'sala-bronze'
  grupo.add(resBronze.grupo)

  const atBomba = construirBombaEMangueira(ctx, matBronze)
  return atBomba
}

/** 4 paredes internas cosidas + cúpula retangular-para-óculo com 12 nervuras e colarinho superior. */
function construirParedesECupula(bSala, bBronze, rng) {
  const qId = (x, y, z) => [x, y, z]
  const m = SALA.meia         // 13
  const z0 = SALA.z0          // -53 (sul)
  const z1 = SALA.z1          // -88 (norte)
  const yBot = -14.2          // bem abaixo do piso (-7.4) e do portão (-13)
  const yCim = -1.6           // linha da cimalha onde a cúpula nasce cosida!
  const yTeto = SALA.teto     // +2.6
  const cz = (z0 + z1) * 0.5  // -70.5
  const hz = (z0 - z1) * 0.5  // 17.5

  const corParede = (x, y, z) => {
    const tAlt = max(0, min(1, (y - SALA.chao) / (yCim - SALA.chao)))
    let c = mistCor(COR_SALA_SOMBRA, COR_SALA_PEDRA, 0.25 + 0.70 * tAlt)
    if (y < SALA.chao + 0.65) {
      const kLodo = max(0, min(1, (SALA.chao + 0.65 - y) / 1.4))
      c = mistCor(c, COR_LODO, kLodo * 0.55)
    }
    return c
  }

  // 1. Parede oeste (x = -m, normal +x => inv = false)
  addSuperficieArco(bSala, qId, 16, 8,
    (u, v) => [-m, yBot + (yCim - yBot) * v, z1 + (z0 - z1) * u],
    (u, v) => corParede(-m, yBot + (yCim - yBot) * v, z1 + (z0 - z1) * u),
    { inverter: false })

  // 2. Parede leste (x = +m, normal -x => inv = true)
  addSuperficieArco(bSala, qId, 16, 8,
    (u, v) => [m, yBot + (yCim - yBot) * v, z1 + (z0 - z1) * u],
    (u, v) => corParede(m, yBot + (yCim - yBot) * v, z1 + (z0 - z1) * u),
    { inverter: true })

  // 3. Parede norte (z = z1 = -88, normal +z => inv = true)
  addSuperficieArco(bSala, qId, 14, 8,
    (u, v) => [-m + (2 * m) * u, yBot + (yCim - yBot) * v, z1],
    (u, v) => corParede(-m + 2 * m * u, yBot + (yCim - yBot) * v, z1),
    { inverter: true })

  // 4. Parede sul (z = z0 = -53, normal -z => inv = false) dividida em 4 painéis cosidos ao vão do portão!
  const pm = PORTAO.meia, py0 = PORTAO.chao, py1 = PORTAO.chao + PORTAO.alto
  // Painel sul esquerdo
  addSuperficieArco(bSala, qId, 6, 8,
    (u, v) => [-m + (-pm - (-m)) * u, yBot + (yCim - yBot) * v, z0],
    (u, v) => corParede(-m, yBot + (yCim - yBot) * v, z0), { inverter: false })
  // Painel sul direito
  addSuperficieArco(bSala, qId, 6, 8,
    (u, v) => [pm + (m - pm) * u, yBot + (yCim - yBot) * v, z0],
    (u, v) => corParede(m, yBot + (yCim - yBot) * v, z0), { inverter: false })
  // Painel sul acima do portão
  addSuperficieArco(bSala, qId, 4, 5,
    (u, v) => [-pm + 2 * pm * u, py1 + (yCim - py1) * v, z0],
    (u, v) => corParede(0, py1 + (yCim - py1) * v, z0), { inverter: false })
  // Painel sul abaixo do portão
  addSuperficieArco(bSala, qId, 4, 2,
    (u, v) => [-pm + 2 * pm * u, yBot + (py0 - yBot) * v, z0],
    (u, v) => corParede(0, yBot + (py0 - yBot) * v, z0), { inverter: false })

  // 5. Cimalha de pedra/bronze correndo rente às 4 paredes em y = yCim
  addTabua(bBronze, 'bronze', criarQuadro(-m + 0.16, yCim, cz, PI * 0.5), z0 - z1, 0.34, 0.32, { segX: 6 })
  addTabua(bBronze, 'bronze', criarQuadro(m - 0.16, yCim, cz, PI * 0.5), z0 - z1, 0.34, 0.32, { segX: 6 })
  addTabua(bBronze, 'bronze', criarQuadro(0, yCim, z1 + 0.16), m * 2, 0.34, 0.32, { segX: 6 })
  addTabua(bBronze, 'bronze', criarQuadro(0, yCim, z0 - 0.16), m * 2, 0.34, 0.32, { segX: 6 })

  // 6. Cúpula contínua cosida da borda retangular (v=0) até o óculo circular (v=1, r = 3.8 m)
  // Normais apontam PARA DENTRO / PARA BAIXO (inv = false provado matematicamente!)
  const rOculo = 3.85
  const pontoCupula = (u, v) => {
    const ang = u * PI * 2
    const ca = cos(ang), sa = sin(ang)
    const kRet = min(m / max(1e-5, abs(ca)), hz / max(1e-5, abs(sa)))
    const xRet = ca * kRet
    const zRet = cz - sa * kRet
    const xOc = ca * rOculo
    const zOc = cz - sa * rOculo
    const f = 1 - cos(v * PI * 0.5)
    const x = xRet + (xOc - xRet) * f
    const z = zRet + (zOc - zRet) * f
    const y = yCim + (yTeto - yCim) * sin(v * PI * 0.5)
    return [x, y, z]
  }
  addSuperficieArco(bSala, qId, 48, 12, pontoCupula, (u, v) => {
    const c = mistCor(COR_CUPULA, COR_SALA_QUENTE, v * 0.85)
    return c
  }, { inverter: false })

  // 7. Colarinho cilíndrico do óculo (sobe de yTeto até yTeto + 1.5, normais PARA DENTRO!)
  addSuperficieArco(bSala, qId, 32, 3, (u, v) => {
    const ang = u * PI * 2
    return [cos(ang) * rOculo, yTeto + v * 1.6, cz - sin(ang) * rOculo]
  }, (u, v) => mistCor(COR_SALA_QUENTE, COR_SALA_PEDRA, v), { inverter: false })

  // Aro de bronze ornamentado na borda do óculo + 12 nervuras descendo da cúpula até a cimalha!
  const aroOc = []
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * PI * 2
    aroOc.push([cos(a) * (rOculo - 0.05), yTeto - 0.05, cz - sin(a) * (rOculo - 0.05)])
  }
  addTubo(bBronze, 'bronze', qId, aroOc, 0.16, 6, { fecharIni: false, fecharFim: false })

  for (let k = 0; k < 12; k++) {
    const u = k / 12
    const pts = []
    for (let s = 0; s <= 10; s++) {
      const p = pontoCupula(u, s / 10)
      pts.push([p[0] * 0.985, p[1] - 0.10, cz + (p[2] - cz) * 0.985])
    }
    addTuboArcoCor(bSala, qId, pts, [0.28, 0.26, 0.25, 0.24, 0.22, 0.21, 0.20, 0.19, 0.18, 0.18, 0.17], 7,
      (t) => mistCor(COR_SALA_SOMBRA, COR_SALA_QUENTE, t))
  }
}

/** Colunas caneladas junto às paredes (posicionadas com folga dos 3 MOSAICOS) + arandelas quentes. */
function construirColunasSala(bSala, bBronze, colisores, luzes) {
  const yPiso = SALA.chao // -7.4
  const yCim = -1.6
  const m = SALA.meia     // 13

  const posCols = []
  // Paredes oeste/leste: mosaicos estão em z in [-70.5, -64.5], logo colunas em -56, -62.2, -72.8, -79.5, -85.8!
  for (const lado of [-1, 1]) {
    for (const zc of [-56.0, -62.2, -72.8, -79.5, -85.8]) {
      posCols.push({ x: lado * (m - 0.65), z: zc, dirX: -lado, dirZ: 0 })
    }
  }
  // Parede norte: mosaico 2 está em x in [-4.5, +4.5], logo colunas em ±6.2 e ±10.6!
  for (const xc of [-10.6, -6.2, 6.2, 10.6]) {
    posCols.push({ x: xc, z: SALA.z1 + 0.65, dirX: 0, dirZ: 1 })
  }

  for (let i = 0; i < posCols.length; i++) {
    const c = posCols[i]
    const q = criarQuadro(c.x, yPiso, c.z)
    // Plinto assentado no piso + fuste canelado (UV em metros reais!) + anéis de bronze + capitel
    addEsferaArcoCor(bSala, quadroEm(q, 0, 0.15, 0), 0.78, 0.35, 0.78, () => COR_SALA_SOMBRA, 10, 5)
    addTuboArcoCor(bSala, q, [[0, 0.25, 0], [0, yCim - yPiso - 0.25, 0]], [0.54, 0.46], 12,
      (t) => mistCor(COR_SALA_SOMBRA, COR_SALA_PEDRA, t), { estrias: 8, ampEstria: 0.05 })
    addEsferaArcoCor(bSala, quadroEm(q, 0, yCim - yPiso - 0.15, 0), 0.78, 0.32, 0.78, () => COR_SALA_QUENTE, 10, 5)
    addCilindroOrg(bBronze, 'bronze', quadroEm(q, 0, 0.45, 0), { rBase: 0.58, rTopo: 0.58, y0: -0.08, y1: 0.08, lados: 10, aneis: 1 })
    addCilindroOrg(bBronze, 'bronze', quadroEm(q, 0, yCim - yPiso - 0.48, 0), { rBase: 0.52, rTopo: 0.52, y0: -0.08, y1: 0.08, lados: 10, aneis: 1 })

    colisores.push({ x: c.x, z: c.z, r: 0.68, y0: yPiso - 1.0, y1: yCim })
  }

  // 3 luzes douradas quentes dentro da sala seca (iluminam os 3 mosaicos, a bomba e o altar!)
  luzes.push({ x: -8.5, y: -3.4, z: -67.5, cor: 0xffc870, forca: 3.4 })
  luzes.push({ x: 8.5, y: -3.4, z: -67.5, cor: 0xffc870, forca: 3.4 })
  luzes.push({ x: 0, y: -1.8, z: -77.0, cor: 0xffd27d, forca: 3.8 })
}

/** Piso de lajes com lodo nas juntas, passeios da rampa, degraus suaves na rampa e borda do tanque. */
function construirPisoRampaETanque(bSala, bBronze, colisores, rng) {
  const yPiso = SALA.chao // -7.4
  const qId = (x, y, z) => [x, y, z]

  // 1. Lajes de pedra assentadas sobre o piso seco (evitando o tanque e o canal da rampa!)
  const passoX = 2.6, passoZ = 2.6
  for (let gx = -11.4; gx <= 11.5; gx += passoX) {
    for (let gz = -86.2; gz <= -54.5; gz += passoZ) {
      // Pula dentro do tanque da raia
      if (hypot(gx - TANQUE.x, gz - TANQUE.z) < TANQUE.r + 1.1) continue
      // Pula o canal da rampa central
      if (abs(gx) < 5.0 && gz > -61.8) continue
      const lx = gx + rng.faixa(-0.08, 0.08)
      const lz = gz + rng.faixa(-0.08, 0.08)
      const w = passoX - 0.16, p = passoZ - 0.16
      const dy = rng.faixa(0.012, 0.032)
      const qL = criarQuadro(lx, yPiso + dy, lz, rng.faixa(-0.03, 0.03))
      // Laje com borda esverdeada de lodo nas juntas!
      addSuperficieArco(bSala, qL, 2, 2,
        (u, v) => [(u - 0.5) * w, (u === 0 || u === 1 || v === 0 || v === 1) ? -0.03 : 0, (v - 0.5) * p],
        (u, v) => {
          const borda = (u === 0 || u === 1 || v === 0 || v === 1)
          return borda ? COR_LODO : mistCor(COR_SALA_PEDRA, COR_SALA_SOMBRA, rng.faixa(0.05, 0.35))
        }, { inverter: false })
    }
  }

  // 2. Muretas baixas de pedra e bronze ladeando a rampa (separam a rampa dos passeios laterais!)
  for (const lado of [-1, 1]) {
    const mx = lado * 4.85
    const qM = criarQuadro(mx, yPiso, -57.5, PI * 0.5)
    addTabua(bBronze, 'bronze', quadroEm(qM, 0, 0.34, 0), 7.2, 0.12, 0.34, { segX: 4 })
    // Base de pedra descendo até abaixo do nível da água da rampa (-13.5)
    addSuperficieArco(bSala, qId, 4, 3,
      (u, v) => [mx - 0.16, -13.2 + (yPiso + 0.32 - (-13.2)) * v, -61 + 7.0 * u],
      (u, v) => mistCor(COR_LODO, COR_SALA_PEDRA, v), { inverter: true })
    addSuperficieArco(bSala, qId, 4, 3,
      (u, v) => [mx + 0.16, -13.2 + (yPiso + 0.32 - (-13.2)) * v, -61 + 7.0 * u],
      (u, v) => mistCor(COR_LODO, COR_SALA_PEDRA, v), { inverter: false })
    colisores.push({ x: mx, z: -57.5, hx: 0.25, hz: 3.6, rot: 0, y0: -13.5, y1: yPiso + 0.42 })
  }

  // 3. Nervuras/lajes antiderrapantes baixinhas acompanhando a subida da rampa (z = -54 até -61)
  for (let i = 0; i < 8; i++) {
    const zR = -54.5 - i * 0.85
    const yR = chao(0, zR)
    addTabua(bBronze, 'bronze', criarQuadro(0, yR + 0.02, zR), 7.6, 0.04, 0.14, { segX: 3 })
  }

  // 4. Borda circular esculpida do TANQUE (x = 0, z = -79.5, r = 5, fundo = -11)
  const segT = 36
  const rT = TANQUE.r
  // Parede interna cilíndrica do poço (de -11.3 até yPiso + 0.22, normais PARA DENTRO do tanque!)
  addSuperficieArco(bSala, qId, segT, 4, (u, v) => {
    const a = u * PI * 2
    const y = (TANQUE.fundo - 0.3) + (yPiso + 0.22 - (TANQUE.fundo - 0.3)) * v
    return [TANQUE.x + cos(a) * rT, y, TANQUE.z - sin(a) * rT]
  }, (u, v) => mistCor(COR_LODO, COR_SALA_PEDRA, v), { inverter: false })

  // Anel superior de pedra + friso de bronze na borda do tanque
  addSuperficieArco(bSala, qId, segT, 2, (u, v) => {
    const a = u * PI * 2
    const rr = rT + v * 0.65
    return [TANQUE.x + cos(a) * rr, yPiso + 0.22 - v * 0.18, TANQUE.z - sin(a) * rr]
  }, (u, v) => mistCor(COR_SALA_QUENTE, COR_SALA_SOMBRA, v), { inverter: false })

  const aroT = []
  for (let i = 0; i <= segT; i++) {
    const a = (i / segT) * PI * 2
    aroT.push([TANQUE.x + cos(a) * (rT + 0.08), yPiso + 0.24, TANQUE.z - sin(a) * (rT + 0.08)])
  }
  addTubo(bBronze, 'bronze', qId, aroT, 0.075, 6, { fecharIni: false, fecharFim: false })
}

/** Molduras de bronze envelhecido ao redor dos 3 MOSAICOS (o retângulo interno fica 100% livre para o Codex!). */
function construirMoldurasMosaicos(bBronze) {
  for (let i = 0; i < MOSAICOS.length; i++) {
    const m = MOSAICOS[i]
    const q = criarQuadro(m.x, m.y, m.z, m.rumo, 0, 0)
    const hw = m.larg * 0.5 + 0.22 // folga externa para nunca tapar o mosaico!
    const hh = m.alt * 0.5 + 0.22
    const esp = 0.26, prof = 0.24
    // Barra superior e inferior
    addTabua(bBronze, 'bronze', quadroEm(q, 0, hh, 0.04), hw * 2 + esp, esp, prof, { segX: 4 })
    addTabua(bBronze, 'bronze', quadroEm(q, 0, -hh, 0.04), hw * 2 + esp, esp, prof, { segX: 4 })
    // Barras laterais esquerda e direita
    addTabua(bBronze, 'bronze', quadroEm(q, -hw, 0, 0.04, 0, 0, PI * 0.5), hh * 2 + esp, esp, prof, { segX: 3 })
    addTabua(bBronze, 'bronze', quadroEm(q, hw, 0, 0.04, 0, 0, PI * 0.5), hh * 2 + esp, esp, prof, { segX: 3 })
    // Cantoneiras ornamentais nos 4 cantos
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        addTabua(bBronze, 'bronze', quadroEm(q, sx * hw, sy * hh, 0.08), 0.42, 0.42, 0.22, { segX: 1 })
      }
    }
  }
}

/**
 * Bomba de bronze envelhecido em BOMBA (3.6, -7.4, -63.5) com manivela, manómetro,
 * rolo de mangueira e mangueira dinâmica + bico que ligam a bomba à mão do menino em modo === 'jato'.
 */
function construirBombaEMangueira(ctx, matBronze) {
  const { T, mats, grupo, colisores } = ctx
  const bx = BOMBA.x, by = BOMBA.y, bz = BOMBA.z
  const q = criarQuadro(bx, by, bz, -0.55, 0, 0)

  // 1. Corpo estático da bomba de bronze envelhecido (nunca metal espelhado liso!)
  const bBomba = new BancoMalhas()
  // Plinto octogonal no piso + tanque cilíndrico de pressão + cúpula superior
  addCilindroOrg(bBomba, 'bronze', q, { rBase: 0.54, rTopo: 0.46, y0: -0.05, y1: 0.22, lados: 8, aneis: 1 })
  addCilindroOrg(bBomba, 'bronze', q, { rBase: 0.34, rTopo: 0.32, y0: 0.20, y1: 1.08, lados: 12, aneis: 3, barriga: 0.03 })
  addCilindroOrg(bBomba, 'bronze', q, { rBase: 0.32, rTopo: 0.06, y0: 1.06, y1: 1.32, lados: 12, aneis: 2, barriga: 0.07 })
  // Flanges/aros rebitados + saída lateral de água + gancho do bico
  addCilindroOrg(bBomba, 'bronze', quadroEm(q, 0, 0.36, 0), { rBase: 0.39, rTopo: 0.39, y0: -0.04, y1: 0.04, lados: 12, aneis: 1 })
  addCilindroOrg(bBomba, 'bronze', quadroEm(q, 0, 0.96, 0), { rBase: 0.37, rTopo: 0.37, y0: -0.04, y1: 0.04, lados: 12, aneis: 1 })
  addTubo(bBomba, 'bronze', q, [[0, 0.55, 0.28], [0, 0.55, 0.52]], 0.068, 7)
  // Haste e caixa do manómetro no topo (+z)
  addTubo(bBomba, 'bronze', q, [[0, 1.02, 0.24], [0, 1.38, 0.32]], 0.028, 5)
  addCilindroOrg(bBomba, 'bronze', quadroEm(q, 0, 1.44, 0.32, 0, PI * 0.5, 0), { rBase: 0.14, rTopo: 0.14, y0: -0.04, y1: 0.04, lados: 12, aneis: 1 })
  // Mostrador claro fosco do manómetro (em tabua/pano para não estourar brilho)
  const resBomba = bBomba.finalizar(T, { bronze: matBronze })
  resBomba.grupo.name = 'bomba-corpo'
  grupo.add(resBomba.grupo)

  // Mostrador do manómetro + ponteiro
  const bMost = new BancoCor()
  addEsferaArcoCor(bMost, quadroEm(q, 0, 1.44, 0.36), 0.11, 0.11, 0.015, () => COR_SALA_QUENTE, 10, 4)
  const meshMost = bMost.finalizar(T, criarMatPedraTemplo(T, mats, T.FrontSide), 'bomba-manometro', { sombra: false, recebeSombra: false })
  if (meshMost) grupo.add(meshMost)

  // 2. Manivela móvel lateral (gira enquanto o jato está ligado!)
  const bMan = new BancoMalhas()
  const q0 = criarQuadro(0, 0, 0)
  addTubo(bMan, 'bronze', q0, [[0, 0, 0], [0.10, 0, 0], [0.10, 0.34, 0], [0.28, 0.34, 0]], 0.028, 6)
  const manGrupo = new T.Group()
  manGrupo.name = 'bomba-manivela'
  const pMan = q(0.35, 0.72, 0)
  manGrupo.position.set(pMan[0], pMan[1], pMan[2])
  manGrupo.rotation.y = -0.55
  manGrupo.add(bMan.finalizar(T, { bronze: matBronze }).grupo)
  grupo.add(manGrupo)

  // 3. Rolo de mangueira enrolada no chão ao lado da bomba (encolhe um pouco quando em uso)
  const matMangueira = new T.MeshStandardMaterial({ color: 0x3f4c46, roughness: 0.72, metalness: 0.05 })
  const bRolo = new BancoMalhas()
  const ptsRolo = []
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * PI * 8
    const rr = 0.22 + (i / 36) * 0.24
    ptsRolo.push([cos(a) * rr, 0.05 + (i % 6) * 0.015, -sin(a) * rr])
  }
  addTubo(bRolo, 'm', q0, ptsRolo, 0.042, 6, { fecharIni: false, fecharFim: false })
  const roloMesh = bRolo.finalizar(T, { m: matMangueira }).grupo
  roloMesh.name = 'bomba-mangueira-rolo'
  const pRolo = q(-0.68, 0.02, 0.45)
  roloMesh.position.set(pRolo[0], pRolo[1], pRolo[2])
  grupo.add(roloMesh)

  // 4. Mangueira dinâmica em 16 segmentos (InstancedMesh) + Bico de bronze na ponta!
  const N_SEG = 16
  const bSeg = new BancoMalhas()
  addCilindroOrg(bSeg, 'm', q0, { rBase: 0.040, rTopo: 0.040, y0: -0.52, y1: 0.52, lados: 7, aneis: 1 })
  const geoSeg = bSeg.finalizar(T, { m: matMangueira }).grupo.children[0].geometry
  const meshMang = new T.InstancedMesh(geoSeg, matMangueira, N_SEG)
  meshMang.name = 'bomba-mangueira-ativa'
  meshMang.castShadow = true
  meshMang.frustumCulled = false
  grupo.add(meshMang)

  const bBico = new BancoMalhas()
  // Bico cônico apontando para +z local (para usar lookAt direto em jogo.jato!)
  addCilindroOrg(bBico, 'bronze', quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), { rBase: 0.058, rTopo: 0.028, y0: -0.18, y1: 0.28, lados: 9, aneis: 2 })
  addCilindroOrg(bBico, 'bronze', quadroEm(q0, 0, 0, -0.04, 0, PI * 0.5, 0), { rBase: 0.072, rTopo: 0.072, y0: -0.03, y1: 0.03, lados: 9, aneis: 1 })
  const bicoGrupo = new T.Group()
  bicoGrupo.name = 'bomba-bico'
  bicoGrupo.add(bBico.finalizar(T, { bronze: matBronze }).grupo)
  grupo.add(bicoGrupo)

  colisores.push({ x: bx, z: bz, r: 0.56, y0: by - 0.5, y1: by + 1.5 })

  const pSaida = q(0, 0.55, 0.52)
  const pDescanso = q(0.32, 0.92, 0.34)
  const pAlvoDescanso = q(0.32, 0.55, 0.60)

  const _m = new T.Matrix4()
  const _va = new T.Vector3()
  const _vb = new T.Vector3()
  const _mid = new T.Vector3()
  const _dir = new T.Vector3()
  const _up = new T.Vector3(0, 1, 0)
  const _quat = new T.Quaternion()
  const _esc = new T.Vector3()
  const _pts = Array.from({ length: N_SEG + 1 }, () => new T.Vector3())

  return function atualizarBomba(t, dt, jogo) {
    const emJato = jogo?.modo === 'jato'
    if (emJato) manGrupo.rotation.x += (dt || 0.016) * 5.2
    roloMesh.scale.setScalar(emJato ? 0.65 : 1.0)

    // Determina a posição da ponta da mangueira e para onde o bico aponta
    let ax = pDescanso[0], ay = pDescanso[1], az = pDescanso[2]
    let tx = pAlvoDescanso[0], ty = pAlvoDescanso[1], tz = pAlvoDescanso[2]

    if (emJato) {
      const jt = jogo?.jato
      if (jt) {
        ax = jt.ax; ay = jt.ay; az = jt.az
        tx = jt.bx; ty = jt.by; tz = jt.bz
      } else if (jogo?.mov?.pos) {
        const mp = jogo.mov.pos
        const ang = jogo.mov.angulo ?? 0
        ax = mp.x + sin(ang) * 0.32
        ay = mp.y + 0.62
        az = mp.z + cos(ang) * 0.32
        tx = ax + sin(ang) * 3.0
        ty = ay + 0.2
        tz = az + cos(ang) * 3.0
      }
    }

    bicoGrupo.position.set(ax, ay, az)
    if (hypot(tx - ax, ty - ay, tz - az) > 1e-3) bicoGrupo.lookAt(tx, ty, tz)

    // Curva Bézier quadrática da saída da bomba até o bico (com barriga repousando perto do piso!)
    const sx = pSaida[0], sy = pSaida[1], sz = pSaida[2]
    const cx = (sx + ax) * 0.5
    const cz = (sz + az) * 0.5
    const dist = hypot(ax - sx, az - sz)
    const cy = max(by + 0.08, min(sy, ay) - min(0.85, dist * 0.28))

    for (let i = 0; i <= N_SEG; i++) {
      const u = i / N_SEG
      const inv = 1 - u
      _pts[i].set(
        inv * inv * sx + 2 * inv * u * cx + u * u * ax,
        inv * inv * sy + 2 * inv * u * cy + u * u * ay,
        inv * inv * sz + 2 * inv * u * cz + u * u * az,
      )
    }

    for (let i = 0; i < N_SEG; i++) {
      _va.copy(_pts[i])
      _vb.copy(_pts[i + 1])
      _dir.subVectors(_vb, _va)
      const len = _dir.length()
      if (len < 1e-4) continue
      _dir.divideScalar(len)
      _mid.addVectors(_va, _vb).multiplyScalar(0.5)
      _quat.setFromUnitVectors(_up, _dir)
      _esc.set(1, len, 1)
      _m.compose(_mid, _quat, _esc)
      meshMang.setMatrixAt(i, _m)
    }
    meshMang.instanceMatrix.needsUpdate = true
  }
}
