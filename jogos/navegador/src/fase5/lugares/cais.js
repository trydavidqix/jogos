// Cais de pedra (TRECHOS[0]), passadiço sobre estacas com cracas (TRECHOS[1]) e molinete (MOLINETE).
// Topo do piso exatamente em fuga(s).y, meia largura MEIA_PISO = 2,9 m, zero chão nos VAOS.
import { TRECHOS, MOLINETE, GOLPES, fuga } from '../plano.js'
import {
  MEIA_PISO, criarRng, quadroFuga, subtrechosLivres, addFaixaFuga, addCaixaFuga,
  BancoCor, hexLin, mistCor, criarQuadro, quadroEm,
  addSuperficieArco, addTuboArcoCor, addCaixaBoleada,
  foiPartido, montarGrupoTrecho,
} from './base5.js'

const { sin, cos, max, min, abs, PI } = Math

const COR_PEDRA_A = hexLin(0x88847a)
const COR_PEDRA_B = hexLin(0x6e6a62)
const COR_PEDRA_MOLH = hexLin(0x4a4d4c)
const COR_BORDA_CAIS = hexLin(0xa29c8e)
const COR_TABUA_A = hexLin(0x8a643d)
const COR_TABUA_B = hexLin(0x6e4e2e)
const COR_ESTACA = hexLin(0x4c3724)
const COR_CRACA = hexLin(0xd4cdc0)
const COR_FERRO = hexLin(0x3a3c42)
const COR_REDE = hexLin(0x7c785c)
const COR_LUZ = hexLin(0xffcb68)

/** Constrói molinete, cais de pedra e passadiço em grupos por trecho; devolve atualizador. */
export function construirCaisEPassadico(ctx) {
  const { T, grupo, colisores, luzes, m5 } = ctx
  const rng = criarRng(5202)

  const atMolinete = construirMolinete(T, grupo, colisores, m5)
  construirCaisPedra(T, grupo, luzes, m5, rng)
  const atPassadico = construirPassadico(T, grupo, luzes, m5, rng)

  return function atualizarCais(t, dt, jogo) {
    atMolinete(t, dt, jogo)
    atPassadico(dt, jogo)
  }
}

/** Molinete grande de ferro e madeira na cabeceira do cais (MOLINETE) com corrente até a água. */
function construirMolinete(T, grupo, colisores, m5) {
  const mx = MOLINETE.x, mz = MOLINETE.z
  const yBase = fuga(0).y // 2.2 m — liga a trilha da vila diretamente ao cais (s = 0 em z = 27)
  const qM = criarQuadro(mx, yBase, mz, 0, 0, 0)

  const bPedra = new BancoCor()
  const bMad = new BancoCor()
  const bFerro = new BancoCor()

  // Plataforma de pedra da cabeceira (z = 27..35, topo exatamente em y = 2.2)
  addCaixaBoleada(bPedra, criarQuadro(mx, yBase - 2.6, 31.0), 7.2, 5.2, 8.2, 0.14,
    (nx, ny) => (ny > 0.7 ? COR_BORDA_CAIS : mistCor(COR_PEDRA_MOLH, COR_PEDRA_A, ny * 0.5 + 0.5)))

  // Base de pedra oitavada + 2 cavaletes robustos de madeira e ferro do molinete
  addTuboArcoCor(bPedra, qM, [[0, 0, 0], [0, 0.42, 0]], [1.38, 1.25], 10, () => COR_PEDRA_B)
  for (const sx of [-1.05, 1.05]) {
    addCaixaBoleada(bMad, quadroEm(qM, sx, 1.05, 0), 0.34, 1.45, 0.72, 0.06, COR_ESTACA)
    addCaixaBoleada(bFerro, quadroEm(qM, sx, 1.62, 0), 0.42, 0.36, 0.42, 0.05, COR_FERRO)
  }

  // Corrente grossa de elos esticada do tambor para norte (mergulha na baía em z = 25.5!)
  const elos = 14
  for (let i = 0; i < elos; i++) {
    const t = i / (elos - 1)
    const lz = -0.35 - t * 4.4
    const ly = 1.15 * (1 - t) * (1 - t) + 0.12 - t * 1.4
    const qE = quadroEm(qM, 0.15 * sin(t * 2), ly, lz, 0, t * 0.45, (i % 2) * PI * 0.5)
    addTuboArcoCor(bFerro, qE, [[-0.14, 0, -0.18], [0.14, 0, -0.18], [0.14, 0, 0.18], [-0.14, 0, 0.18], [-0.14, 0, -0.18]], 0.055, 5, () => COR_FERRO, { fecharIni: false, fecharFim: false })
  }

  // Grupo giratório do tambor + roda raiada de 8 alavancas + engrenagem de catraca
  const bRodaMad = new BancoCor()
  const bRodaFer = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  addTuboArcoCor(bRodaMad, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.92, 0], [0, 0.92, 0]], [0.42, 0.38], 12, () => COR_TABUA_B)
  // Voltas de corrente enroladas no tambor
  for (let v = -2; v <= 2; v++) {
    const pts = []
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI * 2; pts.push([v * 0.22, cos(a) * 0.46, sin(a) * 0.46]) }
    addTuboArcoCor(bRodaFer, q0, pts, 0.055, 5, () => COR_FERRO, { fecharIni: false, fecharFim: false })
  }
  // Roda raiada + 8 barras de alavanca de madeira (para girar o molinete!)
  for (const sx of [-0.78, 0.78]) {
    const pts = []
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * PI * 2; pts.push([sx, cos(a) * 0.78, sin(a) * 0.78]) }
    addTuboArcoCor(bRodaFer, q0, pts, 0.06, 6, () => COR_FERRO, { fecharIni: false, fecharFim: false })
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * PI * 2
      addTuboArcoCor(bRodaMad, q0, [[sx, 0, 0], [sx, cos(a) * 1.24, sin(a) * 1.24]], [0.06, 0.045], 6, () => COR_TABUA_A)
    }
  }

  const rodaGrupo = new T.Group()
  rodaGrupo.name = 'molinete-tambor'
  rodaGrupo.position.set(mx, yBase + 1.55, mz)
  rodaGrupo.add(bRodaMad.finalizar(T, m5.madeira, 'molinete-roda-mad', { sombra: true, recebeSombra: true }))
  rodaGrupo.add(bRodaFer.finalizar(T, m5.ferro, 'molinete-roda-fer', { sombra: true, recebeSombra: true }))

  const gMol = montarGrupoTrecho(T, 'trecho-molinete', { pedra: bPedra, madeira: bMad, ferro: bFerro }, m5)
  gMol.add(rodaGrupo)
  grupo.add(gMol)

  colisores.push({ x: mx, z: mz, r: 1.15, y0: yBase - 0.5, y1: yBase + 2.8 })

  let ang = 0
  return function atualizarMolinete(_t, dt, jogo) {
    const girou = Boolean(jogo?.feitos?.has?.('molinete') || jogo?.modo === 'cena' || jogo?.modo === 'fuga')
    if (girou) {
      ang += (dt || 0.016) * (jogo?.modo === 'cena' ? 2.4 : 0.45)
      rodaGrupo.rotation.x = -ang
    }
  }
}

/** Cais de pedra (TRECHOS[0], s = 0..71.7): calçamento de lajes, paredão até o mar, cabeços, argolas e lampiões. */
function construirCaisPedra(T, grupo, luzes, m5, rng) {
  const tr = TRECHOS[0] // cais: 0..71.7
  const bPedra = new BancoCor()
  const bMad = new BancoCor()
  const bFerro = new BancoCor()
  const bPano = new BancoCor()
  const bLuz = new BancoCor()
  const W = MEIA_PISO + 0.35 // 3.25 m total (meia largura útil 2.9 m bem folgada!)

  // 1. Piso de lajes de pedra exatamente em fuga(s).y + paredões laterais descendo até y - 5.8 m
  addFaixaFuga(bPedra, tr.de, tr.ate, 44, 6, (s, v) => [(v * 2 - 1) * W, 0], (s, v) => {
    const borda = abs(v - 0.5) > 0.40
    return borda ? COR_BORDA_CAIS : mistCor(COR_PEDRA_B, COR_PEDRA_A, 0.35 + 0.45 * sin(s * 0.9 + v * 11))
  }, { inverter: false })

  // Paredes laterais do cais descendo fundo no mar (com inclinação leve de contraforte!)
  for (const sx of [-1, 1]) {
    addFaixaFuga(bPedra, tr.de, tr.ate, 36, 5, (s, v) => {
      const dy = -v * 5.8
      const lado = sx * (W + v * 0.55)
      return [lado, dy]
    }, (s, v) => mistCor(COR_PEDRA_A, COR_PEDRA_MOLH, min(1, v * 1.35)), { inverter: sx < 0 })
  }

  // 2. Cabeços de amarração, argolas de ferro nas paredes, lampiões e redes/caixas nas bordas externas!
  for (let s = 8; s < tr.ate - 4; s += 11.5) {
    for (const sx of [-1, 1]) {
      const qC = quadroFuga(s, sx * (W - 0.28), 0)
      // Cabeço de amarração (fora de MEIA_PISO = 2.9!)
      addTuboArcoCor(bFerro, qC, [[0, 0, 0], [0, 0.55, 0], [0, 0.72, 0]], [0.22, 0.18, 0.25], 8, () => COR_FERRO)
      // Argola grande de ferro presa na parede externa do cais
      const qA = quadroFuga(s + 3.0, sx * (W + 0.18), -0.95)
      const pts = []
      for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI * 2; pts.push([0, cos(a) * 0.28, sin(a) * 0.28]) }
      addTuboArcoCor(bFerro, qA, pts, 0.045, 5, () => COR_FERRO, { fecharIni: false, fecharFim: false })
    }
  }

  // Lampiões de cais (4 ao longo do trecho, alternando lados, fora de MEIA_PISO!)
  for (let k = 0; k < 4; k++) {
    const s = 12 + k * 17.5
    const sx = k % 2 === 0 ? -1 : 1
    const qL = quadroFuga(s, sx * (W - 0.15), 0)
    addTuboArcoCor(bMad, qL, [[0, 0, 0], [0, 3.6, 0]], [0.14, 0.09], 7, () => COR_ESTACA)
    addTuboArcoCor(bFerro, qL, [[0, 3.55, 0], [sx * 0.75, 3.55, 0]], 0.045, 5, () => COR_FERRO)
    addCaixaBoleada(bFerro, quadroEm(qL, sx * 0.68, 3.45, 0), 0.34, 0.10, 0.34, 0.02, COR_FERRO)
    addCaixaBoleada(bLuz, quadroEm(qL, sx * 0.68, 3.12, 0), 0.28, 0.42, 0.28, 0.04, COR_LUZ)
    const pL = fuga(s, sx * (W - 0.75))
    luzes.push({ x: pL.x, y: pL.y + 3.2, z: pL.z, cor: 0xffba54, forca: 2.8 })
  }

  // Redes penduradas nos postes laterais fora da pista
  for (const [s, sx] of [[28, 1], [54, -1]]) {
    const qR = quadroFuga(s, sx * (W - 0.1), 0)
    addTuboArcoCor(bMad, qR, [[0, 0, -2.1], [0, 2.1, -2.1]], 0.08, 6, () => COR_ESTACA)
    addTuboArcoCor(bMad, qR, [[0, 0, 2.1], [0, 2.1, 2.1]], 0.08, 6, () => COR_ESTACA)
    addSuperficieArco(bPano, qR, 6, 4, (u, v) => [sin(v * PI) * 0.22 * sx, 2.0 - v * 1.75 - sin(u * PI) * 0.35 * (1 - v), (u - 0.5) * 4.2],
      () => COR_REDE, { inverter: sx < 0 })
  }

  // Evita unused rng se quiser leve variação nas lajes
  void rng
  grupo.add(montarGrupoTrecho(T, 'trecho-cais', {
    pedra: bPedra, madeira: bMad, ferro: bFerro, pano: bPano, luzQuente: bLuz,
  }, m5))
}

/**
 * Passadiço de tábuas desiguais sobre estacas com cracas (TRECHOS[1], s = 71.7..124.8),
 * respeitando VAOS [97.1, 99.7] e com blocos de tábuas que caem em jogo.partidos.
 */
function construirPassadico(T, grupo, luzes, m5, rng) {
  const tr = TRECHOS[1] // passadico: 71.7..124.8
  const bMad = new BancoCor()
  const bEstaca = new BancoCor()
  const bCraca = new BancoCor()
  const bCorda = new BancoCor()
  const bLuz = new BancoCor()

  // Zonas de tábuas quebráveis (coincidem com os golpes de tentáculo no passadiço + 2 pontos extras!)
  const sQuebras = [
    ...GOLPES.filter((g) => g.s > tr.de && g.s < tr.ate).map((g) => g.s),
    88.5, 117.2,
  ]
  const pertoQuebra = (s) => sQuebras.some((sq) => abs(s - sq) < 1.35)

  for (const [a, b] of subtrechosLivres(tr.de, tr.ate)) {
    const nS = max(6, Math.ceil((b - a) / 1.5))
    // 2 longarinas pesadas correndo continuamente por baixo das tábuas (dy = -0.34)
    for (const ladoL of [-2.45, 0, 2.45]) {
      const pts = []
      for (let i = 0; i <= nS; i++) {
        const s = a + (i / nS) * (b - a)
        const f = fuga(s, ladoL)
        pts.push([f.x, f.y - 0.28, f.z])
      }
      addTuboArcoCor(bEstaca, (x, y, z) => [x, y, z], pts, 0.22, 6, () => COR_ESTACA)
    }

    // Tábuas transversais individuais desiguais, topo EXATAMENTE em fuga(s).y (dy = -0.08, alt = 0.16!)
    const passoT = 0.72
    for (let s = a + passoT * 0.5; s < b - 0.1; s += passoT) {
      if (pertoQuebra(s)) continue // preenchido pelas tábuas animadas abaixo!
      const larg = MEIA_PISO * 2 + rng.faixa(0.0, 0.36)
      const desvio = rng.faixa(-0.14, 0.14)
      const cor = rng() < 0.5 ? COR_TABUA_A : COR_TABUA_B
      addCaixaFuga(bMad, s, desvio, -0.08, larg, 0.16, passoT - 0.08, 0.025, cor)
    }

    // Estacas verticais com cracas na linha d'água + travessas em X + guarda-corpos quebrados fora de MEIA_PISO!
    for (let s = a + 2.2; s < b - 1.2; s += 5.2) {
      for (const sx of [-1, 1]) {
        const ladoE = sx * (MEIA_PISO + 0.15)
        const qE = quadroFuga(s, ladoE, 0)
        const hTopo = rng() < 0.55 ? rng.faixa(0.65, 1.35) : 0.12
        addTuboArcoCor(bEstaca, qE, [[0, -6.2, 0], [0, hTopo, 0]], [0.24, 0.19], 7,
          (t) => mistCor(COR_PEDRA_MOLH, COR_ESTACA, min(1, t * 1.4)))
        // 4 cracas calcárias agrupadas perto da superfície da água (y ~ 0 -> dy ~ -2.0 m)
        for (let k = 0; k < 4; k++) {
          const ac = (k / 4) * PI * 2 + rng.faixa(-0.3, 0.3)
          const qc = quadroEm(qE, cos(ac) * 0.21, -2.0 + rng.faixa(-0.35, 0.35), -sin(ac) * 0.21, ac, 0, -0.7)
          addTuboArcoCor(bCraca, qc, [[0, 0, 0], [0, 0.10, 0]], [0.11, 0.04], 5, () => COR_CRACA)
        }
      }
      // Travessa diagonal sob o passadiço ligando as duas estacas
      const fL = fuga(s, -(MEIA_PISO + 0.15)), fR = fuga(s, MEIA_PISO + 0.15)
      addTuboArcoCor(bEstaca, (x, y, z) => [x, y, z], [[fL.x, fL.y - 0.5, fL.z], [fR.x, fR.y - 2.2, fR.z]], 0.11, 5, () => COR_ESTACA)
    }
  }

  // 2 lampiões de madeira no passadiço
  for (const [s, sx] of [[84, 1], [111, -1]]) {
    const qL = quadroFuga(s, sx * (MEIA_PISO + 0.18), 0)
    addTuboArcoCor(bEstaca, qL, [[0, 0, 0], [0, 2.8, 0]], [0.12, 0.08], 6, () => COR_ESTACA)
    addCaixaBoleada(bLuz, quadroEm(qL, 0, 2.95, 0), 0.32, 0.42, 0.32, 0.05, COR_LUZ)
    const pL = fuga(s, sx * (MEIA_PISO + 0.18))
    luzes.push({ x: pL.x, y: pL.y + 3.0, z: pL.z, cor: 0xffba54, forca: 2.5 })
  }

  const g = montarGrupoTrecho(T, 'trecho-passadico', {
    madeira: bMad, madeiraCasco: bEstaca, ceramica: bCraca, corda: bCorda, luzQuente: bLuz,
  }, m5)

  // Conjuntos de tábuas quebráveis (topo em fuga(s).y quando inteiras; caem quando jogo.partidos inclui!)
  const quebras = []
  for (let qi = 0; qi < sQuebras.length; qi++) {
    const sq = sQuebras[qi]
    const fQ = fuga(sq, 0)
    const bQ = new BancoCor()
    for (let k = -1; k <= 1; k++) {
      addCaixaBoleada(bQ, criarQuadro(0, -0.08, k * 0.72), MEIA_PISO * 2 + 0.12, 0.16, 0.64, 0.025, k === 0 ? COR_TABUA_B : COR_TABUA_A)
    }
    const mQ = bQ.finalizar(T, m5.madeira, `passadico-tabua-${qi}`, { sombra: true, recebeSombra: true })
    if (mQ) {
      mQ.position.set(fQ.x, fQ.y, fQ.z)
      mQ.rotation.set(-fQ.inclina, fQ.rumo, 0, 'YXZ')
      g.add(mQ)
      quebras.push({ mesh: mQ, s: sq, y0: fQ.y, queda: 0 })
    }
  }

  grupo.add(g)

  return function atualizarPassadico(dt, jogo) {
    const passo = dt || 0.016
    for (let i = 0; i < quebras.length; i++) {
      const q = quebras[i]
      const part = foiPartido(jogo, q.s, -1, 2.2)
      if (!part) {
        q.queda = 0
        q.mesh.position.y = q.y0
        q.mesh.rotation.z = 0
        q.mesh.visible = true
      } else {
        q.queda = min(1, q.queda + passo * 2.2)
        q.mesh.position.y = q.y0 - q.queda * q.queda * 4.5
        q.mesh.rotation.z = q.queda * 0.85 * (i % 2 === 0 ? 1 : -1)
        q.mesh.visible = q.queda < 0.98
      }
    }
  }
}
