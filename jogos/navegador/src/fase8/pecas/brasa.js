// Guardião ferreiro do Coração Vulcânico: Brasa (~6,4 m de altura), de basalto e metal quente,
// avental de couro de ferreiro, sobrancelhas rabugentas e martelo largo preso por resina de âmbar.
// Em fase 'preso', o martelo pousa plano no chão à frente para o menino pular em cima.
// Rabugento, comilão de carvão e engraçado, nunca assustador. Base em y = 0, virado para +z.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  curva3, loftCor, cap, lim, mistura, suave, malhaPeca, criarMatBasaltoBrasa,
} from './base8.js'

const { sin, cos, max, abs, hypot, exp, atan2, PI } = Math

const COR_BASALTO_A = hexLin(0x3a3638)
const COR_BASALTO_B = hexLin(0x282528)
const COR_BASALTO_CL = hexLin(0x524c4e)
const COR_COURO_A = hexLin(0x6e4326)
const COR_COURO_B = hexLin(0x4c2d18)
const COR_COBRE = hexLin(0xb87638)
const COR_FERRO_M = hexLin(0x4c4e56)
const COR_OLHO_B = hexLin(0xffb848)
const COR_CABO = hexLin(0x7c502c)

/** Constrói geometrias partilhadas de Brasa e devolve fábrica brasa(). */
export function prepararBrasa(T, m8) {
  const q0 = criarQuadro(0, 0, 0)

  // 1. Pernas robustas e pés de basalto plantados firmes em y = 0 (quadril em y = 2,10 m)
  const geoPerna = loftCor(T, 14, 14,
    curva3(T, [0, 0.14, 0.10], [0, 1.05, 0.05], [0, 2.10, 0]),
    (t) => [cap(t, 0.56 + 0.12 * sin(t * PI), 0.06, 0.10), cap(t, 0.60 + 0.12 * sin(t * PI), 0.06, 0.10)],
    (t, g) => 0.04 * sin(g * 4 + t * 6),
    (t) => mistCor(COR_BASALTO_B, COR_BASALTO_A, t))

  const bPe = new BancoCor()
  addCaixaBoleada(bPe, criarQuadro(0, 0.28, 0.30), 1.12, 0.56, 1.48, 0.16, COR_BASALTO_B)
  for (const gx of [-0.34, 0, 0.34]) {
    addEsferaArcoCor(bPe, criarQuadro(gx, 0.18, 1.04), 0.18, 0.18, 0.28, () => COR_BASALTO_CL, 8, 5)
  }
  const geoPe = bPe.construirGeo(T)

  // 2. Barrigão de forja e ombros largos de basalto (y local 0..2.75 -> mundo 2,10..4,85 m)
  const geoTorso = loftCor(T, 20, 20,
    curva3(T, [0, -0.15, 0], [0, 1.10, 0.28], [0, 2.65, 0.05]),
    (t) => [cap(t, 1.48 + 0.42 * sin(t * PI * 0.9), 0.10, 0.18), cap(t, 1.38 + 0.44 * sin(t * PI * 0.82), 0.10, 0.18)],
    (t, g) => 0.045 * sin(g * 5 + t * 7),
    (t) => mistCor(COR_BASALTO_B, COR_BASALTO_A, 0.3 + 0.65 * t))

  // Avental grosso de couro de ferreiro com alças cruzadas, bolso e rebites de cobre!
  const bAvental = new BancoCor()
  addSuperficieArco(bAvental, criarQuadro(0, 2.25, 0.10), 12, 10, (u, v) => {
    const a = (u - 0.5) * PI * 0.72
    const rr = 1.65 + sin(v * PI) * 0.58 + v * 0.08
    return [sin(a) * rr, -v * 2.65, cos(a) * rr]
  }, (u, v) => (abs(u - 0.5) > 0.40 || v > 0.88 ? COR_COURO_B : COR_COURO_A), { inverter: false })
  // Alças sobre os ombros + bolso frontal de ferramentas
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bAvental, q0, [[sx * 0.72, 2.20, 1.25], [sx * 0.88, 2.72, 0.25], [sx * 0.72, 1.85, -1.15]], 0.13, 6, () => COR_COURO_B)
  }
  addCaixaBoleada(bAvental, criarQuadro(0, 0.88, 2.37), 1.15, 0.62, 0.16, 0.05, COR_COURO_B)
  for (const sx of [-1,1]) {
    addEsferaArcoCor(bAvental,criarQuadro(.47*sx,1.08,2.46),.055,.055,.04,()=>COR_COBRE,8,6)
    addTuboArcoCor(bAvental,q0,[[.27*sx,1,2.38],[.43*sx,1.54,2.25]],.062,8,()=>COR_CABO)
  }
  const geoAvental = bAvental.construirGeo(T)

  // 3. Cabeça rabugenta e simpática de Brasa (y local 0..1,60 -> topo ~6,45 m!): focinho largo, chifres rombudos e sobrancelhas grossas!
  const bCab = new BancoCor()
  addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.72, 0.08), 1.08, 0.88, 1.12, (u, v) => mistCor(COR_BASALTO_A, COR_BASALTO_CL, 1 - v * 0.5), 16, 12)
  // Focinho largo de vulcão/forja + queixo forte + dois chifres baixos e rombudos (amigáveis!)
  addCaixaBoleada(bCab, quadroEm(q0, 0, 0.44, 1.05), 1.32, 0.58, 0.78, 0.18, COR_BASALTO_CL)
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bCab, q0, [[sx * 0.75, 1.22, -0.05], [sx * 1.18, 1.56, 0.12], [sx * 1.28, 1.72, 0.35]], [0.26, 0.18, 0.08], 7, () => COR_BASALTO_CL)
  }
  const geoCab = bCab.construirGeo(T)

  const bOlho = new BancoCor()
  addEsferaArcoCor(bOlho, q0, 0.21, 0.18, 0.14, () => COR_OLHO_B, 10, 8)
  const geoOlho = bOlho.construirGeo(T)

  const bSobr = new BancoCor()
  addCaixaBoleada(bSobr, q0, 0.58, 0.18, 0.24, 0.06, COR_BASALTO_CL)
  const geoSobr = bSobr.construirGeo(T)

  // 4. Braços musculosos de basalto com ombreiras de ferro forjado (comprimento ~2,45 m)
  const bOmbro = new BancoCor()
  addEsferaArcoCor(bOmbro, q0, 0.82, 0.74, 0.82, () => COR_FERRO_M, 14, 10)
  addTuboArcoCor(bOmbro, q0, [[0, -0.22, 0], [0, -0.04, 0]], [0.86, 0.84], 14, () => COR_COBRE)
  const geoOmbro = bOmbro.construirGeo(T)

  const geoBraco = loftCor(T, 14, 12,
    curva3(T, [0, 0, 0], [0, -1.20, 0.16], [0, -2.42, 0.24]),
    (t) => [cap(t, 0.44 + 0.12 * sin(t * PI), 0.10, 0.12), cap(t, 0.46 + 0.12 * sin(t * PI), 0.10, 0.12)],
    (t, g) => 0.04 * sin(g * 4 + t * 8),
    (t) => mistCor(COR_BASALTO_A, COR_BASALTO_B, t * 0.5))

  // 5. Martelo de forja gigante (pivô na mão direita, cabo ao longo de +z até z = 3,9 m, cabeça chata larga 2,0 x 1,15 m!)
  const bMartCabo = new BancoCor()
  addTuboArcoCor(bMartCabo, quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), [[0, -0.85, 0], [0, 3.85, 0]], [0.18, 0.22], 10, () => COR_CABO)
  const geoMartCabo = bMartCabo.construirGeo(T)

  const bMartCab = new BancoCor()
  // Cabeça pesada e bem plana no topo (+y) para servir de plataforma firme ao menino quando preso!
  addCaixaBoleada(bMartCab, quadroEm(q0, 0, 0, 3.85), 2.15, 1.05, 1.38, 0.14, COR_FERRO_M)
  addCaixaBoleada(bMartCab, quadroEm(q0, 0, 0, 3.85), 0.52, 1.14, 1.46, 0.08, COR_COBRE)
  for (const sx of [-1,1]) {
    addCaixaBoleada(bMartCab,quadroEm(q0,sx*.88,0,3.85),.16,1.11,1.43,.04,COR_COBRE)
    addEsferaArcoCor(bMartCab,criarQuadro(sx*.56,.53,3.85),.12,.025,.12,()=>COR_COBRE,10,5)
  }
  const geoMartCab = bMartCab.construirGeo(T)

  // Resina de âmbar prendendo a mão ao cabo do martelo (profunda e translúcida!)
  const bRes = new BancoCor()
  for (const [rx, ry, rz, rr] of [[0, 0.04, 0.28, 0.62], [0.34, 0.20, 0.45, 0.40], [-0.32, -0.18, 0.40, 0.42], [0.10, 0.30, -0.05, 0.36]]) {
    addEsferaArcoCor(bRes, quadroEm(q0, rx, ry, rz), rr, rr * 1.04, rr * 0.96, () => COR_OLHO_B, 11, 7)
  }
  const geoResina = bRes.construirGeo(T)

  // Tenaz de ferreiro na mão esquerda
  const bTenaz = new BancoCor()
  addTuboArcoCor(bTenaz, quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), [[0, -0.35, 0], [0, 1.65, 0]], 0.075, 6, () => COR_FERRO_M)
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bTenaz, q0, [[0, 0, 1.45], [sx * 0.26, 0, 1.85], [sx * 0.10, 0, 2.18]], 0.065, 5, () => COR_COBRE)
  }
  const geoTenaz = bTenaz.construirGeo(T)

  return function criarBrasa() {
    const grupo = new T.Group()
    grupo.name = 'peca-brasa'

    const { mat: matBasalto, uCalor } = criarMatBasaltoBrasa(T, m8.brilho)

    for (const sx of [-1, 1]) {
      const p = malhaPeca(T, geoPerna, matBasalto, `brasa-perna-${sx > 0 ? 'e' : 'd'}`)
      p.position.set(sx * 0.92, 0, 0)
      grupo.add(p)
      const pe = malhaPeca(T, geoPe, matBasalto, `brasa-pe-${sx > 0 ? 'e' : 'd'}`)
      pe.position.set(sx * 0.92, 0, 0)
      grupo.add(pe)
    }

    const tronco = new T.Group()
    tronco.position.set(0, 2.10, 0)
    tronco.add(malhaPeca(T, geoTorso, matBasalto, 'brasa-torso'))
    tronco.add(malhaPeca(T, geoAvental, m8.couro, 'brasa-avental'))

    const cab = new T.Group()
    cab.position.set(0, 2.68, 0.12)
    cab.add(malhaPeca(T, geoCab, matBasalto, 'brasa-cabeca'))
    const olhos = [-1, 1].map((sx) => {
      const o = malhaPeca(T, geoOlho, m8.olhoBrasa, `brasa-olho-${sx > 0 ? 'e' : 'd'}`, false)
      o.position.set(sx * 0.36, 0.86, 1.04)
      const sob = malhaPeca(T, geoSobr, matBasalto, `brasa-sobr-${sx > 0 ? 'e' : 'd'}`, false)
      sob.position.set(sx * 0.36, 1.10, 1.12)
      const pupila=malhaPeca(T,geoOlho,m8.olhoEscuro,'pupila',false)
      pupila.scale.set(.44,.67,.42)
      pupila.position.set(-sx*.024,0,.118)
      o.position.z=1.145
      o.add(pupila)
      cab.add(o, sob)
      return { o, sob, sx }
    })
    tronco.add(cab)

    // Braço DIREITO (-x local) segurando o martelo + resina de âmbar
    const bracoDir = new T.Group()
    bracoDir.position.set(-2.05, 2.30, 0.10)
    bracoDir.add(malhaPeca(T, geoOmbro, m8.metalForja, 'brasa-ombro-d'))
    bracoDir.add(malhaPeca(T, geoBraco, matBasalto, 'brasa-braco-d'))
    const punhoDir = new T.Group()
    punhoDir.position.set(0, -2.42, 0.24)
    const cabo = malhaPeca(T, geoMartCabo, m8.madeira, 'brasa-martelo-cabo')
    const topo = malhaPeca(T, geoMartCab, m8.metalForja, 'brasa-martelo-cabeca')
    punhoDir.add(cabo, topo)
    const alvo = new T.Vector3(), eixo = new T.Vector3(0,0,1)
    const giro = new T.Quaternion(), repouso = new T.Quaternion(), centro = new T.Vector3()
    const matRes = m8.ambar.clone()
    const resina = malhaPeca(T, geoResina, matRes, 'brasa-resina', false)
    punhoDir.add(resina)
    bracoDir.add(punhoDir)
    tronco.add(bracoDir)

    // Braço ESQUERDO (+x local) com tenaz de ferreiro
    const bracoEsq = new T.Group()
    bracoEsq.position.set(2.05, 2.30, 0.10)
    bracoEsq.add(malhaPeca(T, geoOmbro, m8.metalForja, 'brasa-ombro-e'))
    bracoEsq.add(malhaPeca(T, geoBraco, matBasalto, 'brasa-braco-e'))
    const tenaz = malhaPeca(T, geoTenaz, m8.metalForja, 'brasa-tenaz')
    tenaz.position.set(0, -2.35, 0.24)
    bracoEsq.add(tenaz)
    tronco.add(bracoEsq)

    grupo.add(tronco)

    let pisAnt = 0, susto = 0, pisca = 2.6, fPisca = 0
    const _v = new T.Vector3(), _inv = new T.Matrix4()

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const d = dt || 0.016
      const fase = estado?.fase ?? 'descansa'
      const u = lim(estado?.t ?? 0)
      const pisadas = lim(estado?.pisadas ?? 0, 0, 3)
      const solto = lim(estado?.solto ?? 0)
      const foco = estado?.foco ?? null
      const calor = lim(estado?.calor ?? 0.45)

      if (pisadas > pisAnt) susto = 1.0
      pisAnt = pisadas
      susto *= exp(-d * 6.0)

      // Respiração calma do calor (zero cintilação rápida!)
      const resp = sin(t * 1.55)
      uCalor.value = lim(calor + resp * 0.06, 0, 1)

      const agacha = fase === 'preso' ? 0.34 : (fase === 'bate' ? 0.34 * u * u : (fase === 'sobe' ? 0.34 * (1 - suave(0, 1, u)) : 0))
      tronco.position.y = 2.10 - agacha + resp * 0.05 - susto * 0.22

      let pitchT = 0.03 * resp, bDirX = -0.35, bDirZ = -0.15, pDirX = -0.45, bEsqX = -0.25, bEsqZ = 0.18
      if (solto > 0.05) {
        pitchT = -0.04 + resp * 0.03
        bDirX = -0.20; bDirZ = -0.25; pDirX = 0.28
        bEsqX = -2.15 + sin(t * 3.8) * 0.22 * solto
        bEsqZ = 0.38 + sin(t * 3.8) * 0.18 * solto
      } else if (fase === 'aviso') {
        const erg = suave(0, 0.72, u)
        pitchT = mistura(0.02, -0.22, erg)
        bDirX = mistura(-0.35, -2.52, erg) + sin(t * 12) * 0.03 * suave(0.7, 1, u)
        bDirZ = mistura(-0.15, 0.24, erg)
        pDirX = mistura(-0.45, -0.26, erg)
        bEsqX = mistura(-0.25, 0.35, erg)
      } else if (fase === 'bate') {
        const queda = u * u
        pitchT = mistura(-0.22, 0.46, queda)
        bDirX = mistura(-2.52, -0.68, queda)
        bDirZ = mistura(0.24, 0.34, queda)
        pDirX = mistura(-0.26, 0.40, queda)
        bEsqX = mistura(0.35, 0.45, queda)
      } else if (fase === 'preso') {
        // Martelo pousado firme no chão à frente (~y = 0,55..1,05 m), tentando puxar com graça!
        const puxa = sin(t * 8.0) * 0.028 * (1 - u * 0.5)
        pitchT = 0.46 + susto * 0.10 + puxa
        bDirX = -0.68 + puxa
        bDirZ = 0.34
        pDirX = 0.40 - puxa * 0.4
        bEsqX = 0.38 + sin(t * 3.2) * 0.06
      } else if (fase === 'sobe') {
        const s = suave(0, 1, u)
        pitchT = mistura(0.46, 0.02, s)
        bDirX = mistura(-0.68, -0.35, s)
        bDirZ = mistura(0.34, -0.15, s)
        pDirX = mistura(0.40, -0.45, s)
        bEsqX = mistura(0.38, -0.25, s)
      }

      tronco.rotation.x = pitchT
      bracoDir.rotation.set(bDirX, 0, bDirZ)
      punhoDir.rotation.x = pDirX
      bracoEsq.rotation.set(bEsqX, 0, bEsqZ)

      // A mão pode tremer. A face de apoio fica horizontal no mesmo lugar.
      const apoio = fase === 'preso' ? 1 : fase === 'bate' ? suave(.62,1,u) :
        fase === 'sobe' ? 1-suave(0,.52,u) : 0
      cabo.quaternion.identity()
      cabo.scale.z = 1
      topo.quaternion.identity()
      topo.position.set(0,0,0)
      if (apoio) {
        tronco.updateMatrix()
        bracoDir.updateMatrix()
        punhoDir.updateMatrix()
        _inv.multiplyMatrices(tronco.matrix,bracoDir.matrix).multiply(punhoDir.matrix).invert()
        alvo.set(-.75,.57,5.55).applyMatrix4(_inv)
        centro.set(0,0,3.85).lerp(alvo,apoio)
        cabo.scale.z = centro.length()/3.85
        cabo.quaternion.setFromUnitVectors(eixo,alvo.copy(centro).normalize())
        giro.setFromRotationMatrix(_inv)
        topo.quaternion.slerpQuaternions(repouso,giro,apoio)
        topo.position.set(0,0,-3.85).applyQuaternion(topo.quaternion).add(centro)
      }

      // Resina de âmbar moderada, encolhe com pisadas (0..3) e some em solto
      const inteiro = max(0.001, (1 - pisadas * 0.28) * (1 - suave(0, 0.45, solto)))
      resina.scale.setScalar(inteiro)
      resina.visible = solto < 0.45 && pisadas < 3
      matRes.emissiveIntensity = (0.16 + 0.04 * sin(t * 1.8)) * m8.brilho

      // Expressão rabugenta-engraçada nas sobrancelhas e olhos
      pisca -= d
      if (pisca < 0) { pisca = 2.4 + (sin(t * 3.9) + 1) * 1.6; fPisca = 1 }
      fPisca = max(0, fPisca - d * 5.0)
      const ey = max(0.14, 1 - sin(fPisca * PI) * 0.86 + susto * 0.22)
      const carranca = solto > 0.3 ? -0.18 : (fase === 'preso' ? -0.12 : (fase === 'aviso' || fase === 'bate' ? 0.30 : 0.16))
      for (const { o, sob, sx } of olhos) {
        o.scale.set(1, ey, 1)
        sob.rotation.z = sx * carranca
        sob.position.y = 1.10 + (solto > 0.3 || fase === 'preso' ? 0.08 : 0) + susto * 0.08
      }

      if (foco && typeof foco.x === 'number') {
        grupo.updateMatrixWorld()
        _inv.copy(grupo.matrixWorld).invert()
        _v.set(foco.x, foco.y ?? 1.5, foco.z).applyMatrix4(_inv)
        const angY = lim(atan2(_v.x, max(0.6, _v.z)), -0.60, 0.60)
        const angX = lim(-atan2(_v.y - 5.2, hypot(_v.x, _v.z)), -0.32, 0.40)
        cab.rotation.y += (angY - cab.rotation.y) * (1 - exp(-d * 5.5))
        cab.rotation.x += (angX - cab.rotation.x) * (1 - exp(-d * 5.5))
      } else {
        cab.rotation.y = sin(t * 0.8) * 0.08
        cab.rotation.x = -pitchT * 0.42
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
