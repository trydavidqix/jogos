// Peças da abelha para "Olhos de bicho" (O Segredo das Oito Ilhas):
// 1) criarOlharAbelha(T): colado à câmera (espaço câmera, FOV 70°, perto 0,02, margens livres no centro):
//    duas antenas articuladas com pelinhos em cima, pontas das patas da frente em baixo com grãos
//    de pólen dourado (polen 0..1) e alcance de pouso (pousa 0..1), e borrão translúcido das asas nos cantos.
// 2) criarAbelha(T): abelha inteira vista de fora (0,34 m, +z frente) com pelo em camadas, abdómen
//    listrado que abana de lado (abana 0..1), olhos simpáticos e asas com nervuras e contraluz.
//    Partilha geometrias e materiais entre ~14 cópias com desligar() seguro por referência.
import { geoFios } from './fios.js'
import {
  BancoOlhos, criarRng, hexLin, mistCor, lim, mistura,
  texPelo, texAsaAbelha, criarMatOrganico, malha, criarColetor, criarCachePartilhado,
} from './base.js'

const { sin, cos, abs, max, min, PI } = Math

const COR_QUITINA = hexLin(0x281e16)
const COR_QUITINA_CL = hexLin(0x4c3724)
const COR_OURO = hexLin(0xe8a828)
const COR_OURO_CL = hexLin(0xf8cf5c)
const COR_AMBAR = hexLin(0xc8741c)
const COR_PELO_B = hexLin(0xa8681c)
const COR_PELO_T = hexLin(0xf5c852)
const COR_POLEN_A = hexLin(0xf2b824)
const COR_POLEN_B = hexLin(0xffe066)
const COR_OLHO = hexLin(0x161214)
const COR_BRILHO = hexLin(0xffffff)

/** Constrói geometria de uma antena articulada em 2 segmentos (escapo + flagelo com pelinhos). */
function geoAntena(T, lado, escala = 1) {
  const bEsc = new BancoOlhos()
  const bFla = new BancoOlhos()
  const s = escala
  // Escapo saindo da margem superior em direção à frente (-z câmera) e um pouco para fora
  bEsc.addTubo([
    [0, 0, 0], [lado * 0.014 * s, -0.008 * s, -0.022 * s], [lado * 0.028 * s, -0.015 * s, -0.045 * s],
  ], [0.0044 * s, 0.0036 * s, 0.0032 * s], 9, (t) => mistCor(COR_QUITINA, COR_QUITINA_CL, t))

  // Flagelo curvado após o cotovelo da antena (com anéis sutis e pelinhos sensoriais!)
  const pts = []
  const raios = []
  for (let i = 0; i <= 10; i++) {
    const f = i / 10
    pts.push([
      lado * (0.018 * f + 0.012 * f * f) * s,
      (-0.006 * f - 0.022 * f * f) * s,
      (-0.068 * f) * s,
    ])
    raios.push((0.0030 - 0.0012 * f + 0.0004 * sin(f * PI * 9)) * s)
  }
  bFla.addTubo(pts, raios, 9, (t) => mistCor(COR_QUITINA_CL, COR_AMBAR, t * 0.45))

  // Pelinhos finos sensoriais ao longo do flagelo
  const rng = criarRng(lado > 0 ? 101 : 109)
  for (let i = 2; i <= 9; i++) {
    const p = pts[i]
    for (let k = 0; k < 2; k++) {
      const a = k * PI + (rng() - 0.5) * 1.1
      const cP = (0.008 + rng() * 0.005) * s
      bFla.addTubo([
        p,
        [p[0] + cos(a) * cP * 0.6, p[1] + sin(a) * cP * 0.6, p[2] - 0.003 * s],
        [p[0] + cos(a) * cP, p[1] + sin(a) * cP, p[2] - 0.007 * s],
      ], [0.0008 * s, 0.0005 * s, 0.0002 * s], 4, () => COR_OURO_CL)
    }
  }
  return { geoEsc: bEsc.construirGeo(T), geoFla: bFla.construirGeo(T) }
}

/** Constrói ponta da pata frontal da abelha (tíbia peluda, tarso articulado, garras e grãos de pólen). */
function geoPataFrente(T, lado) {
  const bPata = new BancoOlhos()
  const bPelo = new BancoOlhos()
  const bPolen = new BancoOlhos()

  // Tíbia + tarso curvado apontando para frente (-z) na borda inferior da câmera
  const pts = [
    [lado * 0.034, -0.085, 0.085],
    [lado * 0.014, -0.032, 0.036],
    [0, 0, 0],
    [-lado * 0.010, 0.014, -0.028],
    [-lado * 0.018, 0.018, -0.056],
    [-lado * 0.022, 0.011, -0.080],
    [-lado * 0.024, 0.003, -0.095],
  ]
  bPata.addTubo(pts, [0.0125, 0.0112, 0.0095, 0.0082, 0.0064, 0.0046, 0.0028], 10,
    (t) => mistCor(COR_QUITINA, COR_AMBAR, t * 0.55))

  // Duas garrinhas delicadas na ponta do tarso
  const pF = pts[6]
  for (const s of [-1, 1]) {
    bPata.addTubo([
      pF,
      [pF[0] + s * 0.004, pF[1] - 0.002, pF[2] - 0.008],
      [pF[0] + s * 0.006, pF[1] - 0.008, pF[2] - 0.014],
    ], [0.0018, 0.0012, 0.0004], 5, () => COR_QUITINA)
  }

  // Tufinhos de pelo dourado em cartões alphaTest ao longo da pata
  const rng = criarRng(lado > 0 ? 121 : 127)
  const fios = geoFios(T, pts, [0.0125, 0.0112, 0.0095, 0.0082, 0.0064, 0.0046, 0.0028], { n: 1100, comp: 0.0085, larg: 0.00042, abre: 0.75, sorte: rng, ate: 0.86, cores: [COR_PELO_B, COR_PELO_T, COR_PELO_T, mistCor(COR_PELO_B, COR_QUITINA, 0.6)] })
  for (let i = 0; i < 0; i++) {
    const f = 0.15 + (i / 8) * 0.65
    const idx = min(3, Math.floor(f * 4))
    const p = pts[idx]
    bPelo.addCartao(
      p[0] + (rng() - 0.5) * 0.006, p[1] + 0.004, p[2] + (rng() - 0.5) * 0.008,
      0.018, 0.018, 0.4 + rng() * 0.4, rng() * PI, lado * 0.4, COR_PELO_B, COR_PELO_T, 0.25, 2,
    )
  }

  // Cacho de grãos dourados de pólen agarrados à pata (escala de 0 a 1 com estado.polen!)
  for (let i = 0; i < 34; i++) {
    const a = (i / 14) * PI * 2 + rng() * 0.4
    const p = pts[3 + (i % 2)]
    const r = 0.0026 + rng() * 0.0020
    bPolen.addElipsoide(
      p[0] + cos(a) * 0.009, p[1] + sin(a) * 0.008, p[2] + (rng() - 0.5) * 0.030,
      r, r * 0.95, r,
      (_u, v) => mistCor(COR_POLEN_B, COR_POLEN_A, v), { segU: 7, segV: 5 },
    )
  }

  return {
    geoPata: bPata.construirGeo(T),
    geoPelo: fios,
    geoPolen: bPolen.construirGeo(T),
  }
}

/** 1) Olhar da abelha colado à câmera (espaço câmera, FOV 70°, near 0,02, centro totalmente livre). */
export function criarOlharAbelha(T) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'olhar-abelha'

  const tPelo = col.t(texPelo(T, 13))
  const tAsa = col.t(texAsaAbelha(T))

  const matQuit = col.m(criarMatOrganico(T, { roughness: 0.46, metalness: 0.06, ruido: 0.14, escalaR: 42, chave: 'ab-quit' }))
  const matPelo = col.m(criarMatOrganico(T, {
    side: T.DoubleSide, roughness: 0.84, luzPassa: 0.5, chave: 'ab-pelo',
  }))
  const matPolen = col.m(criarMatOrganico(T, {
    roughness: 0.72, emissive: 0xe09c18, emissiveIntensity: 0.16, luzPassa: 0.45, chave: 'ab-polen',
  }))

  // Borrão translúcido das asas nos cantos superiores (só aparece ao voar!)
  const matBorr = col.m(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    ...(tAsa ? { map: tAsa } : {}),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    roughness: 0.25,
    side: T.DoubleSide,
  }))

  // Antenas articuladas nos cantos superiores (deixando o centro aberto)
  const antenas = [-1, 1].map((lado) => {
    const { geoEsc, geoFla } = geoAntena(T, lado, 0.8)
    col.g(geoEsc); col.g(geoFla)
    const pivoEsc = new T.Group()
    pivoEsc.position.set(lado * 0.064, 0.082, -0.112)
    pivoEsc.add(malha(T, geoEsc, matQuit, `ant-esc-${lado}`, false))
    const pivoFla = new T.Group()
    pivoFla.position.set(lado * 0.0224, -0.012, -0.036)
    pivoFla.add(malha(T, geoFla, matQuit, `ant-fla-${lado}`, false))
    pivoEsc.add(pivoFla)
    grupo.add(pivoEsc)
    return { pivoEsc, pivoFla, lado }
  })

  // Patas da frente nos cantos inferiores (com pólen dourado e alcance de pouso)
  const patas = [-1, 1].map((lado) => {
    const { geoPata, geoPelo, geoPolen } = geoPataFrente(T, lado)
    col.g(geoPata); col.g(geoPelo); col.g(geoPolen)
    const pivo = new T.Group()
    pivo.position.set(lado * 0.088, -0.082, -0.105)
    pivo.add(malha(T, geoPata, matQuit, `pata-ab-${lado}`, false))
    pivo.add(malha(T, geoPelo, matPelo, `pata-pelo-${lado}`, false))
    const polenM = malha(T, geoPolen, matPolen, `pata-polen-${lado}`, false)
    polenM.visible = false
    pivo.add(polenM)
    grupo.add(pivo)
    return { pivo, polenM, lado }
  })

  // Leques suaves de borrão das asas nos cantos externos
  const borroes = [-1, 1].map((lado) => {
    const b = new BancoOlhos()
    b.addSuperficie(6, 4, (u, v) => [
      lado * (0.02 + u * 0.115),
      (v - 0.5) * 0.095 * (0.4 + 0.6 * u),
      -u * 0.028 + sin(v * PI) * 0.010,
    ], () => hexLin(0xf8f0dc), { inverter: lado < 0 })
    const g = col.g(b.construirGeo(T))
    const m = malha(T, g, matBorr, `asa-borr-${lado}`, false)
    m.position.set(lado * 0.118, 0.022, -0.135)
    grupo.add(m)
    return { m, lado }
  })

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const voa = lim(Number.isFinite(estado?.voa) ? estado.voa : 0)
    const vel = lim(Number.isFinite(estado?.vel) ? estado.vel : 0)
    const vira = lim(Number.isFinite(estado?.vira) ? estado.vira : 0, -1, 1)
    const polen = lim(Number.isFinite(estado?.polen) ? estado.polen : 0)
    const pousa = lim(Number.isFinite(estado?.pousa) ? estado.pousa : 0)

    // Antenas tateiam suavemente quando paradas e dobram um pouco para trás com a velocidade
    for (let i = 0; i < 2; i++) {
      const { pivoEsc, pivoFla, lado } = antenas[i]
      const tateia = (1 - vel * 0.6) * sin(tt * 3.1 + lado * 1.4) * 0.09
      pivoEsc.rotation.set(
        0.10 + vel * 0.24 + tateia,
        -vira * 0.18 + cos(tt * 2.4 + lado) * 0.06,
        lado * (0.06 + voa * 0.08),
      )
      pivoFla.rotation.set(
        -0.12 - vel * 0.18 + sin(tt * 4.5 + lado * 2.0) * 0.08,
        -vira * 0.14,
        0,
      )
    }

    // Patas: recolhidas em voo, esticam para frente e para baixo ao pousar; pólen cresce nas patas
    for (let i = 0; i < 2; i++) {
      const { pivo, polenM, lado } = patas[i]
      const vib = voa * sin(tt * 14.0 + lado) * 0.0025
      pivo.position.set(
        lado * mistura(0.088, 0.068, pousa) - vira * 0.010,
        mistura(-0.088, -0.068, pousa) + vib - voa * (1 - pousa) * 0.014,
        mistura(-0.102, -0.132, pousa),
      )
      pivo.rotation.set(
        mistura(0.28, -0.22, pousa) + sin(tt * 2.8 + lado) * 0.04 * (1 - voa),
        lado * mistura(0.18, 0.06, pousa) - vira * 0.12,
        -lado * 0.14,
      )
      polenM.visible = polen > 0.03
      if (polenM.visible) {
        const s = 0.25 + polen * 0.95
        polenM.scale.set(s, s, s)
      }
    }

    // Borrão das asas nos cantos só aparece em voo
    matBorr.opacity = voa * (0.28 + vel * 0.16)
    for (let i = 0; i < 2; i++) {
      const { m, lado } = borroes[i]
      m.visible = voa > 0.02
      if (m.visible) {
        const bat = sin(tt * (34 + vel * 18) + i * 0.4)
        m.rotation.set(0.12, -lado * 0.25, lado * (0.18 + bat * 0.26))
        m.scale.set(1, 0.85 + abs(bat) * 0.35, 1)
      }
    }
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar: () => col.desligar() }
}

// === CACHE PARTILHADO DA ABELHA EXTERNA (~14 cópias partilhando geometrias e materiais) ===
const cacheAbelha = criarCachePartilhado((T) => {
  const col = criarColetor()
  const rng = criarRng(151)
  const tPelo = col.t(texPelo(T, 19))
  const tAsa = col.t(texAsaAbelha(T))

  const matCorpo = col.m(criarMatOrganico(T, { roughness: 0.72, metalness: 0.02, ruido: 0.14, escalaR: 28, chave: 'ab-ext-c' }))
  const matOlho = col.m(new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.12, metalness: 0.08 }))
  const matPelo = col.m(criarMatOrganico(T, {
    map: tPelo, alphaTest: 0.36, side: T.DoubleSide, roughness: 0.86, luzPassa: 0.65, chave: 'ab-ext-pelo',
  }))
  const matAsa = col.m(criarMatOrganico(T, {
    map: tAsa, transparent: true, opacity: 0.72, depthWrite: false,
    side: T.DoubleSide, roughness: 0.22, luzPassa: 1.15, chave: 'ab-ext-asa',
  }))

  // 1) Cabeça + tórax felpudo + 6 patinhas + antenas (origem no centro do tórax, frente +z, comprimento total 0,34 m!)
  const bTorax = new BancoOlhos()
  const bPeloT = new BancoOlhos()
  const bOlhos = new BancoOlhos()

  // Tórax arredondado dourado-âmbar (z = -0,01..+0,08)
  bTorax.addElipsoide(0, 0.012, 0.032, 0.056, 0.054, 0.062,
    (_u, v) => mistCor(COR_OURO_CL, COR_AMBAR, v * 0.85), { segU: 16, segV: 12 })

  // Cabeça simpática em z = +0,115
  bTorax.addElipsoide(0, 0.002, 0.114, 0.044, 0.046, 0.038,
    (_u, v) => mistCor(COR_QUITINA_CL, COR_QUITINA, v * 0.7), { segU: 14, segV: 10 })

  // Olhos compostos grandes com reflexo branco vivo
  for (const sx of [-1, 1]) {
    bOlhos.addElipsoide(sx * 0.032, 0.012, 0.130, 0.020, 0.028, 0.018, () => COR_OLHO, { segU: 10, segV: 8, rotY: sx * 0.35 })
    bOlhos.addElipsoide(sx * 0.036, 0.022, 0.144, 0.006, 0.007, 0.004, () => COR_BRILHO, { segU: 6, segV: 4 })
    // Antenas curvadas simpáticas
    bTorax.addTubo([
      [sx * 0.014, 0.032, 0.140],
      [sx * 0.026, 0.056, 0.162],
      [sx * 0.042, 0.054, 0.188],
      [sx * 0.050, 0.038, 0.205],
    ], [0.0042, 0.0032, 0.0026, 0.0018], 6, () => COR_QUITINA)
  }
  // 6 patinhas articuladas recolhidas por baixo
  for (let p = 0; p < 3; p++) {
    const zp = 0.058 - p * 0.036
    for (const sx of [-1, 1]) {
      bTorax.addTubo([
        [sx * 0.036, -0.024, zp],
        [sx * 0.068, -0.056, zp - 0.008],
        [sx * 0.054, -0.088, zp - 0.018],
      ], [0.0065, 0.0048, 0.0032], 6, () => COR_QUITINA)
    }
  }
  // Camadas de pelo fofo no tórax (cartões alphaTest)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2 + rng() * 0.3
    const b = -0.35 + rng() * 1.15
    const r = 0.052
    bPeloT.addCartao(
      cos(a) * cos(b) * r, 0.012 + sin(b) * r, 0.032 + sin(a) * cos(b) * r * 1.05,
      0.038, 0.036, b * 0.5, a, (rng() - 0.5) * 0.5, COR_PELO_B, COR_PELO_T, 0.25, 2,
    )
  }

  // 2) Abdómen listrado (pivô na cintura [0, 0.004, -0.022], estende-se para -z até -0,165 -> 0,34 m total!)
  const bAbd = new BancoOlhos()
  const bPeloA = new BancoOlhos()
  bAbd.addSuperficie(20, 16, (u, v) => {
    const th = u * PI * 2
    const phi = v * PI
    const sp = sin(phi), cp = cos(phi)
    // v = 0 cintura (z = 0), v = 1 pontinha traseira (z = -0,152)
    const z = -0.076 + cp * 0.076
    const afil = 1.0 - 0.25 * v * v
    const rx = 0.064 * sp * afil
    const ry = 0.060 * sp * afil
    const queda = -0.014 * v * v
    return [cos(th) * rx, -0.004 + queda + sin(th) * ry, z]
  }, (_u, v) => {
    // 4 riscas nítidas alternando ouro quente e castanho-preto aveludado!
    const faixa = sin(v * PI * 7.0)
    return faixa > 0.08 ? mistCor(COR_OURO, COR_OURO_CL, 0.45) : COR_QUITINA
  })
  // Pelinho na parte dourada do abdómen
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2
    bPeloA.addCartao(cos(a) * 0.056, sin(a) * 0.052 - 0.008, -0.045 - (i % 3) * 0.028,
      0.028, 0.026, -0.4, a, 0, COR_PELO_B, COR_OURO_CL, 0.22, 2)
  }

  // 3) Asas com nervuras e contraluz (par esquerda + par direita, pivô na raiz do tórax!)
  const criarGeoAsa = (lado) => {
    const b = new BancoOlhos()
    // Asa maior da frente + asa menor de trás num único par
    b.addSuperficie(6, 4, (u, v) => [
      lado * (0.008 + u * 0.145),
      0.006 + sin(u * PI) * 0.014,
      (v - 0.5) * 0.068 * sin(Math.pow(max(0.0001, u), 0.65) * PI) + 0.012,
    ], () => hexLin(0xfffaf0), { inverter: lado < 0 })
    b.addSuperficie(5, 3, (u, v) => [
      lado * (0.006 + u * 0.095),
      0.002 + sin(u * PI) * 0.008,
      (v - 0.5) * 0.044 * sin(Math.pow(max(0.0001, u), 0.65) * PI) - 0.030,
    ], () => hexLin(0xf8f0e2), { inverter: lado < 0 })
    return col.g(b.construirGeo(T))
  }

  return {
    col,
    matCorpo, matOlho, matPelo, matAsa,
    geoTorax: col.g(bTorax.construirGeo(T)),
    geoPeloT: col.g(bPeloT.construirGeo(T)),
    geoOlhos: col.g(bOlhos.construirGeo(T)),
    geoAbd: col.g(bAbd.construirGeo(T)),
    geoPeloA: col.g(bPeloA.construirGeo(T)),
    geoAsaE: criarGeoAsa(1),
    geoAsaD: criarGeoAsa(-1),
  }
})

/** 2) Abelha inteira vista de fora (0,34 m, +z frente, geometrias e materiais partilhados). */
export function criarAbelha(T) {
  const c = cacheAbelha.adquirir(T)
  const grupo = new T.Group()
  grupo.name = 'abelha'

  const corpo = new T.Group()
  corpo.position.set(0, 0.09, 0)
  corpo.add(
    malha(T, c.geoTorax, c.matCorpo, 'abelha-torax'),
    malha(T, c.geoPeloT, c.matPelo, 'abelha-pelo', false),
    malha(T, c.geoOlhos, c.matOlho, 'abelha-olhos', false),
  )

  const abd = new T.Group()
  abd.position.set(0, 0.004, -0.022)
  abd.add(
    malha(T, c.geoAbd, c.matCorpo, 'abelha-abdomen'),
    malha(T, c.geoPeloA, c.matPelo, 'abelha-abdomen-pelo', false),
  )
  corpo.add(abd)

  const asaE = malha(T, c.geoAsaE, c.matAsa, 'abelha-asa-e', false)
  asaE.position.set(0.032, 0.052, 0.038)
  const asaD = malha(T, c.geoAsaD, c.matAsa, 'abelha-asa-d', false)
  asaD.position.set(-0.032, 0.052, 0.038)
  corpo.add(asaE, asaD)

  grupo.add(corpo)
  let desligada = false

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const voa = lim(Number.isFinite(estado?.voa) ? estado.voa : 0)
    const abana = lim(Number.isFinite(estado?.abana) ? estado.abana : 0)

    // Pairar leve em voo
    corpo.position.y = 0.09 + voa * sin(tt * 7.5) * 0.012
    corpo.rotation.x = voa * 0.08

    // Dança do abano (rápido de lado com o abdómen!)
    const danca = abana > 0.01 ? sin(tt * 34.0) * 0.42 * abana : sin(tt * 3.0) * 0.03
    abd.rotation.set(-0.06 - voa * 0.10, danca, -danca * 0.35)

    // Batida rápida de asas quando voa (repousadas inclinadas para trás quando pousada)
    if (voa > 0.02) {
      const bat = sin(tt * 46.0) * (0.45 + 0.45 * voa)
      asaE.rotation.set(0.10, -0.18, 0.18 + bat)
      asaD.rotation.set(0.10, 0.18, -0.18 - bat)
    } else {
      const tremor = abana * sin(tt * 28.0) * 0.12
      asaE.rotation.set(0.15, -0.78, 0.12 + tremor)
      asaD.rotation.set(0.15, 0.78, -0.12 - tremor)
    }
  }

  function desligar() {
    if (desligada) return
    desligada = true
    cacheAbelha.liberar()
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar }
}
