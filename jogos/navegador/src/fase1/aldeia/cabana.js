// Cabanas do Porto das Velas: cascos de barco virados, paredes trançadas de galhos finos,
// portas redondas com raízes torcidas, janelas acesas, beirais de palha desfiada, musgo e trepadeiras.
import { CABANAS } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo, addGrade,
} from './base.js'

const { sin, cos, sqrt, hypot, abs, min, max, atan2, PI } = Math

// Paletas suaves para instanceColor (multiplicam a textura do material sem escurecer demais)
const TONS_GALHO = [0xffffff, 0xe8d9c4, 0xd4be9f, 0xc2ab8e, 0xeadec8, 0xb8a388, 0xd9cdb6]
const TONS_PALHA = [0xffffff, 0xf2e3be, 0xdec896, 0xccb580, 0xead9ad, 0xc5b28a]
const TONS_FOLHA = [0xffffff, 0xe2f0cc, 0xc7deab, 0xd9e8b8, 0xb8cf96, 0xebf2c4]
const TONS_BOIA = [0xd4a373, 0xc87d55, 0xe2c290, 0x5c7f99, 0xb86246, 0xd9b382]

// Personalidade única de cada uma das 6 cabanas de CABANAS
const PERFIS = [
  // 0: (-12.5, 43) — esquerda sul, bem visível na chegada
  { angCasco: 1.35, tortoX: 0.24, tortoZ: -0.14, chamineLado: -1, janelas: [-0.95, 1.05, 2.2], temVaranda: true, redeLado: 1, prioLuz: 9 },
  // 1: (-14.5, 31) — grande casa oeste da praça
  { angCasco: 1.72, tortoX: -0.18, tortoZ: 0.26, chamineLado: 1, janelas: [-1.0, 0.92, -2.15], temVaranda: true, redeLado: -1, prioLuz: 7 },
  // 2: (-7, 21) — casinha norte-oeste mais baixa e gorducha
  { angCasco: 1.15, tortoX: 0.20, tortoZ: 0.22, chamineLado: 1, janelas: [-1.05, 1.0], temVaranda: false, redeLado: 1, prioLuz: 6 },
  // 3: (9.5, 21.5) — norte-leste alta e estreita
  { angCasco: 1.88, tortoX: -0.25, tortoZ: 0.16, chamineLado: -1, janelas: [-0.92, 1.08, 2.1], temVaranda: true, redeLado: -1, prioLuz: 6 },
  // 4: (15, 32) — a maior cabana do porto (oficina naval)
  { angCasco: 1.48, tortoX: -0.28, tortoZ: -0.20, chamineLado: 1, janelas: [-0.88, 0.95, -2.0, 2.15], temVaranda: true, redeLado: 1, prioLuz: 8 },
  // 5: (12, 45) — direita sul, logo à vista desde INICIO
  { angCasco: 1.65, tortoX: 0.19, tortoZ: -0.22, chamineLado: -1, janelas: [-0.82, 1.15], temVaranda: true, redeLado: -1, prioLuz: 10 },
]

/** Constrói todas as cabanas de CABANAS e retorna âncoras de beiral para varais. */
export function construirCabanas(ctx) {
  const ancoras = []
  for (let idx = 0; idx < CABANAS.length; idx++) {
    const anc = construirUmaCabana(ctx, CABANAS[idx], PERFIS[idx % PERFIS.length], idx)
    ancoras.push(anc)
  }
  return ancoras
}

function construirUmaCabana(ctx, c, p, idx) {
  const rng = criarRng(9100 + idx * 733)
  const { banco, inst, colisores, luzes } = ctx
  const yBase = chao(c.x, c.z)
  // Quadro da cabana: origem na base central, +z local aponta para c.rumo (a porta olha para a praça)
  const q = criarQuadro(c.x, yBase, c.z, c.rumo, 0, 0)

  const rBase = c.r * 0.97
  const rTopo = c.r * 0.80
  const hParede = min(c.h * 0.50, max(2.75, c.h * 0.46))
  const barriga = c.r * 0.08
  const tortoX = p.tortoX
  const tortoZ = p.tortoZ
  const seed = 1.7 + idx * 3.1

  // Função que devolve centro (cx, cz) e raio da parede numa altura y
  const perfilParede = (y, ang) => {
    const t = max(0, min(1, y / hParede))
    const cx = tortoX * t * t
    const cz = tortoZ * t * t
    const rMed = rBase + (rTopo - rBase) * t + barriga * sin(t * PI)
    const mod = 1 + 0.045 * (sin(ang * 4 + seed + t * 2.5) * 0.65 + cos(ang * 6 - seed * 1.4) * 0.35)
    return { cx, cz, r: rMed * mod }
  }

  // 1. Parede interna escura (fundo atrás dos galhos trançados), enterrada 0.55 m
  addCilindroOrg(banco, 'trama', q, {
    rBase: rBase * 1.03,
    rTopo: rTopo * 0.98,
    y0: -0.55,
    y1: hParede + 0.25,
    lados: 40,
    aneis: 8,
    barriga,
    tortoX,
    tortoZ,
    rug: 0.045,
    freq: 4,
    seed,
    tampaBase: false,
    tampaTopo: true,
  })

  // Dados da porta redonda (angLocal = 0 => +z local, ou seja, x=0, z=+r)
  const rPorta = c.r > 3.6 ? 0.96 : 0.86
  const yPorta = rPorta + 0.14
  // Posições angulares das janelas (usando atan2(x, z): 0 = +z, +PI/2 = +x)
  const janelasInfo = p.janelas.map((ang, ji) => ({
    ang,
    y: 1.65 + (ji % 2) * 0.48 + rng.faixa(-0.08, 0.10),
    r: 0.40 + rng.faixa(0, 0.10),
  }))

  // Fundo escuro atrás da porta, para as frestas não mostrarem a parede
  {
    const pf = perfilParede(yPorta, 0)
    addGrade(banco, 'escuro', q, 12, 2, (s, v) => {
      const a = s * PI * 2, r = v * rPorta * 0.98
      return [sin(a) * r, yPorta + cos(a) * r, pf.cz + pf.r + 0.05]
    }, { dupla: true, espessura: 0.01 })
  }

  // 2. Parede trançada de galhos finos (centenas de tubos de 5 lados curvados em camadas)
  construirParedeTrancada(ctx, q, perfilParede, hParede, rPorta, yPorta, janelasInfo, c, rng)

  // 3. Galhos grossos retorcidos abraçando a parede e sustentando o beiral
  construirGalhosAbracando(ctx, q, perfilParede, hParede, rPorta, janelasInfo, rng)

  // 4. Porta redonda com moldura de raízes torcidas, tábuas com folga, dobradiças, maçaneta e degrau
  const pontoPorta = construirPortaRedonda(ctx, q, perfilParede, rPorta, yPorta, p.temVaranda, rng)

  // 5. Janelas redondas acesas com caixilho de galho e floreira
  for (let ji = 0; ji < janelasInfo.length; ji++) {
    construirJanelaRedonda(ctx, q, perfilParede, janelasInfo[ji], rng, ji)
  }

  // 6. Telhado de casco de barco virado com quilha, costelas, tábuas sobrepostas (clinker) e palha desfiada
  const infoCasco = construirCascoTelhado(ctx, q, c, p, hParede, tortoX, tortoZ, rng)

  // 7. Chaminé torta artesanal
  construirChamine(ctx, q, c, p, hParede, tortoX, tortoZ, rng)

  // 8. Verde: tufos de musgo na base e no telhado + trepadeiras com folhas penduradas + vasos
  construirVerdeCabana(ctx, q, perfilParede, hParede, infoCasco, rPorta, rng)

  // 9. Adereços náuticos na própria cabana: rede drapeada + boias + remos + vela enrolada
  construirNauticaCabana(ctx, q, perfilParede, hParede, p, rng)

  // 10. Colisor cilíndrico da cabana
  colisores.push({
    x: c.x,
    z: c.z,
    r: c.r + 0.18,
    y0: yBase - 1.0,
    y1: yBase + c.h,
  })

  // 11. Luzes quentes (porta e janela principal)
  const lp = q(pontoPorta.lx, pontoPorta.ly, pontoPorta.lz)
  luzes.push({
    x: lp[0],
    y: lp[1],
    z: lp[2],
    cor: 0xffb357,
    forca: 2.3,
    prio: p.prioLuz,
  })
  // Segunda luz na janela mais voltada para a praça/INICIO nas cabanas principais
  if (janelasInfo.length > 0) {
    const j0 = janelasInfo[0]
    const pf = perfilParede(j0.y, j0.ang)
    const lj = q(pf.cx + sin(j0.ang) * (pf.r + 0.45), j0.y, pf.cz + cos(j0.ang) * (pf.r + 0.45))
    luzes.push({
      x: lj[0],
      y: lj[1],
      z: lj[2],
      cor: 0xffa442,
      forca: 1.45,
      prio: p.prioLuz - 4,
    })
  }

  // Devolve ponto alto do beiral virado para a praça (âncora para varais)
  const anc = q(tortoX, hParede + 0.55, rTopo + 0.55)
  return { x: anc[0], y: anc[1], z: anc[2], cabana: c }
}

/** Preenche a parede com 450–560 galhos finos curvados trançados, respeitando porta e janelas. */
function construirParedeTrancada(ctx, q, perfilParede, hParede, rPorta, yPorta, janelas, c, rng) {
  const { inst } = ctx
  const nDiag = Math.round(190 + c.r * 22)
  const nHoriz = Math.round(105 + c.r * 14)
  const nVert = Math.round(52 + c.r * 8)

  // Testa se um ponto (ang, y) na casca invade a porta ou alguma janela
  const bloqueado = (ang, y, rMed, folga) => {
    // Porta em ang = 0
    const dAngP = atan2(sin(ang), cos(ang))
    const dP = hypot(dAngP * rMed, y - yPorta)
    if (dP < rPorta + folga) return true
    if (abs(dAngP * rMed) < rPorta * 0.85 && y < yPorta) return true
    for (let k = 0; k < janelas.length; k++) {
      const j = janelas[k]
      const dAngJ = atan2(sin(ang - j.ang), cos(ang - j.ang))
      if (hypot(dAngJ * rMed, y - j.y) < j.r + folga) return true
    }
    return false
  }

  const emitirGalho = (ang, y, tilt, comp, grossura, camadaOff) => {
    const pf = perfilParede(y, ang)
    if (bloqueado(ang, y, pf.r, 0.16)) return
    // Checa também as pontas para não espetar sobre o vidro/porta
    const dy = cos(tilt) * comp * 0.45
    const da = (sin(tilt) * comp * 0.45) / max(1.0, pf.r)
    if (bloqueado(ang + da, y + dy, pf.r, 0.06)) return
    if (bloqueado(ang - da, y - dy, pf.r, 0.06)) return

    const r = pf.r + camadaOff
    const lx = pf.cx + sin(ang) * r
    const lz = pf.cz + cos(ang) * r
    const pM = q(lx, y, lz)

    // Vetor tangente horizontal (+ang) e vertical (+y) no espaço local
    const tx = cos(ang), tz = -sin(ang)
    const dx = tx * sin(tilt)
    const dyV = cos(tilt)
    const dz = tz * sin(tilt)
    // Normal para fora
    const ox = sin(ang), oz = cos(ang)

    // Transforma vetores dir e out para o espaço mundo usando diferença no quadro q
    const p0 = q(0, 0, 0)
    const pDir = q(dx, dyV, dz)
    const pOut = q(ox, 0, oz)
    const dir = [pDir[0] - p0[0], pDir[1] - p0[1], pDir[2] - p0[2]]
    const out = [pOut[0] - p0[0], pOut[1] - p0[1], pOut[2] - p0[2]]

    inst.galhos.push({
      x: pM[0],
      y: pM[1],
      z: pM[2],
      dir,
      out,
      sx: grossura,
      sy: comp,
      sz: grossura * rng.faixa(0.85, 1.20),
      cor: rng.item(TONS_GALHO),
    })
  }

  // Camada 1 e 2: trançado diagonal cruzado (+38..58° e -38..58°)
  for (let i = 0; i < nDiag; i++) {
    const ang = rng.faixa(-PI, PI)
    const y = rng.faixa(0.05, hParede - 0.05)
    const sinal = i % 2 === 0 ? 1 : -1
    const tilt = sinal * rng.faixa(0.58, 1.05)
    const comp = rng.faixa(0.72, 1.38)
    const gr = rng.faixa(0.68, 1.32)
    emitirGalho(ang, y, tilt, comp, gr, sinal > 0 ? 0.045 : 0.075)
  }

  // Camada 3: trama horizontal ondulada de vime/galhos (típico de parede trançada artesanal)
  const faixas = Math.max(10, Math.round(hParede * 4.2))
  for (let f = 0; f < faixas; f++) {
    const yBaseF = (f + 0.5) / faixas * hParede
    const porFaixa = Math.ceil(nHoriz / faixas)
    for (let k = 0; k < porFaixa; k++) {
      const ang = (k / porFaixa) * PI * 2 - PI + rng.faixa(-0.18, 0.18)
      const y = yBaseF + rng.faixa(-0.11, 0.11)
      const tilt = (PI * 0.5) * rng.sinal() + rng.faixa(-0.22, 0.22)
      const comp = rng.faixa(0.85, 1.50)
      const gr = rng.faixa(0.60, 1.18)
      emitirGalho(ang, y, tilt, comp, gr, 0.055 + (f % 2) * 0.032)
    }
  }

  // Camada 4: estacas finas verticais perto da base e sob o beiral para amarrar a trama
  for (let i = 0; i < nVert; i++) {
    const ang = (i / nVert) * PI * 2 - PI + rng.faixa(-0.08, 0.08)
    const y = rng.faixa(0.35, hParede * 0.85)
    const tilt = rng.faixa(-0.16, 0.16)
    const comp = rng.faixa(0.95, 1.65)
    const gr = rng.faixa(0.85, 1.40)
    emitirGalho(ang, y, tilt, comp, gr, 0.035)
  }
}

/** 6 a 8 galhos/troncos grossos nodosos que nascem com raízes no chão e abraçam a cabana até o beiral. */
function construirGalhosAbracando(ctx, q, perfilParede, hParede, rPorta, janelas, rng) {
  const { banco } = ctx
  const nTroncos = 6 + rng.int(0, 1)

  for (let k = 0; k < nTroncos; k++) {
    // Distribui evitando exatamente a porta (ang = 0)
    let ang0 = ((k + 0.5) / nTroncos) * PI * 2 - PI + rng.faixa(-0.14, 0.14)
    if (abs(ang0) < 0.44) ang0 += ang0 >= 0 ? 0.36 : -0.36

    const torcao = rng.faixa(-0.42, 0.42)
    const pts = []
    const raios = []
    const passos = 8
    const rIni = rng.faixa(0.15, 0.22)
    const rFim = rng.faixa(0.08, 0.12)

    for (let s = 0; s <= passos; s++) {
      const t = s / passos
      const y = -0.35 + (hParede + 0.95) * t
      const ang = ang0 + torcao * sin(t * PI * 0.9)
      const pf = perfilParede(max(0, min(hParede, y)), ang)
      // Base abre como raiz, meio abraça a parede, topo abre para segurar o beiral do barco
      const afasta = (t < 0.2 ? (0.2 - t) * 1.45 : 0) + (t > 0.72 ? (t - 0.72) * 1.35 : 0)
      const rr = pf.r + 0.11 + afasta + sin(t * PI * 2 + k) * 0.04
      pts.push([pf.cx + sin(ang) * rr, y, pf.cz + cos(ang) * rr])
      raios.push(rIni * (1 - t) + rFim * t + (t < 0.18 ? 0.06 * (1 - t / 0.18) : 0))
    }
    addTubo(banco, 'casca', q, pts, raios, 7, { rug: 0.14, seed: k * 2.7 + 1.1 })

    // Bifurcação (galho secundário) abraçando lateralmente perto do beiral
    const pBif = pts[passos - 2]
    const angBif = ang0 + torcao * 0.75 + rng.sinal() * 0.35
    const pfB = perfilParede(hParede, angBif)
    const ptsB = [
      pBif,
      [(pBif[0] + pfB.cx + sin(angBif) * (pfB.r + 0.42)) * 0.5, hParede + 0.15, (pBif[2] + pfB.cz + cos(angBif) * (pfB.r + 0.42)) * 0.5],
      [pfB.cx + sin(angBif) * (pfB.r + 0.52), hParede + 0.48, pfB.cz + cos(angBif) * (pfB.r + 0.52)],
    ]
    addTubo(banco, 'galho', q, ptsB, [0.085, 0.068, 0.048], 5, { rug: 0.10, seed: k + 5.3 })

    // Amarração de corda perto do topo do tronco abraçando a cabana
    const pCorda = pts[passos - 1]
    const anel = []
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * PI * 2
      anel.push([pCorda[0] + cos(a) * 0.125, pCorda[1] - 0.08 + sin(a * 2) * 0.02, pCorda[2] - sin(a) * 0.125])
    }
    addTubo(banco, 'corda', q, anel, 0.024, 4, { fecharIni: false, fecharFim: false })
  }
}

/** Porta redonda (alinhada a +z local): moldura de raízes torcidas, tábuas com folga, dobradiças, maçaneta, degrau e lanterna. */
function construirPortaRedonda(ctx, q, perfilParede, rPorta, yPorta, temVaranda, rng) {
  const { banco, inst } = ctx
  const pf = perfilParede(yPorta, 0)
  const zPorta = pf.cz + pf.r + 0.06
  const xPorta = pf.cx
  const qp = quadroEm(q, xPorta, yPorta, zPorta, 0, 0, 0)

  // Fundo escuro recuado (cria profundidade nas folgas entre as tábuas!)
  addCilindroOrg(banco, 'escuro', quadroEm(qp, 0, 0, -0.05, 0, PI * 0.5, 0), {
    rBase: rPorta * 0.98,
    rTopo: rPorta * 0.98,
    y0: -0.04,
    y1: 0.04,
    lados: 16,
    aneis: 1,
  })

  // Tábuas verticais com folga real entre elas (7 tábuas cortadas em círculo)
  const nTabuas = 7
  const passoX = (rPorta * 1.90) / nTabuas
  for (let i = 0; i < nTabuas; i++) {
    const x = -rPorta * 0.95 + (i + 0.5) * passoX
    const sobra = rPorta * rPorta - x * x
    if (sobra <= 0.04) continue
    const hTab = sqrt(sobra) * 1.94
    const larg = passoX * 0.84 // 16% de folga visível entre tábuas!
    const zVar = rng.faixa(-0.008, 0.010)
    const qt = quadroEm(qp, x, 0, 0.015 + zVar, 0, 0, PI * 0.5)
    addTabua(banco, 'tabua', qt, hTab, larg, 0.055, {
      segX: 3,
      arqueia: rng.faixa(-0.008, 0.008),
      rug: 0.006,
      seed: i * 2.1 + 0.5,
    })
  }

  // Duas travessas horizontais pregadas sobre as tábuas da porta
  for (const ty of [-rPorta * 0.42, rPorta * 0.42]) {
    const comp = sqrt(max(0.1, rPorta * rPorta - ty * ty)) * 1.78
    addTabua(banco, 'madeira', quadroEm(qp, 0, ty, 0.062, 0, 0, rng.faixa(-0.025, 0.025)), comp, 0.11, 0.042, {
      segX: 2,
      rug: 0.006,
      seed: ty * 4.3,
    })
  }

  // Dobradiças forjadas compridas (lado esquerdo, -x) + pinos
  for (const ty of [-rPorta * 0.42, rPorta * 0.42]) {
    const compF = sqrt(max(0.1, rPorta * rPorta - ty * ty)) * 0.72
    const xIni = -sqrt(max(0.1, rPorta * rPorta - ty * ty)) * 0.88
    addTabua(banco, 'metal', quadroEm(qp, xIni + compF * 0.5, ty, 0.092), compF, 0.052, 0.018, { segX: 1, rug: 0.002 })
    // Pino da dobradiça
    addCilindroOrg(banco, 'metal', quadroEm(qp, xIni, ty, 0.098), {
      rBase: 0.026,
      rTopo: 0.026,
      y0: -0.055,
      y1: 0.055,
      lados: 6,
      aneis: 1,
    })
  }

  // Maçaneta de argola de ferro forjado (lado direito, +x)
  const xm = rPorta * 0.56, ym = -0.04
  addCilindroOrg(banco, 'metal', quadroEm(qp, xm, ym, 0.075, 0, PI * 0.5, 0), {
    rBase: 0.055,
    rTopo: 0.045,
    y0: 0,
    y1: 0.03,
    lados: 7,
    aneis: 1,
  })
  const argola = []
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * PI * 2
    argola.push([xm + cos(a) * 0.068, ym - 0.06 + sin(a) * 0.068, 0.115 + cos(a) * 0.012])
  }
  addTubo(banco, 'metal', qp, argola, 0.014, 5, { fecharIni: false, fecharFim: false })

  // Moldura de raízes grossas torcidas em volta do círculo da porta (2 raízes entrelaçadas descendo ao chão!)
  for (let lado = -1; lado <= 1; lado += 2) {
    const pts = []
    const rs = []
    const nPts = 14
    for (let i = 0; i <= nPts; i++) {
      const t = i / nPts
      // Começa no chão do lado oposto/mesmo lado, sobe abraçando o arco e cruza no topo
      const a = lado * (PI * 0.88 - t * PI * 1.12)
      const rad = rPorta + 0.09 + 0.04 * sin(t * PI * 3 + lado)
      const rx = sin(a) * rad + (t < 0.18 ? lado * (0.18 - t) * 1.3 : 0)
      const ry = cos(a) * rad
      const rz = 0.09 + 0.045 * cos(t * PI * 4 + lado) + (t < 0.15 ? (0.15 - t) * 0.6 : 0)
      pts.push([rx, max(-yPorta - 0.25, ry), rz])
      rs.push(0.115 - t * 0.042 + (t < 0.15 ? 0.04 : 0))
    }
    addTubo(banco, 'casca', qp, pts, rs, 6, { rug: 0.16, seed: lado * 3.2 + 1.5 })
  }

  // Degrau de tábuas grossas na soleira, assentado no chão real
  const pDeg = q(xPorta, 0, zPorta + 0.42)
  const ySoloDeg = chao(pDeg[0], pDeg[2])
  const yLocalSolo = ySoloDeg - chao(q(0, 0, 0)[0], q(0, 0, 0)[2])
  const hDeg = max(0.14, yPorta - rPorta - yLocalSolo + 0.06)
  // Dois tocos laterais sob o degrau
  for (const sx of [-0.58, 0.58]) {
    addCilindroOrg(banco, 'casca', quadroEm(q, xPorta + sx, yLocalSolo - 0.15, zPorta + 0.36), {
      rBase: 0.12,
      rTopo: 0.10,
      y0: 0,
      y1: hDeg + 0.15,
      lados: 7,
      aneis: 2,
      rug: 0.10,
    })
  }
  // Duas tábuas irregulares formando o degrau
  addTabua(banco, 'tabua', quadroEm(q, xPorta, yLocalSolo + hDeg, zPorta + 0.30, 0.03), 1.48, 0.075, 0.24, { segX: 3, rug: 0.008 })
  addTabua(banco, 'tabua', quadroEm(q, xPorta + 0.03, yLocalSolo + hDeg - 0.01, zPorta + 0.55, -0.025), 1.42, 0.072, 0.22, { segX: 3, rug: 0.008 })

  // Telheirinho pequeno de galhos + palha sobre a porta + gancho de lanterna acesa
  const yTopoPorta = yPorta + rPorta + 0.26
  if (temVaranda) {
    // 2 braços de galho saindo da parede
    for (const sx of [-0.82, 0.82]) {
      addTubo(banco, 'galho', q, [
        [xPorta + sx, yTopoPorta - 0.55, zPorta - 0.15],
        [xPorta + sx * 1.05, yTopoPorta - 0.12, zPorta + 0.42],
        [xPorta + sx * 1.08, yTopoPorta - 0.18, zPorta + 0.88],
      ], [0.065, 0.055, 0.045], 5)
    }
    // Cobertura curva de tábuas e palha sobre a porta
    addGrade(banco, 'palha', quadroEm(q, xPorta, yTopoPorta, zPorta + 0.32), 6, 3, (u, v) => {
      const lx = (u - 0.5) * 1.95
      const lz = (v - 0.2) * 0.92
      const ly = 0.24 * cos((u - 0.5) * PI) - v * 0.26 + sin(u * 13) * 0.025
      return [lx, ly, lz]
    }, { escalaU: 1.95, escalaV: 0.95, dupla: true, espessura: 0.08 })
    // Feixes de palha na borda do telheirinho
    for (let i = 0; i < 12; i++) {
      const u = i / 11
      const lx = xPorta + (u - 0.5) * 1.85
      const ly = yTopoPorta + 0.20 * cos((u - 0.5) * PI) - 0.24
      const lz = zPorta + 0.96
      const pm = q(lx, ly, lz)
      inst.palha.push({
        x: pm[0], y: pm[1], z: pm[2],
        rx: rng.faixa(0.15, 0.35),
        ry: atan2(pm[0] - q(0, 0, 0)[0], pm[2] - q(0, 0, 0)[2]) + rng.faixa(-0.2, 0.2),
        rz: rng.faixa(-0.2, 0.2),
        sx: rng.faixa(0.85, 1.2),
        sy: rng.faixa(0.65, 1.0),
        sz: 1,
        cor: rng.item(TONS_PALHA),
      })
    }
  }

  // Braço de metal + lanterna pendurada ao lado direito/topo da porta
  const lxLant = xPorta + (temVaranda ? 0.86 : 0.72)
  const lyLant = yTopoPorta - (temVaranda ? 0.16 : 0.28)
  const lzLant = zPorta + (temVaranda ? 0.84 : 0.48)
  addTubo(banco, 'metal', q, [
    [lxLant - 0.04, lyLant + 0.02, zPorta - 0.02],
    [lxLant, lyLant + 0.05, lzLant * 0.5 + zPorta * 0.5],
    [lxLant, lyLant, lzLant],
  ], 0.018, 4)

  const pLant = q(lxLant, lyLant, lzLant)
  inst.lanternas.push({
    x: pLant[0],
    y: pLant[1],
    z: pLant[2],
    fase: rng.faixa(0, PI * 2),
    vel: rng.faixa(1.1, 1.65),
    amp: rng.faixa(0.05, 0.09),
  })

  return { lx: lxLant, ly: lyLant - 0.32, lz: lzLant + 0.18 }
}

/** Janela redonda acesa com caixilho de galhos torcidos, moldura e peitoril com musgo. */
function construirJanelaRedonda(ctx, q, perfilParede, j, rng, ji) {
  const { banco } = ctx
  const pf = perfilParede(j.y, j.ang)
  const lx = pf.cx + sin(j.ang) * (pf.r + 0.05)
  const lz = pf.cz + cos(j.ang) * (pf.r + 0.05)
  const qj = quadroEm(q, lx, j.y, lz, j.ang, 0, 0)

  // Disco aceso (papelAceso) — voltado para +z local da janela
  addCilindroOrg(banco, 'papelAceso', quadroEm(qj, 0, 0, 0.01, 0, PI * 0.5, 0), {
    rBase: j.r * 0.94,
    rTopo: j.r * 0.94,
    y0: -0.02,
    y1: 0.03,
    lados: 14,
    aneis: 1,
  })

  // Moldura circular de galho torcido
  const aro = []
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * PI * 2
    const rr = j.r + 0.03 + sin(a * 3 + ji) * 0.018
    aro.push([cos(a) * rr, sin(a) * rr, 0.045 + cos(a * 2 + ji) * 0.015])
  }
  addTubo(banco, 'galho', qj, aro, 0.055, 5, { fecharIni: false, fecharFim: false, rug: 0.14 })

  // Caixilho de galhos finos cruzados na frente do vidro (em Y assimétrico / orgânico)
  const angCruz = rng.faixa(-0.22, 0.22)
  addTubo(banco, 'galho', qj, [
    [-j.r * 0.92 * cos(angCruz), -j.r * 0.92 * sin(angCruz), 0.058],
    [0, 0.03, 0.068],
    [j.r * 0.92 * cos(angCruz), j.r * 0.92 * sin(angCruz), 0.058],
  ], 0.024, 4)
  addTubo(banco, 'galho', qj, [
    [-j.r * 0.92 * sin(angCruz), j.r * 0.92 * cos(angCruz), 0.058],
    [-0.02, 0, 0.072],
    [j.r * 0.92 * sin(angCruz), -j.r * 0.92 * cos(angCruz), 0.058],
  ], 0.024, 4)

  // Pequeno peitoril de tábua + tufo de musgo embaixo da janela
  addTabua(banco, 'tabua', quadroEm(qj, 0, -j.r - 0.07, 0.09, 0, 0, rng.faixa(-0.04, 0.04)), j.r * 1.95, 0.055, 0.18, { segX: 2 })
  addTufo(banco, 'musgo', quadroEm(qj, rng.faixa(-0.12, 0.12), -j.r - 0.02, 0.11), j.r * 0.55, 0.08, 0.12, ji + 2.3, 6, 4)
}

/**
 * Telhado de casco de barco virado:
 * - Forma de barco real com proa pontuda e popa cheia, virado de cabeça para baixo
 * - 10 fiadas de tábuas sobrepostas (clinker) por lado, com degrau real visível na luz baixa
 * - Quilha robusta arqueada + costelas aparentes sob o beiral
 * - Beiral de palha desfiada com ~200 feixes instanciados
 */
function construirCascoTelhado(ctx, q, c, p, hParede, tortoX, tortoZ, rng) {
  const { banco, inst } = ctx
  const comp = c.r * rng.faixa(2.65, 2.95)   // comprimento total proa-a-popa
  const boca = c.r * rng.faixa(1.26, 1.38)   // meia-largura no meio do barco
  const alt = max(2.6, c.h - hParede + 0.55) // altura do dorso da quilha acima da borda
  const inclinX = rng.faixa(-0.055, 0.055)
  const inclinZ = rng.faixa(-0.065, 0.065)

  // Quadro do casco apoiado no topo torto da parede
  const qc = quadroEm(q, tortoX, hParede - 0.18, tortoZ, p.angCasco, inclinX, inclinZ)

  // Função paramétrica do casco: u in [-1 (popa), +1 (proa)], v in [0 (quilha), 1 (borda)], lado in {-1, +1}
  const pontoCasco = (u, v, lado, folga = 0) => {
    const x = u * (comp * 0.5)
    // Afinamento assimétrico: proa (+1) mais afiada, popa (-1) ligeiramente mais cheia
    const formaU = u >= 0
      ? powSeg(1 - u * u, 0.58)
      : powSeg(1 - u * u * 0.92, 0.50)
    // Largura em função de v (arqueada de quilha até borda)
    const w = boca * formaU * powSeg(sin(v * PI * 0.52), 0.78)
    // Altura da quilha (curva de sheer invertida: meio alto, pontas caem um pouco e arrebitam na pontinha)
    const yQuilha = alt * (0.78 + 0.24 * cos(u * PI * 0.52)) + (abs(u) > 0.8 ? (abs(u) - 0.8) * 0.75 : 0)
    // Curvatura transversal do casco (desce da quilha até o beiral y ≈ 0, com ondulação artesanal)
    const yBorda = -0.22 * (1 - u * u) + sin(u * 4.5 + c.r) * 0.06
    const perfilV = cos(v * PI * 0.5)
    const y = yBorda + (yQuilha - yBorda) * powSeg(max(0, perfilV), 0.82)
    // Offset perpendicular aproximado para fora do casco (clinker + espessura)
    const z = lado * (w + folga * sin(v * PI * 0.5))
    return [x, y + folga * cos(v * PI * 0.5), z]
  }

  // A. Forro interno do casco (escuro/madeira por baixo, para não ver vazio olhando de baixo)
  for (const lado of [-1, 1]) {
    addGrade(banco, 'madeira', qc, 12, 6, (u01, v) => pontoCasco(u01 * 2 - 1, v, lado, -0.06), {
      escalaU: comp,
      escalaV: boca * 1.4,
      inverter: lado === 1, // faces olhando para dentro/baixo!
    })
  }

  // B. 10 fiadas de tábuas sobrepostas (clinker / tingladilho) de cada lado!
  const nFiadas = 10
  const segU = 14
  for (const lado of [-1, 1]) {
    for (let f = 0; f < nFiadas; f++) {
      const v0 = f / nFiadas
      const v1 = min(1.0, (f + 1.07) / nFiadas) // leve sobreposição real!
      const pos = []
      const uv = []
      const idx = []
      const passo = segU + 1

      // Face externa da tábua (degrau clinker: borda inferior v1 projeta +0.042 m para fora!)
      for (let j = 0; j <= 1; j++) {
        const v = j === 0 ? v0 : v1
        const degrau = j === 0 ? 0.008 : 0.046
        for (let i = 0; i <= segU; i++) {
          const u = (i / segU) * 2 - 1
          const pt = pontoCasco(u, v, lado, degrau)
          const pw = qc(pt[0], pt[1], pt[2])
          pos.push(pw[0], pw[1], pw[2])
          uv.push((i / segU) * comp, j * 0.34)
        }
      }
      for (let i = 0; i < segU; i++) {
        // lado=+1: A=(+u)=+x, B=(+v)=(0,-dy,+dz) => B x A aponta para fora (+y,+z)
        // lado=-1: A=(+u)=+x, B=(+v)=(0,-dy,-dz) => A x B aponta para fora (+y,-z)
        if (lado === 1) idx.push(i, passo + i, passo + i + 1, i, passo + i + 1, i + 1)
        else idx.push(i, i + 1, passo + i + 1, i, passo + i + 1, passo + i)
      }

      // Espessura da borda inferior do clinker (cria linha de sombra nítida sob cada tábua!)
      const bEsp = pos.length / 3
      for (let j = 0; j <= 1; j++) {
        const degrau = j === 0 ? 0.046 : 0.002
        for (let i = 0; i <= segU; i++) {
          const u = (i / segU) * 2 - 1
          const pt = pontoCasco(u, v1, lado, degrau)
          const pw = qc(pt[0], pt[1], pt[2])
          pos.push(pw[0], pw[1], pw[2])
          uv.push((i / segU) * comp, j * 0.05)
        }
      }
      for (let i = 0; i < segU; i++) {
        const r0 = bEsp, r1 = bEsp + passo
        if (lado === 1) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
        else idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
      }

      banco.anexar('tabua', pos, uv, idx)
    }
  }

  // C. Quilha robusta correndo de popa a proa no topo + roda de proa saliente
  const ptsQuilha = []
  const rQuilha = []
  for (let i = 0; i <= 16; i++) {
    const u = (i / 16) * 2 - 1
    const pt = pontoCasco(u, 0, 1, 0.09)
    // Proa e popa se projetam um pouco além do casco
    const ext = abs(u) > 0.92 ? (u > 0 ? 0.38 : -0.26) : 0
    const yExt = abs(u) > 0.92 ? 0.22 : 0
    ptsQuilha.push([pt[0] + ext, pt[1] + 0.06 + yExt, 0])
    rQuilha.push(0.11 + 0.03 * (1 - u * u))
  }
  addTubo(banco, 'madeira', qc, ptsQuilha, rQuilha, 6, { achatarY: 1.45, rug: 0.06 })

  // D. Costelas/cavernas visíveis por baixo do beiral (7 arcos internos + borda/alcaçova grossa)
  for (let k = -3; k <= 3; k++) {
    const u = k * 0.26
    const ptsCostela = []
    for (let s = -5; s <= 5; s++) {
      const lado = s < 0 ? -1 : 1
      const v = abs(s) / 5
      ptsCostela.push(pontoCasco(u, v, lado, -0.07))
    }
    addTubo(banco, 'madeira', qc, ptsCostela, 0.055, 5)
  }
  // Borda grossa (verdugo) nos dois flancos do casco
  for (const lado of [-1, 1]) {
    const ptsBorda = []
    for (let i = 0; i <= 14; i++) {
      const u = (i / 14) * 2 - 1
      ptsBorda.push(pontoCasco(u, 1.0, lado, 0.055))
    }
    addTubo(banco, 'madeira', qc, ptsBorda, 0.068, 5, { rug: 0.08 })
  }

  // E. Manta irregular de palha sob a borda do casco e remendo de palha num trecho do telhado
  for (const lado of [-1, 1]) {
    addGrade(banco, 'palha', qc, 24, 3, (u01, v) => {
      const u = u01 * 2 - 1
      const pt = pontoCasco(u, 0.90 + v * 0.12, lado, 0.07 + v * 0.05)
      pt[1] -= v * 0.12 + abs(sin(u * 14 + lado) * sin(u * 31)) * 0.22 * v
      return pt
    }, { escalaU: comp, escalaV: 0.65, dupla: true, espessura: 0.06, inverter: lado === -1 })
  }

  // Popa fechada: painel de tábuas entre os dois flancos, com franja de palha
  addGrade(banco, 'tabua', qc, 6, 8, (s, v) => {
    const a = pontoCasco(-1, v, -1, 0.02), b = pontoCasco(-1, v, 1, 0.02)
    return [a[0] - 0.10 * sin(s * PI), a[1], a[2] + (b[2] - a[2]) * s]
  }, { escalaU: boca * 0.6, escalaV: alt, dupla: true, espessura: 0.06 })
  for (let i = 0; i < 44; i++) {
    const b = pontoCasco(-1, 1, 1), pm = qc(b[0] - 0.12, b[1] + rng.faixa(-0.05, 0.12), rng.faixa(-b[2], b[2])), pc = qc(0, b[1], 0)
    inst.palha.push({ x: pm[0], y: pm[1], z: pm[2], rx: rng.faixa(0.1, 0.4), ry: atan2(pm[0] - pc[0], pm[2] - pc[2]) + rng.faixa(-0.3, 0.3), rz: rng.faixa(-0.2, 0.2), sx: 1.4, sy: rng.faixa(1, 1.7), sz: 1, cor: rng.item(TONS_PALHA) })
  }

  // F. ~210 feixes de palha desfiada (InstancedMesh) pendentes em toda a borda do casco e cumeeira
  const nFeixes = Math.round(180 + c.r * 16)
  for (let i = 0; i < nFeixes; i++) {
    const lado = i % 2 === 0 ? 1 : -1
    const u = rng.faixa(-0.96, 0.96)
    const v = rng.faixa(0.84, 1.01)
    const pt = pontoCasco(u, v, lado, 0.08)
    const pm = qc(pt[0], pt[1], pt[2])
    const pc = qc(pt[0], pt[1], 0)
    const angFora = atan2(pm[0] - pc[0], pm[2] - pc[2])
    inst.palha.push({
      x: pm[0],
      y: pm[1] + rng.faixa(-0.04, 0.06),
      z: pm[2],
      rx: rng.faixa(0.10, 0.42),
      ry: angFora + rng.faixa(-0.35, 0.35),
      rz: rng.faixa(-0.22, 0.22),
      sx: rng.faixa(0.95, 1.65),
      sy: rng.faixa(0.90, 1.55),
      sz: rng.faixa(0.9, 1.3),
      cor: rng.item(TONS_PALHA),
    })
  }

  return { qc, pontoCasco, comp, boca, alt }
}

/** Chaminé torta de barro com aro de ferro e chapéu curvo contra chuva. */
function construirChamine(ctx, q, c, p, hParede, tortoX, tortoZ, rng) {
  const { banco } = ctx
  const lado = p.chamineLado
  const qch = quadroEm(q, tortoX + lado * c.r * 0.56, hParede + 0.6, tortoZ - c.r * 0.22, rng.faixa(-0.3, 0.3), 0, lado * 0.09)
  const hCham = rng.faixa(1.9, 2.5)

  addCilindroOrg(banco, 'barro', qch, {
    rBase: 0.34,
    rTopo: 0.24,
    y0: -0.5,
    y1: hCham,
    lados: 9,
    aneis: 4,
    tortoX: lado * 0.14,
    tortoZ: rng.faixa(-0.08, 0.08),
    rug: 0.09,
    freq: 4,
  })
  // Borda/anel de metal no topo + interior escuro
  addCilindroOrg(banco, 'metal', quadroEm(qch, lado * 0.14, hCham - 0.12, 0), {
    rBase: 0.27, rTopo: 0.27, y0: 0, y1: 0.10, lados: 9, aneis: 1,
  })
  addCilindroOrg(banco, 'escuro', quadroEm(qch, lado * 0.14, hCham - 0.04, 0), {
    rBase: 0.19, rTopo: 0.19, y0: 0, y1: 0.06, lados: 8, aneis: 1,
  })
  // Chapéu de metal sobre 3 hastes
  const qTop = quadroEm(qch, lado * 0.14, hCham, 0)
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2
    addTubo(banco, 'metal', qTop, [[cos(a) * 0.20, 0, -sin(a) * 0.20], [cos(a) * 0.18, 0.24, -sin(a) * 0.18]], 0.014, 4)
  }
  addCilindroOrg(banco, 'metal', quadroEm(qTop, 0, 0.22, 0), {
    rBase: 0.36, rTopo: 0.04, y0: 0, y1: 0.20, lados: 8, aneis: 1,
  })
}

/** Verde integrado à cabana: tufos de musgo no telhado e base, trepadeiras penduradas e vasos floridos. */
function construirVerdeCabana(ctx, q, perfilParede, hParede, infoCasco, rPorta, rng) {
  const { banco, inst } = ctx
  const { qc, pontoCasco } = infoCasco

  // A. Tufos de musgo agarrados no telhado (junto à quilha e flancos)
  const nMusgoTelhado = 10 + rng.int(0, 4)
  for (let i = 0; i < nMusgoTelhado; i++) {
    const u = rng.faixa(-0.78, 0.78)
    const v = rng.faixa(0.05, 0.85)
    const lado = rng.sinal()
    const pt = pontoCasco(u, v, lado, 0.06)
    const rx = rng.faixa(0.32, 0.72)
    const ry = rng.faixa(0.10, 0.20)
    const rz = rng.faixa(0.28, 0.62)
    addTufo(banco, 'musgo', quadroEm(qc, pt[0], pt[1], pt[2], rng.faixa(0, PI), 0, -lado * v * 0.55), rx, ry, rz, i * 2.1 + 0.7, 7, 4)
  }

  // B. Tufos de musgo na base da parede (onde encontra o solo, evitando a soleira da porta)
  const nMusgoBase = 11 + rng.int(0, 4)
  for (let i = 0; i < nMusgoBase; i++) {
    let ang = (i / nMusgoBase) * PI * 2 - PI + rng.faixa(-0.18, 0.18)
    if (abs(ang) < 0.48) continue
    const pf = perfilParede(0.1, ang)
    const lx = pf.cx + sin(ang) * (pf.r + 0.14)
    const lz = pf.cz + cos(ang) * (pf.r + 0.14)
    const pM = q(lx, 0, lz)
    const ySolo = chao(pM[0], pM[2]) - chao(q(0, 0, 0)[0], q(0, 0, 0)[2])
    addTufo(banco, 'musgo', quadroEm(q, lx, ySolo + 0.05, lz, rng.faixa(0, PI)), rng.faixa(0.35, 0.75), rng.faixa(0.16, 0.30), rng.faixa(0.32, 0.65), i * 1.9 + 3.1, 7, 4)
  }

  // C. Trepadeiras com caules finos e centenas de folhas penduradas caindo do beiral!
  const nTrep = 12 + rng.int(0, 5)
  for (let t = 0; t < nTrep; t++) {
    const lado = t % 2 === 0 ? 1 : -1
    const u = rng.faixa(-0.85, 0.85)
    const vIni = rng.faixa(0.55, 0.98)
    const ptIni = pontoCasco(u, vIni, lado, 0.10)
    const pW = qc(ptIni[0], ptIni[1], ptIni[2])
    const pCentro = q(0, pW[1] - chao(q(0, 0, 0)[0], q(0, 0, 0)[2]), 0)
    const angFora = atan2(pW[0] - pCentro[0], pW[2] - pCentro[2])
    const comp = rng.faixa(1.2, 2.7)
    const nSeg = 5
    const ptsCaule = []
    for (let s = 0; s <= nSeg; s++) {
      const f = s / nSeg
      const balX = sin(f * PI * 2.2 + t) * 0.12
      const balZ = cos(f * PI * 1.8 + t) * 0.10
      const px = pW[0] + sin(angFora) * (0.08 * f) + balX
      const py = pW[1] - comp * f
      const pz = pW[2] + cos(angFora) * (0.08 * f) + balZ
      ptsCaule.push([px, py, pz])
      if (s > 0) {
        // 3 a 4 folhas saindo ao redor de cada nó do caule
        const nFolhasNo = 3 + (s % 2)
        for (let fl = 0; fl < nFolhasNo; fl++) {
          const af = angFora + rng.faixa(-1.3, 1.3)
          const esc = rng.faixa(0.75, 1.35)
          inst.folhas.push({
            x: px + rng.faixa(-0.07, 0.07),
            y: py + rng.faixa(-0.08, 0.12),
            z: pz + rng.faixa(-0.07, 0.07),
            rx: rng.faixa(-0.45, 0.55),
            ry: af,
            rz: rng.faixa(-0.35, 0.35),
            sx: esc,
            sy: esc * rng.faixa(0.85, 1.25),
            sz: esc,
            cor: rng.item(TONS_FOLHA),
          })
        }
      }
    }
    // Caule em coordenadas de mundo (quadro identidade)
    addTubo(banco, 'galho', (x, y, z) => [x, y, z], ptsCaule, 0.018, 4)
  }

  // D. Vasos com plantas ao lado da porta (2 vasos por cabana)
  for (const ladoV of [-1, 1]) {
    const angV = ladoV * rng.faixa(0.46, 0.62)
    const pf = perfilParede(0.1, angV)
    const lx = pf.cx + sin(angV) * (pf.r + 0.52)
    const lz = pf.cz + cos(angV) * (pf.r + 0.52)
    const pM = q(lx, 0, lz)
    const ySolo = chao(pM[0], pM[2])
    const esc = rng.faixa(0.85, 1.18)
    inst.vasos.push({
      x: pM[0],
      y: ySolo - 0.03,
      z: pM[2],
      ry: rng.faixa(0, PI * 2),
      sx: esc,
      sy: esc,
      sz: esc,
    })
    // Folhas saindo do vaso!
    for (let fl = 0; fl < 9; fl++) {
      const a = (fl / 9) * PI * 2 + rng.faixa(-0.2, 0.2)
      const sc = rng.faixa(0.65, 1.10) * esc
      inst.folhas.push({
        x: pM[0] + cos(a) * 0.08 * esc,
        y: ySolo + 0.42 * esc,
        z: pM[2] - sin(a) * 0.08 * esc,
        rx: rng.faixa(-2.45, -1.55), // inclinadas para cima e abrindo para fora!
        ry: a,
        rz: rng.faixa(-0.25, 0.25),
        sx: sc,
        sy: sc,
        sz: sc,
        cor: rng.item(TONS_FOLHA),
      })
    }
  }
}

/** Adereços náuticos encostados na própria cabana: rede de pesca drapeada + boias + remos + vela enrolada. */
function construirNauticaCabana(ctx, q, perfilParede, hParede, p, rng) {
  const { banco, inst } = ctx
  const lado = p.redeLado

  // A. Rede de pesca pendurada num arco lateral da cabana (cordas cruzadas + boias de cortiça)
  const angC = lado * rng.faixa(0.68, 1.05)
  const span = 0.72
  const yTopo = hParede * 0.88
  const yFundo = 0.55
  const ptRede = (u, v) => {
    const a = angC + (u - 0.5) * span
    const flecha = sin(u * PI) * 0.35 * (1 - v * 0.4)
    const y = yTopo * (1 - v) + yFundo * v - flecha
    const pf = perfilParede(max(0.1, min(hParede, y)), a)
    const r = pf.r + 0.14 + sin(v * PI) * 0.08
    return [pf.cx + sin(a) * r, y, pf.cz + cos(a) * r]
  }
  // Fios horizontais e verticais da rede
  for (let row = 0; row <= 5; row++) {
    const pts = []
    for (let col = 0; col <= 6; col++) pts.push(ptRede(col / 6, row / 5))
    addTubo(banco, 'corda', q, pts, row === 0 || row === 5 ? 0.022 : 0.011, 4)
  }
  for (let col = 0; col <= 6; col++) {
    const pts = []
    for (let row = 0; row <= 5; row++) pts.push(ptRede(col / 6, row / 5))
    addTubo(banco, 'corda', q, pts, 0.011, 4)
  }
  // Boias de cortiça ao longo da corda superior da rede
  for (let b = 0; b <= 5; b++) {
    const pt = ptRede(b / 5, 0)
    const pm = q(pt[0], pt[1], pt[2])
    inst.boias.push({
      x: pm[0], y: pm[1], z: pm[2],
      rx: rng.faixa(-0.4, 0.4),
      ry: rng.faixa(0, PI * 2),
      rz: rng.faixa(1.1, 1.9),
      sx: rng.faixa(0.85, 1.15),
      sy: rng.faixa(0.85, 1.15),
      sz: rng.faixa(0.85, 1.15),
      cor: rng.item(TONS_BOIA),
    })
  }

  // B. 1 ou 2 remos encostados na parede do outro lado da porta
  const angRemo = -lado * rng.faixa(0.45, 0.72)
  const pfR = perfilParede(0.2, angRemo)
  const qr = quadroEm(q, pfR.cx + sin(angRemo) * (pfR.r + 0.34), 0, pfR.cz + cos(angRemo) * (pfR.r + 0.34), angRemo, -0.18, rng.faixa(-0.12, 0.12))
  addRemo(banco, qr, 2.25)
  if (rng() > 0.35) {
    addRemo(banco, quadroEm(qr, 0.20, 0, 0.05, 0.14, 0.04, -0.15), 2.05)
  }

  // C. Vela enrolada de pano encostada junto à parede
  const angVela = lado * rng.faixa(1.25, 1.55)
  const pfV = perfilParede(0.2, angVela)
  const qv = quadroEm(q, pfV.cx + sin(angVela) * (pfV.r + 0.30), 0.18, pfV.cz + cos(angVela) * (pfV.r + 0.30), angVela + PI * 0.5, 0, PI * 0.5)
  addCilindroOrg(banco, 'palha', qv, { rBase: 0.17, rTopo: 0.15, y0: -0.95, y1: 0.95, lados: 9, aneis: 4, barriga: 0.03, rug: 0.08 })
  for (const ty of [-0.55, 0.55]) {
    addCilindroOrg(banco, 'corda', quadroEm(qv, 0, ty, 0), { rBase: 0.175, rTopo: 0.175, y0: -0.03, y1: 0.03, lados: 9, aneis: 1 })
  }
}

/** Constrói um remo artesanal (cabo cilíndrico + pá achatada de tábua). */
export function addRemo(banco, q, comp = 2.2) {
  addCilindroOrg(banco, 'madeira', q, { rBase: 0.024, rTopo: 0.022, y0: 0, y1: comp * 0.72, lados: 6, aneis: 2 })
  addTabua(banco, 'tabua', quadroEm(q, 0, comp * 0.84, 0, 0, 0, PI * 0.5), comp * 0.34, 0.16, 0.024, { segX: 2, rug: 0.004 })
}

function powSeg(v, e) {
  return v <= 0 ? 0 : Math.pow(v, e)
}
