// Obstáculos da fuga (OBSTACULOS: saltar <= 0,72 m, deslizar com >= 1,02 m livres embaixo,
// desviar >= 1,45 m de altura), variados por trecho e quebráveis via jogo.partidos,
// mais conchinhas da vila (CONCHINHAS) e tesouros da fuga (TESOUROS) em InstancedMesh.
import { OBSTACULOS, CONCHINHAS, TESOUROS, MEIA, fuga } from '../plano.js'
import {
  MEIA_PISO, criarRng, chao, trechoEm,
  BancoCor, hexLin, mistCor, criarQuadro, quadroEm,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  foiPartido, brilhoVivo,
} from './base5.js'

const { sin, cos, PI } = Math

const COR_CAIXOTE_A = hexLin(0xa87a46)
const COR_CAIXOTE_B = hexLin(0x7c542c)
const COR_CAIXOTE_GIZ = hexLin(0xe6d8b4)
const COR_BARRIL = hexLin(0x84552c)
const COR_CORDA_CLARA = hexLin(0xc8aa70)
const COR_PEDRA_OB = hexLin(0x989082)
const COR_PEDRA_ESC = hexLin(0x6e685e)
const COR_FERRO = hexLin(0x3b3d42)
const COR_VERGA = hexLin(0x6c4828)
const COR_PANO_VERM = hexLin(0x7c2c24)
const COR_PANO_REDE = hexLin(0x6e7258)
const COR_PANO_CREME = hexLin(0xe2d4b0)
const COR_CONCHA_A = hexLin(0xffe494)
const COR_CONCHA_B = hexLin(0xf5b8c8)

/** Constrói todos os obstáculos da fuga e as conchinhas/tesouros coletáveis; devolve atualizador. */
export function construirObstaculosETesouros(ctx) {
  const { T, grupo, m5 } = ctx
  const rng = criarRng(5404)

  const atObs = construirObstaculos(T, grupo, m5, rng)
  const atConchas = construirColetaveis(T, grupo, rng)

  return function atualizarObsETes(t, _dt, jogo) {
    atObs(jogo)
    atConchas(t, jogo)
  }
}

/** Constrói cada um dos 21 OBSTACULOS com silhueta clara por tipo e tema do trecho. */
function construirObstaculos(T, grupo, m5, rng) {
  const gObs = new T.Group()
  gObs.name = 'fase5-obstaculos'
  grupo.add(gObs)

  const itens = []
  for (let i = 0; i < OBSTACULOS.length; i++) {
    const obs = OBSTACULOS[i]
    const trecho = trechoEm(obs.s).id
    const f = fuga(obs.s, obs.lado)
    const gItem = new T.Group()
    gItem.name = `obs-${i}-${obs.tipo}`
    gItem.position.set(f.x, f.y, f.z)
    gItem.rotation.set(-f.inclina, f.rumo, 0, 'YXZ')

    const bMad = new BancoCor()
    const bPed = new BancoCor()
    const bFer = new BancoCor()
    const bPano = new BancoCor()

    if (obs.tipo === 'saltar') {
      montarSaltar(bMad, bPed, bFer, trecho, obs.larg, rng)
    } else if (obs.tipo === 'deslizar') {
      montarDeslizar(bMad, bFer, bPano, trecho, rng)
    } else {
      montarDesviar(bMad, bPed, bFer, trecho, obs.larg, rng)
    }

    for (const [b, m, suf] of [
      [bMad, m5.madeira, 'mad'],
      [bPed, m5.pedra, 'ped'],
      [bFer, m5.ferro, 'fer'],
      [bPano, m5.pano, 'pan'],
    ]) {
      if (b.idx.length === 0) continue
      const mesh = b.finalizar(T, m, `obs-${i}-${suf}`, { sombra: true, recebeSombra: true })
      if (mesh) gItem.add(mesh)
    }

    gObs.add(gItem)
    itens.push({ grupo: gItem, obs, idx: i })
  }

  return function atualizarObstaculos(jogo) {
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i]
      it.grupo.visible = !foiPartido(jogo, it.obs.s, it.idx, 0.75)
    }
  }
}

/** Obstáculo SALTAR: largura total, altura máxima 0,68..0,72 m (legível de longe!). */
function montarSaltar(bMad, bPed, bFer, trecho, larg, rng) {
  const W = Math.min(MEIA * 2, larg)
  const q0 = criarQuadro(0, 0, 0)

  if (trecho === 'rampa' || trecho === 'muralha') {
    // Pedras caídas da muralha com grampos de ferro (altura 0.64..0.72 m!)
    const nBl = 4, passo = W / nBl
    for (let k = 0; k < nBl; k++) {
      const lx = -W * 0.5 + (k + 0.5) * passo
      const h = rng.faixa(0.56, 0.70)
      addCaixaBoleada(bPed, quadroEm(q0, lx, h * 0.5, rng.faixa(-0.08, 0.08), rng.faixa(-0.08, 0.08)), passo - 0.08, h, 0.72, 0.08, k % 2 === 0 ? COR_PEDRA_OB : COR_PEDRA_ESC)
    }
    addCaixaBoleada(bFer, quadroEm(q0, 0, 0.68, 0), W * 0.75, 0.08, 0.14, 0.02, COR_FERRO)
  } else if (trecho === 'escuna' || trecho === 'galeao' || trecho === 'chata') {
    // Cabo grosso esticado + viga baixa de convés entre dois cabeços laterais (altura 0.66 m!)
    for (const sx of [-1, 1]) {
      addTuboArcoCor(bMad, quadroEm(q0, sx * (W * 0.52), 0, 0), [[0, 0, 0], [0, 0.72, 0]], [0.18, 0.15], 7, () => COR_VERGA)
    }
    addTuboArcoCor(bMad, q0, [[-W * 0.52, 0.56, 0], [0, 0.50, 0], [W * 0.52, 0.56, 0]], 0.11, 7, () => COR_CORDA_CLARA)
    addCaixaBoleada(bMad, quadroEm(q0, 0, 0.20, 0), W * 0.96, 0.40, 0.42, 0.06, COR_CAIXOTE_A)
  } else {
    // Caixotes baixos de peixe com ripas claras no cais/passadiço (altura 0.68 m!)
    const nC = 4, passo = W / nC
    for (let k = 0; k < nC; k++) {
      const lx = -W * 0.5 + (k + 0.5) * passo
      addCaixaBoleada(bMad, quadroEm(q0, lx, 0.34, rng.faixa(-0.06, 0.06), rng.faixa(-0.06, 0.06)), passo - 0.10, 0.68, 0.66, 0.06,
        (nx, ny) => (ny > 0.65 ? COR_CAIXOTE_GIZ : (k % 2 === 0 ? COR_CAIXOTE_A : COR_CAIXOTE_B)))
    }
  }
}

/** Obstáculo DESLIZAR: barra aérea com vão livre >= 1,04 m embaixo (contrato pede >= 0,95 m!). */
function montarDeslizar(bMad, bFer, bPano, trecho, rng) {
  const q0 = criarQuadro(0, 0, 0)
  const postX = MEIA_PISO - 0.12 // postes em ±2.78 m, bem fora de MEIA = 2.3 m!
  const yBarra = 1.48 // centro da barra principal; borda inferior da rede/bandeira em y = 1.04 m!

  // Dois cavaletes/postes laterais firmes fora da faixa útil
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bMad, q0, [[sx * postX, 0, -0.35], [sx * (postX - 0.12), 2.35, 0]], [0.14, 0.11], 6, () => COR_VERGA)
    addTuboArcoCor(bMad, q0, [[sx * postX, 0, 0.35], [sx * (postX - 0.12), 2.35, 0]], [0.14, 0.11], 6, () => COR_VERGA)
  }

  if (trecho === 'muralha') {
    // Viga grossa de castelo + grade curta de ferro pendurada (borda inferior em y = 1.05 m!)
    addCaixaBoleada(bMad, quadroEm(q0, 0, 1.95, 0), postX * 2 + 0.4, 0.34, 0.38, 0.05, COR_VERGA)
    addCaixaBoleada(bFer, quadroEm(q0, 0, 1.15, 0), MEIA * 2 + 0.2, 0.14, 0.12, 0.02, COR_FERRO)
    for (let lx = -MEIA; lx <= MEIA + 0.05; lx += 0.52) {
      addTuboArcoCor(bFer, q0, [[lx, 1.05, 0], [lx, 1.90, 0]], 0.042, 5, () => COR_FERRO)
    }
    // Faixa vermelha acima da grade para leitura imediata de longe
    addSuperficieArco(bPano, q0, 8, 3, (u, v) => [(u - 0.5) * (MEIA * 2 + 0.2), 1.92 - v * 0.72, 0.14 + sin(u * PI * 3) * 0.06],
      () => COR_PANO_VERM, { inverter: false })
  } else {
    // Verga de navio ou viga de cais (y = 1.48) + rede ou vela rasgada pendurada até y = 1.04 m!
    addTuboArcoCor(bMad, q0, [[-postX - 0.4, yBarra, 0], [postX + 0.4, yBarra, 0]], [0.13, 0.16], 8, () => COR_VERGA)
    const corPano = trecho === 'cais' ? COR_PANO_REDE : COR_PANO_CREME
    const corFaixa = trecho === 'cais' ? COR_CAIXOTE_GIZ : COR_PANO_VERM
    addSuperficieArco(bPano, q0, 10, 4, (u, v) => {
      const lx = (u - 0.5) * (MEIA * 2 + 0.3)
      const ly = yBarra + 0.32 - v * 0.76 // base exata em 1.48 + 0.32 - 0.76 = 1.04 m livre!
      const bojo = sin(v * PI) * 0.24 + sin(u * PI * 4) * 0.05
      return [lx, ly, bojo]
    }, (u, v) => (v > 0.65 ? corFaixa : corPano), { inverter: false })
  }
  void rng
}

/** Obstáculo DESVIAR: ocupa `larg` (~2,4 m) centrado em `lado`, altura 1,55..1,85 m (bloqueio alto claro!). */
function montarDesviar(bMad, bPed, bFer, trecho, larg, rng) {
  const q0 = criarQuadro(0, 0, 0)
  const W = Math.min(2.35, larg * 0.96)

  if (trecho === 'rampa' || trecho === 'muralha') {
    // Pilha de blocos de pedra de fortaleza + barril de pólvora + bala de canhão no topo (h = 1.65 m)
    addCaixaBoleada(bPed, quadroEm(q0, -0.45, 0.46, 0), W * 0.54, 0.92, 0.95, 0.08, COR_PEDRA_OB)
    addCaixaBoleada(bPed, quadroEm(q0, 0.52, 0.42, 0.08), W * 0.46, 0.84, 0.88, 0.08, COR_PEDRA_ESC)
    addCaixaBoleada(bPed, quadroEm(q0, -0.10, 1.24, -0.04, 0.12), W * 0.56, 0.74, 0.78, 0.08, COR_PEDRA_OB)
    addEsferaArcoCor(bFer, quadroEm(q0, 0.55, 1.05, 0.08), 0.24, 0.24, 0.24, () => COR_FERRO, 8, 5)
  } else if (trecho === 'escuna' || trecho === 'galeao') {
    // Guincho pesado de convés / toco de mastro partido inclinado (h = 1.80 m!)
    addCaixaBoleada(bMad, quadroEm(q0, 0, 0.48, 0), W * 0.92, 0.96, 0.92, 0.08, COR_VERGA)
    addTuboArcoCor(bMad, q0, [[-0.35, 0.7, 0], [0.25, 1.82, 0.1]], [0.34, 0.24], 9, () => COR_CAIXOTE_A)
    addTuboArcoCor(bFer, q0, [[-W * 0.44, 0.95, 0], [W * 0.44, 0.95, 0]], 0.14, 8, () => COR_FERRO)
    addTuboArcoCor(bMad, q0, [[0.65, 0, 0.2], [0.65, 1.15, 0.2]], [0.38, 0.34], 8, () => COR_CORDA_CLARA)
  } else {
    // Pilha de 3 barris de madeira com aros de ferro + caixote alto (h = 1.72 m!)
    const posB = [[-0.55, 0, -0.08, 1.08], [0.55, 0, 0.06, 1.04], [0.02, 0.98, 0.0, 0.82]]
    for (const [bx, by, bz, h] of posB) {
      const qb = quadroEm(q0, bx, by, bz, rng.faixa(-0.15, 0.15))
      addTuboArcoCor(bMad, qb, [[0, 0, 0], [0, h * 0.5, 0], [0, h, 0]], [0.40, 0.48, 0.40], 10, () => COR_BARRIL)
      addTuboArcoCor(bFer, qb, [[0, h * 0.22, 0], [0, h * 0.30, 0]], 0.46, 10, () => COR_FERRO)
      addTuboArcoCor(bFer, qb, [[0, h * 0.74, 0], [0, h * 0.82, 0]], 0.46, 10, () => COR_FERRO)
    }
  }
}

/** 4 CONCHINHAS da vila + 14 TESOUROS da fuga em 2 InstancedMesh com brilho vivo (somem ao apanhar). */
function construirColetaveis(T, grupo, rng) {
  // Geometria única de conchinha-moeda estriada (vieira dupla fechada!)
  const bCon = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  for (const lado of [-1, 1]) {
    addSuperficieArco(bCon, q0, 44, 7, (u, v) => {
      const a = (u - 0.5) * 2.5, gomo = cos(u * PI * 22)
      const rr = (0.03 + v * 0.36) * (1 - 0.10 * (a / 1.25) ** 2) * (1 + 0.035 * gomo * v)
      return [sin(a) * rr, cos(a) * rr - 0.17, lado * (sin(Math.min(1, v * 1.02) * PI * 0.94 + 0.06) * 0.115 * (1 - 0.45 * (a / 1.25) ** 2) + 0.012 * gomo * v * (1 - v) * 4 + 0.004)]
    }, (u, v) => { const k = 0.5 + 0.5 * cos(u * PI * 22), c = mistCor(COR_CONCHA_A, COR_CONCHA_B, v * 0.8); return mistCor(hexLin(0x8a4a1c), c, 0.25 + 0.75 * k) }, { inverter: lado > 0 })
    for (const sx of [-1, 1]) addCaixaBoleada(bCon, quadroEm(q0, sx * 0.075, -0.165, 0), 0.12, 0.075, 0.05, 0.01, COR_CONCHA_A)
  }
  const geo = bCon.construirGeo(T)
  const mat = brilhoVivo(new T.MeshStandardMaterial({
    color: 0xd9be84, vertexColors: true, emissive: 0xffa838, emissiveIntensity: 0.62, roughness: 0.24, metalness: 0.22,
  }), 0.32, 1.65)

  const mVila = new T.InstancedMesh(geo, mat, CONCHINHAS.length)
  mVila.name = 'fase5-conchinhas'
  mVila.frustumCulled = false
  grupo.add(mVila)

  const mFuga = new T.InstancedMesh(geo, mat, TESOUROS.length)
  mFuga.name = 'fase5-tesouros'
  mFuga.frustumCulled = false
  grupo.add(mFuga)

  const pVila = CONCHINHAS.map((c) => ({ x: c.x, y: chao(c.x, c.z) + 0.72, z: c.z, f: rng.faixa(0, PI * 2) }))
  const pFuga = TESOUROS.map((tr) => {
    const p = fuga(tr.s, tr.lado)
    return { x: p.x, y: p.y + tr.alto, z: p.z, f: rng.faixa(0, PI * 2) }
  })

  const _m = new T.Matrix4(), _p = new T.Vector3(), _e = new T.Euler(), _q = new T.Quaternion(), _s = new T.Vector3()

  return function atualizarColetaveis(t, jogo) {
    for (let i = 0; i < pVila.length; i++) {
      if (jogo?.conchinhas?.has?.(i)) {
        _p.set(0, -999, 0); _s.set(0, 0, 0); _q.identity(); _m.compose(_p, _q, _s)
      } else {
        const b = pVila[i]
        _p.set(b.x, b.y + sin(t * 2.5 + b.f) * 0.14, b.z)
        _e.set(0.15, t * 2.0 + b.f, 0, 'YXZ'); _q.setFromEuler(_e); _s.setScalar(1)
        _m.compose(_p, _q, _s)
      }
      mVila.setMatrixAt(i, _m)
    }
    for (let i = 0; i < pFuga.length; i++) {
      if (jogo?.tesouros?.has?.(i)) {
        _p.set(0, -999, 0); _s.set(0, 0, 0); _q.identity(); _m.compose(_p, _q, _s)
      } else {
        const b = pFuga[i]
        _p.set(b.x, b.y + sin(t * 2.8 + b.f) * 0.14, b.z)
        _e.set(0.15, t * 2.2 + b.f, 0, 'YXZ'); _q.setFromEuler(_e); _s.setScalar(.95)
        _m.compose(_p, _q, _s)
      }
      mFuga.setMatrixAt(i, _m)
    }
    mVila.instanceMatrix.needsUpdate = true
    mFuga.instanceMatrix.needsUpdate = true
  }
}
