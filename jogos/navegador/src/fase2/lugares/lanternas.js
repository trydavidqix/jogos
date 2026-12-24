// Três lanternas dos vigias em LANTERNAS: postes tortos de ferro e madeira, cada um diferente.
// Apagadas inicialmente; acendem em jogo.lanternas.has(i) e controlam luzes com ligada().
import { LANTERNAS, NENUFARES } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm, pegarMaterial,
  addTabua, addTubo, addCilindroOrg, addTufo, geoLanterna,
} from './base2.js'

const { sin, cos, atan2, PI } = Math

/** Constrói os 3 postes de lanterna e devolve o atualizador reativo. */
export function construirLanternas(ctx) {
  const { T, mats, grupo, banco, colisores, luzes } = ctx
  const rng = criarRng(3141)

  const { gaiola, miolo } = geoLanterna(T)
  const matMetal = pegarMaterial(T, mats, 'metal')
  const matAceso = pegarMaterial(T, mats, 'papelAceso')
  const matApagado = new T.MeshStandardMaterial({
    color: 0x6f7378,
    roughness: 0.55,
    metalness: 0.1,
  })

  const acesas = LANTERNAS.map(() => false)
  const itens = []

  // Direção do terceiro poste apontando para o primeiro nenúfar da lagoa
  const n0 = NENUFARES[0] || { x: -2.5, z: 5.6 }
  const rumoAgua = atan2(n0.x - LANTERNAS[2].x, n0.z - LANTERNAS[2].z)
  const rumos = [0.85, -1.35, rumoAgua]

  for (let i = 0; i < LANTERNAS.length; i++) {
    const l = LANTERNAS[i]
    const yBase = chao(l.x, l.z)
    const rumo = rumos[i % rumos.length]
    const q = criarQuadro(l.x, yBase, l.z, rumo, 0, 0)
    const h = i === 1 ? 3.25 : (i === 2 ? 3.05 : 2.95)

    // Base com raízes / pedras e musgo tocando firmemente o chão
    addTufo(banco, 'barro', quadroEm(q, 0.14, 0.08, -0.10), 0.34, 0.14, 0.30, i * 2.1, 6, 4)
    addTufo(banco, 'musgo', quadroEm(q, -0.16, 0.06, 0.12), 0.30, 0.10, 0.26, i * 3.5 + 1, 6, 4)

    let ganchoLocal = [0, h - 0.15, 0.78]

    if (i === 0) {
      // Poste 0: tronco nodoso em forquilha com voluta de ferro forjado retorcido
      addCilindroOrg(banco, 'casca', q, {
        rBase: 0.14, rTopo: 0.085, y0: -0.35, y1: h, lados: 7, aneis: 5,
        tortoX: 0.12, tortoZ: 0.14, rug: 0.14, seed: 1.4,
      })
      // Galho lateral em forquilha
      addTubo(banco, 'casca', q, [[0.06, h * 0.62, 0.06], [-0.28, h * 0.85, -0.18], [-0.42, h * 1.02, -0.22]], [0.075, 0.055, 0.036], 5)
      // Braço curvo de ferro forjado com espiral decorativa
      addTubo(banco, 'metal', q, [
        [0.10, h - 0.25, 0.12],
        [0.11, h + 0.06, 0.45],
        [0.11, h - 0.04, 0.84],
        [0.11, h - 0.14, 0.86],
      ], 0.022, 5)
      // Espiral/mão-francesa de ferro embaixo
      addTubo(banco, 'metal', q, [
        [0.09, h - 0.72, 0.10],
        [0.10, h - 0.35, 0.42],
        [0.11, h - 0.04, 0.60],
      ], 0.016, 4)
      addCilindroOrg(banco, 'corda', quadroEm(q, 0.10, h - 0.26, 0.12), { rBase: 0.11, rTopo: 0.11, y0: -0.05, y1: 0.05, lados: 7, aneis: 1 })
      ganchoLocal = [0.11, h - 0.14, 0.86]
    } else if (i === 1) {
      // Poste 1: mastro de madeira reforçado com ferragens, roldana e contrapeso de pedra atrás
      addCilindroOrg(banco, 'madeira', q, {
        rBase: 0.13, rTopo: 0.09, y0: -0.35, y1: h, lados: 7, aneis: 5,
        tortoX: -0.10, tortoZ: 0.08, rug: 0.09, seed: 4.2,
      })
      // Braçadeira de ferro + travessa inclinada dupla
      addCilindroOrg(banco, 'metal', quadroEm(q, -0.09, h - 0.30, 0.07), { rBase: 0.108, rTopo: 0.108, y0: -0.05, y1: 0.05, lados: 8, aneis: 1 })
      addTubo(banco, 'metal', q, [
        [-0.09, h - 0.18, -0.35],
        [-0.09, h - 0.10, 0.10],
        [-0.09, h + 0.04, 0.86],
      ], 0.024, 5)
      addTubo(banco, 'galho', q, [[-0.08, h - 0.78, 0.06], [-0.09, h - 0.05, 0.54]], 0.036, 5)
      // Corrente traseira com contrapeso de pedra
      addTubo(banco, 'metal', q, [[-0.09, h - 0.18, -0.35], [-0.09, 1.35, -0.35]], 0.012, 4)
      addTufo(banco, 'barro', quadroEm(q, -0.09, 1.20, -0.35), 0.16, 0.20, 0.15, 7.1, 6, 4)
      ganchoLocal = [-0.09, h + 0.02, 0.86]
    } else {
      // Poste 2 (beira da lagoa): inclinado para a água com seta de vigia apontando aos nenúfares!
      addCilindroOrg(banco, 'casca', q, {
        rBase: 0.14, rTopo: 0.09, y0: -0.35, y1: h, lados: 7, aneis: 5,
        tortoX: 0.04, tortoZ: 0.36, rug: 0.13, seed: 8.8,
      })
      // Braço comprido apontando para a água (+z local)
      addTubo(banco, 'galho', q, [
        [0.04, h - 0.25, 0.32],
        [0.04, h - 0.08, 0.82],
        [0.04, h - 0.14, 1.24],
      ], [0.058, 0.046, 0.035], 5)
      // Seta de tábua e ponta de ferro apontando para a lagoa!
      addTabua(banco, 'tabua', quadroEm(q, 0.04, h + 0.12, 0.62, PI * 0.5), 0.92, 0.14, 0.035, { segX: 2 })
      addCilindroOrg(banco, 'metal', quadroEm(q, 0.04, h + 0.12, 1.15, 0, PI * 0.5, 0), {
        rBase: 0.11, rTopo: 0.01, y0: -0.04, y1: 0.22, lados: 4, aneis: 1,
      })
      addCilindroOrg(banco, 'corda', quadroEm(q, 0.04, h - 0.25, 0.32), { rBase: 0.11, rTopo: 0.11, y0: -0.05, y1: 0.05, lados: 7, aneis: 1 })
      ganchoLocal = [0.04, h - 0.14, 1.22]
    }

    // Lanterna móvel pendurada no gancho (escala levemente maior para boa leitura à distância)
    const pW = q(ganchoLocal[0], ganchoLocal[1], ganchoLocal[2])
    const gLant = new T.Group()
    gLant.name = `lanterna-vigia-${i}`
    gLant.position.set(pW[0], pW[1], pW[2])
    gLant.scale.setScalar(1.25)

    const mGaiola = new T.Mesh(gaiola, matMetal)
    mGaiola.castShadow = true
    mGaiola.receiveShadow = true
    const mApagado = new T.Mesh(miolo, matApagado)
    const mAceso = new T.Mesh(miolo, matAceso)
    mAceso.visible = false
    gLant.add(mGaiola, mApagado, mAceso)
    grupo.add(gLant)

    itens.push({
      grupo: gLant,
      mApagado,
      mAceso,
      fase: rng.faixa(0, PI * 2),
      vel: rng.faixa(1.1, 1.5),
      amp: rng.faixa(0.055, 0.085),
    })

    // Luz controlada por ligada: () => boolean (começa desligada até o jogador acender com F)
    const idx = i
    luzes.push({
      x: pW[0],
      y: pW[1] - 0.38,
      z: pW[2],
      cor: 0xffb347,
      forca: 3.4,
      ligada: () => acesas[idx],
    })

    colisores.push({ x: l.x, z: l.z, r: 0.24, y0: yBase - 0.5, y1: yBase + h })
  }

  return function atualizarLanternas(t, jogo) {
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i]
      const on = Boolean(jogo?.lanternas?.has?.(i))
      acesas[i] = on
      it.mAceso.visible = on
      it.mApagado.visible = !on
      it.grupo.rotation.x = sin(t * it.vel + it.fase) * it.amp
      it.grupo.rotation.z = cos(t * it.vel * 0.85 + it.fase) * (it.amp * 0.7)
    }
  }
}
