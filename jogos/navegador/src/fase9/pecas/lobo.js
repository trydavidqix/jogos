// Guardião da Cordilheira de Cristal: Lobo da geada (~6,3 m de altura até as orelhas),
// de gelo e pelo de neve com sombra azulada, cachecol velho de batedor e resina de âmbar
// a prender a pata dianteira direita. Em fase 'preso', a pata baixa até o chão à frente
// e fica presa para o menino pular em cima. Fala pouco, é distraído e gentil; nunca assustador,
// dentes discretos. Base em y = 0, virado para +z.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  curva3, loftCor, cap, lim, mistura, suave, malhaPeca,
} from './base9.js'

const { sin, cos, max, hypot, exp, atan2, PI } = Math

// Neve e pelo em tons frios contidos (nunca branco estourado!)
const COR_PELO_CIMA = hexLin(0xd4e2f2)
const COR_PELO_LADO = hexLin(0xa8c2df)
const COR_PELO_SOMBRA = hexLin(0x7e9ec2)
const COR_GELO_CRISTA = hexLin(0x78bce4)
const COR_GELO_FUNDO = hexLin(0x4b87b8)
const COR_FOCINHO = hexLin(0x283648)
const COR_DENTE = hexLin(0xc8d4e0)
const COR_CACHECOL_A = hexLin(0x9a3d34) // lã gasta de batedor: vinho/terracota
const COR_CACHECOL_B = hexLin(0xc89a4a) // listra ocre desbotada
const COR_OLHO_L = hexLin(0xf0b848)

/** Constrói geometrias partilhadas do Lobo da geada e devolve fábrica lobo(). */
export function prepararLobo(T, m9) {
  const q0 = criarQuadro(0, 0, 0)

  // 1. Corpo forte e sereno de lobo nevado (centro y ~ 2,75 m, comprimento z = -2,25..+1,95 m)
  const geoCorpo = loftCor(T, 24, 18,
    curva3(T, [0, 2.55, -2.20], [0, 2.68, -0.75], [0, 2.86, 0.72], [0, 3.12, 1.85]),
    (t) => [
      cap(t, 0.96 + 0.36 * sin(t * PI * 0.92), 0.14, 0.16),
      cap(t, 1.04 + 0.38 * sin(t * PI * 0.88), 0.14, 0.16),
    ],
    (t, g) => 0.055 * sin(g * 6 + t * 9),
    (t, g) => (sin(g) > 0.25 ? COR_PELO_CIMA : mistCor(COR_PELO_SOMBRA, COR_PELO_LADO, 0.35 + 0.65 * t)))

  // Cristas de gelo esculpido assentadas suavemente ao longo do dorso e dos ombros
  const bGeloDorso = new BancoCor()
  const cristas = [
    [0, 3.92, 1.25, 0.42, 0.64, 0.58, -0.28],
    [0, 3.84, 0.42, 0.38, 0.58, 0.56, -0.34],
    [0, 3.68, -0.42, 0.32, 0.48, 0.52, -0.38],
    [-0.78, 3.52, 1.05, 0.26, 0.44, 0.42, -0.24],
    [0.78, 3.52, 1.05, 0.26, 0.44, 0.42, -0.24],
  ]
  for (const [cx, cy, cz, rx, ry, rz, px] of cristas) {
    addEsferaArcoCor(bGeloDorso, quadroEm(q0, cx, cy, cz, 0, px, 0), rx, ry, rz,
      (u, v) => mistCor(COR_GELO_FUNDO, COR_GELO_CRISTA, 1 - v * 0.65), 8, 6)
  }
  const geoGeloDorso = bGeloDorso.construirGeo(T)

  // 2. Pernas de suporte (3 pernas comuns + pata dianteira direita articulada e larga para pular em cima!)
  // Pivô no ombro/anca em y = 2,42 m -> almofada toca exatamente y = 0 (-2,42 m)
  const geoPerna = loftCor(T, 16, 12,
    curva3(T, [0, 0, 0], [0, -1.16, -0.10], [0, -2.05, 0.10], [0, -2.30, 0.16]),
    (t) => {
      const r = 0.42 * (1 - t * 0.30)
      return [cap(t, r, 0.08, 0.10), cap(t, r * 1.06, 0.08, 0.10)]
    },
    (t, g) => 0.04 * sin(g * 5 + t * 8),
    (t) => mistCor(COR_PELO_LADO, COR_PELO_SOMBRA, t * 0.55))

  const bPataBase = new BancoCor()
  addCaixaBoleada(bPataBase, quadroEm(q0, 0, -2.20, 0.34), 0.92, 0.44, 1.18, 0.16, COR_PELO_CIMA)
  for (const dx of [-0.28, 0, 0.28]) {
    addEsferaArcoCor(bPataBase, quadroEm(q0, dx, -2.26, 0.92), 0.16, 0.14, 0.22, () => COR_GELO_CRISTA, 8, 5)
  }
  const geoPataBase = bPataBase.construirGeo(T)

  // Pata dianteira direita (com resina de âmbar) — um pouco mais larga e chata no topo para servir de degrau firme!
  const bPataDir = new BancoCor()
  addCaixaBoleada(bPataDir, quadroEm(q0, 0, -2.14, 0.46), 1.38, 0.56, 1.62, 0.18,
    (nx, ny) => (ny > 0.35 ? COR_PELO_CIMA : COR_PELO_LADO))
  for (const dx of [-0.42, -0.14, 0.14, 0.42]) {
    addEsferaArcoCor(bPataDir, quadroEm(q0, dx, -2.22, 1.24), 0.18, 0.15, 0.26, () => COR_GELO_CRISTA, 8, 5)
  }
  const geoPataDir = bPataDir.construirGeo(T)

  // Resina de âmbar prendendo a pata dianteira direita (profunda, translúcida e moderada!)
  const bRes = new BancoCor()
  for (const [rx, ry, rz, rr] of [
    [0, -1.92, 0.56, 0.62], [-0.46, -2.02, 0.72, 0.38], [0.46, -2.02, 0.72, 0.38], [0, -1.72, 0.22, 0.36],
  ]) {
    addEsferaArcoCor(bRes, quadroEm(q0, rx, ry, rz), rr, rr * 0.88, rr * 1.06, () => COR_OLHO_L, 11, 7)
  }
  const geoResina = bRes.construirGeo(T).translate(0,2.14,-.46)

  // 3. Cauda fofa e espessa de neve + pontinha de gelo
  const geoCauda = loftCor(T, 14, 10,
    curva3(T, [0, 0, 0], [0, -0.10, -0.95], [0, 0.32, -1.85], [0, 0.82, -2.35]),
    (t) => [cap(t, 0.32 + 0.34 * sin(t * PI * 0.85), 0.10, 0.18), cap(t, 0.36 + 0.36 * sin(t * PI * 0.85), 0.10, 0.18)],
    (t, g) => 0.06 * sin(g * 5 + t * 8),
    (t) => (t > 0.72 ? COR_GELO_CRISTA : mistCor(COR_PELO_SOMBRA, COR_PELO_CIMA, t)))

  // 4. Pescoço largo + Cachecol velho de batedor (gola enrolada + duas pontas soltas!)
  const geoPescoco = loftCor(T, 14, 16,
    curva3(T, [0, -0.20, -0.20], [0, 0.65, 0.28], [0, 1.48, 0.54]),
    (t) => [cap(t, 0.84 * (1 - t * 0.28), 0.08, 0.12), cap(t, 0.90 * (1 - t * 0.26), 0.08, 0.12)],
    (t, g) => 0.05 * sin(g * 6 + t * 7),
    (t, g) => (sin(g) > 0.2 ? COR_PELO_CIMA : COR_PELO_LADO))

  // Gola do cachecol abraçando o pescoço (anel duplo fofo de lã gasta)
  const bGola = new BancoCor()
  for (let volta = 0; volta < 2; volta++) {
    const pts = []
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * PI * 2
      const rx = 0.92 + volta * 0.08 + sin(a * 3) * 0.04
      const rz = 0.98 + volta * 0.08 + cos(a * 2) * 0.04
      pts.push([sin(a) * rx, 0.42 + volta * 0.36 + sin(a * 2) * 0.05, 0.18 + cos(a) * rz])
    }
    addTuboArcoCor(bGola, q0, pts, 0.24, 8, (t) => ((Math.floor(t * 10) % 3 === 0) ? COR_CACHECOL_B : COR_CACHECOL_A), { fecharIni: false, fecharFim: false })
  }
  const geoGola = bGola.construirGeo(T)

  // Pontas pendentes do cachecol velho (balançam ao vento e ao respirar)
  const bPontaC = new BancoCor()
  addSuperficieArco(bPontaC, q0, 10, 4, (u, v) => {
    const w = 0.28 + u * 0.10
    return [(v - 0.5) * w, -u * 1.45, sin(u * PI) * 0.18 + u * 0.14]
  }, (u) => (u > 0.78 && u < 0.88 ? COR_CACHECOL_B : COR_CACHECOL_A), { inverter: true })
  addSuperficieArco(bPontaC, q0, 10, 4, (u, v) => {
    const w = 0.28 + u * 0.10
    return [(v - 0.5) * w, -u * 1.45, sin(u * PI) * 0.18 + u * 0.14 - 0.06]
  }, (u) => (u > 0.78 && u < 0.88 ? COR_CACHECOL_B : COR_CACHECOL_A), { inverter: false })
  const geoPontaCachecol = bPontaC.construirGeo(T)

  // 5. Cabeça gentil e um pouco distraída (topo das orelhas ~6,30 m!): focinho suave, nariz redondo e dentes discretos!
  const bCab = new BancoCor()
  // Crânio + bochechas peludas acolhedoras
  addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.42, 0.10), 0.90, 0.78, 0.92,
    (u, v) => mistCor(COR_PELO_CIMA, COR_PELO_LADO, v * 0.65), 16, 12)
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bCab, quadroEm(q0, sx * 0.66, 0.18, 0.22), 0.44, 0.36, 0.44, () => COR_PELO_CIMA, 10, 7)
  }
  // Focinho alongado e amigável (sem boca aberta ameaçadora!)
  addCaixaBoleada(bCab, quadroEm(q0, 0, 0.24, 1.02, 0, 0.08, 0), 0.74, 0.46, 0.98, 0.18,
    (nx, ny) => (ny > 0.2 ? COR_PELO_CIMA : COR_PELO_LADO))
  // Queixo suave + focinho/nariz escuro bem redondo + 2 dentinhos laterais bem discretos
  addEsferaArcoCor(bCab, quadroEm(q0, 0, 0.32, 1.50), 0.20, 0.16, 0.16, () => COR_FOCINHO, 10, 7)
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bCab, quadroEm(q0, sx * 0.24, 0.02, 1.18), 0.055, 0.065, 0.055, () => COR_DENTE, 7, 5)
  }
  const geoCab = bCab.construirGeo(T)

  // Orelha grande e expressiva (articulada para inclinar quando distraído ou escutando passos!)
  const bOrelha = new BancoCor()
  addEsferaArcoCor(bOrelha, quadroEm(q0, 0, 0.42, 0), 0.24, 0.56, 0.16,
    (u, v) => (v > 0.55 ? COR_GELO_CRISTA : COR_PELO_CIMA), 10, 7)
  const geoOrelha = bOrelha.construirGeo(T)

  const bOlho = new BancoCor()
  addEsferaArcoCor(bOlho, q0, 0.15, 0.14, 0.11, () => COR_OLHO_L, 10, 8)
  const geoOlho = bOlho.construirGeo(T)

  const bPalp = new BancoCor()
  addEsferaArcoCor(bPalp, q0, 0.17, 0.16, 0.13, () => COR_PELO_LADO, 10, 6)
  const geoPalp = bPalp.construirGeo(T)

  return function criarLobo() {
    const grupo = new T.Group()
    grupo.name = 'peca-lobo'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoCorpo, m9.peloNeve, 'lobo-corpo'))
    corpo.add(malhaPeca(T, geoGeloDorso, m9.gelo, 'lobo-cristas-gelo'))

    const cauda = malhaPeca(T, geoCauda, m9.peloNeve, 'lobo-cauda')
    cauda.position.set(0, 2.60, -2.05)
    corpo.add(cauda)

    // 3 pernas firmes em y = 0 (dianteira esquerda + traseiras)
    const pernasFixas = [
      [0.82, 2.42, 1.24, true],
      [-0.82, 2.42, -1.42, false],
      [0.82, 2.42, -1.42, false],
    ].map(([px, py, pz, frente], i) => {
      const p = new T.Group()
      p.position.set(px, py, pz)
      p.add(malhaPeca(T, geoPerna, m9.peloNeve, `lobo-perna-${i}`))
      p.add(malhaPeca(T, geoPataBase, m9.peloNeve, `lobo-pata-${i}`))
      grupo.add(p)
      return { p, frente }
    })

    // Pata dianteira DIREITA (-x local) com resina de âmbar — baixa à frente em 'preso'!
    const pataDir = new T.Group()
    pataDir.position.set(-0.82, 2.42, 1.24)
    pataDir.add(malhaPeca(T, geoPerna, m9.peloNeve, 'lobo-perna-dir'))
    const pe = malhaPeca(T, geoPataDir, m9.peloNeve, 'lobo-pata-dir')
    grupo.add(pe)
    const matRes = m9.ambar.clone()
    const resina = malhaPeca(T, geoResina, matRes, 'lobo-resina', false)
    // O âmbar envolve o tornozelo e deixa livre a superfície de salto.
    const no = new T.Group()
    no.position.set(0,-1.89,-.06)
    const fita = new T.MeshStandardMaterial({color:0xb44011,emissive:0x702006})
    for(const lado of [-1,1]){
      const volta=new T.Mesh(new T.TorusGeometry(.23,.067,7,18),fita)
      volta.position.set(lado*.23,.11,.44)
      volta.scale.y=.61
      volta.rotation.z=lado*.48
      no.add(volta)
    }
    resina.scale.set(.55,.29,.48)
    resina.position.z=.19
    no.add(resina)
    grupo.add(no)
    grupo.add(pataDir)

    // Pescoço + cachecol de batedor
    const pescoco = new T.Group()
    pescoco.position.set(0, 3.05, 1.62)
    pescoco.add(malhaPeca(T, geoPescoco, m9.peloNeve, 'lobo-pescoco'))
    pescoco.add(malhaPeca(T, geoGola, m9.la, 'lobo-cachecol-gola'))
    const pontasC = [0, 1].map((i) => {
      const pc = malhaPeca(T, geoPontaCachecol, m9.la, `lobo-cachecol-ponta-${i}`)
      pc.position.set(i === 0 ? 0.56 : 0.74, 0.56, 0.88 - i * 0.24)
      pc.rotation.y = 0.28 + i * 0.24
      pescoco.add(pc)
      return pc
    })

    // Cabeça + orelhas expressivas + olhos gentis
    const cab = new T.Group()
    cab.position.set(0, 1.56, 0.52)
    cab.add(malhaPeca(T, geoCab, m9.peloNeve, 'lobo-cabeca'))

    const orelhas = [-1, 1].map((sx) => {
      const or = malhaPeca(T, geoOrelha, m9.peloNeve, `lobo-orelha-${sx > 0 ? 'e' : 'd'}`)
      or.position.set(sx * 0.56, 0.88, -0.05)
      or.rotation.z = -sx * 0.22
      cab.add(or)
      return { or, sx }
    })

    const olhos = [-1, 1].map((sx) => {
      const o = malhaPeca(T, geoOlho, m9.olhoEscuro, `lobo-olho-${sx > 0 ? 'e' : 'd'}`, false)
      o.position.set(sx * 0.42, 0.52, 0.95)
      const pl = malhaPeca(T, geoPalp, m9.peloNeve, `lobo-palp-${sx > 0 ? 'e' : 'd'}`, false)
      pl.position.set(sx * 0.42, 0.58, 0.92)
      const brilho=new T.Mesh(new T.SphereGeometry(.041,8,6),m9.olhoBrilho)
      brilho.position.set(-.045,.04,.10)
      o.add(brilho)
      cab.add(o, pl)
      return { o, pl }
    })

    pescoco.add(cab)
    corpo.add(pescoco)
    grupo.add(corpo)

    let pisAnt = 0, susto = 0, pisca = 2.9, fPisca = 0
    const _v = new T.Vector3(), _inv = new T.Matrix4()

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0.016
      const fase = estado?.fase ?? 'descansa'
      const u = lim(Number.isFinite(estado?.t) ? estado.t : 0)
      const pisadas = lim(Number.isFinite(estado?.pisadas) ? estado.pisadas : 0, 0, 3)
      const solto = lim(Number.isFinite(estado?.solto) ? estado.solto : 0)
      const foco = estado?.foco ?? null

      if (pisadas > pisAnt) susto = 1.0
      pisAnt = pisadas
      susto *= exp(-d * 5.8)

      const resp = sin(tt * 1.3)
      let corpoY = resp * 0.04, corpoPitch = 0, pescX = 0.04 * resp

      if (solto > 0.05) {
        // Guardião aliviado e gentil: leve reverência serena e abano de cauda!
        corpoPitch = 0.06 * solto
        pescX = 0.22 * solto + resp * 0.04
      } else if (fase === 'aviso') {
        const erg = suave(0, 0.74, u)
        corpoPitch = mistura(0, -0.12, erg)
        pescX = mistura(0, -0.18, erg)
      } else if (fase === 'bate') {
        const queda = u * u
        corpoY = mistura(0, -0.34, queda)
        corpoPitch = mistura(-0.12, 0.24, queda)
        pescX = mistura(-0.18, 0.30, queda)
      } else if (fase === 'preso') {
        // Pata dianteira direita assentada exatamente em y = 0 à frente (topo ~0,56 m) para o menino pular!
        corpoY = -0.34 - susto * 0.16
        corpoPitch = 0.24 + susto * 0.05
        pescX = 0.30 - sin(tt*7.2)*.011*(1-u*.5)
      } else if (fase === 'sobe') {
        const s = suave(0, 1, u)
        corpoY = mistura(-0.34, 0, s)
        corpoPitch = mistura(0.24, 0, s)
        pescX = mistura(0.30, 0, s)
      }

      corpo.position.y = corpoY
      corpo.rotation.x = corpoPitch
      // Pés no plano de apoio. Só as canelas seguem a inclinação do peito.
      pescoco.rotation.x = pescX
      const erguer = fase === 'aviso' ? suave(0,.74,u) : fase === 'bate' ? 1-u*u : 0
      const alcance = fase === 'descansa' ? 0 : fase === 'sobe' ? 1-suave(0,1,u) : fase === 'aviso' ? erguer : 1
      const altura = 1.48*erguer
      const avanco = 1.92*alcance
      pe.position.set(-.82,2.42+altura,1.24+avanco)
      no.position.copy(pe.position);no.position.y-=1.86
      const ombro = 2.42+corpoY-1.24*sin(corpoPitch)
      pataDir.position.y=ombro
      pataDir.rotation.x=-atan2(avanco,ombro-altura)
      pataDir.scale.y=hypot(avanco,ombro-altura)/2.42
      for(const {p,frente} of pernasFixas){
        const h=2.42+corpoY-(frente?1.24:-1.42)*sin(corpoPitch)
        p.position.y=h
        p.scale.y=h/2.42
      }

      // Cauda e pontas do cachecol balançam calmas
      cauda.rotation.y = sin(tt * (solto > 0.3 ? 3.4 : 1.5)) * (solto > 0.3 ? 0.32 : 0.14)
      cauda.rotation.x = solto > 0.3 ? 0.16 : 0.04 * resp
      pontasC[0].rotation.x = 0.10 + sin(tt * 1.9) * 0.08 + corpoPitch * 0.5
      pontasC[1].rotation.x = 0.16 + sin(tt * 1.9 + 0.9) * 0.10 + corpoPitch * 0.5

      // Resina de âmbar encolhe nas 3 pisadas e desaparece quando solto
      const inteiro = max(0.001, (1 - pisadas * 0.28) * (1 - suave(0, 0.45, solto)))
      no.scale.setScalar(inteiro)
      no.visible = solto < 0.45 && pisadas < 3
      matRes.emissiveIntensity = (0.14 + 0.04 * sin(tt * 1.7)) * m9.brilho

      // Olhos gentis e orelhas meio distraídas (uma ligeiramente mais tombada em descansa!)
      pisca -= d
      if (pisca < 0) { pisca = 2.5 + (sin(tt * 3.3) + 1) * 1.9; fPisca = 1 }
      fPisca = max(0, fPisca - d * 4.6)
      const fecha = max(sin(fPisca * PI), solto * 0.22)
      for (const { o, pl } of olhos) {
        o.scale.set(1, max(0.14, 1 - fecha * 0.85), 1)
        pl.visible=fecha>.28
        pl.position.y = 0.52 + (1 - fecha) * 0.25
      }
      for (const { or, sx } of orelhas) {
        const distraido = sx < 0 ? 0.16 : 0.0
        const alerta = fase === 'aviso' ? -0.10 : (fase === 'preso' ? 0.18 : 0)
        or.rotation.z = -sx * (0.20 + distraido + alerta + sin(tt * 1.4 + sx) * 0.04)
      }

      if (foco && Number.isFinite(foco.x) && Number.isFinite(foco.z) && fase !== 'preso') {
        grupo.updateMatrixWorld()
        _inv.copy(grupo.matrixWorld).invert()
        const fy = Number.isFinite(foco.y) ? foco.y : 1.5
        _v.set(foco.x, fy, foco.z).applyMatrix4(_inv)
        const angY = lim(atan2(_v.x, max(0.8, _v.z)), -0.58, 0.58)
        const angX = lim(-atan2(_v.y - 4.7, hypot(_v.x, _v.z)), -0.28, 0.36)
        pescoco.rotation.y += (angY * 0.42 - pescoco.rotation.y) * (1 - exp(-d * 4.2))
        cab.rotation.y += (angY * 0.58 - cab.rotation.y) * (1 - exp(-d * 5.0))
        cab.rotation.x += (angX - cab.rotation.x) * (1 - exp(-d * 5.0))
        cab.rotation.z = sin(tt * 0.85) * 0.07 // cabeça levemente tombada de quem conta passos!
      } else {
        pescoco.rotation.y = sin(tt * 0.65) * 0.08
        cab.rotation.y = sin(tt * 0.85) * 0.10
        cab.rotation.x = -corpoPitch * 0.35
        cab.rotation.z = 0.06 * sin(tt * 0.7)
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}
