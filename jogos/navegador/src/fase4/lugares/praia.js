// Enseada da Lua e extras de fora:
// 3 conchas grandes de pedra e nácar (CONCHAS) com água que sobe com jogo.conchas[i] e pérola acesa quando cheia,
// 6 rochas do areal (ROCHAS) enterradas com cracas, pá de madeira na areia (PA),
// 8 cata-ventos de papel (CATAVENTOS) e 5 argolas finas de luz de voo (ARGOLAS).
import { CONCHAS, ROCHAS, PA, CATAVENTOS, ARGOLAS, areal } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  BancoCor, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  criarMatNacar, criarMatPedraTemplo, criarMatPerola, criarMatMadeiraCor,
  criarMatPanoCor, criarMatFerro, criarMatCeramica, brilhoVivo,
} from './base4.js'

const { sin, cos, max, min, PI } = Math

const COR_NACAR_A = hexLin(0xf0e4dc)
const COR_NACAR_B = hexLin(0xd2c4d6)
const COR_NACAR_C = hexLin(0xb8d4d8)
const COR_CONCHA_EXT = hexLin(0x8e867c)
const COR_ROCHA_SECA = hexLin(0x7c766c)
const COR_ROCHA_MOLH = hexLin(0x4a4c4e)
const COR_ROCHA_MUSGO = hexLin(0x526846)
const COR_CRACA = hexLin(0xd6cfc0)
const COR_CRACA_MIOLO = hexLin(0x504c46)
const COR_PA_MAD = hexLin(0x98693c)
const COR_PA_ESC = hexLin(0x6e4724)
const COR_CATA_PAU = hexLin(0x845c34)
const COR_CATAS = [hexLin(0xd85c44), hexLin(0xe8b848), hexLin(0x4688a8), hexLin(0x64a45c)]
const COR_ARGOLA_A = hexLin(0xffe69c)
const COR_ARGOLA_B = hexLin(0x9ce2ff)

/** Constrói conchas, rochas com cracas, pá, cata-ventos e argolas de luz; devolve atualizador. */
export function construirPraiaEExtras(ctx) {
  const { T, mats, grupo, colisores, luzes } = ctx
  const rng = criarRng(4188)

  const atConchas = construirConchas(T, mats, grupo, luzes)
  construirRochasComCracas(T, mats, grupo, colisores, rng)
  const atPa = construirPa(T, mats, grupo)
  const atCatas = construirCataventos(T, mats, grupo, rng)
  const atArgolas = construirArgolas(T, grupo)

  return function atualizarPraia(t, dt, jogo) {
    atConchas(t, jogo)
    atPa(jogo)
    atCatas(t, dt, jogo)
    atArgolas(t, jogo)
  }
}

/** 3 vieiras grandes de pedra e nácar enterradas até à borda em CONCHAS, com água e pérola reativas. */
function construirConchas(T, mats, grupo, luzes) {
  const bPedra = new BancoCor()
  const bNacar = new BancoCor()

  const aguas = []
  const perolas = []
  const matsPerola = []
  const cheias = CONCHAS.map(() => false)

  // Disco base de água (1 geometria partilhada pelas 3 conchas)
  const bAguaGeo = new BancoCor()
  addSuperficieArco(bAguaGeo, criarQuadro(0, 0, 0), 20, 4, (u, v) => {
    const a = u * PI * 2, rr = v
    return [cos(a) * rr, 0, -sin(a) * rr]
  }, (u, v) => mistCor(hexLin(0x74d8e8), hexLin(0xd8f8ff), v * 0.55), { inverter: false })
  const geoAgua = bAguaGeo.construirGeo(T)
  const matAgua = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x3a9eb8, vertexColors: true, emissive: 0x5cd8ee, emissiveIntensity: 0.45,
    roughness: 0.14, metalness: 0.08, transparent: true, opacity: 0.80,
  }), 0.25, 1.35)

  for (let i = 0; i < CONCHAS.length; i++) {
    const c = CONCHAS[i]
    const yBorda = areal(c.x, c.z) + 0.06
    const q = criarQuadro(c.x, yBorda, c.z, i * 0.7 - 0.3)
    const R = c.r

    // 1. Casca exterior de pedra estriada enterrada até -0.88 m (cavar ao redor não expõe o fundo!)
    addSuperficieArco(bPedra, q, 26, 7, (u, v) => {
      const a = u * PI * 2
      const gomo = 1 + 0.055 * sin(a * 13)
      const rr = R * (0.72 + 0.36 * v) * gomo
      const yy = -0.88 + 0.90 * v + sin(a * 13) * 0.025 * v
      return [cos(a) * rr, yy, -sin(a) * rr]
    }, (u, v) => mistCor(COR_ROCHA_MOLH, COR_CONCHA_EXT, 0.35 + 0.55 * v), { inverter: true })

    // 2. Borda grossa ondulada e bacia interna côncava de nácar iridescente (normal para cima/dentro!)
    addSuperficieArco(bNacar, q, 26, 8, (u, v) => {
      const a = u * PI * 2
      const gomo = 1 + 0.055 * sin(a * 13)
      // v=0 centro do fundo (-0.46 m), v=0.82 borda interna (+0.02 m), v=1.0 aba externa (+0.02 m)
      const rr = v < 0.82 ? (R * 0.94 * (v / 0.82)) * gomo : R * (0.94 + 0.14 * ((v - 0.82) / 0.18)) * gomo
      const yy = v < 0.82
        ? -0.46 + 0.48 * Math.pow(v / 0.82, 1.6) + sin(a * 13) * 0.03 * (v / 0.82)
        : 0.02 + sin((v - 0.82) / 0.18 * PI) * 0.045 + sin(a * 13) * 0.025
      return [cos(a) * rr, yy, -sin(a) * rr]
    }, (u, v) => {
      const c1 = mistCor(COR_NACAR_C, COR_NACAR_A, v)
      return mistCor(c1, COR_NACAR_B, 0.5 + 0.5 * sin(u * PI * 13))
    }, { inverter: false })

    // Leque/orelhas de dobradiça da vieira no lado sul (+z local)
    addCaixaBoleada(bPedra, quadroEm(q, 0, -0.06, R * 0.96), R * 0.82, 0.24, R * 0.34, 0.06, COR_CONCHA_EXT)

    // 3. Superfície de água interna que sobe com jogo.conchas[i] (0..1)
    const mAgua = new T.Mesh(geoAgua, matAgua)
    mAgua.name = `concha-agua-${i}`
    mAgua.position.set(c.x, yBorda - 0.42, c.z)
    mAgua.visible = false
    grupo.add(mAgua)
    aguas.push({ mesh: mAgua, y0: yBorda - 0.42, y1: yBorda - 0.04, r: R * 0.88 })

    // 4. Pérola central que acende quando cheia (jogo.conchas[i] >= 0.95)
    const bPer = new BancoCor()
    addEsferaArcoCor(bPer, criarQuadro(0, 0, 0), 0.26, 0.24, 0.26, () => COR_NACAR_A, 12, 8)
    const mPerMat = criarMatPerola(T, 0xb8c6cc, 0x9cf0ff, 0.12, 0.22, 1.75)
    const mPer = bPer.finalizar(T, mPerMat, `concha-perola-${i}`, { sombra: false, recebeSombra: false })
    mPer.position.set(c.x, yBorda - 0.22, c.z)
    grupo.add(mPer)
    perolas.push({ mesh: mPer, yBase: yBorda - 0.22 })
    matsPerola.push(mPerMat)

    const idx = i
    luzes.push({ x: c.x, y: yBorda + 0.45, z: c.z, cor: 0x9ef0ff, forca: 2.6, ligada: () => cheias[idx] })
  }

  const mPedra = bPedra.finalizar(T, criarMatPedraTemplo(T, mats), 'praia-conchas-pedra', { sombra: true, recebeSombra: true })
  const mNacar = bNacar.finalizar(T, criarMatNacar(T, mats), 'praia-conchas-nacar', { sombra: true, recebeSombra: true })
  if (mPedra) grupo.add(mPedra)
  if (mNacar) grupo.add(mNacar)

  return function atualizarConchas(t, jogo) {
    const vals = jogo?.conchas
    for (let i = 0; i < CONCHAS.length; i++) {
      const v = max(0, min(1, Number(vals?.[i] ?? 0)))
      const ag = aguas[i]
      ag.mesh.visible = v > 0.01
      if (ag.mesh.visible) {
        ag.mesh.position.y = ag.y0 + (ag.y1 - ag.y0) * v + sin(t * 2.4 + i) * 0.008
        const escR = ag.r * (0.45 + 0.55 * Math.pow(v, 0.65))
        ag.mesh.scale.set(escR, 1, escR)
      }
      const cheia = v >= 0.95
      cheias[i] = cheia
      const pr = perolas[i]
      pr.mesh.position.y = pr.yBase + (cheia ? 0.14 + sin(t * 2.6 + i) * 0.04 : v * 0.08)
      matsPerola[i].emissiveIntensity = cheia ? (2.1 + sin(t * 3.2 + i) * 0.35) : (0.12 + v * 0.55)
    }
  }
}

/** 6 rochas costeiras em ROCHAS enterradas -0.95 m no areal, com cracas calcárias e colisores. */
function construirRochasComCracas(T, mats, grupo, colisores, rng) {
  const bRocha = new BancoCor()
  const bCraca = new BancoCor()

  for (let i = 0; i < ROCHAS.length; i++) {
    const ro = ROCHAS[i]
    const yBase = areal(ro.x, ro.z)
    const alt = 1.15 + rng.faixa(0.15, 0.65)
    const q = criarQuadro(ro.x, yBase, ro.z, rng.faixa(0, PI * 2))

    // Corpo rochoso facetado/estratificado descendo até -0.95 m (nunca flutua quando se cava ao lado!)
    addSuperficieArco(bRocha, q, 16, 8, (u, v) => {
      const a = u * PI * 2
      const perfil = v < 0.35 ? (1.06 - 0.06 * v) : cos(((v - 0.35) / 0.65) * PI * 0.5)
      const mod = 1 + 0.14 * sin(a * 3 + i * 1.7) + 0.08 * cos(a * 5 - v * 4)
      const rr = ro.r * perfil * mod
      const yy = -0.95 + (alt + 0.95) * v + sin(a * 2 + i) * 0.08 * (1 - v)
      return [cos(a) * rr, yy, -sin(a) * rr]
    }, (u, v) => {
      let c = mistCor(COR_ROCHA_MOLH, COR_ROCHA_SECA, max(0, min(1, (v - 0.25) / 0.55)))
      if (v > 0.72 && sin(u * 14 + i) > 0.25) c = mistCor(c, COR_ROCHA_MUSGO, 0.45)
      return c
    }, { inverter: true })

    // Laje secundária encostada na base para quebrar a simetria
    const aL = rng.faixa(0, PI * 2)
    addEsferaArcoCor(bRocha, quadroEm(q, cos(aL) * ro.r * 0.55, -0.05, -sin(aL) * ro.r * 0.55, aL), ro.r * 0.52, alt * 0.52, ro.r * 0.46,
      (u, v) => mistCor(COR_ROCHA_MOLH, COR_ROCHA_SECA, 1 - v * 0.6), 9, 5)

    // 10 cracas (pequenos cones calcários estriados) agrupadas nas laterais molhadas da rocha
    for (let k = 0; k < 10; k++) {
      const ac = (k / 10) * PI * 2 + rng.faixa(-0.22, 0.22)
      const yc = rng.faixa(0.05, alt * 0.48)
      const rLoc = ro.r * (0.94 - (yc / alt) * 0.22)
      const rc = rng.faixa(0.08, 0.15)
      const hc = rng.faixa(0.07, 0.13)
      const qc = quadroEm(q, cos(ac) * rLoc, yc, -sin(ac) * rLoc, ac, 0, -0.55)
      addTuboArcoCor(bCraca, qc, [[0, 0, 0], [0, hc, 0]], [rc, rc * 0.42], 6,
        (t) => mistCor(COR_CRACA, COR_CRACA_MIOLO, t > 0.85 ? 0.75 : 0.12), { estrias: 6, ampEstria: 0.12 })
    }

    colisores.push({ x: ro.x, z: ro.z, r: ro.r * 0.92, y0: yBase - 1.0, y1: yBase + alt })
  }

  const mRocha = bRocha.finalizar(T, criarMatPedraTemplo(T, mats, T.FrontSide, true), 'praia-rochas', { sombra: true, recebeSombra: true })
  const mCraca = bCraca.finalizar(T, criarMatCeramica(T, 0.78), 'praia-cracas', { sombra: false, recebeSombra: true })
  if (mRocha) grupo.add(mRocha)
  if (mCraca) grupo.add(mCraca)
}

/** Pá de madeira e ferro espetada na areia em PA; some quando jogo.feitos.has('pa'). */
function construirPa(T, mats, grupo) {
  const px = PA.x, pz = PA.z, py = chao(px, pz)
  const bMad = new BancoCor()
  const bFer = new BancoCor()
  const q0 = criarQuadro(0, 0, 0, 0.35, 0.24, -0.14)

  // Cabo de madeira + travessa T no topo
  addTuboArcoCor(bMad, q0, [[0, 0.25, 0], [0, 1.38, 0]], [0.032, 0.028], 7, () => COR_PA_MAD)
  addCaixaBoleada(bMad, quadroEm(q0, 0, 1.38, 0), 0.28, 0.06, 0.06, 0.015, COR_PA_ESC)
  // Lâmina ligeiramente curvada enfiada na areia (y = -0.18..0.30)
  addCaixaBoleada(bFer, quadroEm(q0, 0, 0.08, 0.02, 0, 0.08, 0), 0.28, 0.46, 0.035, 0.008, COR_PA_ESC)
  addTuboArcoCor(bFer, q0, [[0, 0.24, 0], [0, 0.42, 0]], [0.044, 0.038], 7, () => COR_PA_ESC)

  const paGrupo = new T.Group()
  paGrupo.name = 'praia-pa'
  paGrupo.position.set(px, py, pz)
  paGrupo.add(bMad.finalizar(T, criarMatMadeiraCor(T, mats, 0.6), 'pa-cabo', { sombra: true, recebeSombra: true }))
  paGrupo.add(bFer.finalizar(T, criarMatFerro(T), 'pa-lamina', { sombra: true, recebeSombra: true }))
  grupo.add(paGrupo)

  return function atualizarPa(jogo) {
    paGrupo.visible = !Boolean(jogo?.feitos?.has?.('pa'))
  }
}

/** 8 cata-ventos de papel colorido em CATAVENTOS (2 InstancedMesh: hastes + hélices); somem ao apanhar. */
function construirCataventos(T, mats, grupo, rng) {
  const n = CATAVENTOS.length
  if (n === 0) return () => {}

  // Geometria da haste de madeira
  const bHaste = new BancoCor()
  addTuboArcoCor(bHaste, criarQuadro(0, 0, 0), [[0, -0.12, 0], [0, 0.92, 0]], [0.024, 0.018], 6, () => COR_CATA_PAU)
  const mHastes = new T.InstancedMesh(bHaste.construirGeo(T), criarMatMadeiraCor(T, mats, 0.8), n)
  mHastes.name = 'fase4-cataventos-hastes'
  mHastes.castShadow = true
  mHastes.frustumCulled = false

  // Geometria da roda de papel dobrado (4 pás coloridas + pino central, no plano XY!)
  const bRoda = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * PI * 2
    const qp = quadroEm(q0, 0, 0, 0, 0, 0, a)
    const cor = COR_CATAS[k % COR_CATAS.length]
    addSuperficieArco(bRoda, qp, 4, 3, (u, v) => {
      const lx = 0.04 + u * 0.34
      const ly = v * 0.22 * (0.35 + 0.65 * u)
      const lz = sin(u * PI) * 0.065 * (1 - v * 0.5)
      return [lx, ly, lz]
    }, (u, v) => mistCor(cor, hexLin(0xfff6e0), v * 0.22), { inverter: true })
  }
  addEsferaArcoCor(bRoda, quadroEm(q0, 0, 0, 0.04), 0.045, 0.045, 0.035, () => hexLin(0xe8c458), 8, 5)
  const mRodas = new T.InstancedMesh(bRoda.construirGeo(T), criarMatPanoCor(T, mats), n)
  mRodas.name = 'fase4-cataventos-rodas'
  mRodas.castShadow = true
  mRodas.frustumCulled = false

  grupo.add(mHastes)
  grupo.add(mRodas)

  const bases = CATAVENTOS.map((c) => ({
    x: c.x, y: chao(c.x, c.z), z: c.z, rotY: rng.faixa(-0.5, 0.5), fase: rng.faixa(0, PI * 2),
  }))
  const _m = new T.Matrix4(), _p = new T.Vector3(), _e = new T.Euler(), _q = new T.Quaternion(), _s = new T.Vector3()
  let ang = 0

  return function atualizarCataventos(_t, dt, jogo) {
    const brisa = 1.6 + (jogo?.pas ?? 0) * 4.2
    ang += (dt || 0.016) * brisa
    for (let i = 0; i < n; i++) {
      const pego = Boolean(jogo?.cataventos?.has?.(i))
      if (pego) {
        _p.set(0, -999, 0); _s.set(0, 0, 0); _q.identity(); _m.compose(_p, _q, _s)
        mHastes.setMatrixAt(i, _m)
        mRodas.setMatrixAt(i, _m)
      } else {
        const b = bases[i]
        _p.set(b.x, b.y, b.z); _e.set(0, b.rotY, 0, 'YXZ'); _q.setFromEuler(_e); _s.setScalar(1)
        _m.compose(_p, _q, _s)
        mHastes.setMatrixAt(i, _m)

        _p.set(b.x + sin(b.rotY) * 0.04, b.y + 0.88, b.z + cos(b.rotY) * 0.04)
        _e.set(0, b.rotY, -(ang + b.fase), 'YXZ'); _q.setFromEuler(_e)
        _m.compose(_p, _q, _s)
        mRodas.setMatrixAt(i, _m)
      }
    }
    mHastes.instanceMatrix.needsUpdate = true
    mRodas.instanceMatrix.needsUpdate = true
  }
}

/** 5 argolas finas de luz de voo em ARGOLAS (1 InstancedMesh); aparecem só depois da cozinha. */
function construirArgolas(T, grupo) {
  const n = ARGOLAS.length
  if (n === 0) return () => {}

  const bArg = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  const pts = []
  const R = 2.25
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * PI * 2
    pts.push([cos(a) * R, sin(a) * R, 0])
  }
  addTuboArcoCor(bArg, q0, pts, 0.11, 8, (t) => mistCor(COR_ARGOLA_A, COR_ARGOLA_B, 0.5 + 0.5 * sin(t * PI * 4)), {
    fecharIni: false, fecharFim: false,
  })
  // 4 pontinhos luminosos cardeais marcando o aro fino
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * PI * 2
    addEsferaArcoCor(bArg, quadroEm(q0, cos(a) * R, sin(a) * R, 0), 0.19, 0.19, 0.19, () => COR_ARGOLA_A, 8, 5)
  }

  const mat = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x3b4856, vertexColors: true, emissive: 0xffdc88, emissiveIntensity: 1.8, roughness: 0.25,
  }), 0.22, 1.85)
  const mesh = new T.InstancedMesh(bArg.construirGeo(T), mat, n)
  mesh.name = 'fase4-argolas-voo'
  mesh.frustumCulled = false
  grupo.add(mesh)

  const _m = new T.Matrix4(), _p = new T.Vector3(), _e = new T.Euler(), _q = new T.Quaternion(), _s = new T.Vector3()

  return function atualizarArgolas(t, jogo) {
    const ativas = Boolean(jogo?.feitos?.has?.('cozinha') || (jogo?.pas ?? 0) > 0.1)
    mesh.visible = ativas
    if (!ativas) return
    mat.emissiveIntensity = 1.65 + sin(t * 2.8) * 0.28
    for (let i = 0; i < n; i++) {
      const pega = Boolean(jogo?.argolas?.has?.(i))
      if (pega) {
        _p.set(0, -999, 0); _s.set(0, 0, 0); _q.identity(); _m.compose(_p, _q, _s)
      } else {
        const a = ARGOLAS[i]
        _p.set(a.x, a.y + sin(t * 1.9 + i) * 0.22, a.z)
        _e.set(0, sin(t * 0.7 + i) * 0.12, t * 0.45 + i, 'YXZ')
        _q.setFromEuler(_e)
        _s.setScalar(1)
        _m.compose(_p, _q, _s)
      }
      mesh.setMatrixAt(i, _m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
