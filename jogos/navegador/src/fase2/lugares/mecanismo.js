// Roda de leme velha (RODA) com correntes e contrapeso + ponte levadiça de tábuas (PONTE).
// A roda gira com jogo.roda (0..1) e o contrapeso desce; a ponte baixa de levantada (0) para deitada (1)
// com jogo.ponte. O Codex trata da física da ponte: NÃO pôr a ponte nos colisores.
import { RODA, PONTE } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm, pegarMaterial,
  BancoMalhas, addTabua, addTubo, addCilindroOrg, addTufo,
} from './base2.js'

const { sin, cos, hypot, PI } = Math
const ANG_LEVANTADA = 1.02 // ~58° erguida: cabe com folga sob o teto da gruta (~10.4 m)

/** Constrói a roda de leme, o contrapeso, o pórtico e a ponte móvel; devolve atualizador. */
export function construirMecanismo(ctx) {
  const { T, mats, grupo, banco, colisores } = ctx
  const rng = criarRng(9091)

  const movRoda = construirRoda(ctx, rng)
  const movPonte = construirPonte(ctx, rng)

  // Corrente aérea ligando o tambor da roda ao pórtico da ponte!
  const qId = (x, y, z) => [x, y, z]
  const xDob = PONTE.x + PONTE.comprimento * 0.5
  addTubo(banco, 'metal', qId, [
    [RODA.x, RODA.y + 1.05, RODA.z - 0.15],
    [RODA.x - 1.2, RODA.y + 4.4, RODA.z + 1.4],
    [xDob, PONTE.y + 4.1, PONTE.z - 1.32],
  ], 0.024, 5)

  return function atualizarMecanismo(_t, jogo) {
    const valRoda = jogo?.roda ?? 0
    const valPonte = jogo?.ponte ?? 0

    // Roda dá 3 voltas completas de 0 a 1; contrapeso desce 1.85 m na torre lateral
    movRoda.rodaGrupo.rotation.z = -valRoda * PI * 6
    movRoda.contrapeso.position.y = movRoda.yPesoTopo - valRoda * 1.85

    // Ponte gira em torno da dobradiça a leste (0 = levantada, 1 = deitada em rotZ = 0)
    const ang = (1 - valPonte) * ANG_LEVANTADA
    movPonte.ponteGrupo.rotation.z = -ang

    // Atualiza as duas correntes que puxam a ponta da ponte desde as roldanas do pórtico
    for (let k = 0; k < movPonte.correntes.length; k++) {
      const c = movPonte.correntes[k]
      // Ponto do argolão na ponte (em coordenadas de mundo relativas à dobradiça)
      const lx = -c.distPonte
      const wx = movPonte.xDob + lx * cos(-ang)
      const wy = PONTE.y + lx * sin(-ang) + 0.10
      const wz = PONTE.z + c.zOff
      const dx = wx - c.px, dy = wy - c.py, dz = wz - c.pz
      const comp = hypot(dx, dy, dz) || 0.01
      c.mesh.position.set((c.px + wx) * 0.5, (c.py + wy) * 0.5, (c.pz + wz) * 0.5)
      c.mesh.scale.set(1, comp, 1)
      // Alinha o eixo Y da corrente ao vetor (dx, dy, dz) no plano XY (dz ≈ 0)
      c.mesh.rotation.z = Math.atan2(-dx, dy)
    }
  }
}

/** Pedestal, roda de leme giratória, torre de roldana e contrapeso móvel em RODA. */
function construirRoda(ctx, rng) {
  const { T, mats, grupo, banco, colisores } = ctx
  const yBase = chao(RODA.x, RODA.z)
  const q = criarQuadro(RODA.x, yBase, RODA.z, RODA.rumo, 0, 0)

  // 1. Base de pedra e cavalete de madeira grossa tocando o chão
  addTufo(banco, 'barro', quadroEm(q, 0, 0.14, 0), 0.72, 0.24, 0.62, 1.7, 8, 4)
  addTabua(banco, 'madeira', quadroEm(q, -0.34, 0.65, -0.10, 0, 0, -0.06), 0.16, 1.18, 0.22, { segX: 2 })
  addTabua(banco, 'madeira', quadroEm(q, 0.34, 0.65, -0.10, 0, 0, 0.06), 0.16, 1.18, 0.22, { segX: 2 })
  addTabua(banco, 'madeira', quadroEm(q, 0, 1.16, -0.10), 0.88, 0.16, 0.26, { segX: 2 })
  // Mancal de ferro + tambor de corda/corrente atrás da roda
  addCilindroOrg(banco, 'metal', quadroEm(q, 0, 1.05, -0.10, 0, PI * 0.5, 0), { rBase: 0.12, rTopo: 0.12, y0: -0.26, y1: 0.26, lados: 8, aneis: 1 })
  addCilindroOrg(banco, 'corda', quadroEm(q, 0, 1.05, -0.18, 0, PI * 0.5, 0), { rBase: 0.16, rTopo: 0.16, y0: -0.18, y1: 0.18, lados: 9, aneis: 2 })

  // 2. Torre lateral de madeira com roldana para o contrapeso (à direita da roda, x = +1.15)
  addCilindroOrg(banco, 'casca', quadroEm(q, 1.15, -0.20, -0.25), { rBase: 0.12, rTopo: 0.09, y0: 0, y1: 3.35, lados: 7, aneis: 4, rug: 0.10 })
  addTubo(banco, 'galho', q, [[1.15, 2.95, -0.25], [1.65, 3.02, -0.25]], 0.055, 5)
  addCilindroOrg(banco, 'metal', quadroEm(q, 1.55, 2.96, -0.25, 0, PI * 0.5, 0), { rBase: 0.14, rTopo: 0.14, y0: -0.05, y1: 0.05, lados: 10, aneis: 1 })
  // Corrente fixa do tambor até a roldana do contrapeso
  addTubo(banco, 'metal', q, [[0.15, 1.05, -0.22], [1.55, 2.98, -0.25]], 0.020, 4)

  // 3. Grupo móvel da Roda de Leme (pivô no eixo em y = 1.05, z = +0.18)
  const bRoda = new BancoMalhas()
  const q0 = criarQuadro(0, 0, 0)
  // Cubo central de ferro + aro duplo de madeira
  addCilindroOrg(bRoda, 'metal', quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), { rBase: 0.14, rTopo: 0.14, y0: -0.09, y1: 0.09, lados: 9, aneis: 1 })
  const aroPts = []
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * PI * 2
    aroPts.push([cos(a) * 0.50, sin(a) * 0.50, 0])
  }
  addTubo(bRoda, 'madeira', q0, aroPts, 0.048, 6, { fecharIni: false, fecharFim: false })
  // 8 raios torneados com punhos salientes para fora do aro!
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * PI * 2
    addTubo(bRoda, 'tabua', q0, [[cos(a) * 0.11, sin(a) * 0.11, 0], [cos(a) * 0.72, sin(a) * 0.72, 0]], [0.028, 0.024], 5)
    // Chapinha de ferro onde o raio cruza o aro
    addCilindroOrg(bRoda, 'metal', quadroEm(q0, cos(a) * 0.50, sin(a) * 0.50, 0, 0, 0, a), { rBase: 0.042, rTopo: 0.042, y0: -0.03, y1: 0.03, lados: 6, aneis: 1 })
  }
  const rodaRes = bRoda.finalizar(T, mats)
  const rodaGrupo = new T.Group()
  rodaGrupo.name = 'roda-leme'
  const pRoda = q(0, 1.05, 0.20)
  rodaGrupo.position.set(pRoda[0], pRoda[1], pRoda[2])
  rodaGrupo.rotation.y = RODA.rumo
  rodaGrupo.add(rodaRes.grupo)
  grupo.add(rodaGrupo)

  // 4. Contrapeso móvel de pedra amarrada em ferro (desce quando a roda gira)
  const bPeso = new BancoMalhas()
  addTufo(bPeso, 'barro', q0, 0.28, 0.36, 0.26, 4.2, 8, 5)
  addCilindroOrg(bPeso, 'metal', q0, { rBase: 0.29, rTopo: 0.29, y0: -0.04, y1: 0.04, lados: 9, aneis: 1 })
  addTubo(bPeso, 'metal', q0, [[0, 0.34, 0], [0, 2.35, 0]], 0.020, 4)
  const pesoRes = bPeso.finalizar(T, mats)
  const contrapeso = new T.Group()
  contrapeso.name = 'roda-contrapeso'
  const pPeso = q(1.55, 2.35, -0.25)
  contrapeso.position.set(pPeso[0], pPeso[1], pPeso[2])
  contrapeso.add(pesoRes.grupo)
  grupo.add(contrapeso)

  // Colisor suave do pedestal da roda (deixa encostar perto para segurar F)
  colisores.push({ x: RODA.x, z: RODA.z, r: 0.56, y0: yBase - 0.5, y1: yBase + 1.6 })

  return { rodaGrupo, contrapeso, yPesoTopo: pPeso[1] }
}

/** Pórtico de ferro/madeira na margem leste + ponte levadiça de tábuas (sem colisor estático!). */
function construirPonte(ctx, rng) {
  const { T, mats, grupo, banco, colisores } = ctx
  const comp = PONTE.comprimento // 7.6 m
  const larg = PONTE.largura     // 2.2 m
  const xDob = PONTE.x + comp * 0.5 // -9.45 (margem leste da fenda!)
  const yDob = PONTE.y              // 2.78
  const zP = PONTE.z                // -64

  // 1. Pórtico fixo na margem leste (fora da faixa livre de 2.2 m da ponte!)
  const zPilar = larg * 0.5 + 0.38 // 1.48 m do eixo
  for (const lado of [-1, 1]) {
    const pz = zP + lado * zPilar
    const yS = chao(xDob, pz)
    const qp = criarQuadro(xDob, yS, pz)
    // Bloco de pedra + coluna grossa + dobradiça de ferro na base
    addTufo(banco, 'barro', quadroEm(qp, 0, 0.16, 0), 0.48, 0.28, 0.45, lado * 2.5, 7, 4)
    addCilindroOrg(banco, 'madeira', qp, { rBase: 0.18, rTopo: 0.15, y0: -0.35, y1: 4.35, lados: 8, aneis: 4, rug: 0.08 })
    // Roldana no topo do pilar
    addCilindroOrg(banco, 'metal', quadroEm(qp, -0.14, 4.05, 0, 0, PI * 0.5, 0), { rBase: 0.18, rTopo: 0.18, y0: -0.06, y1: 0.06, lados: 10, aneis: 1 })
    // Colisor só dos pilares laterais (NUNCA da ponte!)
    colisores.push({ x: xDob, z: pz, r: 0.28, y0: yS - 0.5, y1: yS + 4.3 })
  }
  // Viga superior ligando os 2 pilares do pórtico (bem acima da passagem e da câmera: y ≈ 7.0 m!)
  addTabua(banco, 'madeira', criarQuadro(xDob, yDob + 4.15, zP, PI * 0.5), zPilar * 2 + 0.7, 0.24, 0.24, { segX: 3 })
  // Eixo de ferro da dobradiça na margem leste
  addCilindroOrg(banco, 'metal', criarQuadro(xDob, yDob - 0.06, zP, 0, PI * 0.5, 0), {
    rBase: 0.085, rTopo: 0.085, y0: -zPilar, y1: zPilar, lados: 8, aneis: 2,
  })
  // Pedra de encosto na margem oeste (-17.05) onde a ponte repousa quando deita
  const xOeste = PONTE.x - comp * 0.5
  addTabua(banco, 'barro', criarQuadro(xOeste - 0.15, yDob - 0.22, zP, PI * 0.5), larg + 0.6, 0.36, 0.55, { segX: 2, rug: 0.03 })

  // 2. Grupo móvel da ponte (pivô na dobradiça a leste; estende-se de x = 0 até x = -comp, topo em y = 0)
  const bPonte = new BancoMalhas()
  const q0 = criarQuadro(0, 0, 0)
  // 2 vigas longitudinais pesadas de madeira + 1 viga central
  for (const lz of [-larg * 0.42, 0, larg * 0.42]) {
    addTabua(bPonte, 'madeira', quadroEm(q0, -comp * 0.5, -0.14, lz), comp, 0.18, 0.18, { segX: 5, rug: 0.008 })
  }
  // 19 tábuas transversais irregulares com pequenas folgas (topo exato em y = 0!)
  const nTab = 19
  const passoX = comp / nTab
  for (let i = 0; i < nTab; i++) {
    const lx = -(i + 0.5) * passoX
    const largT = larg + rng.faixa(-0.08, 0.10)
    const esp = 0.065
    addTabua(bPonte, 'tabua', quadroEm(q0, lx, -esp * 0.5, rng.faixa(-0.02, 0.02), PI * 0.5 + rng.faixa(-0.02, 0.02)), largT, esp, passoX * 0.84, {
      segX: 3, rug: 0.007, seed: i * 1.9,
    })
  }
  // Dobradiças de ferro compridas na base leste + argolões de ferro na ponta oeste para as correntes
  for (const lado of [-1, 1]) {
    const lz = lado * (larg * 0.44)
    addTabua(bPonte, 'metal', quadroEm(q0, -0.55, 0.012, lz), 1.10, 0.024, 0.12, { segX: 1 })
    addCilindroOrg(bPonte, 'metal', quadroEm(q0, -comp + 0.55, 0.08, lz), { rBase: 0.08, rTopo: 0.08, y0: -0.06, y1: 0.14, lados: 7, aneis: 1 })
    // Postinhos laterais baixos + corda de guarda-corpo
    const ptsCorda = []
    for (let k = 0; k < 4; k++) {
      const px = -0.75 - k * ((comp - 1.5) / 3)
      addCilindroOrg(bPonte, 'galho', quadroEm(q0, px, 0, lado * (larg * 0.48)), { rBase: 0.045, rTopo: 0.036, y0: -0.10, y1: 0.78, lados: 6, aneis: 2 })
      ptsCorda.push([px, 0.72, lado * (larg * 0.48)])
    }
    addTubo(bPonte, 'corda', q0, ptsCorda, 0.022, 4)
  }

  const ponteRes = bPonte.finalizar(T, mats)
  const ponteGrupo = new T.Group()
  ponteGrupo.name = 'ponte-fenda'
  ponteGrupo.position.set(xDob, yDob, zP)
  ponteGrupo.add(ponteRes.grupo)
  grupo.add(ponteGrupo)

  // 3. Duas correntes dinâmicas (cilindro fino de ferro escalado em Y entre roldana do pórtico e ponte)
  const bCor = new BancoMalhas()
  addCilindroOrg(bCor, 'metal', q0, { rBase: 0.026, rTopo: 0.026, y0: -0.5, y1: 0.5, lados: 6, aneis: 6, rug: 0.18, freq: 6 })
  const geoCor = bCor.finalizar(T, mats).grupo.children[0].geometry
  const matMet = pegarMaterial(T, mats, 'metal')
  const correntes = []
  for (const lado of [-1, 1]) {
    const mesh = new T.Mesh(geoCor, matMet)
    mesh.name = `ponte-corrente-${lado > 0 ? 's' : 'n'}`
    mesh.castShadow = true
    grupo.add(mesh)
    correntes.push({
      mesh,
      px: xDob - 0.14,
      py: yDob + 4.05,
      pz: zP + lado * (larg * 0.46),
      zOff: lado * (larg * 0.46),
      distPonte: comp - 0.55,
    })
  }

  return { ponteGrupo, xDob, correntes }
}
