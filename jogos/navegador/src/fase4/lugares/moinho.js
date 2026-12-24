// Alto do Moinho (MOINHO, PORTA_SUL, PORTA_NORTE):
// torre redonda de pedra e cal gasta com barriga e remendos, janelinhas acesas, porta sul e porta norte móvel,
// varanda circular de madeira, chapéu de ripas, 4 pás de treliça com pano remendado (jogo.pas),
// e entorno: sacos, carroça partida, mó velha, muro baixo de pedra e varal.
import { MOINHO, distTrilha } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  BancoCor, BancoMalhas, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  addTabua, addTubo, addCilindroOrg,
  criarMatCal, criarMatMadeiraCor, criarMatPanoCor, criarMatFerro, brilhoVivo,
} from './base4.js'

const { sin, cos, atan2, min, PI } = Math

const COR_CAL = hexLin(0xe8dec8)
const COR_CAL_GASTA = hexLin(0xc4b598)
const COR_PEDRA_MOI = hexLin(0x968c7c)
const COR_MUSGO_MOI = hexLin(0x5e7544)
const COR_MAD_MOI = hexLin(0x8c6038)
const COR_MAD_ESC = hexLin(0x5e3c20)
const COR_RIPA_A = hexLin(0x6e4728)
const COR_RIPA_B = hexLin(0x885c38)
const COR_VELA_A = hexLin(0xe6d8b8)
const COR_VELA_B = hexLin(0xc2904a)
const COR_VELA_C = hexLin(0x4b7088)

/** Constrói o moinho de vento e o entorno no topo da colina; devolve atualizador de pás e porta norte. */
export function construirMoinho(ctx) {
  const { T, mats, grupo, colisores, luzes } = ctx
  const rng = criarRng(4105)
  const mx = MOINHO.x, mz = MOINHO.z, r = MOINHO.r, alto = MOINHO.alto
  const yBase = chao(mx, mz)
  const q = criarQuadro(mx, yBase, mz, 0, 0, 0)

  const bTorre = new BancoCor()
  const bMad = new BancoCor()
  const bPano = new BancoCor()
  const bFerro = new BancoMalhas()
  const bJan = new BancoCor()

  // 1. Torre redonda de pedra e cal gasta com barriga, base alargada e remendos de pedra aparente
  const raioTorre = (t) => r * (1.12 * (1 - t) * (1 - t) + 0.85 + 0.14 * sin(t * PI) - 0.15 * t)
  addSuperficieArco(bTorre, q, 28, 12, (u, v) => {
    const a = u * PI * 2
    const y = -1.2 + (alto + 1.2) * v
    const rr = raioTorre(v) * (1 + 0.015 * sin(a * 5 + v * 4))
    return [cos(a) * rr, y, -sin(a) * rr]
  }, (u, v) => {
    const mancha = sin(u * 22 + v * 9) * cos(u * 13 - v * 7)
    let c = mistCor(COR_CAL_GASTA, COR_CAL, 0.35 + 0.55 * v)
    if (v < 0.22 || mancha > 0.52) c = mistCor(c, COR_PEDRA_MOI, 0.72)
    if (v < 0.12) c = mistCor(c, COR_MUSGO_MOI, 0.4)
    return c
  }, { inverter: true })

  // Pedras salientes em 4 remendos onde a cal caiu
  for (const [ang, vy] of [[0.8, 3.2], [2.4, 5.5], [4.1, 2.8], [5.4, 6.8]]) {
    const rr = raioTorre(vy / alto)
    for (let k = 0; k < 4; k++) {
      const a = ang + rng.faixa(-0.18, 0.18), yy = vy + rng.faixa(-0.6, 0.6)
      addEsferaArcoCor(bTorre, quadroEm(q, cos(a) * rr, yy, -sin(a) * rr, a), 0.34, 0.24, 0.32, () => COR_PEDRA_MOI, 6, 4)
    }
  }

  // 2. Janelinhas acesas com moldura e cruz de madeira (4 em alturas diferentes)
  for (const [ang, vy] of [[0.9, 4.2], [2.3, 7.6], [3.9, 4.5], [5.3, 7.8]]) {
    const rr = raioTorre(vy / alto)
    const qj = quadroEm(q, cos(ang) * rr, vy, -sin(ang) * rr, atan2(cos(ang), -sin(ang)), 0, 0)
    addCaixaBoleada(bMad, quadroEm(qj, 0, 0.58, 0.12), 1.12, 0.16, 0.26, 0.03, COR_MAD_ESC)
    addCaixaBoleada(bMad, quadroEm(qj, 0, -0.58, 0.15), 1.24, 0.18, 0.32, 0.04, COR_MAD_ESC)
    addCaixaBoleada(bMad, quadroEm(qj, -0.50, 0, 0.12), 0.16, 1.16, 0.26, 0.03, COR_MAD_ESC)
    addCaixaBoleada(bMad, quadroEm(qj, 0.50, 0, 0.12), 0.16, 1.16, 0.26, 0.03, COR_MAD_ESC)
    addCaixaBoleada(bMad, quadroEm(qj, 0, 0, 0.14), 0.92, 0.09, 0.14, 0.02, COR_MAD_ESC)
    addCaixaBoleada(bMad, quadroEm(qj, 0, 0, 0.14), 0.09, 1.04, 0.14, 0.02, COR_MAD_ESC)
    addCaixaBoleada(bJan, quadroEm(qj, 0, 0, 0.04), 0.90, 1.04, 0.10, 0.02, hexLin(0xffd278))
  }

  // 3. Porta Sul fixa (entrada do moinho, z = +r) e Porta Norte articulada (abre com jogo.porta!)
  const zS = raioTorre(0.08)
  construirArcoPorta(bTorre, bMad, bFerro, quadroEm(q, 0, 0, zS), true)
  construirArcoPorta(bTorre, bMad, bFerro, quadroEm(q, 0, 0, -zS, PI), false)

  // Folha móvel da porta norte (dobradiça no batente oeste x = -0.78)
  const bPortaN = new BancoCor()
  const qPN = criarQuadro(0.78, 1.12, 0)
  for (let i = 0; i < 5; i++) {
    addCaixaBoleada(bPortaN, quadroEm(qPN, -0.62 + i * 0.31, 0, 0), 0.28, 2.22, 0.14, 0.03, i % 2 === 0 ? COR_MAD_MOI : COR_MAD_ESC)
  }
  const portaNorteGrupo = new T.Group()
  portaNorteGrupo.name = 'moinho-porta-norte'
  portaNorteGrupo.position.set(mx - 0.78, yBase, mz - zS - 0.12)
  portaNorteGrupo.add(bPortaN.finalizar(T, criarMatMadeiraCor(T, mats, 0.45), 'moinho-porta-norte-folha', { sombra: true, recebeSombra: true }))
  grupo.add(portaNorteGrupo)

  // 4. Varanda circular de madeira (y = 5.6) com mãos-francesas e guarda-corpo
  const yVar = 5.6, rV0 = raioTorre(yVar / alto), rV1 = rV0 + 1.15
  addSuperficieArco(bMad, quadroEm(q, 0, yVar, 0), 28, 2, (u, v) => {
    const a = u * PI * 2, rr = rV0 - 0.1 + (rV1 - rV0 + 0.1) * v
    return [cos(a) * rr, 0, -sin(a) * rr]
  }, () => COR_MAD_MOI, { inverter: false })
  addSuperficieArco(bMad, quadroEm(q, 0, yVar - 0.14, 0), 28, 2, (u, v) => {
    const a = u * PI * 2, rr = rV0 - 0.1 + (rV1 - rV0 + 0.1) * v
    return [cos(a) * rr, 0, -sin(a) * rr]
  }, () => COR_MAD_ESC, { inverter: true })
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * PI * 2
    // Mão-francesa + balaustre do guarda-corpo
    addTuboArcoCor(bMad, q, [[cos(a) * (rV0 - 0.1), yVar - 1.05, -sin(a) * (rV0 - 0.1)], [cos(a) * (rV1 - 0.1), yVar - 0.05, -sin(a) * (rV1 - 0.1)]], 0.08, 5, () => COR_MAD_ESC)
    addTuboArcoCor(bMad, q, [[cos(a) * (rV1 - 0.08), yVar, -sin(a) * (rV1 - 0.08)], [cos(a) * (rV1 - 0.08), yVar + 0.98, -sin(a) * (rV1 - 0.08)]], 0.06, 5, () => COR_MAD_MOI)
  }
  const corrimao = []
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * PI * 2
    corrimao.push([cos(a) * (rV1 - 0.08), yVar + 0.98, -sin(a) * (rV1 - 0.08)])
  }
  addTuboArcoCor(bMad, q, corrimao, 0.075, 6, () => COR_MAD_ESC, { fecharIni: false, fecharFim: false })

  // 5. Chapéu cônico de telha de ripas sobrepostas (8 fiadas reais!) + cata-vento de ferro no topo
  const rChap = raioTorre(1.0) + 0.72
  const nFiadas = 8, hChap = 4.0
  for (let f = 0; f < nFiadas; f++) {
    const t0 = f / nFiadas, t1 = (f + 1.12) / nFiadas
    const y0 = alto - 0.25 + t0 * hChap, y1 = alto - 0.25 + min(1.0, t1) * hChap
    const rr0 = rChap * (1 - t0) + 0.08, rr1 = rChap * (1 - min(1.0, t1))
    addSuperficieArco(bMad, q, 24, 2, (u, v) => {
      const a = u * PI * 2
      const rr = rr0 + (rr1 - rr0) * v
      const yy = y0 + (y1 - y0) * v
      const torto = sin(a * 3 + f) * 0.04
      return [cos(a) * (rr + torto), yy, -sin(a) * (rr + torto)]
    }, () => (f % 2 === 0 ? COR_RIPA_A : COR_RIPA_B), { inverter: true })
  }
  addCilindroOrg(bFerro, 'f', quadroEm(q, 0, alto + hChap - 0.4, 0), { rBase: 0.06, rTopo: 0.03, y0: 0, y1: 1.4, lados: 6, aneis: 1 })
  addTabua(bFerro, 'f', quadroEm(q, 0, alto + hChap + 0.7, 0), 1.35, 0.24, 0.04, { segX: 1 })

  // 6. Quatro pás de treliça com pano remendado no eixo sul (gira com jogo.pas!)
  const pasGrupo = construirPasMoinho(T, mats, mx, yBase + MOINHO.eixo, mz + raioTorre(MOINHO.eixo / alto) + 0.48)
  grupo.add(pasGrupo)

  // 7. Entorno do moinho: sacos, mó velha encostada, carroça partida, muro baixo de pedra e varal
  construirEntornoMoinho(bTorre, bMad, bPano, bFerro, colisores, rng)

  // Finaliza malhas estáticas do moinho
  const matCal = criarMatCal(T, mats, T.FrontSide, 1, 0.5)
  const matMad = criarMatMadeiraCor(T, mats, 0.35)
  const matPano = criarMatPanoCor(T, mats)
  const matFerro = criarMatFerro(T)
  const matJan = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x6b4518, vertexColors: true, emissive: 0xffb248, emissiveIntensity: 1.55, roughness: 0.4,
  }), 0.28, 1.5)

  for (const [b, m, nome, som] of [
    [bTorre, matCal, 'moinho-torre', true],
    [bMad, matMad, 'moinho-madeira', true],
    [bPano, matPano, 'moinho-entorno-pano', true],
    [bJan, matJan, 'moinho-janelas', false],
  ]) {
    const mesh = b.finalizar(T, m, nome, { sombra: som, recebeSombra: som })
    if (mesh) grupo.add(mesh)
  }
  grupo.add(bFerro.finalizar(T, { f: matFerro }).grupo)

  colisores.push({ x: mx, z: mz, r: r + 0.22, y0: yBase - 1.0, y1: yBase + alto })
  luzes.push({ x: mx, y: yBase + 3.2, z: mz + r + 1.4, cor: 0xffb960, forca: 2.6 })

  let angPas = 0.35
  return function atualizarMoinho(_t, dt, jogo) {
    const velPas = jogo?.pas ?? 0
    if (velPas > 0.001) {
      angPas += (dt || 0.016) * velPas * 1.45
      pasGrupo.rotation.z = -angPas
    }
    const ab = jogo?.porta ?? 0
    portaNorteGrupo.rotation.y = ab * 1.48
  }
}

/** Arco de pedra e moldura de porta (com folha fechada fixa na porta sul). */
function construirArcoPorta(bTorre, bMad, bFerro, q, comFolhaFixa) {
  for (const sx of [-0.92, 0.92]) {
    addCaixaBoleada(bTorre, quadroEm(q, sx, 1.15, 0.14), 0.36, 2.35, 0.42, 0.06, COR_PEDRA_MOI)
  }
  // Arco de pedras em cunha sobre a porta
  for (let k = 0; k < 9; k++) {
    const a = ((k + 0.5) / 9) * PI
    addCaixaBoleada(bTorre, quadroEm(q, cos(a) * 0.93, 2.33 + sin(a) * 0.80, 0.15, 0, 0, a - PI * 0.5), 0.37, k === 4 ? 0.50 : 0.40, 0.46, 0.05, k % 2 === 0 ? COR_PEDRA_MOI : COR_CAL_GASTA)
  }
  // Degrau de pedra
  addCaixaBoleada(bTorre, quadroEm(q, 0, 0.10, 0.55), 2.15, 0.24, 0.78, 0.05, COR_PEDRA_MOI)
  if (comFolhaFixa) {
    for (let i = 0; i < 5; i++) {
      addCaixaBoleada(bMad, quadroEm(q, -0.62 + i * 0.31, 1.12, 0.08), 0.28, 2.22, 0.14, 0.03, i % 2 === 0 ? COR_MAD_MOI : COR_MAD_ESC)
    }
    addTabua(bFerro, 'f', quadroEm(q, -0.35, 1.65, 0.18), 0.95, 0.09, 0.03, { segX: 1 })
    addTabua(bFerro, 'f', quadroEm(q, -0.35, 0.65, 0.18), 0.95, 0.09, 0.03, { segX: 1 })
  }
}

/** Quatro pás de treliça de madeira com velas de pano remendado (pivô no eixo sul). */
function construirPasMoinho(T, mats, ex, ey, ez) {
  const bMad = new BancoCor()
  const bPano = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  const L = MOINHO.pas // 6.4 m

  // Eixo e cubo central robusto
  addTuboArcoCor(bMad, quadroEm(q0, 0, 0, -0.6, 0, PI * 0.5, 0), [[0, 0, 0], [0, 1.35, 0]], [0.36, 0.44], 10, () => COR_MAD_ESC)

  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * PI * 2
    const qp = quadroEm(q0, 0, 0, 0.52, 0, 0, a)
    // Haste principal (verga) + borda paralela da treliça
    addCaixaBoleada(bMad, quadroEm(qp, L * 0.5, 0, 0), L, 0.20, 0.18, 0.03, COR_MAD_ESC)
    addCaixaBoleada(bMad, quadroEm(qp, L * 0.58, 1.25, 0.06), L * 0.82, 0.10, 0.09, 0.02, COR_MAD_MOI)
    // 9 travessas formando a treliça real da pá
    for (let t = 0; t < 9; t++) {
      const lx = 1.15 + (t / 8) * (L - 1.35)
      addCaixaBoleada(bMad, quadroEm(qp, lx, 0.62, 0.04), 0.09, 1.32, 0.08, 0.02, COR_MAD_MOI)
    }
    // Vela de pano remendado amarrada sobre a treliça (cor nos vértices!)
    addSuperficieArco(bPano, qp, 8, 4, (u, v) => {
      const lx = 1.15 + u * (L - 1.35)
      const ly = 0.08 + v * 1.15
      const bojo = 0.10 + sin(v * PI) * 0.18 * (0.6 + 0.4 * u)
      return [lx, ly, bojo]
    }, (u, v) => {
      if (u > 0.28 && u < 0.52 && v > 0.25 && v < 0.72) return k % 2 === 0 ? COR_VELA_B : COR_VELA_C
      if (u > 0.68 && u < 0.86 && v > 0.45) return COR_VELA_B
      return mistCor(COR_VELA_A, COR_CAL_GASTA, v * 0.35)
    }, { inverter: true })
  }

  const g = new T.Group()
  g.name = 'moinho-pas'
  g.position.set(ex, ey, ez)
  g.add(bMad.finalizar(T, criarMatMadeiraCor(T, mats, 0.4), 'moinho-pas-trelica', { sombra: true, recebeSombra: true }))
  g.add(bPano.finalizar(T, criarMatPanoCor(T, mats), 'moinho-pas-velas', { sombra: true, recebeSombra: true }))
  return g
}

/** Sacos de farinha, mó velha encostada, carroça partida, muro baixo de pedra e varal no topo da colina. */
function construirEntornoMoinho(bTorre, bMad, bPano, bFerro, colisores, rng) {
  // 1. Mó velha de pedra encostada na parede leste do moinho
  const mox = 4.25, moz = 19.2, moy = chao(mox, moz)
  const qMo = criarQuadro(mox, moy + 0.75, moz, 0.55, 0.22, 0)
  addTuboArcoCor(bTorre, quadroEm(qMo, 0, 0, 0, 0, PI * 0.5, 0), [[0, -0.18, 0], [0, 0.18, 0]], 0.88, 16, () => COR_PEDRA_MOI, { estrias: 16, ampEstria: 0.03 })

  // 2. Sacos de farinha junto à entrada sul-oeste
  for (const [sx, sz, h] of [[-3.7, 21.8, 0.95], [-4.3, 21.3, 0.82], [-3.3, 22.3, 0.74]]) {
    const sy = chao(sx, sz)
    addTuboArcoCor(bPano, criarQuadro(sx, sy - 0.05, sz), [[0, 0, 0], [0, h * 0.45, 0], [0, h * 0.82, 0], [0, h, 0]], [0.32, 0.36, 0.14, 0.22], 9, () => COR_VELA_A)
  }

  // 3. Carroça partida a oeste do moinho (-6.8, 17.5)
  const cx = -6.8, cz = 17.5, cy = chao(cx, cz)
  const qCar = criarQuadro(cx, cy + 0.42, cz, 0.42, 0.12, -0.24)
  addCaixaBoleada(bMad, qCar, 2.2, 0.14, 1.35, 0.03, COR_MAD_MOI)
  addCaixaBoleada(bMad, quadroEm(qCar, 0, 0.32, 0.65), 2.2, 0.52, 0.10, 0.02, COR_MAD_ESC)
  addCaixaBoleada(bMad, quadroEm(qCar, 0, 0.32, -0.65), 2.2, 0.52, 0.10, 0.02, COR_MAD_ESC)
  // Dois varais frontais caídos + 1 roda inteira e 1 roda tombada partida no chão
  for (const lz of [-0.45, 0.45]) addTuboArcoCor(bMad, qCar, [[1.0, 0, lz], [2.45, -0.22, lz * 0.8]], 0.055, 5, () => COR_MAD_ESC)
  const addRoda = (qr) => {
    const pts = []
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI * 2; pts.push([cos(a) * 0.52, sin(a) * 0.52, 0]) }
    addTuboArcoCor(bMad, qr, pts, 0.055, 6, () => COR_MAD_ESC, { fecharIni: false, fecharFim: false })
    for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; addTuboArcoCor(bMad, qr, [[0, 0, 0], [cos(a) * 0.50, sin(a) * 0.50, 0]], 0.025, 4, () => COR_MAD_MOI) }
  }
  addRoda(quadroEm(qCar, -0.1, -0.1, 0.78))
  addRoda(criarQuadro(cx + 0.8, chao(cx + 0.8, cz - 1.4) + 0.10, cz - 1.4, 0.2, PI * 0.46, 0.1))
  colisores.push({ x: cx, z: cz, hx: 1.3, hz: 0.9, rot: 0.42, y0: cy - 0.5, y1: cy + 1.2 })

  // 4. Muro baixo de pedra em dois trechos curvos nas bordas leste e oeste do cume (MIRANTE livre!)
  const arcosMuro = [[-9.2, 13.5, -7.8, 22.8], [7.8, 13.5, 9.2, 22.2]]
  for (const [x0, z0, x1, z1] of arcosMuro) {
    const nPed = 7
    for (let i = 0; i < nPed; i++) {
      const t = i / (nPed - 1)
      const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t
      if (distTrilha(px, pz) < 2.2) continue
      const py = chao(px, pz)
      const rot = atan2(x1 - x0, z1 - z0) - PI * 0.5
      addCaixaBoleada(bTorre, criarQuadro(px, py + 0.34, pz, rot + rng.faixa(-0.08, 0.08)), 1.35, 0.92, 0.56, 0.08, i % 2 === 0 ? COR_PEDRA_MOI : COR_CAL_GASTA)
      colisores.push({ x: px, z: pz, hx: 0.72, hz: 0.32, rot, y0: py - 0.5, y1: py + 0.82 })
    }
  }

  // 5. Varal a leste do moinho com 2 panos pendurados
  const pA = [5.4, chao(5.4, 15.2) + 2.35, 15.2], pB = [8.2, chao(8.2, 17.6) + 2.30, 17.6]
  for (const p of [pA, pB]) addTuboArcoCor(bMad, (x, y, z) => [x, y, z], [[p[0], p[1] - 2.6, p[2]], p], [0.09, 0.06], 6, () => COR_MAD_ESC)
  addTubo(bFerro, 'f', (x, y, z) => [x, y, z], [pA, [(pA[0] + pB[0]) * 0.5, (pA[1] + pB[1]) * 0.5 - 0.25, (pA[2] + pB[2]) * 0.5], pB], 0.018, 4)
  const angV = atan2(pB[0] - pA[0], pB[2] - pA[2]) - PI * 0.5
  for (const frac of [0.32, 0.66]) {
    const px = pA[0] + (pB[0] - pA[0]) * frac, pz = pA[2] + (pB[2] - pA[2]) * frac
    const py = pA[1] + (pB[1] - pA[1]) * frac - 4 * 0.25 * frac * (1 - frac)
    addSuperficieArco(bPano, criarQuadro(px, py, pz, angV), 4, 4, (u, v) => [(u - 0.5) * 0.82, -v * 0.95, sin(v * PI) * 0.14],
      () => (frac < 0.5 ? COR_VELA_A : COR_VELA_C), { inverter: false })
  }
}
