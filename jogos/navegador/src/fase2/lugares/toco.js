// Toco colossal do salgueiro (TOCO): casca grossa, raízes em contraforte, anéis de crescimento
// e resina âmbar escorrendo. No topo (CRISTAL), o cristal com o remo amarrado em pano de vela (P2),
// que acende intensamente em jogo.feitos.has('cristal').
import { TOCO, CRISTAL, COGUMELOS } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo,
  BancoCor, hexLin, mistCor, addGradeCor, addCristalCor,
  criarMatResina, criarMatOrganicoCor,
} from './base2.js'

const { sin, cos, atan2, hypot, max, abs, PI } = Math

const COR_VELA_REMO = hexLin(0xe2d4b0)
const COR_VELA_LISTRA = hexLin(0x3f6c8a)
const COR_CRISTAL_BASE = hexLin(0xd96e14)
const COR_CRISTAL_PONTA = hexLin(0xffe078)

/** Constrói o toco do salgueiro, a resina escorrendo e o cristal com o remo. */
export function construirToco(ctx) {
  const { T, grupo, banco, panoCor, colisores, luzes } = ctx
  const rng = criarRng(5503)

  const yBase = chao(TOCO.x, TOCO.z)
  const yTopo = TOCO.y
  const h = max(2.0, yTopo - yBase)
  const r = TOCO.r
  const q = criarQuadro(TOCO.x, yBase, TOCO.z, 0, 0, 0)

  const raioCasca = (a, t) => {
    const alarga = Math.pow(1 - t, 1.8) * 1.15
    const sulcos = 0.18 * sin(a * 11 + 0.4) + 0.08 * cos(a * 19 - 0.8) + 0.04 * sin(a * 31)
    return r + alarga + sulcos * (1.2 - 0.45 * t)
  }

  // 1. Casca grossa monumental do salgueiro (enterrada -1.2 m até yTopo)
  {
    const lados = 48, aneis = 10
    const pos = [], uv = [], idx = []
    const passo = lados + 1
    const perim = 2 * PI * r
    for (let j = 0; j <= aneis; j++) {
      const t = j / aneis
      const y = -1.2 + (h + 1.2) * t
      for (let i = 0; i <= lados; i++) {
        const a = (i / lados) * PI * 2
        const rr = raioCasca(a, t)
        const pw = q(cos(a) * rr, y, -sin(a) * rr)
        pos.push(pw[0], pw[1], pw[2])
        uv.push((i / lados) * perim, y + 1.2)
      }
    }
    for (let j = 0; j < aneis; j++) {
      const r0 = j * passo, r1 = (j + 1) * passo
      for (let i = 0; i < lados; i++) {
        idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
      }
    }
    banco.anexar('casca', pos, uv, idx)
  }

  // 2. Placas salientes de casca grossa ao redor do tronco (relevo forte visto de perto!)
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * PI * 2 + rng.faixa(-0.07, 0.07)
    const rr = raioCasca(a, 0.65) - 0.04
    const lx = cos(a) * rr, lz = -sin(a) * rr
    const altL = rng.faixa(h * 0.45, h * 0.92)
    addTabua(banco, 'casca', quadroEm(q, lx, altL * 0.5, lz, atan2(lx, lz), rng.faixa(-0.06, 0.06), 0), rng.faixa(0.32, 0.56), altL, rng.faixa(0.14, 0.24), {
      segX: 2, rug: 0.03, seed: k * 2.3,
    })
  }

  // 3. Topo plano exato em y = TOCO.y com 10 anéis de crescimento + rachaduras radiais
  const nAneis = 10, ladosT = 40
  for (let an = 0; an < nAneis; an++) {
    const f0 = an / nAneis, f1 = (an + 1) / nAneis
    const chave = an === nAneis - 1 ? 'casca' : (an % 2 === 0 ? 'madeira' : 'tabua')
    const dy = an === nAneis - 1 ? 0.018 : (an % 2 === 0 ? 0.0 : 0.009)
    const pos = [], uv = [], idx = []
    const passo = ladosT + 1
    for (let ring = 0; ring <= 1; ring++) {
      const f = ring === 0 ? f0 : f1
      for (let i = 0; i <= ladosT; i++) {
        const a = (i / ladosT) * PI * 2
        const ond = f > 0 ? 1 + 0.045 * sin(a * 6 + an * 0.8) * (1 - f * 0.35) : 1
        const rr = raioCasca(a, 1.0) * f * ond
        const vx = cos(a) * rr, vz = -sin(a) * rr
        const pw = q(vx, h + dy, vz)
        pos.push(pw[0], pw[1], pw[2])
        uv.push(vx * 0.55, vz * 0.55)
      }
    }
    for (let i = 0; i < ladosT; i++) {
      idx.push(i, passo + i, passo + i + 1)
      if (an > 0) idx.push(i, passo + i + 1, i + 1)
    }
    banco.anexar(chave, pos, uv, idx)
  }
  for (const a of [0.3, 1.5, 2.7, 3.9, 5.2]) {
    const comp = r * rng.faixa(0.45, 0.82)
    const mid = r * 0.14 + comp * 0.5
    addTabua(banco, 'escuro', quadroEm(q, cos(a) * mid, h + 0.014, -sin(a) * mid, a), comp, 0.008, rng.faixa(0.03, 0.06), { segX: 3, torta: rng.faixa(-0.1, 0.1) })
  }

  // 4. 11 raízes em contraforte saindo do salgueiro até o chão (evitando a área dos 3 cogumelos!)
  for (let k = 0; k < 11; k++) {
    const a0 = (k / 11) * PI * 2 + rng.faixa(-0.08, 0.08)
    let ext = rng.faixa(2.2, 3.6)
    // Encurta se apontar para algum cogumelo
    for (let c = 0; c < COGUMELOS.length; c++) {
      const cg = COGUMELOS[c]
      const wx = TOCO.x + cos(a0) * (r + ext), wz = TOCO.z - sin(a0) * (r + ext)
      if (hypot(wx - cg.x, wz - cg.z) < cg.r + 1.4) ext = 1.2
    }
    const pts = [], rs = []
    const curva = rng.faixa(-0.22, 0.22)
    const passos = 8
    for (let s = 0; s <= passos; s++) {
      const t = s / passos
      const a = a0 + curva * t * t
      const rr = (r - 0.1) + (ext + 0.4) * t
      const wx = TOCO.x + cos(a) * rr, wz = TOCO.z - sin(a) * rr
      const ySolo = chao(wx, wz) - yBase
      const y = ySolo + (h * 0.72) * Math.pow(1 - t, 1.65) - (t > 0.78 ? (t - 0.78) * 1.4 : 0)
      pts.push([cos(a) * rr, y, -sin(a) * rr])
      rs.push(0.55 * (1 - 0.72 * t))
    }
    addTubo(banco, 'casca', q, pts, rs, 7, { rug: 0.16, seed: k * 2.1, achatarY: 1.35 })

    // Musgo nas raízes
    const aM = a0 + 0.20, rM = r + 0.9
    const wxM = TOCO.x + cos(aM) * rM, wzM = TOCO.z - sin(aM) * rM
    addTufo(banco, 'musgo', quadroEm(q, cos(aM) * rM, chao(wxM, wzM) - yBase + 0.18, -sin(aM) * rM, aM), 0.65, 0.28, 0.55, k * 1.9, 6, 4)
  }

  // Dois galhos quebrados antigos saindo da borda oeste (longe da zona de pouso do cogumelo a leste!)
  for (const angG of [2.55, 3.65]) {
    const r0 = r - 0.15
    addTubo(banco, 'casca', q, [
      [cos(angG) * r0, h - 0.55, -sin(angG) * r0],
      [cos(angG) * (r + 0.95), h + 0.55, -sin(angG) * (r + 0.95)],
      [cos(angG) * (r + 1.85), h + 1.35, -sin(angG) * (r + 1.85)],
    ], [0.34, 0.22, 0.10], 7, { rug: 0.14 })
  }

  // 5. Resina âmbar escorrendo pelas fendas da casca do salgueiro (10 filetes + gotas no topo!)
  const bancoRes = new BancoCor()
  const corRes = hexLin(0xffb838)
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * PI * 2 + rng.faixa(-0.14, 0.14)
    const compFrac = rng.faixa(0.45, 0.92)
    const nSeg = 8
    const pts = [], rs = []
    for (let s = 0; s <= nSeg; s++) {
      const f = s / nSeg
      const tAlt = 1.0 - f * compFrac
      const rr = raioCasca(a + sin(f * 5 + k) * 0.03, tAlt) + 0.04
      const y = h * tAlt
      pts.push([cos(a + sin(f * 5 + k) * 0.03) * rr, y, -sin(a + sin(f * 5 + k) * 0.03) * rr])
      // Engrossa em gota na ponta inferior!
      rs.push(s === nSeg ? 0.15 : (0.095 - f * 0.03 + sin(f * PI * 3) * 0.02))
    }
    addTuboResina(bancoRes, q, pts, rs, corRes)
  }
  const meshRes = bancoRes.finalizar(T, criarMatResina(T, 1.45), 'salgueiro-resina', { sombra: false, recebeSombra: false })
  if (meshRes) grupo.add(meshRes)

  // 6. Cristal do salgueiro + remo amarrado em pano de vela em CRISTAL (-14.5, -29.4, 8.6)
  const qC = criarQuadro(CRISTAL.x, CRISTAL.y, CRISTAL.z, 0.45, 0, 0)
  // Raízes retorcidas segurando a base do cristal sobre o toco
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * PI * 2 + 0.2
    addTubo(banco, 'casca', qC, [
      [cos(a) * 0.72, -0.02, -sin(a) * 0.72],
      [cos(a) * 0.42, 0.18, -sin(a) * 0.42],
      [cos(a) * 0.22, 0.42, -sin(a) * 0.22],
    ], [0.09, 0.07, 0.045], 5, { rug: 0.12 })
  }

  // Aglomerado de cristais (1 principal + 5 menores) com brilho reativo a feitos.has('cristal')
  const bCrist = new BancoCor()
  addCristalCor(bCrist, quadroEm(qC, 0, 0.02, 0, 0.2, 0.06, -0.04), 0.28, 1.48, COR_CRISTAL_BASE, COR_CRISTAL_PONTA, 6)
  const sat = [
    { x: 0.30, z: 0.14, rx: 0.28, rz: -0.35, r: 0.15, h: 0.85 },
    { x: -0.28, z: 0.18, rx: 0.30, rz: 0.32, r: 0.14, h: 0.78 },
    { x: 0.14, z: -0.30, rx: -0.34, rz: -0.18, r: 0.16, h: 0.92 },
    { x: -0.22, z: -0.22, rx: -0.28, rz: 0.28, r: 0.13, h: 0.66 },
    { x: 0.06, z: 0.32, rx: 0.40, rz: 0.05, r: 0.12, h: 0.58 },
  ]
  for (const s of sat) {
    addCristalCor(bCrist, quadroEm(qC, s.x, 0.0, s.z, 0, s.rx, s.rz), s.r, s.h, COR_CRISTAL_BASE, COR_CRISTAL_PONTA, 6)
  }
  const matCristal = criarMatOrganicoCor(T, {
    roughness: 0.18,
    metalness: 0.12,
    emissive: 0xff9b24,
    emissiveIntensity: 0.85,
  })
  const meshCristal = bCrist.finalizar(T, matCristal, 'toco-cristal', { sombra: true, recebeSombra: false })
  if (meshCristal) grupo.add(meshCristal)

  // Remo amarrado em pano de vela (P2) encostado no cristal!
  const qRemo = quadroEm(qC, 0.28, 0.04, 0.22, -0.35, -0.24, -0.28)
  // Cabo + pá do remo
  addCilindroOrg(banco, 'madeira', qRemo, { rBase: 0.025, rTopo: 0.022, y0: 0, y1: 1.55, lados: 6, aneis: 2 })
  addTabua(banco, 'tabua', quadroEm(qRemo, 0, 1.72, 0, 0, 0, PI * 0.5), 0.62, 0.17, 0.024, { segX: 2 })
  // Pano de vela creme com listra azul-mar embrulhando a parte média-alta da pá e esvoaçando de leve
  addGradeCor(panoCor, quadroEm(qRemo, 0, 1.38, 0), 8, 5, (u, v) => {
    const a = u * PI * 2
    const y = (v - 0.5) * 0.58
    const rx = 0.055 + (v > 0.4 ? (v - 0.4) * 0.09 : 0)
    const rz = 0.045 + sin(v * PI) * 0.02
    return [cos(a) * rx, y, -sin(a) * rz]
  }, (u, v) => (v > 0.38 && v < 0.56 ? COR_VELA_LISTRA : COR_VELA_REMO), { escalaU: 0.4, escalaV: 0.58 })
  // Ponta solta do pano de vela caindo do nó
  addGradeCor(panoCor, quadroEm(qRemo, 0.05, 1.12, 0.04, 0.3, 0.15, -0.35), 4, 5, (u, v) => {
    const lx = (u - 0.5) * 0.22 * (1 - v * 0.35)
    const ly = -v * 0.46
    const lz = sin(v * PI * 2) * 0.035 + v * 0.08
    return [lx, ly, lz]
  }, (u, v) => (v > 0.65 && v < 0.80 ? COR_VELA_LISTRA : COR_VELA_REMO))
  // Voltas de corda amarrando o remo e o pano ao cristal!
  for (const ty of [0.95, 1.15, 1.32]) {
    addCilindroOrg(banco, 'corda', quadroEm(qRemo, 0, ty, 0), { rBase: 0.058, rTopo: 0.058, y0: -0.022, y1: 0.022, lados: 8, aneis: 1 })
  }
  addTubo(banco, 'corda', qC, [[0.14, 0.92, 0.08], [0.02, 0.96, 0.26], [-0.18, 0.90, 0.12], [-0.16, 0.88, -0.16], [0.16, 0.92, -0.12], [0.14, 0.92, 0.08]], 0.020, 4)

  // Colisor cilíndrico exato do toco (topo pisável em TOCO.y = 8.6)
  colisores.push({ x: TOCO.x, z: TOCO.z, r: TOCO.r, y0: yBase - 1.5, y1: TOCO.y })

  // Luz do cristal (liga ao completar 'cristal' em jogo.feitos)
  let cristalAceso = false
  luzes.push({
    x: CRISTAL.x,
    y: CRISTAL.y + 1.15,
    z: CRISTAL.z,
    cor: 0xffba49,
    forca: 3.6,
    ligada: () => cristalAceso,
  })

  return function atualizarToco(t, jogo) {
    cristalAceso = Boolean(jogo?.feitos?.has?.('cristal'))
    const alvo = cristalAceso ? (2.7 + sin(t * 2.4) * 0.35) : (0.75 + sin(t * 1.4) * 0.12)
    matCristal.emissiveIntensity = alvo
  }
}

/** Tubo orgânico colorido para filetes de resina âmbar escorrendo. */
function addTuboResina(b, q, pontos, raios, rgb) {
  const lados = 5, n = pontos.length
  const pos = [], uv = [], cor = [], idx = []
  const passo = lados + 1
  for (let j = 0; j < n; j++) {
    const p = pontos[j]
    const p0 = pontos[max(0, j - 1)], p1 = pontos[Math.min(n - 1, j + 1)]
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2]
    const tm = hypot(tx, ty, tz) || 1
    tx /= tm; ty /= tm; tz /= tm
    const ref = abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    let nx = ref[1] * tz - ref[2] * ty, ny = ref[2] * tx - ref[0] * tz, nz = ref[0] * ty - ref[1] * tx
    const nm = hypot(nx, ny, nz) || 1
    nx /= nm; ny /= nm; nz /= nm
    const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx
    const r = raios[j]
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const ca = cos(a), sa = sin(a)
      const pw = q(p[0] + (ca * nx + sa * bx) * r, p[1] + (ca * ny + sa * by) * r, p[2] + (ca * nz + sa * bz) * r)
      pos.push(pw[0], pw[1], pw[2])
      uv.push(i / lados, j * 0.4)
      cor.push(rgb[0], rgb[1], rgb[2])
    }
  }
  for (let j = 0; j < n - 1; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < lados; i++) idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
  }
  b.anexar(pos, uv, cor, idx)
}
