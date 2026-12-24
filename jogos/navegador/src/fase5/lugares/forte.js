// Forte da Ressaca: rampa de pedra (TRECHOS[6]), muralha com ameias, torreões, canhões e bandeiras
// (TRECHOS[7]), ponte levadiça com correntes (TRECHOS[8]) e praça da torre (TORRE, LANTERNA, ARCO).
import { TRECHOS, TORRE, LANTERNA, TENAZ, ARCO, FIM, fuga } from '../plano.js'
import {
  MEIA_PISO, criarRng, quadroFuga, subtrechosLivres, addFaixaFuga, addCaixaFuga, addArcoAduelas,
  BancoCor, hexLin, mistCor, criarQuadro, quadroEm,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  brilhoVivo, montarGrupoTrecho,
} from './base5.js'

const { sin, cos, atan2, abs, max, min, PI } = Math

const COR_FORTE_A = hexLin(0x888176)
const COR_FORTE_B = hexLin(0x6d6860)
const COR_FORTE_CAL = hexLin(0xb8af9c)
const COR_FORTE_LAJE = hexLin(0x9a9386)
const COR_MAD_PONTE = hexLin(0x744f2c)
const COR_MAD_ESC = hexLin(0x4e341c)
const COR_FERRO = hexLin(0x3a3c42)
const COR_BAND_A = hexLin(0x9e3428)
const COR_BAND_B = hexLin(0xd4a442)
const COR_FOGO = hexLin(0xff9c34)
const COR_FICHA = hexLin(0xefe2c2)
const COR_LACRE = hexLin(0xa82a22)

/** Constrói rampa, muralha, ponte levadiça e praça da torre; devolve atualizador reativo. */
export function construirForteETorre(ctx) {
  const { T, grupo, colisores, luzes, m5 } = ctx
  const rng = criarRng(5303)
  const bandeiras = []

  construirRampa(T, grupo, luzes, m5)
  construirMuralha(T, grupo, luzes, m5, rng, bandeiras)
  construirPonteLevadica(T, grupo, m5)
  const atTorre = construirTorreEPraca(T, grupo, colisores, luzes, m5)

  return function atualizarForte(t, dt, jogo) {
    // Bandeiras compridas a estalar ao vento forte da ressaca
    for (let i = 0; i < bandeiras.length; i++) {
      const b = bandeiras[i]
      b.mesh.rotation.y = b.baseY + sin(t * 3.4 + b.fase) * 0.14 + sin(t * 6.2 + b.fase) * 0.05
    }
    atTorre(t, dt, jogo)
  }
}

/** Rampa de pedra do forte (TRECHOS[6], 309.8..372.2) com paredão alto e 5 arcos cegos de aduelas. */
function construirRampa(T, grupo, luzes, m5) {
  const tr = TRECHOS[6]
  const bPedra = new BancoCor()
  const bFerro = new BancoCor()
  const bLuz = new BancoCor()
  const W = MEIA_PISO + 0.45 // 3.35 m

  // Piso de lajes exatamente em fuga(s).y + paredão profundo dos dois lados até a água/rocha
  addFaixaFuga(bPedra, tr.de, tr.ate, 40, 6, (s, v) => [(v * 2 - 1) * W, 0], (s, v) =>
    mistCor(COR_FORTE_B, COR_FORTE_LAJE, 0.35 + 0.4 * sin(s * 0.8 + v * 9)), { inverter: false })
  for (const sx of [-1, 1]) {
    addFaixaFuga(bPedra, tr.de, tr.ate, 32, 5, (s, v) => [sx * (W + v * 1.6), -v * 15.0],
      (s, v) => mistCor(COR_FORTE_A, COR_FORTE_B, min(1, v * 1.2)), { inverter: sx < 0 })
    // Mureta lateral baixa maciça (blocos boleados fora de MEIA_PISO!)
    for (let s = tr.de + 2.0; s < tr.ate - 1.5; s += 3.8) {
      addCaixaFuga(bPedra, s, sx * (W - 0.14), 0.34, 0.56, 0.68, 3.65, 0.06, COR_FORTE_CAL, true)
    }
  }

  // 5 contrafortes e arcos de alívio com aduelas encostadas na face da baía (-lado)
  for (let i = 0; i < 5; i++) {
    const s = tr.de + 9 + i * 11.5
    const qA = quadroFuga(s, -(W + 0.35), -5.6, false)
    const qRot = quadroEm(qA, 0, 0, 0, PI * 0.5)
    addArcoAduelas(bPedra, qRot, 4.4, 3.2, 0.85, 0.72, 9, COR_FORTE_A, COR_FORTE_B)
  }

  // 2 braseiros de ferro com fogo aceso na subida
  for (const s of [328, 355]) {
    const qB = quadroFuga(s, W - 0.15, 0.65)
    addTuboArcoCor(bFerro, qB, [[0, 0, 0], [0, 0.75, 0], [0, 1.05, 0]], [0.14, 0.38, 0.46], 8, () => COR_FERRO)
    addEsferaArcoCor(bLuz, quadroEm(qB, 0, 1.12, 0), 0.30, 0.10, 0.30, () => COR_FOGO, 8, 5)
    const pB = fuga(s, W - 0.15)
    luzes.push({ x: pB.x, y: pB.y + 1.9, z: pB.z, cor: 0xff9a38, forca: 2.9, fogo: pB.y + 1.74 })
  }

  grupo.add(montarGrupoTrecho(T, 'trecho-rampa', { pedra: bPedra, ferro: bFerro, luzQuente: bLuz }, m5))
}

/**
 * Muralha do forte (TRECHOS[7], 372.2..485.5): adarve em fuga(s).y, paredão alto até o mar,
 * ameias, 2 torreões externos, canhões velhos e bandeiras compridas (mantendo lado da baía aberto para a câmera!).
 */
function construirMuralha(T, grupo, luzes, m5, rng, bandeiras) {
  const tr = TRECHOS[7]
  const bPedra = new BancoCor()
  const bMad = new BancoCor()
  const bFerro = new BancoCor()
  const bLuz = new BancoCor()
  const W = MEIA_PISO + 0.55 // 3.45 m

  for (const [a, b] of subtrechosLivres(tr.de, tr.ate)) {
    const nS = max(12, Math.ceil((b - a) / 2.0))
    // Adarve de lajes exatamente em fuga(s).y
    addFaixaFuga(bPedra, a, b, nS, 6, (s, v) => [(v * 2 - 1) * W, 0], (s, v) =>
      mistCor(COR_FORTE_B, COR_FORTE_LAJE, 0.3 + 0.45 * ((Math.floor(s * 0.6) + Math.floor(v * 5)) % 2)), { inverter: false })

    // Paredão monumental até a água (-18 m!) nos dois lados
    for (const sx of [-1, 1]) {
      addFaixaFuga(bPedra, a, b, nS, 5, (s, v) => [sx * (W + v * 2.1), -v * 18.0],
        (s, v) => mistCor(COR_FORTE_A, COR_FORTE_B, min(1, v * 1.15)), { inverter: sx < 0 })
    }

    // Parapeito externo (+lado, alto com ameias) e parapeito da baía (-lado, baixo para não tapar o polvo!)
    for (let s = a + 1.5; s < b - 1.2; s += 3.6) {
      // Ameia externa (+lado)
      addCaixaFuga(bPedra, s, W - 0.15, 0.72, 0.68, 1.45, 2.05, 0.08, COR_FORTE_A, false)
      // Mureta baixa do lado da baía (-lado, só 0.55 m + ameias ralas)
      addCaixaFuga(bPedra, s, -(W - 0.18), 0.28, 0.58, 0.56, 3.55, 0.06, COR_FORTE_B, false)
    }
  }

  // 2 torreões circulares maciços encostados pelo lado de fora (+lado) com telhadinho de pedra e bandeira!
  for (const sTor of [394, 452]) {
    const qT = quadroFuga(sTor, W + 2.4, 0, false)
    addSuperficieArco(bPedra, qT, 18, 8, (u, v) => {
      const a = u * PI * 2, rr = 3.2 * (1.16 - 0.16 * v)
      return [cos(a) * rr, -18.0 + 23.2 * v, -sin(a) * rr]
    }, (u, v) => mistCor(COR_FORTE_B, COR_FORTE_CAL, v * 0.7), { inverter: true })
    // Coroa de ameias no topo do torreão (y = 5.2 m)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * PI * 2
      addCaixaBoleada(bPedra, quadroEm(qT, cos(a) * 2.95, 5.55, -sin(a) * 2.95, a), 0.72, 0.85, 1.15, 0.06, COR_FORTE_A)
    }
    // Mastro + bandeira comprida a esvoaçar no topo do torreão
    addTuboArcoCor(bMad, qT, [[0, 4.8, 0], [0, 12.2, 0]], [0.14, 0.08], 6, () => COR_MAD_ESC)
    const pT = fuga(sTor, W + 2.4)
    adicionarBandeira(T, grupo, m5, pT.x, pT.y + 11.8, pT.z, rng.faixa(0, PI), bandeiras)
  }

  // 3 canhões velhos de ferro em carretas de madeira apontados para fora (+lado)
  for (const sCan of [384, 414, 466]) {
    const qC = quadroFuga(sCan, W - 0.55, 0, false)
    // Carreta de madeira + 2 rodas + cano de ferro fundido apontando para +lado (-x local!)
    addCaixaBoleada(bMad, quadroEm(qC, 0, 0.36, 0), 1.35, 0.42, 0.82, 0.05, COR_MAD_PONTE)
    addTuboArcoCor(bFerro, qC, [[0.45, 0.68, 0], [-1.35, 0.82, 0]], [0.24, 0.16], 10, () => COR_FERRO)
    for (const sz of [-0.46, 0.46]) {
      addTuboArcoCor(bMad, quadroEm(qC, 0.1, 0.24, sz, 0, PI * 0.5, 0), [[0, -0.06, 0], [0, 0.06, 0]], 0.24, 8, () => COR_MAD_ESC)
    }
  }

  // 2 braseiros na muralha
  for (const s of [405, 460]) {
    const qB = quadroFuga(s, W - 0.2, 1.45)
    addTuboArcoCor(bFerro, qB, [[0, 0, 0], [0, 0.55, 0]], [0.18, 0.42], 8, () => COR_FERRO)
    addEsferaArcoCor(bLuz, quadroEm(qB, 0, 0.62, 0), 0.28, 0.09, 0.28, () => COR_FOGO, 8, 5)
    const pB = fuga(s, W - 0.2)
    luzes.push({ x: pB.x, y: pB.y + 2.3, z: pB.z, cor: 0xff9a38, forca: 2.8, fogo: pB.y + 2.03 })
  }

  grupo.add(montarGrupoTrecho(T, 'trecho-muralha', { pedra: bPedra, madeira: bMad, ferro: bFerro, luzQuente: bLuz }, m5))
}

/** Cria uma bandeira comprida em panoCor (sem textura) que abana no atualizador. */
function adicionarBandeira(T, grupo, m5, x, y, z, fase, bandeiras) {
  const bP = new BancoCor()
  addSuperficieArco(bP, (px, py, pz) => [px, py, pz], 10, 4, (u, v) => {
    const comp = u * 5.2
    const larg = (1 - u * 0.55) * 1.15
    const ly = -v * larg - u * 0.35
    const ondaB = sin(u * PI * 3.0) * 0.32 * u
    return [comp, ly, ondaB]
  }, (u, v) => (abs(v - 0.5) < 0.16 ? COR_BAND_B : COR_BAND_A), { inverter: false })
  const mesh = bP.finalizar(T, m5.pano, `forte-bandeira-${bandeiras.length}`, { sombra: true, recebeSombra: false })
  if (mesh) {
    mesh.position.set(x, y, z)
    grupo.add(mesh)
    bandeiras.push({ mesh, baseY: 0.4, fase })
  }
}

/** Ponte levadiça de carvalho e correntes (TRECHOS[8], 485.5..FIM) respeitando VAOS [497.1, 500.5]. */
function construirPonteLevadica(T, grupo, m5) {
  const tr = TRECHOS[8]
  const bPedra = new BancoCor()
  const bMad = new BancoCor()
  const bFerro = new BancoCor()

  // Portal de pedra com arco de aduelas na entrada da ponte (s = 486.2, livre acima de 5.2 m!)
  const qPort = quadroFuga(tr.de + 1.0, 0, 0, false)
  addArcoAduelas(bPedra, qPort, MEIA_PISO * 2 + 0.6, 3.8, 2.2, 0.95, 11, COR_FORTE_A, COR_FORTE_CAL)

  // Tábuas pesadas de carvalho nos subtrechos livres (topo exatamente em fuga(s).y!)
  for (const [a, b] of subtrechosLivres(tr.de, tr.ate)) {
    const nS = max(5, Math.ceil((b - a) / 1.1))
    addFaixaFuga(bMad, a, b, nS, 6, (s, v) => [(v * 2 - 1) * MEIA_PISO, 0], (s, v) =>
      mistCor(COR_MAD_ESC, COR_MAD_PONTE, 0.35 + 0.45 * ((Math.floor(s * 1.4) + Math.floor(v * 6)) % 2)), { inverter: false })
    // Vigas inferiores de sustentação + guarda-rodas laterais
    for (const sx of [-1, 1]) {
      addCaixaFuga(bMad, (a + b) * 0.5, sx * (MEIA_PISO - 0.1), -0.22, 0.38, 0.44, b - a, 0.04, COR_MAD_ESC)
      addCaixaFuga(bFerro, (a + b) * 0.5, sx * (MEIA_PISO + 0.08), 0.10, 0.12, 0.20, b - a, 0.02, COR_FERRO)
    }
  }

  // Correntes grossas de ferro suspensas das torres do portal até o tabuleiro da ponte!
  for (const sx of [-1, 1]) {
    const pTopo = fuga(tr.de + 1.0, sx * (MEIA_PISO + 0.45))
    const pBase = fuga(tr.de + 10.5, sx * (MEIA_PISO + 0.05))
    addTuboArcoCor(bFerro, (x, y, z) => [x, y, z], [
      [pTopo.x, pTopo.y + 5.6, pTopo.z],
      [(pTopo.x + pBase.x) * 0.5, (pTopo.y + pBase.y) * 0.5 + 2.4, (pTopo.z + pBase.z) * 0.5],
      [pBase.x, pBase.y + 0.18, pBase.z],
    ], 0.09, 6, () => COR_FERRO)
  }

  grupo.add(montarGrupoTrecho(T, 'trecho-ponte', { pedra: bPedra, madeira: bMad, ferro: bFerro }, m5))
}

/**
 * Praça redonda da Torre do Cais (TORRE, r = 13, y = 14) com tambor de pedra até o mar,
 * parapeito com aberturas para a ponte, TENAZ e ARCO, LANTERNA acendível e ARCO com ficha de frete.
 */
function construirTorreEPraca(T, grupo, colisores, luzes, m5) {
  const tx = TORRE.x, ty = TORRE.y, tz = TORRE.z, R = TORRE.r
  const qT = criarQuadro(tx, ty, tz, 0, 0, 0)
  const bPedra = new BancoCor(), bPraca = new BancoCor()
  const bFerro = new BancoCor()
  const bMad = new BancoCor()

  // 1. Tambor monumental de pedra (desce -18 m até o mar/rochedo!) + piso plano exatamente em y = TORRE.y (14.0)
  addSuperficieArco(bPedra, qT, 32, 8, (u, v) => {
    const a = u * PI * 2, rr = R * (1.16 - 0.14 * v)
    return [cos(a) * rr, -18.0 + 18.0 * v, -sin(a) * rr]
  }, (u, v) => mistCor(COR_FORTE_B, COR_FORTE_A, 0.3 + 0.6 * v), { inverter: true })

  addSuperficieArco(bPraca, qT, 48, 6, (u, v) => {
    const a = u * PI * 2, rr = R * 1.02 * v
    return [cos(a) * rr, 0, -sin(a) * rr]
  }, (u, v) => mistCor(COR_FORTE_LAJE, COR_FORTE_B, ((Math.floor(v * 6) + Math.floor(u * 24)) % 2) * 0.25), { inverter: false })

  // 2. Parapeito ao redor da praça COM ABERTURAS largas para a ponte, TENAZ e ARCO!
  const fFim = fuga(FIM)
  const angPonte = atan2(-(fFim.z - tz), fFim.x - tx)
  const angTenaz = atan2(-(TENAZ.z - tz), TENAZ.x - tx)
  const angArco = atan2(-(ARCO.z - tz), ARCO.x - tx)
  const diffAng = (a, b) => abs(atan2(sin(a - b), cos(a - b)))

  const nSeg = 28
  for (let i = 0; i < nSeg; i++) {
    const a = (i / nSeg) * PI * 2
    if (diffAng(a, angPonte) < 0.34 || diffAng(a, angTenaz) < 0.58 || diffAng(a, angArco) < 0.34) continue
    const px = cos(a) * (R - 0.15), pz = -sin(a) * (R - 0.15)
    addCaixaBoleada(bPedra, quadroEm(qT, px, 0.58, pz, a + PI * 0.5), 2.85, 1.18, 0.85, 0.08, i % 2 === 0 ? COR_FORTE_A : COR_FORTE_B)
    if (i % 2 === 0) {
      addCaixaBoleada(bPedra, quadroEm(qT, px, 1.42, pz, a + PI * 0.5), 1.35, 0.58, 0.88, 0.06, COR_FORTE_CAL)
    }
  }

  // 3. LANTERNA da torre (LANTERNA = { x: -26, z: -121.4, alto: 9 }) — acende com jogo.lanterna!
  const lx = LANTERNA.x, lz = LANTERNA.z, hL = LANTERNA.alto
  const qL = criarQuadro(lx, ty, lz)
  addTuboArcoCor(bPedra, qL, [[0, 0, 0], [0, 2.2, 0]], [1.35, 1.15], 8, () => COR_FORTE_A)
  addTuboArcoCor(bFerro, qL, [[0, 2.1, 0], [0, hL - 1.8, 0]], [0.32, 0.24], 8, () => COR_FERRO)
  // Gaiola da lanterna no topo (y = ty + hL - 1.8 .. ty + hL)
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * PI * 2
    addTuboArcoCor(bFerro, qL, [[cos(a) * 0.95, hL - 2.0, -sin(a) * 0.95], [cos(a) * 0.95, hL + 0.1, -sin(a) * 0.95]], 0.055, 5, () => COR_FERRO)
  }
  addTuboArcoCor(bFerro, qL, [[0, hL, 0], [0, hL + 1.25, 0]], [1.15, 0.08], 8, () => COR_FERRO)
  const bFoco = new BancoCor()
  addEsferaArcoCor(bFoco, criarQuadro(lx, ty + hL - 0.95, lz), 0.62, 0.78, 0.62, () => COR_FOGO, 12, 8)
  const matFoco = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x544426, vertexColors: true, emissive: 0xffd268, emissiveIntensity: 0.08, roughness: 0.2,
  }), 0.26, 1.9)
  const mFoco = bFoco.finalizar(T, matFoco, 'torre-lanterna-foco', { sombra: false, recebeSombra: false })
  colisores.push({ x: lx, z: lz, r: 1.35, y0: ty - 0.5, y1: ty + hL })

  // 4. ARCO de pedra de saída para Valdora (ARCO) com aduelas encostadas + véu de luz + ficha de frete!
  const qA = criarQuadro(ARCO.x, ty, ARCO.z, ARCO.rumo, 0, 0)
  addArcoAduelas(bPedra, qA, 3.8, 3.2, 1.35, 0.85, 11, COR_FORTE_A, COR_FORTE_CAL)

  const bPortal = new BancoCor()
  addSuperficieArco(bPortal, qA, 10, 8, (u, v) => {
    const lx2 = (u - 0.5) * 3.65
    const hMax = 3.2 + Math.sqrt(max(0, 1.85 * 1.85 - lx2 * lx2))
    return [lx2, v * hMax, 0]
  }, (u, v) => mistCor(hexLin(0xfff0b8), hexLin(0xaee8ff), v * 0.45), { inverter: false })
  const matPortal = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x4a5460, vertexColors: true, emissive: 0xffe296, emissiveIntensity: 0.0,
    roughness: 0.2, transparent: true, opacity: 0.0, depthWrite: false, side: T.DoubleSide,
  }), 0.25, 1.85)
  const mPortal = bPortal.finalizar(T, matPortal, 'torre-arco-luz', { sombra: false, recebeSombra: false })

  // Ficha de frete de Valdora no chão da praça logo à frente do arco (pergaminho + lacre vermelho!)
  const dirPra = atan2(tx - ARCO.x, tz - ARCO.z)
  const fx = ARCO.x + sin(dirPra) * 2.1, fz = ARCO.z + cos(dirPra) * 2.1
  const bFicha = new BancoCor()
  const qF = criarQuadro(fx, ty + 0.04, fz, dirPra + 0.25)
  addCaixaBoleada(bFicha, qF, 0.82, 0.04, 1.08, 0.01, COR_FICHA)
  addEsferaArcoCor(bFicha, quadroEm(qF, 0.16, 0.04, 0.26), 0.12, 0.03, 0.12, () => COR_LACRE, 8, 4)
  const matFicha = brilhoVivo(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, emissive: 0xffe49c, emissiveIntensity: 0.35, roughness: 0.55,
  }), 0.35, 1.35)
  const mFicha = bFicha.finalizar(T, matFicha, 'torre-ficha-frete', { sombra: false, recebeSombra: true })

  const gTorre = montarGrupoTrecho(T, 'trecho-torre', { praca: bPraca, pedra: bPedra, ferro: bFerro, madeira: bMad }, m5)
  if (mFoco) gTorre.add(mFoco)
  if (mPortal) gTorre.add(mPortal)
  if (mFicha) { mFicha.visible = false; gTorre.add(mFicha) }
  grupo.add(gTorre)

  let lantOn = false, arcoOn = false
  luzes.push({ x: lx, y: ty + hL - 0.8, z: lz, cor: 0xffd26a, forca: 4.8, ligada: () => lantOn })
  luzes.push({ x: ARCO.x, y: ty + 2.6, z: ARCO.z, cor: 0xffe69c, forca: 3.8, ligada: () => arcoOn })

  return function atualizarTorre(t, _dt, jogo) {
    const lv = jogo?.lanterna ?? 0
    lantOn = lv > 0.05
    matFoco.emissiveIntensity = lantOn ? (1.8 + lv * 1.8 + sin(t * 4.0) * 0.2) : 0.08

    const av = jogo?.arco ?? 0
    arcoOn = av > 0.08
    if (mPortal) {
      mPortal.visible = arcoOn
      matPortal.opacity = min(0.72, av * 0.72)
      matPortal.emissiveIntensity = av * (2.0 + sin(t * 2.5) * 0.25)
    }
    if (mFicha) {
      mFicha.visible = av > 0.15
      matFicha.emissiveIntensity = 0.4 + av * 0.7 + sin(t * 3.0) * 0.12
    }
  }
}
