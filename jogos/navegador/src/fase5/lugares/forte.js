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
const COR_FICHA = hexLin(0xb8955c)
const COR_FICHA_BORDA = hexLin(0x7c5b32)
const COR_FICHA_TINTA = hexLin(0x46321e)
const COR_LACRE = hexLin(0x881a14)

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

  // 4. ARCO de pedra de saída para Valdora (ARCO) com aduelas encostadas + véu de luz em ShaderMaterial + ficha de frete!
  const qA = criarQuadro(ARCO.x, ty, ARCO.z, ARCO.rumo, 0, 0)
  addArcoAduelas(bPedra, qA, 3.8, 3.2, 1.35, 0.85, 11, COR_FORTE_A, COR_FORTE_CAL)

  const { mesh: mPortal, uniforms: uPortal } = criarVeuArco(T, qA)

  // Ficha de frete de Valdora no chão da praça logo à frente do arco (pergaminho gasto com linhas de tinta e lacre vermelho)
  const dirPra = atan2(tx - ARCO.x, tz - ARCO.z)
  const fx = ARCO.x + sin(dirPra) * 2.1, fz = ARCO.z + cos(dirPra) * 2.1
  const bFicha = new BancoCor()
  const qF = criarQuadro(fx, ty + 0.02, fz, dirPra + 0.25)
  addCaixaBoleada(bFicha, qF, 0.84, 0.024, 1.10, 0.008, COR_FICHA_BORDA)
  // Folha subdividida de pergaminho com leve ondulação nas pontas, margem escurecida e linhas de escrita
  const papel = (u, v, altura = 0) => {
    const dobra = Math.pow(max(abs(u - 0.5), abs(v - 0.5)) * 2, 3) * 0.028
    return [(u - 0.5) * 0.80, 0.014 + dobra + altura, (v - 0.5) * 1.06]
  }
  addSuperficieArco(bFicha, qF, 12, 16, (u, v) => papel(u, v), (u, v) =>
    max(abs(u - 0.5), abs(v - 0.5)) > 0.45 ? COR_FICHA_BORDA :
      mistCor(COR_FICHA, COR_FICHA_BORDA, abs(u - 0.5) * 0.45))
  // A tinta e as fitas acompanham a dobra sem atravessar a folha.
  const linhas = [[.25, .75], [.15, .41, .46, .84], [.15, .6, .65, .8], [.15, .38, .43, .72], [.15, .49]]
  linhas.forEach((trechos, i) => {
    for (let k = 0; k < trechos.length; k += 2) {
      addSuperficieArco(bFicha, qF, 6, 1, (u, v) =>
        papel(trechos[k] + u * (trechos[k + 1] - trechos[k]), .18 + i * .1 + v * (i ? .014 : .032), .002),
      () => COR_FICHA_TINTA)
    }
  })
  for (const lado of [-1, 1]) {
    addSuperficieArco(bFicha, qF, 2, 6, (u, v) =>
      papel(.70 + lado * (.025 + .074 * v) + (u - .5) * .075, .77 + v * (.21 - .03 * (1 - abs(u * 2 - 1))), .003),
    () => COR_LACRE)
  }
  addEsferaArcoCor(bFicha, quadroEm(qF, 0.16, 0.036, 0.28), 0.125, 0.032, 0.125, () => COR_LACRE, 16, 6)
  const matFicha = new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.82, metalness: 0.0,
    emissive: 0xc88a32, emissiveIntensity: 0.08,
  })
  const mFicha = bFicha.finalizar(T, matFicha, 'torre-ficha-frete', { sombra: false, recebeSombra: true })

  const gTorre = montarGrupoTrecho(T, 'trecho-torre', { praca: bPraca, pedra: bPedra, ferro: bFerro, madeira: bMad }, m5)
  if (mFoco) gTorre.add(mFoco)
  if (mPortal) { mPortal.visible = false; gTorre.add(mPortal) }
  if (mFicha) { mFicha.visible = false; gTorre.add(mFicha) }
  grupo.add(gTorre)

  let lantOn = false, arcoOn = false
  luzes.push({ x: lx, y: ty + hL - 0.8, z: lz, cor: 0xffd26a, forca: 4.8, ligada: () => lantOn })
  luzes.push({ x: ARCO.x, y: ty + 2.6, z: ARCO.z, cor: 0xffe69c, forca: 3.4, ligada: () => arcoOn })

  return function atualizarTorre(t, _dt, jogo) {
    const lv = jogo?.lanterna ?? 0
    lantOn = lv > 0.05
    matFoco.emissiveIntensity = lantOn ? (1.8 + lv * 1.8 + sin(t * 4.0) * 0.2) : 0.08

    const av = jogo?.arco ?? 0
    arcoOn = av > 0.04
    if (mPortal) {
      mPortal.visible = arcoOn
      uPortal.uTempo.value = t
      uPortal.uArco.value = av
    }
    if (mFicha) {
      mFicha.visible = av > 0.15
      matFicha.emissiveIntensity = 0.06 + av * 0.08 + sin(t * 2.4) * 0.02
    }
  }
}

/** Véu de luz translúcido do arco de saída (ShaderMaterial com bordas suaves, ondas e fagulhas). */
function criarVeuArco(T, qA) {
  const nu = 22, nv = 18, passo = nu + 1
  const pos = [], uv = [], idx = []
  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      const lx = (u - 0.5) * 3.76
      const hMax = 3.22 + Math.sqrt(max(0, 1.89 * 1.89 - lx * lx))
      const p = qA(lx, v * hMax, 0)
      pos.push(p[0], p[1], p[2])
      uv.push(u, v)
    }
  }
  for (let j = 0; j < nv; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < nu; i++) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()

  const uniforms = T.UniformsUtils.merge([
    T.UniformsLib.fog,
    { uTempo: { value: 0 }, uArco: { value: 0 } },
  ])
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: true,
    vertexShader: `
      uniform float uTempo;
      varying vec2 vUv;
      varying vec3 vNormV;
      varying vec3 vPosV;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        vec3 p = position;
        float borda = sin(uv.x * 3.14159) * sin(uv.y * 3.14159);
        p += normal * (sin(uv.y * 5.0 - uTempo * 1.5 + uv.x * 3.0) * 0.08 * borda);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vPosV = mvPosition.xyz;
        vNormV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      uniform float uTempo;
      uniform float uArco;
      varying vec2 vUv;
      varying vec3 vNormV;
      varying vec3 vPosV;
      #include <fog_pars_fragment>
      float h2(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      void main() {
        float bx = smoothstep(0.0, 0.24, vUv.x) * (1.0 - smoothstep(0.76, 1.0, vUv.x));
        float by = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        float masc = bx * by;

        float onda1 = 0.5 + 0.5 * sin(vUv.x * 10.0 + sin(vUv.y * 5.5 - uTempo * 1.1) * 1.8 - uTempo * 0.7);
        float onda2 = 0.5 + 0.5 * sin(vUv.x * 17.0 - vUv.y * 7.0 + uTempo * 1.6);
        float cortina = mix(0.45, 1.0, onda1 * 0.65 + onda2 * 0.35);

        // Fagulhas suaves a subir no véu de luz
        vec2 g = vec2(vUv.x * 10.0, vUv.y * 14.0 - uTempo * 0.65);
        vec2 id = floor(g), fr = fract(g) - 0.5;
        float rnd = h2(id);
        vec2 cen = (vec2(rnd, fract(rnd * 17.3)) - 0.5) * 0.55;
        float dist = length(fr - cen);
        float brilho = (1.0 - smoothstep(0.02, 0.16, dist)) * (0.5 + 0.5 * sin(uTempo * 3.4 + rnd * 25.0)) * step(0.42, rnd);

        float ndv = clamp(abs(dot(normalize(vNormV), normalize(-vPosV))), 0.0, 1.0);
        float fres = 0.72 + 0.28 * pow(1.0 - ndv, 1.6);

        vec3 corBase = mix(vec3(0.88, 0.58, 0.20), vec3(0.55, 0.78, 0.92), smoothstep(0.15, 0.92, vUv.y));
        vec3 cor = corBase * (0.75 + 0.38 * cortina) + vec3(1.0, 0.92, 0.70) * (brilho * 0.85);
        float alpha = masc * (0.28 + 0.34 * cortina + brilho * 0.45) * fres * smoothstep(0.0, 0.85, uArco);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(cor, min(0.82, alpha));
        #include <fog_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'torre-arco-luz'
  mesh.renderOrder = 2
  return { mesh, uniforms }
}
