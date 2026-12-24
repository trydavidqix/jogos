// Relógio de cuco em RELOGIO (a andar com pêndulo e ponteiros) e Engrenagem-mãe de bronze
// em ENGRENAGEM com três encaixes que se preenchem com jogo.trem.entregues e rodam no fim.
import { RELOGIO, ENGRENAGEM } from '../plano.js'
import {
  criarQuadro, quadroEm,
  BancoCor, BancoMalhas, hexLin, mistCor,
  addCaixaBoleada, addTuboArcoCor, addEsferaArcoCor, addTabua, addCilindroOrg,
  criarMatMadeiraCor, criarMatBronze, criarMatCeramica, criarMatFerro, brilhoVivo,
} from './base4.js'

const { sin, cos, PI } = Math

const COR_CUCO_MAD = hexLin(0x7c4e2a)
const COR_CUCO_TELHA = hexLin(0x523118)
const COR_MOSTRADOR = hexLin(0xefe6cc)
const COR_MARCA = hexLin(0x28211b)

/** Constrói o relógio de cuco e a engrenagem-mãe; devolve o atualizador. */
export function construirEngrenagemERelogio(ctx) {
  const atRelogio = construirRelogioCuco(ctx)
  const atEngrenagem = construirEngrenagemMae(ctx)
  return function atualizarEngRel(t, dt, jogo) {
    atRelogio(t)
    atEngrenagem(t, dt, jogo)
  }
}

/** Relógio de cuco na parede norte (RELOGIO): casinha esculpida, ponteiros, pêndulo e pinhas. */
function construirRelogioCuco(ctx) {
  const { T, mats, cozinha } = ctx
  const rx = RELOGIO.x, ry = RELOGIO.y, rz = RELOGIO.z + 0.55, r = RELOGIO.r
  const q = criarQuadro(rx, ry, rz, 0, 0, 0)

  const bMad = new BancoCor()
  const bCer = new BancoCor()
  const bFer = new BancoMalhas()

  // Casinha do relógio + telhadinho de duas águas + janelinha do cuco no topo
  addCaixaBoleada(bMad, quadroEm(q, 0, 0, 0), r * 1.9, r * 2.3, 1.3, 0.14, COR_CUCO_MAD)
  addCaixaBoleada(bMad, quadroEm(q, -r * 0.72, r * 1.48, 0.15, 0, 0, 0.62), r * 1.65, 0.36, 1.9, 0.08, COR_CUCO_TELHA)
  addCaixaBoleada(bMad, quadroEm(q, r * 0.72, r * 1.48, 0.15, 0, 0, -0.62), r * 1.65, 0.36, 1.9, 0.08, COR_CUCO_TELHA)
  addCaixaBoleada(bMad, quadroEm(q, 0, r * 0.92, 0.68), 0.95, 0.95, 0.25, 0.06, COR_MARCA)

  // Mostrador redondo claro + 12 marcas de horas
  addTuboArcoCor(bCer, quadroEm(q, 0, -0.2, 0.68, 0, PI * 0.5, 0), [[0, 0, 0], [0, 0.14, 0]], r * 0.76, 18, () => COR_MOSTRADOR)
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * PI * 2
    addEsferaArcoCor(bCer, quadroEm(q, sin(a) * r * 0.60, -0.2 + cos(a) * r * 0.60, 0.84), 0.09, 0.09, 0.05, () => COR_MARCA, 6, 4)
  }

  // Duas correntes + pesos em forma de pinha pendurados embaixo
  for (const sx of [-0.95, 0.95]) {
    addCilindroOrg(bFer, 'f', quadroEm(q, sx, -r * 1.15, 0), { rBase: 0.04, rTopo: 0.04, y0: -4.2, y1: 0, lados: 5, aneis: 1 })
    addEsferaArcoCor(bMad, quadroEm(q, sx, -r * 1.15 - 4.4, 0), 0.34, 0.68, 0.34, () => COR_CUCO_TELHA, 8, 5)
  }

  const mMad = bMad.finalizar(T, criarMatMadeiraCor(T, mats, 0.25), 'relogio-caixa', { sombra: true, recebeSombra: true })
  const mCer = bCer.finalizar(T, criarMatCeramica(T, 0.35), 'relogio-mostrador', { sombra: false, recebeSombra: true })
  const matFerro = criarMatFerro(T)
  const resFer = bFer.finalizar(T, { f: matFerro })
  if (mMad) cozinha.add(mMad)
  if (mCer) cozinha.add(mCer)
  cozinha.add(resFer.grupo)

  // Ponteiros móveis (hora e minuto)
  const matBronze = criarMatBronze(T)
  const criarPonteiro = (comp, larg, zOff) => {
    const b = new BancoMalhas()
    addTabua(b, 'b', criarQuadro(0, comp * 0.45, 0, 0, 0, PI * 0.5), comp, larg, 0.08, { segX: 1 })
    const g = new T.Group()
    g.position.set(rx, ry - 0.2, rz + zOff)
    g.add(b.finalizar(T, { b: matFerro }).grupo)
    cozinha.add(g)
    return g
  }
  const pontHora = criarPonteiro(r * 0.46, 0.14, 0.88)
  const pontMin = criarPonteiro(r * 0.66, 0.10, 0.94)

  // Pêndulo móvel balançando embaixo da casinha
  const bPend = new BancoMalhas()
  addCilindroOrg(bPend, 'b', criarQuadro(0, -2.5, 0), { rBase: 0.055, rTopo: 0.055, y0: -2.4, y1: 2.5, lados: 6, aneis: 1 })
  addCilindroOrg(bPend, 'b', criarQuadro(0, -4.9, 0, 0, PI * 0.5, 0), { rBase: 0.62, rTopo: 0.62, y0: -0.10, y1: 0.10, lados: 12, aneis: 1 })
  const pendGrupo = new T.Group()
  pendGrupo.name = 'relogio-pendulo'
  pendGrupo.position.set(rx, ry - r * 1.05, rz + 0.25)
  pendGrupo.add(bPend.finalizar(T, { b: matBronze }).grupo)
  cozinha.add(pendGrupo)

  return function atualizarRelogio(t) {
    pendGrupo.rotation.z = sin(t * 2.8) * 0.26
    pontMin.rotation.z = -t * 0.35
    pontHora.rotation.z = -t * 0.03 - 1.1
  }
}

/**
 * Engrenagem-mãe monumental de bronze em ENGRENAGEM (parede leste, rumo = -PI/2):
 * 24 dentes reais, 3 encaixes que se preenchem com jogo.trem.entregues (0..3) e rodam quando completa!
 */
function construirEngrenagemMae(ctx) {
  const { T, cozinha, luzes } = ctx
  const ex = ENGRENAGEM.x, ey = ENGRENAGEM.y, ez = ENGRENAGEM.z, R = ENGRENAGEM.r
  const matBronze = criarMatBronze(T)

  // Eixo fixo engastado na parede leste
  const bBase = new BancoMalhas()
  const qParede = criarQuadro(ex + 0.65, ey, ez, ENGRENAGEM.rumo, 0, 0)
  addCilindroOrg(bBase, 'b', quadroEm(qParede, 0, 0, 0, 0, PI * 0.5, 0), { rBase: 1.45, rTopo: 1.25, y0: -0.8, y1: 1.4, lados: 12, aneis: 2 })
  cozinha.add(bBase.finalizar(T, { b: matBronze }).grupo)

  // Grupo giratório principal da Engrenagem-mãe (face olhando para +z local -> -x mundo!)
  const engGrupo = new T.Group()
  engGrupo.name = 'cozinha-engrenagem-mae'
  engGrupo.position.set(ex, ey, ez)
  engGrupo.rotation.y = ENGRENAGEM.rumo
  cozinha.add(engGrupo)

  const bRoda = new BancoMalhas()
  montarRodaDentada(bRoda, 'b', R, 24, 0.72, 6)
  // 3 aros de encaixe vazados a 120° esperando as engrenagens do trenzinho!
  const rEnc = R * 0.56
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2 + PI * 0.5
    const qE = criarQuadro(cos(a) * rEnc, sin(a) * rEnc, 0.36, 0, PI * 0.5, 0)
    addCilindroOrg(bRoda, 'b', qE, { rBase: 1.32, rTopo: 1.26, y0: -0.18, y1: 0.22, lados: 12, aneis: 1 })
  }
  engGrupo.add(bRoda.finalizar(T, { b: matBronze }).grupo)

  // 3 engrenagens de bronze entregues (aparecem uma a uma quando entregues >= 1, 2, 3!)
  const matPecaBrilho = brilhoVivo(new T.MeshStandardMaterial({
    color: 0xa67a32, emissive: 0xffb840, emissiveIntensity: 0.55, roughness: 0.36, metalness: 0.72,
  }), 0.22, 1.45)

  const pecas = []
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2 + PI * 0.5
    const bP = new BancoMalhas()
    montarRodaDentada(bP, 'p', 1.22, 10, 0.44, 4)
    const gP = new T.Group()
    gP.name = `engrenagem-encaixe-${k}`
    gP.position.set(cos(a) * rEnc, sin(a) * rEnc, 0.62)
    gP.add(bP.finalizar(T, { p: matPecaBrilho }).grupo)
    gP.visible = false
    engGrupo.add(gP)
    pecas.push(gP)
  }

  // Roda secundária menor engrenada acima à esquerda (gira no sentido inverso no fim!)
  const bSat = new BancoMalhas()
  montarRodaDentada(bSat, 'b', 2.4, 12, 0.55, 5)
  const satGrupo = new T.Group()
  satGrupo.name = 'cozinha-engrenagem-sat'
  satGrupo.position.set(ex, ey + R * 0.92, ez - R * 1.05)
  satGrupo.rotation.y = ENGRENAGEM.rumo
  satGrupo.add(bSat.finalizar(T, { b: matBronze }).grupo)
  cozinha.add(satGrupo)

  let completa = false
  luzes.push({ x: ex - 3.5, y: ey, z: ez, cor: 0xffbf58, forca: 3.4, ligada: () => completa })

  let angRoda = 0
  return function atualizarEngrenagem(t, dt, jogo) {
    const ent = jogo?.trem?.entregues ?? 0
    completa = ent >= 3 || (jogo?.pas ?? 0) > 0.05
    for (let k = 0; k < 3; k++) {
      pecas[k].visible = ent > k
    }
    if (completa) {
      const passo = (dt || 0.016) * 0.85
      angRoda += passo
      engGrupo.rotation.z = angRoda
      satGrupo.rotation.z = -angRoda * 2.0
      for (let k = 0; k < 3; k++) pecas[k].rotation.z = -angRoda * 1.5
      matPecaBrilho.emissiveIntensity = 0.85 + sin(t * 3.0) * 0.25
    } else {
      matPecaBrilho.emissiveIntensity = 0.55
    }
  }
}

/** Constrói uma roda dentada real no plano XY (eixo Z) com aro, dentes trapezoidais, raios e cubo. */
function montarRodaDentada(banco, chave, raio, nDentes, esp, nRaios) {
  const q0 = criarQuadro(0, 0, 0)
  // Aro externo em anel de segmentos
  const rInt = raio * 0.78, rMed = raio * 0.88
  const compSeg = (2 * PI * rMed) / nDentes
  for (let i = 0; i < nDentes; i++) {
    const a = (i / nDentes) * PI * 2
    // Segmento do aro
    addTabua(banco, chave, quadroEm(q0, cos(a) * rMed, sin(a) * rMed, 0, 0, 0, a + PI * 0.5), compSeg * 1.06, raio - rInt, esp, { segX: 1 })
    // Dente saliente radial
    addTabua(banco, chave, quadroEm(q0, cos(a) * (raio + raio * 0.07), sin(a) * (raio + raio * 0.07), 0, 0, 0, a), raio * 0.18, compSeg * 0.48, esp * 0.92, { segX: 1 })
  }
  // Cubo central + raios
  addCilindroOrg(banco, chave, quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), { rBase: raio * 0.24, rTopo: raio * 0.22, y0: -esp * 0.65, y1: esp * 0.65, lados: 12, aneis: 1 })
  for (let k = 0; k < nRaios; k++) {
    const a = (k / nRaios) * PI * 2
    addTabua(banco, chave, quadroEm(q0, cos(a) * (raio * 0.48), sin(a) * (raio * 0.48), 0, 0, 0, a), raio * 0.68, raio * 0.11, esp * 0.65, { segX: 1 })
  }
}
