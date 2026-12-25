// Lutadores de legume orgânicos e expressivos (0 batata, 1 cenoura, 2 beringela, 3 abóbora) e membro solto:
// - Malha fina e suave (sem facetas), casca própria por legume, braços SkinnedMesh com cotovelo contínuo
//   e luvas esculpidas com polegar, pernas SkinnedMesh com joelho contínuo e botas arredondadas.
// - Cara sempre nítida (fora do achatar/esticar do corpo): sorriso no menu e na vitória, expressão firme
//   em luta, careta ao levar golpe, olhos a rodar + estrelas quando tonto, pálpebras a pestanejar e brilho.
// - Animação com peso: antecipação no aviso, rotação de tronco no soco, molas de retorno e nas folhas/talo,
//   passos assentes na tábua (y = 0). Membro solto mostra polpa clara no corte (cómico, sem sangue).
// - ZERO alocações em atualizar(). setIndex sempre em array simples.
import {
  BancoLuta, BancoPeleLuta, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor,
  lim, suave, malhaPeca,
} from './baseLuta.js'

const { sin, cos, abs, max, min, exp, hypot, PI } = Math

const CORES_LEG = [
  { // 0 — Batata: casca bege-dourada, manchas de terra, olhos fundos, broto verde, polpa creme
    prin: hexLin(0xc4975e), sec: hexLin(0x8e6336), claro: hexLin(0xdab47c),
    topo: hexLin(0x5e8c34), topoCl: hexLin(0x84b44a),
    luva: hexLin(0xa84638), luvaCl: hexLin(0xc85c4a), punho: hexLin(0xe6d6b4),
    bota: hexLin(0x6b452a), botaCl: hexLin(0x865938), sola: hexLin(0x3a2618),
    polpa: hexLin(0xf2e4b8), polpaAnel: hexLin(0xe0cb90),
  },
  { // 1 — Cenoura: laranja vivo com anéis, copa frondosa verde, luvas verde-oliva/creme, polpa laranja-clara
    prin: hexLin(0xe06d22), sec: hexLin(0xa84212), claro: hexLin(0xf48c3e),
    topo: hexLin(0x3d7e2e), topoCl: hexLin(0x66a844),
    luva: hexLin(0x3a6f5e), luvaCl: hexLin(0x508e7a), punho: hexLin(0xe8d9b8),
    bota: hexLin(0x5c3e26), botaCl: hexLin(0x785436), sola: hexLin(0x362416),
    polpa: hexLin(0xffc26e), polpaAnel: hexLin(0xffe2a8),
  },
  { // 2 — Beringela: roxo acetinado brilhante, cálice verde em estrela, luvas douradas, polpa creme-clara
    prin: hexLin(0x56286e), sec: hexLin(0x341546), claro: hexLin(0x784094),
    topo: hexLin(0x4a7c32), topoCl: hexLin(0x6da048),
    luva: hexLin(0xc8882c), luvaCl: hexLin(0xe4a846), punho: hexLin(0xe8dcc2),
    bota: hexLin(0x46324c), botaCl: hexLin(0x5e4668), sola: hexLin(0x281c2e),
    polpa: hexLin(0xeeecd2), polpaAnel: hexLin(0xd4caa2),
  },
  { // 3 — Abóbora: laranja-âmbar em 10 gomos, talo lenhoso + gavinha espiral, luvas terra, polpa dourada
    prin: hexLin(0xde721c), sec: hexLin(0x9e4010), claro: hexLin(0xf29638),
    topo: hexLin(0x546e2c), topoCl: hexLin(0x789242),
    luva: hexLin(0x8e3c32), luvaCl: hexLin(0xb25244), punho: hexLin(0xe6d6b4),
    bota: hexLin(0x5e3c22), botaCl: hexLin(0x7a5030), sola: hexLin(0x342214),
    polpa: hexLin(0xf6be52), polpaAnel: hexLin(0xf8e2a0),
  },
]

const COR_PUPILA = hexLin(0x16141a)
const COR_BRILHO = hexLin(0xffffff)
const COR_BOCA_ESC = hexLin(0x361c16)
const COR_LINGUA = hexLin(0xc45850)
const COR_DENTE = hexLin(0xf6efe0)
const COR_SOBR = hexLin(0x382016)
const COR_ESTRELA = hexLin(0xf4cf52)
const COR_ESTRELA_CL = hexLin(0xfff0a4)

// Manchas / olhos fundos fixos da batata (u = 0..1 ao redor, v = 0..1 polo norte->sul)
const OLHOS_BATATA = [
  [0.14, 0.36, 0.085], [0.84, 0.42, 0.080], [0.46, 0.30, 0.090],
  [0.64, 0.62, 0.095], [0.28, 0.70, 0.082], [0.92, 0.68, 0.076],
]

/** Superfície de revolução fechada (nu x nv) com costura periódica e normais 100% suaves (sem linha de costura). */
function construirCorpoSuave(T, nu, nv, posFn, corFn) {
  const passo = nu + 1
  const pos = []
  const uv = []
  const cor = []
  const idx = []

  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      const p = posFn(u, v)
      const c = corFn(u, v, p)
      pos.push(p[0], p[1], p[2])
      uv.push(u * 2.0, v * 2.0)
      cor.push(c[0], c[1], c[2])
    }
  }
  for (let j = 0; j < nv; j++) {
    const r0 = j * passo
    const r1 = (j + 1) * passo
    for (let i = 0; i < nu; i++) {
      // Sentido anti-horário visto de fora: (r0+i, r1+i, r1+i+1) + (r0+i, r1+i+1, r0+i+1)
      idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(cor, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()

  // Suaviza costura periódica (i = 0 e i = nu) e polos (j = 0 e j = nv) para brilho contínuo sem aresta!
  const norm = geo.getAttribute('normal')
  for (let j = 0; j <= nv; j++) {
    const a = j * passo
    const b = j * passo + nu
    const nx = norm.getX(a) + norm.getX(b)
    const ny = norm.getY(a) + norm.getY(b)
    const nz = norm.getZ(a) + norm.getZ(b)
    const m = hypot(nx, ny, nz) || 1
    norm.setXYZ(a, nx / m, ny / m, nz / m)
    norm.setXYZ(b, nx / m, ny / m, nz / m)
  }
  for (const jPolo of [0, nv]) {
    let sx = 0, sy = 0, sz = 0
    for (let i = 0; i < nu; i++) {
      const k = jPolo * passo + i
      sx += norm.getX(k); sy += norm.getY(k); sz += norm.getZ(k)
    }
    const m = hypot(sx, sy, sz) || 1
    for (let i = 0; i <= nu; i++) {
      norm.setXYZ(jPolo * passo + i, sx / m, sy / m, sz / m)
    }
  }
  norm.needsUpdate = true
  geo.computeBoundingSphere()
  return geo
}

/** Constrói o corpo esculpido de cada um dos 4 legumes, com base do corpo centrada em y = 0 (para achatar a partir da cintura y = 0,28!). */
function geoCorpoLegume(T, idx, c) {
  const yBase = 0.28

  if (idx === 0) {
    // 0 — BATATA: silhueta irregular gorducha, 6 olhos afundados e manchas naturais de terra
    return construirCorpoSuave(T, 32, 22, (u, v) => {
      const phi = v * PI
      const th = u * PI * 2
      const sp = sin(phi), cp = cos(phi)
      // Assimetria orgânica de batata real (base ligeiramente mais cheia, topo inclinado suave)
      const gordo = 1.0 + 0.08 * sin(phi * 1.4 - 0.5)
      let rMod = gordo
        + 0.055 * sp * sin(th * 2 + 0.6)
        + 0.038 * sp * cos(th * 3 - 0.9 + v * 2.2)
        + 0.025 * sp * sin(th - 0.3) * cp

      // Olhos fundos da batata (pequenas covinhas orgânicas)
      for (let k = 0; k < OLHOS_BATATA.length; k++) {
        const [ou, ov, or] = OLHOS_BATATA[k]
        let du = abs(u - ou)
        if (du > 0.5) du = 1 - du
        const dv = v - ov
        const d2 = du * du * 2.4 + dv * dv
        if (d2 < or * or * 3.0) {
          rMod -= 0.085 * exp(-d2 / (or * or * 0.65))
        }
      }

      const rx = 0.355 * rMod
      const rz = 0.330 * rMod
      const ry = 0.415
      const desvioX = 0.024 * cp + 0.015 * sin(v * PI * 2)
      const x = cos(th) * sp * rx + desvioX
      const y = (0.675 - yBase) + cp * ry
      const z = -sin(th) * sp * rz
      return [x, y, z]
    }, (u, v, p) => {
      let col = mistCor(c.sec, c.prin, suave(0.95, 0.15, v))
      // Frente/barriguinha mais clara e manchas de terra irregulares
      const mancha = sin(u * PI * 6 + v * 5) * cos(u * PI * 4 - v * 7)
      if (mancha > 0.25) col = mistCor(col, c.sec, (mancha - 0.25) * 0.45)
      if (p[2] > 0.12) col = mistCor(col, c.claro, suave(0.12, 0.33, p[2]) * 0.28)
      for (let k = 0; k < OLHOS_BATATA.length; k++) {
        const [ou, ov, or] = OLHOS_BATATA[k]
        let du = abs(u - ou)
        if (du > 0.5) du = 1 - du
        const dv = v - ov
        const d2 = du * du * 2.4 + dv * dv
        if (d2 < or * or * 2.2) {
          const f = exp(-d2 / (or * or * 0.45))
          col = mistCor(col, c.sec, f * 0.72)
        }
      }
      return col
    })
  }

  if (idx === 1) {
    // 1 — CENOURA: corpo afunilado com anéis horizontais reais, ponta arredondada em baixo e ombro cheio/arredondado no topo!
    return construirCorpoSuave(T, 32, 24, (u, v) => {
      const th = u * PI * 2
      // v = 0 topo arredondado (y = 1,10), v = 1 ponta arredondada em baixo (y = 0,24)
      const yAbs = 1.10 - v * 0.86
      // Perfil suave com cúpula cheia no topo (v = 0..0,18), tronco cônico suave (0,18..0,82) e ponta romba redonda (0,82..1)
      let r
      if (v < 0.16) {
        const k = v / 0.16
        r = 0.315 * sin(k * PI * 0.5)
      } else if (v < 0.84) {
        const k = (v - 0.16) / 0.68
        r = 0.315 * (1.0 - 0.24 * k) + 0.018 * sin(k * PI)
      } else {
        const k = (v - 0.84) / 0.16
        r = 0.2394 * cos(k * PI * 0.5)
      }
      // 8 anéis horizontais suaves de cenoura + pequena irregularidade orgânica
      const anelS = sin(v * PI * 9.0)
      const ranhura = (v > 0.14 && v < 0.88) ? -0.012 * (anelS * anelS * anelS * anelS) : 0
      const org = 1.0 + 0.028 * sin(th * 3 + v * 4.5)
      const rf = max(0.0001, (r + ranhura) * org)
      const x = cos(th) * rf
      const z = -sin(th) * rf * 0.96
      return [x, yAbs - yBase, z]
    }, (u, v, p) => {
      let col = mistCor(c.prin, c.claro, suave(0.85, 0.15, v) * 0.32)
      // Escurece sutilmente nos anéis horizontais da cenoura
      const anelS = sin(v * PI * 9.0)
      const fAnel = (v > 0.14 && v < 0.88) ? (anelS * anelS * anelS * anelS) : 0
      col = mistCor(col, c.sec, fAnel * 0.52)
      // Leve tom esverdeado bem junto ao coroamento do topo (onde nasce a rama)
      if (v < 0.09) col = mistCor(col, c.topo, (1 - v / 0.09) * 0.55)
      if (p[2] > 0.08) col = mistCor(col, c.claro, suave(0.08, 0.30, p[2]) * 0.24)
      return col
    })
  }

  if (idx === 2) {
    // 2 — BERINGELA: silhueta pêra curvada suave e brilhante (barriga cheia em baixo, pescoço esguio no alto)
    return construirCorpoSuave(T, 32, 22, (u, v) => {
      const th = u * PI * 2
      const phi = v * PI
      const sp = sin(phi)
      const yAbs = 1.09 - v * 0.83
      // Pescoço mais estreito em cima (v ~ 0,2), barriga gorda em baixo (v ~ 0,68)
      const perfil = (0.19 + 0.195 * suave(0.10, 0.68, v)) * (1.0 - 0.12 * suave(0.76, 0.96, v))
      const r = max(0.0001, perfil * Math.pow(max(0, sp), 0.55))
      // Leve curva orgânica de beringela no pescoço (para trás no topo)
      const curvaZ = -0.045 * (1 - v) * (1 - v)
      const x = cos(th) * r * (1.0 + 0.02 * cos(th * 2))
      const z = -sin(th) * r * 0.98 + curvaZ
      return [x, yAbs - yBase, z]
    }, (_u, v, p) => {
      let col = mistCor(c.sec, c.prin, suave(0.95, 0.18, v) * 0.82 + 0.18)
      // Reflexo sutil ameixa na frente e topo suave onde o cálice assenta
      if (p[2] > 0.08) col = mistCor(col, c.claro, suave(0.08, 0.36, p[2]) * 0.34)
      if (v < 0.12) col = mistCor(col, c.topo, (1 - v / 0.12) * 0.35)
      return col
    })
  }

  // 3 — ABÓBORA: 10 gomos 3D profundos e macios, topo e base levemente reentrantes
  return construirCorpoSuave(T, 40, 22, (u, v) => {
    const phi = v * PI
    const th = u * PI * 2
    const sp = sin(phi), cp = cos(phi)
    // 10 gomos macios (abs(sin(th * 5)) dá lóbulos largos com sulcos nítidos)
    const gomo = abs(sin(th * 5.0))
    const rGomo = 1.0 + 0.095 * (gomo * (1.4 - 0.4 * gomo)) * sp
    // Leve covinha no topo e na base (como uma abóbora real)
    const cova = 0.055 * (1.0 - sp) * (cp > 0 ? 1 : -0.7)
    const rx = 0.405 * rGomo
    const rz = 0.390 * rGomo
    const ry = 0.385
    const x = cos(th) * sp * rx
    const y = (0.66 - yBase) + cp * ry - cova
    const z = -sin(th) * sp * rz
    return [x, y, z]
  }, (u, v, p) => {
    const th = u * PI * 2
    const gomo = abs(sin(th * 5.0))
    let col = mistCor(c.sec, c.prin, 0.25 + 0.75 * gomo)
    col = mistCor(col, c.claro, suave(0.75, 0.15, v) * 0.26 * gomo)
    if (p[2] > 0.14) col = mistCor(col, c.claro, suave(0.14, 0.42, p[2]) * 0.22)
    return col
  })
}

/** Constrói o topo verde característico de cada legume, na origem (0, 0, 0) para oscilar com mola! */
function geoTopoLegume(T, idx, c) {
  const b = new BancoLuta()
  const q0 = criarQuadro(0, 0, 0)

  if (idx === 0) {
    // 0 — Batata: brotinho tenro curvado com 2 folhas orgânicas arqueadas e 1 broto pequeno
    addTuboArcoCor(b, q0, [[0, -0.02, 0], [0.02, 0.07, 0.01], [0.05, 0.15, 0.02]], [0.028, 0.022, 0.014], 7,
      (t) => mistCor(c.topo, c.topoCl, t))
    // Folha principal à direita
    addTuboArcoCor(b, q0,
      [[0.04, 0.13, 0.02], [0.11, 0.18, 0.04], [0.18, 0.16, 0.03], [0.22, 0.11, 0.01]],
      [0.014, 0.052, 0.044, 0.008], 8, (t) => mistCor(c.topo, c.topoCl, t * 0.8))
    // Segunda folha à esquerda
    addTuboArcoCor(b, q0,
      [[0.03, 0.11, 0.01], [-0.04, 0.17, -0.02], [-0.11, 0.18, -0.03], [-0.15, 0.14, -0.02]],
      [0.012, 0.042, 0.036, 0.007], 8, (t) => mistCor(c.topo, c.topoCl, t * 0.9))
    // Brotinho enrolado no centro
    addEsferaArcoCor(b, quadroEm(q0, 0.04, 0.17, 0.02), 0.026, 0.034, 0.024, () => c.topoCl, 7, 5)
  } else if (idx === 1) {
    // 1 — Cenoura: copa cheia e exuberante com roseta + 9 ramos arqueados e folhinhas!
    addEsferaArcoCor(b, quadroEm(q0, 0, -0.01, 0), 0.115, 0.042, 0.115, () => c.topo, 10, 5)
    for (let i = 0; i < 9; i++) {
      const interno = i < 3
      const a = interno ? (i / 3) * PI * 2 + 0.3 : ((i - 3) / 6) * PI * 2 + 0.12
      const alc = interno ? 0.13 : 0.25
      const alt = interno ? 0.34 : 0.27 + (i % 2) * 0.05
      const ca = cos(a), sa = sin(a)
      addTuboArcoCor(b, q0, [
        [sa * 0.03, -0.01, ca * 0.03],
        [sa * alc * 0.45, alt * 0.62, ca * alc * 0.45],
        [sa * alc * 0.88, alt, ca * alc * 0.88],
        [sa * alc * 1.12, alt * 0.82, ca * alc * 1.12],
      ], [0.026, 0.032, 0.028, 0.008], 7, (t) => mistCor(c.topo, c.topoCl, t))
      // Folhinha lateral no ramo para volume frondoso
      addEsferaArcoCor(b,
        quadroEm(q0, sa * alc * 0.80, alt * 0.92, ca * alc * 0.80, a, 0.55, 0),
        0.042, 0.022, 0.072, () => c.topoCl, 7, 5)
    }
  } else if (idx === 2) {
    // 2 — Beringela: cálice verde em estrela de 6 pontas abraçando o pescoço + cabo curvado robusto!
    addEsferaArcoCor(b, quadroEm(q0, 0, 0.01, 0), 0.165, 0.058, 0.165,
      (_u, v) => mistCor(c.topoCl, c.topo, v), 14, 7)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2 + 0.22
      const ca = cos(a), sa = sin(a)
      const comp = 0.23 + (i % 2) * 0.035
      addTuboArcoCor(b, q0, [
        [sa * 0.10, 0.01, ca * 0.10],
        [sa * 0.18, -0.03, ca * 0.18],
        [sa * comp, -0.10, ca * comp],
        [sa * (comp + 0.035), -0.07, ca * (comp + 0.035)],
      ], [0.048, 0.042, 0.024, 0.007], 7, (t) => mistCor(c.topo, c.topoCl, t * 0.7))
    }
    // Cabo grosso orgânico curvando para trás
    addTuboArcoCor(b, q0, [
      [0, 0.02, 0],
      [-0.02, 0.11, -0.02],
      [-0.07, 0.19, -0.05],
      [-0.12, 0.22, -0.07],
    ], [0.058, 0.044, 0.034, 0.026], 9, (t) => mistCor(c.topo, c.topoCl, t * 0.5))
  } else {
    // 3 — Abóbora: talo lenhoso retorcido + gavinha espiral enrolada + folha macia de abóbora!
    addEsferaArcoCor(b, quadroEm(q0, 0, -0.01, 0), 0.125, 0.042, 0.125, () => c.topo, 10, 5)
    addTuboArcoCor(b, q0, [
      [0, -0.01, 0],
      [0.02, 0.08, 0.01],
      [0.05, 0.17, -0.01],
      [0.01, 0.24, -0.04],
      [-0.05, 0.26, -0.03],
    ], [0.082, 0.060, 0.046, 0.038, 0.028], 9, (t) => mistCor(c.topo, c.topoCl, t * 0.65))
    // Gavinha verde em espiral 3D (hélice graciosa ao lado do talo)
    const ptsEsp = []
    for (let k = 0; k <= 14; k++) {
      const u = k / 14
      const ang = u * PI * 4.5
      const r = 0.045 * (1 - u * 0.35)
      ptsEsp.push([0.05 + u * 0.15 + cos(ang) * r, 0.07 + u * 0.11 + sin(ang) * r, 0.04 + sin(ang) * r * 0.6])
    }
    addTuboArcoCor(b, q0, ptsEsp, ptsEsp.map((_, k) => 0.014 - 0.008 * k / 14), 6, () => c.topoCl)
    // Folhinha larga descansando sobre um gomo
    addTuboArcoCor(b, q0, [
      [-0.04, 0.02, 0.02], [-0.14, 0.06, 0.05], [-0.23, 0.03, 0.06], [-0.28, -0.01, 0.05],
    ], [0.018, 0.064, 0.054, 0.010], 8, (t) => mistCor(c.topo, c.topoCl, t * 0.7))
  }

  return b.construirGeo(T)
}

/** Constrói braço orgânico SkinnedMesh (2 ossos: ombro -> cotovelo) + luva esculpida COM polegar (espelhada por lado!). */
function geoBracoSkinned(T, c, lado) {
  // lado = +1 para braço esquerdo (+x), -1 para braço direito (-x); polegar fica sempre para DENTRO (-lado)!
  const b = new BancoPeleLuta()
  const corBraco = (t, g) => {
    const base = mistCor(c.prin, c.sec, 0.25 + 0.20 * (1 - t))
    return mistCor(base, c.claro, max(0, sin(g)) * 0.22)
  }
  const pesoBraco = (t) => {
    const w1 = suave(0.28, 0.72, t)
    return [0, 1 - w1, 1, w1]
  }

  // Tubo contínuo do ombro (0,0,0) passando pelo cotovelo (0,-0.15,0.09) até o punho (0,-0.17,0.31)
  b.addTubo(18, 12, (t) => {
    // Curva quadrática suave passando pelo cotovelo sem dobra brusca
    const u = 1 - t
    const y = 2 * u * t * (-0.17) + t * t * (-0.17)
    const z = 2 * u * t * (0.08) + t * t * (0.31)
    const x = lado * 0.02 * sin(t * PI)
    return { x, y, z }
  }, (t) => {
    const r = 0.078 - 0.014 * sin(t * PI) + 0.008 * t
    return [r, r * 0.96]
  }, corBraco, pesoBraco, { fecharIni: true, fecharFim: true })

  // Punho de tecido enrolado na entrada da luva (osso 1 = antebraço)
  b.addTubo(6, 12, (t) => ({
    x: 0, y: -0.17, z: 0.28 + t * 0.075,
  }), (t) => {
    const r = 0.088 + 0.012 * sin(t * PI)
    return [r, r]
  }, () => c.punho, () => [1, 1], { fecharIni: true, fecharFim: true })

  // Luva arredondada acolchoada (osso 1)
  b.addElipsoide(0, -0.168, 0.425, 0.106, 0.104, 0.118, (_u, v) => mistCor(c.luvaCl, c.luva, v * 0.75), [1, 1], 16, 10)
  // Dobrinha frontal dos nós dos dedos (dá volume de luva real, não bola simples!)
  b.addElipsoide(0, -0.158, 0.495, 0.092, 0.068, 0.056, () => c.luvaCl, [1, 1], 12, 7)
  // Polegar esculpido bem visível do lado interno-superior da luva!
  b.addElipsoide(-lado * 0.088, -0.118, 0.415, 0.048, 0.052, 0.074,
    (_u, v) => mistCor(c.luvaCl, c.luva, v * 0.6), [1, 1], 12, 8, -0.25, lado * 0.35, -lado * 0.28)

  return b.construirGeo(T)
}

/** Constrói perna orgânica SkinnedMesh (2 ossos: quadril -> joelho) + bota arredondada (sola em y = -0,32!). */
function geoPernaSkinned(T, c) {
  const b = new BancoPeleLuta()
  const corPerna = (t, g) => mistCor(c.sec, c.prin, 0.35 + 0.35 * max(0, sin(g)) * (1 - t * 0.3))
  const pesoPerna = (t) => {
    const w1 = suave(0.24, 0.68, t)
    return [0, 1 - w1, 1, w1]
  }

  // Perna contínua do quadril (0,0,0) -> joelho (0,-0.14,0.025) -> tornozelo (0,-0.25,0.01)
  b.addTubo(16, 12, (t) => {
    const z = 0.028 * sin(t * PI) + 0.01 * t
    return { x: 0, y: -0.255 * t, z }
  }, (t) => {
    const r = 0.086 - 0.014 * t
    return [r, r * 0.98]
  }, corPerna, pesoPerna, { fecharIni: true, fecharFim: true })

  // Cano dobrado da botinha (osso 1 = canela/tornozelo)
  b.addTubo(6, 12, (t) => ({
    x: 0, y: -0.215 - t * 0.06, z: 0.012,
  }), (t) => {
    const r = 0.092 + 0.014 * sin(t * PI)
    return [r, r]
  }, () => c.botaCl, () => [1, 1], { fecharIni: true, fecharFim: true })

  // Corpo arredondado da bota (peito do pé + biqueira fofa para +z, sola assente em y = -0,32!)
  b.addElipsoide(0, -0.268, 0.072, 0.096, 0.062, 0.145,
    (_u, v) => mistCor(c.botaCl, c.bota, v * 0.8), [1, 1], 16, 10, 0.06, 0, 0)
  // Biqueira redonda bem marcada na ponta da bota
  b.addElipsoide(0, -0.278, 0.168, 0.086, 0.048, 0.072, () => c.botaCl, [1, 1], 12, 7)
  // Sola grossa arredondada (fundo exatamente em y = -0,320 para nunca flutuar nem atravessar a tábua!)
  b.addElipsoide(0, -0.302, 0.078, 0.098, 0.020, 0.158, () => c.sola, [1, 1], 14, 6)

  return b.construirGeo(T)
}

/** Constrói uma malha SkinnedMesh de 2 ossos com bind estável na origem local. */
function criarMembroSkinned(T, geo, mat, nome, posOsso1) {
  const o0 = new T.Bone()
  o0.name = `${nome}-b0`
  o0.position.set(0, 0, 0)
  const o1 = new T.Bone()
  o1.name = `${nome}-b1`
  o1.position.set(posOsso1[0], posOsso1[1], posOsso1[2])
  o0.add(o1)
  o0.updateMatrixWorld(true)

  const skel = new T.Skeleton([o0, o1])
  const malha = new T.SkinnedMesh(geo, mat)
  malha.name = nome
  malha.castShadow = true
  malha.receiveShadow = true
  malha.frustumCulled = false
  malha.add(o0)
  malha.bind(skel)
  return { malha, o0, o1 }
}

/** Constrói geometrias faciais partilhadas (olhos com brilho, pálpebras, sobrancelhas, 3 bocas, estrelas e sinal). */
function criarGeosFaciais(T) {
  const q0 = criarQuadro(0, 0, 0)

  // 1) Sclera (branco dos dois olhos juntos em 1 chamada!)
  const bOlhoB = new BancoLuta()
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOlhoB, quadroEm(q0, sx * 0.132, 0.045, 0), 0.082, 0.096, 0.056, () => hexLin(0xf5f1e6), 14, 10)
  }
  const geoOlhosB = bOlhoB.construirGeo(T)

  // 2) Pupila escura brilhante + 2 pontos de brilho branco (1 chamada por olho, para poder girar quando tonto!)
  const bPup = new BancoLuta()
  addEsferaArcoCor(bPup, quadroEm(q0, 0, 0, 0.044), 0.044, 0.050, 0.028, () => COR_PUPILA, 12, 8)
  addEsferaArcoCor(bPup, quadroEm(q0, -0.017, 0.020, 0.066), 0.016, 0.017, 0.010, () => COR_BRILHO, 8, 5)
  addEsferaArcoCor(bPup, quadroEm(q0, 0.016, -0.014, 0.067), 0.008, 0.008, 0.006, () => COR_BRILHO, 6, 4)
  const geoPupila = bPup.construirGeo(T)

  // 3) Sobrancelha arredondada orgânica (1 geometria usada na esquerda e direita)
  const bSobr = new BancoLuta()
  addTuboArcoCor(bSobr, q0, [[-0.072, -0.008, 0], [0, 0.014, 0.012], [0.072, -0.006, 0]], [0.018, 0.026, 0.018], 8, () => COR_SOBR)
  const geoSobr = bSobr.construirGeo(T)

  // 4) Boca A — SORRISO ALEGRE (menu, vitória e parado — curva sorridente para cima + interior rosado!)
  const bSor = new BancoLuta()
  addTuboArcoCor(bSor, q0, [
    [-0.105, 0.044, -0.004], [-0.055, 0.002, 0.012], [0, -0.014, 0.018], [0.055, 0.002, 0.012], [0.105, 0.044, -0.004],
  ], [0.016, 0.022, 0.024, 0.022, 0.016], 8, () => COR_BOCA_ESC)
  // Interior rosado suave do sorriso aberto + bordinha de dente claro em cima
  addEsferaArcoCor(bSor, quadroEm(q0, 0, 0.012, 0.006), 0.072, 0.032, 0.016, () => COR_LINGUA, 10, 6)
  addTuboArcoCor(bSor, q0, [[-0.068, 0.036, 0.010], [0, 0.028, 0.018], [0.068, 0.036, 0.010]], 0.014, 6, () => COR_DENTE)
  const geoBocaSorriso = bSor.construirGeo(T)

  // 5) Boca B — DETERMINADA (luta / foco / ataque — sorriso firme e confiante, NUNCA triste!)
  const bFoco = new BancoLuta()
  addTuboArcoCor(bFoco, q0, [
    [-0.095, 0.016, 0], [-0.032, 0.002, 0.014], [0.035, 0.006, 0.014], [0.098, 0.034, 0],
  ], [0.016, 0.021, 0.021, 0.017], 8, () => COR_BOCA_ESC)
  addTuboArcoCor(bFoco, q0, [[-0.068, 0.016, 0.010], [0.012, 0.012, 0.018], [0.074, 0.028, 0.010]], 0.013, 6, () => COR_DENTE)
  const geoBocaFoco = bFoco.construirGeo(T)

  // 6) Boca C — CARETA / TONTO (boca redonda/ondulada cómica ao levar golpe ou ficar tonto!)
  const bCar = new BancoLuta()
  const ptsCar = []
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * PI * 2
    ptsCar.push([cos(a) * 0.062, sin(a) * 0.048, 0.012 + cos(a * 2) * 0.005])
  }
  addTuboArcoCor(bCar, q0, ptsCar, 0.018, 7, () => COR_BOCA_ESC, { fecharIni: false, fecharFim: false })
  addEsferaArcoCor(bCar, quadroEm(q0, 0, -0.004, 0.004), 0.052, 0.038, 0.014, () => COR_LINGUA, 10, 6)
  const geoBocaCareta = bCar.construirGeo(T)

  // 7) Três estrelinhas de 5 pontas cómicas que giram acima da cabeça em 'tonto' e 'cai'
  const bEst = new BancoLuta()
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2
    const cx = sin(a) * 0.35, cz = cos(a) * 0.35
    addEsferaArcoCor(bEst, quadroEm(q0, cx, 0, cz), 0.048, 0.048, 0.028, () => COR_ESTRELA_CL, 8, 5)
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * PI * 2
      addTuboArcoCor(bEst, quadroEm(q0, cx, 0, cz), [[0, 0, 0], [cos(pa) * 0.088, sin(pa) * 0.088, 0]], [0.026, 0.006], 5, () => COR_ESTRELA)
    }
  }
  const geoEstrelas = bEst.construirGeo(T)

  // 8) Anel suave no chão para o sinal de ajuda da raposa
  const bSinal = new BancoLuta()
  const ptsS = []
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * PI * 2
    ptsS.push([sin(a) * 0.68, 0.028, cos(a) * 0.68])
  }
  addTuboArcoCor(bSinal, q0, ptsS, 0.032, 6, () => COR_ESTRELA, { fecharIni: false, fecharFim: false })
  const geoSinal = bSinal.construirGeo(T)

  return { geoOlhosB, geoPupila, geoSobr, geoBocaSorriso, geoBocaFoco, geoBocaCareta, geoEstrelas, geoSinal }
}

/** Constrói par de pálpebras curvas com a cor do legume (1 chamada para ambos os olhos). */
function criarGeoPalpebras(T, c) {
  const b = new BancoLuta()
  const q0 = criarQuadro(0, 0, 0)
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(b, quadroEm(q0, sx * 0.132, 0.028, 0.008), 0.090, 0.098, 0.066,
      (_u, v) => mistCor(c.prin, c.sec, v * 0.5), 12, 8)
  }
  return b.construirGeo(T)
}

/** Constrói geometrias cacheadas dos 4 lutadores originais e devolve lutador(tipo 0..3). */
export function prepararLutador(T, mL) {
  const cache = [null, null, null, null]
  const fac = criarGeosFaciais(T)

  // Dimensões ajustadas por silhueta de cada legume (faceZ acima da crista frontal sem penetração!)
  const METRICAS = [
    { faceY: 0.76, faceZ: 0.342, ombroX: 0.34, ombroY: 0.72, topoY: 1.07, estY: 1.40 }, // 0 batata
    { faceY: 0.79, faceZ: 0.294, ombroX: 0.29, ombroY: 0.75, topoY: 1.09, estY: 1.54 }, // 1 cenoura
    { faceY: 0.78, faceZ: 0.318, ombroX: 0.31, ombroY: 0.72, topoY: 1.08, estY: 1.46 }, // 2 beringela
    { faceY: 0.73, faceZ: 0.428, ombroX: 0.42, ombroY: 0.70, topoY: 1.02, estY: 1.42 }, // 3 abóbora
  ]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const c = CORES_LEG[idx]
    cache[idx] = {
      geoCorpo: geoCorpoLegume(T, idx, c),
      geoTopo: geoTopoLegume(T, idx, c),
      geoBracoE: geoBracoSkinned(T, c, 1),
      geoBracoD: geoBracoSkinned(T, c, -1),
      geoPerna: geoPernaSkinned(T, c),
      geoAnca: construirCorpoSuave(T, 20, 10, (u, v) => {
        const a = u * PI * 2, p = v * PI, r = max(0.0001, sin(p))
        return [cos(a) * r * (idx === 1 ? 0.2 : 0.245), cos(p) * 0.125, -sin(a) * r * 0.15]
      }, () => c.prin),
      geoPalp: criarGeoPalpebras(T, c),
      matCorpo: mL.legumes ? mL.legumes[idx] : (idx === 2 ? mL.legumeLiso : mL.legume),
      ...METRICAS[idx],
    }
    return cache[idx]
  }

  return function criarLutador(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 4) + 4) % 4
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `luta-lutador-${idx}`

    const raiz = new T.Group()
    const tronco = new T.Group()

    // Corpo visual isolado com pivô na cintura (y = 0,28) para achatar e esticar SEM deformar a cara!
    const corpoVisual = new T.Group()
    corpoVisual.position.set(0, 0.28, 0)
    corpoVisual.add(malhaPeca(T, g.geoCorpo, g.matCorpo, 'lut-corpo'))
    tronco.add(corpoVisual)

    // Folhas / talo / cálice com pivô próprio no topo (balança com mola atrasada!)
    const topoPivo = new T.Group()
    topoPivo.position.set(0, g.topoY, 0)
    topoPivo.add(malhaPeca(T, g.geoTopo, mL.folha, 'lut-topo'))
    tronco.add(topoPivo)

    // Cara expressiva (irmã de corpoVisual: NUNCA distorce com squash/stretch!)
    const cara = new T.Group()
    cara.position.set(0, g.faceY, g.faceZ)
    const olhosBrancos = malhaPeca(T, fac.geoOlhosB, mL.olhoBranco, 'lut-olhos-b', false)
    cara.add(olhosBrancos)

    // Pupilas independentes (brilho branco vivo + rodam em órbita quando tonto!)
    const pupE = malhaPeca(T, fac.geoPupila, mL.olhoEscuro, 'lut-pup-e', false)
    pupE.position.set(0.132, 0.045, 0)
    const pupD = malhaPeca(T, fac.geoPupila, mL.olhoEscuro, 'lut-pup-d', false)
    pupD.position.set(-0.132, 0.045, 0)
    cara.add(pupE, pupD)

    // Pálpebras que pestanejam e semicerram (pivô acima dos olhos para descer naturalmente!)
    const palpPivo = new T.Group()
    palpPivo.position.set(0, 0.125, 0.012)
    const malhaPalp = malhaPeca(T, g.geoPalp, g.matCorpo, 'lut-palpebras', false)
    malhaPalp.position.set(0, -0.095, 0)
    palpPivo.add(malhaPalp)
    cara.add(palpPivo)

    // Sobrancelhas articuladas
    const sobrE = malhaPeca(T, fac.geoSobr, mL.boca, 'lut-sobr-e', false)
    sobrE.position.set(0.132, 0.162, 0.036)
    const sobrD = malhaPeca(T, fac.geoSobr, mL.boca, 'lut-sobr-d', false)
    sobrD.position.set(-0.132, 0.162, 0.036)
    cara.add(sobrE, sobrD)

    // Três bocas esculpidas (só 1 visível por vez = 1 chamada de desenho!)
    const bocaPivo = new T.Group()
    bocaPivo.position.set(0, -0.102, 0.022)
    const bocaSorriso = malhaPeca(T, fac.geoBocaSorriso, mL.boca, 'lut-boca-sorriso', false)
    const bocaFoco = malhaPeca(T, fac.geoBocaFoco, mL.boca, 'lut-boca-foco', false)
    const bocaCareta = malhaPeca(T, fac.geoBocaCareta, mL.boca, 'lut-boca-careta', false)
    bocaFoco.visible = false
    bocaCareta.visible = false
    bocaPivo.add(bocaSorriso, bocaFoco, bocaCareta)
    cara.add(bocaPivo)
    tronco.add(cara)

    // Estrelinhas cómicas de tontura
    const estrelas = malhaPeca(T, fac.geoEstrelas, mL.estrela, 'lut-estrelas', false)
    estrelas.position.set(0, g.estY, 0)
    estrelas.visible = false
    tronco.add(estrelas)

    // Braço esquerdo (+x) e braço direito (-x) em SkinnedMesh 2 ossos (cotovelo dobra sem quebra!)
    const bracoE = criarMembroSkinned(T, g.geoBracoE, g.matCorpo, 'lut-braco-e', [0, -0.15, 0.09])
    bracoE.malha.position.set(g.ombroX, g.ombroY, 0.02)
    const bracoD = criarMembroSkinned(T, g.geoBracoD, g.matCorpo, 'lut-braco-d', [0, -0.15, 0.09])
    bracoD.malha.position.set(-g.ombroX, g.ombroY, 0.02)
    tronco.add(bracoE.malha, bracoD.malha)

    // Encaixe de arma na mão direita: espelha a postura do braço direito e fica visível mesmo se semBraco === 'D'
    const pivoArmaOmbro = new T.Group()
    pivoArmaOmbro.position.set(-g.ombroX, g.ombroY, 0.02)
    const pivoArmaCotovelo = new T.Group()
    pivoArmaCotovelo.position.set(0, -0.15, 0.09)
    const maoArma = new T.Object3D()
    maoArma.name = 'lut-mao-arma'
    maoArma.position.set(0, -0.02, 0.34)
    pivoArmaCotovelo.add(maoArma)
    pivoArmaOmbro.add(pivoArmaCotovelo)
    tronco.add(pivoArmaOmbro)

    // Pernas esquerda (+x) e direita (-x) em SkinnedMesh 2 ossos (joelho dobra suave; sola toca y = 0!)
    const pernaE = criarMembroSkinned(T, g.geoPerna, g.matCorpo, 'lut-perna-e', [0, -0.14, 0.025])
    const vaoPerna = tipo === 1 ? 0.118 : 0.155 // a cenoura afunila: pernas mais juntas
    pernaE.malha.position.set(vaoPerna, 0.32, 0)
    const pernaD = criarMembroSkinned(T, g.geoPerna, g.matCorpo, 'lut-perna-d', [0, -0.14, 0.025])
    pernaD.malha.position.set(-vaoPerna, 0.32, 0)

    // Anca presa ao corpo: tapa o vão entre o tronco e as coxas quando ele sobe ou inclina
    const anca = new T.Mesh(g.geoAnca, g.matCorpo)
    anca.name = 'lut-anca'
    anca.castShadow = anca.receiveShadow = true
    anca.position.y = 0.285
    tronco.add(anca)

    raiz.add(tronco, pernaE.malha, pernaD.malha)
    grupo.add(raiz)

    const matSinal = mL.estrela.clone()
    matSinal.transparent = true
    matSinal.opacity = 0.80
    const sinal = malhaPeca(T, fac.geoSinal, matSinal, 'lut-sinal', false)
    sinal.visible = false
    grupo.add(sinal)

    // Estado interno pré-alocado para molas, passos sem deslizar e pestanejar (ZERO alocações em atualizar!)
    let ultX = 0
    let temUltX = false
    let fasePasso = 0
    let molaGiroY = 0, velGiroY = 0
    let molaInclX = 0, velInclX = 0
    let molaTopoX = 0, velTopoX = 0
    let molaTopoZ = 0, velTopoZ = 0
    let ultTroncoY = 0
    let velXSuave = 0

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.05) : 0
      const pose = estado?.pose ?? 'parado'
      const u = lim(Number.isFinite(estado?.t) ? estado.t : 0)
      const vira = estado?.vira === -1 ? -1 : 1
      const semBraco = estado?.semBraco ?? null
      const semPerna = estado?.semPerna ?? null
      const humor = estado?.humor
      const faseAtaque = estado?.faseAtaque ?? null
      const impacto = lim(Number.isFinite(estado?.impacto) ? estado.impacto : 0)
      const estica = lim(Number.isFinite(estado?.estica) ? estado.estica : 0)
      const preview = Boolean(estado?.preview)

      // Mede deslocamento real em x para os passos acompanharem o chão sem escorregar
      const posX = Number.isFinite(estado?.x) ? estado.x : grupo.position.x
      let dxReal = 0
      if (temUltX && d > 0) {
        const diff = posX - ultX
        if (abs(diff) < 1.5) dxReal = diff
      }
      ultX = posX
      temUltX = true
      const vInst = d > 0 ? dxReal / d : 0
      velXSuave += (vInst - velXSuave) * (d > 0 ? (1 - exp(-d * 14)) : 1)

      if (pose === 'anda') {
        const av = abs(dxReal) > 0.0005 ? (abs(dxReal) / 0.34) * PI : d * 9.0
        fasePasso += av
      } else {
        // Suavemente traz os pés de volta à base ao parar
        const rest = sin(fasePasso)
        if (d > 0 && abs(rest) > 0.01) fasePasso += (rest > 0 ? -1 : 1) * min(abs(rest), d * 6.0)
      }

      // Roda ~32 graus para a câmera (+z) sem alterar física, deixando a cara sempre legível
      raiz.position.set(0, 0, 0)
      raiz.rotation.y = preview ? sin(tt * 0.9) * 0.24 : vira * (PI * 0.5 - 0.56)

      bracoE.malha.visible = semBraco !== 'E'
      bracoD.malha.visible = semBraco !== 'D'
      pernaE.malha.visible = semPerna !== 'E'
      pernaD.malha.visible = semPerna !== 'D'

      // Alvos da pose base (guarda esportiva com cotovelos dobrados e peso real)
      let troncoY = 0
      let troncoZ = 0
      let alvoGiroY = 0
      let alvoInclX = 0
      let troncoRollZ = 0

      let bEX = -0.35, bEY = 0.14, bEZ = 0.22, cEX = -0.58
      let bDX = -0.40, bDY = -0.14, bDZ = -0.22, cDX = -0.62
      let bEOffZ = 0.02, bDOffZ = 0.02
      let pEX = 0, pDX = 0, jEX = 0.06, jDX = 0.06
      let pEPosY = 0.32, pDPosY = 0.32
      estrelas.visible = false

      if (pose === 'anda') {
        const s = sin(fasePasso)
        const cP = cos(fasePasso)
        troncoY = abs(s) * 0.055
        alvoInclX = 0.09
        troncoRollZ = cP * 0.065
        alvoGiroY = -s * 0.14
        // Perna de apoio fica reta com sola em y = 0; perna em balanço dobra o joelho para erguer a bota!
        const levE = max(0, s)
        const levD = max(0, -s)
        pEX = -s * 0.52
        pDX = s * 0.52
        jEX = 0.04 + levE * 0.82
        jDX = 0.04 + levD * 0.82
        pEPosY = 0.32 + levE * 0.028
        pDPosY = 0.32 + levD * 0.028
        // Braços acompanham o passo em contraposição
        bEX = -0.32 + s * 0.45
        bDX = -0.32 - s * 0.45
        cEX = -0.55 - levD * 0.22
        cDX = -0.55 - levE * 0.22
      } else if (pose === 'soco1') {
        // Soco 1 (direto frontal com braço D): antecipação puxando ombro para trás -> explosão rotativa!
        const av = faseAtaque === 'aviso' ? -0.45 : (faseAtaque === 'golpe' ? 1.0 : max(0, 1.0 - (u - 0.55) * 2.2))
        alvoGiroY = av * 0.52
        alvoInclX = av * 0.16
        troncoZ = max(-0.08, av * 0.12)
        troncoY = av < 0 ? -0.045 : av * 0.025
        bDOffZ = 0.02 + max(-0.14, av * 0.34)
        bDX = -0.42 - av * 0.62
        bDY = av * 0.22
        cDX = av < 0 ? -1.18 : -0.62 * (1 - av * 0.82)
        // Braço de guarda contrabalança atrás
        bEX = -0.25 + av * 0.35
        cEX = -0.82
        // Base firme: perna da frente apoia sem deslizar
        pDX = -0.18 * max(0, av)
        pEX = 0.20 * max(0, av)
        jDX = 0.16 * max(0, av)
      } else if (pose === 'soco2') {
        // Soco 2 (gancho esquerdo amplo com braço E): gira o corpo inteiro no impacto!
        const av = faseAtaque === 'aviso' ? -0.48 : (faseAtaque === 'golpe' ? 1.0 : max(0, 1.0 - (u - 0.55) * 2.2))
        alvoGiroY = -av * 0.58
        alvoInclX = av * 0.18
        troncoZ = max(-0.09, av * 0.14)
        troncoY = av < 0 ? -0.05 : av * 0.03
        bEOffZ = 0.02 + max(-0.14, av * 0.36)
        bEX = -0.46 - av * 0.68
        bEY = -av * 0.45
        bEZ = 0.22 + av * 0.35
        cEX = av < 0 ? -1.15 : -0.74
        bDX = -0.22 + av * 0.32
        cDX = -0.85
        pEX = -0.20 * max(0, av)
        pDX = 0.22 * max(0, av)
        jEX = 0.18 * max(0, av)
      } else if (pose === 'soco3') {
        // Soco 3 (golpe forte de dois punhos): agacha bem no aviso e projeta o corpo inteiro!
        const av = faseAtaque === 'aviso' ? -0.55 : (faseAtaque === 'golpe' ? 1.0 : max(0, 1.0 - (u - 0.55) * 2.1))
        alvoInclX = av * 0.28
        alvoGiroY = sin(u * PI) * 0.20
        troncoZ = max(-0.12, av * 0.22)
        troncoY = av < 0 ? -0.085 : av * 0.05
        bDOffZ = 0.02 + max(-0.18, av * 0.40)
        bEOffZ = 0.02 + max(-0.18, av * 0.38)
        bDX = -0.35 - av * 0.85
        bEX = -0.35 - av * 0.82
        cDX = av < 0 ? -1.25 : -0.18
        cEX = av < 0 ? -1.25 : -0.22
        pEX = 0.24 * max(0, av)
        pDX = -0.24 * max(0, av)
        jEX = av < 0 ? 0.34 : 0.12
        jDX = av < 0 ? 0.34 : 0.18
      } else if (pose === 'defende') {
        troncoY = -0.065
        alvoInclX = 0.08
        bEOffZ = 0.14; bDOffZ = 0.14
        bEX = -0.82; bEY = -0.32; bEZ = -0.22; cEX = -1.05
        bDX = -0.82; bDY = 0.32; bDZ = 0.22; cDX = -1.05
        jEX = 0.26; jDX = 0.26
        pEX = -0.14; pDX = -0.14
      } else if (pose === 'apara') {
        const s = sin(u * PI)
        troncoY = 0.04 * s
        alvoInclX = -0.16 * s
        bEOffZ = 0.18; bDOffZ = 0.18
        bEX = -1.15; bEY = 0.42; bEZ = 0.42; cEX = -0.45
        bDX = -1.15; bDY = -0.42; bDZ = -0.42; cDX = -0.45
      } else if (pose === 'tonto') {
        troncoRollZ = sin(tt * 5.8) * 0.20
        alvoInclX = -0.08 + cos(tt * 4.4) * 0.08
        alvoGiroY = sin(tt * 3.4) * 0.16
        bEX = 0.10; bEZ = 0.55; cEX = -0.35
        bDX = 0.10; bDZ = -0.55; cDX = -0.35
        estrelas.visible = true
        estrelas.rotation.y = tt * 3.2
      } else if (pose === 'cai') {
        // Sentado cómico em cima da tábua (nunca atravessa y = 0!)
        troncoY = -0.16
        alvoInclX = -0.18
        troncoRollZ = sin(tt * 3.0) * 0.06
        pEPosY = 0.16; pDPosY = 0.16
        pEX = -1.32; pDX = -1.32
        jEX = 0.14; jDX = 0.14
        bEX = 0.25; bEZ = 0.65; cEX = -0.25
        bDX = 0.25; bDZ = -0.65; cDX = -0.25
        estrelas.visible = true
        estrelas.rotation.y = tt * 2.8
      } else if (pose === 'ganha') {
        const sP = abs(sin(tt * 5.2))
        const pulo = sP * 0.22
        raiz.position.y = pulo
        alvoInclX = -0.08 * sP
        bEX = -2.35; bEZ = 0.36; cEX = -0.25
        bDX = -2.35; bDZ = -0.36; cDX = -0.25
        jEX = (1 - sP) * 0.22; jDX = (1 - sP) * 0.22
        pEX = -(1 - sP) * 0.12; pDX = -(1 - sP) * 0.12
      } else {
        // Parado (ou preview no menu): respiração leve e guarda alegre
        const resp = sin(tt * 2.9)
        troncoY = resp * 0.028
        if (preview) {
          bEX = -0.22 + resp * 0.08; bEZ = 0.32 + resp * 0.10; cEX = -0.52
          bDX = -0.26 - resp * 0.08; bDZ = -0.32 - resp * 0.10; cDX = -0.56
        } else {
          bEX = -0.42 + resp * 0.07; cEX = -0.68
          bDX = -0.46 - resp * 0.07; cDX = -0.72
        }
      }

      // Aplica molas amortecidas de 2ª ordem ao giro/inclinação do tronco e ao topo (folhas/talo com atraso!)
      if (d > 0) {
        velGiroY += ((alvoGiroY - molaGiroY) * 185 - velGiroY * 18) * d
        molaGiroY += velGiroY * d
        velInclX += ((alvoInclX - molaInclX) * 165 - velInclX * 17) * d
        molaInclX += velInclX * d

        const acelY = (troncoY - ultTroncoY) / d
        const alvoTX = lim(-molaInclX * 0.7 - acelY * 0.08 - impacto * 0.38, -0.55, 0.55)
        const alvoTZ = lim(-troncoRollZ * 0.8 + velXSuave * 0.07 * vira, -0.55, 0.55)
        velTopoX += ((alvoTX - molaTopoX) * 72 - velTopoX * 7.2) * d
        molaTopoX += velTopoX * d
        velTopoZ += ((alvoTZ - molaTopoZ) * 72 - velTopoZ * 7.2) * d
        molaTopoZ += velTopoZ * d
      } else {
        molaGiroY = alvoGiroY
        molaInclX = alvoInclX
        molaTopoX = 0
        molaTopoZ = 0
      }
      ultTroncoY = troncoY

      // Aplica transformações do tronco
      tronco.position.set(0, troncoY, troncoZ)
      tronco.rotation.set(molaInclX - impacto * 0.18, molaGiroY, troncoRollZ)

      // Achatar e esticar SOMENTE em corpoVisual (preserva volume e NÃO deforma a cara!)
      const respEsc = pose === 'parado' ? sin(tt * 2.9) * 0.025 : 0
      const sxE = 1 + impacto * 0.24 - estica * 0.11 - respEsc * 0.5
      const syE = 1 - impacto * 0.22 + estica * 0.15 + respEsc
      const szE = 1 + impacto * 0.18 + estica * 0.12 - respEsc * 0.5
      corpoVisual.scale.set(sxE, syE, szE)

      // Cara e topo acompanham a superfície do corpo squashed SEM herdar a escala!
      cara.position.set(0, 0.28 + (g.faceY - 0.28) * syE, g.faceZ * szE)
      topoPivo.position.set(0, 0.28 + (g.topoY - 0.28) * syE, 0)
      topoPivo.rotation.set(
        molaTopoX + sin(tt * 2.6 + idx) * 0.045,
        0,
        molaTopoZ + cos(tt * 2.1 + idx) * 0.045,
      )

      // Aplica postura suave nos ossos dos braços e pernas (zero quebras de cotovelo/joelho!)
      bracoE.malha.position.set(g.ombroX * sxE, 0.28 + (g.ombroY - 0.28) * syE, bEOffZ)
      bracoE.o0.rotation.set(bEX, bEY, bEZ)
      bracoE.o1.rotation.set(cEX, 0, 0)

      bracoD.malha.position.set(-g.ombroX * sxE, 0.28 + (g.ombroY - 0.28) * syE, bDOffZ)
      bracoD.o0.rotation.set(bDX, bDY, bDZ)
      bracoD.o1.rotation.set(cDX, 0, 0)

      pivoArmaOmbro.position.copy(bracoD.malha.position)
      pivoArmaOmbro.rotation.copy(bracoD.o0.rotation)
      pivoArmaCotovelo.rotation.copy(bracoD.o1.rotation)

      pernaE.malha.position.set(vaoPerna, pEPosY, 0)
      pernaE.o0.rotation.set(pEX, 0, 0)
      pernaE.o1.rotation.set(jEX, 0, 0)

      pernaD.malha.position.set(-vaoPerna, pDPosY, 0)
      pernaD.o0.rotation.set(pDX, 0, 0)
      pernaD.o1.rotation.set(jDX, 0, 0)

      // === EXPRESSÃO FACIAL COMPLETA ===
      const ehLutaAtiva = pose === 'soco1' || pose === 'soco2' || pose === 'soco3' || pose === 'defende' || pose === 'apara'
      const ehTonto = pose === 'tonto' || pose === 'cai' || humor === 'tonto'
      const ehCareta = !ehTonto && (impacto > 0.14 || humor === 'surpreso')
      const ehVitoria = pose === 'ganha' || humor === 'vitoria'
      const ehFoco = !ehTonto && !ehCareta && !ehVitoria && !preview && (ehLutaAtiva || humor === 'foco')
      const ehSorriso = !ehTonto && !ehCareta && !ehFoco

      // 1) Bocas: sorriso alegre no menu/vitória/parado, foco determinado na luta, careta no golpe/tonto!
      bocaSorriso.visible = ehSorriso
      bocaFoco.visible = ehFoco
      bocaCareta.visible = ehTonto || ehCareta
      const escBoca = ehCareta ? 1.15 : (ehVitoria ? 1.12 : 1.0)
      bocaPivo.scale.set(escBoca, escBoca, 1)

      // 2) Sobrancelhas expressivas (+Z em sobrE (+x) baixa o centro -> \ / determinado; negativo -> / \ tonto/surpreso)
      const inclSobr = ehFoco ? 0.28 : (ehTonto || ehCareta ? -0.26 : (ehVitoria ? -0.10 : 0.04))
      const altSobr = ehCareta ? 0.192 : (ehFoco ? 0.150 : 0.168)
      sobrE.position.set(0.132, altSobr, 0.036)
      sobrD.position.set(-0.132, altSobr, 0.036)
      sobrE.rotation.z = inclSobr
      sobrD.rotation.z = -inclSobr

      // 3) Pestanejar determinístico suave (~a cada 3,4 s, duração ~0,15 s) + pálpebra expressiva
      const cicPisca = (tt + idx * 1.17) % 3.45
      const pisca = cicPisca < 0.15 ? sin((cicPisca / 0.15) * PI) : 0
      const fechaBase = ehTonto ? 0.42 : (ehFoco ? 0.22 : (ehCareta ? 0.0 : 0.08))
      const fecha = lim(max(fechaBase, pisca), 0, 1)
      palpPivo.scale.set(1, 0.12 + fecha * 0.92, 1)
      palpPivo.visible = fecha > 0.05

      // 4) Pupilas: olham no foco, giram em órbita quando tonto, encolhem levemente no susto!
      if (ehTonto) {
        const angO = tt * 7.2
        pupE.position.set(0.132 + cos(angO) * 0.028, 0.045 + sin(angO) * 0.032, 0.004)
        pupD.position.set(-0.132 - cos(angO) * 0.028, 0.045 - sin(angO) * 0.032, 0.004)
        pupE.scale.setScalar(0.92)
        pupD.scale.setScalar(0.92)
      } else {
        const olhaX = preview ? sin(tt * 0.9) * 0.014 : 0.012
        const escP = ehCareta ? 0.78 : (ehVitoria ? 1.08 : 1.0)
        pupE.position.set(0.132 + olhaX, 0.045, 0)
        pupD.position.set(-0.132 + olhaX, 0.045, 0)
        pupE.scale.setScalar(escP)
        pupD.scale.setScalar(escP)
      }

      // 5) Sinal discreto de ajuda da raposa (sem piscar rápido)
      const avSinal = lim(Number.isFinite(estado?.sinalAviso) ? estado.sinalAviso : 0)
      sinal.visible = avSinal > 0.02
      if (sinal.visible) {
        const s = 1.0 + sin(tt * 3.0) * 0.05
        sinal.scale.set(s, 1, s)
        matSinal.opacity = 0.35 + avSinal * 0.45
        matSinal.emissiveIntensity = (0.35 + avSinal * 0.45) * mL.brilho
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, maoArma }
  }
}

/** Adiciona face de corte orgânica com polpa clara do legume (cómico, ZERO sangue!). */
function addCortePolpa(banco, q, zCorte, yCentro, rx, ry, c) {
  const seg = 16
  const pos = [], uv = [], cor = [], idx = []
  // 3 anéis concêntricos virados para -z (centro polpa -> anel interno -> casca externa)
  const aneis = [
    [0, 0, c.polpa],
    [rx * 0.56, ry * 0.56, c.polpaAnel],
    [rx * 0.88, ry * 0.88, c.polpa],
    [rx, ry, c.prin],
  ]
  const pC = q(0, yCentro, zCorte - 0.006)
  pos.push(pC[0], pC[1], pC[2]); uv.push(0.5, 0.5); cor.push(c.polpa[0], c.polpa[1], c.polpa[2])

  for (let a = 1; a < aneis.length; a++) {
    const [arx, ary, acol] = aneis[a]
    const dz = a === 3 ? 0.004 : -0.004
    for (let i = 0; i <= seg; i++) {
      const g = (i / seg) * PI * 2
      const p = q(cos(g) * arx, yCentro + sin(g) * ary, zCorte + dz)
      pos.push(p[0], p[1], p[2])
      uv.push(0.5 + cos(g) * 0.5, 0.5 + sin(g) * 0.5)
      cor.push(acol[0], acol[1], acol[2])
    }
  }
  const passo = seg + 1
  // Centro -> anel 1 (normal apontando para -z!)
  for (let i = 0; i < seg; i++) idx.push(0, 1 + i + 1, 1 + i)
  // Anéis 1 -> 2 -> 3
  for (let a = 0; a < 2; a++) {
    const r0 = 1 + a * passo
    const r1 = 1 + (a + 1) * passo
    for (let i = 0; i < seg; i++) {
      idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
    }
  }
  banco.anexar(pos, uv, cor, idx)
}

/** Constrói membro solto suave (braço com luva+polegar ou perna com bota) e polpa clara no corte! */
export function prepararMembro(T, mL) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = new Map()

  function montar(idx, parte) {
    const chave = `${idx}-${parte}`
    if (cache.has(chave)) return cache.get(chave)
    const c = CORES_LEG[idx]
    const b = new BancoLuta()
    if (parte === 'perna') {
      // Perna solta com bota arredondada (+z) e corte de polpa clara (-z), assente em y = 0!
      addTuboArcoCor(b, q0, [[0, 0.11, -0.18], [0, 0.115, 0.0], [0, 0.11, 0.15]], [0.088, 0.082, 0.076], 12,
        (t) => mistCor(c.prin, c.sec, t * 0.45), { fecharIni: false, fecharFim: true })
      addCortePolpa(b, q0, -0.18, 0.11, 0.088, 0.088, c)
      addTuboArcoCor(b, q0, [[0, 0.11, 0.13], [0, 0.11, 0.19]], [0.092, 0.096], 10, () => c.botaCl)
      addEsferaArcoCor(b, quadroEm(q0, 0, 0.105, 0.27), 0.095, 0.085, 0.125, () => c.bota, 12, 8)
      addEsferaArcoCor(b, quadroEm(q0, 0, 0.10, 0.35), 0.082, 0.068, 0.065, () => c.botaCl, 10, 6)
    } else {
      // Braço solto com luva+polegar (+z) e corte de polpa clara (-z), assente em y = 0!
      addTuboArcoCor(b, q0, [[0, 0.105, -0.20], [0.015, 0.115, -0.02], [0, 0.105, 0.14]], [0.082, 0.074, 0.078], 12,
        (t) => mistCor(c.prin, c.claro, t * 0.25), { fecharIni: false, fecharFim: true })
      addCortePolpa(b, q0, -0.20, 0.105, 0.082, 0.082, c)
      addTuboArcoCor(b, q0, [[0, 0.105, 0.12], [0, 0.105, 0.18]], [0.086, 0.090], 10, () => c.punho)
      addEsferaArcoCor(b, quadroEm(q0, 0, 0.108, 0.26), 0.102, 0.098, 0.112,
        (_u, v) => mistCor(c.luvaCl, c.luva, v * 0.7), 14, 9)
      addEsferaArcoCor(b, quadroEm(q0, 0.082, 0.145, 0.25, 0.3, -0.2, 0), 0.044, 0.046, 0.068, () => c.luvaCl, 10, 6)
    }
    const res = {
      geo: b.construirGeo(T),
      mat: mL.legumes ? mL.legumes[idx] : (idx === 2 ? mL.legumeLiso : mL.legume),
    }
    cache.set(chave, res)
    return res
  }

  return function criarMembro(tipo = 0, parte = 'braco') {
    const idx = ((Math.round(Number(tipo) || 0) % 4) + 4) % 4
    const p = parte === 'perna' ? 'perna' : 'braco'
    const g = montar(idx, p)
    const grupo = new T.Group()
    grupo.name = `luta-membro-${idx}-${p}`

    const malha = malhaPeca(T, g.geo, g.mat, 'membro-peca')
    grupo.add(malha)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const noChao = estado?.noChao ?? true
      if (noChao) {
        malha.rotation.set(0, tt * 1.1, 0)
        malha.position.y = abs(sin(tt * 2.6)) * 0.035
      } else {
        malha.rotation.set(0, 0, tt * 7.0)
        malha.position.y = 0
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
