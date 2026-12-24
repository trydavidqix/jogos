// Farol da Enseada da Lua (FAROL) e Vigília (VIGILIA):
// torre branca e azul descascada no rochedo, varanda de ferro, lanterna com lente Fresnel em gomos
// (acende com jogo.farol e roda com jogo.facho), roda de água na base (gira quando as 3 conchas enchem),
// e vigília com bancos de tronco, manta dobrada e lampião que acende com o farol.
import { FAROL, VIGILIA } from '../plano.js'
import {
  chao, criarQuadro, quadroEm,
  BancoCor, BancoMalhas, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  addTabua, addCilindroOrg,
  criarMatCal, criarMatMadeiraCor, criarMatPanoCor, criarMatFerro, criarMatBronze, brilhoVivo,
} from './base4.js'

const { sin, cos, atan2, PI } = Math

const COR_FAROL_BRANCO = hexLin(0xebe7dc)
const COR_FAROL_AZUL = hexLin(0x2f5a7e)
const COR_FAROL_GASTO = hexLin(0xa39d8f)
const COR_FAROL_CUPULA = hexLin(0x3a6475)
const COR_MAD_FAR = hexLin(0x7c5330)
const COR_MANTA_A = hexLin(0xb8543a)
const COR_MANTA_B = hexLin(0xe2cfa4)
const COR_MANTA_C = hexLin(0x3a5e78)

/** Constrói o farol, a roda de água e o ponto de vigília; devolve atualizador reativo. */
export function construirFarolEVigilia(ctx) {
  const { T, mats, grupo, colisores, luzes } = ctx
  const fx = FAROL.x, fy = FAROL.y, fz = FAROL.z, r = FAROL.r, alto = FAROL.alto
  const q = criarQuadro(fx, fy, fz, 0, 0, 0)

  const bTorre = new BancoCor()
  const bFerro = new BancoMalhas()
  const bMad = new BancoCor()
  const bPano = new BancoCor()

  // 1. Torre cônica branca e azul descascada (enterrada -1.6 m no rochedo!)
  const raioF = (t) => r * (1.06 - 0.30 * t)
  addSuperficieArco(bTorre, q, 40, 110, (u, v) => {
    const a = u * PI * 2
    const y = -1.6 + (alto + 1.6) * v
    const rr = raioF(v)
    return [cos(a) * rr, y, -sin(a) * rr]
  }, (u, v) => {
    // 5 faixas alternadas branco/azul com desgaste irregular nas bordas e base salitrada!
    const faixa = Math.floor(v * 5 + sin(u * PI * 6) * 0.012)
    let c = faixa % 2 === 1 ? COR_FAROL_AZUL : COR_FAROL_BRANCO
    const descasca = sin(u * 25 - v * 14) * cos(u * 11 + v * 9)
    c = mistCor(c, COR_FAROL_GASTO, Math.max(0, 0.6 - v * 4, (descasca - 0.5) * 0.5))
    return c
  }, { inverter: true })

  // Porta sul do farol + 4 janelinhas em espiral
  const rBase = raioF(0.08)
  addCaixaBoleada(bMad, quadroEm(q, 0, 1.15, rBase + 0.04), 1.25, 2.25, 0.22, 0.04, COR_MAD_FAR)
  addCaixaBoleada(bTorre, quadroEm(q, 0, 2.38, rBase + 0.10), 1.65, 0.30, 0.36, 0.05, COR_FAROL_GASTO)
  for (let k = 0; k < 4; k++) {
    const a = 0.7 + k * 1.45, vy = 4.6 + k * 2.8, rr = raioF(vy / alto)
    const qj = quadroEm(q, cos(a) * rr, vy, -sin(a) * rr, atan2(cos(a), -sin(a)))
    addTabua(bFerro, 'f', quadroEm(qj, 0, 0, 0.08), 0.72, 0.96, 0.16, { segX: 1 })
    addCaixaBoleada(bTorre, quadroEm(qj, 0, -0.52, 0.14), 0.94, 0.16, 0.28, 0.03, COR_FAROL_GASTO)
  }

  // 2. Varanda de ferro fundido no topo (y = alto - 0.3) + 16 balaustres
  const rTop = raioF(1.0)
  const rVar = rTop + 0.85
  addSuperficieArco(bTorre, quadroEm(q, 0, alto - 0.25, 0), 24, 2, (u, v) => {
    const a = u * PI * 2, rr = rTop - 0.1 + (rVar - rTop + 0.1) * v
    return [cos(a) * rr, 0, -sin(a) * rr]
  }, () => COR_FAROL_GASTO, { inverter: false })
  addSuperficieArco(bTorre, quadroEm(q, 0, alto - 0.55, 0), 24, 2, (u, v) => {
    const a = u * PI * 2, rr = rTop * 0.9 + (rVar - rTop * 0.9) * v
    return [cos(a) * rr, v * 0.30, -sin(a) * rr]
  }, () => COR_FAROL_GASTO, { inverter: true })

  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * PI * 2
    addCilindroOrg(bFerro, 'f', quadroEm(q, cos(a) * (rVar - 0.08), alto - 0.25, -sin(a) * (rVar - 0.08)), {
      rBase: 0.032, rTopo: 0.028, y0: 0, y1: 1.05, lados: 5, aneis: 1,
    })
  }
  const aroVar = []
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * PI * 2
    aroVar.push([cos(a) * (rVar - 0.08), alto + 0.80, -sin(a) * (rVar - 0.08)])
  }
  addTuboArcoCor(bTorre, q, aroVar, 0.055, 6, () => COR_FAROL_AZUL, { fecharIni: false, fecharFim: false })

  // 3. Lanterna de vidro + 8 montantes de ferro + cúpula azul no topo (y = alto .. alto + 3.4)
  const rLant = rTop * 0.78
  const hLant = 2.4
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * PI * 2
    addCilindroOrg(bFerro, 'f', quadroEm(q, cos(a) * rLant, alto - 0.2, -sin(a) * rLant), {
      rBase: 0.045, rTopo: 0.045, y0: 0, y1: hLant + 0.2, lados: 6, aneis: 1,
    })
  }
  // Cúpula abobadada + agulha no topo
  addSuperficieArco(bTorre, quadroEm(q, 0, alto + hLant, 0), 20, 6, (u, v) => {
    const a = u * PI * 2, th = v * PI * 0.5
    const rr = (rLant + 0.28) * cos(th)
    return [cos(a) * rr, sin(th) * 1.65, -sin(a) * rr]
  }, () => COR_FAROL_CUPULA, { inverter: true })
  addCilindroOrg(bFerro, 'f', quadroEm(q, 0, alto + hLant + 1.55, 0), { rBase: 0.06, rTopo: 0.015, y0: 0, y1: 1.1, lados: 6, aneis: 1 })

  // Vidro translúcido cilíndrico da lanterna
  const bVid = new BancoCor()
  addSuperficieArco(bVid, quadroEm(q, 0, alto - 0.15, 0), 20, 2, (u, v) => {
    const a = u * PI * 2
    return [cos(a) * (rLant - 0.04), v * hLant, -sin(a) * (rLant - 0.04)]
  }, () => COR_FAROL_BRANCO, { inverter: true })
  const mVidro = bVid.finalizar(T, new T.MeshStandardMaterial({
    color: 0xdaf0f8, roughness: 0.12, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide,
  }), 'farol-vidro', { sombra: false, recebeSombra: false })
  if (mVidro) grupo.add(mVidro)

  // 4. Lente Fresnel em gomos concêntricos (acende com jogo.farol e roda com jogo.facho!)
  const bLente = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  // 4 faces de gomos (olhos de boi Fresnel) + tambor central
  addEsferaArcoCor(bLente, q0, 0.72, 0.92, 0.72, () => hexLin(0xfff0b8), 14, 8)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * PI * 2
    addEsferaArcoCor(bLente, quadroEm(q0, sin(a) * 0.65, 0, cos(a) * 0.65, a), 0.56, 0.56, 0.28, () => hexLin(0xffe082), 12, 6)
  }
  const matLente = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x5c4820, vertexColors: true, emissive: 0xffd970, emissiveIntensity: 0.12, roughness: 0.14,
  }), 0.30, 1.85)
  const lenteGrupo = new T.Group()
  lenteGrupo.name = 'farol-lente'
  lenteGrupo.position.set(fx, fy + alto + hLant * 0.5, fz)
  lenteGrupo.add(bLente.finalizar(T, matLente, 'farol-lente-gomos', { sombra: false, recebeSombra: false }))
  grupo.add(lenteGrupo)

  // 5. Roda de água na base oeste-sul do farol (gira quando as 3 conchas chegam a 1!)
  const rx = fx - r - 0.55, ry = fy + 0.55, rz = fz + 1.15
  const bRoda = new BancoCor()
  const bRodaBr = new BancoMalhas()
  const rRoda = 1.42
  for (const lz of [-0.32, 0.32]) {
    const pts = []
    for (let i = 0; i <= 18; i++) { const a = (i / 18) * PI * 2; pts.push([cos(a) * rRoda, sin(a) * rRoda, lz]) }
    addTuboArcoCor(bRoda, q0, pts, 0.08, 6, () => COR_MAD_FAR, { fecharIni: false, fecharFim: false })
  }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * PI * 2
    addCaixaBoleada(bRoda, quadroEm(q0, cos(a) * rRoda, sin(a) * rRoda, 0, 0, 0, a), 0.38, 0.09, 0.72, 0.02, COR_MAD_FAR)
    if (k % 2 === 0) addTuboArcoCor(bRoda, q0, [[0, 0, 0], [cos(a) * rRoda, sin(a) * rRoda, 0]], 0.06, 5, () => COR_MAD_FAR)
  }
  addCilindroOrg(bRodaBr, 'b', quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), { rBase: 0.20, rTopo: 0.20, y0: -0.52, y1: 0.52, lados: 8, aneis: 1 })
  const rodaAguaGrupo = new T.Group()
  rodaAguaGrupo.name = 'farol-roda-agua'
  rodaAguaGrupo.position.set(rx, ry, rz)
  rodaAguaGrupo.rotation.y = 0.65
  rodaAguaGrupo.add(bRoda.finalizar(T, criarMatMadeiraCor(T, mats, 0.4), 'farol-roda-pas', { sombra: true, recebeSombra: true }))
  rodaAguaGrupo.add(bRodaBr.finalizar(T, { b: criarMatBronze(T) }).grupo)
  grupo.add(rodaAguaGrupo)

  // Calha de pedra trazendo água da última concha até a roda de água
  addCaixaBoleada(bTorre, quadroEm(q, -r - 0.85, 1.95, 2.15, 0.65, 0.15, 0), 0.72, 0.24, 2.4, 0.05, COR_FAROL_GASTO)

  // 6. Vigília (VIGILIA = { x: 6.4, z: -52.6 }): bancos de tronco, manta dobrada e lampião apagado/aceso
  const vx = VIGILIA.x, vz = VIGILIA.z, vy = chao(vx, vz)
  const qV = criarQuadro(vx, vy, vz, -0.35, 0, 0)
  // 2 bancos de tronco assentados no chão
  for (const [bx, bz, rot] of [[-0.95, 0.45, 0.4], [0.85, 0.55, -0.5]]) {
    const qb = quadroEm(qV, bx, 0.22, bz, rot, 0, PI * 0.5)
    addTuboArcoCor(bMad, qb, [[0, -0.78, 0], [0, 0.78, 0]], [0.22, 0.20], 9, () => COR_MAD_FAR)
  }
  // Manta listrada dobrada sobre o banco esquerdo (panoCor sem textura!)
  addSuperficieArco(bPano, quadroEm(qV, -0.95, 0.46, 0.45, 0.4), 6, 4, (u, v) => [(u - 0.5) * 0.75, sin(v * PI) * 0.06, (v - 0.5) * 0.52],
    (u) => (u < 0.28 || u > 0.72 ? COR_MANTA_C : (u > 0.42 && u < 0.58 ? COR_MANTA_B : COR_MANTA_A)), { inverter: false })

  // Toco/poste do lampião + lampião que acende junto com o farol!
  addTuboArcoCor(bMad, qV, [[0, -0.15, -0.35], [0, 0.78, -0.35]], [0.22, 0.18], 8, () => COR_MAD_FAR)
  const pLamp = qV(0, 0.78, -0.35)
  addCilindroOrg(bFerro, 'f', criarQuadro(pLamp[0], pLamp[1], pLamp[2]), { rBase: 0.16, rTopo: 0.14, y0: 0, y1: 0.08, lados: 8, aneis: 1 })
  addCilindroOrg(bFerro, 'f', criarQuadro(pLamp[0], pLamp[1] + 0.34, pLamp[2]), { rBase: 0.18, rTopo: 0.04, y0: 0, y1: 0.12, lados: 8, aneis: 1 })
  const bLamp = new BancoCor()
  addEsferaArcoCor(bLamp, criarQuadro(pLamp[0], pLamp[1] + 0.21, pLamp[2]), 0.12, 0.14, 0.12, () => hexLin(0xffd278), 10, 6)
  const matLamp = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x5c5c62, vertexColors: true, emissive: 0xffb242, emissiveIntensity: 0.05, roughness: 0.32,
  }), 0.25, 1.75)
  const mLamp = bLamp.finalizar(T, matLamp, 'vigilia-lampiao', { sombra: false, recebeSombra: false })
  if (mLamp) grupo.add(mLamp)

  // Finaliza malhas estáticas do farol e vigília
  for (const [b, m, nome] of [
    [bTorre, criarMatCal(T, mats, T.FrontSide, 1, 0.42), 'farol-torre'],
    [bMad, criarMatMadeiraCor(T, mats, 0.4), 'farol-vigilia-madeira'],
    [bPano, criarMatPanoCor(T, mats), 'vigilia-manta'],
  ]) {
    const mesh = b.finalizar(T, m, nome, { sombra: true, recebeSombra: true })
    if (mesh) grupo.add(mesh)
  }
  grupo.add(bFerro.finalizar(T, { f: criarMatFerro(T) }).grupo)

  colisores.push({ x: fx, z: fz, r: r + 0.25, y0: fy - 1.5, y1: fy + alto })

  let farolOn = false
  luzes.push({ x: fx, y: fy + alto + hLant * 0.5, z: fz, cor: 0xffe494, forca: 4.5, ligada: () => farolOn })
  luzes.push({ x: pLamp[0], y: pLamp[1] + 0.45, z: pLamp[2], cor: 0xffb858, forca: 2.5, ligada: () => farolOn })

  let angRoda = 0
  return function atualizarFarol(t, dt, jogo) {
    const fVal = jogo?.farol ?? 0
    farolOn = fVal > 0.05
    matLente.emissiveIntensity = farolOn ? (1.2 + fVal * 2.2) : 0.10
    matLamp.emissiveIntensity = farolOn ? (2.1 + sin(t * 3.5) * 0.25) : 0.04
    lenteGrupo.rotation.y = jogo?.facho ?? (t * 0.4)

    const c = jogo?.conchas
    const todasCheias = Array.isArray(c) && c.length >= 3 && c[0] >= 0.95 && c[1] >= 0.95 && c[2] >= 0.95
    if (todasCheias) {
      angRoda += (dt || 0.016) * 1.85
      rodaAguaGrupo.rotation.z = -angRoda
    }
  }
}
