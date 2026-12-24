// Nenúfares gigantes da lagoa (NENUFARES) e cogumelos trampolim (COGUMELOS).
// Seguem jogo.nenufares[i].y e jogo.cogumelos[i].aperto (com fallback ao estado inicial).
import { NENUFARES, COGUMELOS } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  BancoCor, hexLin, mistCor, criarMatOrganicoCor,
} from './base2.js'

const { sin, cos, max, min, abs, PI } = Math

// Cores dos nenúfares (firmes = verde-esmeralda vivo; os que afundam = borda mais âmbar/avermelhada)
const COR_FOLHA_CENTRO = hexLin(0x4b873a)
const COR_FOLHA_MEIO = hexLin(0x2f6b2c)
const COR_FOLHA_BORDA = hexLin(0x5d8c34)
const COR_FOLHA_AFUNDA = hexLin(0x8e6b32)
const COR_NERVURA = hexLin(0x88b852)
const COR_CAULE_NEN = hexLin(0x2d4a26)
const COR_PETALA_BASE = hexLin(0xf2a8b8)
const COR_PETALA_PONTA = hexLin(0xfff0ea)
const COR_BOTAO = hexLin(0xd9735b)
const COR_MIOLO = hexLin(0xf5c43d)

// Cores dos cogumelos elásticos (chapéu âmbar-vermelho com manchas creme e lamelas bege)
const COR_CHAPEU_TOPO = hexLin(0xc44820)
const COR_CHAPEU_BORDA = hexLin(0xe68a2e)
const COR_MANCHA = hexLin(0xf5e5bf)
const COR_LAMELA = hexLin(0xd9be8c)
const COR_CAULE_COG = hexLin(0xdfd0ae)
const COR_CAULE_BASE = hexLin(0x9c8763)

/** Constrói os 6 nenúfares e os 3 cogumelos, devolvendo o atualizador reativo. */
export function construirPlataformas(ctx) {
  const { T, grupo } = ctx
  const rng = criarRng(6217)
  const matNen = criarMatOrganicoCor(T, { roughness: 0.52 })
  const matCog = criarMatOrganicoCor(T, { roughness: 0.62 })

  const listaNen = []
  for (let i = 0; i < NENUFARES.length; i++) {
    const n = NENUFARES[i]
    const mesh = construirUmNenufar(T, matNen, n, i, rng)
    mesh.position.set(n.x, n.y, n.z)
    grupo.add(mesh)
    listaNen.push({ mesh, y0: n.y, fase: rng.faixa(0, PI * 2), afunda: Boolean(n.afunda) })
  }

  const listaCog = []
  for (let i = 0; i < COGUMELOS.length; i++) {
    const c = COGUMELOS[i]
    const yBase = chao(c.x, c.z)
    const hTotal = max(0.85, c.y - yBase)
    const mesh = construirUmCogumelo(T, matCog, c, hTotal, i, rng)
    // Base enterrada 0.14 m; topo do chapéu fica exatamente em y = c.y quando scale.y = 1
    mesh.position.set(c.x, yBase - 0.14, c.z)
    grupo.add(mesh)
    listaCog.push({ mesh, fase: rng.faixa(0, PI * 2) })
  }

  return function atualizarPlataformas(t, jogo) {
    for (let i = 0; i < listaNen.length; i++) {
      const it = listaNen[i]
      const yAlvo = jogo?.nenufares?.[i]?.y ?? it.y0
      it.mesh.position.y = yAlvo
      // Oscilação bem sutil na água (não altera a altura pisável no centro)
      it.mesh.rotation.x = sin(t * 1.15 + it.fase) * 0.022
      it.mesh.rotation.z = cos(t * 0.95 + it.fase) * 0.022
    }
    for (let i = 0; i < listaCog.length; i++) {
      const it = listaCog[i]
      const a = max(0, min(1, jogo?.cogumelos?.[i]?.aperto ?? 0))
      // Ao comprimir, achata em Y e alarga em XZ mantendo a base cravada no chão
      const sxz = 1 + 0.22 * a
      const sy = 1 - 0.32 * a
      it.mesh.scale.set(sxz, sy, sxz)
    }
  }
}

/** Constrói um nenúfar com recorte em V, borda irregular arrebitada, nervuras 3D, caule e flor. */
function construirUmNenufar(T, mat, n, idx, rng) {
  const b = new BancoCor()
  const rotV = rng.faixa(0, PI * 2)
  const q = criarQuadro(0, 0, 0, rotV, 0, 0)
  const r = n.r
  const segA = 28
  const segR = 5
  const corte = 0.22 // meio-ângulo do entalhe em V

  const raioBorda = (a) => r * (1 + 0.045 * sin(a * 5 + idx * 1.7) + 0.025 * cos(a * 9 - idx))
  const alturaTopo = (f, a) => {
    // Centro ligeiramente côncavo (y=0), borda externa arrebitada (+0.045 m)
    const arrebit = f > 0.80 ? Math.pow((f - 0.80) / 0.20, 2) * 0.052 : 0
    const nerv = sin(a * 14) * 0.008 * f * (1 - f * 0.3)
    return -0.012 * sin(f * PI) + arrebit + nerv
  }

  // 1. Disco superior e inferior fechados com espessura real (~0.065 m)
  const pos = [], uv = [], cor = [], idxArr = []
  const passo = segA + 1

  // Face superior (normal +y)
  for (let j = 0; j <= segR; j++) {
    const f = j / segR
    for (let i = 0; i <= segA; i++) {
      const a = corte + (i / segA) * (PI * 2 - corte * 2)
      const rr = raioBorda(a) * f
      const x = cos(a) * rr
      const z = -sin(a) * rr
      const y = alturaTopo(f, a)
      const p = q(x, y, z)
      pos.push(p[0], p[1], p[2])
      uv.push(x, z)
      const cBorda = n.afunda ? COR_FOLHA_AFUNDA : COR_FOLHA_BORDA
      let c = f < 0.45 ? mistCor(COR_FOLHA_CENTRO, COR_FOLHA_MEIO, f / 0.45) : mistCor(COR_FOLHA_MEIO, cBorda, (f - 0.45) / 0.55)
      if (abs(sin(a * 7)) > 0.92 && f > 0.12 && f < 0.92) c = mistCor(c, COR_NERVURA, 0.45)
      cor.push(c[0], c[1], c[2])
    }
  }
  for (let j = 0; j < segR; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < segA; i++) {
      idxArr.push(r0 + i, r1 + i, r1 + i + 1)
      if (j > 0) idxArr.push(r0 + i, r1 + i + 1, r0 + i + 1)
    }
  }

  // Borda lateral fechada + face inferior submersa (evita qualquer folha fina demais ou aberta)
  const offInf = pos.length / 3
  for (let j = 0; j <= 1; j++) {
    const f = j === 0 ? 1.0 : 0.0
    for (let i = 0; i <= segA; i++) {
      const a = corte + (i / segA) * (PI * 2 - corte * 2)
      const rr = raioBorda(a) * f
      const x = cos(a) * rr, z = -sin(a) * rr
      const y = j === 0 ? alturaTopo(1.0, a) - 0.065 : -0.09
      const p = q(x, y, z)
      pos.push(p[0], p[1], p[2])
      uv.push(x, z)
      cor.push(COR_CAULE_NEN[0], COR_CAULE_NEN[1], COR_CAULE_NEN[2])
    }
  }
  // Cinta da borda (liga topo f=1 com fundo f=1)
  const topoRim = segR * passo
  for (let i = 0; i < segA; i++) {
    idxArr.push(topoRim + i, offInf + i, offInf + i + 1, topoRim + i, offInf + i + 1, topoRim + i + 1)
  }
  // Face inferior (normal -y)
  for (let i = 0; i < segA; i++) {
    idxArr.push(offInf + i, offInf + passo + i, offInf + i + 1)
  }
  b.anexar(pos, uv, cor, idxArr)

  // 2. 12 nervuras radiais finas em relevo 3D na face superior
  for (let k = 0; k < 12; k++) {
    const a = corte + 0.14 + (k / 11) * (PI * 2 - corte * 2 - 0.28)
    const rFim = raioBorda(a) * 0.90
    addTuboFinoCor(b, q, [
      [0, -0.002, 0],
      [cos(a) * rFim * 0.5, 0.006, -sin(a) * rFim * 0.5],
      [cos(a) * rFim, 0.015, -sin(a) * rFim],
    ], [0.022, 0.015, 0.007], COR_NERVURA, 4)
  }

  // 3. Caule submerso curvado descendo para o fundo da lagoa
  addTuboFinoCor(b, q, [
    [0, -0.07, 0],
    [0.08, -0.65, -0.06],
    [-0.06, -1.30, 0.08],
    [0.04, -1.95, -0.04],
  ], [0.085, 0.065, 0.055, 0.050], COR_CAULE_NEN, 6)

  // 4. Flor de lótus (aberta nos firmes, botão semi-fechado nos que afundam) fora do centro pisável
  const angFlor = PI + rng.faixa(-0.6, 0.6)
  const qF = quadroEm(q, cos(angFlor) * r * 0.66, 0.02, -sin(angFlor) * r * 0.66, angFlor, 0, 0)
  construirFlorLotus(b, qF, !n.afunda)

  return b.finalizar(T, mat, `nenufar-${idx}`, { sombra: true, recebeSombra: true })
}

/** Flor de lótus com duas coroas de pétalas curvas + miolo dourado. */
function construirFlorLotus(b, q, aberta) {
  const coroas = aberta
    ? [{ n: 8, inclin: 0.95, comp: 0.24, larg: 0.095, y: 0.01 }, { n: 6, inclin: 0.48, comp: 0.20, larg: 0.08, y: 0.03 }]
    : [{ n: 6, inclin: 0.26, comp: 0.19, larg: 0.075, y: 0.01 }]

  for (const cr of coroas) {
    for (let k = 0; k < cr.n; k++) {
      const a = (k / cr.n) * PI * 2 + (cr.y * 10)
      const qp = quadroEm(q, 0, cr.y, 0, a, 0, 0)
      const pos = [], uv = [], cor = [], idx = []
      const cBase = aberta ? COR_PETALA_BASE : COR_BOTAO
      const cPonta = aberta ? COR_PETALA_PONTA : COR_PETALA_BASE
      const pts = [
        [0, 0, 0, cBase],
        [-cr.larg * 0.5, cr.comp * 0.45 * cos(cr.inclin), cr.comp * 0.45 * sin(cr.inclin), mistCor(cBase, cPonta, 0.5)],
        [cr.larg * 0.5, cr.comp * 0.45 * cos(cr.inclin), cr.comp * 0.45 * sin(cr.inclin), mistCor(cBase, cPonta, 0.5)],
        [0, cr.comp * cos(cr.inclin * 1.15), cr.comp * sin(cr.inclin * 1.15), cPonta],
      ]
      for (const v of pts) {
        const p = qp(v[0], v[1], v[2])
        pos.push(p[0], p[1], p[2])
        uv.push(v[0], v[2])
        cor.push(v[3][0], v[3][1], v[3][2])
      }
      // Frente e verso da pétala
      idx.push(0, 1, 2, 1, 3, 2, 0, 2, 1, 1, 2, 3)
      b.anexar(pos, uv, cor, idx)
    }
  }
  if (aberta) {
    // Miolo dourado
    addEsferaCor(b, quadroEm(q, 0, 0.07, 0), 0.065, 0.05, 0.065, COR_MIOLO, 6, 4)
  }
}

/** Constrói um cogumelo trampolim com chapéu manchado, 22 lamelas 3D, caule fibroso e cogumelinhos na base. */
function construirUmCogumelo(T, mat, c, hTotal, idx, rng) {
  const b = new BancoCor()
  const q = criarQuadro(0, 0, 0, rng.faixa(0, PI * 2), 0, 0)
  const hTopo = hTotal + 0.14 // compensa os 0.14 m enterrados no chão
  const rChap = c.r * 1.04
  const hChap = 0.48
  const yBorda = hTopo - hChap * 0.72
  const rCaule = min(0.42, rChap * 0.34)

  // 1. Caule grosso fibroso levemente torto indo da base (0) até dentro do chapéu (yBorda + 0.25)
  const segC = 14, aneisC = 8
  {
    const pos = [], uv = [], cor = [], idxArr = []
    const passo = segC + 1
    const hCaule = yBorda + 0.20
    const tortoX = rng.faixa(-0.14, 0.14), tortoZ = rng.faixa(-0.14, 0.14)
    for (let j = 0; j <= aneisC; j++) {
      const t = j / aneisC
      const y = hCaule * t
      const cx = sin(t * PI) * tortoX
      const cz = sin(t * PI) * tortoZ
      // Base bulbosa, cintura estreita, alarga sob o chapéu + colarinho (véu) em t ≈ 0.65
      const veu = abs(t - 0.66) < 0.09 ? (1 - abs(t - 0.66) / 0.09) * 0.11 : 0
      const rr = rCaule * (1.35 * (1 - t) * (1 - t) + 0.72 + 0.30 * t) + veu
      const cc = mistCor(COR_CAULE_BASE, COR_CAULE_COG, min(1, t * 1.4))
      for (let i = 0; i <= segC; i++) {
        const a = (i / segC) * PI * 2
        const mod = 1 + 0.05 * sin(a * 6 + t * 4)
        const p = q(cx + cos(a) * rr * mod, y, cz - sin(a) * rr * mod)
        pos.push(p[0], p[1], p[2])
        uv.push((i / segC) * 2, y)
        cor.push(cc[0], cc[1], cc[2])
      }
    }
    for (let j = 0; j < aneisC; j++) {
      const r0 = j * passo, r1 = (j + 1) * passo
      for (let i = 0; i < segC; i++) idxArr.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
    }
    b.anexar(pos, uv, cor, idxArr)
  }

  // 2. Chapéu abobadado grande com borda ondulada e face inferior fechada
  const segA = 26, segV = 7
  {
    const pos = [], uv = [], cor = [], idxArr = []
    const passo = segA + 1
    // Topo abobadado: j = 0 (centro topo y = hTopo) até j = segV (borda ondulada)
    for (let j = 0; j <= segV; j++) {
      const t = j / segV // 0 = centro, 1 = borda
      for (let i = 0; i <= segA; i++) {
        const a = (i / segA) * PI * 2
        const ond = 1 + 0.055 * sin(a * 5 + idx * 2.1) + 0.03 * cos(a * 8 - idx)
        const rr = rChap * sin(t * PI * 0.5) * ond
        // Topo quase plano no meio para o pé do menino pousar bonito, caindo suave nas bordas
        const y = hTopo - hChap * 0.72 * Math.pow(t, 2.2) + sin(a * 5 + idx) * 0.03 * t
        const p = q(cos(a) * rr, y, -sin(a) * rr)
        pos.push(p[0], p[1], p[2])
        uv.push(cos(a) * rr, -sin(a) * rr)
        const c = mistCor(COR_CHAPEU_TOPO, COR_CHAPEU_BORDA, Math.pow(t, 1.3))
        cor.push(c[0], c[1], c[2])
      }
    }
    for (let j = 0; j < segV; j++) {
      const r0 = j * passo, r1 = (j + 1) * passo
      for (let i = 0; i < segA; i++) {
        idxArr.push(r0 + i, r1 + i, r1 + i + 1)
        if (j > 0) idxArr.push(r0 + i, r1 + i + 1, r0 + i + 1)
      }
    }
    // Face inferior do chapéu (da borda até o caule, normal para baixo)
    const offSub = pos.length / 3
    for (let j = 0; j <= 1; j++) {
      const rrF = j === 0 ? rChap : rCaule * 0.9
      const yF = j === 0 ? yBorda - 0.03 : yBorda + 0.08
      for (let i = 0; i <= segA; i++) {
        const a = (i / segA) * PI * 2
        const ond = j === 0 ? (1 + 0.055 * sin(a * 5 + idx * 2.1) + 0.03 * cos(a * 8 - idx)) : 1
        const p = q(cos(a) * rrF * ond, yF + (j === 0 ? sin(a * 5 + idx) * 0.03 : 0), -sin(a) * rrF * ond)
        pos.push(p[0], p[1], p[2])
        uv.push(cos(a) * rrF, -sin(a) * rrF)
        cor.push(COR_LAMELA[0], COR_LAMELA[1], COR_LAMELA[2])
      }
    }
    const rimTopo = segV * passo
    for (let i = 0; i < segA; i++) {
      // Fechamento fino na borda + subface voltada para baixo
      idxArr.push(rimTopo + i, offSub + i, offSub + i + 1, rimTopo + i, offSub + i + 1, rimTopo + i + 1)
      idxArr.push(offSub + i, offSub + passo + i, offSub + passo + i + 1, offSub + i, offSub + passo + i + 1, offSub + i + 1)
    }
    b.anexar(pos, uv, cor, idxArr)
  }

  // 3. 20 lamelas radiais em 3D por baixo do chapéu (visíveis ao saltar de baixo!)
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * PI * 2
    const r0 = rCaule * 0.85, r1 = rChap * 0.95
    const pos = [], uv = [], cor = [], idxArr = []
    const pts = [
      [cos(a) * r0, yBorda + 0.08, -sin(a) * r0],
      [cos(a) * r1, yBorda - 0.02, -sin(a) * r1],
      [cos(a) * r1, yBorda - 0.08, -sin(a) * r1],
      [cos(a) * r0, yBorda - 0.02, -sin(a) * r0],
    ]
    for (const pt of pts) {
      const p = q(pt[0], pt[1], pt[2])
      pos.push(p[0], p[1], p[2])
      uv.push(pt[0], pt[1])
      cor.push(COR_LAMELA[0], COR_LAMELA[1], COR_LAMELA[2])
    }
    idxArr.push(0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2)
    b.anexar(pos, uv, cor, idxArr)
  }

  // 4. 13 manchas/verrugas creme em relevo 3D no topo do chapéu
  for (let m = 0; m < 13; m++) {
    const t = m === 0 ? 0.12 : (0.28 + (m % 3) * 0.22)
    const a = m * 2.39996 + idx // ângulo áureo
    const rr = rChap * sin(t * PI * 0.5)
    const ym = hTopo - hChap * 0.72 * Math.pow(t, 2.2) + 0.012
    const rx = rng.faixa(0.08, 0.16)
    addEsferaCor(b, quadroEm(q, cos(a) * rr, ym, -sin(a) * rr), rx, 0.032, rx * rng.faixa(0.8, 1.2), COR_MANCHA, 6, 3)
  }

  // 5. 3 cogumelinhos bebês brotando da base no chão!
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2 + 0.7
    const rB = rCaule * 1.45
    const altB = rng.faixa(0.28, 0.45)
    const qB = quadroEm(q, cos(a) * rB, 0.08, -sin(a) * rB, a, 0.18, 0)
    addTuboFinoCor(b, qB, [[0, 0, 0], [0, altB, 0]], [0.055, 0.038], COR_CAULE_COG, 5)
    addEsferaCor(b, quadroEm(qB, 0, altB + 0.03, 0), 0.14, 0.09, 0.14, COR_CHAPEU_TOPO, 7, 4)
  }

  return b.finalizar(T, mat, `cogumelo-${idx}`, { sombra: true, recebeSombra: true })
}

/** Tubo simples colorido com faces voltadas para fora. */
function addTuboFinoCor(b, q, pontos, raios, rgb, lados = 5) {
  const n = pontos.length
  if (n < 2) return
  const pos = [], uv = [], cor = [], idx = []
  const passo = lados + 1
  for (let j = 0; j < n; j++) {
    const p = pontos[j]
    const p0 = pontos[max(0, j - 1)], p1 = pontos[min(n - 1, j + 1)]
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2]
    const tm = Math.hypot(tx, ty, tz) || 1
    tx /= tm; ty /= tm; tz /= tm
    const ref = abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    let nx = ref[1] * tz - ref[2] * ty, ny = ref[2] * tx - ref[0] * tz, nz = ref[0] * ty - ref[1] * tx
    const nm = Math.hypot(nx, ny, nz) || 1
    nx /= nm; ny /= nm; nz /= nm
    const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx
    const r = typeof raios === 'number' ? raios : raios[j]
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const ca = cos(a), sa = sin(a)
      const pw = q(p[0] + (ca * nx + sa * bx) * r, p[1] + (ca * ny + sa * by) * r, p[2] + (ca * nz + sa * bz) * r)
      pos.push(pw[0], pw[1], pw[2])
      uv.push(i / lados, j)
      cor.push(rgb[0], rgb[1], rgb[2])
    }
  }
  for (let j = 0; j < n - 1; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < lados; i++) idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
  }
  b.anexar(pos, uv, cor, idx)
}

/** Esfera achatada colorida com faces para fora. */
function addEsferaCor(b, q, rx, ry, rz, rgb, segU = 7, segV = 4) {
  const pos = [], uv = [], cor = [], idx = []
  const passo = segU + 1
  for (let j = 0; j <= segV; j++) {
    const phi = (j / segV) * PI
    const sp = sin(phi), cp = cos(phi)
    for (let i = 0; i <= segU; i++) {
      const a = (i / segU) * PI * 2
      const p = q(cos(a) * sp * rx, cp * ry, -sin(a) * sp * rz)
      pos.push(p[0], p[1], p[2])
      uv.push(i / segU, j / segV)
      cor.push(rgb[0], rgb[1], rgb[2])
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < segU; i++) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
  }
  b.anexar(pos, uv, cor, idx)
}
