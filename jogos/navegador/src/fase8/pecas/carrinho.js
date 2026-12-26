// Carrinho de corrida em miniatura feito de peças de oficina (~1,62 m, 4 cores),
// com assento exposto para o menino, volante esterçante, rodas de engrenagem e escape quente.
// Base em y = 0, virado para +z. estado: { volante -1..1, roda, impulso 0..1, inclina, batida 0..1 }.
import {
  BancoCor, criarQuadro, quadroEm, hexLin,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca,
} from './base8.js'

const { sin, cos, PI } = Math

const CORES_CARRO = [
  [hexLin(0xb8362a), hexLin(0xe8c456)], // 0: vermelho forja + faixa dourada
  [hexLin(0x2e6488), hexLin(0xe6d8b4)], // 1: azul oficina + creme
  [hexLin(0xd48e2c), hexLin(0x4a3422)], // 2: latão ocre + marrom
  [hexLin(0x3a7a56), hexLin(0xe6c858)], // 3: verde azinhavre + ouro
]
const COR_METAL = hexLin(0x5a5e66)
const COR_COBRE = hexLin(0xc4823a)
const COR_COURO = hexLin(0x643c20)
const COR_ESCURO = hexLin(0x24262a)
const COR_IMPULSO = hexLin(0xff9c38)

/** Constrói geometrias cacheadas para as 4 cores de carrinho e devolve fábrica carrinho(cor 0..3). */
export function prepararCarrinho(T, m8) {
  const q0 = criarQuadro(0, 0, 0)
  const cacheCor = [null, null, null, null]

  // Geometrias comuns a todas as 4 cores (metal, ferro, volante, pneu, escape)
  const bMetal = new BancoCor()
  // Para-choque de porca sextavada na frente + aerofólio de chave de boca atrás!
  addTuboArcoCor(bMetal, quadroEm(q0, 0, 0.24, 0.80, 0, PI * 0.5, 0), [[0, -0.05, 0], [0, 0.05, 0]], 0.14, 6, () => COR_COBRE)
  addCaixaBoleada(bMetal, quadroEm(q0, 0, 0.24, 0.78), 0.78, 0.08, 0.08, 0.02, COR_METAL)
  // 2 suportes + aerofólio em formato de chave de boca
  for (const sx of [-0.28, 0.28]) {
    addTuboArcoCor(bMetal, q0, [[sx, 0.44, -0.62], [sx, 0.72, -0.74]], 0.032, 6, () => COR_METAL)
    // Escape lateral curvado de cobre
    addTuboArcoCor(bMetal, q0, [[sx * 1.48, 0.30, 0.28], [sx * 1.62, 0.30, -0.25], [sx * 1.48, 0.36, -0.78]], [0.045, 0.045, 0.058], 7, () => COR_COBRE)
  }
  addCaixaBoleada(bMetal, quadroEm(q0, 0, 0.74, -0.74, 0, -0.18, 0), 0.94, 0.06, 0.22, 0.02, COR_METAL)
  // Banco de couro do menino + encosto
  addCaixaBoleada(bMetal, quadroEm(q0, 0, 0.30, -0.08), 0.52, 0.09, 0.40, 0.03, COR_COURO)
  addCaixaBoleada(bMetal, quadroEm(q0, 0, 0.52, -0.28), 0.52, 0.38, 0.09, 0.03, COR_COURO)
  const geoMetal = bMetal.construirGeo(T)

  // Miolo quente dos dois escapamentos (acende moderadamente com impulso!)
  const bImp = new BancoCor()
  for (const sx of [-1, 1]) {
    addEsferaArcoCor(bImp, quadroEm(q0, sx * 0.415, 0.36, -0.80), 0.046, 0.046, 0.075, () => COR_IMPULSO, 8, 5)
  }
  const geoImpulso = bImp.construirGeo(T)

  // Volante de oficina
  const bVol = new BancoCor()
  addTuboArcoCor(bVol, quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), [[0, -0.22, 0], [0, 0.02, 0]], 0.022, 6, () => COR_METAL)
  const ptsV = []
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI * 2; ptsV.push([cos(a) * 0.14, sin(a) * 0.14, 0]) }
  addTuboArcoCor(bVol, q0, ptsV, 0.020, 6, () => COR_COURO, { fecharIni: false, fecharFim: false })
  const geoVolante = bVol.construirGeo(T)

  // Roda de borracha + cubo de engrenagem (raio = 0,20 m -> centro em y = 0,20 m toca exatamente y = 0!)
  const bPneu = new BancoCor()
  addTuboArcoCor(bPneu, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.075, 0], [0, 0.075, 0]], 0.20, 16, () => COR_ESCURO)
  const bCubo = new BancoCor()
  addTuboArcoCor(bCubo, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.085, 0], [0, 0.085, 0]], 0.11, 10, () => COR_COBRE, { estrias: 8, ampEstria: 0.14 })
  const geoPneu = bPneu.construirGeo(T)
  const geoCubo = bCubo.construirGeo(T)

  function geoLataCor(idx) {
    if (cacheCor[idx]) return cacheCor[idx]
    const [cPrin, cFaixa] = CORES_CARRO[idx]
    const bLata = new BancoCor()
    // Base do chassi (z = -0,76..+0,78 m -> ~1,60 m total!)
    addCaixaBoleada(bLata, quadroEm(q0, 0, 0.24, 0.02), 0.72, 0.16, 1.52, 0.04, cPrin)
    // Bico dianteiro afilado estilo carrinho de lata + faixa central de corrida
    addCaixaBoleada(bLata, quadroEm(q0, 0, 0.42, 0.48, 0, 0.12, 0), 0.62, 0.24, 0.62, 0.08,
      (nx) => (Math.abs(nx) < 0.25 ? cFaixa : cPrin))
    // Capota traseira arredondada atrás do banco + laterais baixas do cockpit
    addCaixaBoleada(bLata, quadroEm(q0, 0, 0.44, -0.50), 0.68, 0.28, 0.48, 0.09,
      (nx) => (Math.abs(nx) < 0.25 ? cFaixa : cPrin))
    for (const sx of [-1, 1]) {
      addCaixaBoleada(bLata, quadroEm(q0, sx * 0.34, 0.40, -0.02), 0.08, 0.22, 0.68, 0.03, cPrin)
    }
    cacheCor[idx] = bLata.construirGeo(T)
    return cacheCor[idx]
  }

  return function criarCarrinho(cor = 0) {
    const idx = ((Math.round(Number(cor) || 0) % 4) + 4) % 4
    const grupo = new T.Group()
    grupo.name = `peca-carrinho-${idx}`

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoLataCor(idx), m8.lataOficina, 'carro-lata'))
    corpo.add(malhaPeca(T, geoMetal, m8.metalForja, 'carro-metal'))

    const matImp = new T.MeshStandardMaterial({
      color: 0x60260a, vertexColors: true, emissive: 0xff7e20, emissiveIntensity: 0.12 * m8.brilho, roughness: 0.35,
    })
    const mImp = malhaPeca(T, geoImpulso, matImp, 'carro-impulso', false)
    corpo.add(mImp)

    const volante = malhaPeca(T, geoVolante, m8.metalForja, 'carro-volante')
    volante.position.set(0, 0.56, 0.24)
    volante.rotation.x = 0.55
    corpo.add(volante)

    // Assento exposto no corpo para o menino
    const assento = new T.Object3D()
    assento.name = 'carro-assento'
    assento.position.set(0, 0.36, -0.08)
    corpo.add(assento)

    grupo.add(corpo)

    // 4 rodas tocando exatamente y = 0 (centros em y = 0,20 m)
    const rodas = []
    for (const [rx, rz, frente] of [[-0.44, 0.48, true], [0.44, 0.48, true], [-0.46, -0.48, false], [0.46, -0.48, false]]) {
      const pivo = new T.Group()
      pivo.position.set(rx, 0.20, rz)
      const giro = new T.Group()
      giro.add(malhaPeca(T, geoPneu, m8.borracha, 'carro-pneu'))
      giro.add(malhaPeca(T, geoCubo, m8.metalForja, 'carro-cubo'))
      pivo.add(giro)
      grupo.add(pivo)
      rodas.push({ pivo, giro, frente })
    }

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const vol = lim(estado?.volante ?? 0, -1, 1)
      const rodaAng = estado?.roda ?? 0
      const imp = lim(estado?.impulso ?? 0)
      const incl = estado?.inclina ?? 0
      const bat = lim(estado?.batida ?? 0)

      const tremor = sin(t * 9.0) * bat * 0.08
      corpo.position.y = bat * 0.05
      corpo.rotation.x = incl * 0.24 - imp * 0.08 + tremor
      corpo.rotation.z = -vol * 0.09 + cos(t * 11.0) * bat * 0.10
      volante.rotation.z = -vol * 0.90

      // Emissão moderada nos escapes, sem clarões nem cintilação rápida
      matImp.emissiveIntensity = (0.10 + imp * 0.85 + sin(t * 2.2) * 0.05 * imp) * m8.brilho
      mImp.scale.set(1 + imp * 0.2, 1 + imp * 0.2, 1 + imp * 0.65)

      for (const r of rodas) {
        if (r.frente) r.pivo.rotation.y = -vol * 0.45
        r.giro.rotation.x = rodaAng
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, assento }
  }
}
