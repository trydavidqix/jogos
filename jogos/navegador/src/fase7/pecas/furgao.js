// Furgão do correio de lata pintada (~2,4 m, chave de corda nas costas, caixa aberta para carga,
// assento do menino e lama dinâmica) e 4 tipos de encomendas com cordel, selo e pesos visuais.
// Ambos na origem, base em y = 0, virados para +z.
import {
  BancoCor, criarQuadro, quadroEm, hexLin,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  criarMatLataFurgao, lim, malhaPeca,
} from './base7.js'

const { sin, cos, PI } = Math

const COR_LATA_AZUL = hexLin(0x2e6480)
const COR_LATA_CREME = hexLin(0xe6d8b6)
const COR_LATA_VERM = hexLin(0xb84232)
const COR_COURO = hexLin(0x6e4122)
const COR_MADEIRA_C = hexLin(0x8c6036)
const COR_FAROL = hexLin(0xffe290)
const COR_PARAF = hexLin(0x3a3c42)

const COR_PAPEL_A = hexLin(0xc49c68)
const COR_PAPEL_B = hexLin(0xa67c4c)
const COR_PAPEL_C = hexLin(0xd8c49a)
const COR_PAPEL_D = hexLin(0x6e4c2e)
const COR_CORDEL = hexLin(0xebe0c4)
const COR_SELO_VERM = hexLin(0xa82820)
const COR_SELO_OURO = hexLin(0xd4a438)

/** Constrói geometrias partilhadas do furgão de lata pintada e devolve fábrica furgao(). */
export function prepararFurgao(T, m7) {
  const q0 = criarQuadro(0, 0, 0)

  // 1. Carroceria de lata boleada (~2,40 m comprimento: z = -1,18..+1,22 m, largura 1,24 m)
  // Altura base do chassi: y = 0,28 m (pneus de raio 0,28 m assentam exatamente em y = 0!)
  const bLata = new BancoCor()
  // Chassi inferior + para-lamas arredondados
  addCaixaBoleada(bLata, quadroEm(q0, 0, 0.34, 0.02), 1.18, 0.16, 2.32, 0.04, COR_LATA_AZUL)
  for (const sx of [-1, 1]) {
    for (const sz of [-0.72, 0.74]) {
      addEsferaArcoCor(bLata, quadroEm(q0, sx * 0.56, 0.36, sz), 0.16, 0.22, 0.34, () => COR_LATA_AZUL, 10, 6)
    }
  }
  // Capô dianteiro arredondado (z = +0,52..+1,20) + grade frontal creme + faixa vermelha postal!
  addCaixaBoleada(bLata, quadroEm(q0, 0, 0.62, 0.84), 1.06, 0.44, 0.72, 0.12,
    (nx, ny) => (ny > 0.35 ? COR_LATA_CREME : COR_LATA_AZUL))
  addCaixaBoleada(bLata, quadroEm(q0, 0, 0.58, 1.19), 0.72, 0.30, 0.08, 0.03, COR_LATA_CREME)
  // Laterais baixas da cabine aberta (lugar do menino: z = -0,05..+0,52) + faixa postal vermelha
  for (const sx of [-1, 1]) {
    addCaixaBoleada(bLata, quadroEm(q0, sx * 0.54, 0.64, 0.24), 0.10, 0.44, 0.62, 0.03,
      (nx, ny) => (ny < 0.0 ? COR_LATA_VERM : COR_LATA_AZUL))
    // Moldura do para-brisa aberto (dois montantes + travessa superior para ver bem o menino!)
    addTuboArcoCor(bLata, q0, [[sx * 0.52, 0.82, 0.52], [sx * 0.50, 1.32, 0.42]], 0.034, 6, () => COR_LATA_CREME)
  }
  addTuboArcoCor(bLata, q0, [[-0.52, 1.32, 0.42], [0.52, 1.32, 0.42]], 0.036, 6, () => COR_LATA_CREME)
  // Painel frontal + para-choques dianteiro e traseiro
  addCaixaBoleada(bLata, quadroEm(q0, 0, 0.74, 0.48), 1.04, 0.22, 0.16, 0.04, COR_LATA_CREME)
  const geoLata = bLata.construirGeo(T)

  // 2. Caçamba/caixa aberta de madeira para a carga (z = -1,16..-0,06, piso em y = 0,44 m!) + assento do menino
  const bMad = new BancoCor()
  addCaixaBoleada(bMad, quadroEm(q0, 0, 0.42, -0.60), 1.14, 0.06, 1.12, 0.02, COR_MADEIRA_C)
  // Ripas laterais e traseira da caixa aberta (altura y = 0,44..0,88 m)
  for (const sx of [-1, 1]) {
    addCaixaBoleada(bMad, quadroEm(q0, sx * 0.56, 0.64, -0.60), 0.07, 0.44, 1.12, 0.02, COR_MADEIRA_C)
  }
  addCaixaBoleada(bMad, quadroEm(q0, 0, 0.64, -1.14), 1.16, 0.44, 0.07, 0.02, COR_MADEIRA_C)
  addCaixaBoleada(bMad, quadroEm(q0, 0, 0.68, -0.06), 1.14, 0.52, 0.08, 0.02, COR_MADEIRA_C)
  // Banco de couro confortável para o menino (assento em [0, 0.56, 0.14])
  addCaixaBoleada(bMad, quadroEm(q0, 0, 0.52, 0.16), 0.78, 0.12, 0.42, 0.04, COR_COURO)
  addCaixaBoleada(bMad, quadroEm(q0, 0, 0.76, -0.01), 0.78, 0.42, 0.10, 0.04, COR_COURO)
  const geoMad = bMad.construirGeo(T)

  // 3. Faróis redondos quentes + para-choques de ferro
  const bFer = new BancoCor()
  addCaixaBoleada(bFer, quadroEm(q0, 0, 0.30, 1.24), 1.24, 0.10, 0.08, 0.03, COR_PARAF)
  addCaixaBoleada(bFer, quadroEm(q0, 0, 0.30, -1.21), 1.24, 0.10, 0.08, 0.03, COR_PARAF)
  const bFarol = new BancoCor()
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bFer, quadroEm(q0, sx * 0.42, 0.66, 1.16, 0, PI * 0.5, 0), [[0, -0.06, 0], [0, 0.06, 0]], [0.11, 0.12], 10, () => COR_PARAF)
    addEsferaArcoCor(bFarol, quadroEm(q0, sx * 0.42, 0.66, 1.22), 0.095, 0.095, 0.045, () => COR_FAROL, 10, 6)
  }
  const geoFer = bFer.construirGeo(T)
  const geoFarol = bFarol.construirGeo(T)

  // 4. Volante articulado (pivô na coluna)
  const bVol = new BancoCor()
  addTuboArcoCor(bVol, quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), [[0, -0.26, 0], [0, 0.02, 0]], 0.024, 6, () => COR_PARAF)
  const ptsV = []
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * PI * 2; ptsV.push([cos(a) * 0.16, sin(a) * 0.16, 0]) }
  addTuboArcoCor(bVol, q0, ptsV, 0.022, 6, () => COR_COURO, { fecharIni: false, fecharFim: false })
  addTuboArcoCor(bVol, q0, [[-0.15, 0, 0], [0.15, 0, 0]], 0.016, 5, () => COR_PARAF)
  const geoVolante = bVol.construirGeo(T)

  // 5. Chave de corda grande de latão nas costas do furgão (pivô em [0, 0.62, -1.20], gira em Z!)
  const bChave = new BancoCor()
  addTuboArcoCor(bChave, quadroEm(q0, 0, 0, 0, 0, PI * 0.5, 0), [[0, -0.18, 0], [0, 0.08, 0]], 0.048, 8, () => COR_SELO_OURO)
  for (const sx of [-1, 1]) {
    const ptsA = []
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * PI * 2; ptsA.push([sx * (0.16 + cos(a) * 0.13), sin(a) * 0.15, -0.18]) }
    addTuboArcoCor(bChave, q0, ptsA, 0.038, 6, () => COR_SELO_OURO, { fecharIni: false, fecharFim: false })
  }
  const geoChave = bChave.construirGeo(T)

  // 6. Roda vintage partilhada (raio 0,28 m -> centro em y = 0,28 m toca exatamente y = 0!)
  const bPneu = new BancoCor()
  addTuboArcoCor(bPneu, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.09, 0], [0, 0.09, 0]], 0.28, 16, () => COR_PARAF)
  const bCalota = new BancoCor()
  addTuboArcoCor(bCalota, quadroEm(q0, 0, 0, 0, 0, 0, PI * 0.5), [[0, -0.105, 0], [0, 0.105, 0]], 0.16, 12, () => COR_LATA_CREME)
  const geoPneu = bPneu.construirGeo(T)
  const geoCalota = bCalota.construirGeo(T)

  return function criarFurgao() {
    const grupo = new T.Group()
    grupo.name = 'peca-furgao'

    const { mat: matLata, uLama } = criarMatLataFurgao(T)

    // Chassi com suspensão (sobe/desce e inclina sem tirar os pneus do chão!)
    const corpo = new T.Group()
    corpo.name = 'furgao-corpo'
    corpo.add(malhaPeca(T, geoLata, matLata, 'furgao-lata'))
    corpo.add(malhaPeca(T, geoMad, m7.madeira, 'furgao-caixa'))
    corpo.add(malhaPeca(T, geoFer, m7.ferro, 'furgao-ferro'))
    corpo.add(malhaPeca(T, geoFarol, m7.olhoQuente, 'furgao-farol', false))

    const volante = malhaPeca(T, geoVolante, m7.ferro, 'furgao-volante')
    volante.position.set(0, 0.88, 0.36)
    volante.rotation.x = 0.52
    corpo.add(volante)

    const chave = malhaPeca(T, geoChave, m7.lataOuro, 'furgao-chave')
    chave.position.set(0, 0.64, -1.20)
    corpo.add(chave)

    // Ancoragens expostas no corpo (acompanham a suspensão automaticamente!)
    const assento = new T.Object3D()
    assento.name = 'furgao-assento'
    assento.position.set(0, 0.58, 0.14)
    corpo.add(assento)

    const carga = [
      [-0.28, 0.45, -0.34], [0.28, 0.45, -0.34],
      [-0.28, 0.45, -0.84], [0.28, 0.45, -0.84],
    ].map(([cx, cy, cz], i) => {
      const pt = new T.Object3D()
      pt.name = `furgao-carga-${i}`
      pt.position.set(cx, cy, cz)
      corpo.add(pt)
      return pt
    })

    grupo.add(corpo)

    // 4 rodas assentadas em y = 0 (centros em y = 0,28 m; dianteiras com pivô de direção!)
    const rodas = []
    for (const [rx, rz, frente] of [[-0.62, 0.74, true], [0.62, 0.74, true], [-0.62, -0.72, false], [0.62, -0.72, false]]) {
      const pivo = new T.Group()
      pivo.position.set(rx, 0.28, rz)
      const giro = new T.Group()
      giro.add(malhaPeca(T, geoPneu, m7.borracha, 'furgao-pneu'))
      giro.add(malhaPeca(T, geoCalota, m7.lataOuro, 'furgao-calota'))
      pivo.add(giro)
      grupo.add(pivo)
      rodas.push({ pivo, giro, frente })
    }

    let angChave = 0
    function atualizar(t = 0, dt = 0, estado = undefined) {
      const d = dt || 0.016
      const corda = lim(estado?.corda ?? 0.5)
      const vol = lim(estado?.volante ?? 0, -1, 1)
      const rodaAng = estado?.roda ?? 0
      const lama = lim(estado?.lama ?? 0)
      const incl = estado?.inclina ?? 0
      const susp = estado?.suspensao ?? 0

      uLama.value = lama
      corpo.position.y = susp * 0.10 + sin(t * 9.0) * corda * 0.006
      corpo.rotation.x = incl * 0.22
      corpo.rotation.z = -vol * 0.06
      volante.rotation.z = -vol * 0.95

      // Chave de corda gira conforme a tensão da mola (ou roda lentamente se corda > 0)
      angChave += d * (0.4 + corda * 5.2)
      chave.rotation.z = angChave

      for (const r of rodas) {
        if (r.frente) r.pivo.rotation.y = -vol * 0.44
        r.giro.rotation.x = rodaAng
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, assento, carga, pontosCarga: carga }
  }
}

/** Constrói geometrias cacheadas para 4 tipos de encomendas (pesos/formatos distintos) e devolve encomenda(tipo). */
export function prepararEncomenda(T, m7) {
  const cache = [null, null, null, null]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bPapel = new BancoCor()
    const bCorda = new BancoCor()
    const bSelo = new BancoCor()
    const q0 = criarQuadro(0, 0, 0)

    if (idx === 0) {
      // Tipo 0 — Embrulho leve pequeno de papel pardo (0,34 x 0,22 x 0,30 m)
      addCaixaBoleada(bPapel, quadroEm(q0, 0, 0.11, 0), 0.34, 0.22, 0.30, 0.025, COR_PAPEL_C)
      addCaixaBoleada(bCorda, quadroEm(q0, 0, 0.11, 0), 0.355, 0.235, 0.025, 0.005, COR_CORDEL)
      addCaixaBoleada(bCorda, quadroEm(q0, 0, 0.11, 0), 0.025, 0.235, 0.315, 0.005, COR_CORDEL)
      addEsferaArcoCor(bSelo, quadroEm(q0, 0, 0.225, 0), 0.042, 0.015, 0.042, () => COR_SELO_VERM, 8, 4)
    } else if (idx === 1) {
      // Tipo 1 — Caixa chata larga de cartas/livros (0,48 x 0,18 x 0,44 m)
      addCaixaBoleada(bPapel, quadroEm(q0, 0, 0.09, 0), 0.48, 0.18, 0.44, 0.022, COR_PAPEL_A)
      for (const lx of [-0.14, 0.14]) addCaixaBoleada(bCorda, quadroEm(q0, lx, 0.09, 0), 0.024, 0.195, 0.455, 0.005, COR_CORDEL)
      addEsferaArcoCor(bSelo, quadroEm(q0, 0, 0.185, 0.08), 0.050, 0.016, 0.050, () => COR_SELO_OURO, 8, 4)
    } else if (idx === 2) {
      // Tipo 2 — Embrulho cilíndrico comprido amarrado em rolo (0,24 x 0,24 x 0,52 m)
      addTuboArcoCor(bPapel, quadroEm(q0, 0, 0.12, 0, 0, PI * 0.5, 0), [[0, -0.26, 0], [0, 0.26, 0]], [0.115, 0.12], 12, () => COR_PAPEL_B)
      for (const lz of [-0.15, 0.15]) {
        addTuboArcoCor(bCorda, quadroEm(q0, 0, 0.12, lz, 0, PI * 0.5, 0), [[0, -0.014, 0], [0, 0.014, 0]], 0.126, 12, () => COR_CORDEL)
      }
      addEsferaArcoCor(bSelo, quadroEm(q0, 0, 0.238, 0), 0.044, 0.016, 0.044, () => COR_SELO_VERM, 8, 4)
    } else {
      // Tipo 3 — Caixote pesado reforçado com cintas e selo grande (0,50 x 0,40 x 0,48 m)
      addCaixaBoleada(bPapel, quadroEm(q0, 0, 0.20, 0), 0.50, 0.40, 0.48, 0.032, COR_PAPEL_D)
      for (const lx of [-0.17, 0.17]) addCaixaBoleada(bCorda, quadroEm(q0, lx, 0.20, 0), 0.042, 0.42, 0.50, 0.008, COR_PARAF)
      addCaixaBoleada(bCorda, quadroEm(q0, 0, 0.20, 0), 0.515, 0.042, 0.50, 0.008, COR_CORDEL)
      addEsferaArcoCor(bSelo, quadroEm(q0, 0, 0.405, 0), 0.062, 0.020, 0.062, () => COR_SELO_OURO, 8, 4)
    }

    cache[idx] = {
      papel: bPapel.construirGeo(T),
      corda: bCorda.construirGeo(T),
      selo: bSelo.construirGeo(T),
    }
    return cache[idx]
  }

  return function criarEncomenda(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 4) + 4) % 4
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-encomenda-${idx}`

    grupo.add(malhaPeca(T, g.papel, idx === 3 ? m7.madeira : m7.papel, `enc-${idx}-corpo`))
    grupo.add(malhaPeca(T, g.corda, idx === 3 ? m7.ferro : m7.pano, `enc-${idx}-corda`))
    grupo.add(malhaPeca(T, g.selo, m7.ceramica, `enc-${idx}-selo`))

    function atualizar() {}
    return { grupo, atualizar }
  }
}
