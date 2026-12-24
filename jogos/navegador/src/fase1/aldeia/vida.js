// Vida cotidiana do Porto das Velas: barraca de peixe e fruta, varais com bandeirinhas,
// postes com lanternas, bote virado, carrinho de mão, cavaletes de redes, barris, cestos,
// pilhas de lenha, cercas baixas rústicas e vasos com plantas.
import { BARRACA } from '../plano.js'
import {
  criarRng, chao, longeDaTrilha,
  criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo, addGrade,
} from './base.js'
import { addRemo } from './cabana.js'

const { sin, cos, atan2, hypot, max, PI } = Math

const CORES_BANDEIRA = [0xefe3c8, 0xd86b45, 0x3b6e8c, 0xe3b857, 0x5c8454, 0xb8523d, 0xe8d5a8]
const CORES_FRUTA = [0xe87a24, 0xf0be2e, 0xc93b2b, 0x7aa832, 0xd95b26]
const CORES_PEIXE = [0xaec4d4, 0x8ea9bd, 0xc6d5de, 0x7793a8, 0xd2c4a6]
const TONS_PALHA = [0xffffff, 0xf2e3be, 0xdec896, 0xccb580]
const TONS_FOLHA = [0xffffff, 0xe2f0cc, 0xc7deab, 0xd9e8b8]
const TONS_BOIA = [0xd4a373, 0xc87d55, 0xe2c290, 0x5c7f99, 0xb86246]

/** Constrói todos os elementos de vida da aldeia. */
export function construirVida(ctx, ancorasCabanas) {
  const rng = criarRng(7711)
  construirBarraca(ctx, rng)
  construirPostesEVarais(ctx, ancorasCabanas, rng)
  construirBoteVirado(ctx, rng)
  construirCarrinho(ctx, rng)
  construirCavaletesRede(ctx, rng)
  construirGruposApoio(ctx, rng)
  construirCercas(ctx, rng)
}

/** Barraca de peixe e fruta em BARRACA, logo à esquerda da chegada do jogador. */
function construirBarraca(ctx, rng) {
  const { banco, inst, colisores, luzes } = ctx
  const yBase = chao(BARRACA.x, BARRACA.z)
  const q = criarQuadro(BARRACA.x, yBase, BARRACA.z, BARRACA.rumo, 0, 0)

  // 1. Quatro postes tortos de galho grosso + travessas + escoras
  const postesB = [
    { x: -1.45, z: 0.72, h: 2.65, tx: -0.06, tz: 0.04 },
    { x: 1.45, z: 0.72, h: 2.62, tx: 0.05, tz: 0.05 },
    { x: -1.45, z: -0.78, h: 2.25, tx: -0.05, tz: -0.06 },
    { x: 1.45, z: -0.78, h: 2.22, tx: 0.06, tz: -0.04 },
  ]
  for (let i = 0; i < postesB.length; i++) {
    const pt = postesB[i]
    addCilindroOrg(banco, 'casca', quadroEm(q, pt.x, -0.30, pt.z), {
      rBase: 0.095, rTopo: 0.072, y0: 0, y1: pt.h + 0.30,
      lados: 7, aneis: 4, tortoX: pt.tx, tortoZ: pt.tz, rug: 0.12, seed: i * 2.1 + 1,
    })
    // Amarração de corda perto do topo
    addCilindroOrg(banco, 'corda', quadroEm(q, pt.x + pt.tx, pt.h - 0.14, pt.z + pt.tz), {
      rBase: 0.095, rTopo: 0.095, y0: -0.045, y1: 0.045, lados: 7, aneis: 1,
    })
  }
  // Travessas do teto
  addTubo(banco, 'galho', q, [[-1.72, 2.58, 0.78], [0, 2.66, 0.76], [1.72, 2.55, 0.78]], 0.058, 5)
  addTubo(banco, 'galho', q, [[-1.68, 2.18, -0.82], [0, 2.22, -0.84], [1.68, 2.16, -0.82]], 0.055, 5)
  for (const sx of [-1.45, 0, 1.45]) {
    addTubo(banco, 'galho', q, [[sx, 2.18, -0.95], [sx, 2.42, -0.05], [sx, 2.60, 0.96]], 0.048, 5)
  }

  // 2. Toldo de vela drapeado com dobra suave + franja frontal de palha
  addGrade(banco, 'pano', q, 10, 6, (u, v) => {
    const x = (u - 0.5) * 3.55
    const z = -1.02 + v * 2.10
    const yBaseT = 2.16 + v * 0.48
    const dobra = -sin(u * PI * 2) * 0.045 - sin(v * PI) * 0.09 + sin(u * PI * 4) * 0.015
    // Borda frontal cai como aba de feira
    const aba = v > 0.88 ? -(v - 0.88) * 1.85 : 0
    return [x, yBaseT + dobra + aba, z]
  }, { escalaU: 3.55, escalaV: 2.15, dupla: true, espessura: 0.02 })

  // Feixes de palha na borda traseira e lateral do toldo
  for (let i = 0; i < 24; i++) {
    const u = i / 23
    const lx = (u - 0.5) * 3.35
    const pm = q(lx, 2.16, -1.02)
    inst.palha.push({
      x: pm[0], y: pm[1], z: pm[2],
      rx: 0.25, ry: BARRACA.rumo + PI + rng.faixa(-0.2, 0.2), rz: rng.faixa(-0.18, 0.18),
      sx: rng.faixa(0.85, 1.25), sy: rng.faixa(0.75, 1.15), sz: 1,
      cor: rng.item(TONS_PALHA),
    })
  }

  // 3. Balcão robusto de tábuas grossas (mesa principal + saia de tábuas + prateleira inclinada de exposição)
  // Tampo do balcão a y = 0.88
  for (let t = 0; t < 4; t++) {
    const z = -0.35 + t * 0.26
    addTabua(banco, 'tabua', quadroEm(q, 0, 0.88, z, rng.faixa(-0.015, 0.015)), 2.95, 0.055, 0.23, { segX: 4, rug: 0.006 })
  }
  // Saia frontal de tábuas verticais com folga (esconde embaixo do balcão com estilo artesanal)
  for (let i = 0; i < 11; i++) {
    const x = -1.32 + i * 0.264
    addTabua(banco, 'tabua', quadroEm(q, x, 0.42, 0.56, 0, 0, PI * 0.5 + rng.faixa(-0.02, 0.02)), 0.88, 0.22, 0.042, { segX: 2, rug: 0.007 })
  }
  // Travessa frontal de madeira + prateleira baixa
  addTabua(banco, 'madeira', quadroEm(q, 0, 0.82, 0.60), 2.98, 0.09, 0.06, { segX: 3 })
  addTabua(banco, 'tabua', quadroEm(q, 0, 0.28, -0.08), 2.75, 0.045, 0.65, { segX: 3 })

  // 4. Três caixotes inclinados em cima do balcão com peixes frescos (esq) e frutas coloridas (centro/dir)
  const caixotes = [
    { x: -0.88, tipo: 'peixe', larg: 0.82, prof: 0.56 },
    { x: 0.02, tipo: 'fruta', larg: 0.78, prof: 0.54 },
    { x: 0.90, tipo: 'fruta', larg: 0.78, prof: 0.54 },
  ]
  for (let ci = 0; ci < caixotes.length; ci++) {
    const cx = caixotes[ci]
    const qc = quadroEm(q, cx.x, 0.96, 0.14, rng.faixa(-0.06, 0.06), 0.22, 0)
    // Fundo e 4 bordas do caixote
    addTabua(banco, 'tabua', qc, cx.larg, 0.03, cx.prof, { segX: 2 })
    addTabua(banco, 'tabua', quadroEm(qc, 0, 0.08, cx.prof * 0.5), cx.larg, 0.14, 0.03, { segX: 1 })
    addTabua(banco, 'tabua', quadroEm(qc, 0, 0.08, -cx.prof * 0.5), cx.larg, 0.14, 0.03, { segX: 1 })
    addTabua(banco, 'tabua', quadroEm(qc, -cx.larg * 0.5, 0.08, 0, PI * 0.5), cx.prof, 0.14, 0.03, { segX: 1 })
    addTabua(banco, 'tabua', quadroEm(qc, cx.larg * 0.5, 0.08, 0, PI * 0.5), cx.prof, 0.14, 0.03, { segX: 1 })

    if (cx.tipo === 'peixe') {
      // 11 peixes empilhados no caixote
      for (let p = 0; p < 11; p++) {
        const px = rng.faixa(-cx.larg * 0.34, cx.larg * 0.34)
        const py = 0.06 + (p > 6 ? 0.055 : 0)
        const pz = rng.faixa(-cx.prof * 0.32, cx.prof * 0.32)
        const pm = qc(px, py, pz)
        inst.peixes.push({
          x: pm[0], y: pm[1], z: pm[2],
          rx: rng.faixa(-0.2, 0.2),
          ry: BARRACA.rumo + rng.faixa(-0.8, 0.8),
          rz: PI * 0.5 + rng.faixa(-0.25, 0.25), // deitados de lado
          sx: rng.faixa(0.85, 1.20),
          sy: rng.faixa(0.85, 1.15),
          sz: rng.faixa(0.85, 1.15),
          cor: rng.item(CORES_PEIXE),
        })
      }
    } else {
      // 26 frutas empilhadas em pirâmide colorida no caixote
      const corBase = ci === 1 ? CORES_FRUTA[0] : CORES_FRUTA[2]
      for (let f = 0; f < 26; f++) {
        const camada = f < 16 ? 0 : (f < 23 ? 1 : 2)
        const amp = camada === 0 ? 0.36 : (camada === 1 ? 0.24 : 0.12)
        const fx = rng.faixa(-cx.larg * amp, cx.larg * amp)
        const fz = rng.faixa(-cx.prof * amp, cx.prof * amp)
        const fy = 0.08 + camada * 0.095 + rng.faixa(-0.015, 0.015)
        const pm = qc(fx, fy, fz)
        inst.frutas.push({
          x: pm[0], y: pm[1], z: pm[2],
          rx: rng.faixa(0, PI), ry: rng.faixa(0, PI), rz: rng.faixa(0, PI),
          sx: rng.faixa(0.88, 1.18), sy: rng.faixa(0.85, 1.15), sz: rng.faixa(0.88, 1.18),
          cor: rng() < 0.65 ? corBase : rng.item(CORES_FRUTA),
        })
      }
    }
  }

  // 5. Varal de peixes secando pendurados sob o toldo frontal!
  addTubo(banco, 'corda', q, [[-1.35, 2.25, 0.65], [-0.45, 2.15, 0.65], [0.45, 2.15, 0.65], [1.35, 2.25, 0.65]], 0.014, 4)
  for (let p = 0; p < 5; p++) {
    const lx = -0.95 + p * 0.36
    const ly = 2.02 - sin(((p + 1) / 6) * PI) * 0.08
    const pm = q(lx, ly, 0.65)
    inst.peixes.push({
      x: pm[0], y: pm[1], z: pm[2],
      rx: 0, ry: BARRACA.rumo + rng.faixa(-0.3, 0.3), rz: -PI * 0.5 + rng.faixa(-0.08, 0.08),
      sx: rng.faixa(0.95, 1.25), sy: rng.faixa(0.95, 1.2), sz: rng.faixa(0.95, 1.2),
      cor: rng.item(CORES_PEIXE),
    })
  }

  // 6. Cestos com fruta e peixe ao lado da barraca no chão
  const cestosB = [
    { lx: -1.92, lz: 0.45, tipo: 'fruta', alto: false },
    { lx: 1.90, lz: 0.52, tipo: 'peixe', alto: false },
    { lx: 2.05, lz: -0.25, tipo: 'vazio', alto: true },
  ]
  for (const cb of cestosB) {
    const pm = q(cb.lx, 0, cb.lz)
    const yS = chao(pm[0], pm[2])
    const item = { x: pm[0], y: yS - 0.02, z: pm[2], ry: rng.faixa(0, PI * 2), sx: 1, sy: 1, sz: 1 }
    if (cb.alto) inst.cestosAltos.push(item)
    else inst.cestos.push(item)
    if (cb.tipo === 'fruta') {
      encherCestoFruta(inst, pm[0], yS + 0.42, pm[2], rng, 18)
    } else if (cb.tipo === 'peixe') {
      encherCestoPeixe(inst, pm[0], yS + 0.42, pm[2], rng, 7)
    }
  }

  // 7. Trepadeira enrolada no poste esquerdo da barraca + musgo na base
  const ptsTr = []
  for (let s = 0; s <= 7; s++) {
    const t = s / 7
    const a = t * PI * 3
    const lx = -1.45 + cos(a) * 0.13
    const ly = 0.1 + t * 2.35
    const lz = 0.72 - sin(a) * 0.13
    ptsTr.push([lx, ly, lz])
    if (s > 1) {
      const pm = q(lx, ly, lz)
      for (let fl = 0; fl < 3; fl++) {
        inst.folhas.push({
          x: pm[0] + rng.faixa(-0.08, 0.08), y: pm[1] + rng.faixa(-0.05, 0.08), z: pm[2] + rng.faixa(-0.08, 0.08),
          rx: rng.faixa(-0.5, 0.5), ry: rng.faixa(0, PI * 2), rz: rng.faixa(-0.3, 0.3),
          sx: rng.faixa(0.75, 1.15), sy: rng.faixa(0.75, 1.15), sz: 1,
          cor: rng.item(TONS_FOLHA),
        })
      }
    }
  }
  addTubo(banco, 'galho', q, ptsTr, 0.022, 4)
  addTufo(banco, 'musgo', quadroEm(q, -1.50, 0.06, 0.75), 0.36, 0.14, 0.32, 3.1, 6, 4)
  addTufo(banco, 'musgo', quadroEm(q, 1.48, 0.06, -0.78), 0.32, 0.12, 0.30, 5.4, 6, 4)

  // 8. Lanterna pendurada no canto frontal direito da barraca + luz quente de altíssima prioridade!
  const pLant = q(1.58, 2.48, 0.96)
  inst.lanternas.push({ x: pLant[0], y: pLant[1], z: pLant[2], fase: 0.7, vel: 1.35, amp: 0.075 })
  luzes.push({ x: pLant[0], y: pLant[1] - 0.32, z: pLant[2], cor: 0xffb85c, forca: 2.6, prio: 12 })

  // 9. Colisor de caixa rodada da barraca
  colisores.push({
    x: BARRACA.x,
    z: BARRACA.z,
    hx: 1.58,
    hz: 0.96,
    rot: BARRACA.rumo,
    y0: yBase - 0.5,
    y1: yBase + 2.6,
  })
}

/** Postes artesanais com lanternas + varais em catenária com bandeirinhas de vela entre postes e cabanas. */
function construirPostesEVarais(ctx, ancorasCabanas, rng) {
  const { banco, inst, colisores, luzes } = ctx

  // 10 postes estratégicos, todos a >= 2.7 m do eixo da trilha TRILHA
  const defs = [
    { x: -3.6, z: 53.5, h: 4.35, braco: 0.85, lant: true, prio: 13 },  // 0: entrada sul oeste
    { x: 5.6, z: 52.8, h: 4.45, braco: -2.25, lant: true, prio: 13 },  // 1: entrada sul leste
    { x: -4.2, z: 43.0, h: 4.25, braco: 0.65, lant: true, prio: 11 },  // 2: frente barraca / praça sul-oeste
    { x: 7.9, z: 42.0, h: 4.30, braco: -2.10, lant: true, prio: 10 },  // 3: leste trilha sul
    { x: -7.2, z: 31.8, h: 4.20, braco: 1.20, lant: true, prio: 8 },   // 4: borda oeste da praça
    { x: 8.6, z: 33.8, h: 4.35, braco: -1.65, lant: true, prio: 9 },   // 5: borda leste da praça
    { x: -4.2, z: 27.2, h: 4.15, braco: 0.45, lant: false, prio: 0 },  // 6: noroeste praça
    { x: 6.5, z: 27.2, h: 4.20, braco: -2.45, lant: true, prio: 7 },   // 7: nordeste praça
    { x: -3.8, z: 19.5, h: 4.35, braco: 0.95, lant: true, prio: 7 },   // 8: saída norte oeste
    { x: 4.4, z: 20.5, h: 4.30, braco: -2.20, lant: false, prio: 0 },  // 9: saída norte leste
  ]

  const topos = []
  for (let i = 0; i < defs.length; i++) {
    const d = defs[i]
    const yS = chao(d.x, d.z)
    const tx = rng.faixa(-0.16, 0.16), tz = rng.faixa(-0.16, 0.16)
    const q = criarQuadro(d.x, yS, d.z, 0, 0, 0)

    // Tronco torto do poste enterrado 0.4 m
    addCilindroOrg(banco, 'casca', q, {
      rBase: 0.14, rTopo: 0.088, y0: -0.40, y1: d.h,
      lados: 7, aneis: 5, tortoX: tx, tortoZ: tz, rug: 0.12, seed: i * 3.1 + 0.5,
    })
    // Base reforçada com pedrinhas/musgo
    addTufo(banco, 'musgo', quadroEm(q, rng.faixa(-0.1, 0.1), 0.07, rng.faixa(-0.1, 0.1)), 0.34, 0.14, 0.30, i * 1.8, 6, 4)
    // Amarração de corda perto do topo (onde os varais prendem)
    addCilindroOrg(banco, 'corda', quadroEm(q, tx, d.h - 0.22, tz), {
      rBase: 0.108, rTopo: 0.108, y0: -0.055, y1: 0.055, lados: 7, aneis: 1,
    })

    if (d.lant) {
      // Braço curvo de galho + mão-francesa + gancho de metal + lanterna balançando!
      const dx = sin(d.braco), dz = cos(d.braco)
      const yB = d.h - 0.55
      addTubo(banco, 'galho', q, [
        [tx, yB, tz],
        [tx + dx * 0.42, yB + 0.12, tz + dz * 0.42],
        [tx + dx * 0.84, yB + 0.04, tz + dz * 0.84],
      ], [0.055, 0.046, 0.036], 5)
      // Mão-francesa diagonal
      addTubo(banco, 'galho', q, [
        [tx, yB - 0.48, tz],
        [tx + dx * 0.48, yB + 0.06, tz + dz * 0.48],
      ], 0.035, 4)
      // Amarração de corda na junção do braço
      addCilindroOrg(banco, 'corda', quadroEm(q, tx, yB, tz), {
        rBase: 0.115, rTopo: 0.115, y0: -0.04, y1: 0.04, lados: 7, aneis: 1,
      })

      const lx = d.x + tx + dx * 0.82
      const ly = yS + yB + 0.02
      const lz = d.z + tz + dz * 0.82
      inst.lanternas.push({
        x: lx, y: ly, z: lz,
        fase: rng.faixa(0, PI * 2),
        vel: rng.faixa(1.05, 1.55),
        amp: rng.faixa(0.055, 0.095),
      })
      if (d.prio > 0) {
        luzes.push({ x: lx, y: ly - 0.32, z: lz, cor: 0xffb34e, forca: 2.5, prio: d.prio })
      }
    }

    // Colisor fino do poste (para não atravessar o tronco)
    colisores.push({ x: d.x, z: d.z, r: 0.22, y0: yS - 0.5, y1: yS + d.h })
    topos.push({ x: d.x + tx, y: yS + d.h - 0.20, z: d.z + tz })
  }

  // Função que cria uma corda em catenária + bandeirinhas coloridas animáveis entre dois pontos A e B
  const ligarVaral = (a, b, flecha = 0.68, comBandeiras = true) => {
    const dist = hypot(b.x - a.x, b.z - a.z)
    const segs = max(6, Math.round(dist * 1.1))
    const pts = []
    const qId = (x, y, z) => [x, y, z]
    for (let s = 0; s <= segs; s++) {
      const t = s / segs
      const x = a.x + (b.x - a.x) * t
      const z = a.z + (b.z - a.z) * t
      const y = a.y + (b.y - a.y) * t - 4 * flecha * t * (1 - t)
      pts.push([x, y, z])
    }
    addTubo(banco, 'corda', qId, pts, 0.017, 4, { fecharIni: false, fecharFim: false })

    if (!comBandeiras) return
    const nBand = max(4, Math.min(11, Math.round(dist / 1.15)))
    const angLinha = atan2(b.x - a.x, b.z - a.z)
    for (let k = 1; k <= nBand; k++) {
      const t = k / (nBand + 1)
      const x = a.x + (b.x - a.x) * t
      const z = a.z + (b.z - a.z) * t
      const y = a.y + (b.y - a.y) * t - 4 * flecha * t * (1 - t)
      inst.bandeirinhas.push({
        x, y, z,
        // Orientação base: plano da bandeirinha alinhado à corda (eixo local X ao longo da corda!)
        ry: angLinha - PI * 0.5,
        sx: rng.faixa(0.88, 1.18),
        sy: rng.faixa(0.88, 1.20),
        sz: 1,
        fase: t * 5.0 + rng.faixa(0, PI * 2),
        vel: rng.faixa(1.7, 2.3),
        amp: rng.faixa(0.14, 0.28),
        cor: rng.item(CORES_BANDEIRA),
      })
    }
  }

  // Rede de varais cobrindo a chegada, a praça e a saída norte!
  const pares = [
    [0, 1, 0.65], // arco de entrada logo à frente de INICIO!
    [0, 2, 0.58],
    [1, 3, 0.58],
    [2, 3, 0.85], // cruza a praça sul
    [2, 4, 0.62],
    [3, 5, 0.55],
    [4, 6, 0.50],
    [5, 7, 0.52],
    [6, 7, 0.72], // cruza o norte da praça
    [8, 9, 0.60], // arco de saída norte rumo ao riacho
  ]
  for (const [ia, ib, fl] of pares) {
    ligarVaral(topos[ia], topos[ib], fl, true)
  }

  // Liga também 4 varais dos postes aos beirais das cabanas!
  if (ancorasCabanas && ancorasCabanas.length >= 6) {
    ligarVaral(topos[2], ancorasCabanas[0], 0.55, true)
    ligarVaral(topos[4], ancorasCabanas[1], 0.50, true)
    ligarVaral(topos[5], ancorasCabanas[4], 0.52, true)
    ligarVaral(topos[3], ancorasCabanas[5], 0.48, true)
  }
}

/** Bote de pescador virado para manutenção sobre dois cavaletes, com remos e rede de cortiça. */
function construirBoteVirado(ctx, rng) {
  const { banco, inst, colisores } = ctx
  const bx = -8.6, bz = 36.2, rot = 0.42
  if (!longeDaTrilha(bx, bz, 1.9)) return
  const yBase = chao(bx, bz)
  const q = criarQuadro(bx, yBase, bz, rot, 0, 0)

  // Dois cavaletes de tronco baixo sustentando o bote
  for (const lx of [-1.05, 1.05]) {
    addCilindroOrg(banco, 'casca', quadroEm(q, lx, 0.14, 0, 0, PI * 0.5, 0), {
      rBase: 0.13, rTopo: 0.11, y0: -0.78, y1: 0.78, lados: 7, aneis: 3, rug: 0.12,
    })
  }

  // Bote virado (levemente tombado de lado para mostrar a silhueta linda e a cavidade de baixo!)
  const qb = quadroEm(q, 0, 0.24, 0, 0, 0.22, 0.04)
  const comp = 3.55, boca = 0.76, alt = 0.72

  const ptBote = (u, v, lado, off = 0) => {
    const x = u * (comp * 0.5)
    const formaU = u >= 0 ? Math.pow(max(0, 1 - u * u), 0.55) : Math.pow(max(0, 1 - u * u * 0.75), 0.45)
    const w = boca * formaU * Math.pow(sin(v * PI * 0.5), 0.72)
    const yQ = alt * (0.85 + 0.18 * cos(u * PI * 0.5))
    const y = yQ * Math.pow(max(0, cos(v * PI * 0.5)), 0.78)
    return [x, y + off * cos(v * PI * 0.5), lado * (w + off * sin(v * PI * 0.5))]
  }

  // 6 fiadas de tábuas clinker por lado + forro interno
  for (const lado of [-1, 1]) {
    addGrade(banco, 'madeira', qb, 10, 4, (u01, v) => ptBote(u01 * 2 - 1, v, lado, -0.03), {
      escalaU: comp, escalaV: boca * 1.4, inverter: lado === 1,
    })
    const nF = 6
    for (let f = 0; f < nF; f++) {
      const v0 = f / nF, v1 = Math.min(1, (f + 1.08) / nF)
      addGrade(banco, 'tabua', qb, 10, 1, (u01, vf) => ptBote(u01 * 2 - 1, v0 + (v1 - v0) * vf, lado, vf * 0.022), {
        escalaU: comp, escalaV: 0.22, inverter: lado === -1,
      })
    }
  }
  // Quilha do bote + 2 bancos internos visíveis por baixo
  const ptsQ = []
  for (let i = 0; i <= 10; i++) ptsQ.push(ptBote((i / 10) * 2 - 1, 0, 1, 0.04))
  addTubo(banco, 'madeira', qb, ptsQ, 0.048, 5, { achatarY: 1.4 })
  for (const lx of [-0.6, 0.45]) {
    addTabua(banco, 'tabua', quadroEm(qb, lx, 0.16, 0), 0.24, 0.035, 1.18, { segX: 1 })
  }

  // Dois remos apoiados no costado do bote
  addRemo(banco, quadroEm(q, 0.35, 0.02, 0.92, 0.25, -0.52, 0.18), 2.15)
  addRemo(banco, quadroEm(q, -0.20, 0.02, 0.96, -0.15, -0.48, -0.12), 2.05)

  // Rede jogada sobre a traseira do bote + 6 boias de cortiça
  for (let row = 0; row <= 4; row++) {
    const pts = []
    for (let col = 0; col <= 5; col++) {
      const u = -0.82 + (col / 5) * 0.72
      const s = (row / 4) * 2 - 1
      const p = ptBote(u, Math.abs(s) * 0.92, s < 0 ? -1 : 1, 0.045)
      pts.push(p)
    }
    addTubo(banco, 'corda', qb, pts, 0.011, 4)
  }
  for (let b = 0; b < 6; b++) {
    const p = ptBote(-0.78 + b * 0.14, 0.95, 1, 0.06)
    const pm = qb(p[0], p[1], p[2])
    inst.boias.push({
      x: pm[0], y: pm[1], z: pm[2],
      rx: rng.faixa(-0.5, 0.5), ry: rng.faixa(0, PI), rz: rng.faixa(0, PI),
      sx: 0.95, sy: 0.95, sz: 0.95, cor: rng.item(TONS_BOIA),
    })
  }

  // Colisor de caixa rodada do bote
  colisores.push({
    x: bx, z: bz, hx: 1.82, hz: 0.82, rot,
    y0: yBase - 0.5, y1: yBase + 1.05,
  })
}

/** Carrinho de mão artesanal de madeira com roda raiada e carga de frutas/lenha. */
function construirCarrinho(ctx, rng) {
  const { banco, inst, colisores } = ctx
  const cx = 7.8, cz = 49.0, rot = -0.68
  if (!longeDaTrilha(cx, cz, 1.0)) return
  const yBase = chao(cx, cz)
  const q = criarQuadro(cx, yBase, cz, rot, 0, 0)

  // Roda frontal em x = +0.72, y = 0.28 (aro de madeira + aro de metal + cubo + 6 raios)
  const qRoda = quadroEm(q, 0.72, 0.28, 0)
  const aroPts = []
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * PI * 2
    aroPts.push([cos(a) * 0.26, sin(a) * 0.26, 0])
  }
  addTubo(banco, 'madeira', qRoda, aroPts, 0.032, 5, { fecharIni: false, fecharFim: false })
  const aroMet = []
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * PI * 2
    aroMet.push([cos(a) * 0.292, sin(a) * 0.292, 0])
  }
  addTubo(banco, 'metal', qRoda, aroMet, 0.012, 4, { fecharIni: false, fecharFim: false })
  addCilindroOrg(banco, 'metal', quadroEm(qRoda, 0, 0, 0, 0, PI * 0.5, 0), {
    rBase: 0.048, rTopo: 0.048, y0: -0.10, y1: 0.10, lados: 7, aneis: 1,
  })
  for (let r = 0; r < 6; r++) {
    const a = (r / 6) * PI * 2
    addTubo(banco, 'madeira', qRoda, [[0, 0, 0], [cos(a) * 0.25, sin(a) * 0.25, 0]], 0.016, 4)
  }

  // Dois varais compridos (cabos de empurrar até a roda)
  for (const lz of [-0.26, 0.26]) {
    addTubo(banco, 'galho', q, [[-0.95, 0.52, lz * 1.15], [0, 0.42, lz], [0.78, 0.28, lz * 0.35]], 0.032, 5)
    // Pé de apoio traseiro no chão
    addTubo(banco, 'galho', q, [[-0.42, 0.44, lz], [-0.46, 0.0, lz * 1.08]], 0.028, 5)
  }

  // Caçamba trapezoidal de tábuas
  const qCac = quadroEm(q, -0.02, 0.48, 0, 0, 0, -0.08)
  addTabua(banco, 'tabua', qCac, 0.92, 0.035, 0.56, { segX: 2 })
  addTabua(banco, 'tabua', quadroEm(qCac, 0, 0.18, 0.32, 0, -0.25, 0), 0.98, 0.32, 0.035, { segX: 2 })
  addTabua(banco, 'tabua', quadroEm(qCac, 0, 0.18, -0.32, 0, 0.25, 0), 0.98, 0.32, 0.035, { segX: 2 })
  addTabua(banco, 'tabua', quadroEm(qCac, 0.50, 0.18, 0, PI * 0.5, 0.28, 0), 0.64, 0.34, 0.035, { segX: 2 })
  addTabua(banco, 'tabua', quadroEm(qCac, -0.48, 0.15, 0, PI * 0.5, -0.20, 0), 0.60, 0.28, 0.035, { segX: 2 })

  // Carga: torinhas de lenha + punhado de frutas no carrinho
  for (let t = 0; t < 5; t++) {
    const lz = -0.18 + t * 0.09
    addCilindroOrg(banco, 'casca', quadroEm(qCac, -0.04, 0.12 + (t % 2) * 0.08, lz, 0, 0, PI * 0.5), {
      rBase: 0.068, rTopo: 0.062, y0: -0.36, y1: 0.36, lados: 6, aneis: 2, rug: 0.10,
    })
  }
  for (let f = 0; f < 14; f++) {
    const pm = qCac(rng.faixa(-0.28, 0.30), rng.faixa(0.22, 0.34), rng.faixa(-0.22, 0.22))
    inst.frutas.push({
      x: pm[0], y: pm[1], z: pm[2],
      rx: rng.faixa(0, PI), ry: rng.faixa(0, PI), rz: 0,
      sx: 1, sy: 1, sz: 1, cor: rng.item(CORES_FRUTA),
    })
  }

  colisores.push({ x: cx, z: cz, r: 0.85, y0: yBase - 0.4, y1: yBase + 0.95 })
}

/** Dois cavaletes rústicos de galho com redes de pesca secando e fileira de boias de cortiça. */
function construirCavaletesRede(ctx, rng) {
  const { banco, inst, colisores } = ctx
  const locais = [
    { x: -10.5, z: 51.0, rot: 0.55 },
    { x: 9.8, z: 37.8, rot: -0.45 },
  ]
  for (let k = 0; k < locais.length; k++) {
    const l = locais[k]
    if (!longeDaTrilha(l.x, l.z, 1.4)) continue
    const yBase = chao(l.x, l.z)
    const q = criarQuadro(l.x, yBase, l.z, l.rot, 0, 0)

    // 2 forquilhas em X nas pontas + barra horizontal superior
    for (const lx of [-1.25, 1.25]) {
      addTubo(banco, 'galho', q, [[lx, -0.25, -0.48], [lx, 1.82, 0.08]], [0.062, 0.044], 5)
      addTubo(banco, 'galho', q, [[lx, -0.25, 0.48], [lx, 1.82, -0.08]], [0.062, 0.044], 5)
      addCilindroOrg(banco, 'corda', quadroEm(q, lx, 1.66, 0), { rBase: 0.085, rTopo: 0.085, y0: -0.04, y1: 0.04, lados: 6, aneis: 1 })
    }
    addTubo(banco, 'galho', q, [[-1.52, 1.66, 0], [0, 1.70, 0.02], [1.52, 1.65, 0]], 0.048, 5)

    // Rede drapeada em dupla cortina (frente e trás) com cordas trançadas
    for (const lado of [-1, 1]) {
      const ptR = (u, v) => {
        const x = (u - 0.5) * 2.35
        const flecha = sin(u * PI) * 0.22 * (1 - v * 0.3)
        const y = 1.66 * (1 - v) + 0.24 * v - flecha
        const z = lado * (0.04 + v * 0.36 + sin(v * PI) * 0.09)
        return [x, y, z]
      }
      for (let r = 0; r <= 5; r++) {
        const pts = []
        for (let c = 0; c <= 7; c++) pts.push(ptR(c / 7, r / 5))
        addTubo(banco, 'corda', q, pts, r === 5 ? 0.020 : 0.010, 4)
      }
      for (let c = 0; c <= 7; c++) {
        const pts = []
        for (let r = 0; r <= 5; r++) pts.push(ptR(c / 7, r / 5))
        addTubo(banco, 'corda', q, pts, 0.010, 4)
      }
      // Boias de cortiça na barra inferior da rede
      for (let b = 0; b <= 6; b++) {
        const p = ptR(b / 6, 1)
        const pm = q(p[0], p[1], p[2])
        inst.boias.push({
          x: pm[0], y: pm[1], z: pm[2],
          rx: rng.faixa(-0.3, 0.3), ry: l.rot + rng.faixa(-0.2, 0.2), rz: PI * 0.5,
          sx: 0.92, sy: 0.92, sz: 0.92, cor: rng.item(TONS_BOIA),
        })
      }
    }

    colisores.push({ x: l.x, z: l.z, hx: 1.38, hz: 0.45, rot: l.rot, y0: yBase - 0.4, y1: yBase + 1.8 })
  }
}

/** Grupos de barris (com colisores), cestos cheios, pilhas de lenha, tocos/troncos e vasos. */
function construirGruposApoio(ctx, rng) {
  const { banco, inst, colisores } = ctx

  // 1. Grupos de barris (todos verificados contra a trilha!)
  const barris = [
    { x: -4.1, z: 48.3, s: 1.00 }, { x: -4.75, z: 49.05, s: 0.92 },
    { x: 8.6, z: 43.2, s: 1.02 }, { x: 9.35, z: 42.55, s: 0.94 },
    { x: 10.6, z: 30.8, s: 1.04 }, { x: 10.0, z: 31.6, s: 0.95 },
    { x: -10.2, z: 25.8, s: 1.00 }, { x: -9.45, z: 25.25, s: 0.92 },
    { x: 6.7, z: 24.8, s: 0.98 }, { x: 7.45, z: 25.35, s: 0.90 },
    { x: -9.8, z: 39.2, s: 0.96 },
  ]
  for (let i = 0; i < barris.length; i++) {
    const b = barris[i]
    if (!longeDaTrilha(b.x, b.z, 0.5)) continue
    const yS = chao(b.x, b.z)
    inst.barris.push({ x: b.x, y: yS - 0.03, z: b.z, ry: rng.faixa(0, PI * 2), sx: b.s, sy: b.s, sz: b.s })
    colisores.push({ x: b.x, z: b.z, r: 0.38 * b.s, y0: yS - 0.4, y1: yS + 0.92 * b.s })
  }

  // 2. Cestos extras espalhados perto das cabanas e da praça (alguns com peixe/fruta)
  const cestos = [
    { x: -8.6, z: 44.2, tipo: 'fruta', alto: false },
    { x: 8.9, z: 45.2, tipo: 'peixe', alto: false },
    { x: 10.4, z: 34.4, tipo: 'fruta', alto: false },
    { x: -10.8, z: 33.6, tipo: 'vazio', alto: true },
    { x: -4.9, z: 24.8, tipo: 'fruta', alto: false },
    { x: 6.1, z: 23.2, tipo: 'vazio', alto: true },
    { x: -5.4, z: 40.5, tipo: 'peixe', alto: false },
  ]
  for (const cs of cestos) {
    if (!longeDaTrilha(cs.x, cs.z, 0.45)) continue
    const yS = chao(cs.x, cs.z)
    const esc = rng.faixa(0.92, 1.12)
    const it = { x: cs.x, y: yS - 0.02, z: cs.z, ry: rng.faixa(0, PI * 2), sx: esc, sy: esc, sz: esc }
    if (cs.alto) inst.cestosAltos.push(it)
    else inst.cestos.push(it)
    if (cs.tipo === 'fruta') encherCestoFruta(inst, cs.x, yS + 0.40 * esc, cs.z, rng, 14)
    if (cs.tipo === 'peixe') encherCestoPeixe(inst, cs.x, yS + 0.40 * esc, cs.z, rng, 5)
  }

  // 3. Pilhas de lenha com toco de corte (3 pontos junto às cabanas)
  const lenhas = [
    { x: -9.2, z: 45.6, rot: 0.40 },
    { x: 11.6, z: 36.8, rot: -0.75 },
    { x: -4.2, z: 23.2, rot: 1.15 },
  ]
  for (let k = 0; k < lenhas.length; k++) {
    const ln = lenhas[k]
    if (!longeDaTrilha(ln.x, ln.z, 0.9)) continue
    const yS = chao(ln.x, ln.z)
    const q = criarQuadro(ln.x, yS, ln.z, ln.rot, 0, 0)
    // Pirâmide de toras empilhadas (4 na base, 3 no meio, 2 no topo)
    const camadas = [4, 3, 2]
    for (let c = 0; c < camadas.length; c++) {
      const n = camadas[c]
      for (let i = 0; i < n; i++) {
        const lx = (i - (n - 1) * 0.5) * 0.18 + rng.faixa(-0.015, 0.015)
        const ly = 0.08 + c * 0.145
        const qT = quadroEm(q, lx, ly, rng.faixa(-0.04, 0.04), rng.faixa(-0.05, 0.05), PI * 0.5, 0)
        addCilindroOrg(banco, 'casca', qT, {
          rBase: 0.082, rTopo: 0.078, y0: -0.38, y1: 0.38, lados: 6, aneis: 2, rug: 0.10, tampaBase: false, tampaTopo: false,
        })
        // Tampas claras de madeira cortada nas pontas da tora
        addCilindroOrg(banco, 'tabua', qT, {
          rBase: 0.078, rTopo: 0.074, y0: 0.37, y1: 0.39, lados: 6, aneis: 1,
        })
        addCilindroOrg(banco, 'tabua', qT, {
          rBase: 0.078, rTopo: 0.074, y0: -0.39, y1: -0.37, lados: 6, aneis: 1,
        })
      }
    }
    // Estacas segurando a pilha nos lados
    for (const sx of [-0.44, 0.44]) {
      addCilindroOrg(banco, 'galho', quadroEm(q, sx, -0.1, 0), { rBase: 0.04, rTopo: 0.032, y0: 0, y1: 0.65, lados: 5, aneis: 1 })
    }
    // Toco de corte ao lado
    const pToco = q(0.75, 0, 0.22)
    inst.tocos.push({ x: pToco[0], y: chao(pToco[0], pToco[2]) - 0.04, z: pToco[2], ry: rng.faixa(0, PI * 2), sx: 0.85, sy: 0.85, sz: 0.85 })
    colisores.push({ x: ln.x, z: ln.z, r: 0.65, y0: yS - 0.4, y1: yS + 0.65 })
  }

  // 4. Dois bancos de tronco deitado para sentar na praça (olhando para o palco!)
  const bancos = [
    { x: -3.2, z: 39.2, rot: 0.55 },
    { x: -4.8, z: 34.4, rot: 1.48 },
  ]
  for (const bc of bancos) {
    if (!longeDaTrilha(bc.x, bc.z, 1.0)) continue
    const yS = chao(bc.x, bc.z)
    inst.troncos.push({ x: bc.x, y: yS - 0.02, z: bc.z, ry: bc.rot, sx: 1.0, sy: 1.0, sz: 1.0 })
    colisores.push({ x: bc.x, z: bc.z, hx: 0.95, hz: 0.30, rot: bc.rot, y0: yS - 0.4, y1: yS + 0.46 })
  }

  // 5. Vasos extras com plantas junto à entrada, barraca e postes
  const vasosExtras = [
    [-3.1, 52.8], [5.1, 52.2], [-4.8, 46.2], [-3.7, 42.6], [7.4, 41.6], [-6.6, 32.2], [8.1, 33.4],
  ]
  for (const [vx, vz] of vasosExtras) {
    if (!longeDaTrilha(vx, vz, 0.35)) continue
    const yS = chao(vx, vz)
    const esc = rng.faixa(0.85, 1.15)
    inst.vasos.push({ x: vx, y: yS - 0.02, z: vz, ry: rng.faixa(0, PI * 2), sx: esc, sy: esc, sz: esc })
    for (let fl = 0; fl < 8; fl++) {
      const a = (fl / 8) * PI * 2 + rng.faixa(-0.2, 0.2)
      const sc = rng.faixa(0.65, 1.05) * esc
      inst.folhas.push({
        x: vx + cos(a) * 0.08 * esc, y: yS + 0.40 * esc, z: vz - sin(a) * 0.08 * esc,
        rx: rng.faixa(-2.45, -1.55), ry: a, rz: rng.faixa(-0.25, 0.25),
        sx: sc, sy: sc, sz: sc, cor: rng.item(TONS_FOLHA),
      })
    }
  }
}

/** Trechos de cerca baixa rústica de galhos amarrados com corda, emoldurando a entrada sem fechar caminhos. */
function construirCercas(ctx, rng) {
  const { banco, colisores } = ctx

  const trechos = [
    // Entrada sul esquerda (entre a mata oeste e o poste 0)
    [[-10.2, 54.8], [-8.0, 54.4], [-5.8, 53.9], [-4.2, 53.6]],
    // Entrada sul direita (entre o poste 1 e a borda leste)
    [[6.2, 52.7], [8.2, 52.9], [10.4, 53.4], [12.4, 54.1]],
    // Borda norte-oeste da aldeia (perto da cabana 2)
    [[-11.8, 22.8], [-10.0, 21.2], [-8.2, 19.8]],
  ]

  for (let ti = 0; ti < trechos.length; ti++) {
    const pts = trechos[ti]
    // Filtra garantindo folga da trilha
    const estacas = []
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i]
      if (!longeDaTrilha(x, z, 0.35)) continue
      const y = chao(x, z)
      const h = rng.faixa(0.92, 1.18)
      const q = criarQuadro(x, y, z, 0, rng.faixa(-0.07, 0.07), rng.faixa(-0.07, 0.07))
      addCilindroOrg(banco, 'casca', q, {
        rBase: 0.078, rTopo: 0.058, y0: -0.22, y1: h, lados: 6, aneis: 3, rug: 0.14, seed: ti * 5 + i,
      })
      addTufo(banco, 'musgo', quadroEm(q, rng.faixa(-0.08, 0.08), 0.06, rng.faixa(-0.08, 0.08)), 0.22, 0.09, 0.20, ti + i, 5, 3)
      estacas.push({ x, y, z, h })
    }
    // Duas travessas irregulares de galho + amarrações de corda entre estacas consecutivas
    const qId = (x, y, z) => [x, y, z]
    for (let i = 0; i < estacas.length - 1; i++) {
      const a = estacas[i], b = estacas[i + 1]
      for (const frac of [0.42, 0.78]) {
        const ya = a.y + a.h * frac, yb = b.y + b.h * frac
        const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5
        const my = (ya + yb) * 0.5 + rng.faixa(-0.04, 0.05)
        addTubo(banco, 'galho', qId, [[a.x, ya, a.z], [mx, my, mz], [b.x, yb, b.z]], 0.036, 5)
        addCilindroOrg(banco, 'corda', criarQuadro(a.x, ya, a.z), { rBase: 0.085, rTopo: 0.085, y0: -0.03, y1: 0.03, lados: 6, aneis: 1 })
      }
      // Colisor de caixa rodada para o vão da cerca
      const dx = b.x - a.x, dz = b.z - a.z
      const comp = hypot(dx, dz)
      const rot = atan2(dx, dz) - PI * 0.5
      colisores.push({
        x: (a.x + b.x) * 0.5,
        z: (a.z + b.z) * 0.5,
        hx: comp * 0.5,
        hz: 0.16,
        rot,
        y0: Math.min(a.y, b.y) - 0.3,
        y1: Math.max(a.y + a.h, b.y + b.h),
      })
    }
  }
}

/** Enche o topo de um cesto com um monte colorido de frutas. */
function encherCestoFruta(inst, x, y, z, rng, qtd) {
  const corPrinc = rng.item(CORES_FRUTA)
  for (let i = 0; i < qtd; i++) {
    const r = rng.faixa(0, 0.21)
    const a = rng.faixa(0, PI * 2)
    const dy = (1 - r / 0.24) * 0.12 + rng.faixa(-0.02, 0.03)
    inst.frutas.push({
      x: x + cos(a) * r, y: y + dy, z: z - sin(a) * r,
      rx: rng.faixa(0, PI), ry: rng.faixa(0, PI), rz: 0,
      sx: rng.faixa(0.85, 1.15), sy: rng.faixa(0.85, 1.15), sz: rng.faixa(0.85, 1.15),
      cor: rng() < 0.7 ? corPrinc : rng.item(CORES_FRUTA),
    })
  }
}

/** Enche o topo de um cesto com peixes frescos empilhados. */
function encherCestoPeixe(inst, x, y, z, rng, qtd) {
  for (let i = 0; i < qtd; i++) {
    const a = (i / qtd) * PI * 2 + rng.faixa(-0.3, 0.3)
    const r = rng.faixa(0.03, 0.14)
    inst.peixes.push({
      x: x + cos(a) * r, y: y + 0.04 + (i % 2) * 0.04, z: z - sin(a) * r,
      rx: rng.faixa(-0.3, 0.3), ry: a + PI * 0.5, rz: PI * 0.5 + rng.faixa(-0.2, 0.2),
      sx: rng.faixa(0.85, 1.10), sy: 1, sz: 1,
      cor: rng.item(CORES_PEIXE),
    })
  }
}
