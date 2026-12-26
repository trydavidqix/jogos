// Peças especiais de A Minha Ilha (O Segredo das Oito Ilhas):
// criarEspecial(T, id) -> { grupo, atualizar(t, dt, { noite, calmo }), desligar() }
// As 10 peças especiais do contrato Antigravity: patio, farol, moinho, jardim, castelo,
// lago, rua, cais, festa, pomar (e fallback seguro para qualquer outro id).
// Formas cheias pintadas por vértice, curvas >= 16 pts, ZERO alocações em atualizar(), DoubleSide onde aberto.
import {
  BancoIlha, criarRng, hexLin, mistCor, lim, criarMatIlha, malha, criarColetor,
} from './base.js'

const { sin, cos, abs, min, PI } = Math

const C_PEDRA_E = hexLin(0x5e6268)
const C_PEDRA_C = hexLin(0xb6b0a2)
const C_AGUA_B = hexLin(0x2d88b0)
const C_AGUA_C = hexLin(0x9ce4f4)
const C_VERM = hexLin(0xc44234)
const C_CREME = hexLin(0xf6ead0)
const C_AZUL = hexLin(0x3a6f98)
const C_OCRE = hexLin(0xe8ae3c)
const C_MAD_E = hexLin(0x684226)
const C_MAD_C = hexLin(0xa87648)
const C_CORDA = hexLin(0xc4a46e)
const C_VERDE_E = hexLin(0x2e6028)
const C_VERDE_M = hexLin(0x4e8c38)
const C_VERDE_C = hexLin(0x88bc4a)
const C_COBRE = hexLin(0xb85838)
const C_ROSA = hexLin(0xec8ca4)
const C_LARANJA = hexLin(0xe87c2a)
const C_FERRO = hexLin(0x32363e)

/** Constrói a peça especial correspondente ao id do contrato. */
export function criarEspecial(T, id = 'patio') {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = `especial-${id}`

  let anim = null
  let fase = 0

  if (id === 'patio') {
    // Fonte de pedra de 2 andares com 4 jatos de água arqueados a cair e espelho d'água!
    const bPedra = new BancoIlha()
    const bAgua = new BancoIlha()
    const bJato = new BancoIlha()

    // Bacia redonda larga (r ~ 0,92 m) + coluna central + taça superior
    bPedra.addSuperficie(20, 8, (u, v) => {
      const a = u * PI * 2
      const r = v < 0.72 ? (0.84 + v * 0.16) : (0.95 - (v - 0.72) * 0.65)
      const y = v < 0.72 ? v * 0.56 : 0.40 - (v - 0.72) * 0.25
      return [cos(a) * r, y, -sin(a) * r]
    }, (_u, v) => mistCor(C_PEDRA_E, C_PEDRA_C, v), { inverter: true })
    bPedra.addTubo([[0, 0.15, 0], [0, 0.85, 0], [0, 1.48, 0]], [0.24, 0.17, 0.14], 10, (t) => mistCor(C_PEDRA_E, C_PEDRA_C, t), { seg: 16 })
    bPedra.addVolume(0, 1.05, 0, 0.48, 0.16, 0.48, C_PEDRA_E, C_PEDRA_C, { nu: 14, nv: 6, rug: 0.04 })
    bPedra.addVolume(0, 1.54, 0, 0.18, 0.16, 0.18, C_PEDRA_C, C_CREME, { nu: 10, nv: 6 })

    // Água na bacia
    bAgua.addVolume(0, 0.34, 0, 0.80, 0.05, 0.80, C_AGUA_B, C_AGUA_C, { nu: 16, nv: 5, rug: 0.03 })
    bAgua.addVolume(0, 1.12, 0, 0.40, 0.04, 0.40, C_AGUA_B, C_AGUA_C, { nu: 12, nv: 4, rug: 0.03 })

    // 4 arcos suaves de água a cair (16 pontos!)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.4
      const ca = cos(a), sa = sin(a)
      bJato.addTubo([
        [ca * 0.12, 1.50, sa * 0.12],
        [ca * 0.36, 1.38, sa * 0.36],
        [ca * 0.56, 0.96, sa * 0.56],
        [ca * 0.64, 0.36, sa * 0.64],
      ], [0.035, 0.042, 0.048, 0.065], 7, (t) => mistCor(C_AGUA_C, C_AGUA_B, t * 0.6), { seg: 16 })
    }

    const matPed = col.m(criarMatIlha(T, { roughness: 0.88, side: T.DoubleSide }))
    const matAg = col.m(criarMatIlha(T, { roughness: 0.18, transparent: true, opacity: 0.84, emissive: 0x3888b0, emissiveIntensity: 0.14 }))
    const matJato = col.m(criarMatIlha(T, { roughness: 0.14, transparent: true, opacity: 0.78, emissive: 0x72c8e8, emissiveIntensity: 0.22 }))

    const mAgua = malha(T, col.g(bAgua.construirGeo(T)), matAg, 'patio-agua', false)
    const mJatos = malha(T, col.g(bJato.construirGeo(T)), matJato, 'patio-jatos', false)
    grupo.add(malha(T, col.g(bPedra.construirGeo(T)), matPed, 'patio-fonte'), mAgua, mJatos)

    anim = (dt, noite, calmo) => {
      fase += dt * (calmo ? 0.4 : 1.0)
      const p = 1 + sin(fase * 4.5) * 0.04
      mJatos.scale.set(p, 1 + cos(fase * 5.2) * 0.03, p)
      mAgua.position.y = sin(fase * 3.0) * 0.012
      matAg.emissiveIntensity = 0.12 + noite * 0.35
      matJato.emissiveIntensity = 0.22 + noite * 0.52
    }
  } else if (id === 'farol') {
    // Cabeça de farol (assenta num telhado raso de 1,9 x 1,9 m em y = 0!) com facho de luz que roda!
    const bEst = new BancoIlha()
    const bVidro = new BancoIlha()
    const bFacho = new BancoIlha()

    // Base octogonal + varanda circular com guarda-corpo + cúpula vermelha de cobre
    bEst.addBlocoBoleado(0, 0, 0, 1.84, 0.22, 1.84, 0, C_PEDRA_E, C_CREME, { nu: 12, nv: 5 })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2
      bEst.addTubo([[cos(a) * 0.86, 0.20, sin(a) * 0.86], [cos(a) * 0.86, 0.68, sin(a) * 0.86]], 0.038, 6, () => C_FERRO, { seg: 16 })
    }
    // Corrimão circular
    const ptsCor = []
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * PI * 2
      ptsCor.push([cos(a) * 0.86, 0.66, sin(a) * 0.86])
    }
    bEst.addTubo(ptsCor, 0.04, 6, () => C_FERRO, { seg: 18, fecharIni: false, fecharFim: false })
    // Cúpula arredondada vermelha + pináculo dourado
    bEst.addVolume(0, 1.68, 0, 0.78, 0.46, 0.78, C_VERM, C_COBRE, { nu: 14, nv: 8, achataBase: 0.65 })
    bEst.addVolume(0, 2.22, 0, 0.14, 0.16, 0.14, C_OCRE, C_CREME, { nu: 8, nv: 5 })
    // Cilindro de vidro da lanterna
    bVidro.addTubo([[0, 0.22, 0], [0, 1.56, 0]], 0.56, 14, () => hexLin(0xfff0b2), { seg: 16 })

    // Dois fachos opostos de luz dourada translúcida saindo da lente!
    for (const s of [-1, 1]) {
      bFacho.addSuperficie(12, 4, (u, v) => {
        const a = u * PI * 2
        const z = s * (0.48 + v * 6.8)
        const r = 0.28 + v * 1.45
        return [cos(a) * r, sin(a) * r, z]
      }, () => hexLin(0xffe48c), { inverter: s > 0 })
    }

    const matEst = col.m(criarMatIlha(T, { roughness: 0.72 }))
    const matVid = col.m(criarMatIlha(T, { roughness: 0.22, emissive: 0xffcf58, emissiveIntensity: 0.95, transparent: true, opacity: 0.88 }))
    const matFacho = col.m(new T.MeshBasicMaterial({
      color: 0xffe28a, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    }))

    const rotor = new T.Group()
    rotor.position.set(0, 0.92, 0)
    rotor.add(malha(T, col.g(bFacho.construirGeo(T)), matFacho, 'farol-facho', false))
    grupo.add(
      malha(T, col.g(bEst.construirGeo(T)), matEst, 'farol-corpo'),
      malha(T, col.g(bVidro.construirGeo(T)), matVid, 'farol-vidro', false),
      rotor,
    )

    anim = (dt, noite, calmo) => {
      fase += dt * (calmo ? 0.38 : 1.05)
      rotor.rotation.y = fase
      matVid.emissiveIntensity = 0.65 + noite * 1.65
      matFacho.opacity = 0.14 + noite * 0.24
    }
  } else if (id === 'moinho') {
    // Cabeça de moinho (base 1,9 x 1,9 m em y = 0) com 4 velas de pano a girar!
    const bCap = new BancoIlha()
    const bPas = new BancoIlha()
    const bVela = new BancoIlha()

    bCap.addBlocoBoleado(0, 0, 0, 1.82, 0.24, 1.82, 0, C_PEDRA_E, C_PEDRA_C, { nu: 12, nv: 5 })
    bCap.addVolume(0, 0.95, 0, 0.96, 0.92, 0.96, C_MAD_E, C_COBRE, { nu: 14, nv: 8, rug: 0.06, achataBase: 0.45 })
    bCap.addTubo([[0, 1.02, 0.65], [0, 1.02, 1.28]], [0.18, 0.14], 8, () => C_MAD_E, { seg: 16 })

    // 4 pás com armação de madeira e velas de pano creme-dourado
    bPas.addVolume(0, 0, 0.04, 0.20, 0.20, 0.22, C_MAD_E, C_MAD_C, { nu: 10, nv: 6 })
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2
      const ca = cos(a), sa = sin(a)
      bPas.addTubo([[0, 0, 0], [ca * 2.25, sa * 2.25, 0]], [0.065, 0.042], 6, () => C_MAD_C, { seg: 16 })
      // Vela de pano levemente inclinada e enfunada (DoubleSide!)
      const lx = -sa, ly = ca
      bVela.addSuperficie(4, 6, (u, v) => {
        const comp = 0.45 + v * 1.72
        const larg = u * 0.56
        const z = 0.06 + u * 0.14 + sin(v * PI) * 0.05
        return [ca * comp + lx * larg, sa * comp + ly * larg, z]
      }, (u) => mistCor(C_CREME, C_OCRE, u * 0.35))
    }

    const matCap = col.m(criarMatIlha(T, { roughness: 0.84 }))
    const matVela = col.m(criarMatIlha(T, { roughness: 0.86, side: T.DoubleSide }))
    const catavento = new T.Group()
    catavento.position.set(0, 1.02, 1.24)
    catavento.add(
      malha(T, col.g(bPas.construirGeo(T)), matCap, 'moinho-pas'),
      malha(T, col.g(bVela.construirGeo(T)), matVela, 'moinho-velas'),
    )
    grupo.add(malha(T, col.g(bCap.construirGeo(T)), matCap, 'moinho-cap'), catavento)

    anim = (dt, _noite, calmo) => {
      fase += dt * (calmo ? 0.35 : 1.05)
      catavento.rotation.z = -fase
    }
  } else if (id === 'jardim') {
    // Canteiros floridos e pérgola de madeira com trepadeiras em 1,9 x 1,9 m (y = 0)!
    const bEst = new BancoIlha()
    const bFlor = new BancoIlha()
    const bTrep = new BancoIlha()

    // 2 canteiros de pedra nas laterais
    for (const sx of [-0.62, 0.62]) {
      bEst.addBlocoBoleado(sx, 0, 0, 0.56, 0.28, 1.76, 0, C_PEDRA_E, C_PEDRA_C, { nu: 8, nv: 5 })
      bFlor.addCopaRedonda(sx, 0.42, -0.45, 0.34, 0.24, 0.36, [C_VERDE_E, C_VERDE_C, C_ROSA], 12 + sx * 9, 5, 6, 4)
      bFlor.addCopaRedonda(sx, 0.40, 0.42, 0.34, 0.24, 0.36, [C_VERDE_M, C_OCRE, C_LARANJA], 24 + sx * 9, 5, 6, 4)
    }
    // Pérgola de 4 postes + 3 vigas arqueadas suaves
    for (const [px, pz] of [[-0.80, -0.78], [0.80, -0.78], [-0.80, 0.78], [0.80, 0.78]]) {
      bEst.addTubo([[px, 0, pz], [px, 1.88, pz]], 0.068, 7, () => C_MAD_E, { seg: 16 })
    }
    for (const sz of [-0.72, 0, 0.72]) {
      bEst.addTubo([[-0.88, 1.86, sz], [0, 2.12, sz], [0.88, 1.86, sz]], 0.058, 7, () => C_MAD_C, { seg: 16 })
    }
    // Trepadeira florida no topo da pérgola
    bTrep.addCopaRedonda(0, 2.08, 0, 0.92, 0.26, 0.88, [C_VERDE_E, C_VERDE_C, C_ROSA], 42, 8, 6, 4)

    const matEst = col.m(criarMatIlha(T, { roughness: 0.86 }))
    const matFl = col.m(criarMatIlha(T, { roughness: 0.76 }))
    const mTrep = malha(T, col.g(bTrep.construirGeo(T)), matFl, 'jardim-trepadeira')
    grupo.add(
      malha(T, col.g(bEst.construirGeo(T)), matEst, 'jardim-pergola'),
      malha(T, col.g(bFlor.construirGeo(T)), matFl, 'jardim-canteiros'),
      mTrep,
    )

    anim = (dt, _noite, calmo) => {
      fase += dt * (calmo ? 0.45 : 1.0)
      mTrep.rotation.z = sin(fase * 1.4) * 0.025
    }
  } else if (id === 'castelo') {
    // Coroa de ameias (1,9 x 1,9 m em y = 0) + mastro + bandeira real a ondular!
    const bPed = new BancoIlha()
    const bBand = new BancoIlha()

    bPed.addBlocoBoleado(0, 0, 0, 1.94, 0.26, 1.94, 0, C_PEDRA_E, C_PEDRA_C, { nu: 10, nv: 5 })
    // 12 ameias ao redor da borda (4 cantos mais altos!)
    for (const sx of [-0.82, 0, 0.82]) {
      for (const sz of [-0.82, 0, 0.82]) {
        if (sx === 0 && sz === 0) continue
        const canto = sx !== 0 && sz !== 0
        bPed.addBlocoBoleado(sx, 0.22, sz, canto ? 0.42 : 0.36, canto ? 0.66 : 0.46, canto ? 0.42 : 0.36, 0, C_PEDRA_E, C_PEDRA_C, { nu: 7, nv: 5 })
      }
    }
    // Mastro central de madeira + esfera dourada no topo
    bPed.addTubo([[0, 0.20, 0], [0, 2.75, 0]], [0.068, 0.042], 8, () => C_MAD_E, { seg: 16 })
    bPed.addVolume(0, 2.82, 0, 0.11, 0.11, 0.11, C_OCRE, C_CREME, { nu: 8, nv: 5 })

    // Bandeira em flâmula dupla face (com onda animada por rotação + escala suave)
    bBand.addSuperficie(8, 4, (u, v) => {
      const x = u * 1.32
      const y = (v - 0.5) * 0.62 * (1 - u * 0.55)
      const z = sin(u * PI * 2.2) * 0.10
      return [x, y, z]
    }, (u, v) => (abs(v - 0.5) < 0.16 ? C_OCRE : mistCor(C_VERM, C_AZUL, u * 0.25)))

    const matPed = col.m(criarMatIlha(T, { roughness: 0.88 }))
    const matBand = col.m(criarMatIlha(T, { roughness: 0.78, side: T.DoubleSide }))
    const mBand = malha(T, col.g(bBand.construirGeo(T)), matBand, 'castelo-bandeira')
    mBand.position.set(0.04, 2.40, 0)
    grupo.add(malha(T, col.g(bPed.construirGeo(T)), matPed, 'castelo-coroa'), mBand)

    anim = (dt, _noite, calmo) => {
      fase += dt * (calmo ? 0.4 : 1.0)
      mBand.rotation.y = sin(fase * 2.2) * 0.22
      mBand.rotation.z = cos(fase * 1.8) * 0.05
    }
  } else if (id === 'lago') {
    // Nenúfares com flores de lótus, juncos na borda e 2 patos fofos a nadar numa célula!
    const bPl = new BancoIlha()
    const bPato = new BancoIlha()

    // 5 nenúfares flutuando (linha d'água y = 0)
    const nens = [[-0.52, -0.38, 0.28], [0.48, -0.42, 0.24], [-0.42, 0.50, 0.26], [0.58, 0.44, 0.30], [0.02, -0.68, 0.22]]
    for (let i = 0; i < nens.length; i++) {
      const [nx, nz, nr] = nens[i]
      bPl.addVolume(nx, 0.02, nz, nr, 0.032, nr, C_VERDE_E, C_VERDE_C, { nu: 10, nv: 4, rug: 0.06 })
      if (i % 2 === 0) {
        bPl.addVolume(nx, 0.09, nz, nr * 0.38, 0.08, nr * 0.38, C_ROSA, C_CREME, { nu: 8, nv: 5 })
      }
    }
    // 10 juncos curvados nas bordas do lago com espiga marrom
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2 + 0.3
      const r = 0.88 + (i % 2) * 0.14
      const jx = cos(a) * r, jz = sin(a) * r
      const h = 0.72 + (i % 3) * 0.22
      bPl.addTubo([[jx, -0.15, jz], [jx + cos(a) * 0.08, h * 0.5, jz + sin(a) * 0.08], [jx + cos(a) * 0.16, h, jz + sin(a) * 0.16]],
        [0.028, 0.022, 0.014], 6, () => C_VERDE_M, { seg: 16 })
      if (i % 2 === 0) {
        bPl.addVolume(jx + cos(a) * 0.14, h - 0.08, jz + sin(a) * 0.14, 0.042, 0.11, 0.042, C_MAD_E, C_MAD_C, { nu: 6, nv: 4 })
      }
    }

    // Protótipo de pato simpático (usado nos 2 patos!)
    bPato.addVolume(0, 0.12, 0, 0.15, 0.12, 0.22, C_CREME, C_OCRE, { nu: 10, nv: 7 })
    bPato.addVolume(0, 0.28, 0.16, 0.10, 0.10, 0.11, C_OCRE, C_CREME, { nu: 10, nv: 7 })
    bPato.addVolume(0, 0.27, 0.28, 0.055, 0.032, 0.075, C_LARANJA, C_OCRE, { nu: 7, nv: 5 })
    for (const sx of [-1, 1]) {
      bPato.addVolume(sx * 0.068, 0.30, 0.22, 0.022, 0.024, 0.018, hexLin(0x161418), hexLin(0x161418), { nu: 6, nv: 4 })
    }
    const geoPato = col.g(bPato.construirGeo(T))
    const matPl = col.m(criarMatIlha(T, { roughness: 0.78 }))
    const matPato = col.m(criarMatIlha(T, { roughness: 0.65 }))

    const pato1 = malha(T, geoPato, matPato, 'lago-pato-1')
    const pato2 = malha(T, geoPato, matPato, 'lago-pato-2')
    pato2.scale.setScalar(0.84)
    grupo.add(malha(T, col.g(bPl.construirGeo(T)), matPl, 'lago-plantas'), pato1, pato2)

    anim = (dt, _noite, calmo) => {
      fase += dt * (calmo ? 0.38 : 0.85)
      const a1 = fase * 0.75
      pato1.position.set(cos(a1) * 0.36, sin(fase * 3.0) * 0.018, sin(a1) * 0.32)
      pato1.rotation.y = -a1
      const a2 = a1 + 2.6
      pato2.position.set(cos(a2) * 0.44, sin(fase * 3.4 + 1.2) * 0.016, sin(a2) * 0.38)
      pato2.rotation.y = -a2
    }
  } else if (id === 'rua') {
    // Cordão de bandeirinhas que atravessa 2,4 m em X (x = -1,2..+1,2) a 2,6 m de altura!
    const bCorda = new BancoIlha()
    const bBand = new BancoIlha()
    const bLuz = new BancoIlha()

    bCorda.addTubo([[-1.22, 2.64, 0], [0, 2.34, 0], [1.22, 2.64, 0]], 0.024, 6, () => C_CORDA, { seg: 18 })
    const coresB = [C_VERM, C_OCRE, C_AZUL, C_CREME, C_ROSA]
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9
      const x = -1.12 + u * 2.24
      const y = 2.64 - sin(u * PI) * 0.30
      const corB = coresB[i % coresB.length]
      bBand.addSuperficie(3, 3, (fu, fv) => [
        x + (fu - 0.5) * 0.24 * (1 - fv * 0.88),
        y - fv * 0.32,
        sin(fv * PI) * 0.03,
      ], () => corB)
      if (i % 2 === 0) {
        bLuz.addVolume(x, y - 0.04, 0, 0.042, 0.048, 0.042, hexLin(0xffdd78), hexLin(0xfff4c2), { nu: 7, nv: 5 })
      }
    }

    const matC = col.m(criarMatIlha(T, { roughness: 0.90 }))
    const matB = col.m(criarMatIlha(T, { roughness: 0.78, side: T.DoubleSide }))
    const matL = col.m(criarMatIlha(T, { roughness: 0.28, emissive: 0xffc048, emissiveIntensity: 0.25 }))
    const pivo = new T.Group()
    pivo.add(
      malha(T, col.g(bCorda.construirGeo(T)), matC, 'rua-corda', false),
      malha(T, col.g(bBand.construirGeo(T)), matB, 'rua-bandeiras', false),
      malha(T, col.g(bLuz.construirGeo(T)), matL, 'rua-lampadas', false),
    )
    grupo.add(pivo)

    anim = (dt, noite, calmo) => {
      fase += dt * (calmo ? 0.4 : 1.0)
      pivo.rotation.x = sin(fase * 1.9) * 0.055
      matL.emissiveIntensity = 0.20 + noite * 1.45
    }
  } else if (id === 'cais') {
    // Tabuado de 2,4 x 1,0 m com estacas, 4 postes e corda curvada!
    const bMad = new BancoIlha()
    const bCorda = new BancoIlha()

    // 9 tábuas irregulares formando deck 2,4 x 1,0 m (topo em y = 0)
    for (let i = 0; i < 9; i++) {
      const tx = -1.06 + i * 0.265
      bMad.addBlocoBoleado(tx, -0.10, 0, 0.24, 0.10, 0.98 + (i % 2 ? 0.04 : -0.02), (i % 3 - 1) * 0.02, C_MAD_E, C_MAD_C, { nu: 7, nv: 4, seed: i * 5 })
    }
    // 2 vigas longitudinais + 4 postes / estacas descendo para a água
    for (const sz of [-0.42, 0.42]) {
      bMad.addBlocoBoleado(0, -0.22, sz, 2.34, 0.14, 0.14, 0, C_MAD_E, C_MAD_E, { nu: 8, nv: 4 })
      for (const sx of [-1.02, 1.02]) {
        bMad.addTubo([[sx, -1.10, sz], [sx, 0.62, sz]], [0.11, 0.095], 8, (t) => mistCor(C_MAD_E, C_MAD_C, t), { seg: 16 })
      }
      // Corda de cais ligando os postes de cada lado
      bCorda.addTubo([[-1.02, 0.50, sz], [0, 0.26, sz], [1.02, 0.50, sz]], 0.036, 7, () => C_CORDA, { seg: 16 })
    }

    const matM = col.m(criarMatIlha(T, { roughness: 0.90 }))
    const matC = col.m(criarMatIlha(T, { roughness: 0.92 }))
    grupo.add(
      malha(T, col.g(bMad.construirGeo(T)), matM, 'cais-tabuado'),
      malha(T, col.g(bCorda.construirGeo(T)), matC, 'cais-corda'),
    )
  } else if (id === 'festa') {
    // 3 balões grandes coloridos presos por fios curvos a uma âncora decorada!
    const bFios = new BancoIlha()
    const dadosBal = [
      { x: 0, y: 3.15, z: 0, r: 0.68, cA: C_VERM, cB: C_OCRE },
      { x: -0.78, y: 2.55, z: 0.34, r: 0.56, cA: C_AZUL, cB: C_CREME },
      { x: 0.76, y: 2.70, z: -0.28, r: 0.58, cA: C_ROSA, cB: C_OCRE },
    ]
    const matFio = col.m(criarMatIlha(T, { roughness: 0.88 }))
    const matBal = col.m(criarMatIlha(T, { roughness: 0.55, emissive: 0xffb85c, emissiveIntensity: 0.15 }))

    // Pedra/cesto âncora no chão (y = 0)
    bFios.addVolume(0, 0.14, 0, 0.28, 0.18, 0.28, C_MAD_E, C_MAD_C, { nu: 9, nv: 5 })
    const baloes = []
    for (let i = 0; i < dadosBal.length; i++) {
      const d = dadosBal[i]
      bFios.addTubo([[0, 0.20, 0], [d.x * 0.45, d.y * 0.45, d.z * 0.45], [d.x, d.y - d.r * 1.05, d.z]], 0.018, 5, () => C_CORDA, { seg: 16 })
      const bB = new BancoIlha()
      bB.addVolume(0, 0, 0, d.r, d.r * 1.18, d.r, (u) => (Math.floor(u * 8) % 2 === 0 ? d.cA : d.cB), null, { nu: 14, nv: 10, rug: 0.03 })
      bB.addVolume(0, -d.r * 1.15, 0, d.r * 0.24, d.r * 0.16, d.r * 0.24, C_MAD_E, C_MAD_C, { nu: 8, nv: 4 })
      const mB = malha(T, col.g(bB.construirGeo(T)), matBal, `festa-balao-${i}`)
      mB.position.set(d.x, d.y, d.z)
      grupo.add(mB)
      baloes.push({ mB, d, off: i * 2.1 })
    }
    grupo.add(malha(T, col.g(bFios.construirGeo(T)), matFio, 'festa-fios'))

    anim = (dt, noite, calmo) => {
      fase += dt * (calmo ? 0.38 : 1.0)
      for (let i = 0; i < baloes.length; i++) {
        const { mB, d, off } = baloes[i]
        mB.position.set(d.x + sin(fase * 1.1 + off) * 0.08, d.y + cos(fase * 1.4 + off) * 0.10, d.z)
        mB.rotation.z = sin(fase * 1.2 + off) * 0.07
      }
      matBal.emissiveIntensity = 0.12 + noite * 0.72
    }
  } else if (id === 'pomar') {
    // Rede tecida em arco suave entre duas estacas/troncos + cesto cheio de maçãs em baixo!
    const bMad = new BancoIlha()
    const bRede = new BancoIlha()
    const bMacas = new BancoIlha()

    // 2 postes de apoio rústicos a -1,05 e +1,05 m
    for (const sx of [-1.05, 1.05]) {
      bMad.addTubo([[sx, -0.04, 0], [sx * 1.04, 0.72, 0.02], [sx * 1.08, 1.38, 0]], [0.13, 0.10, 0.085], 8, () => C_MAD_E, { seg: 16 })
    }
    // Rede macia em catenária (DoubleSide!)
    bRede.addSuperficie(12, 8, (u, v) => {
      const x = (u - 0.5) * 2.12
      const larg = sin(u * PI) * 0.72 + 0.08
      const z = (v - 0.5) * larg
      const queda = sin(u * PI) * 0.52 + sin(v * PI) * 0.14 * sin(u * PI)
      return [x, 1.18 - queda, z]
    }, (u, v) => (Math.floor(u * 10) % 2 === 0 ? C_CREME : (abs(v - 0.5) > 0.35 ? C_VERM : C_OCRE)))

    // Cesto trançado no chão + 9 maçãs vermelhas e douradas
    bMad.addSuperficie(14, 6, (u, v) => {
      const a = u * PI * 2
      const r = 0.24 + v * 0.12
      return [cos(a) * r, v * 0.34, 0.28 - sin(a) * r]
    }, (_u, v) => mistCor(C_MAD_E, C_CORDA, v), { inverter: true })
    const rngM = criarRng(909)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2
      const r = i < 2 ? 0.05 : 0.17
      bMacas.addVolume(cos(a) * r, 0.32 + (i < 2 ? 0.10 : 0), 0.28 + sin(a) * r, 0.095, 0.090, 0.095,
        i % 3 === 0 ? C_OCRE : C_VERM, C_CREME, { nu: 7, nv: 5, rug: 0.05, seed: i + rngM() })
    }

    const matM = col.m(criarMatIlha(T, { roughness: 0.88, side: T.DoubleSide }))
    const matR = col.m(criarMatIlha(T, { roughness: 0.86, side: T.DoubleSide }))
    const matF = col.m(criarMatIlha(T, { roughness: 0.62 }))
    const mRede = malha(T, col.g(bRede.construirGeo(T)), matR, 'pomar-rede')
    grupo.add(
      malha(T, col.g(bMad.construirGeo(T)), matM, 'pomar-cesto-postes'),
      mRede,
      malha(T, col.g(bMacas.construirGeo(T)), matF, 'pomar-macas'),
    )

    anim = (dt, _noite, calmo) => {
      fase += dt * (calmo ? 0.38 : 1.0)
      mRede.rotation.x = sin(fase * 1.3) * 0.08
    }
  }

  function atualizar(_t = 0, dt = 0, estado = undefined) {
    if (!anim) return
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)
    const calmo = Boolean(estado?.calmo)
    anim(d, noite, calmo)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar: () => col.desligar() }
}
