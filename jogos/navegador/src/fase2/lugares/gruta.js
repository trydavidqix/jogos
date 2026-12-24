// Gruta das Correntes (GRUTA): corredor abobadado de rocha azul-esverdeada fresca,
// desde a boca atrás da cascata (z = -42, com laje sob o ribeiro) até à varanda sobre o mar.
// Normais apontam PARA DENTRO (FrontSide): sem buracos para o céu nem faces na frente da câmera.
// Detalhe de perto (câmera a 4-5 m, y ~ 2 m): estalactites, raízes penduradas, cristais e fungos brilhantes.
import { GRUTA, larguraGruta, FENDA, RODA, PONTE } from '../plano.js'
import {
  criarRng, criarQuadro, quadroEm,
  addTubo, addCilindroOrg, addTufo,
  BancoCor, hexLin, mistCor, addCristalCor,
  criarMatRochaGruta, criarMatCristalGruta,
} from './base2.js'

const { sin, cos, atan2, hypot, max, min, abs, PI } = Math

// Paleta da rocha da gruta (fresca azul-esverdeada/ardósia, NUNCA quase preta!)
const COR_ROCHA_MEIO = hexLin(0x6e888d)
const COR_ROCHA_TETO = hexLin(0x5e7880)
const COR_ROCHA_BASE = hexLin(0x57756a)
const COR_ROCHA_BOCA = hexLin(0x888978)
const COR_ROCHA_CLARA = hexLin(0x869fa3)

// Cristais e fungos bioluminescentes verde-azulados
const COR_CRIST_BASE = hexLin(0x0c4a48)
const COR_CRIST_PONTA = hexLin(0x8ffce6)
const COR_FUNGO_CAP = hexLin(0x5ef5d4)
const COR_FUNGO_PE = hexLin(0x3a9484)

/** Constrói a gruta completa: abóbada interna, portal da boca/ribeiro, estalactites, raízes, cristais e fungos. */
export function construirGruta(ctx) {
  const { T, mats, grupo, banco, inst, luzes } = ctx
  const rng = criarRng(8842)

  // 1. Amostra suave da espinha da gruta (estende um pouco na boca para vedar atrás da cascata)
  const nSec = 46
  const secoes = amostrarEspinha(nSec)

  // 2. Abóbada principal da rocha (FrontSide, NORMAIS PARA DENTRO!)
  const bRocha = new BancoCor()
  construirAbobadaInterna(bRocha, secoes)
  construirPortalBocaELaje(bRocha, secoes)
  construirArcoSaida(bRocha, secoes)

  const matRocha = criarMatRochaGruta(T, mats)
  const meshGruta = bRocha.finalizar(T, matRocha, 'gruta-rocha', { sombra: true, recebeSombra: true })
  if (meshGruta) {
    meshGruta.frustumCulled = false // grande estrutura envolvente; evita recorte indevido dentro da gruta
    grupo.add(meshGruta)
  }

  // 3. Estalactites rochosas no teto + colunas/estalagmites nas laterais externas (fora da passagem!)
  const bEstal = new BancoCor()
  construirEstalactites(bEstal, secoes, rng)
  const meshEstal = bEstal.finalizar(T, matRocha, 'gruta-estalactites', { sombra: false, recebeSombra: true })
  if (meshEstal) grupo.add(meshEstal)

  // 4. Raízes penduradas do teto nas laterais (evitando o eixo central da câmera!)
  construirRaizesGruta(banco, secoes, rng)

  // 5. Cristais verde-azulados e fungos bioluminescentes nas paredes e fendas
  const bCristais = new BancoCor()
  const bFungos = new BancoCor()
  construirCristaisEFungos(bCristais, bFungos, secoes, luzes, rng)

  const meshCrist = bCristais.finalizar(T, criarMatCristalGruta(T, 1.5), 'gruta-cristais', { sombra: false, recebeSombra: false })
  if (meshCrist) grupo.add(meshCrist)
  const meshFung = bFungos.finalizar(T, criarMatCristalGruta(T, 1.2), 'gruta-fungos', { sombra: false, recebeSombra: false })
  if (meshFung) grupo.add(meshFung)

  // 6. Duas lanternas quentes antigas dentro da gruta (sobre a roda e junto à ponte) para contraste!
  const lanternasGruta = [
    { x: RODA.x + 0.6, y: RODA.y + 3.4, z: RODA.z + 1.2 },
    { x: PONTE.x + 4.4, y: PONTE.y + 3.5, z: PONTE.z + 2.0 },
  ]
  for (let k = 0; k < lanternasGruta.length; k++) {
    const l = lanternasGruta[k]
    // Corrente de ferro subindo até o teto
    addTubo(banco, 'metal', (x, y, z) => [x, y, z], [[l.x, l.y, l.z], [l.x, 10.1, l.z]], 0.016, 4)
    inst.lanternas.push({ x: l.x, y: l.y, z: l.z, fase: k * 2.3 + 0.5, vel: 1.05, amp: 0.045 })
    luzes.push({ x: l.x, y: l.y - 0.35, z: l.z, cor: 0xffaa48, forca: 3.1 })
  }
}

/** Suaviza a polilinha da gruta em N seções com tangente T, direita R, meia-largura l e altura de teto. */
function amostrarEspinha(nSec) {
  // Catmull-Rom 2D ao longo dos segmentos originais de GRUTA.linha
  const base = GRUTA.linha
  const nSeg = base.length - 1
  const ptLinha = (t) => {
    const f = max(0, min(1, t)) * nSeg
    const i = min(nSeg - 1, Math.floor(f))
    const u = f - i
    const p0 = base[max(0, i - 1)]
    const p1 = base[i]
    const p2 = base[i + 1]
    const p3 = base[min(nSeg, i + 2)]
    const u2 = u * u, u3 = u2 * u
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3)
    return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]
  }

  const pts = []
  for (let j = 0; j <= nSec; j++) {
    const t = j / nSec
    const p = ptLinha(t)
    // Estende a primeira seção 0.7 m para sul (+z) para encaixar logo atrás da cascata em z = -42.4
    const x = p[0]
    const z = j === 0 ? p[1] + 0.7 : p[1]
    pts.push({ x, z, t })
  }

  const secoes = []
  let comp = 0
  for (let j = 0; j <= nSec; j++) {
    const p = pts[j]
    const pA = pts[max(0, j - 1)]
    const pB = pts[min(nSec, j + 1)]
    let tx = pB.x - pA.x, tz = pB.z - pA.z
    const tm = hypot(tx, tz) || 1
    tx /= tm; tz /= tm
    // R = T x Up = (tx, 0, tz) x (0, 1, 0) = (-tz, 0, tx)... CONFERIR!
    // (tx, 0, tz) x (0, 1, 0): x = 0*0 - tz*1 = -tz; y = 0; z = tx*1 - 0*0 = +tx!
    // Teste na boca: T = (0, 0, -1) => R = (+1, 0, 0) = +x (direita/leste)! EXATO!
    const rx = -tz, rz = tx
    if (j > 0) comp += hypot(p.x - pA.x, p.z - pA.z)

    const l = larguraGruta(p.t)
    // Largura da abóbada ultrapassa o declive do heightfield (l + 0.9) para vedar sem frestas
    const meiaLarg = l + .7
    // Teto: 9.25 m na boca (abaixo do ribeiro em 10.45 m!), sobe até 10.5 m no salão da fenda/ponte!
    const bojoSalao = sin(p.t * PI) * 1.25
    const yTeto = max(GRUTA.teto + 0.25, 9.25 + bojoSalao)
    // Base da parede desce bem abaixo do chão (e abaixo da fenda em x in [-18, -8]!)
    const naFenda = p.x > FENDA.x0 - 2.5 && p.x < FENDA.x1 + 2.5 && p.z < -52
    const yBase = naFenda ? FENDA.fundo - 1.2 : GRUTA.chao - 1.35

    secoes.push({ x: p.x, z: p.z, t: p.t, tx, tz, rx, rz, l, meiaLarg, yTeto, yBase, comp })
  }
  return secoes
}

/** Abóbada interna contínua: normais apontam ESTRITAMENTE PARA DENTRO (winding: dP/di x dP/dj). */
function construirAbobadaInterna(bRocha, secoes) {
  const nSec = secoes.length - 1
  const segArco = 22
  const passo = segArco + 1
  const pos = [], uv = [], cor = [], idx = []

  for (let j = 0; j <= nSec; j++) {
    const s = secoes[j]
    const hArco = s.yTeto - s.yBase
    let perim = 0, ant = null
    for (let i = 0; i <= segArco; i++) {
      const f = i / segArco // 0 = parede direita baixa, 0.5 = teto, 1 = parede esquerda baixa
      const th = f * PI     // 0 -> PI
      const ct = cos(th), st = sin(th)

      // Perfil orgânico de caverna: base mais vertical, ombros largos, teto abobadado com costelas rochosas
      const costela = 0.28 * sin(s.comp * 0.55 + th * 2.0) + 0.18 * cos(s.comp * 1.15 - th * 5.0)
      const estrato = 0.22 * sin(th * 7.0 + s.comp * 0.25)
      // Reduz o relevo exatamente na boca e na saída para um portal limpo
      const kRel = min(1, s.t * 9) * min(1, (1 - s.t) * 9)
      const rel = (costela + estrato) * kRel

      // Na zona central (teto), garante y >= GRUTA.teto + 0.15 mesmo com relevo!
      const distLat = (s.meiaLarg + rel * 0.85) * ct
      let y = s.yBase + Math.pow(st, 0.72) * hArco + rel * 0.55 * st
      if (st > 0.75) y = max(GRUTA.teto + 0.20, y)
      // Na boca (j <= 2), garante que não fura o leito do ribeiro (10.45 m) acima!
      if (j <= 2) y = min(10.0, y)

      const wx = s.x + s.rx * distLat
      const wz = s.z + s.rz * distLat
      pos.push(wx, y, wz)
      if (ant) perim += hypot(distLat - ant[0], y - ant[1])
      ant = [distLat, y]
      uv.push(perim, s.comp)

      // Cor orgânica nos vértices (sempre fresca e legível, nunca quase preta!)
      let c = mistCor(COR_ROCHA_BASE, COR_ROCHA_MEIO, min(1, st * 1.4))
      if (st > 0.65) c = mistCor(c, COR_ROCHA_TETO, (st - 0.65) / 0.35 * 0.65)
      if (rel > 0.12) c = mistCor(c, COR_ROCHA_CLARA, min(1, (rel - 0.12) * 1.6))
      // Clareamento quente perto da boca e da varanda (luz indireta do exterior!)
      const pertoEntrada = max(0, 1 - s.t * 5.5) + max(0, 1 - (1 - s.t) * 5.5)
      if (pertoEntrada > 0) c = mistCor(c, COR_ROCHA_BOCA, min(0.8, pertoEntrada * 0.7))
      cor.push(c[0], c[1], c[2])
    }
  }

  // Winding PARA DENTRO provado matematicamente: (p00, p10, p11) e (p00, p11, p01)
  // onde p00=(j,i), p10=(j,i+1) [+dP/di], p01=(j+1,i) [+dP/dj]
  for (let j = 0; j < nSec; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < segArco; i++) {
      idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
    }
  }
  bRocha.anexar(pos, uv, cor, idx)
}

/**
 * Portal frontal da boca (atrás da cascata, face voltada para +z) + laje rochosa sob o ribeiro de cima.
 * Fecha completamente a testa entre o teto da gruta (9.25 m) e o planalto (11.2 m), sem buracos pro céu!
 */
function construirPortalBocaELaje(bRocha, secoes) {
  const s0 = secoes[0]
  const seg = 18
  const passo = seg + 1
  const pos = [], uv = [], cor = [], idx = []
  const hArco = s0.yTeto - s0.yBase

  // Anel frontal ligando a borda da boca interna (an=0) a uma moldura externa larga encaixada no paredão (an=1)
  for (let an = 0; an <= 1; an++) {
    for (let i = 0; i <= seg; i++) {
      const f = i / seg
      const th = f * PI
      const ct = cos(th), st = sin(th)
      const rInt = s0.meiaLarg
      const rExt = s0.meiaLarg + 3.2
      const distLat = (an === 0 ? rInt : rExt) * ct
      const yInt = min(10.0, s0.yBase + Math.pow(st, 0.72) * hArco)
      // Borda externa acompanha o paredão, mas baixa ligeiramente no meio (10.35 m) para o ribeiro passar por cima!
      const calhaRibeiro = st > 0.7 ? (st - 0.7) / 0.3 * 1.15 : 0
      const yExt = an === 0 ? yInt : max(yInt + 0.45, 11.45 - calhaRibeiro)
      const zFace = s0.z + (an === 0 ? 0 : 0.45)
      const wx = s0.x + s0.rx * distLat
      const wz = zFace + s0.rz * distLat
      pos.push(wx, an === 0 ? yInt : yExt, wz)
      uv.push(wx * 0.4, (an === 0 ? yInt : yExt) * 0.4)
      const c = mistCor(COR_ROCHA_MEIO, COR_ROCHA_BOCA, 0.55 + an * 0.25)
      cor.push(c[0], c[1], c[2])
    }
  }
  // Face voltada para +z (sul, quem olha do poço para a cascata):
  // an=0 -> an=1 sobe/abre (+out); i cresce da direita (+x) para esquerda (-x)
  // (+out) x (-x) para topo (+y)x(-x) = (+z)! Logo (r0+i, r1+i, r1+i+1) e (r0+i, r1+i+1, r0+i+1)
  for (let i = 0; i < seg; i++) {
    idx.push(i, passo + i, passo + i + 1, i, passo + i + 1, i + 1)
  }
  bRocha.anexar(pos, uv, cor, idx)

  // Laje superior (teto externo visto de cima, onde corre o ribeiro acima da boca: z de -41.5 a -49)
  const pL = [], uL = [], cL = [], iL = []
  const nu = 8, nv = 6, passL = nu + 1
  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    const s = secoes[Math.min(secoes.length - 1, Math.round(v * 7))]
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      const off = (u - 0.5) * (s.meiaLarg * 2.5)
      const wx = s.x + s.rx * off
      const wz = s.z + s.rz * off
      // Leito suave do ribeiro descendo ligeiramente no centro (y ≈ 10.35)
      const calha = -0.35 * cos((u - 0.5) * PI)
      const wy = 10.65 + calha
      pL.push(wx, wy, wz)
      uL.push(wx * 0.4, wz * 0.4)
      cL.push(COR_ROCHA_BOCA[0], COR_ROCHA_BOCA[1], COR_ROCHA_BOCA[2])
    }
  }
  // Normal +y (para cima): u cresce (+x), v cresce (-z) => (+x) x (-z) = (+y)!
  for (let j = 0; j < nv; j++) {
    const r0 = j * passL, r1 = (j + 1) * passL
    for (let i = 0; i < nu; i++) iL.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
  }
  bRocha.anexar(pL, uL, cL, iL)
}

/** Arco rochoso natural na saída da gruta para a varanda MIRANTE (sem frestas para o céu). */
function construirArcoSaida(bRocha, secoes) {
  const sF = secoes[secoes.length - 1]
  const seg = 18, passo = seg + 1
  const pos = [], uv = [], cor = [], idx = []
  const hArco = sF.yTeto - sF.yBase

  for (let an = 0; an <= 1; an++) {
    for (let i = 0; i <= seg; i++) {
      const f = i / seg
      const th = f * PI
      const ct = cos(th), st = sin(th)
      const distLat = (an === 0 ? sF.meiaLarg : sF.meiaLarg + 3.4) * ct
      const yInt = sF.yBase + Math.pow(st, 0.72) * hArco
      const yExt = an === 0 ? yInt : max(yInt + 0.5, 11.4)
      const avanco = an === 0 ? 0 : 0.45
      const wx = sF.x + sF.tx * avanco + sF.rx * distLat
      const wz = sF.z + sF.tz * avanco + sF.rz * distLat
      pos.push(wx, an === 0 ? yInt : yExt, wz)
      uv.push(f * 10, (an === 0 ? yInt : yExt) * 0.4)
      const c = mistCor(COR_ROCHA_MEIO, COR_ROCHA_BOCA, 0.6)
      cor.push(c[0], c[1], c[2])
    }
  }
  // Face voltada para +T (para fora da gruta, olhando da varanda para trás!)
  // No topo: an=0->1 sobe (+Up); i cresce de +R para -R (-R).
  // (-R) x (+Up) = -(-T) = +T! Logo (r0+i, r0+i+1, r1+i+1) e (r0+i, r1+i+1, r1+i)
  for (let i = 0; i < seg; i++) {
    idx.push(i, i + 1, passo + i + 1, i, passo + i + 1, passo + i)
  }
  bRocha.anexar(pos, uv, cor, idx)
}

/** Estalactites no teto (sempre acima de y = 6.6 m no eixo para câmera limpa!) + estalagmites nas bordas. */
function construirEstalactites(bEstal, secoes, rng) {
  for (let j = 2; j < secoes.length - 2; j++) {
    const s = secoes[j]
    const nEst = j % 2 === 0 ? 2 : 1
    for (let k = 0; k < nEst; k++) {
      // Distribui pelo arco superior (0.20*PI .. 0.80*PI)
      const th = rng.faixa(0.22 * PI, 0.78 * PI)
      const ct = cos(th), st = sin(th)
      const distLat = (s.meiaLarg - 0.15) * ct
      const hArco = s.yTeto - s.yBase
      const yTopo = s.yBase + Math.pow(st, 0.72) * hArco + 0.15
      // Mais curta no centro (ponta >= 6.8 m), mais longa nas laterais!
      const compMax = abs(ct) < 0.45 ? max(0.8, yTopo - 6.8) : rng.faixa(1.4, 2.8)
      const comp = min(compMax, rng.faixa(0.75, 2.4))
      const rBase = rng.faixa(0.14, 0.36)
      const wx = s.x + s.rx * distLat
      const wz = s.z + s.rz * distLat
      addConeRocha(bEstal, wx, yTopo, wz, rBase, -comp, 6, COR_ROCHA_TETO, COR_ROCHA_CLARA)
    }

    // Estalagmite discreta colada bem na borda da parede (fora da área caminhável!)
    if (j % 3 === 0) {
      const lado = j % 6 === 0 ? 1 : -1
      const wx = s.x + s.rx * lado * (s.meiaLarg - 0.35)
      const wz = s.z + s.rz * lado * (s.meiaLarg - 0.35)
      if (wx > FENDA.x0 - 1 && wx < FENDA.x1 + 1 && wz < -52) continue
      addConeRocha(bEstal, wx, GRUTA.chao - 0.25, wz, rng.faixa(0.24, 0.42), rng.faixa(0.85, 1.85), 6, COR_ROCHA_BASE, COR_ROCHA_CLARA)
    }
  }
}

/** Cone rochoso irregular (para cima se comp > 0, pendurado para baixo se comp < 0), faces para fora. */
function addConeRocha(b, ox, oy, oz, rBase, comp, lados, corBase, corPonta) {
  const segs = 3
  const pos = [], uv = [], cor = [], idx = []
  const passo = lados + 1
  const desce = comp < 0
  for (let j = 0; j <= segs; j++) {
    const t = j / segs
    const y = oy + comp * t
    const r = max(0.015, rBase * Math.pow(1 - t, 1.25))
    const c = mistCor(corBase, corPonta, t)
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const mod = 1 + 0.16 * sin(a * 3 + ox + j)
      pos.push(ox + cos(a) * r * mod, y, oz - sin(a) * r * mod)
      uv.push((i / lados) * rBase * 6, abs(comp) * t)
      cor.push(c[0], c[1], c[2])
    }
  }
  for (let j = 0; j < segs; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < lados; i++) {
      if (!desce) idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
      else idx.push(r0 + i, r1 + i + 1, r0 + i + 1, r0 + i, r1 + i, r1 + i + 1)
    }
  }
  b.anexar(pos, uv, cor, idx)
}

/** Raízes penduradas do teto nas laterais da gruta (mantendo o centro limpo para a câmera!). */
function construirRaizesGruta(banco, secoes, rng) {
  const qId = (x, y, z) => [x, y, z]
  for (let j = 2; j < secoes.length - 3; j += 2) {
    const s = secoes[j]
    for (const lado of [-1, 1]) {
      if (rng() > 0.65) continue
      const th = lado > 0 ? rng.faixa(0.18 * PI, 0.34 * PI) : rng.faixa(0.66 * PI, 0.82 * PI)
      const distLat = (s.meiaLarg - 0.25) * cos(th)
      const hArco = s.yTeto - s.yBase
      const yIni = s.yBase + Math.pow(sin(th), 0.72) * hArco + 0.1
      const wx = s.x + s.rx * distLat
      const wz = s.z + s.rz * distLat
      const comp = rng.faixa(1.8, 3.6)
      const pts = [], rs = []
      for (let k = 0; k <= 5; k++) {
        const f = k / 5
        pts.push([
          wx + sin(f * PI * 2.2 + j) * 0.16,
          yIni - comp * f,
          wz + cos(f * PI * 1.9 + j) * 0.16,
        ])
        rs.push(0.068 * (1 - f * 0.72))
      }
      addTubo(banco, 'casca', qId, pts, rs, 5, { rug: 0.14 })
    }
  }
}

/** Cristais verde-azulados facetados e fungos bioluminescentes nas paredes + 3 luzes frias da gruta. */
function construirCristaisEFungos(bCristais, bFungos, secoes, luzes, rng) {
  const idxLuz = [11, 24, 37] // 3 aglomerados grandes que também emitem luz ciano na gruta!

  for (let j = 3; j < secoes.length - 3; j += 2) {
    const s = secoes[j]
    const lado = j % 4 === 1 ? 1 : -1
    const naFenda = s.x > FENDA.x0 - 1.5 && s.x < FENDA.x1 + 1.5 && s.z < -52
    const yBaseParede = naFenda ? 2.9 : GRUTA.chao + rng.faixa(0.35, 2.2)

    // Aglomerado de 3 a 5 cristais verde-azulados saindo da parede para dentro
    const wx = s.x + s.rx * lado * (s.meiaLarg - 0.45)
    const wz = s.z + s.rz * lado * (s.meiaLarg - 0.45)
    const angDentro = atan2(-s.rx * lado, -s.rz * lado)
    const q = criarQuadro(wx, yBaseParede, wz, angDentro, 0.55 + rng.faixa(-0.15, 0.25), 0)
    const grande = idxLuz.includes(j)
    const nPris = grande ? 5 : 3
    for (let k = 0; k < nPris; k++) {
      const esc = grande ? rng.faixa(1.1, 1.5) : rng.faixa(0.65, 1.05)
      const qP = quadroEm(q, rng.faixa(-0.22, 0.22), rng.faixa(-0.12, 0.18), rng.faixa(-0.15, 0.15), rng.faixa(0, PI), rng.faixa(-0.4, 0.4), rng.faixa(-0.4, 0.4))
      addCristalCor(bCristais, qP, 0.12 * esc, 0.72 * esc, COR_CRIST_BASE, COR_CRIST_PONTA, 6)
    }

    if (grande) {
      // Luz ciano-esverdeada fresca dos cristais grandes para iluminar o corredor!
      luzes.push({
        x: s.x + s.rx * lado * (s.meiaLarg - 1.4),
        y: yBaseParede + 0.85,
        z: s.z + s.rz * lado * (s.meiaLarg - 1.4),
        cor: 0x3ce8c4,
        forca: 2.9,
      })
    }

    // Grupinhos de fungos brilhantes no lado oposto (altura dos olhos/câmera!)
    const ladoF = -lado
    const fx = s.x + s.rx * ladoF * (s.meiaLarg - 0.38)
    const fz = s.z + s.rz * ladoF * (s.meiaLarg - 0.38)
    const fy = GRUTA.chao + rng.faixa(0.65, 2.4)
    const qF = criarQuadro(fx, fy, fz, atan2(-s.rx * ladoF, -s.rz * ladoF), 0, 0)
    for (let m = 0; m < 3; m++) {
      const sc = rng.faixa(0.7, 1.35)
      const qM = quadroEm(qF, rng.faixa(-0.30, 0.30), rng.faixa(-0.18, 0.18), 0.12, 0, rng.faixa(0.1, 0.35), 0)
      addFungoBrilhante(bFungos, qM, 0.14 * sc, 0.24 * sc)
    }
  }
}

/** Cogumelinho bioluminescente de caverna (caule fino + chapéu arredondado brilhante). */
function addFungoBrilhante(b, q, rChap, h) {
  const segU = 7, segV = 3
  const pos = [], uv = [], cor = [], idx = []
  const passo = segU + 1

  // Caule fino
  for (let j = 0; j <= 1; j++) {
    const y = j * h * 0.75
    const r = rChap * (j === 0 ? 0.22 : 0.16)
    for (let i = 0; i <= segU; i++) {
      const a = (i / segU) * PI * 2
      const p = q(cos(a) * r, y, -sin(a) * r)
      pos.push(p[0], p[1], p[2])
      uv.push(i / segU, j)
      cor.push(COR_FUNGO_PE[0], COR_FUNGO_PE[1], COR_FUNGO_PE[2])
    }
  }
  for (let i = 0; i < segU; i++) idx.push(i, i + 1, passo + i + 1, i, passo + i + 1, passo + i)

  // Chapéu brilhante
  const off = pos.length / 3
  for (let j = 0; j <= segV; j++) {
    const phi = (j / segV) * (PI * 0.65)
    const sp = sin(phi), cp = cos(phi)
    for (let i = 0; i <= segU; i++) {
      const a = (i / segU) * PI * 2
      const p = q(cos(a) * sp * rChap, h * 0.72 + cp * rChap * 0.62, -sin(a) * sp * rChap)
      pos.push(p[0], p[1], p[2])
      uv.push(i / segU, j / segV)
      const c = mistCor(COR_FUNGO_CAP, COR_CRIST_PONTA, 1 - j / segV)
      cor.push(c[0], c[1], c[2])
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = off + j * passo, r1 = off + (j + 1) * passo
    for (let i = 0; i < segU; i++) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
  }
  b.anexar(pos, uv, cor, idx)
}
