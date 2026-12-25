// Peças do Abismo Esquecido (Fase 12 — O Segredo das Oito Ilhas):
// farol() (17 m, meio partido, estado { luz }), coluna(v), elo() (1,1 m com runas, estado { quente, solto }),
// cristal(v), mesaDobra() (papel dobrado que abre, estado { abre }), arcoAurora() (8 encaixes, estado { luzes: 0..8 }).
import {
  Banco12, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './base12.js'

const { sin, cos, max, min, PI } = Math

const PEDRA_A = hexLin(0x74767e)
const PEDRA_B = hexLin(0x52555e)
const PEDRA_CL = hexLin(0x9a9aa2)
const COBRE_V = hexLin(0x3e6b62)
const FERRO_A = hexLin(0x4a4c54)
const FERRO_B = hexLin(0x303238)
const RUNA_QUENTE = hexLin(0xf4a836)
const PAPEL_A = hexLin(0xf4ebd2)
const PAPEL_B = hexLin(0xdacaa4)
const CRIST_A = hexLin(0x5e8cd4)
const CRIST_B = hexLin(0x9ac6f4)
const CRIST_C = hexLin(0x7e5eb8)

// As 8 cores das 8 ilhas para os 8 encaixes do Arco da Aurora!
const CORES_8_ILHAS = [
  0xeba844, // 1: Porto das Velas (âmbar)
  0x5ab864, // 2: Bosque da Névoa (esmeralda)
  0x3ec2c8, // 3: Fundo do Mar (turquesa)
  0xe8864c, // 4: Cozinha / Marés (coral)
  0xd65448, // 5: Forte / Valdora (rubi)
  0x78c8f4, // 6: Cordilheira de Cristal (gelo)
  0xf2d054, // 7: Arquipélago Celestial (ouro)
  0xdc9a52, // 8: Deserto dos Ecos (ocre)
]

/** 1) farol(): farol antigo de pedra com 17 m, meio partido, com lanterna (estado = { luz: 0..1 }). */
export function prepararFarol(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const bPedra = new Banco12()
  const bMetal = new Banco12()
  const bVidro = new Banco12()

  // Base em degraus (0..2,2 m) + torre afunilada de pedra até 13,6 m
  addTuboArcoCor(bPedra, q0, [[0, 0, 0], [0, 1.4, 0], [0, 2.2, 0]], [2.75, 2.55, 2.25], 12, () => PEDRA_B)
  addTuboArcoCor(bPedra, q0, [[0, 2.1, 0], [0.08, 7.6, -0.05], [-0.06, 13.6, 0.04]], [2.18, 1.72, 1.38], 12,
    (t) => (Math.floor(t * 9) % 2 === 0 ? PEDRA_A : PEDRA_B))
  // Trecho rachado/meio partido (blocos salientes e escombros no pé da torre)
  addCaixaBoleada(bPedra, quadroEm(q0, 1.45, 9.2, 0.85, 0.4, 0.25, -0.35), 0.72, 0.88, 0.65, 0.08, PEDRA_B)
  addCaixaBoleada(bPedra, quadroEm(q0, -1.75, 0.55, 1.85, 0.3, 0.12, 0.22), 1.15, 0.85, 0.95, 0.10, PEDRA_B)
  addCaixaBoleada(bPedra, quadroEm(q0, 2.15, 0.35, 1.25, -0.5, 0.1, -0.18), 0.85, 0.62, 0.78, 0.08, PEDRA_A)

  // Galeria de ferro (y = 13,6..14,4 m) + colunas da lanterna + cúpula de cobre meio torta (topo 17,0 m!)
  addTuboArcoCor(bPedra, q0, [[0, 13.4, 0], [0, 13.95, 0]], [1.45, 1.88], 12, () => PEDRA_CL)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    addTuboArcoCor(bMetal, q0, [[cos(a) * 1.72, 13.95, sin(a) * 1.72], [cos(a) * 1.72, 14.75, sin(a) * 1.72]], 0.055, 5, () => FERRO_A)
    if (i < 6) { // 2 hastes partidas na lanterna!
      addTuboArcoCor(bMetal, q0, [[cos(a) * 1.12, 13.95, sin(a) * 1.12], [cos(a) * 1.08, 15.65, sin(a) * 1.08]], 0.07, 5, () => FERRO_B)
    }
  }
  addTuboArcoCor(bMetal, quadroEm(q0, 0.08, 15.65, -0.05, 0, 0.09, -0.08),
    [[0, 0, 0], [0, 0.78, 0], [0, 1.35, 0]], [1.32, 0.88, 0.08], 12, () => COBRE_V)

  // Núcleo luminoso da lanterna
  addEsferaArcoCor(bVidro, quadroEm(q0, 0, 14.82, 0), 0.82, 0.78, 0.82, () => RUNA_QUENTE, 10, 6)

  // Feixe cônico suave giratório quando a lanterna acende
  const bFeixe = new Banco12()
  addTuboArcoCor(bFeixe, q0, [[0, 0, 0.5], [0, -0.8, 13.5]], [0.55, 3.2], 10, () => RUNA_QUENTE, { fecharIni: false, fecharFim: false })

  const geoPedra = bPedra.construirGeo(T)
  const geoMetal = bMetal.construirGeo(T)
  const geoVidro = bVidro.construirGeo(T)
  const geoFeixe = bFeixe.construirGeo(T)

  return function criarFarol() {
    const grupo = new T.Group()
    grupo.name = 'fase12-farol'
    grupo.add(malhaPeca(T, geoPedra, m12.pedra, 'farol-torre'))
    grupo.add(malhaPeca(T, geoMetal, m12.ferro, 'farol-cupula'))

    const matVid = m12.luz.clone()
    const vidro = malhaPeca(T, geoVidro, matVid, 'farol-lanterna', false)
    grupo.add(vidro)

    const matFeixe = new T.MeshBasicMaterial({
      color: 0xf6cf78, transparent: true, opacity: 0.0, depthWrite: false, side: T.DoubleSide,
    })
    const feixe = malhaPeca(T, geoFeixe, matFeixe, 'farol-feixe', false)
    feixe.position.set(0, 14.82, 0)
    feixe.visible = false
    grupo.add(feixe)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const luz = lim(Number.isFinite(estado?.luz) ? estado.luz : 0)
      matVid.emissiveIntensity = (0.12 + luz * 1.45) * m12.brilho
      feixe.visible = luz > 0.04
      if (feixe.visible) {
        feixe.rotation.y = tt * 0.55
        matFeixe.opacity = luz * 0.22 * m12.brilho
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** 2) coluna(v): coluna partida do abismo (~1,3 x 3,2..5,2 m, 3 variações). */
export function prepararColuna(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(v) {
    if (cache[v]) return cache[v]
    const b = new Banco12()
    const alt = 3.2 + v * 1.05
    addCaixaBoleada(b, quadroEm(q0, 0, 0.22, 0), 1.32, 0.44, 1.32, 0.07, PEDRA_B)
    addTuboArcoCor(b, q0, [[0, 0.40, 0], [0.05 * (v - 1), alt - 0.18, 0]], [0.46, 0.42], 12,
      (t) => mistCor(PEDRA_B, PEDRA_A, t), { estrias: 10, ampEstria: 0.04 })
    addEsferaArcoCor(b, quadroEm(q0, 0.06 * (v - 1), alt - 0.08, 0), 0.44, 0.26, 0.42, () => PEDRA_CL, 8, 5)
    // Pedra tombada no chão ao lado
    addTuboArcoCor(b, quadroEm(q0, 0.85, 0.38, 0.35 * (v - 1), 0.5 + v, 0, PI * 0.5),
      [[0, -0.52, 0], [0, 0.52, 0]], 0.38, 10, () => PEDRA_B)
    cache[v] = b.construirGeo(T)
    return cache[v]
  }

  return function criarColuna(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const grupo = new T.Group()
    grupo.name = `fase12-coluna-${idx}`
    grupo.add(malhaPeca(T, montar(idx), m12.pedra, 'coluna-malha'))
    return { grupo, atualizar() {} }
  }
}

/** 3) elo(): elo de corrente de 1,1 m com runas (estado = { quente: 0..1, solto: 0..1 }). */
export function prepararElo(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  // Elo dividido em duas metades em U (altura total 1,1 m, largura 0,68 m) para se separar quando solto!
  const criarMetade = (dirY) => {
    const bFer = new Banco12()
    const bRun = new Banco12()
    const pts = []
    for (let i = 0; i <= 10; i++) {
      const u = i / 10
      const a = u * PI
      pts.push([cos(a) * 0.24, dirY * (0.20 + sin(a) * 0.25), 0])
    }
    addTuboArcoCor(bFer, q0, pts, 0.095, 10, () => FERRO_A)
    // Runas gravadas em relevo nos dois lados da haste
    for (const sz of [-0.095, 0.095]) {
      for (const sx of [-0.24, 0.24]) {
        addCaixaBoleada(bRun, quadroEm(q0, sx, dirY * 0.22, sz, 0, 0, sx > 0 ? 0.35 : -0.35), 0.045, 0.18, 0.025, 0.008, RUNA_QUENTE)
      }
    }
    return { geoFer: bFer.construirGeo(T), geoRun: bRun.construirGeo(T) }
  }

  const mSup = criarMetade(1)
  const mInf = criarMetade(-1)

  return function criarElo() {
    const grupo = new T.Group()
    grupo.name = 'fase12-elo'
    const centro = new T.Group()
    centro.position.set(0, 0.55, 0)

    const matFer = m12.ferro.clone()
    const matRun = m12.luz.clone()

    const sup = new T.Group()
    sup.add(malhaPeca(T, mSup.geoFer, matFer, 'elo-sup'), malhaPeca(T, mSup.geoRun, matRun, 'elo-runa-sup', false))
    const inf = new T.Group()
    inf.add(malhaPeca(T, mInf.geoFer, matFer, 'elo-inf'), malhaPeca(T, mInf.geoRun, matRun, 'elo-runa-inf', false))
    centro.add(sup, inf)
    grupo.add(centro)

    let qAt = 0, sAt = 0
    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const qAlvo = lim(Number.isFinite(estado?.quente) ? estado.quente : 0)
      const sAlvo = lim(Number.isFinite(estado?.solto) ? estado.solto : 0)
      const k = d > 0 ? min(1, d * 5.0) : 1
      qAt += (qAlvo - qAt) * k
      sAt += (sAlvo - sAt) * k

      matFer.emissive.setHex(0xc85418)
      matFer.emissiveIntensity = qAt * 0.55 * m12.brilho
      matRun.emissiveIntensity = (0.18 + qAt * 1.35 + sin(tt * 3.0) * 0.08 * qAt) * m12.brilho

      sup.position.set(sAt * 0.16, sAt * 0.24, 0)
      sup.rotation.z = -sAt * 0.42
      inf.position.set(-sAt * 0.16, -sAt * 0.14, 0)
      inf.rotation.z = sAt * 0.35
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** 4) cristal(v): aglomerado de cristais do abismo (~1,6 x 2,4..3,2 m, 3 variações). */
export function prepararCristal(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(v) {
    if (cache[v]) return cache[v]
    const b = new Banco12()
    const corTopo = v === 0 ? CRIST_B : (v === 1 ? CRIST_C : hexLin(0x64d2c8))
    const pontas = [
      [0, 0, 2.35 + v * 0.42, 0.34, 0.05, -0.04],
      [-0.42, 0.22, 1.55 + v * 0.22, 0.24, 0.22, 0.26],
      [0.44, -0.18, 1.72 + v * 0.18, 0.26, -0.18, -0.24],
      [0.08, 0.42, 1.15, 0.20, 0.30, -0.10],
    ]
    for (const [dx, dz, h, r, rx, rz] of pontas) {
      addTuboArcoCor(b, quadroEm(q0, dx, 0, dz, 0, rx, rz),
        [[0, 0, 0], [0, h * 0.72, 0], [0, h, 0]], [r, r * 0.88, 0.02], 6,
        (t) => mistCor(CRIST_A, corTopo, t))
    }
    cache[v] = b.construirGeo(T)
    return cache[v]
  }

  return function criarCristal(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const grupo = new T.Group()
    grupo.name = `fase12-cristal-${idx}`
    grupo.add(malhaPeca(T, montar(idx), m12.cristal, 'cristal-malha'))
    return { grupo, atualizar() {} }
  }
}

/** 5) mesaDobra(): mesa de pedra (~2,2 x 1,05 x 1,6 m) com papel dobrado que abre (estado = { abre: 0..1 }). */
export function prepararMesaDobra(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const bMesa = new Banco12()
  // Pedestal chanfrado + tampo de pedra largo em y = 1,02 m
  addCaixaBoleada(bMesa, quadroEm(q0, 0, 0.14, 0), 1.85, 0.28, 1.35, 0.06, PEDRA_B)
  addCaixaBoleada(bMesa, quadroEm(q0, 0, 0.56, 0), 1.25, 0.64, 0.92, 0.08, PEDRA_A)
  addCaixaBoleada(bMesa, quadroEm(q0, 0, 0.96, 0), 2.20, 0.16, 1.56, 0.05, PEDRA_CL)
  const geoMesa = bMesa.construirGeo(T)

  // 3 folhas do papel dobrado (centro fixo, aba esquerda e aba direita dobradas por cima!)
  const criarAba = (ox) => {
    const b = new Banco12()
    addSuperficieArco(b, q0, 4, 4, (u, v) => [ox + u * 0.44, 0.008 * sin(u * PI), (v - 0.5) * 0.78],
      (u, v) => mistCor(PAPEL_B, PAPEL_A, 0.5 + 0.35 * sin(u * PI) * sin(v * PI)), { inverter: false })
    return b.construirGeo(T)
  }
  const geoCentro = criarAba(-0.22)
  const geoAbaD = criarAba(0) // pivô em x = 0, estende para +0,44
  const geoAbaE = criarAba(-0.44) // pivô em x = 0, estende para -0,44

  return function criarMesaDobra() {
    const grupo = new T.Group()
    grupo.name = 'fase12-mesa-dobra'
    grupo.add(malhaPeca(T, geoMesa, m12.pedra, 'mesa-pedra'))

    const papel = new T.Group()
    papel.position.set(0, 1.055, 0)
    papel.add(malhaPeca(T, geoCentro, m12.pano, 'papel-centro', false))

    const abaE = new T.Group()
    abaE.position.set(-0.22, 0.004, 0)
    abaE.add(malhaPeca(T, geoAbaE, m12.pano, 'papel-esq', false))

    const abaD = new T.Group()
    abaD.position.set(0.22, 0.008, 0)
    abaD.add(malhaPeca(T, geoAbaD, m12.pano, 'papel-dir', false))

    papel.add(abaE, abaD)
    grupo.add(papel)

    let ab = 0
    function atualizar(_t = 0, dt = 0, estado = undefined) {
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const alvo = lim(Number.isFinite(estado?.abre) ? estado.abre : 0)
      ab += (alvo - ab) * (d > 0 ? min(1, d * 4.5) : 1)
      // Fechado (ab = 0): abas dobradas por cima (PI - 0,08 rad); aberto (ab = 1): plano em 0 rad!
      abaE.rotation.z = -(1 - ab) * (PI - 0.10)
      abaD.rotation.z = (1 - ab) * (PI - 0.14)
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** 6) arcoAurora(): arco final (~9,6 x 8,8 x 2,2 m) com oito encaixes de luz (estado = { luzes: 0..8 }). */
export function prepararArcoAurora(T, m12) {
  const q0 = criarQuadro(0, 0, 0)
  const bPedra = new Banco12()

  // Duas grandes bases + arco monumental em ferradura suave (vão livre 6,2 x 6,8 m)
  for (const sx of [-1, 1]) {
    addCaixaBoleada(bPedra, quadroEm(q0, sx * 3.85, 0.55, 0), 2.1, 1.1, 2.2, 0.12, PEDRA_B)
  }
  const ptsArco = []
  const raiosArco = []
  for (let i = 0; i <= 20; i++) {
    const u = i / 20
    const a = PI - u * PI
    ptsArco.push([cos(a) * 3.85, 0.8 + sin(a) * 7.25, 0])
    raiosArco.push(0.88 - sin(u * PI) * 0.18)
  }
  addTuboArcoCor(bPedra, q0, ptsArco, raiosArco, 12, (t) => mistCor(PEDRA_B, PEDRA_CL, sin(t * PI) * 0.7 + 0.2))

  // 8 molduras/encaixes ao longo da curva do arco (visíveis dos dois lados!)
  const posEncaixes = []
  for (let i = 0; i < 8; i++) {
    const u = (i + 0.85) / 8.7
    const a = PI - u * PI
    const ex = cos(a) * 3.85
    const ey = 0.8 + sin(a) * 7.25
    posEncaixes.push([ex, ey])
    addEsferaArcoCor(bPedra, quadroEm(q0, ex, ey, 0), 0.36, 0.36, 0.84, () => PEDRA_B, 9, 5)
  }
  const geoPedra = bPedra.construirGeo(T)

  const bGema = new Banco12()
  addEsferaArcoCor(bGema, q0, 0.24, 0.24, 0.90, () => PAPEL_A, 9, 6)
  const geoGema = bGema.construirGeo(T)

  // Véu de aurora dentro do arco (acende suavemente quando as 8 luzes se completam!)
  const bVeu = new Banco12()
  addSuperficieArco(bVeu, q0, 12, 8, (u, v) => {
    const a = PI - u * PI
    const r = 1.6 + v * 1.9
    return [cos(a) * r, 0.9 + sin(a) * r * 1.85, sin(u * PI * 3) * 0.18]
  }, (u) => mistCor(CRIST_B, hexLin(0x78e0a8), u), { inverter: false })
  const geoVeu = bVeu.construirGeo(T)

  return function criarArcoAurora() {
    const grupo = new T.Group()
    grupo.name = 'fase12-arco-aurora'
    grupo.add(malhaPeca(T, geoPedra, m12.pedra, 'arco-pedra'))

    const encaixes = posEncaixes.map(([ex, ey], i) => {
      const mat = new T.MeshStandardMaterial({
        color: CORES_8_ILHAS[i],
        emissive: CORES_8_ILHAS[i],
        emissiveIntensity: 0.06,
        roughness: 0.26,
      })
      const g = malhaPeca(T, geoGema, mat, `arco-luz-${i + 1}`, false)
      g.position.set(ex, ey, 0)
      grupo.add(g)
      return { malha: g, mat }
    })

    const matVeu = new T.MeshBasicMaterial({
      color: 0xa2ece0, vertexColors: true, transparent: true, opacity: 0.0,
      depthWrite: false, side: T.DoubleSide,
    })
    const veu = malhaPeca(T, geoVeu, matVeu, 'arco-veu', false)
    veu.visible = false
    grupo.add(veu)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const nLuzes = max(0, min(8, Math.round(Number(estado?.luzes) || 0)))
      for (let i = 0; i < 8; i++) {
        const acesa = i < nLuzes
        const pulso = 0.90 + sin(tt * 2.4 + i * 0.8) * 0.10
        encaixes[i].mat.emissiveIntensity = (acesa ? 1.25 * pulso : 0.05) * m12.brilho
        const s = acesa ? 1.0 + 0.08 * pulso : 0.86
        encaixes[i].malha.scale.set(s, s, 1)
      }
      const cheia = nLuzes >= 8
      veu.visible = cheia
      if (cheia) matVeu.opacity = (0.28 + sin(tt * 1.8) * 0.06) * m12.brilho
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
