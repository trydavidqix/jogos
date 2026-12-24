// Guardião da Floresta dos Antigos: Cervo das raízes (~6,6 m até às pontas das hastes),
// corpo de madeira viva e musgo, hastes de raízes ramificadas com folhas e resina de âmbar.
// Em fase 'preso', baixa as hastes até o chão à frente para o menino pular em cima.
// Sereno, sábio e expressivo, nunca assustador. Base em y = 0, virado para +z.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor,
  curva3, loftCor, cap, lim, mistura, suave, malhaPeca,
} from './base7.js'

const { sin, cos, max, abs, hypot, exp, atan2, PI } = Math

const COR_CASCA_A = hexLin(0x5b4430)
const COR_CASCA_B = hexLin(0x3f2e20)
const COR_CASCA_CLARA = hexLin(0x7c6044)
const COR_MUSGO_COR = hexLin(0x4b6e34)
const COR_FOLHA_A = hexLin(0x4c7c34)
const COR_FOLHA_B = hexLin(0x74a442)
const COR_BROTO = hexLin(0x9ce856)
const COR_OLHO_CER = hexLin(0xffd268)

/** Constrói geometrias partilhadas do Cervo das raízes e devolve fábrica cervo(). */
export function prepararCervo(T, m7) {
  const q0 = criarQuadro(0, 0, 0)

  // 1. Corpo esguio e nobre de madeira entrelaçada (centro y ~ 2.75 m, comprimento z = -1.9..+1.8 m)
  const geoCorpo = loftCor(T, 24, 18,
    curva3(T, [0, 2.55, -1.85], [0, 2.68, -0.55], [0, 2.82, 0.70], [0, 3.05, 1.65]),
    (t) => [cap(t, 0.88 + 0.24 * sin(t * PI), 0.14, 0.18), cap(t, 0.96 + 0.26 * sin(t * PI), 0.14, 0.18)],
    (t, g) => 0.045 * sin(g * 5 + t * 8),
    (t, g) => (sin(g) > 0.35 ? mistCor(COR_CASCA_A, COR_MUSGO_COR, 0.55) : mistCor(COR_CASCA_B, COR_CASCA_A, t * 0.5)))

  // 2. Pernas de raiz firmes tocando exatamente y = 0 (pivô no ombro/anca em y = 2.45 m -> casco em -2.45 m!)
  const geoPerna = loftCor(T, 16, 12,
    curva3(T, [0, 0, 0], [0, -1.18, -0.10], [0, -2.15, 0.08], [0, -2.45, 0.04]),
    (t) => {
      const r = t > 0.86 ? mistura(0.24, 0.44, (t - 0.86) / 0.14) : 0.36 * (1 - t * 0.42)
      return [cap(t, r, 0.06, 0.02), cap(t, r * 1.05, 0.06, 0.02)]
    },
    (t, g) => 0.06 * sin(g * 4 + t * 9),
    (t) => mistCor(COR_CASCA_A, COR_CASCA_B, t * 0.7))

  // Cauda fofa de musgo e raminhos
  const geoCauda = loftCor(T, 10, 8,
    curva3(T, [0, 0, 0], [0, -0.15, -0.45], [0, -0.45, -0.68]),
    (t) => [cap(t, 0.22 + 0.10 * sin(t * PI), 0.10, 0.16), cap(t, 0.22 + 0.10 * sin(t * PI), 0.10, 0.16)],
    null, () => COR_MUSGO_COR)

  // 3. Pescoço alto e nobre (pivô no peito [0, 2.95, 1.40], sobe +1.65 m até o crânio!)
  const geoPescoco = loftCor(T, 16, 16,
    curva3(T, [0, -0.25, -0.25], [0, 0.55, 0.25], [0, 1.45, 0.52], [0, 1.85, 0.62]),
    (t) => [cap(t, 0.64 * (1 - t * 0.40), 0.08, 0.14), cap(t, 0.72 * (1 - t * 0.36), 0.08, 0.14)],
    (t, g) => 0.04 * sin(g * 5 + t * 10),
    (t, g) => (sin(g) > 0.3 ? COR_MUSGO_COR : mistCor(COR_CASCA_A, COR_CASCA_CLARA, t * 0.4)))

  // 4. Cabeça serena de cervo (pivô na nuca [0, 1.80, 0.60] do pescoço!)
  const geoCabeca = loftCor(T, 18, 16,
    curva3(T, [0, 0.12, -0.22], [0, 0.10, 0.36], [0, -0.06, 0.96], [0, -0.16, 1.38]),
    (t) => [cap(t, 0.46 * (1 - t * 0.55), 0.18, 0.16), cap(t, 0.44 * (1 - t * 0.58), 0.18, 0.16)],
    null, (t) => (t > 0.72 ? COR_CASCA_B : COR_CASCA_CLARA))

  // Orelhas compridas serenas em volume fechado 3D + pálpebras de casca
  const bOrelhas = new BancoCor()
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bOrelhas, quadroEm(q0, sx * 0.56, 0.54, 0.06, sx * 0.35, 0, -sx * 0.65), 0.14, 0.42, 0.075,
      (u, v) => mistCor(COR_CASCA_A, COR_MUSGO_COR, v * 0.45), 9, 6)
  }
  const geoOrelhas = bOrelhas.construirGeo(T)

  const bOlho = new BancoCor()
  addEsferaArcoCor(bOlho, q0, 0.12, 0.11, 0.09, () => COR_OLHO_CER, 10, 8)
  const geoOlhoC = bOlho.construirGeo(T)

  const bPalp = new BancoCor()
  addEsferaArcoCor(bPalp, q0, 0.135, 0.125, 0.105, () => COR_CASCA_A, 10, 6)
  const geoPalp = bPalp.construirGeo(T)

  // 5. Hastes monumentais de raízes vivas + folhas (sobem até ~+2.05 m acima da cabeça -> ~6,65 m total!)
  // Quando o pescoço baixa em 'preso', a coroa larga de galhos pousa plana à frente como plataforma!
  const bHastes = new BancoCor()
  const bFolhas = new BancoCor()
  for (const sx of [-1, 1]) {
    // Haste principal curvada para cima, para os lados e para frente (forma de coroa acolhedora!)
    const troncoH = [
      [sx * 0.24, 0.38, 0.12],
      [sx * 0.85, 0.95, 0.45],
      [sx * 1.48, 1.55, 0.95],
      [sx * 1.65, 2.02, 1.48],
    ]
    addTuboArcoCor(bHastes, q0, troncoH, [0.16, 0.13, 0.10, 0.055], 8, (t) => mistCor(COR_CASCA_A, COR_CASCA_CLARA, t))
    // 3 galhos secundários + ponte transversal de raízes entrelaçadas à frente (ótima para pular em cima!)
    const ramos = [
      [[sx * 0.72, 0.85, 0.38], [sx * 0.55, 1.38, 0.95], [sx * 0.25, 1.65, 1.42]],
      [[sx * 1.28, 1.38, 0.78], [sx * 1.92, 1.72, 0.72], [sx * 2.15, 2.08, 0.88]],
      [[sx * 1.45, 1.60, 1.05], [sx * 1.12, 1.88, 1.68], [sx * 0.78, 2.04, 1.98]],
    ]
    for (const r of ramos) {
      addTuboArcoCor(bHastes, q0, r, [0.10, 0.075, 0.04], 6, () => COR_CASCA_CLARA)
      // Tufinho de 3 folhas de floresta na ponta de cada galho
      const pt = r[r.length - 1]
      for (let f = 0; f < 3; f++) {
        const a = f * 2.1 + sx
        const qf = quadroEm(q0, pt[0], pt[1], pt[2], a, 0.4, sx * 0.3)
        addSuperficieArco(bFolhas, qf, 5, 3, (u, v) => [(v - 0.5) * 0.24 * sin(u * PI), sin(u * PI) * 0.08, u * 0.48],
          (u) => mistCor(COR_FOLHA_A, COR_FOLHA_B, u), { inverter: false })
      }
    }
  }
  // Trança frontal de raízes ligando as duas hastes na altura da resina (forma um berço amplo onde o menino pisa!)
  addTuboArcoCor(bHastes, q0, [[-0.85, 1.35, 1.05], [0, 1.42, 1.28], [0.85, 1.35, 1.05]], [0.10, 0.12, 0.10], 7, () => COR_CASCA_CLARA)
  const geoHastes = bHastes.construirGeo(T)
  const geoFolhas = bFolhas.construirGeo(T)

  // Resina de âmbar prendendo o centro das hastes (profunda e translúcida!)
  const bRes = new BancoCor()
  for (const [rx, ry, rz, rr] of [[0, 1.42, 1.24, 0.48], [-0.42, 1.36, 1.12, 0.32], [0.42, 1.36, 1.12, 0.32], [0, 1.62, 1.36, 0.28]]) {
    addEsferaArcoCor(bRes, quadroEm(q0, rx, ry, rz), rr, rr * 0.92, rr * 1.05, () => COR_OLHO_CER, 11, 7)
  }
  const geoResina = bRes.construirGeo(T)

  // Broto verde novo que nasce no lugar do corte quando solto (HISTORIA.md!)
  const bBroto = new BancoCor()
  addTuboArcoCor(bBroto, q0, [[0, 1.40, 1.24], [0, 1.78, 1.28]], [0.04, 0.02], 5, () => COR_BROTO)
  for (const sx of [-1, 1]) {
    addSuperficieArco(bBroto, quadroEm(q0, 0, 1.74, 1.28, sx * 0.7, 0.3, -sx * 0.5), 5, 3,
      (u, v) => [(v - 0.5) * 0.20 * sin(u * PI), sin(u * PI) * 0.08, u * 0.38], () => COR_BROTO, { inverter: false })
  }
  const geoBroto = bBroto.construirGeo(T)

  return function criarCervo() {
    const grupo = new T.Group()
    grupo.name = 'peca-cervo'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoCorpo, m7.madeiraViva, 'cervo-corpo'))

    const cauda = malhaPeca(T, geoCauda, m7.madeiraViva, 'cervo-cauda')
    cauda.position.set(0, 2.65, -1.78)
    corpo.add(cauda)

    // 4 pernas de raiz plantadas em y = 0
    const posPernas = [
      [-0.72, 2.45, 1.18, true], [0.72, 2.45, 1.18, true],
      [-0.72, 2.45, -1.25, false], [0.72, 2.45, -1.25, false],
    ]
    const pernas = posPernas.map(([px, py, pz, frente], i) => {
      const m = malhaPeca(T, geoPerna, m7.madeiraViva, `cervo-perna-${i}`)
      m.position.set(px, py, pz)
      corpo.add(m)
      return { m, frente }
    })

    // Pescoço articulado
    const pescoco = new T.Group()
    pescoco.position.set(0, 2.95, 1.40)
    pescoco.add(malhaPeca(T, geoPescoco, m7.madeiraViva, 'cervo-pescoco'))

    // Cabeça + olhos serenos + hastes + resina + broto
    const cab = new T.Group()
    cab.position.set(0, 1.80, 0.60)
    cab.add(malhaPeca(T, geoCabeca, m7.madeiraViva, 'cervo-cabeca'))
    cab.add(malhaPeca(T, geoOrelhas, m7.madeiraViva, 'cervo-orelhas'))
    cab.add(malhaPeca(T, geoHastes, m7.madeiraViva, 'cervo-hastes'))
    cab.add(malhaPeca(T, geoFolhas, m7.folha, 'cervo-folhas'))

    const matRes = m7.ambar.clone()
    const resina = malhaPeca(T, geoResina, matRes, 'cervo-resina', false)
    const broto = malhaPeca(T, geoBroto, m7.brotoVivo, 'cervo-broto', false)
    broto.visible = false
    cab.add(resina, broto)

    const olhos = [-1, 1].map((sx) => {
      const o = malhaPeca(T, geoOlhoC, m7.olhoQuente, `cervo-olho-${sx > 0 ? 'e' : 'd'}`, false)
      o.position.set(sx * 0.34, 0.14, 0.44)
      const pl = malhaPeca(T, geoPalp, m7.madeiraViva, `cervo-palp-${sx > 0 ? 'e' : 'd'}`, false)
      pl.position.set(sx * 0.34, 0.17, 0.44)
      cab.add(o, pl)
      return { o, pl }
    })

    pescoco.add(cab)
    corpo.add(pescoco)
    grupo.add(corpo)

    let pisAnt = 0, susto = 0, pisca = 2.8, fPisca = 0
    const _v = new T.Vector3(), _inv = new T.Matrix4()

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const d = dt || 0.016
      const fase = estado?.fase ?? 'descansa'
      const u = lim(estado?.t ?? 0)
      const pisadas = lim(estado?.pisadas ?? 0, 0, 3)
      const solto = lim(estado?.solto ?? 0)
      const foco = estado?.foco ?? null

      if (pisadas > pisAnt) susto = 1.0
      pisAnt = pisadas
      susto *= exp(-d * 6.0)

      const resp = sin(t * 1.35)
      let corpoY = resp * 0.04, corpoPitch = 0, pescX = 0.05 * resp, cabX = -0.05 * resp

      if (solto > 0.05) {
        // Guardião em paz: leve reverência serena, broto novo aberto nas hastes!
        pescX = 0.22 * sin(t * 1.1) * (1 - solto * 0.5) + 0.14
        cabX = -0.10 + sin(t * 1.6) * 0.05
      } else if (fase === 'aviso') {
        const erg = suave(0, 0.72, u)
        const trem = sin(t * 22) * 0.03 * suave(0.68, 1.0, u)
        corpoPitch = mistura(0, -0.10, erg)
        pescX = mistura(0, -0.34, erg) + trem
        cabX = mistura(0, -0.18, erg)
      } else if (fase === 'bate') {
        const queda = u * u
        corpoY = mistura(0, -0.35, queda)
        corpoPitch = mistura(-0.10, 0.22, queda)
        pescX = mistura(-0.34, 1.02, queda)
        cabX = mistura(-0.18, 0.36, queda)
      } else if (fase === 'preso') {
        // Hastes presas junto ao chão à frente (~y = 0,4..1,1 m) para o menino pular em cima!
        const vib = sin(t * 18) * 0.024 * (1 - u * 0.6)
        corpoY = -0.35 - susto * 0.18
        corpoPitch = 0.22 + susto * 0.06
        pescX = 1.02 + vib
        cabX = 0.36 - vib * 0.5
      } else if (fase === 'sobe') {
        const s = suave(0, 1, u)
        corpoY = mistura(-0.35, 0, s)
        corpoPitch = mistura(0.22, 0, s)
        pescX = mistura(1.02, 0, s)
        cabX = mistura(0.36, 0, s)
      }

      corpo.position.y = corpoY
      corpo.rotation.x = corpoPitch
      pescoco.rotation.x = pescX
      cab.rotation.x = cabX
      cauda.rotation.z = sin(t * 2.2) * 0.12

      // Pernas compensam a inclinação do corpo para manter cascos assentados em y = 0
      for (const p of pernas) {
        p.m.rotation.x = -corpoPitch + (p.frente ? -corpoY * 0.45 : corpoY * 0.25)
      }

      // Resina diminui com pisadas e dá lugar ao broto novo quando solto!
      const inteiro = max(0.001, (1 - pisadas * 0.28) * (1 - suave(0, 0.45, solto)))
      resina.scale.setScalar(inteiro)
      resina.visible = solto < 0.45 && pisadas < 3
      matRes.emissiveIntensity = 0.18 + 0.07 * sin(t * 2.8)
      broto.visible = solto > 0.35
      if (broto.visible) broto.scale.setScalar(suave(0.35, 0.9, solto))

      // Olhos serenos: piscada calma + acompanhamento suave de foco
      pisca -= d
      if (pisca < 0) { pisca = 2.6 + (sin(t * 3.7) + 1) * 1.8; fPisca = 1 }
      fPisca = max(0, fPisca - d * 4.5)
      const fecha = max(sin(fPisca * PI), solto * 0.25)
      for (const { o, pl } of olhos) {
        o.scale.set(1, max(0.14, 1 - fecha * 0.85), 1)
        pl.position.y = 0.17 + (1 - fecha) * 0.09
      }

      if (foco && typeof foco.x === 'number' && fase !== 'preso') {
        grupo.updateMatrixWorld()
        _inv.copy(grupo.matrixWorld).invert()
        _v.set(foco.x, foco.y ?? 1.5, foco.z).applyMatrix4(_inv)
        const angY = lim(atan2(_v.x, max(0.8, _v.z)), -0.55, 0.55)
        pescoco.rotation.y += (angY * 0.45 - pescoco.rotation.y) * (1 - exp(-d * 4))
        cab.rotation.y += (angY * 0.55 - cab.rotation.y) * (1 - exp(-d * 5))
      } else {
        pescoco.rotation.y = sin(t * 0.7) * 0.06
        cab.rotation.y = sin(t * 0.9) * 0.06
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
