// Peças de enigma e história do Coração Vulcânico:
// valvula (basalto com roda), engrenagem (8|12|16 dentes com passo idêntico e raio exposto),
// molde (5 silhuetas distintas + peça correspondente), balanca (2 pratos nivelados + pontos expostos)
// e porta (porta de madeira que virou jangada com dobradiça nova e prego queimado).
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './base8.js'

const { sin, cos, max, PI } = Math

const COR_BASALTO = hexLin(0x3a383c)
const COR_BASALTO_CL = hexLin(0x565258)
const COR_FERRO = hexLin(0x40444c)
const COR_BRONZE = hexLin(0xb8863c)
const COR_COBRE = hexLin(0xc47234)
const COR_PRATA = hexLin(0xb4bcc4)
const COR_MAD_PORTA = hexLin(0x7c5430)
const COR_MAD_VELHA = hexLin(0x52361e)
const COR_QUEIMADO = hexLin(0x1e1816)

// Módulo fixo para TODAS as engrenagens -> passo circular idêntico (PI * MODULO ~ 0,267 m)!
const MODULO_ENG = 0.085

/** Válvula de basalto com roda de ferro giratória. estado: { aberta 0..1 }. */
export function prepararValvula(T, m8) {
  const q0 = criarQuadro(0, 0, 0)
  const bBase = new BancoCor()
  // Pedestal hexagonal de basalto + corpo cilíndrico com flanges laterais (base em y = 0!)
  addTuboArcoCor(bBase, q0, [[0, 0, 0], [0, 0.35, 0], [0, 0.92, 0]], [0.74, 0.62, 0.46], 8, () => COR_BASALTO)
  addTuboArcoCor(bBase, quadroEm(q0, 0, 0.58, 0, 0, 0, PI * 0.5), [[0, -0.78, 0], [0, 0.78, 0]], [0.34, 0.34], 10, () => COR_BASALTO_CL)
  const geoBase = bBase.construirGeo(T)

  // Roda raiada de ferro (eixo + aro + 6 raios)
  const bRoda = new BancoCor()
  addTuboArcoCor(bRoda, q0, [[0, -0.25, 0], [0, 0.08, 0]], 0.09, 8, () => COR_FERRO)
  const ptsAro = []
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * PI * 2; ptsAro.push([cos(a) * 0.56, 0.08, -sin(a) * 0.56]) }
  addTuboArcoCor(bRoda, q0, ptsAro, 0.055, 7, () => COR_COBRE, { fecharIni: false, fecharFim: false })
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * PI * 2
    addTuboArcoCor(bRoda, q0, [[0, 0.08, 0], [cos(a) * 0.54, 0.08, -sin(a) * 0.54]], 0.036, 5, () => COR_FERRO)
  }
  const geoRoda = bRoda.construirGeo(T)

  return function criarValvula() {
    const grupo = new T.Group()
    grupo.name = 'peca-valvula'
    grupo.add(malhaPeca(T, geoBase, m8.basalto, 'valvula-base'))
    const roda = malhaPeca(T, geoRoda, m8.metalForja, 'valvula-roda')
    roda.position.set(0, 1.05, 0)
    grupo.add(roda)

    function atualizar(_t = 0, _dt = 0, estado = undefined) {
      const ab = lim(estado?.aberta ?? 0)
      roda.rotation.y = ab * PI * 3.0
      roda.position.y = 1.05 + ab * 0.14
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** Engrenagem de encaixe (dentes: 8 | 12 | 16) com passo idêntico e `raio` primitivo exposto. */
export function prepararEngrenagem(T, m8) {
  const cache = new Map()

  function montar(n) {
    if (cache.has(n)) return cache.get(n)
    const raio = (n * MODULO_ENG) * 0.5
    const rRaiz = raio - MODULO_ENG * 0.92
    const rAroInt = max(0.11, rRaiz * 0.66)
    const esp = 0.14
    const bEng = new BancoCor()
    const q0 = criarQuadro(0, 0, 0)

    // Aro em segmentos contínuos + n dentes trapezoidais no passo exato (base em y = 0..0,14 m!)
    const segL = (2 * PI * ((rRaiz + rAroInt) * 0.5)) / n
    const largDente = (PI * MODULO_ENG) * 0.48
    const altDente = MODULO_ENG * 1.65
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2
      const rMed = (rRaiz + rAroInt) * 0.5
      addCaixaBoleada(bEng, quadroEm(q0, cos(a) * rMed, esp * 0.5, -sin(a) * rMed, a), rRaiz - rAroInt + 0.02, esp, segL * 1.12, 0.015, COR_BRONZE)
      // Dente saliente ao longo do raio
      addCaixaBoleada(bEng, quadroEm(q0, cos(a) * (rRaiz + altDente * 0.45), esp * 0.5, -sin(a) * (rRaiz + altDente * 0.45), a), altDente, esp * 0.92, largDente, 0.016, COR_COBRE)
    }
    // Cubo central + 4 raios
    addTuboArcoCor(bEng, q0, [[0, 0, 0], [0, esp + 0.03, 0]], [0.12, 0.11], 10, () => COR_FERRO)
    const nRaios = n >= 16 ? 6 : 4
    for (let k = 0; k < nRaios; k++) {
      const a = (k / nRaios) * PI * 2
      addCaixaBoleada(bEng, quadroEm(q0, cos(a) * (rAroInt * 0.55), esp * 0.5, -sin(a) * (rAroInt * 0.55), a), rAroInt, esp * 0.65, 0.075, 0.012, COR_BRONZE)
    }

    const res = { geo: bEng.construirGeo(T), raio }
    cache.set(n, res)
    return res
  }

  return function criarEngrenagem(dentes = 12) {
    const n = dentes <= 9 ? 8 : (dentes >= 15 ? 16 : 12)
    const { geo, raio } = montar(n)
    const grupo = new T.Group()
    grupo.name = `peca-engrenagem-${n}`
    const mesh = malhaPeca(T, geo, m8.metalForja, `eng-${n}`)
    grupo.add(mesh)

    function atualizar(_t = 0, _dt = 0, estado = undefined) {
      mesh.rotation.y = estado?.angulo ?? 0
      mesh.position.y = estado?.encaixada ? 0 : 0.04
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, raio }
  }
}

/** Gera contorno 2D [x, z] bem distinto para cada uma das 5 formas de molde (forma 0..4). */
function contornoForma(forma) {
  const pts = []
  if (forma === 0) {
    // 0: Estrela de 4 pontas
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2, r = i % 2 === 0 ? 0.42 : 0.16
      pts.push([cos(a) * r, sin(a) * r])
    }
  } else if (forma === 1) {
    // 1: Lua crescente
    for (let i = 0; i <= 8; i++) { const a = -PI * 0.65 + (i / 8) * PI * 1.3; pts.push([cos(a) * 0.40 - 0.06, sin(a) * 0.40]) }
    for (let i = 8; i >= 0; i--) { const a = -PI * 0.52 + (i / 8) * PI * 1.04; pts.push([cos(a) * 0.28 + 0.10, sin(a) * 0.28]) }
  } else if (forma === 2) {
    // 2: Bigorna de ferreiro
    pts.push([-0.38, -0.26], [0.38, -0.26], [0.22, -0.06], [0.22, 0.10], [0.44, 0.24], [0.18, 0.28], [-0.36, 0.28], [-0.38, 0.12], [-0.22, 0.08], [-0.22, -0.06])
  } else if (forma === 3) {
    // 3: Escudo triangular apontado
    pts.push([-0.34, 0.34], [0.34, 0.34], [0.32, -0.04], [0, -0.42], [-0.32, -0.04])
  } else {
    // 4: Hexágono / gema facetada
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + PI / 6; pts.push([cos(a) * 0.38, sin(a) * 0.38]) }
  }
  return pts
}

/** Constrói geometria 3D extrudada (em Y = 0..alt) a partir de um polígono 2D fechado no plano XZ. */
function geoExtrudada(T, pts, alt) {
  const forma = new T.Shape()
  pts.forEach(([x, z], i) => (i === 0 ? forma.moveTo(x, -z) : forma.lineTo(x, -z)))
  forma.closePath()
  const geo = new T.ExtrudeGeometry(forma, { depth: alt, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 })
  geo.rotateX(-PI * 0.5)
  geo.translate(0, 0.02, 0)
  // Adiciona cor branca nos vértices para compatibilidade com m8.metalForja / basalto
  const n = geo.attributes.position.count
  const cor = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { cor[i * 3] = 0.72; cor[i * 3 + 1] = 0.52; cor[i * 3 + 2] = 0.24 }
  geo.setAttribute('color', new T.BufferAttribute(cor, 3))
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Molde de fundição (forma 0..4) e sua peça correspondente (`peca`). estado: { certo 0..1, quente 0..1 }. */
export function prepararMolde(T, m8) {
  const cache = [null, null, null, null, null]

  // Bloco de basalto do molde com bordas elevadas e cavidade central (base em y = 0, topo em y = 0,28 m)
  const bBloco = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  addCaixaBoleada(bBloco, quadroEm(q0, 0, 0.11, 0), 1.24, 0.22, 1.24, 0.04, COR_BASALTO)
  for (const [bx, bz, lx, lz] of [[0, 0.55, 1.24, 0.16], [0, -0.55, 1.24, 0.16], [0.55, 0, 0.16, 0.96], [-0.55, 0, 0.16, 0.96]]) {
    addCaixaBoleada(bBloco, quadroEm(q0, bx, 0.25, bz), lx, 0.10, lz, 0.02, COR_BASALTO_CL)
  }
  const geoBloco = bBloco.construirGeo(T)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const pts = contornoForma(idx)
    cache[idx] = {
      cavidade: geoExtrudada(T, pts, 0.04),
      peca: geoExtrudada(T, pts, 0.14),
    }
    return cache[idx]
  }

  return function criarMolde(forma = 0) {
    const idx = ((Math.round(Number(forma) || 0) % 5) + 5) % 5
    const g = montar(idx)

    const grupo = new T.Group()
    grupo.name = `peca-molde-${idx}`
    grupo.add(malhaPeca(T, geoBloco, m8.basalto, 'molde-bloco'))

    // Silhueta marcada no fundo da cavidade do molde (acende quente / certo com moderação!)
    const matCav = new T.MeshStandardMaterial({
      color: 0x382820, emissive: 0xd85a14, emissiveIntensity: 0.08 * m8.brilho, roughness: 0.45, metalness: 0.3,
    })
    const mCav = malhaPeca(T, g.cavidade, matCav, 'molde-cavidade', false)
    mCav.position.y = 0.205
    grupo.add(mCav)

    // Peça de encaixe correspondente (grupo próprio, base em y = 0!)
    const peca = new T.Group()
    peca.name = `peca-molde-item-${idx}`
    const matPeca = m8.metalForja.clone()
    matPeca.emissive = new T.Color(0xc85a12)
    matPeca.emissiveIntensity = 0
    peca.add(malhaPeca(T, g.peca, matPeca, `molde-peca-${idx}`))

    const cQuente = new T.Color(0xd85a14)
    const cCerto = new T.Color(0xe6a838)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const certo = lim(estado?.certo ?? 0)
      const quente = lim(estado?.quente ?? 0)
      const resp = 0.04 * sin(t * 1.8)
      matCav.emissive.copy(cQuente).lerp(cCerto, certo)
      matCav.emissiveIntensity = (0.06 + quente * 0.62 + certo * 0.48 + resp * (quente + certo)) * m8.brilho
      matPeca.emissiveIntensity = (quente * 0.45 + certo * 0.25) * m8.brilho
    }

    atualizar(0, 0, undefined)
    return { grupo, peca, atualizar }
  }
}

/** Balança de dois pratos para enigma de peso. estado: { inclina -1..1 }; expõe `pratos`. */
export function prepararBalanca(T, m8) {
  const q0 = criarQuadro(0, 0, 0)
  const bBase = new BancoCor()
  addCaixaBoleada(bBase, quadroEm(q0, 0, 0.14, 0), 1.15, 0.28, 0.78, 0.05, COR_BASALTO)
  addTuboArcoCor(bBase, q0, [[0, 0.24, 0], [0, 1.68, 0]], [0.14, 0.09], 8, () => COR_FERRO)
  addEsferaArcoCor(bBase, quadroEm(q0, 0, 1.72, 0), 0.13, 0.13, 0.13, () => COR_BRONZE, 10, 6)
  const geoBase = bBase.construirGeo(T)

  const bTrav = new BancoCor()
  addCaixaBoleada(bTrav, q0, 2.04, 0.10, 0.10, 0.025, COR_BRONZE)
  for (const sx of [-0.95, 0.95]) addEsferaArcoCor(bTrav, quadroEm(q0, sx, 0, 0), 0.075, 0.075, 0.075, () => COR_COBRE, 8, 5)
  const geoTrav = bTrav.construirGeo(T)

  // Prato suspenso por 3 hastes (pivô no gancho superior em y = 0 -> prato em y = -0,76 m)
  const bPrato = new BancoCor()
  addTuboArcoCor(bPrato, q0, [[0, -0.82, 0], [0, -0.74, 0]], [0.34, 0.44], 14, () => COR_BRONZE)
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2
    addTuboArcoCor(bPrato, q0, [[0, 0, 0], [cos(a) * 0.40, -0.75, -sin(a) * 0.40]], 0.018, 4, () => COR_FERRO)
  }
  const geoPrato = bPrato.construirGeo(T)

  return function criarBalanca() {
    const grupo = new T.Group()
    grupo.name = 'peca-balanca'
    grupo.add(malhaPeca(T, geoBase, m8.basalto, 'balanca-base'))

    const travessa = malhaPeca(T, geoTrav, m8.metalForja, 'balanca-travessa')
    travessa.position.set(0, 1.64, 0)
    grupo.add(travessa)

    const criarLado = (sx, nome) => {
      const susp = new T.Group()
      susp.position.set(sx * 0.95, 0, 0)
      susp.add(malhaPeca(T, geoPrato, m8.metalForja, `balanca-${nome}`))
      const ponto = new T.Object3D()
      ponto.name = `balanca-ponto-${nome}`
      ponto.position.set(0, -0.74, 0)
      susp.add(ponto)
      travessa.add(susp)
      return { susp, ponto }
    }
    const esq = criarLado(-1, 'esq')
    const dir = criarLado(1, 'dir')

    function atualizar(_t = 0, _dt = 0, estado = undefined) {
      const inc = lim(estado?.inclina ?? 0, -1, 1)
      const ang = -inc * 0.34
      travessa.rotation.z = ang
      // Mantém os dois pratos nivelados na horizontal!
      esq.susp.rotation.z = -ang
      dir.susp.rotation.z = -ang
    }

    atualizar(0, 0, undefined)
    const pratos = [esq.ponto, dir.ponto]
    return { grupo, atualizar, pratos, pontosPratos: pratos, pratoEsq: esq.ponto, pratoDir: dir.ponto }
  }
}

/** Porta de madeira que virou jangada (base em y = 0), com dobradiça nova brilhante e um prego queimado. */
export function prepararPorta(T, m8) {
  const q0 = criarQuadro(0, 0, 0)
  const bMad = new BancoCor()
  const bMetal = new BancoCor()
  const bPrego = new BancoCor()

  // 5 tábuas de carvalho gasto lado a lado (1,22 m x 2,16 m x 0,10 m, base em y = 0)
  for (let i = 0; i < 5; i++) {
    const lx = -0.48 + i * 0.24
    const cor = i % 2 === 0 ? COR_MAD_PORTA : COR_MAD_VELHA
    addCaixaBoleada(bMad, quadroEm(q0, lx, 0.05, 0), 0.225, 0.10, 2.16, 0.018,
      (nx, ny, nz) => (i === 4 && nz > 0.45 && nx > 0.0 ? mistCor(cor, COR_QUEIMADO, 0.72) : cor))
  }
  // 2 travessas transversais firmando a jangada
  for (const lz of [-0.72, 0.72]) {
    addCaixaBoleada(bMad, quadroEm(q0, 0, 0.125, lz), 1.18, 0.05, 0.20, 0.012, COR_MAD_VELHA)
  }

  // Dobradiça NOVA forjada pelo Brasa na borda esquerda (-x, reluzente e bem assentada!)
  for (const lz of [-0.62, 0.62]) {
    addCaixaBoleada(bMetal, quadroEm(q0, -0.42, 0.115, lz), 0.42, 0.032, 0.14, 0.008, COR_PRATA)
    addTuboArcoCor(bMetal, quadroEm(q0, -0.63, 0.11, lz, 0, PI * 0.5, 0), [[0, -0.10, 0], [0, 0.10, 0]], 0.032, 8, () => COR_BRONZE)
  }

  // Um prego queimado torto perto do canto dianteiro direito (+x, +z) com mancha escura ao redor
  addTuboArcoCor(bPrego, quadroEm(q0, 0.42, 0.09, 0.76, 0.2, 0.18, -0.15), [[0, 0, 0], [0, 0.16, 0]], [0.022, 0.018], 6, () => COR_QUEIMADO)
  addEsferaArcoCor(bPrego, quadroEm(q0, 0.44, 0.24, 0.79), 0.042, 0.016, 0.042, () => COR_QUEIMADO, 8, 4)

  const geoMad = bMad.construirGeo(T)
  const geoMetal = bMetal.construirGeo(T)
  const geoPrego = bPrego.construirGeo(T)

  return function criarPorta() {
    const grupo = new T.Group()
    grupo.name = 'peca-porta'
    grupo.add(malhaPeca(T, geoMad, m8.madeira, 'porta-tabuas'))
    grupo.add(malhaPeca(T, geoMetal, m8.metalForja, 'porta-dobradica'))
    grupo.add(malhaPeca(T, geoPrego, m8.ferro, 'porta-prego'))
    function atualizar() {}
    return { grupo, atualizar }
  }
}
