// Navios e destroços da Fase 5 (parte central da imagem da fuga):
// 1) escuna (127.8..168.8) — casco curvo com cavername, bordas abertas à entrada/saída, 2 mastros e velas rasgadas;
// 2) galeão encalhado (172.8..226.6) — casco alto de 2 níveis, canhoneiras, popa acesa, mastros inclinados e velas;
// 3) chata de barris (230.6..263.6) — barcaça larga partida no vão central com barris amarrados nas amuradas;
// 4) destroços (263.6..309.8) — 4 jangadas de troncos e costelas de casco partidas separadas pelos 3 vãos.
import { TRECHOS, fuga, onda } from '../plano.js'
import {
  MEIA_PISO, criarRng, quadroFuga, subtrechosLivres, addFaixaFuga, addCaixaFuga,
  BancoCor, hexLin, mistCor, quadroEm,
  addSuperficieArco, addTuboArcoCor, addCaixaBoleada,
  montarGrupoTrecho,
} from './base5.js'

const { sin, cos, max, min, abs, PI } = Math

const COR_CASCO_ESCURO = hexLin(0x3a281c)
const COR_CASCO_MED = hexLin(0x634329)
const COR_CASCO_CLARO = hexLin(0x885e3a)
const COR_CASCO_LIM = hexLin(0x364a32)
const COR_CONVES_A = hexLin(0x8d6741)
const COR_CONVES_B = hexLin(0x745333)
const COR_VELA_A = hexLin(0xe2d6bc)
const COR_VELA_B = hexLin(0xc0ae8e)
const COR_VELA_REM = hexLin(0x7c4f34)
const COR_CORDA = hexLin(0x9e8458)
const COR_BARRIL = hexLin(0x7e522d)
const COR_LUZ_NAV = hexLin(0xffcc68)
const COR_VERMELHO = hexLin(0x7a2e22)
const COR_AZUL_NAV = hexLin(0x2f4d66)

/** Constrói os 4 trechos de navios/destroços, cada um em seu próprio T.Group, e devolve atualizador suave. */
export function construirNavios(ctx) {
  const { T, grupo, luzes, m5 } = ctx
  const rng = criarRng(5101)
  const animVelas = []
  const animBalan = []

  const tEsc = TRECHOS.find((t) => t.id === 'escuna')
  const tGal = TRECHOS.find((t) => t.id === 'galeao')
  const tCha = TRECHOS.find((t) => t.id === 'chata')
  const tDes = TRECHOS.find((t) => t.id === 'destrocos')

  // 1. Escuna (127.8..168.8)
  construirNavioCurvo(T, grupo, luzes, m5, rng, {
    nome: 'trecho-escuna', s0: tEsc.de, s1: tEsc.ate,
    meiaBoca: 4.1, fundo: 4.6, bordaAlt: 1.35, faixaCor: COR_AZUL_NAV,
    mastros: [
      { s: tEsc.de + 13.5, lado: -3.55, alt: 16.5, incl: 0.08, dirVela: -1 },
      { s: tEsc.de + 29.5, lado: 3.55, alt: 15.0, incl: -0.06, dirVela: 1 },
    ],
    comPopaAcesa: false, comCanhoneiras: false, animVelas, animBalan,
  })

  // 2. Galeão encalhado (172.8..226.6)
  construirNavioCurvo(T, grupo, luzes, m5, rng, {
    nome: 'trecho-galeao', s0: tGal.de, s1: tGal.ate,
    meiaBoca: 4.9, fundo: 5.8, bordaAlt: 2.05, faixaCor: COR_VERMELHO,
    mastros: [
      { s: tGal.de + 16.0, lado: 4.15, alt: 21.5, incl: -0.14, dirVela: 1 },
      { s: tGal.de + 36.5, lado: -4.15, alt: 19.5, incl: 0.12, dirVela: -1 },
    ],
    comPopaAcesa: true, comCanhoneiras: true, animVelas, animBalan,
  })

  // 3. Chata de barris (230.6..263.6)
  construirChata(T, grupo, luzes, m5, rng, tCha.de, tCha.ate, animBalan)

  // 4. Destroços e jangadas (263.6..309.8)
  construirDestrocos(T, grupo, m5, rng, tDes.de, tDes.ate, animBalan)

  return function atualizarNavios(t) {
    // Velas rasgadas a abanar ao vento da ressaca (fora do caminho!)
    for (let i = 0; i < animVelas.length; i++) {
      const v = animVelas[i]
      v.mesh.rotation.y = v.baseY + sin(t * 1.9 + v.fase) * 0.08 + sin(t * 3.7 + v.fase) * 0.03
      v.mesh.rotation.z = v.baseZ + cos(t * 2.2 + v.fase) * 0.04
    }
    // Balanço sutil (< 1.6 cm no convés!) acompanhando onda() do plano
    for (let i = 0; i < animBalan.length; i++) {
      const b = animBalan[i]
      const w = onda(b.x, b.z, t)
      b.grupo.position.y = w * b.ampY // max 0.015 m (<= 1.5 cm!)
    }
  }
}

/** Constrói um navio curvo completo (escuna ou galeão) atravessado ao longo de fuga(s). */
function construirNavioCurvo(T, grupo, luzes, m5, rng, cfg) {
  const { nome, s0, s1, meiaBoca, fundo, bordaAlt, faixaCor, mastros, comPopaAcesa, comCanhoneiras, animVelas, animBalan } = cfg
  const bCasco = new BancoCor()
  const bConves = new BancoCor()
  const bFerro = new BancoCor()
  const bCorda = new BancoCor()
  const bLuz = new BancoCor()
  const comp = s1 - s0

  // 1. Perfil de largura do casco: estreita suavemente nas pontas mas mantém >= MEIA_PISO (2.9 m) em todo o convés!
  const bocaEm = (u) => {
    const barriga = sin(u * PI)
    return MEIA_PISO + 0.35 + (meiaBoca - MEIA_PISO - 0.35) * Math.pow(barriga, 0.55)
  }
  const elevBorda = (u) => {
    // Bordas abertas (baixas) na entrada (u~0) e saída (u~1), altas ao longo do casco!
    const abre = min(1, u * 9) * min(1, (1 - u) * 9)
    const arrufo = 0.45 * Math.pow(abs(u - 0.5) * 2, 2.2) // curva clássica de arrufo
    return (bordaAlt + arrufo) * abre
  }

  // 2. Casco externo curvo contínuo (amurada esq -> bojo -> quilha -> bojo -> amurada dir, normal PARA FORA!)
  addFaixaFuga(bCasco, s0 - 0.6, s1 + 0.6, 28, 14, (s, v, u) => {
    const W = bocaEm(u)
    const hB = elevBorda(u)
    if (v <= 0.18) {
      const k = v / 0.18
      return [-W * (1 + 0.03 * sin(k * PI)), hB * (1 - k)]
    }
    if (v >= 0.82) {
      const k = (v - 0.82) / 0.18
      return [W * (1 + 0.03 * sin(k * PI)), hB * k]
    }
    const th = ((v - 0.18) / 0.64 - 0.5) * PI // -PI/2 esquerda -> 0 quilha -> +PI/2 direita
    const lado = sin(th) * W * (1 + 0.05 * cos(th))
    const dy = -Math.pow(cos(th), 1.1) * fundo
    return [lado, dy]
  }, (s, v) => {
    const faixa = abs(v - 0.18) < 0.05 || abs(v - 0.82) < 0.05
    if (faixa) return faixaCor
    if (v > 0.32 && v < 0.68) return mistCor(COR_CASCO_ESCURO, COR_CASCO_LIM, 0.42)
    return mistCor(COR_CASCO_MED, COR_CASCO_CLARO, 0.25 + 0.35 * sin(s * 1.4))
  }, { inverter: true })

  // Forro interno das amuradas (de cada lado, acima do convés, normal para dentro!)
  for (const ladoSinal of [-1, 1]) {
    addFaixaFuga(bCasco, s0, s1, 24, 3, (s, v, u) => {
      const W = bocaEm(u) - 0.26
      const hB = elevBorda(u)
      return [ladoSinal * W, v * hB]
    }, () => COR_CASCO_MED, { inverter: ladoSinal < 0 })
    // Corrimão / borda superior (tapa o topo da amurada sem fresta!)
    addFaixaFuga(bCasco, s0, s1, 24, 2, (s, v, u) => {
      const W = bocaEm(u)
      const hB = elevBorda(u)
      const wLoc = ladoSinal > 0 ? (W - 0.28 + 0.32 * v) : (-W - 0.04 + 0.32 * v)
      return [wLoc, hB + 0.02]
    }, () => COR_CASCO_ESCURO, { inverter: false })
  }

  // 3. Convés curvo de tábuas exatamente em fuga(s).y (topo = dy 0.0!), respeitando VAOS
  for (const [a, b] of subtrechosLivres(s0, s1)) {
    addFaixaFuga(bConves, a, b, Math.ceil((b - a) / 1.4), 6, (s, v, u) => {
      const uTot = (s - s0) / comp
      const W = max(MEIA_PISO, bocaEm(uTot) - 0.22)
      const lado = (v * 2 - 1) * W
      return [lado, 0]
    }, (s, v) => {
      const t = (Math.floor(v * 10) + Math.floor(s * 0.5)) % 2 === 0
      return mistCor(t ? COR_CONVES_A : COR_CONVES_B, COR_CASCO_ESCURO, abs(v - 0.5) * 0.35)
    }, { inverter: false })
  }

  // 4. Cavername (costelas curvas internas visíveis ao longo das amuradas) + cintas externas
  const nCostelas = Math.floor(comp / 3.4)
  for (let i = 1; i < nCostelas; i++) {
    const s = s0 + (i / nCostelas) * comp
    const u = i / nCostelas
    const W = bocaEm(u)
    const hB = elevBorda(u)
    if (hB < 0.4) continue
    for (const sx of [-1, 1]) {
      addCaixaFuga(bCasco, s, sx * (W - 0.36), hB * 0.48, 0.24, hB * 0.96, 0.28, 0.04, COR_CASCO_ESCURO)
      // Canhoneiras no galeão (tampas + ponta de canhão saindo da amurada!)
      if (comCanhoneiras && i % 2 === 0 && u > 0.16 && u < 0.84) {
        addCaixaFuga(bFerro, s, sx * (W + 0.25), -0.45, 0.85, 0.28, 0.28, 0.05, COR_CASCO_ESCURO)
      }
    }
  }

  // 5. Proa (gurupés inclinado à saída lateral) e castelo de popa aceso no galeão (fora da faixa MEIA_PISO!)
  const qProa = quadroFuga(s1 + 0.2, 3.1, 1.4, false)
  addTuboArcoCor(bCasco, qProa, [[0, 0, 0], [0, 2.4, 6.2]], [0.24, 0.10], 8, () => COR_CASCO_CLARO)
  if (comPopaAcesa) {
    // Duas lanternas de popa e janelas acesas na lateral do castelo do galeão
    for (const sx of [-1, 1]) {
      const sLan = s1 - 5.2
      const W = bocaEm(0.9)
      addCaixaFuga(bCasco, sLan, sx * (W - 0.2), 2.5, 0.35, 1.4, 0.35, 0.04, COR_CASCO_ESCURO)
      addCaixaFuga(bLuz, sLan, sx * (W - 0.2), 3.4, 0.55, 0.72, 0.55, 0.08, COR_LUZ_NAV)
      const pL = fuga(sLan, sx * (W - 0.2))
      if (sx > 0) luzes.push({ x: pL.x, y: pL.y + 3.6, z: pL.z, cor: 0xffb954, forca: 3.2 })
    }
  } else {
    // Lanterna de proa da escuna
    const sLan = s0 + 7.5
    const W = bocaEm(0.2)
    addCaixaFuga(bCasco, sLan, -W + 0.25, 1.9, 0.24, 1.4, 0.24, 0.04, COR_CASCO_ESCURO)
    addCaixaFuga(bLuz, sLan, -W + 0.25, 2.75, 0.44, 0.56, 0.44, 0.06, COR_LUZ_NAV)
    const pL = fuga(sLan, -W + 0.25)
    luzes.push({ x: pL.x, y: pL.y + 2.9, z: pL.z, cor: 0xffbe5c, forca: 2.8 })
  }

  // 6. Escotilhas baixas rente às amuradas (fora de MEIA = 2.3 m!) + cabos enrolados
  for (let i = 0; i < 3; i++) {
    const s = s0 + comp * (0.24 + i * 0.26)
    const sx = i % 2 === 0 ? -1 : 1
    const W = bocaEm(0.24 + i * 0.26)
    if (W - 0.9 > MEIA_PISO) {
      addCaixaFuga(bCasco, s, sx * (W - 0.8), 0.24, 0.75, 0.48, 1.8, 0.06, COR_CASCO_ESCURO)
    }
  }

  // 7. Mastros inclinados fora da faixa de corrida, vergas altas, enxárcias (cordame) e velas rasgadas!
  const gTrecho = montarGrupoTrecho(T, nome, {
    madeiraCasco: bCasco, madeira: bConves, ferro: bFerro, corda: bCorda, luzQuente: bLuz,
  }, m5)

  for (let mi = 0; mi < mastros.length; mi++) {
    const ms = mastros[mi]
    const fM = fuga(ms.s, ms.lado)
    const qM = quadroFuga(ms.s, ms.lado, 0, false)
    const bM = new BancoCor()
    const bC = new BancoCor()
    // Mastro principal + cesto da gávea + 2 vergas cruzadas altas (altura >= 6.8 m, 100% fora do caminho!)
    addTuboArcoCor(bM, qM, [[0, -0.4, 0], [ms.incl * 4, ms.alt * 0.5, 0], [ms.incl * 9, ms.alt, 0]], [0.38, 0.28, 0.14], 9, () => COR_CASCO_MED)
    addCaixaBoleada(bM, quadroEm(qM, ms.incl * 5.2, ms.alt * 0.62, 0), 1.8, 0.35, 1.6, 0.06, COR_CASCO_ESCURO)
    for (const [hv, lv] of [[ms.alt * 0.46, 7.6], [ms.alt * 0.74, 5.8]]) {
      const ox = ms.incl * (hv / ms.alt) * 9
      addTuboArcoCor(bM, qM, [[ox, hv, -lv * 0.5], [ox, hv, lv * 0.5]], [0.11, 0.15], 7, () => COR_CASCO_CLARO)
      // Enxárcias ligando a verga à amurada do mesmo lado
      addTuboArcoCor(bC, qM, [[ox, hv, -lv * 0.35], [0, 1.1, -3.5]], 0.032, 4, () => COR_CORDA)
      addTuboArcoCor(bC, qM, [[ox, hv, lv * 0.35], [0, 1.1, 3.5]], 0.032, 4, () => COR_CORDA)
    }
    const mMastro = bM.finalizar(T, m5.madeiraCasco, `${nome}-mastro-${mi}`, { sombra: true, recebeSombra: true })
    const mCord = bC.finalizar(T, m5.corda, `${nome}-cordame-${mi}`, { sombra: false, recebeSombra: false })
    if (mMastro) gTrecho.add(mMastro)
    if (mCord) gTrecho.add(mCord)

    // Vela rasgada em panoCor (sem textura!) pendurada alta e abanando ao vento
    const bVela = new BancoCor()
    const hv = ms.alt * 0.72
    const lv = 6.2, av = ms.alt * 0.34
    addSuperficieArco(bVela, (x, y, z) => [x, y, z], 10, 7, (u, v) => {
      // Rasgos assimétricos na borda inferior (v -> 1)!
      const rasgo = 1 - 0.35 * v * Math.pow(max(0, sin(u * PI * 3.2 + mi * 1.4)), 2)
      const lz = (u - 0.5) * lv
      const ly = -v * av * rasgo
      const bojo = ms.dirVela * (sin(v * PI) * 1.15 + sin(u * PI * 2) * 0.22 * v)
      return [bojo, ly, lz]
    }, (u, v) => {
      if (u > 0.3 && u < 0.52 && v > 0.2 && v < 0.55) return COR_VELA_REM
      return mistCor(COR_VELA_A, COR_VELA_B, v * 0.55 + abs(u - 0.5) * 0.3)
    }, { inverter: ms.dirVela < 0 })

    const mVela = bVela.finalizar(T, m5.pano, `${nome}-vela-${mi}`, { sombra: true, recebeSombra: true })
    if (mVela) {
      mVela.position.set(fM.x, fM.y + hv, fM.z)
      mVela.rotation.y = fM.rumo
      gTrecho.add(mVela)
      animVelas.push({ mesh: mVela, baseY: fM.rumo, baseZ: 0, fase: rng.faixa(0, PI * 2) })
    }
  }

  const fMeio = fuga((s0 + s1) * 0.5)
  animBalan.push({ grupo: gTrecho, x: fMeio.x, z: fMeio.z, ampY: 0.014 })
  grupo.add(gTrecho)
}

/** Chata larga de carga (230.6..263.6), cortada no vão central [245.1, 247.7], cheia de barris nas bordas. */
function construirChata(T, grupo, luzes, m5, rng, s0, s1, animBalan) {
  const bCasco = new BancoCor()
  const bConves = new BancoCor()
  const bFerro = new BancoCor()
  const bLuz = new BancoCor()
  const W = 4.25 // larga, com barris fora de MEIA_PISO = 2.9!

  for (const [a, b] of subtrechosLivres(s0, s1)) {
    const nS = Math.max(8, Math.ceil((b - a) / 1.4))
    // Convés plano exatamente em fuga(s).y
    addFaixaFuga(bConves, a, b, nS, 5, (s, v) => [(v * 2 - 1) * W, 0], (s, v) =>
      mistCor(COR_CONVES_B, COR_CONVES_A, 0.3 + 0.5 * ((Math.floor(v * 8) + Math.floor(s)) % 2)), { inverter: false })
    // Casco chato contínuo com borda e fundo boleado até -3.1 m (normal para fora!)
    addFaixaFuga(bCasco, a, b, nS, 10, (s, v) => {
      if (v <= 0.16) return [-(W + 0.22), 0.55 * (1 - v / 0.16)]
      if (v >= 0.84) return [W + 0.22, 0.55 * ((v - 0.84) / 0.16)]
      const th = ((v - 0.16) / 0.68 - 0.5) * PI
      const lado = sin(th) * (W + 0.22)
      const dy = -Math.pow(cos(th), 0.72) * 3.1
      return [lado, dy]
    }, (s, v) => (v > 0.25 && v < 0.75 ? COR_CASCO_ESCURO : COR_CASCO_MED), { inverter: true })

    // Barris amarrados nas amuradas (lado = ±3.55 m, fora da faixa MEIA_PISO = 2.9!)
    for (let s = a + 2.2; s < b - 1.8; s += 3.6) {
      for (const sx of [-1, 1]) {
        if (rng() < 0.22) continue
        const qB = quadroFuga(s, sx * 3.55, 0)
        addTuboArcoCor(bCasco, qB, [[0, 0, 0], [0, 0.55, 0], [0, 1.15, 0]], [0.42, 0.52, 0.42], 10, () => COR_BARRIL)
        // 2 aros de ferro no barril
        addTuboArcoCor(bFerro, qB, [[0, 0.22, 0], [0, 0.30, 0]], 0.49, 10, () => COR_CASCO_ESCURO)
        addTuboArcoCor(bFerro, qB, [[0, 0.84, 0], [0, 0.92, 0]], 0.49, 10, () => COR_CASCO_ESCURO)
      }
    }
  }

  // Poste com lampião na proa da chata
  const sL = s0 + 4.5
  addCaixaFuga(bCasco, sL, -3.65, 1.25, 0.20, 2.5, 0.20, 0.03, COR_CASCO_ESCURO)
  addCaixaFuga(bLuz, sL, -3.65, 2.65, 0.42, 0.52, 0.42, 0.06, COR_LUZ_NAV)
  const pL = fuga(sL, -3.65)
  luzes.push({ x: pL.x, y: pL.y + 2.8, z: pL.z, cor: 0xffba54, forca: 2.6 })

  const g = montarGrupoTrecho(T, 'trecho-chata', {
    madeiraCasco: bCasco, madeira: bConves, ferro: bFerro, luzQuente: bLuz,
  }, m5)
  const fMeio = fuga((s0 + s1) * 0.5)
  animBalan.push({ grupo: g, x: fMeio.x, z: fMeio.z, ampY: 0.016 })
  grupo.add(g)
}

/** 4 ilhotas de jangadas de troncos e costelas de casco partidas (263.6..309.8), livres nos 3 vãos. */
function construirDestrocos(T, grupo, m5, rng, s0, s1, animBalan) {
  const bCasco = new BancoCor()
  const bConves = new BancoCor()
  const bCorda = new BancoCor()
  const segs = subtrechosLivres(s0, s1)

  for (let si = 0; si < segs.length; si++) {
    const [a, b] = segs[si]
    const nS = Math.max(5, Math.ceil((b - a) / 1.3))
    const ehCasco = si % 2 === 1 // alterna jangada de troncos e pedaço de casco partido!

    // Piso caminhável exatamente em fuga(s).y, meia largura MEIA_PISO = 2.9 m
    addFaixaFuga(bConves, a, b, nS, 6, (s, v) => [(v * 2 - 1) * MEIA_PISO, 0], (s, v) =>
      mistCor(COR_CONVES_B, COR_CASCO_CLARO, 0.2 + 0.5 * sin(v * 22 + s * 0.6)), { inverter: false })

    if (ehCasco) {
      // Pedaço de casco tombado emergindo de um lado + costelas partidas apontando para o céu
      addFaixaFuga(bCasco, a, b, nS, 8, (s, v) => {
        const th = (v - 0.5) * PI
        const lado = sin(th) * (MEIA_PISO + 0.45)
        const dy = -Math.pow(cos(th), 0.9) * 2.8 - 0.06
        return [lado, dy]
      }, () => COR_CASCO_ESCURO, { inverter: true })
      const sx = si === 1 ? -1 : 1
      for (let s = a + 1.4; s < b - 1.0; s += 2.1) {
        const qC = quadroFuga(s, sx * (MEIA_PISO + 0.25), -0.3)
        const hCost = rng.faixa(1.4, 2.8)
        addTuboArcoCor(bCasco, qC, [[0, 0, 0], [-sx * 0.35, hCost * 0.55, 0], [-sx * 0.15, hCost, 0]], [0.18, 0.14, 0.08], 6, () => COR_CASCO_MED)
      }
    } else {
      // Jangada de 6 troncos grossos amarrados por baixo das tábuas + barris flutuadores nas bordas
      for (let t = 0; t < 6; t++) {
        const ladoT = -MEIA_PISO + 0.3 + (t / 5) * (MEIA_PISO * 2 - 0.6)
        const pts = []
        for (let k = 0; k <= nS; k++) {
          const s = a + (k / nS) * (b - a)
          const f = fuga(s, ladoT)
          pts.push([f.x, f.y - 0.32, f.z])
        }
        addTuboArcoCor(bCasco, (x, y, z) => [x, y, z], pts, 0.28, 7, () => (t % 2 === 0 ? COR_CASCO_MED : COR_CASCO_ESCURO))
      }
      // Amarras transversais de corda grossa sob as tábuas
      for (let s = a + 1.8; s < b - 1.2; s += 3.2) {
        addCaixaFuga(bCorda, s, 0, -0.06, MEIA_PISO * 2 + 0.3, 0.10, 0.18, 0.02, COR_CORDA)
      }
    }
  }

  const g = montarGrupoTrecho(T, 'trecho-destrocos', {
    madeiraCasco: bCasco, madeira: bConves, corda: bCorda,
  }, m5)
  const fMeio = fuga((s0 + s1) * 0.5)
  animBalan.push({ grupo: g, x: fMeio.x, z: fMeio.z, ampY: 0.018 })
  grupo.add(g)
}
