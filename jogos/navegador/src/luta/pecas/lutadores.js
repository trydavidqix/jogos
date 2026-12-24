// Lutadores de legume originais (0 batata, 1 cenoura, 2 beringela, 3 abóbora) e membro solto:
// - lutador(tipo 0..3): cara expressiva, braços/pernas articulados que se soltam e estrelas cómicas.
//   estado { pose 'parado'|'anda'|'soco1'|'soco2'|'soco3'|'defende'|'apara'|'tonto'|'cai'|'ganha',
//            t 0..1, vira -1|1, semBraco 'E'|'D'|null, semPerna 'E'|'D'|null, humor }.
// - membro(tipo 0..3, parte?): braço/perna solto para apanhar na bancada como arma.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './baseLuta.js'

const { sin, cos, max, PI } = Math

const CORES_LEG = [
  { prin: hexLin(0xb88b54), sec: hexLin(0x8e6438), topo: hexLin(0x6c8a3a), liso: false }, // 0 batata
  { prin: hexLin(0xd86b24), sec: hexLin(0xb84c18), topo: hexLin(0x468034), liso: false }, // 1 cenoura
  { prin: hexLin(0x4a265c), sec: hexLin(0x321840), topo: hexLin(0x4a7632), liso: true },  // 2 beringela
  { prin: hexLin(0xd67422), sec: hexLin(0xa84e16), topo: hexLin(0x526e2e), liso: false }, // 3 abóbora
]
const COR_ESTRELA = hexLin(0xf4cf52)
const COR_SANGUE_NAO_BOCA = hexLin(0x382018)

/** Constrói geometrias cacheadas dos 4 lutadores originais e devolve lutador(tipo 0..3). */
export function prepararLutador(T, mL) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null, null]

  // Olho, pupila, sobrancelha e estrelas de tontura partilhados pelos 4 tipos
  const bOlhoB = new BancoCor()
  addEsferaArcoCor(bOlhoB, q0, 0.082, 0.095, 0.055, () => hexLin(0xeae4d6), 9, 6)
  const geoOlhoB = bOlhoB.construirGeo(T)

  const bPup = new BancoCor()
  addEsferaArcoCor(bPup, quadroEm(q0, 0, 0, 0.048), 0.042, 0.046, 0.030, () => hexLin(0x161820), 8, 5)
  const geoPup = bPup.construirGeo(T)

  const bSobr = new BancoCor()
  addCaixaBoleada(bSobr, q0, 0.15, 0.040, 0.045, 0.012, COR_SANGUE_NAO_BOCA)
  const geoSobr = bSobr.construirGeo(T)

  const bBoca = new BancoCor()
  addTuboArcoCor(bBoca, q0, [[-0.08, 0.02, 0], [0, -0.02, 0.02], [0.08, 0.02, 0]], 0.022, 5, () => COR_SANGUE_NAO_BOCA)
  const geoBoca = bBoca.construirGeo(T)

  // Três estrelinhas cómicas que giram acima da cabeça em 'tonto' e 'cai'
  const bEst = new BancoCor()
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2
    addEsferaArcoCor(bEst, quadroEm(q0, sin(a) * 0.34, 0, cos(a) * 0.34), 0.072, 0.072, 0.032, () => COR_ESTRELA, 6, 4)
  }
  const geoEstrelas = bEst.construirGeo(T)

  // Anel discreto no chão para o sinal de ajuda da raposa (nunca pisca rápido!)
  const bSinal = new BancoCor()
  const ptsS = []
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * PI * 2
    ptsS.push([sin(a) * 0.68, 0.03, cos(a) * 0.68])
  }
  addTuboArcoCor(bSinal, q0, ptsS, 0.036, 5, () => COR_ESTRELA, { fecharIni: false, fecharFim: false })
  const geoSinal = bSinal.construirGeo(T)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const c = CORES_LEG[idx]
    const bCorpo = new BancoCor()
    const bTopo = new BancoCor()

    // Corpo do legume centrado acima das pernas (y local 0,28..1,10 m!)
    if (idx === 0) {
      // 0 — Batata gorducha com olhinhos de casca e brotinho no topo
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.66, 0), 0.36, 0.42, 0.34,
        (u, v) => mistCor(c.prin, c.sec, (sin(u * PI * 6 + v * 7) * 0.5 + 0.5) * 0.35), 14, 10)
      addTuboArcoCor(bTopo, q0, [[0, 1.05, 0], [0.06, 1.18, 0.02]], [0.035, 0.018], 5, () => c.topo)
      addEsferaArcoCor(bTopo, quadroEm(q0, 0.12, 1.20, 0.02, 0, 0, -0.4), 0.09, 0.03, 0.05, () => c.topo, 6, 4)
    } else if (idx === 1) {
      // 1 — Cenoura alongada e firme com topete de rama verde!
      addTuboArcoCor(bCorpo, q0, [[0, 0.26, 0], [0, 0.68, 0], [0, 1.08, 0]], [0.16, 0.29, 0.32], 14,
        (t) => (Math.floor(t * 9) % 2 === 0 ? c.prin : mistCor(c.prin, c.sec, 0.35)))
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + 0.4
        addTuboArcoCor(bTopo, q0, [[0, 1.08, 0], [sin(a) * 0.14, 1.28, cos(a) * 0.14], [sin(a) * 0.24, 1.38, cos(a) * 0.24]],
          [0.055, 0.04, 0.015], 5, () => c.topo)
      }
    } else if (idx === 2) {
      // 2 — Beringela boina-verde com barriguinha larga e brilho liso
      addTuboArcoCor(bCorpo, q0, [[0, 0.30, 0], [0, 0.58, 0], [0, 0.92, 0], [0, 1.10, 0]], [0.28, 0.37, 0.28, 0.18], 14,
        (t) => mistCor(c.sec, c.prin, t * 0.8 + 0.2))
      addEsferaArcoCor(bTopo, quadroEm(q0, 0, 1.10, 0), 0.24, 0.09, 0.24, () => c.topo, 10, 5)
      addTuboArcoCor(bTopo, q0, [[0, 1.16, 0], [-0.08, 1.30, -0.04]], [0.05, 0.03], 6, () => c.topo)
    } else {
      // 3 — Abóbora gominhos redonda com cabinho enrolado
      addEsferaArcoCor(bCorpo, quadroEm(q0, 0, 0.66, 0), 0.42, 0.38, 0.40,
        (u) => mistCor(c.sec, c.prin, sin(u * PI * 16) * 0.35 + 0.65), 16, 10)
      addTuboArcoCor(bTopo, q0, [[0, 1.02, 0], [0.05, 1.16, 0], [-0.04, 1.24, 0.05]], [0.075, 0.055, 0.032], 6, () => c.topo)
    }

    // Braço de legume com punho fofo (pivô no ombro [0, 0, 0], desce e avança!)
    const bBraco = new BancoCor()
    addTuboArcoCor(bBraco, q0, [[0, 0, 0], [0, -0.18, 0.14], [0, -0.22, 0.36]], [0.085, 0.075, 0.08], 8, () => c.prin)
    addEsferaArcoCor(bBraco, quadroEm(q0, 0, -0.22, 0.42), 0.12, 0.11, 0.12, () => c.sec, 9, 6)

    // Perna de legume (pivô no quadril [0, 0.32, 0] -> sola toca exatamente y = 0!)
    const bPerna = new BancoCor()
    addTuboArcoCor(bPerna, q0, [[0, 0, 0], [0, -0.24, 0.02]], [0.095, 0.085], 8, () => c.sec)
    addCaixaBoleada(bPerna, quadroEm(q0, 0, -0.27, 0.08), 0.18, 0.10, 0.28, 0.04, c.sec)

    cache[idx] = {
      geoCorpo: bCorpo.construirGeo(T),
      geoTopo: bTopo.construirGeo(T),
      geoBraco: bBraco.construirGeo(T),
      geoPerna: bPerna.construirGeo(T),
      matCorpo: c.liso ? mL.legumeLiso : mL.legume,
      faceZ: idx === 3 ? 0.37 : (idx === 1 ? 0.28 : (idx === 2 ? 0.29 : 0.31)),
      ombroX: idx === 3 ? 0.40 : (idx === 1 ? 0.30 : 0.33),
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
    tronco.add(malhaPeca(T, g.geoCorpo, g.matCorpo, 'lut-corpo'))
    tronco.add(malhaPeca(T, g.geoTopo, mL.folha, 'lut-topo'))

    // Cara expressiva (+z local)
    const cara = new T.Group()
    cara.position.set(0, 0.78, g.faceZ)
    const olhos = [-1, 1].map((sx) => {
      const og = new T.Group()
      og.position.set(sx * 0.13, 0.04, 0)
      og.add(malhaPeca(T, geoOlhoB, mL.olhoBranco, 'lut-olho', false))
      og.add(malhaPeca(T, geoPup, mL.olhoEscuro, 'lut-pupila', false))
      const sob = malhaPeca(T, geoSobr, mL.olhoEscuro, 'lut-sobr', false)
      sob.position.set(sx * 0.13, 0.16, 0.03)
      cara.add(og, sob)
      return { og, sob, sx }
    })
    const boca = malhaPeca(T, geoBoca, mL.olhoEscuro, 'lut-boca', false)
    boca.position.set(0, -0.10, 0.02)
    cara.add(boca)
    tronco.add(cara)

    // Estrelinhas cómicas de tontura
    const estrelas = malhaPeca(T, geoEstrelas, mL.estrela, 'lut-estrelas', false)
    estrelas.position.set(0, 1.42, 0)
    estrelas.visible = false
    tronco.add(estrelas)

    // Braço esquerdo (+x) e braço direito (-x) — somem quando semBraco === 'E' | 'D'!
    const bracoE = malhaPeca(T, g.geoBraco, g.matCorpo, 'lut-braco-e')
    bracoE.position.set(g.ombroX, 0.74, 0.02)
    const bracoD = malhaPeca(T, g.geoBraco, g.matCorpo, 'lut-braco-d')
    bracoD.position.set(-g.ombroX, 0.74, 0.02)
    tronco.add(bracoE, bracoD)

    // Encaixe de arma (membro apanhado) na mão frontal
    const maoArma = new T.Object3D()
    maoArma.name = 'lut-mao-arma'
    maoArma.position.set(0, -0.22, 0.44)
    bracoD.add(maoArma)

    // Pernas esquerda (+x) e direita (-x) em y = 0,32 -> tocam y = 0!
    const pernaE = malhaPeca(T, g.geoPerna, g.matCorpo, 'lut-perna-e')
    pernaE.position.set(0.16, 0.32, 0)
    const pernaD = malhaPeca(T, g.geoPerna, g.matCorpo, 'lut-perna-d')
    pernaD.position.set(-0.16, 0.32, 0)

    raiz.add(tronco, pernaE, pernaD)
    grupo.add(raiz)

    const matSinal = mL.estrela.clone()
    matSinal.transparent = true
    matSinal.opacity = 0.82
    const sinal = malhaPeca(T, geoSinal, matSinal, 'lut-sinal', false)
    sinal.visible = false
    grupo.add(sinal)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const pose = estado?.pose ?? 'parado'
      const u = lim(Number.isFinite(estado?.t) ? estado.t : 0)
      const vira = estado?.vira === -1 ? -1 : 1
      const semBraco = estado?.semBraco ?? null
      const semPerna = estado?.semPerna ?? null
      const humor = estado?.humor ?? 'alegre'
      const impacto = lim(Number.isFinite(estado?.impacto) ? estado.impacto : 0)
      const estica = lim(Number.isFinite(estado?.estica) ? estado.estica : 0)
      const preview = Boolean(estado?.preview)

      // Roda ~31 graus para a câmera (+z) sem mudar a física, para a cara se ler em todos os golpes!
      raiz.rotation.y = preview ? sin(tt * 0.9) * 0.22 : vira * (PI * 0.5 - 0.54)
      bracoE.visible = semBraco !== 'E'
      bracoD.visible = semBraco !== 'D'
      pernaE.visible = semPerna !== 'E'
      pernaD.visible = semPerna !== 'D'

      // Reset base + achatar e esticar no impacto/golpe (tátil e sem clarões!)
      tronco.position.set(0, 0, 0)
      tronco.rotation.set(0, 0, 0)
      const sxE = 1 + impacto * 0.24 - estica * 0.12
      const syE = 1 - impacto * 0.22 + estica * 0.16
      const szE = 1 + impacto * 0.18 + estica * 0.14
      tronco.scale.set(sxE, syE, szE)
      bracoE.position.set(g.ombroX, 0.74, 0.02)
      bracoD.position.set(-g.ombroX, 0.74, 0.02)
      bracoE.rotation.set(0, 0, 0.15)
      bracoD.rotation.set(0, 0, -0.15)
      pernaE.rotation.set(0, 0, 0)
      pernaD.rotation.set(0, 0, 0)
      estrelas.visible = false

      if (pose === 'anda') {
        const p = sin(u * PI * 2)
        tronco.position.y = Math.abs(p) * 0.06
        tronco.rotation.x = 0.08
        pernaE.rotation.x = p * 0.65
        pernaD.rotation.x = -p * 0.65
        bracoE.rotation.x = -p * 0.45
        bracoD.rotation.x = p * 0.45
      } else if (pose === 'soco1') {
        const av = estado?.faseAtaque === 'aviso' ? -0.25 : sin(u * PI)
        tronco.rotation.y = vira * 0.12 + av * 0.22
        bracoD.position.z = 0.02 + max(-0.14, av * 0.54)
        bracoD.rotation.x = -av * 0.55
      } else if (pose === 'soco2') {
        const av = estado?.faseAtaque === 'aviso' ? -0.28 : sin(u * PI)
        tronco.rotation.y = -vira * 0.08 - av * 0.24
        bracoE.position.z = 0.02 + max(-0.14, av * 0.60)
        bracoE.rotation.x = -av * 0.65
      } else if (pose === 'soco3') {
        const av = estado?.faseAtaque === 'aviso' ? -0.35 : sin(u * PI)
        tronco.rotation.x = av * 0.22
        tronco.position.z = av * 0.20
        bracoD.position.z = 0.02 + max(-0.18, av * 0.70)
        bracoE.position.z = 0.02 + max(-0.18, av * 0.64)
        bracoD.rotation.x = -av * 0.85
        bracoE.rotation.x = -av * 0.85
      } else if (pose === 'defende') {
        tronco.position.y = -0.06
        bracoE.position.set(0.24, 0.78, 0.22)
        bracoD.position.set(-0.24, 0.78, 0.22)
        bracoE.rotation.set(-0.65, 0, -0.22)
        bracoD.rotation.set(-0.65, 0, 0.22)
      } else if (pose === 'apara') {
        const s = sin(u * PI)
        tronco.rotation.x = -0.14 * s
        bracoE.position.set(0.28, 0.82, 0.28)
        bracoD.position.set(-0.28, 0.82, 0.28)
        bracoE.rotation.set(-1.0, 0.35, -0.35)
        bracoD.rotation.set(-1.0, -0.35, 0.35)
      } else if (pose === 'tonto') {
        tronco.rotation.z = sin(tt * 7.0) * 0.22
        tronco.rotation.x = -0.08 + cos(tt * 5.0) * 0.08
        estrelas.visible = true
        estrelas.rotation.y = tt * 3.2
      } else if (pose === 'cai') {
        // Sentado e tonto no chão da bancada (cómico e sem sangue!)
        tronco.position.y = -0.26
        tronco.rotation.x = -0.18
        pernaE.rotation.x = -1.25
        pernaD.rotation.x = -1.25
        bracoE.rotation.z = 0.65
        bracoD.rotation.z = -0.65
        estrelas.visible = true
        estrelas.rotation.y = tt * 2.8
      } else if (pose === 'ganha') {
        const pulo = Math.abs(sin(tt * 5.5)) * 0.22
        tronco.position.y = pulo
        bracoE.rotation.set(-2.5, 0, 0.35)
        bracoD.rotation.set(-2.5, 0, -0.35)
      } else {
        tronco.position.y = sin(tt * 2.8) * 0.035
        if (preview) {
          bracoE.rotation.z = 0.25 + sin(tt * 2.8) * 0.14
          bracoD.rotation.z = -0.25 - sin(tt * 2.8) * 0.14
        }
      }

      // Expressões de humor nos olhos e sobrancelhas
      const carr = humor === 'foco' ? 0.26 : (humor === 'tonto' || humor === 'surpreso' ? -0.24 : 0.0)
      const esOlho = humor === 'surpreso' ? 1.22 : (humor === 'tonto' ? 0.72 : 1.0)
      for (const { og, sob, sx } of olhos) {
        og.scale.set(1, esOlho, 1)
        sob.rotation.z = sx * carr
      }
      boca.rotation.z = humor === 'vitoria' || humor === 'alegre' ? 0 : PI
      boca.scale.set(1, max(0.7, esOlho), 1)

      // Sinal suave de ajuda da raposa quando o rival avisa o soco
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

/** Constrói geometria partilhada de membro solto (braço/perna de legume) e devolve membro(tipo, parte). */
export function prepararMembro(T, mL) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = new Map()

  function montar(idx, parte) {
    const chave = `${idx}-${parte}`
    if (cache.has(chave)) return cache.get(chave)
    const c = CORES_LEG[idx]
    const b = new BancoCor()
    if (parte === 'perna') {
      // Perna de legume deitada com base tocando y = 0
      addTuboArcoCor(b, q0, [[0, 0.11, -0.18], [0, 0.11, 0.16]], [0.095, 0.085], 8, () => c.sec)
      addCaixaBoleada(b, quadroEm(q0, 0, 0.11, 0.22), 0.18, 0.12, 0.26, 0.04, c.prin)
    } else {
      // Braço de legume com punho fofo (comprimento ~0,55 m, base em y = 0!)
      addTuboArcoCor(b, q0, [[0, 0.10, -0.20], [0, 0.10, 0.16]], [0.085, 0.075], 8, () => c.prin)
      addEsferaArcoCor(b, quadroEm(q0, 0, 0.11, 0.24), 0.11, 0.11, 0.11, () => c.sec, 9, 6)
    }
    const res = { geo: b.construirGeo(T), mat: c.liso ? mL.legumeLiso : mL.legume }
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
        malha.rotation.y = tt * 1.1
        malha.position.y = Math.abs(sin(tt * 2.6)) * 0.04
      } else {
        malha.rotation.z = tt * 7.0
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
