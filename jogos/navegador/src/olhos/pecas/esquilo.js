// Peças do esquilo para "Olhos de bicho" (O Segredo das Oito Ilhas):
// 1) criarOlharEsquilo(T): colado à câmera (espaço câmera, FOV 70°, perto 0,02, centro livre):
//    focinho discreto e bigodes em baixo ao centro, duas patinhas ruivas com pelo em camadas
//    (cartões alphaTest), 4 dedos finos articulados com juntas e unhas, e bolota levada perto do queixo!
//    estado: { corre 0..1, fase, sobe 0..1, leva 0..1, cava 0..1 }.
// 2) criarBolota(T): bolota de 0,16 m com chapéu de escamas e cabinho, geometria partilhada.
// 3) criarGaio(T): gaio-azul original (0,55 m, +z frente) com penas em camadas e crista expressiva.
//    estado: { olha 0..1, rumo, voa 0..1 }.
import { geoFios } from './fios.js'
import {
  BancoOlhos, criarRng, hexLin, mistCor, lim, mistura,
  texPelo, texPena, criarMatOrganico, malha, criarColetor, criarCachePartilhado,
} from './base.js'

const { sin, cos, PI } = Math

const COR_RUIVO_E = hexLin(0x7c3614)
const COR_RUIVO_M = hexLin(0xc45c24)
const COR_RUIVO_C = hexLin(0xe68846)
const COR_CREME = hexLin(0xf0dfc2)
const COR_FOCINHO = hexLin(0x4a2a24)
const COR_PALMA = hexLin(0xc88a76)
const COR_UNHA = hexLin(0x2a1f18)
const COR_BIGODE = hexLin(0xe8dcc4)

const COR_BOLOTA_B = hexLin(0x6e3a18)
const COR_BOLOTA_C = hexLin(0xb86d30)
const COR_CHAPEU_B = hexLin(0x4a3320)
const COR_CHAPEU_C = hexLin(0x7a593a)

const COR_GAIO_AZ = hexLin(0x2d68b8)
const COR_GAIO_CL = hexLin(0x6ea8e6)
const COR_GAIO_ESC = hexLin(0x1b2638)
const COR_GAIO_CR = hexLin(0xebe4d6)
const COR_GAIO_BICO = hexLin(0x22262e)
const COR_BRILHO = hexLin(0xffffff)

/** Constrói geometria partilhada da bolota (0,16 m de altura, base em y = 0, chapéu com escamas). */
function construirGeoBolota(T) {
  const bNoz = new BancoOlhos()
  const bChap = new BancoOlhos()
  const rng = criarRng(401)

  // Corpo liso-aveludado da bolota com pontinha delicada em baixo/topo (altura útil 0,13 m)
  bNoz.addSuperficie(18, 14, (u, v) => {
    const th = u * PI * 2
    const phi = v * PI
    const sp = sin(phi), cp = cos(phi)
    // v = 0 topo sob o chapéu (y = 0,135), v = 1 pontinha em y = 0,004
    const afil = v > 0.65 ? 1 - (v - 0.65) * 0.55 : 1
    const r = 0.056 * sp * afil
    const y = 0.072 + cp * 0.068
    return [cos(th) * r, y, -sin(th) * r]
  }, (_u, v) => mistCor(COR_BOLOTA_B, COR_BOLOTA_C, lim(0.25 + 0.65 * sin(v * PI))))

  // Chapéu de escamas (boina rugosa com 28 escaminhas sobrepostas + cabinho!)
  bChap.addSuperficie(18, 8, (u, v) => {
    const th = u * PI * 2
    const phi = v * PI * 0.48
    const sp = sin(phi), cp = cos(phi)
    const r = 0.064 * sp * (1 + 0.04 * sin(th * 9 + v * 12))
    const y = 0.098 + cp * 0.044
    return [cos(th) * r, y, -sin(th) * r]
  }, (_u, v) => mistCor(COR_CHAPEU_B, COR_CHAPEU_C, v * 0.8))

  for (let anel = 0; anel < 3; anel++) {
    const nEsc = 11 - anel * 2
    const yA = 0.104 + anel * 0.013
    const rA = 0.061 - anel * 0.012
    for (let i = 0; i < nEsc; i++) {
      const a = (i / nEsc) * PI * 2 + anel * 0.35
      bChap.addElipsoide(
        cos(a) * rA, yA, sin(a) * rA,
        0.011, 0.009, 0.008,
        () => mistCor(COR_CHAPEU_B, COR_CHAPEU_C, 0.3 + rng() * 0.5),
        { segU: 6, segV: 4, rotY: -a },
      )
    }
  }
  bChap.addTubo([[0, 0.138, 0], [0.006, 0.155, 0.004], [0.014, 0.164, 0.008]], [0.009, 0.007, 0.005], 6, () => COR_CHAPEU_B)

  return { geoNoz: bNoz.construirGeo(T), geoChap: bChap.construirGeo(T) }
}

const cacheBolota = criarCachePartilhado((T) => {
  const col = criarColetor()
  const { geoNoz, geoChap } = construirGeoBolota(T)
  const matNoz = col.m(criarMatOrganico(T, { roughness: 0.34, metalness: 0.02, ruido: 0.10, escalaR: 30, chave: 'esq-bol-n' }))
  const matChap = col.m(criarMatOrganico(T, { roughness: 0.86, ruido: 0.20, escalaR: 45, chave: 'esq-bol-c' }))
  return { col, geoNoz: col.g(geoNoz), geoChap: col.g(geoChap), matNoz, matChap }
})

/** 2) Bolota de 0,16 m com chapéu de escamas (geometria e materiais partilhados). */
export function criarBolota(T) {
  const c = cacheBolota.adquirir(T)
  const grupo = new T.Group()
  grupo.name = 'bolota'
  grupo.add(
    malha(T, c.geoNoz, c.matNoz, 'bolota-noz'),
    malha(T, c.geoChap, c.matChap, 'bolota-chapeu'),
  )
  let desligada = false
  return {
    grupo,
    atualizar() {},
    desligar() {
      if (desligada) return
      desligada = true
      cacheBolota.liberar()
    },
  }
}

/** Constrói patinha da frente do esquilo (antebraço peludo, palma, 4 dedos articulados com juntas e unhas). */
function geoPatinhaEsquilo(T, lado) {
  const bPata = new BancoOlhos()
  const bPelo = new BancoOlhos()
  const rng = criarRng(lado > 0 ? 421 : 431)

  // Antebraço ruivo + dorso da mão apontando para frente (-z câmera)
  bPata.addTubo([
    [lado * 0.03, -0.050, 0.095],
    [lado * 0.016, -0.024, 0.045],
    [lado * 0.008, -0.010, 0.012],
    [0, 0, -0.014],
    [0, -0.002, -0.036],
  ], [[0.024, 0.022], [0.022, 0.020], [0.019, 0.017], [0.017, 0.013], [0.016, 0.010]], 12,
    (t, g) => mistCor(sin(g) < -0.2 ? COR_CREME : COR_RUIVO_E, COR_RUIVO_C, lim(t * 0.85 + 0.15)))

  // Almofadinha rosada da palma por baixo
  bPata.addElipsoide(0, -0.010, -0.028, 0.013, 0.006, 0.014, () => COR_PALMA, { segU: 8, segV: 5 })

  // 4 dedos finos com 2 falanges + junta + unha escura curvada!
  const xDedos = [-0.0135, -0.0045, 0.0045, 0.0135]
  const compDedos = [0.024, 0.030, 0.028, 0.022]
  for (let d = 0; d < 4; d++) {
    const xd = xDedos[d] * (lado > 0 ? 1 : -1)
    const cD = compDedos[d]
    const ab = (d - 1.5) * 0.0045 * (lado > 0 ? 1 : -1)
    // Falange basal -> junta -> ponta curvada para baixo
    bPata.addTubo([
      [xd, -0.002, -0.034],
      [xd + ab * 0.5, 0.001, -0.034 - cD * 0.55],
      [xd + ab, -0.005, -0.034 - cD],
    ], [0.0042, 0.0036, 0.0030], 8, (t) => mistCor(COR_RUIVO_M, COR_PALMA, t * 0.45))
    // Juntinha discreta
    bPata.addElipsoide(xd + ab * 0.5, 0.001, -0.034 - cD * 0.55, 0.0040, 0.0036, 0.0042, () => COR_RUIVO_C, { segU: 6, segV: 4 })
    // Unha curvada na ponta do dedo
    bPata.addTubo([
      [xd + ab, -0.004, -0.034 - cD],
      [xd + ab * 1.1, -0.008, -0.034 - cD - 0.006],
      [xd + ab * 1.15, -0.014, -0.034 - cD - 0.010],
    ], [0.0022, 0.0015, 0.0004], 5, () => COR_UNHA)
  }

  const cotovelo = [[lado * 0.03, -0.050, 0.095], [lado * 0.016, -0.024, 0.045], [lado * 0.008, -0.010, 0.012], [0, 0, -0.014], [0, -0.002, -0.036]], raios = [0.024, 0.021, 0.018, 0.0155, 0.0135]
  const fios = geoFios(T, cotovelo, raios, { n: 3400, comp: 0.013, larg: 0.00055, abre: 0.30, sorte: rng, ate: 0.97, cores: [COR_RUIVO_E, COR_RUIVO_M, COR_RUIVO_C, COR_RUIVO_C, mistCor(COR_RUIVO_C, COR_CREME, 0.35)] })
  if (bPelo) return { geoPata: bPata.construirGeo(T), geoPelo: fios }

  // Camadas de cartões de pelo ruivo no antebraço e punho (visual de filme de animação de perto!)
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI * 2 + rng() * 0.3
    const zP = -0.022 + (i % 5) * 0.016
    bPelo.addCartao(
      cos(a) * 0.017 + lado * 0.005, sin(a) * 0.015 - 0.006, zP,
      0.024, 0.026, -0.55 + rng() * 0.3, a, (rng() - 0.5) * 0.4,
      COR_RUIVO_E, i % 3 === 0 ? COR_CREME : COR_RUIVO_C, 0.25, 2,
    )
  }

  return { geoPata: bPata.construirGeo(T), geoPelo: bPelo.construirGeo(T) }
}

/** 1) Olhar do esquilo colado à câmera (focinho + bigodes em baixo ao centro, 2 patinhas ruivas + bolota). */
export function criarOlharEsquilo(T) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'olhar-esquilo'

  const tPelo = col.t(texPelo(T, 31))
  const matPele = col.m(criarMatOrganico(T, { roughness: 0.78, ruido: 0.14, escalaR: 50, chave: 'esq-pele' }))
  const matPelo = col.m(criarMatOrganico(T, {
    side: T.DoubleSide, roughness: 0.86, luzPassa: 0.4, chave: 'esq-pelo',
  }))
  const matBig = col.m(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.5, transparent: true, opacity: 0.65,
  }))

  // Focinho discreto e bigodes em baixo ao centro (margem inferior, NUNCA tapa o centro!)
  const bFoc = new BancoOlhos()
  const bFocPelo = new BancoOlhos()
  const bBig = new BancoOlhos()
  // Pontinha macia do focinho + bochechas peludas baixas
  bFoc.addElipsoide(0, -0.002, -0.004, 0.018, 0.011, 0.014, (_u, v) => mistCor(COR_RUIVO_C, COR_CREME, v * 0.5), { segU: 12, segV: 8 })
  bFoc.addElipsoide(0, 0.004, -0.015, 0.0085, 0.0062, 0.006, () => COR_FOCINHO, { segU: 10, segV: 6 })
  for (let i = 0; i < 0; i++) {
    const a = -0.9 + (i / 7) * 1.8
    bFocPelo.addCartao(sin(a) * 0.016, -0.003, -0.004 - cos(a) * 0.008, 0.020, 0.018, -0.3, a, 0, COR_RUIVO_M, COR_CREME, 0.2, 2)
  }
  // 6 bigodes delicados curvando para fora nas margens inferiores
  for (const lado of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      bBig.addTubo([
        [lado * 0.012, -0.001 - k * 0.003, -0.010],
        [lado * 0.036, -0.002 - k * 0.005, -0.012],
        [lado * 0.062, -0.008 - k * 0.007, -0.008],
      ], [0.0007, 0.0004, 0.00015], 4, () => COR_BIGODE)
    }
  }
  const focinho = new T.Group()
  focinho.position.set(0, -0.078, -0.095)
  focinho.add(
    malha(T, col.g(bFoc.construirGeo(T)), matPele, 'esq-focinho', false),
    malha(T, col.g(geoFios(T, [[0, -0.012, 0.022], [0, -0.004, 0.004], [0, 0.0, -0.010]], [0.022, 0.0175, 0.0085], { n: 1500, comp: 0.0075, larg: 0.00045, abre: 0.35, sorte: criarRng(77), cores: [COR_RUIVO_M, COR_RUIVO_C, COR_RUIVO_C, mistCor(COR_RUIVO_C, COR_CREME, 0.6)] })), matPelo, 'esq-focinho-pelo', false),
    malha(T, col.g(bBig.construirGeo(T)), matBig, 'esq-bigodes', false),
  )
  grupo.add(focinho)

  // Duas patinhas articuladas da frente
  const patas = [-1, 1].map((lado) => {
    const { geoPata, geoPelo } = geoPatinhaEsquilo(T, lado)
    col.g(geoPata); col.g(geoPelo)
    const p = new T.Group()
    p.position.set(lado * 0.088, -0.084, -0.135)
    p.add(
      malha(T, geoPata, matPele, `esq-pata-${lado}`, false),
      malha(T, geoPelo, matPelo, `esq-pata-pelo-${lado}`, false),
    )
    grupo.add(p)
    return { p, lado }
  })

  // Bolota segurada pelas duas patinhas perto do queixo quando leva > 0!
  const bolota = criarBolota(T)
  bolota.grupo.scale.setScalar(0.32)
  bolota.grupo.position.set(0, -0.072, -0.145)
  bolota.grupo.visible = false
  grupo.add(bolota.grupo)

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const corre = lim(Number.isFinite(estado?.corre) ? estado.corre : 0)
    const fase = Number.isFinite(estado?.fase) ? estado.fase : tt * 6.0
    const sobe = lim(Number.isFinite(estado?.sobe) ? estado.sobe : 0)
    const leva = lim(Number.isFinite(estado?.leva) ? estado.leva : 0)
    const cava = lim(Number.isFinite(estado?.cava) ? estado.cava : 0)

    // Focinho fareja de leve
    focinho.position.set(0, -0.0885 + sin(tt * 5.2) * 0.0014 + corre * sin(fase * 2) * 0.002, -0.095)
    focinho.rotation.x = sin(tt * 4.5) * 0.04

    // Patas combinam corrida a galope, escalada agarrando casca, segurar bolota ou cavar
    for (let i = 0; i < 2; i++) {
      const { p, lado } = patas[i]
      // Galope: patas alternam com leve defasagem (como esquilo saltando!)
      const gal = sin(fase + (lado > 0 ? 0.55 : 0))
      const cav = sin(tt * 18.0 + (lado > 0 ? PI : 0))
      const sob = sin(fase * 1.2 + (lado > 0 ? PI : 0))

      const baseX = lado * mistura(0.088, 0.036, leva)
      const baseY = mistura(-0.088, -0.056, leva)
      const baseZ = mistura(-0.125, -0.135, leva)

      const dx = lado * sobe * 0.016 * (1 - leva)
      const dy = (1 - leva) * (corre * gal * 0.022 + sobe * (0.045 + sob * 0.024) + cava * (0.010 + cav * 0.024))
      const dz = (1 - leva) * (-corre * cos(fase + (lado > 0 ? 0.55 : 0)) * 0.022 - sobe * 0.026 - cava * cos(tt * 18 + (lado > 0 ? PI : 0)) * 0.024)

      p.position.set(baseX + dx, baseY + dy, baseZ + dz)
      p.rotation.set(
        mistura(0.18, 0.42, leva) + (1 - leva) * (sobe * 0.72 + corre * gal * 0.35 - cava * cav * 0.65),
        -lado * mistura(0.16, 0.52, leva),
        lado * (mistura(0.12, -0.35, leva) - sobe * 0.25),
      )
    }

    bolota.grupo.visible = leva > 0.03
    if (bolota.grupo.visible) {
      const s = 0.32 * (0.4 + 0.6 * leva)
      bolota.grupo.scale.set(s, s, s)
      bolota.grupo.position.set(0, -0.074 + sin(tt * 3.5) * 0.002 + corre * sin(fase * 2) * 0.004, -0.145)
      bolota.grupo.rotation.set(0.35, sin(tt * 1.4) * 0.15, 0)
    }
  }

  function desligar() {
    bolota.desligar()
    col.desligar()
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar }
}

/** 3) Gaio-azul original (0,55 m, +z frente) com penas em camadas e crista expressiva. */
export function criarGaio(T) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'gaio-azul'
  const rng = criarRng(467)

  const tPena = col.t(texPena(T, 47))
  const matCorpo = col.m(criarMatOrganico(T, { roughness: 0.72, ruido: 0.12, escalaR: 26, chave: 'gaio-c' }))
  const matPena = col.m(criarMatOrganico(T, {
    map: tPena, alphaTest: 0.36, side: T.DoubleSide, roughness: 0.74, luzPassa: 0.65, chave: 'gaio-p',
  }))
  const matOlho = col.m(new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.10, metalness: 0.08 }))

  // Corpo aerodinâmico de pássaro (comprimento total ~0,55 m com bico e cauda!)
  const bCorpo = new BancoOlhos()
  const bPlum = new BancoOlhos()
  bCorpo.addSuperficie(18, 14, (u, v) => {
    const th = u * PI * 2, phi = v * PI
    const sp = sin(phi), cp = cos(phi)
    const rx = 0.072 * sp * (1 - 0.18 * v)
    const ry = 0.078 * sp
    const z = cp * 0.145
    return [cos(th) * rx, 0.175 + sin(th) * ry, z]
  }, (u, v) => {
    // Costas azul-cobalto, peito creme-quente com colar escuro marcante!
    const s = sin(u * PI * 2)
    if (s < -0.15) return v > 0.20 && v < 0.36 ? COR_GAIO_ESC : COR_GAIO_CR
    return mistCor(COR_GAIO_AZ, COR_GAIO_CL, lim(0.2 + 0.6 * (1 - v)))
  })
  // Penas sobrepostas nas costas
  for (let i = 0; i < 14; i++) {
    const f = (i % 5) / 4
    const sx = ((i % 3) - 1) * 0.036
    bPlum.addCartao(sx, 0.242 - f * 0.018, 0.06 - f * 0.16, 0.052, 0.072, -1.28, sx * 2.5, 0, COR_GAIO_AZ, COR_GAIO_CL, 0.18, 2)
  }

  // Cauda longa em leque de penas barradas (z = -0,13..-0,32)
  const bCauda = new BancoOlhos()
  for (let i = 0; i < 7; i++) {
    const f = (i - 3) / 3
    bCauda.addCartao(f * 0.032, 0.168, -0.125, 0.048, 0.205, -1.48, f * 0.24, 0,
      i % 2 === 0 ? COR_GAIO_AZ : COR_GAIO_ESC, COR_GAIO_CR, 0.10, 3)
  }

  // Pés delicados pousados em y = 0
  const bPes = new BancoOlhos()
  for (const sx of [-1, 1]) {
    bPes.addTubo([[sx * 0.034, 0.105, -0.01], [sx * 0.036, 0.045, -0.02], [sx * 0.036, 0.008, 0.005]], [0.008, 0.006, 0.005], 6, () => COR_GAIO_BICO)
    for (const ang of [-0.4, 0, 0.4]) {
      bPes.addTubo([[sx * 0.036, 0.008, 0.005], [sx * 0.036 + sin(ang) * 0.032, 0.005, 0.005 + cos(ang) * 0.038]], [0.0045, 0.0025], 5, () => COR_GAIO_BICO)
    }
    bPes.addTubo([[sx * 0.036, 0.008, 0.005], [sx * 0.036, 0.005, -0.028]], [0.0045, 0.0025], 5, () => COR_GAIO_BICO)
  }

  // Cabeça articulada com crista azul em camadas, bico e olhos expressivos!
  const bCab = new BancoOlhos()
  const bCrista = new BancoOlhos()
  const bOlhos = new BancoOlhos()
  bCab.addElipsoide(0, 0.032, 0.015, 0.048, 0.048, 0.056,
    (u, v) => (sin(u * PI * 2) < -0.25 ? COR_GAIO_CR : mistCor(COR_GAIO_AZ, COR_GAIO_CL, 1 - v * 0.6)), { segU: 14, segV: 10 })
  // Colarinho escuro na nuca/garganta + bico pontudo elegante
  bCab.addTubo([[0, 0.026, 0.064], [0, 0.024, 0.102], [0, 0.018, 0.132]], [[0.016, 0.015], [0.010, 0.010], [0.002, 0.002]], 8, () => COR_GAIO_BICO)
  // Crista azul icônica de 6 penas erguidas no topo da cabeça
  for (let i = 0; i < 6; i++) {
    const f = i / 5
    bCrista.addCartao((rng() - 0.5) * 0.016, 0.072 - f * 0.012, 0.018 - f * 0.038,
      0.032, 0.058 + (1 - f) * 0.016, -0.62 - f * 0.35, 0, (rng() - 0.5) * 0.16, COR_GAIO_AZ, COR_GAIO_CL, 0.22, 2)
  }
  for (const sx of [-1, 1]) {
    bOlhos.addElipsoide(sx * 0.038, 0.040, 0.042, 0.012, 0.013, 0.010, () => COR_GAIO_ESC, { segU: 8, segV: 6 })
    bOlhos.addElipsoide(sx * 0.041, 0.044, 0.050, 0.004, 0.004, 0.003, () => COR_BRILHO, { segU: 6, segV: 4 })
  }

  // Asas barradas azul/branco em camadas (esquerda + direita com pivô no ombro!)
  const criarGeoAsa = (lado) => {
    const b = new BancoOlhos()
    // 2 camadas de penas (coberteiras + primárias)
    for (let i = 0; i < 6; i++) {
      const f = i / 5
      b.addCartao(lado * (0.02 + f * 0.16), 0.005, 0.025 - f * 0.075,
        0.052, 0.165 + f * 0.04, -1.52, lado * (0.35 + f * 0.45), -lado * 0.15,
        i % 2 === 0 ? COR_GAIO_AZ : COR_GAIO_ESC, COR_GAIO_CR, 0.12, 3)
    }
    return col.g(b.construirGeo(T))
  }

  const tronco = new T.Group()
  tronco.add(
    malha(T, col.g(bCorpo.construirGeo(T)), matCorpo, 'gaio-corpo'),
    malha(T, col.g(bPlum.construirGeo(T)), matPena, 'gaio-plumagem', false),
  )
  const cauda = malha(T, col.g(bCauda.construirGeo(T)), matPena, 'gaio-cauda')
  const pes = malha(T, col.g(bPes.construirGeo(T)), matCorpo, 'gaio-pes')
  tronco.add(cauda, pes)

  const cabeca = new T.Group()
  cabeca.position.set(0, 0.228, 0.118)
  cabeca.add(
    malha(T, col.g(bCab.construirGeo(T)), matCorpo, 'gaio-cabeca'),
    malha(T, col.g(bCrista.construirGeo(T)), matPena, 'gaio-crista', false),
    malha(T, col.g(bOlhos.construirGeo(T)), matOlho, 'gaio-olhos', false),
  )
  tronco.add(cabeca)

  const asaE = malha(T, criarGeoAsa(1), matPena, 'gaio-asa-e')
  asaE.position.set(0.062, 0.205, 0.045)
  const asaD = malha(T, criarGeoAsa(-1), matPena, 'gaio-asa-d')
  asaD.position.set(-0.062, 0.205, 0.045)
  tronco.add(asaE, asaD)
  grupo.add(tronco)

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const olha = lim(Number.isFinite(estado?.olha) ? estado.olha : 0.5)
    const rumo = Number.isFinite(estado?.rumo) ? estado.rumo : 0
    const voa = lim(Number.isFinite(estado?.voa) ? estado.voa : 0)

    // Cabeça: olha = 0 (distraído, bico baixo no peito) -> olha = 1 (alerta, erguida!)
    cabeca.position.set(0, mistura(0.205, 0.242, olha), mistura(0.125, 0.112, olha))
    cabeca.rotation.set(mistura(0.68, -0.14, olha) + sin(tt * 2.4) * 0.04 * (1 - voa), rumo, 0)

    // Corpo e asas em voo vs pousado
    tronco.position.y = voa * (0.06 + sin(tt * 9.0) * 0.022)
    tronco.rotation.x = voa * 0.16
    pes.scale.set(1, 1 - voa * 0.55, 1)
    cauda.rotation.x = sin(tt * 2.8) * 0.05 + voa * 0.18

    if (voa > 0.02) {
      const bat = sin(tt * 15.0) * 0.72 * voa
      asaE.rotation.set(0.12, -0.15, bat)
      asaD.rotation.set(0.12, 0.15, -bat)
    } else {
      // Asas dobradas rentes ao corpo quando pousado
      asaE.rotation.set(-0.18, -1.22, -0.18)
      asaD.rotation.set(-0.18, 1.22, 0.18)
    }
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar: () => col.desligar() }
}
