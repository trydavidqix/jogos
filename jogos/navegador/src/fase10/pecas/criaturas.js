// Criaturas voadoras da Fase 10 (Arquipélago Celestial — O Segredo das Oito Ilhas):
// - montaria(): ave-raposa original de 4 m de envergadura, pelo e penas, sela simples.
//   estado { bate 0..1, inclina -1..1, mergulha -1..1, impulso 0..1 }. Expõe assento, maos, maoEsq, maoDir.
// - serpe(): guardiã Serpe da tempestade (~40 m), nuvem e escamas claras, apressada e simpática,
//   com resina de âmbar a prender um anel da cauda. Segue estado.pontos: [{x,y,z}].
//   estado { pontos, fase 'voa'|'descansa'|'preso', solto 0..1 }. Expõe rasto, pouso e pontosPouso.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  curva3, loftCor, cap, lim, suave, malhaPeca,
} from './base10.js'

const { sin, cos, max, hypot, PI } = Math

// Cores da ave-raposa (quentes de fim de tarde, sem branco estourado!)
const COR_RAP_LAR = hexLin(0xc8642c)
const COR_RAP_CREME = hexLin(0xe6d4b2)
const COR_RAP_ESC = hexLin(0x4a3022)
const COR_PENA_A = hexLin(0xd6843c)
const COR_PENA_B = hexLin(0xe4c68c)
const COR_PENA_PONTA = hexLin(0x523624)
const COR_SELA = hexLin(0x6e4226)
const COR_LATAO = hexLin(0xd2a040)

// Cores da Serpe da tempestade (nuvem marfim-dourado e escamas celestes)
const COR_SERP_ESC_A = hexLin(0xd8dfe8)
const COR_SERP_ESC_B = hexLin(0x9ab8d4)
const COR_SERP_OURO = hexLin(0xdcb466)
const COR_NUVEM_Q = hexLin(0xe6dcc8)
const COR_NUVEM_S = hexLin(0xb8a898)
const COR_OLHO_S = hexLin(0xf0b848)

/** 1) Montaria alada original: ave-raposa com 4,0 m de envergadura, sela e pontos de assento/mãos. */
export function prepararMontaria(T, m10) {
  const q0 = criarQuadro(0, 0, 0)

  // Corpo aerodinâmico de raposa (centro y = 0,72 m, z = -1,15..+1,25 m)
  const geoCorpo = loftCor(T, 20, 14,
    curva3(T, [0, 0.68, -1.10], [0, 0.72, -0.15], [0, 0.78, 0.68], [0, 0.94, 1.18]),
    (t) => [cap(t, 0.38 + 0.14 * sin(t * PI), 0.14, 0.18), cap(t, 0.36 + 0.12 * sin(t * PI), 0.14, 0.18)],
    null, (t, g) => (sin(g) < -0.25 ? COR_RAP_CREME : mistCor(COR_RAP_LAR, COR_PENA_A, t * 0.35)))

  // Cabeça expressiva de raposa amigável (orelhas compridas + focinho fino + penas na nuca)
  const bCab = new BancoCor()
  addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.12, 0.14), 0.30, 0.26, 0.34,
    (_u, v) => (v > 0.6 ? COR_RAP_CREME : COR_RAP_LAR), 12, 9)
  addCaixaBoleada(bCab, quadroEm(q0, 0, 0.04, 0.50, 0, 0.06, 0), 0.22, 0.16, 0.40, 0.06, COR_RAP_LAR)
  addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.07, 0.71), 0.055, 0.045, 0.045, () => COR_RAP_ESC, 7, 5)
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bCab, quadroEm(q0, sx * 0.22, 0.42, 0.02, 0, -0.18, -sx * 0.32), 0.10, 0.28, 0.08,
      (_u, v) => (v < 0.35 ? COR_RAP_ESC : COR_RAP_LAR), 8, 6)
  }
  const geoCab = bCab.construirGeo(T)

  const bOlhos = new BancoCor()
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOlhos, quadroEm(q0, sx * 0.16, 0.18, 0.36), 0.055, 0.058, 0.045, () => COR_RAP_ESC, 8, 6)
  }
  const geoOlhos = bOlhos.construirGeo(T)

  // Patinhas dobradas/pousadas tocando exatamente y = 0 (para pouso estável!)
  const bPatas = new BancoCor()
  for (const sx of [-0.30, 0.30]) {
    for (const sz of [-0.52, 0.48]) {
      addTuboArcoCor(bPatas, q0, [[sx, 0.52, sz], [sx * 0.96, 0.14, sz + 0.04], [sx * 0.96, 0.05, sz + 0.16]], [0.09, 0.07, 0.06], 7,
        (t) => (t > 0.6 ? COR_RAP_ESC : COR_RAP_LAR))
    }
  }
  const geoPatas = bPatas.construirGeo(T)

  // Sela simples de couro com aro de apoio para as mãos do menino
  const bSela = new BancoCor()
  addCaixaBoleada(bSela, quadroEm(q0, 0, 1.08, -0.04), 0.58, 0.10, 0.66, 0.04, COR_SELA)
  addCaixaBoleada(bSela, quadroEm(q0, 0, 1.18, -0.34), 0.54, 0.20, 0.10, 0.03, COR_SELA)
  // Cilha abraçando a barriga + alça dianteira de latão e couro para as mãos
  addTuboArcoCor(bSela, q0, [[-0.44, 0.72, -0.02], [0, 0.34, -0.02], [0.44, 0.72, -0.02]], 0.055, 6, () => COR_SELA)
  addTuboArcoCor(bSela, q0, [[-0.24, 1.12, 0.28], [-0.22, 1.28, 0.34], [0.22, 1.28, 0.34], [0.24, 1.12, 0.28]], 0.032, 6, () => COR_LATAO)
  const geoSela = bSela.construirGeo(T)

  // Cauda longa em leque de penas + pelo fofo de raposa (pivô em [0, 0.68, -1.05])
  const bCauda = new BancoCor()
  addTuboArcoCor(bCauda, q0, [[0, 0, 0], [0, 0.05, -0.75], [0, 0.14, -1.42]], [0.20, 0.26, 0.12], 9,
    (t) => (t > 0.68 ? COR_RAP_CREME : COR_RAP_LAR))
  for (let k = -2; k <= 2; k++) {
    const a = k * 0.22
    addEsferaArcoCor(bCauda, quadroEm(q0, sin(a) * 0.55, 0.06, -0.75 - cos(a) * 0.45, a, 0, 0),
      0.11, 0.035, 0.58, (_u, v) => (v > 0.7 ? COR_PENA_PONTA : COR_PENA_B), 7, 4)
  }
  const geoCauda = bCauda.construirGeo(T)

  // Asa esculpida de 1,72 m por lado (com ombro em ±0,28 m -> envergadura exata de 4,00 m!)
  function montarAsa(lado) {
    const bAsa = new BancoCor()
    // Braço principal da asa em arco suave + 7 penas primárias sobrepostas formando silhueta contínua!
    addTuboArcoCor(bAsa, q0, [
      [0, 0, 0.16], [lado * 0.62, 0.10, 0.24], [lado * 1.28, 0.06, 0.06], [lado * 1.70, -0.02, -0.14],
    ], [0.14, 0.11, 0.08, 0.04], 7, (t) => mistCor(COR_RAP_LAR, COR_PENA_A, t))
    for (let i = 0; i < 7; i++) {
      const f = i / 6
      const px = lado * (0.26 + f * 1.38)
      const pz = 0.04 - f * 0.20 - (1 - f) * 0.18
      const comp = 0.56 + sin(f * PI * 0.85) * 0.34
      addEsferaArcoCor(bAsa, quadroEm(q0, px, 0.02, pz, lado * (0.12 - f * 0.38), 0, 0),
        0.16, 0.036, comp, (_u, v) => (v > 0.72 ? COR_PENA_PONTA : mistCor(COR_PENA_A, COR_PENA_B, f)), 8, 4)
    }
    return bAsa.construirGeo(T)
  }
  const geoAsaEsq = montarAsa(1)
  const geoAsaDir = montarAsa(-1)

  return function criarMontaria() {
    const grupo = new T.Group()
    grupo.name = 'peca-montaria'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoCorpo, m10.pelo, 'mont-corpo'))
    corpo.add(malhaPeca(T, geoPatas, m10.pelo, 'mont-patas'))
    corpo.add(malhaPeca(T, geoSela, m10.couro, 'mont-sela'))

    const cab = new T.Group()
    cab.position.set(0, 0.94, 1.14)
    cab.add(malhaPeca(T, geoCab, m10.pelo, 'mont-cabeca'))
    cab.add(malhaPeca(T, geoOlhos, m10.olhoEscuro, 'mont-olhos', false))
    corpo.add(cab)

    const cauda = malhaPeca(T, geoCauda, m10.pena, 'mont-cauda')
    cauda.position.set(0, 0.68, -1.05)
    corpo.add(cauda)

    const matPena = m10.pena.clone()
    matPena.emissive = new T.Color(0xdc9838)
    matPena.emissiveIntensity = 0.0

    const asaEsq = malhaPeca(T, geoAsaEsq, matPena, 'mont-asa-e')
    asaEsq.position.set(0.28, 0.92, 0.16)
    const asaDir = malhaPeca(T, geoAsaDir, matPena, 'mont-asa-d')
    asaDir.position.set(-0.28, 0.92, 0.16)
    corpo.add(asaEsq, asaDir)

    // Pontos expostos: assento na sela + mãos esquerda e direita na alça dianteira
    const assento = new T.Object3D()
    assento.name = 'mont-assento'
    assento.position.set(0, 1.14, -0.06)
    const maoEsq = new T.Object3D()
    maoEsq.name = 'mont-mao-esq'
    maoEsq.position.set(0.18, 1.28, 0.34)
    const maoDir = new T.Object3D()
    maoDir.name = 'mont-mao-dir'
    maoDir.position.set(-0.18, 1.28, 0.34)
    corpo.add(assento, maoEsq, maoDir)

    grupo.add(corpo)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const bate = lim(Number.isFinite(estado?.bate) ? estado.bate : 0)
      const incl = lim(Number.isFinite(estado?.inclina) ? estado.inclina : 0, -1, 1)
      const merg = lim(Number.isFinite(estado?.mergulha) ? estado.mergulha : 0, -1, 1)
      const imp = lim(Number.isFinite(estado?.impulso) ? estado.impulso : 0)

      const cic = sin(tt * (4.2 + bate * 3.8 + imp * 2.0))
      const amp = 0.14 + bate * 0.56
      const recuo = merg * 0.28 + imp * 0.34

      asaEsq.rotation.set(0.08 - merg * 0.14, -recuo, cic * amp + 0.08)
      asaDir.rotation.set(0.08 - merg * 0.14, recuo, -cic * amp - 0.08)

      corpo.position.y = -cic * bate * 0.09
      corpo.rotation.z = -incl * 0.44
      corpo.rotation.x = merg * 0.42 - bate * 0.06
      cab.rotation.y = -incl * 0.28
      cab.rotation.x = -merg * 0.24
      cauda.rotation.x = -merg * 0.22 + sin(tt * 2.4) * 0.06
      cauda.rotation.z = incl * 0.22

      // Brilho dourado suave nas asas durante impulso (sem clarões!)
      matPena.emissiveIntensity = imp * 0.36 * m10.brilho
    }

    atualizar(0, 0, undefined)
    return {
      grupo,
      atualizar,
      assento,
      maos: { esquerda: maoEsq, direita: maoDir },
      maoEsq,
      maoDir,
    }
  }
}

/** 2) Guardiã Serpe da tempestade (~40 m), nuvem e escamas claras, anel da cauda com âmbar. */
export function prepararSerpe(T, m10) {
  const q0 = criarQuadro(0, 0, 0)
  const N_SEG = 22
  const COMP = 40.0

  // Geometria partilhada de cabeça simpática e apressada (com bigodes de nuvem e pequena rosa-dos-ventos na testa!)
  const bCab = new BancoCor()
  addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.20, 0.40), 1.05, 0.86, 1.35,
    (_u, v) => mistCor(COR_SERP_ESC_A, COR_SERP_ESC_B, v * 0.55), 14, 10)
  addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.06, 1.73), .68, .393, .73, () => COR_NUVEM_Q, 18, 12)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      addEsferaArcoCor(bCab,quadroEm(q0,s*(.77+.11*sin(i)),.35+i*.113,.46-i*.22,0,.4,-s*.75),.18,.64,.34,()=>mistCor(hexLin(0x35aac2),COR_NUVEM_Q,i/6),10,7)
    }
    addEsferaArcoCor(bCab,quadroEm(q0,s*.64,.435,1.35),.238,.263,.165,()=>COR_SERP_OURO,12,8)
    addEsferaArcoCor(bCab,quadroEm(q0,s*.65-.049,.525,1.635),.057,.059,.046,()=>hexLin(0xfffbe0),9,7)
  }
  // Bigodes fluídos de nuvem + crista de latão (astrolábio na testa!)
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bCab, q0, [
      [sx * 0.55, 0.04, 1.95], [sx * 1.45, 0.18, 1.40], [sx * 1.95, 0.52, 0.35],
    ], [0.16, 0.12, 0.05], 6, () => COR_NUVEM_Q)
    addEsferaArcoCor(bCab, quadroEm(q0, sx * 0.72, 0.84, -0.15, 0, -0.35, -sx * 0.45), 0.24, 0.62, 0.24, () => COR_SERP_OURO, 8, 5)
  }
  addTuboArcoCor(bCab, quadroEm(q0, 0, 1.06, 0.45), [[0, 0, 0], [0, 0.52, 0]], [0.18, 0.05], 6, () => COR_LATAO)
  const geoCab = bCab.construirGeo(T)

  const bOlhosS = new BancoCor()
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOlhosS, quadroEm(q0, sx * 0.64, 0.43, 1.48), .179, .203, .156, () => COR_OLHO_S, 14, 9)
    addEsferaArcoCor(bOlhosS, quadroEm(q0,sx*.235,.205,2.368),.054,.043,.028,()=>COR_OLHO_S,8,6)
    addTuboArcoCor(bOlhosS,q0,[[0,-.116,2.39],[sx*.2,-.091,2.341],[sx*.406,-.025,2.3],[sx*.53,.04,2.16]],.021,5,()=>COR_OLHO_S)
  }
  const geoOlhosS = bOlhosS.construirGeo(T)

  // Segmento partilhado de corpo (comprimento ~2,2 m com sobreposição suave + crista dorsal + tufo de nuvem)
  const bSeg = new BancoCor()
  addEsferaArcoCor(bSeg, q0, 1.0, 0.92, 1.36,
    (_u, v) => (v < 0.32 ? COR_SERP_OURO : mistCor(COR_SERP_ESC_A, COR_SERP_ESC_B, v * 0.7)), 12, 8)
  // Dorso levemente plano para o menino pousar confortavelmente em cima!
  addCaixaBoleada(bSeg, quadroEm(q0, 0, 0.76, 0), 0.92, 0.26, 1.55, 0.10, COR_NUVEM_Q)
  for(const s of [-1,1]){
    addEsferaArcoCor(bSeg,quadroEm(q0,s*.88,.39,-.17,0,.35,-s*.55),.14,.4,.75,()=>hexLin(0x53a5ac),10,6)
  }
  const geoSeg = bSeg.construirGeo(T)

  // Anel da cauda preso por resina de âmbar (encaixado no segmento 17, ~31 m da cabeça!)
  const bAnel = new BancoCor()
  const ptsA = []
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * PI * 2
    ptsA.push([sin(a) * 1.18, cos(a) * 1.18, 0])
  }
  addTuboArcoCor(bAnel, q0, ptsA, 0.20, 7, () => COR_LATAO, { fecharIni: false, fecharFim: false })
  const geoAnel = bAnel.construirGeo(T)

  const bRes = new BancoCor()
  for (const [rx, ry, rz, rr] of [[0, 0.95, 0, 0.72], [0.85, 0.35, 0.15, 0.56], [-0.85, 0.35, -0.15, 0.56], [0, -0.88, 0, 0.58]]) {
    addEsferaArcoCor(bRes, quadroEm(q0, rx, ry, rz), rr, rr * 0.92, rr * 1.08, () => COR_OLHO_S, 9, 6)
  }
  const geoRes = bRes.construirGeo(T)

  // Tufo de nuvem na ponta da cauda + rasto de vento (faixas leves atrás da Serpe)
  const bNuvem = new BancoCor()
  addEsferaArcoCor(bNuvem, quadroEm(q0, 0, 0, 0), 0.95, 0.75, 1.45,
    (_u, v) => mistCor(COR_NUVEM_Q, COR_NUVEM_S, v * 0.6), 10, 7)
  const geoNuvem = bNuvem.construirGeo(T)

  /** Amostra N pontos espaçados uniformemente ao longo de uma polilinha `pts`. */
  function amostrarCurva(pts, nOut, out) {
    const px = (p) => (Number.isFinite(p?.x) ? p.x : 0)
    const py = (p) => (Number.isFinite(p?.y) ? p.y : 0)
    const pz = (p) => (Number.isFinite(p?.z) ? p.z : 0)
    const cum = [0]
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i]
      cum.push(cum[i - 1] + hypot(px(b) - px(a), py(b) - py(a), pz(b) - pz(a)))
    }
    const tot = cum[cum.length - 1] || 1
    let j = 0
    for (let k = 0; k < nOut; k++) {
      const alvo = (k / (nOut - 1)) * tot
      while (j < cum.length - 2 && cum[j + 1] < alvo) j++
      const seg = cum[j + 1] - cum[j]
      const f = seg > 1e-5 ? (alvo - cum[j]) / seg : 0
      const a = pts[j], b = pts[j + 1]
      out[k].set(
        px(a) + (px(b) - px(a)) * f,
        py(a) + (py(b) - py(a)) * f,
        pz(a) + (pz(b) - pz(a)) * f,
      )
    }
  }

  return function criarSerpe() {
    const grupo = new T.Group()
    grupo.name = 'peca-serpe'

    const cab = new T.Group()
    cab.add(malhaPeca(T, geoCab, m10.escama, 'serpe-cabeca'))
    cab.add(malhaPeca(T, geoOlhosS, m10.olhoEscuro, 'serpe-olhos', false))
    grupo.add(cab)

    const segs = []
    const pontosPouso = []
    for (let i = 0; i < N_SEG; i++) {
      const u = i / (N_SEG - 1)
      const esc = 0.56 + sin(u * PI * 0.82) * 0.56 * (1 - u * 0.25)
      const s = new T.Group()
      const m = malhaPeca(T, geoSeg, m10.escama, `serpe-seg-${i}`)
      m.scale.set(esc, esc, 1.0)
      s.add(m)
      // Pontos de pouso no dorso dos segmentos centrais (fáceis de aterrissar!)
      if (i === 5 || i === 9 || i === 13) {
        const p = new T.Object3D()
        p.name = `serpe-pouso-${i}`
        p.position.set(0, esc * 0.92, 0)
        s.add(p)
        pontosPouso.push(p)
      }
      grupo.add(s)
      segs.push({ g: s, esc })
    }

    // Anel da cauda + resina de âmbar no segmento 17
    const anelGrp = new T.Group()
    anelGrp.add(malhaPeca(T, geoAnel, m10.latao, 'serpe-anel-cauda'))
    const matRes = m10.ambar.clone()
    const resina = malhaPeca(T, geoRes, matRes, 'serpe-resina', false)
    anelGrp.add(resina)
    segs[17].g.add(anelGrp)

    // Rasto de nuvem atrás da cauda (5 nuvens suaves + pontos de rasto expostos!)
    const rastoGrp = new T.Group()
    rastoGrp.name = 'serpe-rasto'
    const rastoPts = []
    for (let i = 0; i < 5; i++) {
      const n = malhaPeca(T, geoNuvem, m10.nuvem, `serpe-rasto-${i}`, false)
      const esc = 1.15 - i * 0.14
      n.scale.setScalar(esc)
      rastoGrp.add(n)
      rastoPts.push(n)
    }
    grupo.add(rastoGrp)

    const pouso = pontosPouso[1] // ponto principal no meio do dorso!
    const amostras = Array.from({ length: N_SEG }, () => new T.Vector3())
    const curPadrao = Array.from({ length: 12 }, () => ({ x: 0, y: 0, z: 0 }))
    const _dir = new T.Vector3()

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const fase = estado?.fase ?? 'voa'
      const solto = lim(Number.isFinite(estado?.solto) ? estado.solto : 0)
      const ptsIn = Array.isArray(estado?.pontos) && estado.pontos.length >= 2 ? estado.pontos : null

      let fonte = ptsIn
      if (!fonte) {
        // Curva padrão de 40 m (base em y >= 1,2 m quando descansa/preso, ondulando no ar em voa!)
        const ampX = fase === 'preso' ? 2.4 : (fase === 'descansa' ? 3.2 : 4.2)
        const ampY = fase === 'voa' ? 1.8 : 0.45
        const yBase = fase === 'voa' ? 3.2 : 1.25
        for (let i = 0; i < curPadrao.length; i++) {
          const u = i / (curPadrao.length - 1)
          const z = (0.5 - u) * COMP
          curPadrao[i].x = sin(u * PI * 2.2 - tt * (fase === 'voa' ? 1.8 : 0.7)) * ampX
          curPadrao[i].y = max(1.0, yBase + sin(u * PI * 1.6 - tt * 1.2) * ampY)
          curPadrao[i].z = z
        }
        fonte = curPadrao
      }

      amostrarCurva(fonte, N_SEG, amostras)

      // Alinha cabeça e os 22 segmentos ao longo da curva amostrada
      for (let i = 0; i < N_SEG; i++) {
        const cur = amostras[i]
        const alvo = i > 0 ? amostras[i - 1] : _dir.copy(cur).multiplyScalar(2).sub(amostras[1])
        segs[i].g.position.copy(cur)
        segs[i].g.lookAt(alvo)
      }
      cab.position.copy(amostras[0])
      _dir.copy(amostras[0]).multiplyScalar(2).sub(amostras[1])
      cab.lookAt(_dir)

      // Rasto de nuvem prolonga a tangente da cauda para trás (dá impulso ao jogador!)
      const cauda = amostras[N_SEG - 1]
      _dir.copy(cauda).sub(amostras[N_SEG - 2])
      const dm = _dir.length() || 1
      _dir.divideScalar(dm)
      for (let i = 0; i < rastoPts.length; i++) {
        const dist = 2.2 + i * 2.8
        const osc = sin(tt * 2.0 + i * 1.1) * 0.45
        rastoPts[i].position.set(
          cauda.x + _dir.x * dist + osc,
          cauda.y + _dir.y * dist + cos(tt * 1.6 + i) * 0.25,
          cauda.z + _dir.z * dist,
        )
      }

      // Resina de âmbar no anel da cauda desaparece suavemente com solto
      const inteiro = max(0.001, 1 - suave(0, 0.55, solto))
      resina.scale.setScalar(inteiro)
      resina.visible = solto < 0.55
      matRes.emissiveIntensity = (0.16 + 0.05 * sin(tt * 1.8)) * m10.brilho
    }

    atualizar(0, 0, undefined)
    return {
      grupo,
      atualizar,
      pouso,
      pontosPouso,
      rasto: { grupo: rastoGrp, pontos: rastoPts },
    }
  }
}
