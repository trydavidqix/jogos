// Pontes estreitas, roda de equilíbrio, enigmas celestes e vara voadora (Fase 10 — O Segredo das Oito Ilhas):
// - ponte(tipo 0..3): reta (0), curva (1), partida (2), balanço (3). Expõe linhaMeio, pontoMeio, largura, entrada, saida.
// - roda(): roda grande de madeira para se equilibrar em cima. estado { gira, inclina -1..1 }. Expõe pes, peEsq, peDir.
// - astrolabio(): três anéis em passos de 45°. estado { aneis: [a,b,c], certo 0..1 }. Expõe passo.
// - espelho(): espelho d'água de pedra com desenho invertido. estado { angulo, luz 0..1 }.
// - varinha(): vara voadora de pescador com rasto. estado { velocidade 0..1, inclina }. Expõe assento, maos, rasto.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca, criarMatEspelhoAgua,
} from './base10.js'

const { sin, cos, PI } = Math

const COR_MAD_A = hexLin(0x88603a)
const COR_MAD_B = hexLin(0x624226)
const COR_CORDA = hexLin(0xc2a472)
const COR_FERRO_P = hexLin(0x40444c)
const COR_LATAO_P = hexLin(0xd2a244)
const COR_PEDRA_P = hexLin(0x746b62)
const COR_CORTICA = hexLin(0xb88c58)
const COR_BAMBU = hexLin(0xc6a054)
const COR_OURO_P = hexLin(0xf0c25a)

const LARG_PONTE = 1.60
const COMP_PONTE = 8.00
const Y_PISO = 0.22
const R_PONTE_CURVA = COMP_PONTE / (PI * 0.25) // curva suave de 45° com arco exato de 8,0 m!

/** 1) Troços estreitos de ponte acima das nuvens (0 reta, 1 curva, 2 partida, 3 balanço). */
export function prepararPonte(T, m10) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null, null]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bMad = new BancoCor()
    const bCorda = new BancoCor()
    const bFixo = new BancoCor() // pilares fixos no chão para tipo 3 (balanço)
    const hw = LARG_PONTE * 0.5
    let saida = { x: 0, y: Y_PISO, z: COMP_PONTE, rumo: 0 }
    let pontoMeio = (u) => ({ x: 0, y: Y_PISO, z: u * COMP_PONTE })

    if (idx === 1) {
      // Tipo 1 — Curva suave de 45° (arco exato de 8,0 m!)
      const angTot = PI * 0.25
      const ptC = (a, lado, y) => [
        R_PONTE_CURVA * (1 - cos(a)) + cos(a) * lado,
        y,
        R_PONTE_CURVA * sin(a) - sin(a) * lado,
      ]
      saida = {
        x: R_PONTE_CURVA * (1 - cos(angTot)),
        y: Y_PISO,
        z: R_PONTE_CURVA * sin(angTot),
        rumo: angTot,
      }
      pontoMeio = (u) => {
        const a = u * angTot
        return { x: R_PONTE_CURVA * (1 - cos(a)), y: Y_PISO, z: R_PONTE_CURVA * sin(a) }
      }
      // 16 tábuas radiais ao longo da curva + duas vigas laterais contínuas + corrimãos de corda
      for (let k = 0; k < 16; k++) {
        const a = ((k + 0.5) / 16) * angTot
        const p = ptC(a, 0, Y_PISO - 0.06)
        addCaixaBoleada(bMad, criarQuadro(p[0], p[1], p[2], a), LARG_PONTE, 0.12, 0.44, 0.02,
          k % 2 === 0 ? COR_MAD_A : COR_MAD_B)
      }
      for (const sx of [-1, 1]) {
        const viga = [], corda = []
        for (let k = 0; k <= 10; k++) {
          const a = (k / 10) * angTot
          viga.push(ptC(a, sx * (hw - 0.10), 0.06))
          corda.push(ptC(a, sx * (hw + 0.02), Y_PISO + 0.88 - sin((k / 10) * PI) * 0.14))
        }
        addTuboArcoCor(bMad, q0, viga, 0.085, 6, () => COR_MAD_B)
        addTuboArcoCor(bCorda, q0, corda, 0.032, 5, () => COR_CORDA)
        for (const f of [0, 0.5, 1]) {
          const p0 = ptC(f * angTot, sx * (hw + 0.02), 0)
          const p1 = ptC(f * angTot, sx * (hw + 0.02), Y_PISO + 0.96)
          addTuboArcoCor(bMad, q0, [p0, p1], 0.06, 6, () => COR_MAD_B)
        }
      }
    } else if (idx === 2) {
      // Tipo 2 — Ponte partida: tábuas centrais quebradas, vigas laterais contínuas (sem peças soltas a flutuar!)
      for (const sx of [-1, 1]) {
        addCaixaBoleada(bMad, quadroEm(q0, sx * (hw - 0.12), 0.08, COMP_PONTE * 0.5), 0.22, 0.16, COMP_PONTE, 0.02, COR_MAD_B)
        for (const sz of [0.15, 4.0, 7.85]) {
          addTuboArcoCor(bMad, q0, [[sx * hw, 0, sz], [sx * hw, Y_PISO + 0.95, sz]], 0.06, 6, () => COR_MAD_B)
        }
        // Corda partida pendurada dos postes
        addTuboArcoCor(bCorda, q0, [[sx * hw, Y_PISO + 0.88, 0.15], [sx * hw, Y_PISO + 0.60, 2.2], [sx * hw, Y_PISO + 0.20, 3.1]], 0.030, 5, () => COR_CORDA)
        addTuboArcoCor(bCorda, q0, [[sx * hw, Y_PISO + 0.88, 7.85], [sx * hw, Y_PISO + 0.62, 5.8], [sx * hw, Y_PISO + 0.22, 4.9]], 0.030, 5, () => COR_CORDA)
      }
      for (let k = 0; k < 16; k++) {
        const lz = 0.25 + k * 0.50
        if (k === 6 || k === 7 || k === 10) {
          // Tábua quebrada: tocos presos às duas vigas laterais (passagem apertada no meio!)
          for (const sx of [-1, 1]) {
            addCaixaBoleada(bMad, quadroEm(q0, sx * (hw - 0.24), Y_PISO - 0.06, lz), 0.44, 0.12, 0.42, 0.02, COR_MAD_A)
          }
        } else {
          addCaixaBoleada(bMad, quadroEm(q0, 0, Y_PISO - 0.06, lz), LARG_PONTE, 0.12, 0.44, 0.02,
            k % 2 === 0 ? COR_MAD_A : COR_MAD_B)
        }
      }
    } else if (idx === 3) {
      // Tipo 3 — Ponte de balanço: pórticos fixos nas pontas em y = 0 + vigas superiores ligando os dois pórticos!
      for (const sz of [0.18, COMP_PONTE - 0.18]) {
        for (const sx of [-1, 1]) {
          addTuboArcoCor(bFixo, q0, [[sx * (hw + 0.24), 0, sz], [sx * (hw + 0.16), 2.35, sz]], [0.11, 0.08], 6, () => COR_MAD_B)
        }
        addTuboArcoCor(bFixo, q0, [[-(hw + 0.20), 2.32, sz], [hw + 0.20, 2.32, sz]], 0.08, 6, () => COR_MAD_B)
      }
      // Cabos longitudinais no alto ligando os dois pórticos para sustentar todas as cordas verticais (nada solto!)
      for (const sx of [-1, 1]) {
        addTuboArcoCor(bFixo, q0, [[sx * (hw + 0.14), 2.32, 0.18], [sx * (hw + 0.14), 2.32, COMP_PONTE - 0.18]], 0.055, 6, () => COR_MAD_A)
      }
      // Tabuleiro + cordas suspensas no grupo móvel (pivô no alto em y = 2,30 m!)
      for (const sx of [-1, 1]) {
        addCaixaBoleada(bMad, quadroEm(q0, sx * (hw - 0.10), Y_PISO - 2.30 - 0.12, COMP_PONTE * 0.5), 0.18, 0.14, COMP_PONTE - 0.16, 0.02, COR_MAD_B)
        for (const sz of [0.35, 2.65, 5.35, 7.65]) {
          addTuboArcoCor(bCorda, q0, [[sx * hw, Y_PISO - 2.30, sz], [sx * (hw + 0.14), 0.02, sz]], 0.028, 5, () => COR_CORDA)
        }
      }
      for (let k = 0; k < 15; k++) {
        const lz = 0.45 + k * 0.50
        addCaixaBoleada(bMad, quadroEm(q0, 0, Y_PISO - 2.30 - 0.06, lz), LARG_PONTE, 0.12, 0.44, 0.02,
          k % 2 === 0 ? COR_MAD_A : COR_MAD_B)
      }
    } else {
      // Tipo 0 (padrão) — Ponte estreita reta (8,0 m)
      for (const sx of [-1, 1]) {
        addCaixaBoleada(bMad, quadroEm(q0, sx * (hw - 0.10), 0.08, COMP_PONTE * 0.5), 0.18, 0.16, COMP_PONTE, 0.02, COR_MAD_B)
        for (const sz of [0.15, 4.0, 7.85]) {
          addTuboArcoCor(bMad, q0, [[sx * hw, 0, sz], [sx * hw, Y_PISO + 0.94, sz]], 0.06, 6, () => COR_MAD_B)
        }
        addTuboArcoCor(bCorda, q0, [
          [sx * hw, Y_PISO + 0.88, 0.15], [sx * hw, Y_PISO + 0.72, 2.0], [sx * hw, Y_PISO + 0.88, 4.0],
          [sx * hw, Y_PISO + 0.72, 6.0], [sx * hw, Y_PISO + 0.88, 7.85],
        ], 0.032, 5, () => COR_CORDA)
      }
      for (let k = 0; k < 16; k++) {
        const lz = 0.25 + k * 0.50
        addCaixaBoleada(bMad, quadroEm(q0, 0, Y_PISO - 0.06, lz), LARG_PONTE, 0.12, 0.44, 0.02,
          k % 2 === 0 ? COR_MAD_A : COR_MAD_B)
      }
    }

    const linhaMeio = []
    for (let i = 0; i <= 8; i++) linhaMeio.push(pontoMeio(i / 8))

    cache[idx] = {
      geoMad: bMad.construirGeo(T),
      geoCorda: bCorda.construirGeo(T),
      geoFixo: bFixo.construirGeo(T),
      saida,
      pontoMeio,
      linhaMeio,
    }
    return cache[idx]
  }

  return function criarPonte(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 4) + 4) % 4
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-ponte-${idx}`

    let balancoGrp = null
    if (idx === 3) {
      if (g.geoFixo) grupo.add(malhaPeca(T, g.geoFixo, m10.madeira, 'ponte-porticos'))
      balancoGrp = new T.Group()
      balancoGrp.position.set(0, 2.30, 0)
      if (g.geoMad) balancoGrp.add(malhaPeca(T, g.geoMad, m10.madeira, 'ponte-tab'))
      if (g.geoCorda) balancoGrp.add(malhaPeca(T, g.geoCorda, m10.pano, 'ponte-corda'))
      grupo.add(balancoGrp)
    } else {
      if (g.geoMad) grupo.add(malhaPeca(T, g.geoMad, m10.madeira, 'ponte-tab'))
      if (g.geoCorda) grupo.add(malhaPeca(T, g.geoCorda, m10.pano, 'ponte-corda'))
    }

    const entrada = { x: 0, y: Y_PISO, z: 0, rumo: 0 }
    const saida = { ...g.saida }

    function atualizar(t = 0) {
      const tt = Number.isFinite(t) ? t : 0
      if (balancoGrp) balancoGrp.rotation.z = sin(tt * 1.45) * 0.12
    }

    atualizar(0)
    return {
      grupo,
      atualizar,
      largura: LARG_PONTE,
      entrada,
      saida,
      linhaMeio: g.linhaMeio.map((p) => ({ ...p })),
      pontoMeio: g.pontoMeio,
    }
  }
}

/** 2) Roda grande de madeira (diâmetro 1,60 m, base em y = 0) onde o menino se equilibra em cima. */
export function prepararRoda(T, m10) {
  const q0 = criarQuadro(0, 0, 0)
  const RAIO = 0.80 // diâmetro 1,60 m, topo exato em y = 1,60 m!
  const LARG = 0.42

  // Aro largo de madeira + 8 raios robustos (pivô no centro da roda [0, 0.80, 0])
  const bMad = new BancoCor()
  // Anel externo (superfície cilíndrica + laterais fechadas construídas com 16 aduelas encostadas!)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2
    const rm = RAIO - 0.08
    addCaixaBoleada(bMad, criarQuadro(0, sin(a) * rm, cos(a) * rm, 0, -a, 0),
      LARG, 0.16, 0.34, 0.015, i % 2 === 0 ? COR_MAD_A : COR_MAD_B)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    addTuboArcoCor(bMad, q0, [[0, 0, 0], [0, sin(a) * (RAIO - 0.10), cos(a) * (RAIO - 0.10)]], 0.055, 6, () => COR_MAD_B)
  }
  const geoMad = bMad.construirGeo(T)

  // Cinta de ferro nas bordas + cubo de latão
  const bMetal = new BancoCor()
  addTuboArcoCor(bMetal, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.25, 0], [0, 0.25, 0]], 0.18, 12, () => COR_LATAO_P)
  for (const sx of [-LARG * 0.48, LARG * 0.48]) {
    const pts = []
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * PI * 2
      pts.push([sx, sin(a) * (RAIO - 0.01), cos(a) * (RAIO - 0.01)])
    }
    addTuboArcoCor(bMetal, q0, pts, 0.022, 5, () => COR_FERRO_P, { fecharIni: false, fecharFim: false })
  }
  const geoMetal = bMetal.construirGeo(T)

  return function criarRoda() {
    const grupo = new T.Group()
    grupo.name = 'peca-roda'

    // Pivô de inclinação na base (y = 0) para a roda tombar sem levantar do chão!
    const inclGrp = new T.Group()
    const giroGrp = new T.Group()
    giroGrp.position.set(0, RAIO, 0)
    giroGrp.add(malhaPeca(T, geoMad, m10.madeira, 'roda-madeira'))
    giroGrp.add(malhaPeca(T, geoMetal, m10.latao, 'roda-metal'))
    inclGrp.add(giroGrp)

    // Pontos dos pés no topo da roda (não giram com a roda, mas acompanham inclina!)
    const pes = new T.Object3D()
    pes.name = 'roda-pes'
    pes.position.set(0, RAIO * 2, 0)
    const peEsq = new T.Object3D()
    peEsq.name = 'roda-pe-esq'
    peEsq.position.set(0.11, RAIO * 2, 0)
    const peDir = new T.Object3D()
    peDir.name = 'roda-pe-dir'
    peDir.position.set(-0.11, RAIO * 2, 0)
    inclGrp.add(pes, peEsq, peDir)

    grupo.add(inclGrp)

    function atualizar(_t = 0, _dt = 0, estado = undefined) {
      const gira = Number.isFinite(estado?.gira) ? estado.gira : 0
      const incl = lim(Number.isFinite(estado?.inclina) ? estado.inclina : 0, -1, 1)
      giroGrp.rotation.x = gira
      inclGrp.rotation.z = -incl * 0.28
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, raio: RAIO, pes, peEsq, peDir }
  }
}

/** 3) Astrolábio celeste com três anéis em passos de 45°. estado { aneis: [a,b,c], certo 0..1 }. */
export function prepararAstrolabio(T, m10) {
  const q0 = criarQuadro(0, 0, 0)
  const PASSO = PI * 0.25

  // Pedestal de pedra + haste central de latão tocando y = 0 (centro dos anéis em y = 2,05 m)
  const bBase = new BancoCor()
  addTuboArcoCor(bBase, q0, [[0, 0, 0], [0, 0.35, 0], [0, 0.72, 0]], [1.15, 0.96, 0.72], 8, () => COR_PEDRA_P)
  addTuboArcoCor(bBase, q0, [[0, 0.70, 0], [0, 0.94, 0], [0, 2.05, 0]], [0.58, 0.22, 0.08], 10, () => COR_LATAO_P)
  const geoBase = bBase.construirGeo(T)

  function geoAnel(r, esp, cor) {
    const b = new BancoCor()
    const pts = []
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * PI * 2
      pts.push([sin(a) * r, cos(a) * r, 0])
    }
    addTuboArcoCor(b, q0, pts, esp, 7, () => cor, { fecharIni: false, fecharFim: false })
    // 8 pinos marcando os passos de 45° + ponteiro principal no topo!
    for (let i = 0; i < 8; i++) {
      const a = i * PASSO
      const tam = i === 0 ? esp * 1.9 : esp * 1.1
      addEsferaArcoCor(b, quadroEm(q0, sin(a) * (r + esp), cos(a) * (r + esp), 0), tam, tam, tam, () => COR_OURO_P, 6, 4)
    }
    return b.construirGeo(T)
  }
  const geoA0 = geoAnel(1.18, 0.085, COR_LATAO_P)
  const geoA1 = geoAnel(0.92, 0.075, COR_MAD_A)
  const geoA2 = geoAnel(0.66, 0.068, COR_LATAO_P)

  const bSol = new BancoCor()
  addEsferaArcoCor(bSol, q0, 0.28, 0.28, 0.28, () => COR_OURO_P, 12, 8)
  const geoSol = bSol.construirGeo(T)

  return function criarAstrolabio() {
    const grupo = new T.Group()
    grupo.name = 'peca-astrolabio'

    grupo.add(malhaPeca(T, geoBase, m10.rocha, 'astro-base'))

    const centro = new T.Group()
    centro.position.set(0, 2.05, 0)

    const anel0 = malhaPeca(T, geoA0, m10.latao, 'astro-anel-0')
    const anel1 = malhaPeca(T, geoA1, m10.latao, 'astro-anel-1')
    const anel2 = malhaPeca(T, geoA2, m10.latao, 'astro-anel-2')

    const matSol = m10.luzOuro.clone()
    const sol = malhaPeca(T, geoSol, matSol, 'astro-sol', false)

    centro.add(anel0, anel1, anel2, sol)
    grupo.add(centro)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const an = Array.isArray(estado?.aneis) ? estado.aneis : [0, 0, 0]
      const certo = lim(Number.isFinite(estado?.certo) ? estado.certo : 0)

      anel0.rotation.y = Number.isFinite(an[0]) ? an[0] : 0
      anel1.rotation.x = Number.isFinite(an[1]) ? an[1] : 0
      anel2.rotation.z = Number.isFinite(an[2]) ? an[2] : 0

      matSol.emissiveIntensity = (0.34 + certo * 0.62 + sin(tt * 1.9) * 0.06) * m10.brilho
      const esc = 1.0 + certo * 0.16
      sol.scale.setScalar(esc)
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, passo: PASSO }
  }
}

/** 4) Espelho d'água de pedra mostrando desenho invertido. estado { angulo, luz 0..1 }. */
export function prepararEspelho(T, m10) {
  const q0 = criarQuadro(0, 0, 0)

  // Bacia circular de pedra com borda chanfrada e 8 marcas de latão (base em y = 0!)
  const bPedra = new BancoCor()
  addTuboArcoCor(bPedra, q0, [[0, 0, 0], [0, 0.36, 0]], [1.52, 1.44], 20, () => COR_PEDRA_P)
  const ptsBorda = []
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * PI * 2
    ptsBorda.push([sin(a) * 1.36, 0.42, cos(a) * 1.36])
  }
  addTuboArcoCor(bPedra, q0, ptsBorda, 0.16, 8, () => COR_PEDRA_P, { fecharIni: false, fecharFim: false })
  const geoPedra = bPedra.construirGeo(T)

  const bOrn = new BancoCor()
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    addEsferaArcoCor(bOrn, quadroEm(q0, sin(a) * 1.38, 0.54, cos(a) * 1.38), 0.08, 0.06, 0.08, () => COR_LATAO_P, 6, 4)
  }
  const geoOrn = bOrn.construirGeo(T)

  // Disco plano da superfície d'água com UV [0..1] para o shader do desenho invertido
  const bAgua = new BancoCor()
  addSuperficieArco(bAgua, q0, 12, 12, (u, v) => [(u - 0.5) * 2.52, 0.40, (v - 0.5) * 2.52], () => COR_OURO_P, { inverter: false })
  const geoAgua = bAgua.construirGeo(T)
  const uv = geoAgua.getAttribute('uv')
  const pos = geoAgua.getAttribute('position')
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, pos.getX(i) / 2.52 + 0.5, pos.getZ(i) / 2.52 + 0.5)
  }
  uv.needsUpdate = true

  return function criarEspelho() {
    const grupo = new T.Group()
    grupo.name = 'peca-espelho'

    grupo.add(malhaPeca(T, geoPedra, m10.rocha, 'espelho-bacia'))
    grupo.add(malhaPeca(T, geoOrn, m10.latao, 'espelho-marcas'))

    const { mat: matAgua, uTempo, uAngulo, uLuz } = criarMatEspelhoAgua(T, m10.brilho)
    grupo.add(malhaPeca(T, geoAgua, matAgua, 'espelho-agua', false))

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      uTempo.value = Number.isFinite(t) ? t : 0
      uAngulo.value = Number.isFinite(estado?.angulo) ? estado.angulo : 0
      uLuz.value = lim(Number.isFinite(estado?.luz) ? estado.luz : 0)
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** 5) Vara voadora de pescador para o voo rasante (~2,45 m), com rasto dourado. estado { velocidade 0..1, inclina }. */
export function prepararVarinha(T, m10) {
  const q0 = criarQuadro(0, 0, 0)

  // Haste longa de bambu envernizado (cabo de cortiça atrás em -z, ponteira afinada em +z, base em y >= 0!)
  const bVara = new BancoCor()
  addTuboArcoCor(bVara, q0, [
    [0, 0.24, -1.15], [0, 0.28, -0.35], [0, 0.34, 0.45], [0, 0.44, 1.30],
  ], [0.075, 0.065, 0.045, 0.022], 9, (t) => (t < 0.26 ? COR_CORTICA : COR_BAMBU))
  const geoVara = bVara.construirGeo(T)

  // Carretilha de latão + 4 passadores de linha + pequena boia/pingente na ponta
  const bMetal = new BancoCor()
  addTuboArcoCor(bMetal, quadroEm(q0, 0, 0.14, -0.58, 0, 0, PI * 0.5), [[0, -0.10, 0], [0, 0.10, 0]], 0.12, 10, () => COR_LATAO_P)
  for (const [pz, py, pr] of [[-0.05, 0.26, 0.045], [0.42, 0.29, 0.038], [0.88, 0.34, 0.032], [1.28, 0.41, 0.028]]) {
    addEsferaArcoCor(bMetal, quadroEm(q0, 0, py, pz), pr, pr, pr * 0.6, () => COR_LATAO_P, 7, 4)
  }
  const geoMetal = bMetal.construirGeo(T)

  // Fita fluida de rasto dourado saindo de trás da vara (-z) durante o voo rasante!
  const bRasto = new BancoCor()
  addSuperficieArco(bRasto, q0, 14, 3, (u, v) => {
    const w = 0.26 * (1 - u * 0.65)
    return [(v - 0.5) * w, 0.24 + sin(u * PI * 2) * 0.08, -1.15 - u * 2.6]
  }, (u) => mistCor(COR_OURO_P, COR_CORDA, u), { inverter: true })
  const geoRasto = bRasto.construirGeo(T)

  return function criarVarinha() {
    const grupo = new T.Group()
    grupo.name = 'peca-varinha'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoVara, m10.madeira, 'varinha-haste'))
    corpo.add(malhaPeca(T, geoMetal, m10.latao, 'varinha-carretilha'))

    const matRasto = m10.rastoVento.clone()
    const rasto = malhaPeca(T, geoRasto, matRasto, 'varinha-rasto', false)
    corpo.add(rasto)

    const assento = new T.Object3D()
    assento.name = 'varinha-assento'
    assento.position.set(0, 0.36, -0.32)
    const maos = new T.Object3D()
    maos.name = 'varinha-maos'
    maos.position.set(0, 0.38, 0.14)
    corpo.add(assento, maos)

    grupo.add(corpo)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const vel = lim(Number.isFinite(estado?.velocidade) ? estado.velocidade : 0)
      const incl = estado?.inclina ?? 0
      const roll = incl && typeof incl === 'object' ? (Number.isFinite(incl.z) ? incl.z : 0) : (Number.isFinite(incl) ? incl : 0)
      const pitch = incl && typeof incl === 'object' && Number.isFinite(incl.x) ? incl.x : 0

      corpo.rotation.z = -roll * 0.36
      corpo.rotation.x = pitch * 0.28 + sin(tt * 2.4) * 0.03 * vel
      corpo.position.y = sin(tt * 2.8) * 0.05 * vel

      rasto.visible = vel > 0.03
      if (rasto.visible) {
        rasto.scale.set(0.6 + vel * 0.6, 1, 0.35 + vel * 0.95)
        matRasto.opacity = (0.18 + vel * 0.50)
        matRasto.emissiveIntensity = (0.20 + vel * 0.45) * m10.brilho
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, assento, maos, rasto }
  }
}
