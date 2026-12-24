// Catedral de Nácar (CATEDRAL, ARCOS) e Concha Gigante (CONCHA, PEROLA_NACAR).
// Seis pares de arcos altos como costelas de concha (corredor livre |x| < 6), os dois últimos partidos
// com pedaços no chão, rosácea de madrepérola ao fundo, cracas/esponjas/corais nos pés e concha animada.
import { CATEDRAL, ARCOS, CONCHA, conchaAberta, PEROLA_NACAR } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  BancoCor, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor,
  criarMatNacar, criarMatOrganicoCor, criarMatPerola,
} from './base3.js'

const { sin, cos, max, min, abs, PI } = Math

// Paleta da catedral de nácar
const COR_NACAR_BASE = hexLin(0xb8c4c9)
const COR_NACAR_MEIO = hexLin(0xe6e4de)
const COR_NACAR_ROSA = hexLin(0xe6ced8)
const COR_NACAR_CIANO = hexLin(0xc4dfe6)
const COR_FRATURA = hexLin(0xa3b3b8)

// Vida marinha agarrada ao pé dos arcos
const COR_CRACA = hexLin(0x9ea39b)
const COR_CRACA_BOCA = hexLin(0x283236)
const COR_ESPONJA_A = hexLin(0xd99b38)
const COR_ESPONJA_B = hexLin(0xcf6b3c)
const COR_CORAL_A = hexLin(0xd9687a)
const COR_CORAL_B = hexLin(0x3ba89e)

// Concha gigante e manto ondulado com pintas
const COR_CONCHA_EXT = hexLin(0xb5ada1)
const COR_CONCHA_INT = hexLin(0xe8e0d8)
const COR_MANTO_BASE = hexLin(0x2d4878)
const COR_MANTO_BORDA = hexLin(0x4cb8cc)
const COR_MANTO_PINTA = hexLin(0x9ef7ff)

/** Constrói a catedral de nácar e a concha gigante; devolve o atualizador da concha/pérola. */
export function construirCatedral(ctx) {
  const { T, mats, grupo, colisores, luzes } = ctx
  const rng = criarRng(3107)

  const matNacar = criarMatNacar(T, mats)
  const matVida = criarMatOrganicoCor(T, { roughness: 0.78 })
  const bNacar = new BancoCor()
  const bVida = new BancoCor()

  construirNaveEArcos(bNacar, bVida, colisores, rng)
  construirRosaceaFundo(bNacar, ctx, rng)

  const meshNacar = bNacar.finalizar(T, matNacar, 'catedral-nacar', { sombra: true, recebeSombra: true })
  const meshVida = bVida.finalizar(T, matVida, 'catedral-vida', { sombra: true, recebeSombra: true })
  if (meshNacar) grupo.add(meshNacar)
  if (meshVida) grupo.add(meshVida)

  const atConcha = construirConcha(ctx, matNacar, rng)

  // Luz suave turquesa/perolada vinda do alto da nave
  luzes.push({ x: 0, y: CATEDRAL.chao + 7.5, z: 20, cor: 0x8ce8ff, forca: 2.2 })

  return atConcha
}

/** 6 pares de arcos ogivais costelados (últimos 2 partidos com pedaços no chão) + vida marinha nas bases. */
function construirNaveEArcos(bNacar, bVida, colisores, rng) {
  const qId = (x, y, z) => [x, y, z]
  const xBase = CATEDRAL.meia - 0.35 // 8.15 m — corredor |x| < 6 totalmente livre!
  const yChao = CATEDRAL.chao        // -14
  const alto = CATEDRAL.alto         // 12 => ápice em y = -2.0

  // Função da metade de arco ogival para lado (-1 oeste, +1 leste), t em [0 (chão), 1 (ápice)]
  const pontoArco = (lado, z, t) => {
    const x = lado * xBase * Math.pow(1 - t, 0.72)
    // Curva ogival graciosa subindo vertical na base e fechando em arco pontudo no topo
    const y = (yChao - 1.1) + (alto + 1.1) * sin(t * PI * 0.5)
    // Leve curva para frente/trás como costela natural de concha
    const dz = sin(t * PI) * 0.35 * (lado > 0 ? 1 : -1) * 0.3
    return [x, y, z + dz]
  }

  const corArco = (t, a) => {
    const base = mistCor(COR_NACAR_BASE, COR_NACAR_MEIO, min(1, t * 1.3))
    const tom = sin(a * 2 + t * 5) > 0 ? COR_NACAR_ROSA : COR_NACAR_CIANO
    return mistCor(base, tom, 0.28 + 0.22 * sin(t * PI))
  }

  for (let ai = 0; ai < ARCOS.length; ai++) {
    const z = ARCOS[ai]
    const partido = ai >= 4 // os dois últimos pares estão partidos!

    for (const lado of [-1, 1]) {
      const ySolo = chao(lado * xBase, z)
      // Até onde o arco sobe (1.0 se inteiro; se partido, quebra em alturas assimétricas!)
      const tMax = !partido
        ? 1.0
        : (ai === 4 ? (lado < 0 ? 0.66 : 0.44) : (lado < 0 ? 0.42 : 0.62))

      const passos = Math.max(8, Math.round(16 * tMax))
      const pts = [], rs = []
      for (let s = 0; s <= passos; s++) {
        const t = (s / passos) * tMax
        pts.push(pontoArco(lado, z, t))
        // Costela robusta na base afinando suavemente em direção ao fecho
        const desgaste = partido && s === passos ? 0.85 : 1.0
        rs.push((1.08 - 0.54 * t + 0.14 * Math.pow(1 - t, 3)) * desgaste)
      }
      addTuboArcoCor(bNacar, qId, pts, rs, 12, corArco, {
        estrias: 7,
        ampEstria: 0.10,
        achatar: 1.28,
        fecharIni: true,
        fecharFim: true,
      })

      // Plinto calcário/nácar largo assentado firmemente no fundo (sem pontas flutuando!)
      const qBase = criarQuadro(lado * xBase, ySolo, z, rng.faixa(0, PI * 2))
      addEsferaArcoCor(bNacar, quadroEm(qBase, 0, -0.15, 0), 1.65, 0.95, 1.55, (u, v) => mistCor(COR_NACAR_BASE, COR_FRATURA, v), 10, 6)

      // Vida marinha agarrada ao pé do arco: cracas, esponjas tubulares e corais!
      construirVidaNoPe(bVida, lado * xBase, ySolo, z, -lado, rng)

      // Colisor só na base do pilar (|x| = 8.15, r = 1.35 -> corredor |x| < 6.8 totalmente livre!)
      colisores.push({ x: lado * xBase, z, r: 1.35, y0: ySolo - 1.0, y1: ySolo + 8.0 })

      // Se partido, coloca o grande pedaço quebrado semi-enterrado no chão fora do corredor central!
      if (partido) {
        const px = lado * (7.1 + rng.faixa(0.2, 1.4))
        const pz = z + rng.faixa(-1.6, 1.8)
        const py = chao(px, pz)
        const qPed = criarQuadro(px, py + 0.15, pz, rng.faixa(0, PI * 2), 0.14, rng.faixa(-0.18, 0.18))
        const ptsP = [[-1.6, 0.25, -0.2], [0, 0.48, 0.1], [1.7, 0.18, 0.25]]
        addTuboArcoCor(bNacar, qPed, ptsP, [0.72, 0.64, 0.48], 10, () => COR_FRATURA, {
          estrias: 6, ampEstria: 0.11, achatar: 1.2,
        })
      }
    }

    // Fecho ornamental de concha no ápice dos 4 arcos inteiros
    if (!partido) {
      const pTop = pontoArco(1, z, 1.0)
      addEsferaArcoCor(bNacar, criarQuadro(0, pTop[1] - 0.15, z), 0.85, 0.65, 0.72, (u, v) => mistCor(COR_NACAR_ROSA, COR_NACAR_MEIO, v), 10, 6)
    }
  }

  // Longarinas/nervuras longitudinais ligando os 4 primeiros arcos intactos em ambos os lados
  for (const lado of [-1, 1]) {
    for (const tNerv of [0.55, 0.86]) {
      const pts = []
      for (let ai = 0; ai < 4; ai++) pts.push(pontoArco(lado, ARCOS[ai], tNerv))
      addTuboArcoCor(bNacar, qId, pts, 0.24, 8, (t) => mistCor(COR_NACAR_CIANO, COR_NACAR_MEIO, t), { estrias: 4, ampEstria: 0.08 })
    }
  }
}

/** Cracas calcárias, esponjas tubulares e ramos de coral agarrados ao pé de cada arco. */
function construirVidaNoPe(bVida, bx, by, bz, dirCentro, rng) {
  // 1. 4 a 5 cracas (cones truncados calcários com abertura escura)
  for (let k = 0; k < 5; k++) {
    const a = rng.faixa(0, PI * 2)
    const rr = rng.faixa(0.85, 1.45)
    const cx = bx + cos(a) * rr, cz = bz - sin(a) * rr
    const cy = chao(cx, cz) - 0.04
    const r0 = rng.faixa(0.16, 0.28), h = rng.faixa(0.18, 0.34)
    addConeCraca(bVida, cx, cy, cz, r0, r0 * 0.45, h)
  }

  // 2. Cachos de esponjas tubulares (3 a 4 tubos por pé, lado voltado pro corredor)
  const corEsp = rng() > 0.5 ? COR_ESPONJA_A : COR_ESPONJA_B
  const ex0 = bx + dirCentro * 1.15, ez0 = bz + rng.faixa(-0.8, 0.8)
  const ey0 = chao(ex0, ez0) - 0.08
  for (let t = 0; t < 4; t++) {
    const ox = ex0 + rng.faixa(-0.35, 0.35), oz = ez0 + rng.faixa(-0.35, 0.35)
    const h = rng.faixa(0.45, 0.95)
    addTuboArcoCor(bVida, (x, y, z) => [x, y, z], [
      [ox, ey0, oz],
      [ox + rng.faixa(-0.12, 0.12), ey0 + h * 0.55, oz + rng.faixa(-0.12, 0.12)],
      [ox + rng.faixa(-0.18, 0.18), ey0 + h, oz + rng.faixa(-0.18, 0.18)],
    ], [0.11, 0.13, 0.095], 7, (f) => mistCor(corEsp, COR_NACAR_MEIO, f * 0.22), { fecharFim: false })
  }

  // 3. Coral ramificado agarrado na lateral do plinto
  const corCor = rng() > 0.5 ? COR_CORAL_A : COR_CORAL_B
  const cx0 = bx + dirCentro * 0.95, cz0 = bz - rng.faixa(-0.9, 0.9)
  const cy0 = chao(cx0, cz0) + 0.15
  for (let r = 0; r < 3; r++) {
    const ang = (r - 1) * 0.55 + (dirCentro > 0 ? 0 : PI)
    const h = rng.faixa(0.65, 1.15)
    addTuboArcoCor(bVida, (x, y, z) => [x, y, z], [
      [cx0, cy0, cz0],
      [cx0 + cos(ang) * 0.35, cy0 + h * 0.55, cz0 - sin(ang) * 0.35],
      [cx0 + cos(ang) * 0.62, cy0 + h, cz0 - sin(ang) * 0.62],
    ], [0.09, 0.065, 0.032], 6, (f) => mistCor(corCor, COR_NACAR_ROSA, f * 0.35))
  }
}

/** Craca cônica calcária com topo oco escuro (UV por arco, faces para fora). */
function addConeCraca(b, ox, oy, oz, r0, r1, h) {
  const lados = 7, passo = lados + 1
  const pos = [], uv = [], cor = [], idx = []
  const perim = 2 * PI * r0
  for (let j = 0; j <= 1; j++) {
    const y = oy + j * h
    const r = j === 0 ? r0 : r1
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      const mod = 1 + 0.12 * sin(a * 5 + ox)
      pos.push(ox + cos(a) * r * mod, y, oz - sin(a) * r * mod)
      uv.push((i / lados) * perim, j * h)
      const c = j === 0 ? COR_CRACA : COR_NACAR_MEIO
      cor.push(c[0], c[1], c[2])
    }
  }
  for (let i = 0; i < lados; i++) idx.push(i, i + 1, passo + i + 1, i, passo + i + 1, passo + i)
  // Boca escura afundada no topo
  const cIdx = pos.length / 3
  pos.push(ox, oy + h * 0.65, oz); uv.push(0, 0); cor.push(COR_CRACA_BOCA[0], COR_CRACA_BOCA[1], COR_CRACA_BOCA[2])
  for (let i = 0; i < lados; i++) idx.push(cIdx, passo + i, passo + i + 1)
  b.anexar(pos, uv, cor, idx)
}

/** Rosácea monumental de madrepérola ao fundo da catedral (z = 4.2, bem alta, deixando passagem livre!). */
function construirRosaceaFundo(bNacar, ctx, rng) {
  const { T, grupo } = ctx
  const rz = CATEDRAL.z1 + 0.3 // 4.3
  const cy = CATEDRAL.chao + 9.2 // -4.8 (bem acima da passagem para a fenda!)
  const R = 3.85
  const q = criarQuadro(0, cy, rz, 0, 0, 0)

  // Aro externo e aro interno canelados de madrepérola
  for (const [rad, esp] of [[R, 0.36], [R * 0.52, 0.20]]) {
    const pts = []
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * PI * 2
      pts.push([cos(a) * rad, sin(a) * rad, 0])
    }
    addTuboArcoCor(bNacar, q, pts, esp, 9, (t) => mistCor(COR_NACAR_ROSA, COR_NACAR_CIANO, 0.5 + 0.5 * sin(t * PI * 4)), {
      estrias: 5, ampEstria: 0.08, fecharIni: false, fecharFim: false,
    })
  }

  // 12 pétalas/raios de madrepérola saindo do centro até o aro externo
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * PI * 2
    addTuboArcoCor(bNacar, q, [
      [cos(a) * 0.45, sin(a) * 0.45, 0],
      [cos(a) * (R * 0.52), sin(a) * (R * 0.52), 0.14],
      [cos(a) * (R - 0.12), sin(a) * (R - 0.12), 0],
    ], [0.12, 0.22, 0.10], 6, (t) => mistCor(COR_NACAR_MEIO, k % 2 === 0 ? COR_NACAR_ROSA : COR_NACAR_CIANO, t), { achatar: 1.4 })
  }

  // Dois contrafortes de suporte ligando a rosácea ao chão nas laterais (|x| = 7.4 -> corredor livre!)
  for (const lado of [-1, 1]) {
    const ySolo = chao(lado * 7.4, rz)
    addTuboArcoCor(bNacar, (x, y, z) => [x, y, z], [
      [lado * 7.4, ySolo - 0.9, rz],
      [lado * 6.8, cy - 2.6, rz],
      [lado * (R - 0.15), cy, rz],
    ], [0.92, 0.65, 0.40], 10, (t) => mistCor(COR_NACAR_BASE, COR_NACAR_MEIO, t), { estrias: 6 })
  }

  // Miolo luminoso da rosácea (fundo escuro + borda acesa)
  const bMiolo = new BancoCor()
  addEsferaArcoCor(bMiolo, q, 0.68, 0.68, 0.35, () => COR_NACAR_CIANO, 12, 8)
  const meshMiolo = bMiolo.finalizar(T, criarMatPerola(T, 0x385866, 0x9cf0ff, 1.4, 0.25, 1.5), 'catedral-rosacea-miolo', { sombra: false, recebeSombra: false })
  if (meshMiolo) grupo.add(meshMiolo)
}

/** Concha gigante animada em CONCHA com valvas nervuradas, manto pintado e pérola de nácar. */
function construirConcha(ctx, matNacar, rng) {
  const { T, grupo, colisores, luzes } = ctx
  const cx = CONCHA.x, cy = CONCHA.y, cz = CONCHA.z, r = CONCHA.r
  const ySolo = chao(cx, cz)

  // 1. Valva inferior fixa + manto ondulado com pintas
  const bInf = new BancoCor()
  const bManto = new BancoCor()
  const qBase = criarQuadro(cx, max(cy, ySolo + 0.05), cz, 0, 0, 0)
  // Pedestal natural de recife sob a concha (assente no fundo sem pontas!)
  addEsferaArcoCor(bInf, quadroEm(qBase, 0, -0.45, 0), r * 0.92, 0.65, r * 0.85, () => COR_CONCHA_EXT, 14, 8)
  construirValva(bInf, qBase, r, false)
  construirManto(bManto, qBase, r, false)

  const meshInf = bInf.finalizar(T, matNacar, 'concha-valva-inf', { sombra: true, recebeSombra: true })
  const matManto = criarMatOrganicoCor(T, { roughness: 0.42, side: T.DoubleSide, emissive: 0x3ec8e8, emissiveIntensity: 0.55 })
  const meshMantoInf = bManto.finalizar(T, matManto, 'concha-manto-inf', { sombra: false, recebeSombra: true })
  if (meshInf) grupo.add(meshInf)
  if (meshMantoInf) grupo.add(meshMantoInf)

  // 2. Valva superior móvel (pivô na dobradiça norte z = cz - r * 0.86)
  const zDob = cz - r * 0.86
  const yDob = max(cy, ySolo + 0.05) + 0.34
  const bSup = new BancoCor()
  const bMantoSup = new BancoCor()
  const qSupLocal = criarQuadro(0, 0, r * 0.86, 0, 0, 0)
  construirValva(bSup, qSupLocal, r, true)
  construirManto(bMantoSup, qSupLocal, r, true)

  const tampaGrupo = new T.Group()
  tampaGrupo.name = 'concha-valva-sup'
  tampaGrupo.position.set(cx, yDob, zDob)
  const meshSup = bSup.finalizar(T, matNacar, 'concha-sup-casca', { sombra: true, recebeSombra: true })
  const meshMSup = bMantoSup.finalizar(T, matManto, 'concha-sup-manto', { sombra: false, recebeSombra: true })
  if (meshSup) tampaGrupo.add(meshSup)
  if (meshMSup) tampaGrupo.add(meshMSup)
  grupo.add(tampaGrupo)

  // 3. Pérola de nácar em PEROLA_NACAR (brilhoVivo perolado, some com perolas.has('nacar'))
  const bPer = new BancoCor()
  addEsferaArcoCor(bPer, criarQuadro(0, 0, 0), 0.42, 0.42, 0.42, () => COR_NACAR_MEIO, 16, 12)
  const matPerola = criarMatPerola(T, 0x455866, 0xdcf6ff, 1.85, 0.22, 1.75)
  const meshPerola = bPer.finalizar(T, matPerola, 'perola-nacar', { sombra: false, recebeSombra: false })
  meshPerola.position.set(PEROLA_NACAR.x, PEROLA_NACAR.y, PEROLA_NACAR.z)
  grupo.add(meshPerola)

  let perolaVisivel = true
  luzes.push({
    x: PEROLA_NACAR.x, y: PEROLA_NACAR.y + 0.3, z: PEROLA_NACAR.z,
    cor: 0xccf4ff, forca: 2.8, ligada: () => perolaVisivel,
  })

  // Colisor só na valva inferior (deixa tocar a pérola acima com folga!)
  colisores.push({ x: cx, z: cz, r: r * 0.88, y0: ySolo - 1.0, y1: cy + 0.45 })

  return function atualizarConcha(t, jogo) {
    const aberta = jogo?.concha !== undefined ? jogo.concha : conchaAberta(t)
    tampaGrupo.rotation.x = -aberta * 1.04
    const pega = Boolean(jogo?.perolas?.has?.('nacar'))
    perolaVisivel = !pega
    meshPerola.visible = perolaVisivel
    if (perolaVisivel) {
      meshPerola.position.y = PEROLA_NACAR.y + sin(t * 2.2) * 0.08
      meshPerola.rotation.y = t * 0.7
    }
  }
}

/** Constrói uma valva de concha gigante com 11 nervuras radiais em relevo 3D e interior iridescente. */
function construirValva(b, q, r, superior) {
  const sY = superior ? 1 : -1
  // Superfície externa + interna fechadas na borda (sem faces abertas!)
  const pontoValva = (u, v, esp) => {
    // u = ângulo de abertura [-1..+1] (de oeste a leste), v = raio [0 dobradiça norte .. 1 lábio sul]
    const ang = (u - 0.5) * PI * 0.92
    const rad = r * 1.88 * Math.pow(v, 0.85)
    const nerv = sin(u * PI * 11) * 0.11 * sin(v * PI * 0.85)
    const lx = sin(ang) * rad * 0.62
    const lz = -r * 0.86 + cos(ang) * rad * 0.92
    const bojo = sY * (0.72 * sin(v * PI * 0.88) * cos(ang * 0.7) + nerv * 0.5 + esp)
    return [lx, bojo, lz]
  }

  // Casca externa
  addSuperficieArco(b, q, 22, 10, (u, v) => pontoValva(u, v, sY * 0.10), (u, v) => mistCor(COR_CONCHA_EXT, COR_NACAR_BASE, 0.3 + 0.4 * v), { inverter: !superior })
  // Casca interna (nácar brilhante!)
  addSuperficieArco(b, q, 22, 10, (u, v) => pontoValva(u, v, -sY * 0.02), (u, v) => mistCor(COR_CONCHA_INT, COR_NACAR_ROSA, 0.35 * sin(u * PI)), { inverter: superior })
}

/** Manto carnudo ondulado com pintinhas luminosas na borda interna da concha. */
function construirManto(b, q, r, superior) {
  const sY = superior ? 1 : -1
  addSuperficieArco(b, q, 26, 4, (u, v) => {
    const ang = (u - 0.5) * PI * 0.86
    const rad = r * (1.58 + v * 0.32)
    const lx = sin(ang) * rad * 0.62
    const lz = -r * 0.86 + cos(ang) * rad * 0.92
    const babado = sin(u * PI * 18) * 0.085 * v
    const ly = sY * (0.14 * (1 - v * 0.6)) + babado
    return [lx, ly, lz]
  }, (u, v) => {
    const pinta = sin(u * 42) * sin(v * 14) > 0.72
    if (pinta) return COR_MANTO_PINTA
    return mistCor(COR_MANTO_BASE, COR_MANTO_BORDA, v)
  }, { inverter: superior })
}
