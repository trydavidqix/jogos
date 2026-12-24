// Vida e peças próprias da casa do Porto das Velas (O Segredo das Oito Ilhas):
// - 4 lanternas penduradas (alpendre, porta e deck) que balançam e acendem à noite;
// - vapor e lume na panela quando cozinha; faíscas na bancada quando melhora;
// - roupa a secar e bandeirinhas ao vento; duas gaivotas pousadas que levantam a cabeça;
// - boia e corda a mexer com a água; tapete e prateleira com frascos dentro da sala.
// Tudo determinístico, com tábuas e bordas irregulares (nunca caixas lisas) e ZERO alocações em atualizar().
import {
  BancoMalhas, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo, addGrade,
  geoBandeirinha, geoBoia,
} from '../../fase1/aldeia/base.js'

const { sin, cos, max, min, PI } = Math

/** Constrói geometria partilhada de uma lanterna de pescador (pivô no gancho y = 0). */
function criarGeoLanterna(T, mats) {
  const b = new BancoMalhas()
  const q0 = criarQuadro(0, 0, 0)
  // Argola/corrente curta + tampa de madeira irregular + base + 4 hastes tortinhas
  addTubo(b, 'ferroFosco', q0, [[0, 0, 0], [0, -0.10, 0]], 0.012, 5)
  addCilindroOrg(b, 'madeiraEscura', q0, { rBase: 0.13, rTopo: 0.04, y0: -0.18, y1: -0.09, lados: 6, aneis: 2, rug: 0.07, seed: 2.1 })
  addCilindroOrg(b, 'madeiraEscura', q0, { rBase: 0.11, rTopo: 0.12, y0: -0.46, y1: -0.41, lados: 6, aneis: 2, rug: 0.06, seed: 3.4 })
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.35
    const rx = cos(a) * 0.095, rz = sin(a) * 0.095
    addTubo(b, 'madeira', q0, [[rx * 1.05, -0.17, rz * 1.05], [rx * 0.96, -0.42, rz * 0.96]], 0.014, 5, { rug: 0.08, seed: i + 1 })
  }
  addCilindroOrg(b, 'lanternaVidro', q0, { rBase: 0.078, rTopo: 0.086, y0: -0.41, y1: -0.18, lados: 6, aneis: 2, rug: 0.03, seed: 5.2 })
  return b.finalizar(T, mats)
}

/** Constrói geometrias partilhadas das duas gaivotas pousadas (corpo + cabeça articulada). */
function criarProtsGaivota(T, mats) {
  const q0 = criarQuadro(0, 0, 0)
  const bCorpo = new BancoMalhas()
  // Corpo rechonchudo de gaivota costeira (base dos pés em y = 0, frente em +z)
  addTufo(bCorpo, 'penaBranca', quadroEm(q0, 0, 0.22, -0.02, 0, 0.14, 0), 0.11, 0.105, 0.18, 1.4, 10, 6)
  // Asas dobradas em cinza-azulado + cauda levemente erguida
  for (const sx of [-1, 1]) {
    addTufo(bCorpo, 'penaCinza', quadroEm(q0, sx * 0.095, 0.23, -0.05, sx * 0.12, 0.10, -sx * 0.18), 0.042, 0.072, 0.17, 2.3 + sx, 8, 5)
    addTubo(bCorpo, 'bicoLaranja', q0, [[sx * 0.045, 0.14, -0.01], [sx * 0.048, 0.015, 0.01]], 0.011, 5)
    addTabua(bCorpo, 'bicoLaranja', quadroEm(q0, sx * 0.048, 0.012, 0.035), 0.048, 0.014, 0.072, { segX: 1, rug: 0.003, seed: 4 + sx })
  }
  addTabua(bCorpo, 'penaCinza', quadroEm(q0, 0, 0.21, -0.22, 0, -0.28, 0), 0.09, 0.018, 0.13, { segX: 2, rug: 0.005, seed: 7.1 })
  const resCorpo = bCorpo.finalizar(T, mats)

  // Cabeça articulada no pescoço (pivô na base do pescoço [0, 0, 0])
  const bCab = new BancoMalhas()
  addTubo(bCab, 'penaBranca', q0, [[0, 0, 0], [0, 0.09, 0.03]], [0.055, 0.048], 7)
  addTufo(bCab, 'penaBranca', quadroEm(q0, 0, 0.13, 0.055), 0.062, 0.058, 0.072, 3.1, 8, 5)
  addTubo(bCab, 'bicoLaranja', q0, [[0, 0.12, 0.115], [0, 0.105, 0.205]], [0.022, 0.008], 6)
  for (const sx of [-1, 1]) {
    addTufo(bCab, 'olho', quadroEm(q0, sx * 0.048, 0.145, 0.088), 0.014, 0.014, 0.012, 1.1, 5, 4)
  }
  const resCab = bCab.finalizar(T, mats)

  return { corpoProt: resCorpo.grupo, cabecaProt: resCab.grupo }
}

/**
 * Monta todas as peças próprias e animações de vida da casa.
 * Recebe as posições finais medidas em metros (`layout`) e devolve `{ grupo, luzes, colisores, prateleiraTopo, atualizar, recursos }`.
 */
export function montarVidaCasa(T, mats, layout) {
  const grupo = new T.Group()
  grupo.name = 'casa-vida'
  const recursos = []
  const colisores = []
  const bEst = new BancoMalhas()
  const q0 = criarQuadro(0, 0, 0)

  const { pisoSala, pisoAlpendre, pisoDeck, nivelAgua, posFogao, posPanela, posBancada } = layout

  // === 1. TAPETE TECIDO E PRATELEIRA COM FRASCOS DENTRO DA SALA ===
  // Tapete irregular no chão da sala (longe da cama e do baú, com bordas levemente onduladas)
  const tapX = 2.82, tapY = pisoSala + 0.012, tapZ = -0.82
  addGrade(bEst, 'creme', quadroEm(q0, tapX, tapY, tapZ, 0.05), 8, 6, (u, v) => {
    const x = (u - 0.5) * 1.66 + sin(v * PI * 3) * 0.024
    const z = (v - 0.5) * 1.16 + sin(u * PI * 3) * 0.020
    const y = 0.008 * sin(u * PI) * sin(v * PI) + 0.003 * sin(u * 13 + v * 9)
    return [x, y, z]
  }, { escalaU: 1.66, escalaV: 1.16 })
  addGrade(bEst, 'azulGasto', quadroEm(q0, tapX, tapY + 0.005, tapZ, 0.05), 6, 4, (u, v) => [
    (u - 0.5) * 1.32 + sin(v * PI * 2) * 0.016,
    0.005 * sin(u * PI) * sin(v * PI),
    (v - 0.5) * 0.84 + sin(u * PI * 2) * 0.014,
  ], { escalaU: 1.32, escalaV: 0.84 })
  for (const sz of [-0.28, 0.28]) {
    addTabua(bEst, 'vermelhoGasto', quadroEm(q0, tapX, tapY + 0.009, tapZ + sz, 0.05), 1.44, 0.009, 0.09, { segX: 4, rug: 0.004, seed: 4 + sz * 5 })
  }
  // Franjinhas irregulares nas pontas do tapete
  for (const sx of [-0.85, 0.85]) {
    for (let i = 0; i < 6; i++) {
      const fz = -0.44 + (i / 5) * 0.88
      addTubo(bEst, 'corda', quadroEm(q0, tapX, tapY + 0.006, tapZ, 0.05),
        [[sx, 0, fz], [sx + (sx > 0 ? 0.09 : -0.09), 0.002, fz + sin(i * 2.1) * 0.015]], 0.012, 4)
    }
  }

  // Prateleira irregular montada na parede leste da sala (x = 4,40) com 6 frascos foscos
  const pratX = 4.40, pratY = pisoSala + 1.38, pratZ = -0.78
  addTabua(bEst, 'tabua', quadroEm(q0, pratX, pratY, pratZ, PI * 0.5), 1.56, 0.055, 0.30, { segX: 4, arqueia: 0.008, rug: 0.008, seed: 6.2 })
  addTabua(bEst, 'madeira', quadroEm(q0, pratX + 0.02, pratY + 0.50, pratZ + 0.08, PI * 0.5), 1.24, 0.050, 0.26, { segX: 3, arqueia: -0.006, rug: 0.008, seed: 8.4 })
  for (const [py, zOffs] of [[pratY, [-0.52, 0.52]], [pratY + 0.50, [-0.38, 0.38]]]) {
    for (const dz of zOffs) {
      addTubo(bEst, 'madeiraEscura', q0, [[pratX + 0.14, py - 0.24, pratZ + dz], [pratX - 0.08, py - 0.02, pratZ + dz]], 0.026, 6, { rug: 0.06, seed: dz + py })
    }
  }
  const frascos = [
    [-0.56, pratY + 0.028, 0.065, 0.20, 'frascoAzul'],
    [-0.32, pratY + 0.028, 0.052, 0.16, 'frascoAmbar'],
    [-0.08, pratY + 0.028, 0.072, 0.22, 'barro'],
    [0.22, pratY + 0.028, 0.056, 0.18, 'frascoVerde'],
    [-0.24, pratY + 0.525, 0.060, 0.19, 'barro'],
    [0.14, pratY + 0.525, 0.050, 0.17, 'frascoAzul'],
  ]
  for (let i = 0; i < frascos.length; i++) {
    const [fz, fy, fr, fh, matK] = frascos[i]
    const qF = quadroEm(q0, pratX - 0.02 + sin(i * 2.7) * 0.03, fy, pratZ + fz)
    addCilindroOrg(bEst, matK, qF, { rBase: fr, rTopo: fr * 0.52, y0: 0, y1: fh, lados: 8, aneis: 3, barriga: fr * 0.24, rug: 0.04, seed: i + 1 })
    addCilindroOrg(bEst, 'corda', qF, { rBase: fr * 0.38, rTopo: fr * 0.42, y0: fh, y1: fh + 0.036, lados: 6, aneis: 1 })
  }

  // === 2. POSTES DO VARAL DE ROUPA + CORDA + CORDA DAS BANDEIRINHAS ===
  const postA = [-4.65, pisoDeck, 4.65]
  const postB = [-1.45, pisoDeck, 5.15]
  addTubo(bEst, 'madeira', q0, [postA, [postA[0] - 0.06, pisoDeck + 1.05, postA[2] + 0.04], [postA[0] - 0.04, pisoDeck + 2.02, postA[2]]], [0.08, 0.068, 0.055], 7, { rug: 0.08, seed: 3.1 })
  addTubo(bEst, 'madeira', q0, [postB, [postB[0] + 0.05, pisoDeck + 1.02, postB[2] - 0.03], [postB[0] + 0.03, pisoDeck + 1.98, postB[2]]], [0.078, 0.065, 0.052], 7, { rug: 0.08, seed: 5.4 })
  colisores.push(
    { x: postA[0], z: postA[2], r: 0.16, y0: pisoDeck, y1: pisoDeck + 2.0 },
    { x: postB[0], z: postB[2], r: 0.16, y0: pisoDeck, y1: pisoDeck + 2.0 },
  )

  const ptsVaral = []
  for (let i = 0; i <= 10; i++) {
    const u = i / 10
    ptsVaral.push([
      postA[0] - 0.04 + (postB[0] + 0.03 - (postA[0] - 0.04)) * u,
      pisoDeck + 1.94 - sin(u * PI) * 0.24,
      postA[2] + (postB[2] - postA[2]) * u,
    ])
  }
  addTubo(bEst, 'corda', q0, ptsVaral, 0.015, 5)

  // Corda das bandeirinhas na frente do alpendre
  const ptsBand = []
  for (let i = 0; i <= 14; i++) {
    const u = i / 14
    ptsBand.push([0.38 + u * 5.24, pisoAlpendre + 2.54 - sin(u * PI) * 0.36, -7.68])
  }
  addTubo(bEst, 'corda', q0, ptsBand, 0.014, 5)

  // Suportes de madeira das 4 lanternas (alpendre oeste, porta, alpendre leste, deck de trás)
  const pontosLanternas = [
    { x: 0.96, y: pisoAlpendre + 2.40, z: -7.42, braco: [-0.28, 0.08, 0] },
    { x: 2.97, y: pisoAlpendre + 2.52, z: -3.14, braco: [0, 0.12, 0.34] },
    { x: 5.14, y: pisoAlpendre + 2.40, z: -7.42, braco: [0.28, 0.08, 0] },
    { x: 2.28, y: pisoDeck + 2.46, z: 5.18, braco: [0, 0.10, -0.34] },
  ]
  for (let i = 0; i < pontosLanternas.length; i++) {
    const l = pontosLanternas[i]
    addTubo(bEst, 'madeiraEscura', q0,
      [[l.x + l.braco[0], l.y + l.braco[1], l.z + l.braco[2]], [l.x, l.y + 0.02, l.z]],
      [0.032, 0.022], 6, { rug: 0.06, seed: 10 + i })
  }

  // Pequena tábua/caixote de preparo ao lado do fogão no deck (para o peixe/frutas!)
  const apoioX = posFogao.x - 0.92, apoioZ = posFogao.z + 0.04
  addTabua(bEst, 'madeira', quadroEm(q0, apoioX, pisoDeck + 0.30, apoioZ, 0.08), 0.62, 0.56, 0.52, { segX: 3, rug: 0.012, seed: 9.1 })
  addTabua(bEst, 'tabua', quadroEm(q0, apoioX, pisoDeck + 0.60, apoioZ, 0.06), 0.68, 0.055, 0.56, { segX: 3, arqueia: 0.005, rug: 0.008, seed: 9.8 })
  colisores.push({ x: apoioX, z: apoioZ, r: 0.38, y0: pisoDeck, y1: pisoDeck + 0.65 })

  // Cabeço de amarração da boia na borda oeste do deck
  const ancoraBoia = [-5.58, pisoDeck + 0.16, 7.38]
  addCilindroOrg(bEst, 'madeiraEscura', quadroEm(q0, ancoraBoia[0], pisoDeck, ancoraBoia[2]),
    { rBase: 0.12, rTopo: 0.10, y0: 0, y1: 0.38, lados: 7, aneis: 2, rug: 0.08, seed: 12.2 })

  // Dois barris de pescador nos cantos (alpendre oeste e deck leste) com colisores exatos
  const posBarris = [
    { x: 0.62, y: pisoAlpendre, z: -3.55, seed: 14.1 },
    { x: 5.20, y: pisoDeck, z: 4.55, seed: 16.7 },
  ]
  for (let i = 0; i < posBarris.length; i++) {
    const br = posBarris[i]
    const qB = quadroEm(q0, br.x, br.y, br.z)
    addCilindroOrg(bEst, 'madeira', qB, { rBase: 0.27, rTopo: 0.25, y0: 0, y1: 0.72, lados: 10, aneis: 4, barriga: 0.055, rug: 0.03, seed: br.seed })
    for (const hy of [0.16, 0.56]) {
      addCilindroOrg(bEst, 'ferroFosco', qB, { rBase: 0.308, rTopo: 0.308, y0: hy - 0.025, y1: hy + 0.025, lados: 10, aneis: 1, tampaBase: false, tampaTopo: false })
    }
    colisores.push({ x: br.x, z: br.z, r: 0.34, y0: br.y, y1: br.y + 0.78 })
  }

  const estatico = bEst.finalizar(T, mats)
  estatico.grupo.name = 'casa-vida-estatica'
  grupo.add(estatico.grupo)

  // === 3. LANTERNAS PENDURADAS QUE BALANÇAM E ACENDEM À NOITE ===
  const protLanterna = criarGeoLanterna(T, mats)
  const lanternas = []
  const luzes = []
  for (let i = 0; i < pontosLanternas.length; i++) {
    const p = pontosLanternas[i]
    const lGrp = protLanterna.grupo.clone(true)
    lGrp.name = `casa-lanterna-${i}`
    lGrp.position.set(p.x, p.y, p.z)
    grupo.add(lGrp)
    lanternas.push({ grp: lGrp, fase: i * 1.63 + 0.4 })
    luzes.push({ x: p.x, y: p.y - 0.30, z: p.z, cor: 0xffb95e, alcance: 6.2, forca: 1.5 })
  }
  // Luz quente discreta no interior da sala (perto do baú e da cama)
  luzes.push({ x: 2.75, y: pisoSala + 2.25, z: -0.65, cor: 0xffc87a, alcance: 5.5, forca: 1.1 })

  // === 4. ROUPA A SECAR NO VARAL (4 peças com balanço individual ao vento) ===
  const roupas = []
  const specsRoupa = [
    { u: 0.18, larg: 0.48, alt: 0.64, mat: 'vermelhoGasto', fase: 0.2 },
    { u: 0.40, larg: 0.36, alt: 0.56, mat: 'creme', fase: 1.4 },
    { u: 0.62, larg: 0.46, alt: 0.72, mat: 'azulGasto', fase: 2.7 },
    { u: 0.83, larg: 0.34, alt: 0.50, mat: 'ocre', fase: 4.1 },
  ]
  const angVaral = Math.atan2(postB[2] - postA[2], postB[0] - postA[0])
  for (let i = 0; i < specsRoupa.length; i++) {
    const sp = specsRoupa[i]
    const px = postA[0] - 0.04 + (postB[0] + 0.03 - (postA[0] - 0.04)) * sp.u
    const py = pisoDeck + 1.94 - sin(sp.u * PI) * 0.24
    const pz = postA[2] + (postB[2] - postA[2]) * sp.u
    const bR = new BancoMalhas()
    addGrade(bR, sp.mat, q0, 4, 4, (u, v) => [
      (u - 0.5) * sp.larg * (1 - v * 0.06),
      -v * sp.alt,
      sin(u * PI * 2.5 + i) * 0.035 * v + sin(v * PI) * 0.025,
    ], { escalaU: sp.larg, escalaV: sp.alt })
    const resR = bR.finalizar(T, mats)
    resR.grupo.name = `casa-roupa-${i}`
    resR.grupo.position.set(px, py, pz)
    resR.grupo.rotation.y = -angVaral
    grupo.add(resR.grupo)
    roupas.push({ grp: resR.grupo, fase: sp.fase })
  }

  // === 5. BANDEIRINHAS AO VENTO (1 InstancedMesh de geoBandeirinha) ===
  const geoBand = geoBandeirinha(T)
  recursos.push(geoBand)
  const N_BAND = 13
  const imBand = new T.InstancedMesh(geoBand, mats.panoInst, N_BAND)
  imBand.name = 'casa-bandeirinhas'
  const paletaBand = [0xa84b3c, 0x4c7184, 0xd9cbb0, 0xc99648]
  const _corTmp = new T.Color()
  const dadosBand = []
  for (let i = 0; i < N_BAND; i++) {
    const u = (i + 1) / (N_BAND + 1)
    const x = 0.38 + u * 5.24
    const y = pisoAlpendre + 2.54 - sin(u * PI) * 0.36
    dadosBand.push({ x, y, z: -7.68, fase: i * 0.71 })
    _corTmp.setHex(paletaBand[i % paletaBand.length])
    imBand.setColorAt(i, _corTmp)
  }
  if (imBand.instanceColor) imBand.instanceColor.needsUpdate = true
  grupo.add(imBand)

  // === 6. DUAS GAIVOTAS POUSADAS QUE LEVANTAM A CABEÇA ===
  const protGaiv = criarProtsGaivota(T, mats)
  const gaivotas = []
  const posGaivotas = [
    { x: 0.42, y: pisoAlpendre + 0.92, z: -7.76, rotY: 0.65, fase: 0.0 },
    { x: -4.85, y: pisoDeck + 0.92, z: 8.78, rotY: 2.42, fase: 2.35 },
  ]
  for (let i = 0; i < posGaivotas.length; i++) {
    const pg = posGaivotas[i]
    const g = new T.Group()
    g.name = `casa-gaivota-${i}`
    g.position.set(pg.x, pg.y, pg.z)
    g.rotation.y = pg.rotY
    const corpo = protGaiv.corpoProt.clone(true)
    const cabeca = protGaiv.cabecaProt.clone(true)
    cabeca.position.set(0, 0.26, 0.11)
    g.add(corpo, cabeca)
    grupo.add(g)
    gaivotas.push({ corpo, cabeca, fase: pg.fase })
  }

  // === 7. BOIA E CORDA A MEXER COM A ÁGUA ===
  const boiaPos = { x: -6.88, y: nivelAgua, z: 7.72 }
  const boiaGrupo = new T.Group()
  boiaGrupo.name = 'casa-boia'
  boiaGrupo.position.set(boiaPos.x, boiaPos.y, boiaPos.z)
  const geoBoiaM = geoBoia(T)
  recursos.push(geoBoiaM)
  const boiaCorpo = new T.Mesh(geoBoiaM, mats.vermelhoGasto)
  boiaCorpo.scale.set(2.8, 2.5, 2.8)
  const bBoiaDet = new BancoMalhas()
  addCilindroOrg(bBoiaDet, 'creme', q0, { rBase: 0.295, rTopo: 0.295, y0: -0.05, y1: 0.05, lados: 10, aneis: 1, tampaBase: false, tampaTopo: false })
  addTubo(bBoiaDet, 'madeiraEscura', q0, [[0, 0.20, 0], [0, 0.44, 0]], [0.036, 0.022], 6)
  addTubo(bBoiaDet, 'ferroFosco', q0, [[-0.06, 0.44, 0], [0, 0.50, 0], [0.06, 0.44, 0]], 0.015, 5)
  boiaGrupo.add(boiaCorpo, bBoiaDet.finalizar(T, mats).grupo)
  grupo.add(boiaGrupo)

  // Corda ligando o cabeço do deck até a boia na água (pivô no cabeço)
  const cordaBoiaGrupo = new T.Group()
  cordaBoiaGrupo.name = 'casa-boia-corda'
  cordaBoiaGrupo.position.set(ancoraBoia[0], ancoraBoia[1], ancoraBoia[2])
  const dxB = boiaPos.x - ancoraBoia[0]
  const dyB = (boiaPos.y + 0.24) - ancoraBoia[1]
  const dzB = boiaPos.z - ancoraBoia[2]
  const ptsCorda = []
  for (let i = 0; i <= 10; i++) {
    const u = i / 10
    ptsCorda.push([dxB * u, dyB * u - sin(u * PI) * 0.42, dzB * u])
  }
  const bCorda = new BancoMalhas()
  addTubo(bCorda, 'corda', q0, ptsCorda, 0.024, 6)
  cordaBoiaGrupo.add(bCorda.finalizar(T, mats).grupo)
  grupo.add(cordaBoiaGrupo)

  // === 8. VAPOR E LUME NA PANELA + FAÍSCAS NA BANCADA (InstancedMesh, ZERO alocações em atualizar) ===
  const N_LUME = 10
  const geoLume = new T.IcosahedronGeometry(0.068, 1)
  recursos.push(geoLume)
  const imLume = new T.InstancedMesh(geoLume, mats.lume, N_LUME)
  imLume.name = 'casa-lume-fogao'
  imLume.frustumCulled = false
  imLume.count = 0
  grupo.add(imLume)

  const N_VAPOR = 14
  const geoVapor = new T.IcosahedronGeometry(0.085, 1)
  recursos.push(geoVapor)
  const imVapor = new T.InstancedMesh(geoVapor, mats.vapor, N_VAPOR)
  imVapor.name = 'casa-vapor-panela'
  imVapor.frustumCulled = false
  imVapor.count = 0
  grupo.add(imVapor)

  const N_FAISCA = 20
  const geoFaisca = new T.IcosahedronGeometry(0.026, 0)
  recursos.push(geoFaisca)
  const imFaisca = new T.InstancedMesh(geoFaisca, mats.faisca, N_FAISCA)
  imFaisca.name = 'casa-faiscas-bancada'
  imFaisca.frustumCulled = false
  imFaisca.count = 0
  grupo.add(imFaisca)

  // Objetos temporários pré-alocados para atualizar() (ZERO alocações por quadro!)
  const _m4 = new T.Matrix4()
  const _pos = new T.Vector3()
  const _quat = new T.Quaternion()
  const _eul = new T.Euler()
  const _esc = new T.Vector3()

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const cozinhando = min(1, max(0, Number.isFinite(estado?.cozinhando) ? estado.cozinhando : 0))
    const melhorando = min(1, max(0, Number.isFinite(estado?.melhorando) ? estado.melhorando : 0))
    const noite = min(1, max(0, Number.isFinite(estado?.noite) ? estado.noite : 0))

    // 1. Lanternas balançando e acendendo suavemente à noite
    mats.lanternaVidro.emissiveIntensity = 0.25 + noite * 1.25 + sin(tt * 2.1) * 0.04 * noite
    for (let i = 0; i < lanternas.length; i++) {
      const l = lanternas[i]
      l.grp.rotation.z = sin(tt * 1.35 + l.fase) * 0.075
      l.grp.rotation.x = cos(tt * 1.05 + l.fase) * 0.045
    }

    // 2. Roupa a secar e bandeirinhas ao vento
    for (let i = 0; i < roupas.length; i++) {
      const r = roupas[i]
      r.grp.rotation.x = 0.08 + sin(tt * 1.8 + r.fase) * 0.14
      r.grp.rotation.z = cos(tt * 1.3 + r.fase) * 0.05
    }
    for (let i = 0; i < N_BAND; i++) {
      const b = dadosBand[i]
      _pos.set(b.x, b.y, b.z)
      _eul.set(0.10 + sin(tt * 2.4 + b.fase) * 0.20, 0, sin(tt * 1.7 + b.fase) * 0.08)
      _quat.setFromEuler(_eul)
      _esc.set(1, 1, 1)
      _m4.compose(_pos, _quat, _esc)
      imBand.setMatrixAt(i, _m4)
    }
    imBand.instanceMatrix.needsUpdate = true

    // 3. Gaivotas pousadas levantando a cabeça e olhando em volta
    for (let i = 0; i < gaivotas.length; i++) {
      const g = gaivotas[i]
      const cic = sin(tt * 0.72 + g.fase)
      const levanta = max(0, cic)
      g.cabeca.rotation.x = -levanta * 0.34
      g.cabeca.rotation.y = sin(tt * 1.15 + g.fase * 1.7) * 0.42
      g.corpo.position.y = sin(tt * 2.2 + g.fase) * 0.008
    }

    // 4. Boia e corda a mexer com a água
    const ondaY = sin(tt * 1.45) * 0.065 + cos(tt * 0.92) * 0.025
    boiaGrupo.position.y = boiaPos.y + ondaY
    boiaGrupo.rotation.z = sin(tt * 1.25 + 0.6) * 0.14
    boiaGrupo.rotation.x = cos(tt * 1.05) * 0.10
    cordaBoiaGrupo.rotation.z = ondaY * 0.24
    cordaBoiaGrupo.rotation.x = sin(tt * 1.1) * 0.03

    // 5. Lume e vapor na panela quando cozinha
    if (cozinhando > 0.02) {
      imLume.count = N_LUME
      for (let i = 0; i < N_LUME; i++) {
        const f = ((tt * 2.2 + i / N_LUME) % 1)
        const ang = i * 2.39996
        const r = 0.05 + (i % 3) * 0.055
        _pos.set(posFogao.x + cos(ang) * r, posFogao.y + 0.46 + f * 0.22 * cozinhando, posFogao.z + 0.08 + sin(ang) * r * 0.7)
        _eul.set(f * 3, ang, 0)
        _quat.setFromEuler(_eul)
        const s = (1 - f) * (0.55 + 0.65 * cozinhando)
        _esc.set(s * 0.85, s * 1.45, s * 0.85)
        _m4.compose(_pos, _quat, _esc)
        imLume.setMatrixAt(i, _m4)
      }
      imLume.instanceMatrix.needsUpdate = true

      imVapor.count = N_VAPOR
      for (let i = 0; i < N_VAPOR; i++) {
        const f = ((tt * 0.55 + i / N_VAPOR) % 1)
        const ang = i * 2.1 + tt * 0.9
        const r = 0.04 + f * 0.20
        _pos.set(posPanela.x + cos(ang) * r, posPanela.y + 0.24 + f * 1.05, posPanela.z + sin(ang) * r)
        _eul.set(f * 2, ang, 0)
        _quat.setFromEuler(_eul)
        const s = sin(f * PI) * (0.65 + 0.75 * cozinhando)
        _esc.set(s, s * 0.85, s)
        _m4.compose(_pos, _quat, _esc)
        imVapor.setMatrixAt(i, _m4)
      }
      imVapor.instanceMatrix.needsUpdate = true
    } else {
      imLume.count = 0
      imVapor.count = 0
    }

    // 6. Faíscas na bancada quando melhora
    if (melhorando > 0.02) {
      imFaisca.count = N_FAISCA
      for (let i = 0; i < N_FAISCA; i++) {
        const f = ((tt * 1.85 + i / N_FAISCA) % 1)
        const ang = i * 2.39996 + 0.4
        const vHor = 0.28 + (i % 4) * 0.14
        const x = posBancada.x + cos(ang) * vHor * f
        const z = posBancada.z - 0.12 + sin(ang) * vHor * f * 0.8
        const y = posBancada.y + 0.96 + (0.95 * f - 1.35 * f * f) * (0.7 + 0.4 * melhorando)
        _pos.set(x, max(posBancada.y + 0.1, y), z)
        _eul.set(f * 6, ang, f * 4)
        _quat.setFromEuler(_eul)
        const s = max(0.01, (1 - f) * (0.65 + 0.55 * melhorando))
        _esc.set(s, s * 1.5, s)
        _m4.compose(_pos, _quat, _esc)
        imFaisca.setMatrixAt(i, _m4)
      }
      imFaisca.instanceMatrix.needsUpdate = true
    } else {
      imFaisca.count = 0
    }
  }

  atualizar(0, 0, { cozinhando: 0, melhorando: 0, noite: 0 })

  return {
    grupo,
    luzes,
    colisores,
    apoioDeck: { x: apoioX, y: pisoDeck + 0.625, z: apoioZ },
    prateleiraTopo: { x: pratX - 0.02, y: pratY + 0.028, z: pratZ + 0.44 },
    atualizar,
    recursos,
  }
}
