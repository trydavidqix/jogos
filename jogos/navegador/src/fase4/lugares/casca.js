// Casca da cozinha do moinho (escala 10x em x = 300, z = 0):
// paredes de reboco gasto com pedras à vista (normais para dentro, sombra ligada),
// recorte da janela com caixilho e cortina de renda, chão de tábuas largas gastas,
// teto com traves pesadas, azulejos pintados atrás da bancada e as 4 tocas das traças.
import { COZINHA, JANELA, MOVEIS, TOCAS } from '../plano.js'
import {
  criarRng, criarQuadro, quadroEm,
  BancoCor, hexLin, mistCor,
  addSuperficieArco, addCaixaBoleada, addEsferaArcoCor,
  criarMatCal, criarMatMadeiraCor, criarMatCeramica, criarMatPanoCor,
} from './base4.js'

const { sin, cos, max, min, abs, PI } = Math

// Paleta da cozinha de moleiro (quente, acolhedora, vivida)
const COR_REBOCO = hexLin(0xe3d5ba)
const COR_REBOCO_SUJO = hexLin(0xbfa987)
const COR_PEDRA_VISTA = hexLin(0x9a8f7e)
const COR_TABUA_CLARA = hexLin(0x9e754a)
const COR_TABUA_ESCURA = hexLin(0x765432)
const COR_TABUA_GASTA = hexLin(0xb38e62)
const COR_TRAMELA = hexLin(0x5b3d22)
const COR_TOCA_ESCURA = hexLin(0x1f1712)
const COR_AZULEJO_CREME = hexLin(0xe8e2d0)
const COR_AZULEJO_AZUL = hexLin(0x3a648c)
const COR_AZULEJO_OCRE = hexLin(0xc99642)
const COR_CORTINA = hexLin(0xf0ead8)
const COR_CORTINA_RENDA = hexLin(0xd8ccb2)

/** Constrói a casca completa da cozinha (paredes, teto, chão, azulejos, janela e cortina). */
export function construirCascaCozinha(ctx) {
  const { T, mats, cozinha, luzes } = ctx
  const rng = criarRng(4011)

  const bReboco = new BancoCor()
  const bMadeira = new BancoCor()
  const bAzulejo = new BancoCor()
  const bCortina = new BancoCor()

  const cx = COZINHA.x, cz = COZINHA.z
  const hx = COZINHA.hx, hz = COZINHA.hz, alto = COZINHA.alto

  construirParedesETeto(bReboco, bMadeira, cx, cz, hx, hz, alto, rng)
  construirChaoTabuas(bMadeira, cx, cz, hx, hz, rng)
  construirAzulejos(bAzulejo, cx, cz, hz)
  construirJanelaECortina(bMadeira, bCortina, rng)
  construirTocas(bMadeira, bReboco)

  // Sombra ligada nas paredes/teto (shadowSide DoubleSide garante sombra do sol vindo de fora pela janela!)
  const matReboco = criarMatCal(T, mats, T.FrontSide, 10, 0.32)
  matReboco.shadowSide = T.DoubleSide
  const mReboco = bReboco.finalizar(T, matReboco, 'cozinha-paredes', { sombra: true, recebeSombra: true })
  const mMadeira = bMadeira.finalizar(T, criarMatMadeiraCor(T, mats, 0.14), 'cozinha-madeira-casca', { sombra: true, recebeSombra: true })
  const mAzulejo = bAzulejo.finalizar(T, criarMatCeramica(T, 0.24), 'cozinha-azulejos', { sombra: false, recebeSombra: true })
  const mCortina = bCortina.finalizar(T, criarMatPanoCor(T, mats), 'cozinha-cortina', { sombra: true, recebeSombra: true })

  if (mReboco) { mReboco.frustumCulled = false; cozinha.add(mReboco) }
  if (mMadeira) { mMadeira.frustumCulled = false; cozinha.add(mMadeira) }
  if (mAzulejo) cozinha.add(mAzulejo)
  if (mCortina) cozinha.add(mCortina)

  // Luz dourada da tarde entrando pela janela + luz ambiente quente de cozinha
  luzes.push({ x: JANELA.x, y: JANELA.y - 1.5, z: JANELA.z + 5.0, cor: 0xffd188, forca: 4.2 })
  luzes.push({ x: cx, y: alto - 5.0, z: cz + 4.0, cor: 0xffc878, forca: 2.8 })
}

/** 4 paredes internas cosidas (com vão da janela a norte), pedras à vista, rodapé e traves do teto. */
function construirParedesETeto(bReboco, bMadeira, cx, cz, hx, hz, alto, rng) {
  const qId = (x, y, z) => [x, y, z]
  const x0 = cx - hx, x1 = cx + hx
  const z0 = cz - hz, z1 = cz + hz // z0 = norte (-24), z1 = sul (+24)

  const corReb = (u, v) => {
    const base = mistCor(COR_REBOCO_SUJO, COR_REBOCO, 0.30 + 0.65 * v)
    return v < 0.15 ? mistCor(base, COR_REBOCO_SUJO, (0.15 - v) / 0.15 * 0.5) : base
  }

  // 1. Parede oeste (x = x0, normal +x => inv = false)
  addSuperficieArco(bReboco, qId, 12, 8, (u, v) => [x0, v * alto, z0 + (z1 - z0) * u], corReb, { inverter: false })
  // 2. Parede leste (x = x1, normal -x => inv = true)
  addSuperficieArco(bReboco, qId, 12, 8, (u, v) => [x1, v * alto, z0 + (z1 - z0) * u], corReb, { inverter: true })
  // 3. Parede sul (z = z1, normal -z => inv = false)
  addSuperficieArco(bReboco, qId, 14, 8, (u, v) => [x0 + (x1 - x0) * u, v * alto, z1], corReb, { inverter: false })

  // 4. Parede norte (z = z0, normal +z => inv = true) em 4 painéis cosidos em volta de JANELA!
  const jx0 = JANELA.x - JANELA.larg * 0.5
  const jx1 = JANELA.x + JANELA.larg * 0.5
  const jy0 = JANELA.y - JANELA.alt * 0.5
  const jy1 = JANELA.y + JANELA.alt * 0.5
  addSuperficieArco(bReboco, qId, 6, 8, (u, v) => [x0 + (jx0 - x0) * u, v * alto, z0], corReb, { inverter: true })
  addSuperficieArco(bReboco, qId, 6, 8, (u, v) => [jx1 + (x1 - jx1) * u, v * alto, z0], corReb, { inverter: true })
  addSuperficieArco(bReboco, qId, 6, 4, (u, v) => [jx0 + (jx1 - jx0) * u, v * jy0, z0], corReb, { inverter: true })
  addSuperficieArco(bReboco, qId, 6, 3, (u, v) => [jx0 + (jx1 - jx0) * u, jy1 + (alto - jy1) * v, z0], corReb, { inverter: true })

  // 5. Forro do teto em y = alto (normal -y => u=+x, v=+z => dP/du x dP/dv = (+x)x(+z) = -y => inv = true!)
  addSuperficieArco(bMadeira, qId, 12, 10, (u, v) => [x0 + (x1 - x0) * u, alto, z0 + (z1 - z0) * v],
    (u, v) => mistCor(COR_TABUA_ESCURA, COR_TABUA_CLARA, 0.3 + 0.3 * sin(u * 18)), { inverter: true })

  // 6. Traves pesadas de madeira no teto (7 vigas transversais + 2 vigas mestras longitudinais)
  for (let i = 0; i < 7; i++) {
    const vx = x0 + 4.5 + i * ((hx * 2 - 9) / 6)
    addCaixaBoleada(bMadeira, criarQuadro(vx, alto - 0.95, cz), 1.4, 1.9, hz * 2 - 0.2, 0.14, COR_TRAMELA)
  }
  for (const vz of [cz - 11, cz + 11]) {
    addCaixaBoleada(bMadeira, criarQuadro(cx, alto - 2.1, vz), hx * 2 - 0.2, 1.5, 1.4, 0.14, COR_TABUA_ESCURA)
  }

  // 7. Rodapé de madeira boleado correndo pelas 4 paredes (altura 1.6 na escala 10x = 16 cm reais!)
  addCaixaBoleada(bMadeira, criarQuadro(x0 + 0.22, 0.8, cz), 0.44, 1.6, hz * 2, 0.08, COR_TRAMELA)
  addCaixaBoleada(bMadeira, criarQuadro(x1 - 0.22, 0.8, cz), 0.44, 1.6, hz * 2, 0.08, COR_TRAMELA)
  addCaixaBoleada(bMadeira, criarQuadro(cx, 0.8, z1 - 0.22), hx * 2, 1.6, 0.44, 0.08, COR_TRAMELA)
  addCaixaBoleada(bMadeira, criarQuadro(cx, 0.8, z0 + 0.22), hx * 2, 1.6, 0.44, 0.08, COR_TRAMELA)

  // 8. Pedras à vista saindo de manchas onde o reboco descascou (evita paredes lisas!)
  const manchas = [
    { x: x0 + 0.18, y: 12.5, z: cz + 12, rx: 0.35, ry: 1.2, rz: 1.8 },
    { x: x0 + 0.18, y: 6.5, z: cz + 15, rx: 0.35, ry: 1.0, rz: 1.5 },
    { x: x1 - 0.18, y: 18.0, z: cz + 16, rx: 0.35, ry: 1.3, rz: 1.9 },
    { x: cx - 15, y: 11.5, z: z1 - 0.18, rx: 1.8, ry: 1.2, rz: 0.35 },
    { x: cx + 10, y: 15.0, z: z1 - 0.18, rx: 2.0, ry: 1.1, rz: 0.35 },
    { x: cx - 22, y: 17.5, z: z0 + 0.18, rx: 1.6, ry: 1.1, rz: 0.35 },
  ]
  for (let m = 0; m < manchas.length; m++) {
    const p = manchas[m]
    for (let k = 0; k < 5; k++) {
      const dx = (p.rx > 0.5 ? rng.faixa(-2.2, 2.2) : 0)
      const dy = rng.faixa(-1.8, 1.8)
      const dz = (p.rz > 0.5 ? rng.faixa(-2.2, 2.2) : 0)
      addEsferaArcoCor(bReboco, criarQuadro(p.x + dx, p.y + dy, p.z + dz), p.rx * rng.faixa(0.7, 1.2), p.ry * rng.faixa(0.6, 1.1), p.rz * rng.faixa(0.7, 1.2),
        (u, v) => mistCor(COR_PEDRA_VISTA, COR_REBOCO_SUJO, v * 0.4), 7, 5)
    }
  }
}

/** Chão de tábuas largas gastas com juntas e variação de tom (UV em metros, zero plano liso!). */
function construirChaoTabuas(bMadeira, cx, cz, hx, hz, rng) {
  const nFiadas = 16
  const largF = (hz * 2) / nFiadas
  const zIni = cz - hz

  for (let f = 0; f < nFiadas; f++) {
    const zc = zIni + (f + 0.5) * largF
    // 2 tábuas compridas por fiada com emenda desencontrada
    const corte = cx + rng.faixa(-14, 14)
    const segs = [[cx - hx, corte - 0.08], [corte + 0.08, cx + hx]]
    for (const [xa, xb] of segs) {
      const comp = xb - xa
      if (comp < 1.0) continue
      const tom = rng.faixa(0, 1)
      const corBase = tom < 0.4 ? COR_TABUA_ESCURA : (tom < 0.8 ? COR_TABUA_CLARA : COR_TABUA_GASTA)
      const dy = rng.faixa(-0.04, 0.03)
      addCaixaBoleada(bMadeira, criarQuadro((xa + xb) * 0.5, -0.22 + dy, zc), comp, 0.46, largF - 0.10, 0.06,
        (nx, ny, nz) => mistCor(corBase, COR_TABUA_GASTA, (1 - abs(nx)) * 0.25))
    }
  }
}

/** Painel de azulejos pintados (azul, creme e ocre) atrás da bancada e ao redor da janela. */
function construirAzulejos(bAzulejo, cx, cz, hz) {
  const banc = MOVEIS.bancada
  const x0 = banc.x - banc.hx, x1 = banc.x + banc.hx
  const y0 = banc.y1, y1 = 16.2
  const zP = cz - hz + 0.16
  const jx0 = JANELA.x - JANELA.larg * 0.5 - 0.4
  const jx1 = JANELA.x + JANELA.larg * 0.5 + 0.4
  const jy0 = JANELA.y - JANELA.alt * 0.5 - 0.4

  const passo = 1.6 // azulejo de 16 cm reais (= 1.6 na escala 10x)
  for (let x = x0 + passo * 0.5; x < x1; x += passo) {
    for (let y = y0 + passo * 0.5; y < y1; y += passo) {
      // Não cobre o vão aberto da janela!
      if (x > jx0 && x < jx1 && y > jy0) continue
      const ix = Math.round(x / passo), iy = Math.round(y / passo)
      const padrao = (ix + iy) % 2 === 0
      const bordaSup = y + passo > y1
      const c = bordaSup ? COR_AZULEJO_OCRE : (padrao ? COR_AZULEJO_CREME : COR_AZULEJO_AZUL)
      addCaixaBoleada(bAzulejo, criarQuadro(x, y, zP), passo - 0.08, passo - 0.08, 0.18, 0.04,
        (nx, ny) => (abs(nx) < 0.35 && abs(ny) < 0.35 && padrao ? COR_AZULEJO_AZUL : c))
    }
  }
}

/** Janela de moleiro (moldura, cruz de madeira, peitoril) + cortina de renda drapeada nos lados. */
function construirJanelaECortina(bMadeira, bCortina, rng) {
  const jx = JANELA.x, jy = JANELA.y, jz = JANELA.z
  const hw = JANELA.larg * 0.5, hh = JANELA.alt * 0.5
  const q = criarQuadro(jx, jy, jz, 0, 0, 0)

  // Moldura grossa de madeira ao redor do vão + peitoril largo
  addCaixaBoleada(bMadeira, quadroEm(q, 0, hh + 0.35, 0.25), JANELA.larg + 1.4, 0.75, 0.9, 0.10, COR_TRAMELA)
  addCaixaBoleada(bMadeira, quadroEm(q, 0, -hh - 0.35, 0.55), JANELA.larg + 2.0, 0.75, 1.5, 0.12, COR_TABUA_CLARA)
  addCaixaBoleada(bMadeira, quadroEm(q, -hw - 0.35, 0, 0.25), 0.75, JANELA.alt + 0.6, 0.9, 0.10, COR_TRAMELA)
  addCaixaBoleada(bMadeira, quadroEm(q, hw + 0.35, 0, 0.25), 0.75, JANELA.alt + 0.6, 0.9, 0.10, COR_TRAMELA)
  // Travessas finas da janela (2 verticais + 1 horizontal)
  for (const lx of [-hw * 0.33, hw * 0.33]) {
    addCaixaBoleada(bMadeira, quadroEm(q, lx, 0, 0.10), 0.34, JANELA.alt, 0.32, 0.05, COR_TRAMELA)
  }
  addCaixaBoleada(bMadeira, quadroEm(q, 0, 0.8, 0.10), JANELA.larg, 0.34, 0.32, 0.05, COR_TRAMELA)

  // Varão de cortina acima da janela
  addCaixaBoleada(bMadeira, quadroEm(q, 0, hh + 1.15, 0.85), JANELA.larg + 3.2, 0.28, 0.28, 0.08, COR_TRAMELA)

  // Cortina de renda aberta para os dois lados (drapeada e presa com laço na lateral, panoCor sem textura!)
  for (const lado of [-1, 1]) {
    addSuperficieArco(bCortina, q, 10, 12, (u, v) => {
      // v = 0 topo (varão), v = 1 bainha inferior; u = 0 borda interna, u = 1 borda externa
      const aperta = sin(v * PI) * 0.55 // puxada para o lado no meio (laço!)
      const largTop = 4.6
      const xExt = lado * (hw + 0.9)
      const xInt = lado * (hw - largTop * (1 - aperta * 0.65) + u * largTop * (1 - aperta * 0.65))
      const lx = xInt * (1 - u) + xExt * u
      const ly = (hh + 1.05) * (1 - v) + (-hh - 0.6) * v
      const prega = sin(u * PI * 7 + v * 2) * 0.42 * (1 - aperta * 0.4)
      const lz = 0.85 + prega + sin(v * PI) * 0.35
      return [lx, ly, lz]
    }, (u, v) => {
      // Barrado de renda na borda interna e na bainha inferior
      const renda = (u < 0.16 || v > 0.86) && sin(u * 45 + v * 35) > 0.1
      return renda ? COR_CORTINA_RENDA : COR_CORTINA
    }, { inverter: lado < 0 })
  }
}

/** Quatro tocas/buracos de saída das traças de corda (arcos escuros nas posições de TOCAS). */
function construirTocas(bMadeira, bReboco) {
  for (let i = 0; i < TOCAS.length; i++) {
    const t = TOCAS[i]
    const dx = t.x - COZINHA.x, dz = t.z - COZINHA.z
    // Encosta na parede mais próxima
    let rx = 0, rz = 0, rotY = 0
    if (abs(dx) / COZINHA.hx > abs(dz) / COZINHA.hz) {
      rx = dx > 0 ? COZINHA.x + COZINHA.hx - 0.15 : COZINHA.x - COZINHA.hx + 0.15
      rz = t.z
      rotY = dx > 0 ? -PI * 0.5 : PI * 0.5
    } else {
      rx = t.x
      rz = dz > 0 ? COZINHA.z + COZINHA.hz - 0.15 : COZINHA.z - COZINHA.hz + 0.15
      rotY = dz > 0 ? PI : 0
    }
    const q = criarQuadro(rx, t.y, rz, rotY, 0, 0)
    // Miolo escuro em arco + moldura gasta de madeira/reboco ao redor
    addEsferaArcoCor(bMadeira, quadroEm(q, 0, 0, 0.06), 1.15, 1.35, 0.14, () => COR_TOCA_ESCURA, 10, 6)
    addEsferaArcoCor(bReboco, quadroEm(q, 0, 0.15, -0.02), 1.48, 1.62, 0.20, () => COR_REBOCO_SUJO, 10, 6)
  }
}
