// Veículos miniatura da Fase 9 (Cordilheira de Cristal — O Segredo das Oito Ilhas):
// - trotinete(): feita de palito de gelado, tampas de garrafa e um clipe dobrado (~1,60 m).
//   estado { guiador -1..1, roda, inclina, travao 0..1 }. Expõe pes, peFrente, peTras, maos, maoEsq, maoDir.
// - helicoptero(): brinquedo de lata com chave de corda (~4,0 m).
//   estado { helice, corda 0..1, inclina }. Expõe assento e gancho.
import {
  BancoCor, criarQuadro, quadroEm, hexLin,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './base9.js'

const { sin, cos, PI } = Math

const COR_PALITO_A = hexLin(0xdcb884)
const COR_PALITO_B = hexLin(0xc49c66)
const COR_TAMPA_A = hexLin(0xb83a30)
const COR_TAMPA_B = hexLin(0x2e6488)
const COR_TAMPA_C = hexLin(0xd4a442)
const COR_CLIPE = hexLin(0xb8c0cc)
const COR_PUNHO = hexLin(0x3a4858)

const COR_HELI_A = hexLin(0xb8362e)
const COR_HELI_B = hexLin(0xe6dcc4)
const COR_HELI_C = hexLin(0x2d5478)
const COR_LATAO = hexLin(0xd4a03c)
const COR_ACO = hexLin(0x68707c)
const COR_COURO = hexLin(0x643c20)

/** Constrói geometrias partilhadas da trotinete de palito, tampas e clipe, devolvendo trotinete(). */
export function prepararTrotinete(T, m9) {
  const q0 = criarQuadro(0, 0, 0)

  // 1. Prancha de palito de gelado (z = -0,48..+0,48 m, topo em y = 0,24 m, livre das duas rodas em ±0,64 m!)
  const bPalito = new BancoCor()
  addCaixaBoleada(bPalito, quadroEm(q0, 0, 0.20, 0), 0.34, 0.08, 0.62, 0.025,
    (nx, ny) => (ny > 0.3 ? COR_PALITO_A : COR_PALITO_B))
  // Pontas semicirculares características do palito de gelado (encerram em ±0,48 m, sem atravessar as tampas!)
  for (const sz of [-1, 1]) {
    addTuboArcoCor(bPalito, quadroEm(q0, 0, 0.20, sz * 0.31), [[0, -0.04, 0], [0, 0.04, 0]], 0.17, 14, () => COR_PALITO_A)
  }
  const geoPalito = bPalito.construirGeo(T)

  const bSuporte = new BancoCor()
  for (const sx of [-1, 1]) {
    // Garfo traseiro de arame ligando a ponta do palito ao eixo traseiro (z = -0,64, y = 0,15)
    addTuboArcoCor(bSuporte, q0, [[sx * 0.12, 0.20, -0.38], [sx * 0.11, 0.15, -0.64]], 0.022, 6, () => COR_CLIPE)
    // Abraçadeira frontal ligando a ponta dianteira do palito à coluna do clipe (z = +0,64)
    addTuboArcoCor(bSuporte, q0, [[sx * 0.12, 0.20, 0.38], [sx * 0.06, 0.28, 0.58]], 0.020, 6, () => COR_CLIPE)
  }
  addTuboArcoCor(bSuporte, q0, [[-0.12, 0.15, -0.64], [0.12, 0.15, -0.64]], 0.018, 6, () => COR_CLIPE)
  const geoSuporte = bSuporte.construirGeo(T)

  // 2. Roda feita de duas tampas de garrafa serrilhadas costas-com-costas (raio = 0,15 m -> centro em y = 0,15 toca y = 0!)
  const bRoda = new BancoCor()
  addTuboArcoCor(bRoda, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.055, 0], [0, 0.055, 0]], 0.15, 18,
    () => COR_TAMPA_A, { estrias: 18, ampEstria: 0.06 })
  addTuboArcoCor(bRoda, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.062, 0], [0, 0.062, 0]], 0.105, 12, () => COR_TAMPA_C)
  const geoRoda = bRoda.construirGeo(T)

  // 3. Travão traseiro feito de meia tampa dobrada articulada sobre a roda traseira!
  const bTravao = new BancoCor()
  addSuperficieArco(bTravao, q0, 8, 4, (u, v) => {
    const a = u * PI * 0.62
    return [(v - 0.5) * 0.16, sin(a) * 0.20, -cos(a) * 0.20]
  }, () => COR_TAMPA_B, { inverter: true })
  addSuperficieArco(bTravao, q0, 8, 4, (u, v) => {
    const a = u * PI * 0.62
    return [(v - 0.5) * 0.16, sin(a) * 0.18, -cos(a) * 0.18]
  }, () => COR_TAMPA_B, { inverter: false })
  const geoTravao = bTravao.construirGeo(T)

  // 4. Guiador e garfo feitos de um grande clipe metálico dobrado (pivô na frente do palito: [0, 0.16, 0.62])
  const bClipe = new BancoCor()
  // Duas pernas do garfo + laço característico de clipe de papel subindo até o guidão em y = +0,86 (mundo ~1,02 m)
  addTuboArcoCor(bClipe, q0, [
    [-0.10, 0, 0], [-0.10, 0.16, -0.04], [-0.04, 0.34, -0.06], [-0.04, 0.84, -0.14],
    [-0.34, 0.84, -0.14],
  ], 0.022, 7, () => COR_CLIPE)
  addTuboArcoCor(bClipe, q0, [
    [0.10, 0, 0], [0.10, 0.16, -0.04], [0.04, 0.34, -0.06], [0.04, 0.84, -0.14],
    [0.34, 0.84, -0.14],
  ], 0.022, 7, () => COR_CLIPE)
  // Volta interna do clipe dobrado para dar identidade imediata de clipe de papel!
  addTuboArcoCor(bClipe, q0, [
    [-0.04, 0.44, -0.07], [0, 0.40, -0.02], [0.04, 0.44, -0.07],
    [0.04, 0.76, -0.12], [0, 0.80, -0.13], [-0.04, 0.76, -0.12],
  ], 0.018, 6, () => COR_CLIPE)
  addTuboArcoCor(bClipe, q0, [[-0.12, 0, 0], [0.12, 0, 0]], 0.018, 6, () => COR_CLIPE)
  const geoClipe = bClipe.construirGeo(T)

  // Punhos enrolados nas pontas do guidão
  const bPunhos = new BancoCor()
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bPunhos, quadroEm(q0, sx * 0.28, 0.84, -0.14, 0, 0, PI * 0.5), [[0, -0.10, 0], [0, 0.10, 0]], 0.036, 8, () => COR_PUNHO)
  }
  const geoPunhos = bPunhos.construirGeo(T)

  return function criarTrotinete() {
    const grupo = new T.Group()
    grupo.name = 'peca-trotinete'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoPalito, m9.madeiraClara, 'trot-palito'))
    corpo.add(malhaPeca(T, geoSuporte, m9.metal, 'trot-suporte'))

    const rodaTras = malhaPeca(T, geoRoda, m9.lata, 'trot-roda-tras')
    rodaTras.position.set(0, 0.15, -0.64)
    corpo.add(rodaTras)

    const travao = malhaPeca(T, geoTravao, m9.lata, 'trot-travao')
    travao.position.set(0, 0.15, -0.64)
    corpo.add(travao)

    // Conjunto esterçante da frente (clipe + punhos + roda dianteira + pontos das mãos)
    const dir = new T.Group()
    dir.position.set(0, 0.15, 0.64)
    dir.add(malhaPeca(T, geoClipe, m9.metal, 'trot-clipe'))
    dir.add(malhaPeca(T, geoPunhos, m9.la, 'trot-punhos'))
    const rodaFrente = malhaPeca(T, geoRoda, m9.lata, 'trot-roda-frente')
    dir.add(rodaFrente)

    const maoEsq = new T.Object3D()
    maoEsq.name = 'trot-mao-esq'
    maoEsq.position.set(0.28, 0.84, -0.14)
    const maoDir = new T.Object3D()
    maoDir.name = 'trot-mao-dir'
    maoDir.position.set(-0.28, 0.84, -0.14)
    dir.add(maoEsq, maoDir)
    corpo.add(dir)

    // Pontos de apoio dos pés sobre o palito de gelado (y = 0,24 m)
    const pes = new T.Object3D()
    pes.name = 'trot-pes'
    pes.position.set(0, 0.24, -0.04)
    const peFrente = new T.Object3D()
    peFrente.name = 'trot-pe-frente'
    peFrente.position.set(0, 0.24, 0.18)
    const peTras = new T.Object3D()
    peTras.name = 'trot-pe-tras'
    peTras.position.set(0, 0.24, -0.28)
    corpo.add(pes, peFrente, peTras)

    grupo.add(corpo)

    function atualizar(_t = 0, _dt = 0, estado = undefined) {
      const gui = lim(Number.isFinite(estado?.guiador) ? estado.guiador : 0, -1, 1)
      const rodaAng = Number.isFinite(estado?.roda) ? estado.roda : 0
      const incl = Number.isFinite(estado?.inclina) ? estado.inclina : 0
      const trav = lim(Number.isFinite(estado?.travao) ? estado.travao : 0)

      dir.rotation.y = -gui * 0.58
      rodaFrente.rotation.x = rodaAng
      rodaTras.rotation.x = rodaAng
      travao.rotation.x = trav * 0.32
      corpo.rotation.z = -incl * 0.26 - gui * 0.08
      corpo.rotation.x = -trav * 0.06
    }

    atualizar(0, 0, undefined)
    return {
      grupo,
      atualizar,
      pes,
      peFrente,
      peTras,
      maos: { esquerda: maoEsq, direita: maoDir },
      maoEsq,
      maoDir,
    }
  }
}

/** Constrói geometrias partilhadas do helicóptero de lata com chave de corda (~4,0 m), devolvendo helicoptero(). */
export function prepararHelicoptero(T, m9) {
  const q0 = criarQuadro(0, 0, 0)

  // 1. Fuselagem de lata pintada (bico em +1,65 m, cauda até -2,30 m -> ~3,95 m total!)
  const bLata = new BancoCor()
  // Cabine arredondada traseira e base do assoalho (com abertura lateral acolhedora para o menino!)
  addCaixaBoleada(bLata, quadroEm(q0, 0, 0.62, 0.42), 1.48, 0.34, 2.10, 0.10, COR_HELI_A)
  addEsferaArcoCor(bLata, quadroEm(q0, 0, 1.15, -0.22), 0.78, 0.74, 0.84,
    (u, v) => (v > 0.42 && v < 0.56 ? COR_HELI_B : COR_HELI_A), 14, 10)
  // Nariz frontal arredondado + teto da cabine
  addEsferaArcoCor(bLata, quadroEm(q0, 0, 0.84, 1.38), 0.72, 0.44, 0.52,
    (u, v) => (v > 0.5 ? COR_HELI_B : COR_HELI_A), 12, 8)
  addCaixaBoleada(bLata, quadroEm(q0, 0, 1.76, 0.46), 1.24, 0.16, 1.45, 0.06, COR_HELI_B)
  // Tubo de cauda cônico de lata + estabilizador vertical azul-marinho
  addTuboArcoCor(bLata, quadroEm(q0, 0, 1.18, -0.70, 0, -PI * 0.5, 0), [[0, 0, 0], [0, 1.62, 0]], [0.34, 0.14], 10,
    (t) => (t > 0.38 && t < 0.55 ? COR_HELI_B : COR_HELI_A))
  addCaixaBoleada(bLata, quadroEm(q0, 0, 1.46, -2.18, 0, -0.22, 0), 0.10, 0.88, 0.44, 0.03, COR_HELI_C)
  addCaixaBoleada(bLata, quadroEm(q0, 0, 1.18, -1.85), 0.96, 0.08, 0.28, 0.02, COR_HELI_C)
  const geoLata = bLata.construirGeo(T)

  // 2. Esquis de pouso assentados exatamente em y = 0, colunas do para-brisa, banco e gancho de resgate!
  const bMetal = new BancoCor()
  for (const sx of [-1, 1]) {
    // Esqui de aço curvado para cima na ponta frontal (base do tubo em y = 0,045 -> encosta y = 0!)
    addTuboArcoCor(bMetal, q0, [
      [sx * 0.78, 0.045, -0.65], [sx * 0.78, 0.045, 1.38], [sx * 0.78, 0.24, 1.72],
    ], 0.045, 8, () => COR_ACO)
    // Travessas ligando esquis ao assoalho
    for (const sz of [-0.15, 0.92]) {
      addTuboArcoCor(bMetal, q0, [[sx * 0.78, 0.06, sz], [sx * 0.54, 0.52, sz]], 0.038, 6, () => COR_ACO)
    }
    // Colunas frontais do teto
    addTuboArcoCor(bMetal, q0, [[sx * 0.58, 0.86, 1.24], [sx * 0.54, 1.72, 1.06]], 0.036, 6, () => COR_ACO)
  }
  // Mastro superior do rotor + banco interno + haste do gancho na barriga
  addTuboArcoCor(bMetal, q0, [[0, 1.80, 0.36], [0, 2.22, 0.36]], [0.14, 0.10], 10, () => COR_LATAO)
  addCaixaBoleada(bMetal, quadroEm(q0, 0, 0.82, 0.34), 0.68, 0.14, 0.56, 0.04, COR_COURO)
  addCaixaBoleada(bMetal, quadroEm(q0, 0, 1.16, 0.08), 0.68, 0.58, 0.12, 0.04, COR_COURO)
  // Gancho de resgate de latão sob a barriga (base em y = 0,14 para ficar livre acima do chão!)
  addTuboArcoCor(bMetal, q0, [
    [0, 0.46, 0.42], [0, 0.22, 0.42], [0, 0.14, 0.50], [0, 0.18, 0.62], [0, 0.28, 0.60],
  ], 0.036, 7, () => COR_LATAO)
  const geoMetal = bMetal.construirGeo(T)

  // Para-brisa frontal translúcido curvo
  const bVidro = new BancoCor()
  addSuperficieArco(bVidro, q0, 10, 5, (u, v) => {
    const a = (u - 0.5) * PI * 0.68
    const y = 0.96 + v * 0.74
    const r = 0.68 - v * 0.06
    return [sin(a) * r, y, 0.74 + cos(a) * r - v * 0.18]
  }, () => hexLin(0xc8e4f8), { inverter: true })
  const geoVidro = bVidro.construirGeo(T)

  // 3. Hélice principal de 3 pás (pivô em [0, 2.22, 0.36])
  const bHelice = new BancoCor()
  addEsferaArcoCor(bHelice, q0, 0.18, 0.12, 0.18, () => COR_LATAO, 10, 6)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2
    addCaixaBoleada(bHelice, criarQuadro(sin(a) * 1.05, 0.02, cos(a) * 1.05, a), 0.24, 0.04, 1.98, 0.015,
      (_nx, _ny, nz) => (nz > 0.75 ? COR_LATAO : COR_HELI_C))
  }
  const geoHelice = bHelice.construirGeo(T)

  // Hélice de cauda com eixo encaixado na deriva (pivô em [0.09, 1.48, -2.20])
  const bCaudaH = new BancoCor()
  addTuboArcoCor(bCaudaH, q0, [[-0.08, 0, 0], [0.02, 0, 0]], 0.032, 6, () => COR_ACO)
  addEsferaArcoCor(bCaudaH, q0, 0.06, 0.06, 0.06, () => COR_LATAO, 7, 5)
  for (let i = 0; i < 2; i++) {
    const a = i * PI
    addCaixaBoleada(bCaudaH, criarQuadro(0.02, sin(a) * 0.22, cos(a) * 0.22, 0, a, 0), 0.03, 0.10, 0.44, 0.01, COR_HELI_B)
  }
  const geoCaudaH = bCaudaH.construirGeo(T)

  // 4. Chave de corda clássica de latão saindo do lado direito (-x) da fuselagem!
  const bChave = new BancoCor()
  addTuboArcoCor(bChave, q0, [[0, 0, 0], [-0.46, 0, 0]], 0.055, 8, () => COR_LATAO)
  for (const sy of [-1, 1]) {
    const pts = []
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * PI * 2
      pts.push([-0.46, sy * 0.24 + sin(a) * 0.20, cos(a) * 0.18])
    }
    addTuboArcoCor(bChave, q0, pts, 0.045, 7, () => COR_LATAO, { fecharIni: false, fecharFim: false })
  }
  const geoChave = bChave.construirGeo(T)

  return function criarHelicoptero() {
    const grupo = new T.Group()
    grupo.name = 'peca-helicoptero'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoLata, m9.lata, 'heli-lata'))
    corpo.add(malhaPeca(T, geoMetal, m9.metal, 'heli-metal'))
    corpo.add(malhaPeca(T, geoVidro, m9.vidroGeada, 'heli-vidro', false))

    const heliceM = malhaPeca(T, geoHelice, m9.lata, 'heli-rotor-main')
    heliceM.position.set(0, 2.22, 0.36)
    corpo.add(heliceM)

    const heliceC = malhaPeca(T, geoCaudaH, m9.lata, 'heli-rotor-cauda')
    heliceC.position.set(0.09, 1.48, -2.20)
    corpo.add(heliceC)

    const chave = malhaPeca(T, geoChave, m9.metal, 'heli-chave-corda')
    chave.position.set(-0.74, 1.14, -0.22)
    corpo.add(chave)

    // Pontos expostos: assento na cabine + gancho de resgate sob a barriga
    const assento = new T.Object3D()
    assento.name = 'heli-assento'
    assento.position.set(0, 0.92, 0.38)
    const gancho = new T.Object3D()
    gancho.name = 'heli-gancho'
    gancho.position.set(0, 0.18, 0.56)
    corpo.add(assento, gancho)

    grupo.add(corpo)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const hel = Number.isFinite(estado?.helice) ? estado.helice : 0
      const corda = lim(Number.isFinite(estado?.corda) ? estado.corda : 0)
      const incl = estado?.inclina ?? 0

      heliceM.rotation.y = hel
      heliceC.rotation.x = hel * 2.4
      chave.rotation.x = -corda * PI * 4.0

      const pitch = incl && typeof incl === 'object' ? (Number.isFinite(incl.x) ? incl.x : 0) : (Number.isFinite(incl) ? incl : 0)
      const roll = incl && typeof incl === 'object' && Number.isFinite(incl.z) ? incl.z : 0
      corpo.rotation.x = pitch * 0.24
      corpo.rotation.z = roll * 0.24
      // Vibração mecânica bem leve quando a corda está tensa
      corpo.position.y = corda * sin(tt * 9.0) * 0.015
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, assento, gancho }
  }
}
