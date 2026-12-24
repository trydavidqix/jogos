// Peças vegetais e de água da Floresta dos Antigos:
// 1) salgueiro (~14 m, árvore-mãe com cara discreta no tronco e ramos pendentes que balançam);
// 2) cogumelo(tipo, altura) (degraus grandes para o trecho de formiga, chapéu macio que cede em pisado);
// 3) gota (gota de água grande, transparente com aspeto de lente e tremor em toque);
// 4) capim (tufo de relva gigante com folhas curvas e nervuras, pronto a repetir).
import {
  criarRng, BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor,
  curva3, loftCor, cap, lim, mistura, malhaPeca, brilhoVivo,
} from './base7.js'

const { sin, cos, max, abs, PI } = Math

const COR_TRONCO_A = hexLin(0x523f2e)
const COR_TRONCO_B = hexLin(0x3a2b1e)
const COR_SALG_FOLHA_A = hexLin(0x467438)
const COR_SALG_FOLHA_B = hexLin(0x74a448)
const COR_SALG_OLHO = hexLin(0xffe082)

const COR_COG_CAULE = hexLin(0xe2d4b4)
const COR_COG_LAM = hexLin(0xc4b08c)
const COR_COG_PINTA = hexLin(0xf0e8d4)
const COR_COG_CHAPEU = [hexLin(0xb84230), hexLin(0xc48238), hexLin(0x4e6c96)]

const COR_CAPIM_BASE = hexLin(0x2e5824)
const COR_CAPIM_MEIO = hexLin(0x4c8832)
const COR_CAPIM_PONTA = hexLin(0x88b848)
const COR_NERVURA = hexLin(0xa6cc62)

/** Constrói geometrias partilhadas da árvore-mãe Salgueiro (~14 m) e devolve fábrica salgueiro(). */
export function prepararSalgueiro(T, m7) {
  const rng = criarRng(7101)
  const q0 = criarQuadro(0, 0, 0)

  // 1. Tronco antigo nodoso (y = -0.35..10.2 m) + 6 raízes tabulares firmes no chão (y = 0) + 6 galhos-mãe
  const geoTronco = loftCor(T, 22, 18,
    curva3(T, [0, -0.35, 0], [0.15, 3.2, -0.1], [-0.15, 6.8, 0.1], [0, 10.2, 0]),
    (t) => [cap(t, 2.25 - t * 1.12, 0.04, 0.14), cap(t, 2.15 - t * 1.05, 0.04, 0.14)],
    (t, g) => 0.11 * sin(g * 6 + t * 4) * (1 - t * 0.4),
    (t) => mistCor(COR_TRONCO_B, COR_TRONCO_A, 0.25 + 0.65 * t))

  const bRaiz = new BancoCor()
  // 6 raízes grossas espalhando-se sobre o chão (y = 0)
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * PI * 2 + 0.25
    const r0 = 1.65, r1 = 4.6 + rng.faixa(0, 1.2)
    addTuboArcoCor(bRaiz, q0, [
      [cos(a) * r0, 1.85, -sin(a) * r0],
      [cos(a) * (r0 + 1.5), 0.72, -sin(a) * (r0 + 1.5)],
      [cos(a) * r1, -0.18, -sin(a) * r1],
    ], [0.68, 0.45, 0.20], 7, () => COR_TRONCO_B)
  }
  // 6 galhos grossos da copa subindo até 13,8 m
  const pontasCopa = []
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * PI * 2 + 0.4
    const rF = 4.8 + (k % 2) * 1.4, yF = 12.6 + (k % 2) * 1.1
    addTuboArcoCor(bRaiz, q0, [
      [cos(a) * 0.9, 8.6, -sin(a) * 0.9],
      [cos(a) * (rF * 0.55), 11.4, -sin(a) * (rF * 0.55)],
      [cos(a) * rF, yF, -sin(a) * rF],
    ], [0.64, 0.42, 0.20], 7, () => COR_TRONCO_A)
    pontasCopa.push([cos(a) * rF, yF, -sin(a) * rF, a])
  }
  // Cara discreta esculpida na frente (+z) do tronco (y = 3,5..5,1 m): arcos de sobrancelha, nariz e sorriso calmo!
  for (const sx of [-1, 1]) {
    addTuboArcoCor(bRaiz, q0, [[sx * 0.28, 4.92, 1.75], [sx * 0.68, 5.06, 1.62], [sx * 1.05, 4.86, 1.42]], [0.10, 0.14, 0.08], 6, () => COR_TRONCO_A)
  }
  addTuboArcoCor(bRaiz, q0, [[0, 4.82, 1.82], [0, 4.18, 2.02], [0, 3.92, 1.92]], [0.12, 0.18, 0.14], 6, () => COR_TRONCO_A)
  addTuboArcoCor(bRaiz, q0, [[-0.65, 3.48, 1.76], [0, 3.32, 1.92], [0.65, 3.48, 1.76]], [0.08, 0.10, 0.08], 6, () => COR_TRONCO_B)
  const geoRaiz = bRaiz.construirGeo(T)

  // Copa folhuda no topo + cortinas de ramos pendentes de salgueiro (pivô no topo para balançar ao vento!)
  const bCopa = new BancoCor()
  for (const [px, py, pz] of pontasCopa) {
    addEsferaArcoCor(bCopa, criarQuadro(px, py + 0.5, pz), 2.9, 1.65, 2.9,
      (u, v) => mistCor(COR_SALG_FOLHA_A, COR_SALG_FOLHA_B, 1 - v * 0.7), 10, 6)
  }
  addEsferaArcoCor(bCopa, criarQuadro(0, 12.8, 0), 3.6, 1.8, 3.6, () => COR_SALG_FOLHA_B, 10, 6)
  const geoCopa = bCopa.construirGeo(T)

  // Ramos pendentes (18 cortinas finas penduradas ao redor da copa, pivô em y = 11.4 m!)
  const bRamos = new BancoCor()
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * PI * 2 + rng.faixa(-0.1, 0.1)
    const rr = 3.8 + (k % 3) * 1.15
    const comp = 5.6 + (k % 3) * 1.2
    const qr = criarQuadro(cos(a) * rr, 0, -sin(a) * rr, a + PI * 0.5)
    addSuperficieArco(bRamos, qr, 3, 7, (u, v) => {
      const lx = (u - 0.5) * (0.58 - v * 0.36)
      const ly = -v * comp
      const lz = sin(v * PI * 1.5 + k) * 0.25
      return [lx, ly, lz]
    }, (u, v) => mistCor(COR_SALG_FOLHA_A, COR_SALG_FOLHA_B, 0.25 + 0.65 * (1 - v)), { inverter: false })
  }
  const geoRamos = bRamos.construirGeo(T)

  // Olhos discretos do tronco + pálpebras de casca que abrem com acordado (0..1)
  const bOlho = new BancoCor()
  addEsferaArcoCor(bOlho, q0, 0.22, 0.15, 0.12, () => COR_SALG_OLHO, 10, 6)
  const geoOlhoS = bOlho.construirGeo(T)
  const bPalp = new BancoCor()
  addEsferaArcoCor(bPalp, q0, 0.25, 0.17, 0.15, () => COR_TRONCO_B, 10, 6)
  const geoPalpS = bPalp.construirGeo(T)

  return function criarSalgueiro() {
    const grupo = new T.Group()
    grupo.name = 'peca-salgueiro'

    grupo.add(malhaPeca(T, geoTronco, m7.madeiraViva, 'salgueiro-tronco'))
    grupo.add(malhaPeca(T, geoRaiz, m7.madeiraViva, 'salgueiro-raizes'))
    grupo.add(malhaPeca(T, geoCopa, m7.folha, 'salgueiro-copa'))

    const ramos = malhaPeca(T, geoRamos, m7.folha, 'salgueiro-ramos')
    ramos.position.set(0, 11.4, 0)
    grupo.add(ramos)

    const matOlho = brilhoVivo(new T.MeshStandardMaterial({
      color: 0x5c4a20, vertexColors: true, emissive: 0xffd268, emissiveIntensity: 0.08, roughness: 0.28,
    }), 0.28, 1.65)
    const olhos = [-1, 1].map((sx) => {
      const o = malhaPeca(T, geoOlhoS, matOlho, `salg-olho-${sx > 0 ? 'e' : 'd'}`, false)
      o.position.set(sx * 0.64, 4.55, 1.68)
      const pl = malhaPeca(T, geoPalpS, m7.madeiraViva, `salg-palp-${sx > 0 ? 'e' : 'd'}`, false)
      pl.position.set(sx * 0.64, 4.58, 1.72)
      grupo.add(o, pl)
      return { o, pl }
    })

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const ac = lim(estado?.acordado ?? 0)
      const vento = estado?.vento ?? 0.45
      const amp = 0.04 + lim(abs(vento), 0, 2) * 0.08
      ramos.rotation.z = sin(t * 1.45) * amp + sin(t * 2.9) * amp * 0.35
      ramos.rotation.x = cos(t * 1.15) * amp * 0.7

      matOlho.emissiveIntensity = mistura(0.06, 1.35, ac) + sin(t * 2.1) * 0.12 * ac
      for (const { o, pl } of olhos) {
        o.scale.set(1, mistura(0.20, 1.0, ac), 1)
        pl.position.y = 4.58 + ac * 0.14
      }
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** Constrói geometrias cacheadas de 3 tipos de cogumelo gigante (normalizados para h = 1 m) e devolve cogumelo(tipo, altura). */
export function prepararCogumelo(T, m7) {
  const cache = [null, null, null]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    // Caule orgânico curvado de y = 0 até y = 0.76 m
    const geoCaule = loftCor(T, 14, 14,
      curva3(T, [0, 0, 0], [idx === 1 ? 0.06 : -0.05, 0.36, 0.03], [0, 0.78, 0]),
      (t) => [cap(t, 0.24 - t * 0.08 + 0.06 * (1 - t) * (1 - t), 0.04, 0.10), cap(t, 0.24 - t * 0.08 + 0.06 * (1 - t) * (1 - t), 0.04, 0.10)],
      null, (t) => mistCor(COR_COG_LAM, COR_COG_CAULE, 0.35 + 0.6 * t))

    // Chapéu macio e largo (pivô no encontro com o caule em y = 0.74 m, topo em y = 1.00 m!)
    const bChap = new BancoCor()
    const q0 = criarQuadro(0, 0, 0)
    const rCh = idx === 1 ? 0.78 : (idx === 2 ? 0.88 : 0.84)
    const corC = COR_COG_CHAPEU[idx]
    // Parte superior abobadada + pintas suaves na cor do vértice
    addSuperficieArco(bChap, q0, 72, 32, (u, v) => {
      const a = u * PI * 2, th = v * PI * 0.5
      const rr = rCh * cos(th) * (1 + 0.03 * sin(a * 5 + idx))
      const yy = sin(th) * 0.28 + (1 - v) * 0.02
      return [cos(a) * rr, yy, -sin(a) * rr]
    }, (u, v) => {
      // Distância no plano da copa para não pinçar as manchas no polo.
      const r = cos(v * PI * .5), a = u * 2 * PI
      let d = r - .125
      for (let i = 0; i < 10; i++) {
        const b = i * 2.4, l = .46 + .32 * (i % 2)
        d = Math.min(d, Math.hypot(r*cos(a) - l*cos(b), r*sin(a) - l*sin(b)) - .112)
      }
      const pinta = idx === 0 ? lim(.5 - d * 14) : 0
      return mistCor(corC, COR_COG_PINTA, Math.max(pinta, (1 - v) * .18))
    }, { inverter: true })
    // Parte inferior com lâminas estriadas fechando até o caule (normal para baixo!)
    addSuperficieArco(bChap, q0, 22, 4, (u, v) => {
      const a = u * PI * 2, rr = 0.14 + (rCh - 0.14) * v
      const lam = sin(a * 22) * 0.014 * v
      return [cos(a) * rr, -0.02 + v * 0.04 + lam, -sin(a) * rr]
    }, (u, v) => mistCor(COR_COG_LAM, COR_COG_CAULE, v * 0.6), { inverter: true })

    cache[idx] = { caule: geoCaule, chapeu: bChap.construirGeo(T) }
    return cache[idx]
  }

  return function criarCogumelo(tipo = 0, altura = 1.6) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    const alt = max(0.35, Number(altura) || 1.6)
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-cogumelo-${idx}`

    const raiz = new T.Group()
    raiz.scale.setScalar(alt)
    raiz.add(malhaPeca(T, g.caule, m7.cogumelo, 'cog-caule'))
    const chapeu = malhaPeca(T, g.chapeu, m7.cogumelo, 'cog-chapeu')
    chapeu.position.set(0, 0.74, 0)
    raiz.add(chapeu)
    grupo.add(raiz)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const p = lim(estado?.pisado ?? 0)
      const mola = sin(t * 8.0) * 0.03 * p
      // Chapéu macio cede para baixo e alarga quando o menino pisa em cima!
      chapeu.position.y = 0.74 - p * 0.10 + mola
      chapeu.scale.set(1 + p * 0.16 - mola, 1 - p * 0.28 + mola * 2, 1 + p * 0.16 - mola)
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** Constrói geometria partilhada da gota de água transparente com aspeto de lente e devolve gota(). */
export function prepararGota(T) {
  // Gota gorda assentada em y = 0 (~0,92 m de altura), base arredondada e cúpula de lente
  const geo = loftCor(T, 20, 20,
    curva3(T, [0, 0.0, 0], [0, 0.30, 0], [0, 0.68, 0], [0, 0.92, 0]),
    (t) => {
      const r = 0.52 * sin(Math.pow(t, 0.65) * PI) * (1.0 - 0.15 * t)
      return [max(0.002, r), max(0.002, r)]
    },
    null, () => [0.78, 0.93, 1.0])

  const mat = new T.MeshPhysicalMaterial({
    color: 0xb8ecff,
    roughness: 0.04,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  })
  mat.customProgramCacheKey = () => 'floresta-gota-lente-v1'
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 V = normalize(vViewPosition);
        float ndv = saturate(abs(dot(normalize(normal), V)));
        float borda = pow(1.0 - ndv, 2.4);
        float caust = pow(ndv, 3.0) * 0.22;
        totalEmissiveRadiance += vec3(0.55, 0.85, 1.0) * (borda * 0.72 + caust); }`)
  }

  return function criarGota() {
    const grupo = new T.Group()
    grupo.name = 'peca-gota'
    const mesh = malhaPeca(T, geo, mat, 'gota-corpo', false)
    grupo.add(mesh)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const toq = lim(estado?.toque ?? 0)
      const treme = sin(t * (3.2 + toq * 11.0)) * (0.022 + toq * 0.12)
      const treme2 = cos(t * (4.1 + toq * 13.0)) * (0.014 + toq * 0.08)
      mesh.scale.set(1 + treme, 1 - treme * 1.15, 1 + treme2)
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

/** Constrói geometria partilhada de tufo de capim gigante (11 folhas curvas com nervura central) e devolve capim(). */
export function prepararCapim(T, m7) {
  const rng = criarRng(7404)
  const bCapim = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)

  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * PI * 2 + rng.faixa(-0.22, 0.22)
    const r0 = k < 3 ? rng.faixa(0.04, 0.16) : rng.faixa(0.18, 0.42)
    const alt = rng.faixa(2.1, 3.1)
    const curv = rng.faixa(0.55, 1.15)
    const largMax = rng.faixa(0.16, 0.24)
    const qf = quadroEm(q0, cos(a) * r0, 0, -sin(a) * r0, a)
    // v = 0..1 cruza a largura da folha: v = 0.5 tem nervura central saliente em V!
    addSuperficieArco(bCapim, qf, 7, 4, (u, v) => {
      const lx = (v - 0.5) * largMax * (1 - u * 0.88)
      const nerv = (1 - abs(v - 0.5) * 2) * 0.032 * (1 - u * 0.6)
      const ly = u * alt - u * u * curv * 0.38
      const lz = u * u * curv + nerv
      return [lx, ly, lz]
    }, (u, v) => {
      const base = u < 0.45 ? mistCor(COR_CAPIM_BASE, COR_CAPIM_MEIO, u / 0.45) : mistCor(COR_CAPIM_MEIO, COR_CAPIM_PONTA, (u - 0.45) / 0.55)
      return abs(v - 0.5) < 0.14 ? mistCor(base, COR_NERVURA, 0.6) : base
    }, { inverter: false })
  }
  const geoCapim = bCapim.construirGeo(T)

  return function criarCapim() {
    const grupo = new T.Group()
    grupo.name = 'peca-capim'
    const mesh = malhaPeca(T, geoCapim, m7.folha, 'capim-tufo')
    grupo.add(mesh)

    function atualizar(t = 0) {
      mesh.rotation.z = sin(t * 1.65) * 0.035
      mesh.rotation.x = cos(t * 1.25) * 0.025
    }

    atualizar(0)
    return { grupo, atualizar }
  }
}
