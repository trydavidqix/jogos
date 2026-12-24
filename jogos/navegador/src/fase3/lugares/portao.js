// Pérola de fogo (PEROLA_FOGO) num ninho de coral negro e âmbar,
// Fachada do templo e portão de bronze em leque (PORTAO) com dois encaixes para as pérolas,
// e as 12 pérolas miúdas opcionais (MIUDAS).
import { PEROLA_FOGO, PORTAO, SALA, MIUDAS } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  BancoMalhas, BancoCor, hexLin, mistCor,
  addTabua, addTubo, addCristalCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor,
  criarMatBronze, criarMatPedraTemplo, criarMatPerola, criarMatOrganicoCor,
  brilhoVivo,
} from './base3.js'

const { sin, cos, max, min, abs, PI } = Math

const COR_CORAL_NEGRO = hexLin(0x282430)
const COR_CORAL_ROXO = hexLin(0x452b3f)
const COR_AMBAR_BASE = hexLin(0xa8380a)
const COR_AMBAR_PONTA = hexLin(0xffb838)
const COR_PEDRA_CLARA = hexLin(0xd4cbb6)
const COR_PEDRA_GASTA = hexLin(0xa89f8b)
const COR_PEDRA_VERDE = hexLin(0x6d8072)

/** Constrói pérola de fogo, fachada/portão de bronze e pérolas miúdas; devolve atualizador. */
export function construirPortaoEMiudas(ctx) {
  const rng = criarRng(4709)
  const atFogo = construirPerolaFogo(ctx, rng)
  const atPortao = construirFachadaEPortao(ctx, rng)
  const atMiudas = construirMiudas(ctx, rng)

  return function atualizarPortaoEMiudas(t, jogo) {
    atFogo(t, jogo)
    atPortao(t, jogo)
    atMiudas(t, jogo)
  }
}

/** Pérola de fogo em PEROLA_FOGO num ninho escultural de coral negro e espinhos de âmbar. */
function construirPerolaFogo(ctx, rng) {
  const { T, grupo, colisores, luzes } = ctx
  const px = PEROLA_FOGO.x, py = PEROLA_FOGO.y, pz = PEROLA_FOGO.z
  const ySolo = chao(px, pz)
  const q = criarQuadro(px, ySolo, pz, 0, 0, 0)
  const hNinho = max(0.6, py - ySolo - 0.35)

  // 1. Ninho de coral negro retorcido (base assente no chão + 9 galhos abraçando a pérola!)
  const bCoral = new BancoCor()
  addEsferaArcoCor(bCoral, quadroEm(q, 0, 0.15, 0), 1.45, 0.65, 1.45, (u, v) => mistCor(COR_CORAL_NEGRO, COR_CORAL_ROXO, v), 10, 6)
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * PI * 2 + rng.faixa(-0.15, 0.15)
    const r0 = rng.faixa(0.85, 1.25), r1 = rng.faixa(0.55, 0.85)
    const hG = hNinho + rng.faixa(0.55, 1.35)
    addTuboArcoCor(bCoral, q, [
      [cos(a) * r0, -0.25, -sin(a) * r0],
      [cos(a + 0.18) * (r0 + 0.18), hG * 0.52, -sin(a + 0.18) * (r0 + 0.18)],
      [cos(a + 0.08) * r1, hG, -sin(a + 0.08) * r1],
    ], [0.20, 0.13, 0.055], 7, (t) => mistCor(COR_CORAL_NEGRO, COR_CORAL_ROXO, t))
  }
  const meshCoral = bCoral.finalizar(T, criarMatOrganicoCor(T, { roughness: 0.72 }), 'ninho-coral-negro', { sombra: true, recebeSombra: true })
  if (meshCoral) grupo.add(meshCoral)

  // 2. Espinhos/cristais de âmbar brilhantes entrelaçados no ninho (brilhoVivo)
  const bAmbar = new BancoCor()
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * PI * 2 + 0.3
    const qA = quadroEm(q, cos(a) * 0.72, 0.25, -sin(a) * 0.72, a, 0.35, 0)
    addCristalCor(bAmbar, qA, rng.faixa(0.10, 0.16), rng.faixa(0.55, 1.05), COR_AMBAR_BASE, COR_AMBAR_PONTA, 6)
  }
  const matAmbar = brilhoVivo(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, flatShading: true,
    emissive: 0xff6e1a, emissiveIntensity: 1.85, roughness: 0.18,
  }), 0.18, 1.65)
  const meshAmbar = bAmbar.finalizar(T, matAmbar, 'ninho-ambar', { sombra: false, recebeSombra: false })
  if (meshAmbar) grupo.add(meshAmbar)

  // 3. Pérola de fogo no centro (fundo carmesim escuro, borda fogo-dourado; some em perolas.has('fogo'))
  const bPer = new BancoCor()
  addEsferaArcoCor(bPer, criarQuadro(0, 0, 0), 0.44, 0.44, 0.44, () => COR_AMBAR_PONTA, 16, 12)
  const matFogo = criarMatPerola(T, 0x5c180c, 0xff7e24, 2.2, 0.20, 1.85)
  const meshPerola = bPer.finalizar(T, matFogo, 'perola-fogo', { sombra: false, recebeSombra: false })
  meshPerola.position.set(px, py, pz)
  grupo.add(meshPerola)

  let visivel = true
  luzes.push({ x: px, y: py + 0.25, z: pz, cor: 0xff8032, forca: 3.2, ligada: () => visivel })
  colisores.push({ x: px, z: pz, r: 0.95, y0: ySolo - 0.8, y1: ySolo + hNinho })

  return function atualizarFogo(t, jogo) {
    const pega = Boolean(jogo?.perolas?.has?.('fogo'))
    visivel = !pega
    meshPerola.visible = visivel
    if (visivel) {
      meshPerola.position.y = py + sin(t * 2.5 + 1.1) * 0.09
      meshPerola.rotation.y = -t * 0.9
    }
  }
}

/** Fachada monumental de pedra clara, 4 colunas, 2 encaixes acesos e portão de bronze em leque. */
function construirFachadaEPortao(ctx, rng) {
  const { T, mats, grupo, colisores, luzes } = ctx
  const zP = PORTAO.z       // -52
  const meia = PORTAO.meia  // 2.6
  const y0 = PORTAO.chao    // -13
  const y1 = y0 + PORTAO.alto // -8.4
  const yTopo = -1.2

  const matPedra = criarMatPedraTemplo(T, mats, T.FrontSide)
  const matBronze = criarMatBronze(T)
  const bPedra = new BancoCor()
  const bBronze = new BancoMalhas()
  const qId = (x, y, z) => [x, y, z]

  const corPedra = (u, v) => {
    const base = mistCor(COR_PEDRA_GASTA, COR_PEDRA_CLARA, 0.35 + 0.55 * v)
    return v < 0.28 ? mistCor(base, COR_PEDRA_VERDE, (0.28 - v) / 0.28 * 0.55) : base
  }

  // 1. Paredão frontal da fachada encaixado no recife (em 3 blocos cosidos em volta do vão do portão!)
  // Bloco esquerdo: x in [-15, -meia], y in [-15.5, yTopo]
  addMuroCosido(bPedra, -15, -meia, -15.5, yTopo, zP, SALA.z0, corPedra)
  // Bloco direito: x in [+meia, +15], y in [-15.5, yTopo]
  addMuroCosido(bPedra, meia, 15, -15.5, yTopo, zP, SALA.z0, corPedra)
  // Verga superior acima do portão: x in [-meia, +meia], y in [y1, yTopo]
  addMuroCosido(bPedra, -meia, meia, y1, yTopo, zP, SALA.z0, corPedra)
  // Soleira sob o portão: x in [-meia, +meia], y in [-15.5, y0]
  addMuroCosido(bPedra, -meia, meia, -15.5, y0, zP, SALA.z0, corPedra)

  // Moldura de pedra e bronze ao redor do vão do portão
  addTabua(bBronze, 'bronze', criarQuadro(0, y1 + 0.22, zP + 0.14), meia * 2 + 1.1, 0.38, 0.36, { segX: 4 })
  for (const lado of [-1, 1]) {
    addTabua(bBronze, 'bronze', criarQuadro(lado * (meia + 0.22), (y0 + y1) * 0.5, zP + 0.12), 0.38, PORTAO.alto + 0.3, 0.34, { segX: 2 })
  }

  // 2. Quatro colunas caneladas de pedra clara (bases enterradas no chão, capitéis e frontão!)
  for (const xCol of [-7.6, -4.4, 4.4, 7.6]) {
    const ySolo = min(y0, chao(xCol, zP + 0.9))
    const qC = criarQuadro(xCol, ySolo, zP + 0.85, 0, 0, 0)
    // Plinto largo na base
    addSuperficieArco(bPedra, quadroEm(qC, 0, 0, 0), 8, 2, (u, v) => {
      const a = u * PI * 2, r = 1.05 - v * 0.18
      return [cos(a) * r, -0.8 + v * 1.4, -sin(a) * r]
    }, () => COR_PEDRA_VERDE, { inverter: true })
    // Fuste canelado com UV em metros reais!
    addTuboArcoCor(bPedra, qC, [[0, 0.4, 0], [0, yTopo - ySolo - 0.6, 0]], [0.68, 0.56], 14, (t) => corPedra(0, t), {
      estrias: 10, ampEstria: 0.055,
    })
    // Capitel em degrau no topo
    addEsferaArcoCor(bPedra, quadroEm(qC, 0, yTopo - ySolo - 0.3, 0), 0.96, 0.42, 0.96, () => COR_PEDRA_CLARA, 10, 5)
    colisores.push({ x: xCol, z: zP + 0.85, r: 0.85, y0: ySolo - 1.0, y1: yTopo })
  }

  // Frontão triangular gasto sobre a fachada (x in [-9.2, +9.2], sobe até y = +1.4)
  addSuperficieArco(bPedra, criarQuadro(0, yTopo, zP + 0.95), 10, 3, (u, v) => {
    const s = (u - 0.5) * 2 // -1..+1
    const lx = s * 9.2
    const ly = v * 2.6 * (1 - abs(s))
    return [lx, ly, -v * 0.4]
  }, (u, v) => mistCor(COR_PEDRA_GASTA, COR_PEDRA_CLARA, 0.4 + 0.5 * v), { inverter: true })

  // Colisores laterais da fachada (deixando o vão do portão |x| < 2.6 livre para a física do Codex!)
  colisores.push({ x: -9.0, z: zP - 0.5, hx: 6.2, hz: 0.75, rot: 0, y0: -16, y1: yTopo })
  colisores.push({ x: 9.0, z: zP - 0.5, hx: 6.2, hz: 0.75, rot: 0, y0: -16, y1: yTopo })

  // 3. Dois encaixes para as pérolas nos pilares (x = -3.45 nácar, x = +3.45 fogo)
  const yEnc = y0 + 2.55
  const encaixes = [
    { chave: 'nacar', x: -3.45, corDif: 0x3a5666, corEm: 0xbcf2ff, corLuz: 0xbcf2ff },
    { chave: 'fogo', x: 3.45, corDif: 0x5c180c, corEm: 0xff8028, corLuz: 0xff8534 },
  ]
  const gemasEnc = []
  const acesasEnc = [false, false]

  for (let i = 0; i < encaixes.length; i++) {
    const e = encaixes[i]
    const qE = criarQuadro(e.x, yEnc, zP + 0.25, 0, 0, 0)
    // Aro de bronze do nicho
    const aro = []
    for (let k = 0; k <= 14; k++) {
      const a = (k / 14) * PI * 2
      aro.push([cos(a) * 0.56, sin(a) * 0.56, 0.08])
    }
    addTubo(bBronze, 'bronze', qE, aro, 0.095, 6, { fecharIni: false, fecharFim: false })

    // Gema encaixada (acende e aparece quando o jogador pega a pérola!)
    const bGem = new BancoCor()
    addEsferaArcoCor(bGem, criarQuadro(0, 0, 0), 0.36, 0.36, 0.28, () => COR_PEDRA_CLARA, 14, 10)
    const matGem = criarMatPerola(T, e.corDif, e.corEm, 0.15, 0.22, 1.75)
    const meshGem = bGem.finalizar(T, matGem, `portao-encaixe-${e.chave}`, { sombra: false, recebeSombra: false })
    meshGem.position.set(e.x, yEnc, zP + 0.32)
    grupo.add(meshGem)
    gemasEnc.push({ chave: e.chave, mat: matGem, mesh: meshGem })

    const idx = i
    luzes.push({ x: e.x, y: yEnc, z: zP + 1.0, cor: e.corLuz, forca: 2.5, ligada: () => acesasEnc[idx] })
  }

  const meshPedra = bPedra.finalizar(T, matPedra, 'templo-fachada-pedra', { sombra: true, recebeSombra: true })
  const resBronze = bBronze.finalizar(T, { bronze: matBronze })
  if (meshPedra) grupo.add(meshPedra)
  grupo.add(resBronze.grupo)

  // 4. Portão de bronze em leque: 2 conjuntos laterais com 5 lâminas articuladas cada!
  // Pivô nas ombreiras inferiores (x = ±meia, y = y0, z = zP - 0.35)
  const folhas = []
  for (const lado of [-1, 1]) {
    const nLam = 5
    for (let k = 0; k < nLam; k++) {
      const bLam = new BancoMalhas()
      // Cada lâmina é um setor/raio comprido de bronze saindo do pivô (0, 0, 0) para o centro do vão
      const comp = meia * 1.12 + k * 0.48
      const angBase = (k / (nLam - 1)) * 1.02 // leque cobrindo de 0 rad (horizontal) até 1.02 rad (topo)
      const qL = criarQuadro(0, 0, k * 0.035 - 0.07, 0, 0, lado < 0 ? angBase : PI - angBase)
      // Haste principal + chapa em leque trabalhado
      addTabua(bLam, 'bronze', quadroEm(qL, comp * 0.5, 0, 0), comp, 0.72, 0.08, { segX: 3, rug: 0.008 })
      addTabua(bLam, 'bronze', quadroEm(qL, comp * 0.5, 0.36, 0.03), comp, 0.10, 0.06, { segX: 2 })
      addTabua(bLam, 'bronze', quadroEm(qL, comp * 0.5, -0.36, 0.03), comp, 0.10, 0.06, { segX: 2 })
      const resL = bLam.finalizar(T, { bronze: matBronze })
      const gLam = new T.Group()
      gLam.name = `portao-leque-${lado < 0 ? 'e' : 'd'}-${k}`
      gLam.position.set(lado * meia, y0 + 0.15, zP - 0.45)
      gLam.add(resL.grupo)
      grupo.add(gLam)
      folhas.push({ grupo: gLam, lado, peso: 0.55 + (k / (nLam - 1)) * 0.75 })
    }
  }

  return function atualizarPortao(t, jogo) {
    const abrir = jogo?.portao ?? 0
    for (let i = 0; i < folhas.length; i++) {
      const f = folhas[i]
      // Quando abrir vai a 1, as lâminas dobram em leque para fora/dentro do muro lateral!
      f.grupo.rotation.z = f.lado * (-abrir * 1.38 * f.peso)
    }
    for (let i = 0; i < gemasEnc.length; i++) {
      const g = gemasEnc[i]
      const on = Boolean(jogo?.perolas?.has?.(g.chave))
      acesasEnc[i] = on
      g.mat.emissiveIntensity = on ? (2.3 + sin(t * 2.5 + i) * 0.25) : 0.08
      g.mesh.scale.setScalar(on ? 1.05 : 0.72)
    }
  }
}

/** Bloco espesso de fachada (frente em zFrente, faces internas no vão, cosido até zTras). */
function addMuroCosido(b, x0, x1, y0, y1, zFrente, zTras, corFn) {
  const qId = (x, y, z) => [x, y, z]
  // Face frontal (+z, olhando para o recife/sul)
  addSuperficieArco(b, qId, 4, 4, (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, zFrente], corFn, { inverter: true })
  // Faces laterais do vão (espessura zFrente -> zTras, para quem passa pelo portão ver pedra espessa!)
  // Lateral direita (+x)
  addSuperficieArco(b, qId, 2, 3, (u, v) => [x1, y0 + (y1 - y0) * v, zFrente + (zTras - zFrente) * u], corFn, { inverter: true })
  // Lateral esquerda (-x)
  addSuperficieArco(b, qId, 2, 3, (u, v) => [x0, y0 + (y1 - y0) * v, zFrente + (zTras - zFrente) * u], corFn, { inverter: false })
  // Face inferior (-y, teto do vão do portão!)
  addSuperficieArco(b, qId, 3, 2, (u, v) => [x0 + (x1 - x0) * u, y0, zFrente + (zTras - zFrente) * v], corFn, { inverter: false })
  // Face superior (+y, piso do vão do portão!)
  addSuperficieArco(b, qId, 3, 2, (u, v) => [x0 + (x1 - x0) * u, y1, zFrente + (zTras - zFrente) * v], corFn, { inverter: true })
}

/** 12 pérolas miúdas em bolhas iridescentes (somem em jogo.miudas.has(i)). */
function construirMiudas(ctx, rng) {
  const { T, grupo } = ctx
  const n = MIUDAS.length
  if (n === 0) return () => {}

  const bBolha = new BancoCor()
  addEsferaArcoCor(bBolha, criarQuadro(0, 0, 0), 0.27, 0.27, 0.27, () => COR_PEDRA_CLARA, 12, 8)
  const geoBolha = bBolha.construirGeo(T)

  const bPer = new BancoCor()
  addEsferaArcoCor(bPer, criarQuadro(0, 0, 0), 0.13, 0.13, 0.13, () => COR_PEDRA_CLARA, 10, 7)
  const geoPer = bPer.construirGeo(T)

  const matBolha = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x3b6e82,
    emissive: 0x8ef2ff,
    emissiveIntensity: 1.25,
    roughness: 0.08,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }), 0.10, 1.85)
  const matPer = criarMatPerola(T, 0x5c5048, 0xffe4a8, 1.9, 0.24, 1.75)

  const meshBolha = new T.InstancedMesh(geoBolha, matBolha, n)
  meshBolha.name = 'miudas-bolhas'
  meshBolha.frustumCulled = false
  const meshPer = new T.InstancedMesh(geoPer, matPer, n)
  meshPer.name = 'miudas-perolas'
  meshPer.frustumCulled = false
  grupo.add(meshPer, meshBolha)

  const fases = MIUDAS.map(() => rng.faixa(0, PI * 2))
  const _mat = new T.Matrix4()
  const _pos = new T.Vector3()
  const _eul = new T.Euler()
  const _quat = new T.Quaternion()
  const _esc = new T.Vector3()

  return function atualizarMiudas(t, jogo) {
    for (let i = 0; i < n; i++) {
      const pega = Boolean(jogo?.miudas?.has?.(i))
      if (pega) {
        _pos.set(0, -999, 0)
        _esc.set(0, 0, 0)
        _quat.identity()
        _mat.compose(_pos, _quat, _esc)
      } else {
        const m = MIUDAS[i], f = fases[i]
        const fl = sin(t * 2.0 + f) * 0.12
        const sc = 1 + sin(t * 2.8 + f) * 0.06
        _pos.set(m.x, m.y + fl, m.z)
        _eul.set(0, t * 1.1 + f, 0, 'YXZ')
        _quat.setFromEuler(_eul)
        _esc.set(sc, sc, sc)
        _mat.compose(_pos, _quat, _esc)
      }
      meshPer.setMatrixAt(i, _mat)
      meshBolha.setMatrixAt(i, _mat)
    }
    meshPer.instanceMatrix.needsUpdate = true
    meshBolha.instanceMatrix.needsUpdate = true
  }
}
