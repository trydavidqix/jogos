// Guardião de Valdora: cavaleiro de bronze (~6,5 m de altura) com armadura de pátina,
// elmo redondo com penacho e olhos expressivos, tabardo de feira e espada larga presa por
// resina de âmbar na mão direita. Quando bate, a espada pousa plana à frente (y ~ 0,4 m)
// para o menino pular em cima. Expressivo e amigável, nunca assustador.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  curva3, loftCor, cap, lim, mistura, suave, malhaPeca,
} from './base6.js'

const { sin, cos, max, min, abs, hypot, exp, atan2, PI } = Math

const COR_BRONZE_A = hexLin(0x9a7546)
const COR_BRONZE_B = hexLin(0x705332)
const COR_BRONZE_OURO = hexLin(0xc89a42)
const COR_ELMO_ESCURO = hexLin(0x1e1814)
const COR_OLHO_AMBAR = hexLin(0xffd268)
const COR_TABARDO_A = hexLin(0x8e2c26)
const COR_TABARDO_B = hexLin(0xd6a640)
const COR_PENACHO = hexLin(0xb03628)

/** Constrói geometrias partilhadas do cavaleiro de bronze e devolve fábrica cavaleiro(). */
export function prepararCavaleiro(T, m6) {
  // 1. Pernas robustas + botas/sabatons plantadas firmes em y = 0 (altura quadril = 2.55 m)
  const geoPerna = loftCor(T, 16, 14,
    curva3(T, [0, 0.12, 0.10], [0, 1.25, 0.04], [0, 2.55, 0]),
    (t) => [cap(t, 0.44 + 0.12 * sin(t * PI), 0.06, 0.10), cap(t, 0.48 + 0.12 * sin(t * PI), 0.06, 0.10)],
    (t) => (abs(t - 0.5) < 0.08 ? 0.12 : 0),
    (t) => (abs(t - 0.5) < 0.08 ? COR_BRONZE_OURO : mistCor(COR_BRONZE_B, COR_BRONZE_A, t)))

  const bBota = new BancoCor()
  addCaixaBoleada(bBota, criarQuadro(0, 0.24, 0.26), 0.96, 0.48, 1.38, 0.14, COR_BRONZE_B)
  addEsferaArcoCor(bBota, criarQuadro(0, 0.26, 0.86), 0.46, 0.26, 0.42, () => COR_BRONZE_A, 10, 6)
  const geoBota = bBota.construirGeo(T)

  // 2. Couraça abaulada em sino (y local 0..2.45 -> mundo 2.55..5.0 m) com cinturão e brasão solar
  const geoTorso = loftCor(T, 18, 20,
    curva3(T, [0, -0.15, 0], [0, 1.15, 0.12], [0, 2.38, 0]),
    (t) => [cap(t, 1.15 + 0.42 * sin(t * PI * 0.85), 0.08, 0.16), cap(t, 0.95 + 0.34 * sin(t * PI * 0.85), 0.08, 0.16)],
    (t, g) => 0.035 * sin(t * PI) * (cos(g) > 0.3 ? 1 : 0.3),
    (t) => (t < 0.18 ? COR_BRONZE_OURO : mistCor(COR_BRONZE_B, COR_BRONZE_A, 0.25 + 0.7 * t)))

  // Tabardo e capa em panoCor sem textura
  const bTab = new BancoCor()
  addSuperficieArco(bTab, criarQuadro(0, 2.45, 1.02), 8, 8, (u, v) => {
    const lx = (u - 0.5) * (1.25 + v * 0.35)
    const ly = -v * 1.95
    const lz = sin(v * PI) * 0.16
    return [lx, ly, lz]
  }, (u, v) => (abs(u - 0.5) > 0.38 || v > 0.86 ? COR_TABARDO_B : COR_TABARDO_A), { inverter: false })
  const geoTabardo = bTab.construirGeo(T)

  const bCapa = new BancoCor()
  addSuperficieArco(bCapa, criarQuadro(0, 0, 0), 10, 10, (u, v) => {
    const lx = (u - 0.5) * (2.3 + v * 1.1)
    const ly = -v * 3.8
    const lz = -v * 0.65 - sin(u * PI * 3) * 0.16 * v
    return [lx, ly, lz]
  }, (u, v) => (abs(u - 0.5) > 0.42 || v > 0.88 ? COR_TABARDO_B : COR_TABARDO_A), { inverter: true })
  const geoCapa = bCapa.construirGeo(T)

  // 3. Elmo redondo amigável (y local 0..1.55 -> topo total ~6,45 m!) com abertura larga para 2 olhos quentes
  const bElmo = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  addEsferaArcoCor(bElmo, quadroEm(q0, 0, 0.78, 0), 0.92, 0.94, 0.96, (u, v) => mistCor(COR_BRONZE_A, COR_BRONZE_OURO, v < 0.22 ? 0.65 : 0.15), 18, 12)
  // Aba redonda de chapéu-elmo + aro dourado + fundo escuro do visor
  addTuboArcoCor(bElmo, q0, [[0, 0.12, 0], [0, 0.28, 0]], [1.14, 1.04], 18, () => COR_BRONZE_OURO)
  addCaixaBoleada(bElmo, quadroEm(q0, 0, 0.74, 0.80), 1.12, 0.42, 0.34, 0.10, COR_ELMO_ESCURO)
  // Crista do penacho em cima do elmo
  addTuboArcoCor(bElmo, q0, [[0, 1.62, 0.2], [0, 1.88, -0.15], [0, 1.68, -0.58]], [0.12, 0.18, 0.14], 8, () => COR_BRONZE_OURO)
  const geoElmo = bElmo.construirGeo(T)

  // Penacho vermelho vivo
  const geoPenacho = loftCor(T, 12, 10,
    curva3(T, [0, 1.85, 0.15], [0, 2.28, -0.20], [0, 2.05, -0.95], [0, 1.45, -1.25]),
    (t) => [cap(t, 0.14 + 0.10 * sin(t * PI), 0.10, 0.18), cap(t, 0.24 + 0.14 * sin(t * PI), 0.10, 0.18)],
    null, () => COR_PENACHO)

  // Olhos quentes e sobrancelhas móveis de bronze (dão muita expressão sem assustar!)
  const bOlho = new BancoCor()
  addEsferaArcoCor(bOlho, q0, 0.19, 0.19, 0.14, () => COR_OLHO_AMBAR, 10, 8)
  const geoOlhoK = bOlho.construirGeo(T)
  const bSobr = new BancoCor()
  addCaixaBoleada(bSobr, q0, 0.44, 0.11, 0.16, 0.04, COR_BRONZE_OURO)
  const geoSobr = bSobr.construirGeo(T)

  // 4. Ombreira redonda, braço e antebraço articulados + manopla
  const bOmbro = new BancoCor()
  addEsferaArcoCor(bOmbro, q0, 0.72, 0.66, 0.72, () => COR_BRONZE_A, 14, 10)
  addTuboArcoCor(bOmbro, q0, [[0, -0.18, 0], [0, -0.02, 0]], [0.76, 0.74], 14, () => COR_BRONZE_OURO)
  const geoOmbro = bOmbro.construirGeo(T)

  const geoBraco = loftCor(T, 12, 12,
    curva3(T, [0, 0, 0], [0, -1.15, 0.14], [0, -2.35, 0.22]),
    (t) => [cap(t, 0.36 + 0.08 * sin(t * PI), 0.10, 0.12), cap(t, 0.38 + 0.08 * sin(t * PI), 0.10, 0.12)],
    null, (t) => mistCor(COR_BRONZE_A, COR_BRONZE_B, t * 0.5))

  // 5. Espada larga de bronze (lâmina plana de 4,8 m x 0,92 m de largura — ótimo trampolim para o menino!)
  // Pivô no punho (0,0,0), lâmina estendendo-se para +z (plana no plano XZ!).
  const bEsp = new BancoCor()
  // Pomo + punho + guarda-mão dourado
  addEsferaArcoCor(bEsp, quadroEm(q0, 0, 0, -0.78), 0.26, 0.26, 0.26, () => COR_BRONZE_OURO, 10, 6)
  addTuboArcoCor(bEsp, quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), [[0, -0.68, 0], [0, 0.28, 0]], 0.14, 8, () => COR_BRONZE_B)
  addCaixaBoleada(bEsp, quadroEm(q0, 0, 0, 0.32), 1.85, 0.28, 0.32, 0.08, COR_BRONZE_OURO)
  // Lâmina larga chanfrada de bronze + sulco dourado central + ponta arredondada (amigável!)
  addCaixaBoleada(bEsp, quadroEm(q0, 0, 0, 2.55), 0.96, 0.22, 4.15, 0.07, (nx, ny) => (abs(nx) < 0.25 ? COR_BRONZE_OURO : COR_BRONZE_A))
  addEsferaArcoCor(bEsp, quadroEm(q0, 0, 0, 4.62), 0.46, 0.11, 0.62, () => COR_BRONZE_A, 10, 6)
  const geoEspada = bEsp.construirGeo(T)

  // Resina de âmbar orgânica encaixada sobre a mão e guarda-mão da espada (profunda e translúcida!)
  const bRes = new BancoCor()
  for (const [rx, ry, rz, rr] of [[0, 0.05, 0.25, 0.64], [0.35, 0.22, 0.42, 0.42], [-0.32, -0.18, 0.38, 0.44], [0.14, 0.32, -0.08, 0.38]]) {
    addEsferaArcoCor(bRes, quadroEm(q0, rx, ry, rz), rr, rr * 1.06, rr * 0.96, () => COR_BRONZE_OURO, 12, 8)
  }
  const geoResina = bRes.construirGeo(T)

  // Escudo redondo pequeno de feira na mão esquerda
  const bEsc = new BancoCor()
  addTuboArcoCor(bEsc, quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), [[0, -0.09, 0], [0, 0.09, 0]], [0.95, 0.88], 16, () => COR_BRONZE_A)
  addEsferaArcoCor(bEsc, quadroEm(q0, 0, 0, 0.12), 0.32, 0.32, 0.16, () => COR_BRONZE_OURO, 10, 6)
  const geoEscudo = bEsc.construirGeo(T)

  return function criarCavaleiro() {
    const grupo = new T.Group()
    grupo.name = 'peca-cavaleiro'

    // Base das pernas firmes em y = 0
    for (const sx of [-1, 1]) {
      const p = malhaPeca(T, geoPerna, m6.bronze, `cav-perna-${sx > 0 ? 'e' : 'd'}`)
      p.position.set(sx * 0.72, 0, 0)
      grupo.add(p)
      const bt = malhaPeca(T, geoBota, m6.bronze, `cav-bota-${sx > 0 ? 'e' : 'd'}`)
      bt.position.set(sx * 0.72, 0, 0)
      grupo.add(bt)
    }

    // Tronco superior articulado (inclina na batida, respira e reage às pisadas!)
    const tronco = new T.Group()
    tronco.position.set(0, 2.55, 0)
    tronco.add(malhaPeca(T, geoTorso, m6.bronze, 'cav-torso'))
    tronco.add(malhaPeca(T, geoTabardo, m6.pano, 'cav-tabardo'))

    const capa = malhaPeca(T, geoCapa, m6.pano, 'cav-capa')
    capa.position.set(0, 2.25, -0.92)
    tronco.add(capa)

    // Cabeça / elmo redondo + olhos quentes + sobrancelhas móveis + penacho
    const cab = new T.Group()
    cab.position.set(0, 2.40, 0.05)
    cab.add(malhaPeca(T, geoElmo, m6.bronze, 'cav-elmo'))
    const penacho = malhaPeca(T, geoPenacho, m6.pano, 'cav-penacho')
    cab.add(penacho)
    const olhos = [-1, 1].map((sx) => {
      const o = malhaPeca(T, geoOlhoK, m6.olhoQuente, `cav-olho-${sx > 0 ? 'e' : 'd'}`, false)
      o.position.set(sx * 0.28, 0.74, 0.92)
      const sob = malhaPeca(T, geoSobr, m6.bronze, `cav-sobr-${sx > 0 ? 'e' : 'd'}`, false)
      sob.position.set(sx * 0.28, 0.96, 0.98)
      cab.add(o, sob)
      return { o, sob, sx }
    })
    tronco.add(cab)

    // Braço DIREITO (-x local = direita de quem olha para +z!) segurando a espada + resina de âmbar
    const bracoDir = new T.Group()
    bracoDir.position.set(-1.72, 2.15, 0.10)
    bracoDir.add(malhaPeca(T, geoOmbro, m6.bronze, 'cav-ombro-d'))
    bracoDir.add(malhaPeca(T, geoBraco, m6.bronze, 'cav-braco-d'))
    const punhoDir = new T.Group()
    punhoDir.position.set(0, -2.35, 0.22)
    punhoDir.add(malhaPeca(T, geoEspada, m6.bronze, 'cav-espada'))
    const matRes = m6.ambar.clone()
    const resina = malhaPeca(T, geoResina, matRes, 'cav-resina', false)
    punhoDir.add(resina)
    bracoDir.add(punhoDir)
    tronco.add(bracoDir)

    // Braço ESQUERDO (+x local) com escudo redondo / aceno
    const bracoEsq = new T.Group()
    bracoEsq.position.set(1.72, 2.15, 0.10)
    bracoEsq.add(malhaPeca(T, geoOmbro, m6.bronze, 'cav-ombro-e'))
    bracoEsq.add(malhaPeca(T, geoBraco, m6.bronze, 'cav-braco-e'))
    const escudo = malhaPeca(T, geoEscudo, m6.bronze, 'cav-escudo')
    escudo.position.set(0.28, -2.05, 0.46)
    escudo.rotation.y = 0.55
    bracoEsq.add(escudo)
    tronco.add(bracoEsq)

    grupo.add(tronco)

    let pisAnt = 0, susto = 0, pisca = 2.4, fPisca = 0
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
      susto *= exp(-d * 6.5)

      const resp = sin(t * 1.6)
      const agacha = fase === 'preso' ? 0.38 : (fase === 'bate' ? 0.38 * u * u : (fase === 'sobe' ? 0.38 * (1 - suave(0, 1, u)) : 0))
      tronco.position.y = 2.55 - agacha + resp * 0.05 - susto * 0.24
      capa.rotation.x = 0.10 + sin(t * 2.3) * 0.06
      penacho.rotation.z = sin(t * 3.1) * 0.07

      // Pose da espada conforme fase: em 'preso', lâmina pousa plana à frente (~y = 0,4..1,1 m) para o menino pular!
      let pitchT = 0.04 * resp, bDirX = -0.35, bDirZ = -0.18, pDirX = -0.45, bEsqX = -0.25, bEsqZ = 0.18
      if (solto > 0.05) {
        // Guardião livre e aliviado: baixa a espada de lado e acena com o braço esquerdo!
        pitchT = -0.04 + resp * 0.03
        bDirX = -0.18; bDirZ = -0.28; pDirX = 0.35
        bEsqX = -2.25 + sin(t * 4.5) * 0.25 * solto
        bEsqZ = 0.42 + sin(t * 4.5) * 0.20 * solto
      } else if (fase === 'aviso') {
        const erg = suave(0, 0.72, u)
        const trem = sin(t * 26) * 0.05 * suave(0.65, 1.0, u)
        pitchT = mistura(0.02, -0.24, erg)
        bDirX = mistura(-0.35, -2.55, erg) + trem
        bDirZ = mistura(-0.18, 0.22, erg)
        pDirX = mistura(-0.45, -0.30, erg)
        bEsqX = mistura(-0.25, 0.35, erg)
      } else if (fase === 'bate') {
        const queda = u * u
        pitchT = mistura(-0.24, 0.48, queda)
        bDirX = mistura(-2.55, -0.68, queda)
        bDirZ = mistura(0.22, 0.32, queda)
        pDirX = mistura(-0.30, 0.42, queda)
        bEsqX = mistura(0.35, 0.48, queda)
      } else if (fase === 'preso') {
        // Espada cravada quase plana no chão à frente, tentando soltar com leve vibração!
        const puxa = sin(t * 20) * 0.032 * (1 - u * 0.6)
        pitchT = 0.48 + susto * 0.10 + puxa
        bDirX = -0.68 + puxa
        bDirZ = 0.32
        pDirX = 0.42 - puxa * 0.5
        bEsqX = 0.42 + sin(t * 5) * 0.08
      } else if (fase === 'sobe') {
        const s = suave(0, 1, u)
        pitchT = mistura(0.48, 0.02, s)
        bDirX = mistura(-0.68, -0.35, s)
        bDirZ = mistura(0.32, -0.18, s)
        pDirX = mistura(0.42, -0.45, s)
        bEsqX = mistura(0.42, -0.25, s)
      }

      tronco.rotation.x = pitchT
      bracoDir.rotation.set(bDirX, 0, bDirZ)
      punhoDir.rotation.x = pDirX
      bracoEsq.rotation.set(bEsqX, 0, bEsqZ)

      // Resina de âmbar encolhe com pisadas (0..3) e desaparece em solto
      const inteiro = max(0.001, (1 - pisadas * 0.28) * (1 - suave(0, 0.45, solto)))
      resina.scale.setScalar(inteiro)
      resina.visible = solto < 0.45 && pisadas < 3
      matRes.emissiveIntensity = 0.18 + 0.07 * sin(t * 3.0)

      // Expressão do elmo: piscar + sobrancelhas + seguir foco com a cabeça
      pisca -= d
      if (pisca < 0) { pisca = 2.2 + (sin(t * 4.3) + 1.1) * 1.5; fPisca = 1 }
      fPisca = max(0, fPisca - d * 5.5)
      const escOlhoY = max(0.12, 1 - sin(fPisca * PI) * 0.88 + susto * 0.25)
      const seriedade = fase === 'aviso' || fase === 'bate' ? 0.24 : (fase === 'preso' ? -0.22 : (solto > 0.3 ? -0.18 : 0.04))
      for (const { o, sob, sx } of olhos) {
        o.scale.set(1, escOlhoY, 1)
        sob.rotation.z = sx * seriedade
        sob.position.y = 0.96 + (fase === 'preso' || solto > 0.3 ? 0.08 : 0) + susto * 0.08
      }

      if (foco && typeof foco.x === 'number') {
        grupo.updateMatrixWorld()
        _inv.copy(grupo.matrixWorld).invert()
        _v.set(foco.x, foco.y ?? 1.5, foco.z).applyMatrix4(_inv)
        const angY = lim(atan2(_v.x, max(0.5, _v.z)), -0.65, 0.65)
        const angX = lim(-atan2(_v.y - 5.4, hypot(_v.x, _v.z)), -0.35, 0.45)
        cab.rotation.y += (angY - cab.rotation.y) * (1 - exp(-d * 6))
        cab.rotation.x += (angX - cab.rotation.x) * (1 - exp(-d * 6))
      } else {
        cab.rotation.y = sin(t * 0.8) * 0.10
        cab.rotation.x = -pitchT * 0.45
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
