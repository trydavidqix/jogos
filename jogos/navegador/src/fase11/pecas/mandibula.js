// Peças principais da Fase 11 (Deserto dos Ecos — O Segredo das Oito Ilhas):
// - mandibula(): guardião crocodilo das dunas (~10,5 m), comprido, gentil e meio surdo do eco,
//   com resina de âmbar a prender-lhe o focinho. estado { fase 'dorme'|'aviso'|'bate'|'descansa'|'solto', t, solto 0..1 }.
//   Expõe pontoSubir, subida e dorso.
// - tornado(altura, raio): coluna de areia e luz, estado { força/forca 0..1 }, sem cintilação.
// - carro(cor 0..1): carrinho original de caçar tempestades com antenas e panos.
//   estado { velocidade, vira, inclina }. Expõe assento e rodas.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  curva3, loftCor, cap, lim, mistura, suave, malhaPeca, criarMatTornado,
} from './base11.js'

const { sin, cos, max, abs, PI } = Math

const COR_CROC_A = hexLin(0xb88c52)
const COR_CROC_B = hexLin(0x886234)
const COR_CROC_BAR = hexLin(0xdcc292)
const COR_CROC_CR = hexLin(0x6e4e28)
const COR_OLHO_C = hexLin(0xf0b848)
const COR_AREIA_T = hexLin(0xd4a86c)
const COR_LUZ_T = hexLin(0xf4d88c)

const CORES_CARRO11 = [
  [hexLin(0xc45834), hexLin(0xe6d4a8)], // 0: terracota deserto + lona areia
  [hexLin(0x3a7a78), hexLin(0xe4c67c)], // 1: turquesa oásis + lona ocre
]
const COR_FERRO_C = hexLin(0x46484e)
const COR_LATAO_C = hexLin(0xcfa042)
const COR_PNEU_C = hexLin(0x282624)
const COR_COURO_C = hexLin(0x6e4426)

/** 1) Guardião Mandíbula, o crocodilo das dunas (~10,5 m, base em y = 0, virado para +z). */
export function prepararMandibula(T, m11) {
  const q0 = criarQuadro(0, 0, 0)

  // Tronco largo e achatado de crocodilo das dunas (z = -2,8..+2,4 m, dorso plano em y ~ 1,75 m!)
  const geoTorso = loftCor(T, 22, 16,
    curva3(T, [0, 0.78, -2.75], [0, 0.94, -0.95], [0, 0.98, 0.90], [0, 0.88, 2.35]),
    (t) => [cap(t, 1.58 + 0.34 * sin(t * PI), 0.14, 0.16), cap(t, 0.84 + 0.14 * sin(t * PI), 0.14, 0.16)],
    (t, g) => 0.04 * sin(g * 6 + t * 10),
    (t, g) => (sin(g) < -0.25 ? COR_CROC_BAR : mistCor(COR_CROC_B, COR_CROC_A, sin(g) * 0.5 + 0.5)))

  // Placas dorsais largas (escudos suaves no dorso para o menino andar/subir!)
  const bPlacas = new BancoCor()
  for (let i = 0; i < 6; i++) {
    const lz = -2.1 + i * 0.82
    for (const sx of [-0.46, 0.46]) {
      addCaixaBoleada(bPlacas, quadroEm(q0, sx, 1.72, lz), 0.62, 0.18, 0.66, 0.06, COR_CROC_CR)
    }
  }
  const geoPlacas = bPlacas.construirGeo(T)

  // Cauda comprida de duna repousando rente à areia (pivô em [0, 0.76, -2.55], estende até -7,4 m!)
  const geoCauda = loftCor(T, 18, 12,
    curva3(T, [0, 0, 0], [0, -0.18, -1.65], [0, -0.40, -3.40], [0, -0.52, -4.85]),
    (t) => [cap(t, 1.08 * (1 - t * 0.72), 0.08, 0.14), cap(t, 0.72 * (1 - t * 0.68), 0.08, 0.14)],
    (t, g) => 0.05 * sin(g * 4 + t * 8),
    (t) => mistCor(COR_CROC_A, COR_CROC_B, t * 0.6))

  // Patas robustas abertas tocando firmemente y = 0 (pivô no corpo em y = 0,68 m -> base em -0,68 m!)
  const bPata = new BancoCor()
  addCaixaBoleada(bPata, quadroEm(q0, 0, -0.28, 0), 0.76, 0.56, 0.82, 0.14, COR_CROC_B)
  addCaixaBoleada(bPata, quadroEm(q0, 0, -0.56, 0.28), 0.88, 0.24, 1.12, 0.10, COR_CROC_A)
  const geoPata = bPata.construirGeo(T)

  // Cabeça comprida e gentil (pivô no pescoço [0, 0.84, 2.20], focinho até +3,2 m -> total ~10,5 m!)
  const bCabSup = new BancoCor()
  addCaixaBoleada(bCabSup, quadroEm(q0, 0, 0.34, 0.55), 1.92, 0.78, 1.25, 0.22, COR_CROC_A)
  // Focinho superior amplo e bem plano no topo (rampa natural para subir!)
  addCaixaBoleada(bCabSup, quadroEm(q0, 0, 0.18, 1.95), 1.56, 0.44, 2.15, 0.16, COR_CROC_A)
  // Narinas arredondadas + protuberâncias simpáticas das sobrancelhas
  for (const sx of [-0.36, 0.36]) {
    addEsferaArcoCor(bCabSup, quadroEm(q0, sx, 0.42, 2.86), 0.18, 0.12, 0.20, () => COR_CROC_B, 8, 5)
    addEsferaArcoCor(bCabSup, quadroEm(q0, sx * 1.6, 0.78, 0.65), 0.30, 0.24, 0.32, () => COR_CROC_A, 9, 6)
  }
  const geoCabSup = bCabSup.construirGeo(T)

  // Mandíbula inferior arredondada (abre com graça quando solto, sem presas assustadoras!)
  const bMandInf = new BancoCor()
  addCaixaBoleada(bMandInf, quadroEm(q0, 0, -0.18, 1.48), 1.44, 0.34, 2.55, 0.14, COR_CROC_BAR)
  const geoMandInf = bMandInf.construirGeo(T)

  const bOlho = new BancoCor()
  addEsferaArcoCor(bOlho, q0, 0.18, 0.16, 0.14, () => COR_OLHO_C, 9, 6)
  const geoOlho = bOlho.construirGeo(T)

  const bPalp = new BancoCor()
  addEsferaArcoCor(bPalp, q0, 0.20, 0.18, 0.16, () => COR_CROC_B, 9, 5)
  const geoPalp = bPalp.construirGeo(T)

  // Resina de âmbar prendendo o focinho fechado (profunda, translúcida e moderada!)
  const bRes = new BancoCor()
  for (const [rx, ry, rz, rr] of [
    [0, 0.08, 2.25, 0.88], [-0.72, 0.02, 2.15, 0.56], [0.72, 0.02, 2.15, 0.56], [0, -0.26, 2.30, 0.54],
  ]) {
    addEsferaArcoCor(bRes, quadroEm(q0, rx, ry, rz), rr, rr * 0.85, rr * 0.95, () => COR_OLHO_C, 10, 6)
  }
  const geoRes = bRes.construirGeo(T)

  return function criarMandibula() {
    const grupo = new T.Group()
    grupo.name = 'peca-mandibula'

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoTorso, m11.escama, 'mand-torso'))
    corpo.add(malhaPeca(T, geoPlacas, m11.arenito, 'mand-placas'))

    const cauda = malhaPeca(T, geoCauda, m11.escama, 'mand-cauda')
    cauda.position.set(0, 0.76, -2.55)
    corpo.add(cauda)

    for (const [px, pz, i] of [[-1.65, 1.45, 0], [1.65, 1.45, 1], [-1.58, -1.65, 2], [1.58, -1.65, 3]]) {
      const p = malhaPeca(T, geoPata, m11.escama, `mand-pata-${i}`)
      p.position.set(px, 0.68, pz)
      corpo.add(p)
    }

    // Cabeça + mandíbula inferior + resina no focinho + ponto de subir!
    const cab = new T.Group()
    cab.position.set(0, 0.84, 2.20)
    cab.add(malhaPeca(T, geoCabSup, m11.escama, 'mand-cab-sup'))

    const mandInf = malhaPeca(T, geoMandInf, m11.escama, 'mand-inf')
    cab.add(mandInf)

    const matRes = m11.ambar.clone()
    const resina = malhaPeca(T, geoRes, matRes, 'mand-resina', false)
    cab.add(resina)

    const olhos = [-1, 1].map((sx) => {
      const o = malhaPeca(T, geoOlho, m11.olhoCroc, `mand-olho-${sx > 0 ? 'e' : 'd'}`, false)
      o.position.set(sx * 0.60, 0.78, 0.86)
      const pl = malhaPeca(T, geoPalp, m11.escama, `mand-palp-${sx > 0 ? 'e' : 'd'}`, false)
      pl.position.set(sx * 0.60, 0.84, 0.86)
      cab.add(o, pl)
      return { o, pl }
    })

    // Ponto exposto onde o menino sobe (no topo plano do focinho!) e dorso
    const pontoSubir = new T.Object3D()
    pontoSubir.name = 'mand-ponto-subir'
    pontoSubir.position.set(0, 0.42, 2.10)
    cab.add(pontoSubir)

    const dorso = new T.Object3D()
    dorso.name = 'mand-dorso'
    dorso.position.set(0, 1.82, 0.25)
    corpo.add(dorso, cab)
    grupo.add(corpo)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const fase = estado?.fase ?? 'dorme'
      const u = lim(Number.isFinite(estado?.t) ? estado.t : 0)
      const solto = lim(Number.isFinite(estado?.solto) ? estado.solto : (fase === 'solto' ? 1 : 0))

      const resp = sin(tt * 1.2)
      let cabX = 0.14, cabY = 0, bocaAbre = 0, fechaOlho = 0, caudaY = sin(tt * 1.0) * 0.10

      if (fase === 'solto' || solto > 0.5) {
        cabX = -0.04 + resp * 0.04
        cabY = sin(tt * 0.9) * 0.14
        bocaAbre = 0.22 + sin(tt * 2.2) * 0.10 // ri/fala livre sem eco!
        caudaY = sin(tt * 2.4) * 0.26
      } else if (fase === 'dorme') {
        cabX = 0.20 + resp * 0.02
        fechaOlho = 0.86
        caudaY = sin(tt * 0.5) * 0.04
      } else if (fase === 'aviso') {
        const erg = suave(0, 0.75, u)
        cabX = mistura(0.18, -0.34, erg) + sin(tt * 10) * 0.025 * suave(0.65, 1, u)
        caudaY = sin(tt * 5.2) * 0.22
      } else if (fase === 'bate') {
        const q = u * u
        cabX = mistura(-0.34, 0.22, q)
        caudaY = sin(tt * 3.0) * 0.12
      } else if (fase === 'descansa') {
        // Focinho baixo e firme na areia, ideal para o menino subir!
        cabX = 0.22
        cabY = sin(tt * 0.7) * 0.05
        fechaOlho = 0.35
      }

      corpo.position.y = resp * 0.025
      cab.rotation.set(cabX, cabY, 0)
      mandInf.rotation.x = bocaAbre
      cauda.rotation.y = caudaY

      for (const { o, pl } of olhos) {
        o.scale.set(1, max(0.14, 1 - fechaOlho * 0.85), 1)
        pl.position.y = 0.84 + (1 - fechaOlho) * 0.09
      }

      const inteiro = max(0.001, 1 - suave(0, 0.55, solto))
      resina.scale.setScalar(inteiro)
      resina.visible = solto < 0.55
      matRes.emissiveIntensity = (0.16 + 0.04 * sin(tt * 1.7)) * m11.brilho
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, pontoSubir, subida: pontoSubir, dorso }
  }
}

/** 2) Tornado: coluna de areia e luz com altura e raio parametrizados. estado { força/forca 0..1 }. */
export function prepararTornado(T, m11) {
  const q0 = criarQuadro(0, 0, 0)

  // Funil unitário (y = 0..1, raio unitário) escalado por (raio, altura, raio)!
  const bFunil = new BancoCor()
  addSuperficieArco(bFunil, q0, 20, 16, (u, v) => {
    const a = u * PI * 2
    const r = 0.38 + Math.pow(v, 1.35) * 1.05
    return [cos(a) * r, v, -sin(a) * r]
  }, (_u, v) => mistCor(COR_AREIA_T, COR_LUZ_T, v * 0.45), { inverter: true })
  const geoFunil = bFunil.construirGeo(T)
  // Normaliza UV para [0..1] para o shader de espiral funcionar em qualquer altura/raio
  const uv = geoFunil.getAttribute('uv')
  const pos = geoFunil.getAttribute('position')
  for (let i = 0; i < uv.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const ang = (Math.atan2(-z, x) / (PI * 2) + 1) % 1
    uv.setXY(i, ang, lim(y, 0, 1))
  }
  uv.needsUpdate = true

  // Anel de poeira rente ao chão
  const bPoeira = new BancoCor()
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2
    addEsferaArcoCor(bPoeira, quadroEm(q0, cos(a) * 0.58, 0.06, -sin(a) * 0.58), 0.34, 0.14, 0.34, () => COR_AREIA_T, 8, 5)
  }
  const geoPoeira = bPoeira.construirGeo(T)

  return function criarTornado(altura = 32, raio = 6) {
    const h = Number.isFinite(altura) && altura > 1 ? altura : 32
    const r = Number.isFinite(raio) && raio > 0.5 ? raio : 6
    const grupo = new T.Group()
    grupo.name = 'peca-tornado'

    const { mat: matExt, uTempo: uT1, uForca: uF1 } = criarMatTornado(T, m11.brilho)
    const { mat: matInt, uTempo: uT2, uForca: uF2 } = criarMatTornado(T, m11.brilho * 1.15)

    const funilExt = malhaPeca(T, geoFunil, matExt, 'tornado-areia', false)
    funilExt.scale.set(r, h, r)
    const funilInt = malhaPeca(T, geoFunil, matInt, 'tornado-luz', false)
    funilInt.scale.set(r * 0.56, h * 0.96, r * 0.56)

    const matPoeira = new T.MeshStandardMaterial({
      color: 0xd8b27a, vertexColors: true, roughness: 0.94, transparent: true, opacity: 0.52,
    })
    const poeira = malhaPeca(T, geoPoeira, matPoeira, 'tornado-base', false)
    poeira.scale.set(r, max(2.0, h * 0.18), r)

    grupo.add(funilExt, funilInt, poeira)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const fBruto = estado?.['força'] ?? estado?.forca ?? 0.7
      const forca = lim(Number.isFinite(fBruto) ? fBruto : 0.7)

      uT1.value = tt
      uT2.value = tt * 1.35
      uF1.value = forca
      uF2.value = forca
      poeira.rotation.y = tt * (1.2 + forca * 1.8)
      matPoeira.opacity = 0.25 + forca * 0.36
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, altura: h, raio: r }
  }
}

/** 3) Carrinho original de caçar tempestades (~2,25 m), antenas e panos, 2 cores. */
export function prepararCarro(T, m11) {
  const q0 = criarQuadro(0, 0, 0)
  const cacheCor = [null, null]

  // Gaiola, chassi, assento e antena-radar partilhados
  const bMetal = new BancoCor()
  addCaixaBoleada(bMetal, quadroEm(q0, 0, 0.36, 0), 1.12, 0.14, 2.05, 0.04, COR_FERRO_C)
  // Gaiola de proteção tubular + para-choque dianteiro de deserto
  for (const sx of [-0.48, 0.48]) {
    addTuboArcoCor(bMetal, q0, [
      [sx, 0.42, 0.72], [sx, 1.06, 0.35], [sx, 1.14, -0.58], [sx, 0.42, -0.86],
    ], 0.042, 6, () => COR_FERRO_C)
  }
  addTuboArcoCor(bMetal, q0, [[-0.48, 1.06, 0.35], [0.48, 1.06, 0.35]], 0.038, 6, () => COR_FERRO_C)
  addTuboArcoCor(bMetal, q0, [[-0.48, 1.14, -0.58], [0.48, 1.14, -0.58]], 0.038, 6, () => COR_FERRO_C)
  addTuboArcoCor(bMetal, q0, [[-0.58, 0.38, 1.05], [0.58, 0.38, 1.05]], 0.055, 7, () => COR_LATAO_C)
  // Assento acolchoado + encosto
  addCaixaBoleada(bMetal, quadroEm(q0, 0, 0.48, -0.10), 0.62, 0.12, 0.48, 0.03, COR_COURO_C)
  addCaixaBoleada(bMetal, quadroEm(q0, 0, 0.76, -0.34), 0.62, 0.46, 0.10, 0.03, COR_COURO_C)
  const geoMetal = bMetal.construirGeo(T)

  // Antenas meteorológicas (pivô na traseira [0, 1.12, -0.62], vergam com a velocidade!)
  const bAnt = new BancoCor()
  addTuboArcoCor(bAnt, q0, [[-0.36, 0, 0], [-0.40, 0.65, -0.08], [-0.42, 1.18, -0.16]], [0.028, 0.018, 0.010], 6, () => COR_LATAO_C)
  addEsferaArcoCor(bAnt, quadroEm(q0, -0.42, 1.20, -0.16), 0.06, 0.06, 0.06, () => COR_LATAO_C, 7, 5)
  addTuboArcoCor(bAnt, q0, [[0.34, 0, 0], [0.34, 0.42, 0]], 0.032, 6, () => COR_FERRO_C)
  addEsferaArcoCor(bAnt, quadroEm(q0, 0.34, 0.48, 0.06, 0, -0.35, 0), 0.24, 0.24, 0.08, () => COR_LATAO_C, 10, 5)
  const geoAnt = bAnt.construirGeo(T)

  // Roda robusta de areia (raio = 0,28 m -> centro em y = 0,28 toca exatamente y = 0!)
  const bRoda = new BancoCor()
  addTuboArcoCor(bRoda, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.11, 0], [0, 0.11, 0]], 0.28, 16, () => COR_PNEU_C, { estrias: 12, ampEstria: 0.04 })
  const bCubo = new BancoCor()
  addTuboArcoCor(bCubo, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.12, 0], [0, 0.12, 0]], 0.14, 10, () => COR_LATAO_C)
  const geoRoda = bRoda.construirGeo(T)
  const geoCubo = bCubo.construirGeo(T)

  function montarCor(idx) {
    if (cacheCor[idx]) return cacheCor[idx]
    const [cLata, cPano] = CORES_CARRO11[idx]
    const bLata = new BancoCor()
    addCaixaBoleada(bLata, quadroEm(q0, 0, 0.54, 0.62, 0, 0.14, 0), 0.96, 0.30, 0.84, 0.08, cLata)
    addCaixaBoleada(bLata, quadroEm(q0, 0, 0.58, -0.72), 1.02, 0.36, 0.62, 0.08, cLata)
    for (const sx of [-0.50, 0.50]) {
      addCaixaBoleada(bLata, quadroEm(q0, sx, 0.52, -0.02), 0.10, 0.26, 0.84, 0.03, cLata)
    }

    // Toldo de pano de deserto no teto + duas flâmulas atrás (sem textura, cor nos vértices!)
    const bPano = new BancoCor()
    addSuperficieArco(bPano, q0, 8, 6, (u, v) => [
      (u - 0.5) * 1.04, 1.15 - sin(v * PI) * 0.05 + v * 0.04, 0.36 - v * 0.98,
    ], () => cPano, { inverter: false })
    for (const sx of [-0.36, 0.36]) {
      addSuperficieArco(bPano, q0, 6, 3, (u, v) => [
        sx + (v - 0.5) * 0.18 * (1 - u * 0.6), 1.14 - u * 0.12, -0.62 - u * 0.68,
      ], () => cLata, { inverter: false })
    }

    cacheCor[idx] = { geoLata: bLata.construirGeo(T), geoPano: bPano.construirGeo(T) }
    return cacheCor[idx]
  }

  return function criarCarro(cor = 0) {
    const idx = ((Math.round(Number(cor) || 0) % 2) + 2) % 2
    const g = montarCor(idx)
    const grupo = new T.Group()
    grupo.name = `peca-carro-${idx}`

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, g.geoLata, m11.lata, 'carro11-lata'))
    corpo.add(malhaPeca(T, geoMetal, m11.ferro, 'carro11-chassi'))
    corpo.add(malhaPeca(T, g.geoPano, m11.pano, 'carro11-panos'))

    const antenas = malhaPeca(T, geoAnt, m11.latao, 'carro11-antenas')
    antenas.position.set(0, 1.12, -0.62)
    corpo.add(antenas)

    const assento = new T.Object3D()
    assento.name = 'carro11-assento'
    assento.position.set(0, 0.56, -0.10)
    corpo.add(assento)
    grupo.add(corpo)

    // 4 rodas tocando exatamente y = 0 (centros em y = 0,28 m)
    const rodas = []
    const rodasObj = []
    for (const [rx, rz, frente] of [[-0.64, 0.68, true], [0.64, 0.68, true], [-0.66, -0.68, false], [0.66, -0.68, false]]) {
      const pivo = new T.Group()
      pivo.position.set(rx, 0.28, rz)
      const giro = new T.Group()
      giro.add(malhaPeca(T, geoRoda, m11.borracha, 'carro11-pneu'))
      giro.add(malhaPeca(T, geoCubo, m11.latao, 'carro11-cubo'))
      pivo.add(giro)
      grupo.add(pivo)
      rodas.push({ pivo, giro, frente })
      rodasObj.push(pivo)
    }

    let angRoda = 0

    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0.016
      const vel = Number.isFinite(estado?.velocidade) ? estado.velocidade : 0
      const vira = lim(Number.isFinite(estado?.vira) ? estado.vira : 0, -1, 1)
      const incl = estado?.inclina ?? 0

      angRoda += (vel / 0.28) * d
      const pitch = incl && typeof incl === 'object' ? (Number.isFinite(incl.x) ? incl.x : 0) : (Number.isFinite(incl) ? incl : 0)
      const roll = incl && typeof incl === 'object' && Number.isFinite(incl.z) ? incl.z : 0

      corpo.rotation.x = pitch * 0.22 - lim(vel * 0.01, -0.08, 0.08)
      corpo.rotation.z = roll * 0.24 - vira * 0.10
      // Antenas vergam suavemente para trás com a velocidade do vento!
      antenas.rotation.x = -lim(abs(vel) * 0.035, 0, 0.42) + sin(tt * 3.5) * 0.04

      for (const r of rodas) {
        if (r.frente) r.pivo.rotation.y = -vira * 0.46
        r.giro.rotation.x = angRoda
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, assento, rodas: rodasObj }
  }
}
