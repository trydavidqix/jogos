// Peças da festa de encerramento no Porto das Velas (Final — O Segredo das Oito Ilhas):
// - banca(v): 3 barraquinhas de feira (0 peixe, 1 fruta, 2 biscoitos)
// - mesaFesta(): mesa comprida com comida e 8 bancos de tamanhos muito diferentes
// - bandeirolas(comprimento): corda com bandeirinhas e lampadazinhas em curva de (0,0,0) a (comprimento,0,0)
// - barquinho(v): barco pequeno pintado com lanterna
// - caixotes(v): barris, redes e cestos
// - lanternaPapel(): para InstancedMesh ({ geometrias, materiais, atualizar }, 2 geos, 144 tris <= 200, 0,5 m)
import {
  BancoF, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  malhaPeca,
} from './baseF.js'

const { sin, cos, max, min, PI } = Math

const MAD_A = hexLin(0x8c5e38)
const MAD_B = hexLin(0x664224)
const MAD_CL = hexLin(0xb88856)
const CORDA = hexLin(0xbca06e)
const CORAL = hexLin(0xc84e3c)
const AZUL = hexLin(0x3a6f94)
const VERDE = hexLin(0x4b7e42)
const CREME = hexLin(0xf2e4c4)
const OURO = hexLin(0xe8b244)
const PEIXE_AZ = hexLin(0x6a9ab8)
const FRUTA_V = hexLin(0xd44634)
const FRUTA_L = hexLin(0xe89234)
const BISC_A = hexLin(0xdca052)
const FERRO = hexLin(0x3a3c42)
const PAPEL_QUENTE = hexLin(0xffdca0)
const PAPEL_BORDA = hexLin(0xe89846)

/** 1) banca(v): 3 barraquinhas de feira (~2,8 x 2,6 x 1,6 m) — 0 peixe, 1 fruta, 2 biscoitos. */
export function prepararBanca(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(v) {
    if (cache[v]) return cache[v]
    const bMad = new BancoF(), bPano = new BancoF(), bMerc = new BancoF()
    const corToldo = v === 0 ? AZUL : (v === 1 ? CORAL : OURO)

    // Balcão de tábuas irregulares + 4 postes tortinhos
    addCaixaBoleada(bMad, quadroEm(q0, 0, 0.48, 0), 2.52, 0.88, 1.12, 0.06, MAD_B)
    addCaixaBoleada(bMad, quadroEm(q0, 0, 0.96, 0.04), 2.72, 0.12, 1.32, 0.04, MAD_A)
    for (const [px, pz, h] of [[-1.22, -0.52, 2.52], [1.22, -0.52, 2.54], [-1.22, 0.52, 2.26], [1.22, 0.52, 2.28]]) {
      addTuboArcoCor(bMad, q0, [[px, 0, pz], [px + sin(px) * 0.03, h, pz]], [0.08, 0.065], 7, () => MAD_B)
    }
    // Toldo de pano listrado em curva macia
    addSuperficieArco(bPano, q0, 10, 6, (u, fv) => [
      (u - 0.5) * 2.86,
      2.56 - fv * 0.36 + sin(fv * PI) * 0.10,
      -0.68 + fv * 1.48,
    ], (u) => (Math.floor(u * 7) % 2 === 0 ? corToldo : CREME), { inverter: false })

    // Mercadoria própria de cada banca sobre o balcão (y = 1,02 m)
    for (let c = 0; c < 3; c++) {
      const cx = -0.78 + c * 0.78
      addCaixaBoleada(bMad, quadroEm(q0, cx, 1.12, 0.04, 0, 0.14, 0), 0.64, 0.18, 0.56, 0.03, MAD_CL)
      if (v === 0) {
        // Peixes prateados nas caixas
        for (let p = 0; p < 3; p++) {
          addTuboArcoCor(bMerc, quadroEm(q0, cx - 0.16 + p * 0.16, 1.24, 0.04, 0.25 * p),
            [[0, 0, -0.18], [0, 0.02, 0], [0, 0, 0.18]], [0.02, 0.055, 0.015], 6, () => PEIXE_AZ)
        }
      } else if (v === 1) {
        // Frutas coloridas empilhadas
        for (let f = 0; f < 4; f++) {
          const a = (f / 4) * PI * 2
          const corF = f % 3 === 0 ? FRUTA_V : (f % 3 === 1 ? FRUTA_L : VERDE)
          addEsferaArcoCor(bMerc, quadroEm(q0, cx + cos(a) * 0.13, 1.24 + (f === 0 ? 0.06 : 0), 0.04 + sin(a) * 0.12),
            0.095, 0.09, 0.095, () => corF, 7, 5)
        }
      } else {
        // Pilhas de biscoitos dourados em bandejas!
        for (let k = 0; k < 4; k++) {
          const bx = cx - 0.14 + (k % 2) * 0.28, bz = -0.06 + Math.floor(k / 2) * 0.20
          addEsferaArcoCor(bMerc, quadroEm(q0, bx, 1.22, bz), 0.10, 0.035, 0.10, () => BISC_A, 8, 4)
          addEsferaArcoCor(bMerc, quadroEm(q0, bx + 0.02, 1.27, bz), 0.09, 0.032, 0.09, () => OURO, 8, 4)
        }
      }
    }

    cache[v] = { geoMad: bMad.construirGeo(T), geoPano: bPano.construirGeo(T), geoMerc: bMerc.construirGeo(T) }
    return cache[v]
  }

  return function criarBanca(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `final-banca-${idx}`
    grupo.add(malhaPeca(T, g.geoMad, mF.madeira, 'banca-mad'))
    grupo.add(malhaPeca(T, g.geoPano, mF.pano, 'banca-toldo'))
    grupo.add(malhaPeca(T, g.geoMerc, mF.fosco, 'banca-merc'))
    return { grupo, atualizar() {} }
  }
}

/** 2) mesaFesta(): mesa comprida (~5,4 x 0,82 x 1,45 m) com comida e 8 bancos de tamanhos bem diferentes. */
export function prepararMesaFesta(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const bMad = new BancoF(), bCom = new BancoF(), bVel = new BancoF()

  // Tampo comprido de tábuas + 3 cavaletes robustos (topo y = 0,80 m)
  addCaixaBoleada(bMad, quadroEm(q0, 0, 0.76, 0), 5.35, 0.10, 1.38, 0.035, MAD_A)
  for (const sx of [-2.15, 0, 2.15]) {
    addCaixaBoleada(bMad, quadroEm(q0, sx, 0.36, 0), 0.18, 0.72, 1.12, 0.03, MAD_B)
  }
  addCaixaBoleada(bMad, quadroEm(q0, 0, 0.24, 0), 4.5, 0.12, 0.16, 0.025, MAD_B)

  // Travessas de comida, tigelas de fruta, biscoitos e velinhas quentes sobre a mesa!
  for (let i = 0; i < 5; i++) {
    const px = -1.85 + i * 0.92
    addEsferaArcoCor(bCom, quadroEm(q0, px, 0.85, (i % 2 ? 0.16 : -0.14)), 0.28, 0.07, 0.24, () => CREME, 9, 4)
    addEsferaArcoCor(bCom, quadroEm(q0, px, 0.92, (i % 2 ? 0.16 : -0.14)), 0.18, 0.08, 0.16, () => (i % 2 ? FRUTA_L : BISC_A), 8, 5)
  }
  for (const vx of [-1.35, 0, 1.35]) {
    addTuboArcoCor(bCom, q0, [[vx, 0.81, 0], [vx, 0.98, 0]], 0.04, 7, () => CREME)
    addEsferaArcoCor(bVel, quadroEm(q0, vx, 1.03, 0), 0.035, 0.055, 0.035, () => OURO, 6, 4)
  }

  // 8 BANCOS DE TAMANHOS MUITO DIFERENTES (de banquinho baixo 0,32 m para criança/raposa até banco alto 0,62 m!)
  const bancos = [
    [-2.05, 1.18, 0.62, 0.32, 0.42, MAD_CL], // 1: banquinho miúdo
    [-0.75, 1.24, 1.28, 0.48, 0.46, MAD_A],  // 2: banco médio
    [0.85, 1.20, 0.54, 0.62, 0.44, MAD_B],   // 3: banco bem alto
    [2.05, 1.22, 0.96, 0.42, 0.48, MAD_A],   // 4: banco largo
    [-1.95, -1.22, 1.38, 0.54, 0.50, MAD_B], // 5: banco comprido alto
    [-0.45, -1.16, 0.48, 0.34, 0.40, MAD_CL],// 6: tamborete pequeno
    [0.72, -1.24, 1.05, 0.46, 0.46, MAD_A],  // 7: banco clássico
    [2.02, -1.18, 0.72, 0.58, 0.46, MAD_B],  // 8: banco alto estreito
  ]
  for (let i = 0; i < bancos.length; i++) {
    const [bx, bz, bw, bh, bd, cor] = bancos[i]
    addCaixaBoleada(bMad, quadroEm(q0, bx, bh - 0.04, bz, sin(i * 2.1) * 0.08), bw, 0.08, bd, 0.025, cor)
    for (const lx of [-bw * 0.36, bw * 0.36]) {
      addTuboArcoCor(bMad, q0, [[bx + lx, 0, bz], [bx + lx, bh - 0.05, bz]], 0.055, 6, () => MAD_B)
    }
  }

  const geoMad = bMad.construirGeo(T)
  const geoCom = bCom.construirGeo(T)
  const geoVel = bVel.construirGeo(T)

  return function criarMesaFesta() {
    const grupo = new T.Group()
    grupo.name = 'final-mesa-festa'
    grupo.add(malhaPeca(T, geoMad, mF.madeira, 'mesa-festa-mad'))
    grupo.add(malhaPeca(T, geoCom, mF.fosco, 'mesa-festa-comida'))
    grupo.add(malhaPeca(T, geoVel, mF.luz, 'mesa-festa-velas', false))
    return { grupo, atualizar() {} }
  }
}

/** 3) bandeirolas(comprimento): corda com bandeirinhas e lampadazinhas em curva de (0,0,0) a (comprimento,0,0). */
export function prepararBandeirolas(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = new Map()
  const CORES_B = [CORAL, AZUL, OURO, CREME, VERDE]

  function montar(comp) {
    const chave = Math.round(comp * 2) / 2
    if (cache.has(chave)) return cache.get(chave)
    const L = max(1.5, chave)
    const flecha = min(1.45, L * 0.11)
    const nSeg = max(8, Math.round(L * 2))

    const bCorda = new BancoF(), bPano = new BancoF(), bLamp = new BancoF()
    const pts = []
    for (let i = 0; i <= nSeg; i++) {
      const u = i / nSeg
      const x = u * L
      const y = -sin(u * PI) * flecha
      pts.push([x, y, 0])
      if (i > 0 && i < nSeg) {
        if (i % 2 === 1) {
          const c = CORES_B[i % CORES_B.length]
          addSuperficieArco(bPano, q0, 2, 2, (fu, fv) => [
            x + (fu - 0.5) * 0.30 * (1 - fv), y - fv * 0.36, sin(fv * PI) * 0.03,
          ], () => c, { inverter: false })
        } else {
          addEsferaArcoCor(bLamp, quadroEm(q0, x, y - 0.075, 0), 0.055, 0.068, 0.055, () => OURO, 6, 4)
        }
      }
    }
    addTuboArcoCor(bCorda, q0, pts, 0.016, 5, () => CORDA)
    const res = { geoCorda: bCorda.construirGeo(T), geoPano: bPano.construirGeo(T), geoLamp: bLamp.construirGeo(T) }
    cache.set(chave, res)
    return res
  }

  return function criarBandeirolas(comprimento = 8) {
    const comp = Number.isFinite(comprimento) && comprimento > 0.5 ? comprimento : 8
    const g = montar(comp)
    const grupo = new T.Group()
    grupo.name = 'final-bandeirolas'
    const varal = new T.Group()
    varal.add(malhaPeca(T, g.geoCorda, mF.corda, 'band-corda', false))
    varal.add(malhaPeca(T, g.geoPano, mF.pano, 'band-pano', false))
    varal.add(malhaPeca(T, g.geoLamp, mF.luz, 'band-lamp', false))
    grupo.add(varal)

    return {
      grupo,
      atualizar(t = 0) {
        const tt = Number.isFinite(t) ? t : 0
        varal.rotation.x = sin(tt * 1.65) * 0.055
      },
    }
  }
}

/** 4) barquinho(v): barco pequeno pintado (~3,4 x 1,3 x 1,45 m) com lanterna acesa na proa. */
export function prepararBarquinho(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]
  const CORES_CASCO = [AZUL, CORAL, VERDE]

  function montar(v) {
    if (cache[v]) return cache[v]
    const bCasco = new BancoF(), bLuz = new BancoF()
    const corC = CORES_CASCO[v]
    addTuboArcoCor(bCasco, q0, [
      [0, 0.42, -1.55], [0, 0.34, -0.65], [0, 0.34, 0.65], [0, 0.56, 1.68],
    ], [0.46, 0.68, 0.64, 0.10], 10, (_t, g) => (sin(g) > 0.15 ? CREME : corC))
    for (const bz of [-0.65, 0.25]) {
      addCaixaBoleada(bCasco, quadroEm(q0, 0, 0.54, bz), 1.12, 0.07, 0.28, 0.02, MAD_A)
    }
    // Haste da lanterna na proa (+z) + remos apoiados
    addTuboArcoCor(bCasco, q0, [[0, 0.56, 1.52], [0, 1.28, 1.62]], 0.032, 6, () => MAD_B)
    addEsferaArcoCor(bLuz, quadroEm(q0, 0, 1.16, 1.66), 0.10, 0.13, 0.10, () => OURO, 7, 5)
    addTuboArcoCor(bCasco, quadroEm(q0, 0.38, 0.62, -0.15, 0.12), [[0, 0, -1.0], [0, 0, 1.0]], 0.028, 5, () => MAD_CL)
    cache[v] = { geoCasco: bCasco.construirGeo(T), geoLuz: bLuz.construirGeo(T) }
    return cache[v]
  }

  return function criarBarquinho(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `final-barquinho-${idx}`
    const casco = new T.Group()
    casco.add(malhaPeca(T, g.geoCasco, mF.fosco, 'barquinho-casco'))
    casco.add(malhaPeca(T, g.geoLuz, mF.luz, 'barquinho-lanterna', false))
    grupo.add(casco)

    return {
      grupo,
      atualizar(t = 0) {
        const tt = Number.isFinite(t) ? t : 0
        casco.position.y = sin(tt * 1.5 + idx * 1.4) * 0.06
        casco.rotation.z = sin(tt * 1.2 + idx) * 0.055
        casco.rotation.x = cos(tt * 1.0 + idx) * 0.03
      },
    }
  }
}

/** 5) caixotes(v): grupos de barris, redes e cestos de porto (~1,8 x 1,1 x 1,6 m, 3 variações). */
export function prepararCaixotes(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]

  function montar(v) {
    if (cache[v]) return cache[v]
    const bMad = new BancoF(), bCorda = new BancoF()
    // Barril abaulado com aros de ferro
    addTuboArcoCor(bMad, quadroEm(q0, -0.45, 0, -0.22), [[0, 0, 0], [0, 0.42, 0], [0, 0.84, 0]],
      [0.29, 0.35, 0.28], 10, (t) => (Math.abs(t - 0.22) < 0.08 || Math.abs(t - 0.78) < 0.08 ? FERRO : MAD_B))
    // Caixote chanfrado ao lado
    addCaixaBoleada(bMad, quadroEm(q0, 0.42, 0.34, 0.16, 0.22 * (v - 1)), 0.78, 0.68, 0.68, 0.05, MAD_A)
    // Cesto trançado + rede dobrada por cima
    addTuboArcoCor(bCorda, quadroEm(q0, -0.10, 0, 0.48), [[0, 0, 0], [0, 0.42, 0]], [0.24, 0.30], 9, () => CORDA)
    if (v !== 1) {
      addEsferaArcoCor(bCorda, quadroEm(q0, 0.42, 0.74, 0.16), 0.36, 0.16, 0.32, () => CORDA, 8, 5)
    } else {
      addCaixaBoleada(bMad, quadroEm(q0, 0.38, 0.92, 0.12, 0.4), 0.56, 0.48, 0.52, 0.04, MAD_CL)
    }
    cache[v] = { geoMad: bMad.construirGeo(T), geoCorda: bCorda.construirGeo(T) }
    return cache[v]
  }

  return function criarCaixotes(v = 0) {
    const idx = ((Math.round(Number(v) || 0) % 3) + 3) % 3
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `final-caixotes-${idx}`
    grupo.add(malhaPeca(T, g.geoMad, mF.madeira, 'caixotes-mad'))
    grupo.add(malhaPeca(T, g.geoCorda, mF.corda, 'caixotes-rede'))
    return { grupo, atualizar() {} }
  }
}

/** 6) lanternaPapel(): para InstancedMesh ({ geometrias, materiais, atualizar }, 2 geos, 144 tris <= 200, 0,5 m). */
export function prepararLanternaPapel(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const uTempo = { value: 0 }

  const aplicarBalanco = (mat, chave) => {
    mat.customProgramCacheKey = () => `lanterna-papel-final-${chave}`
    mat.userData.uTempo = uTempo
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTempo = uTempo
      s.vertexShader = s.vertexShader
        .replace('void main() {', 'attribute float aFase;\nuniform float uTempo;\nvoid main() {')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { float f = uTempo * 1.45 + aFase * 6.28318;
            float ang = sin(f) * 0.09;
            float dy = (0.50 - transformed.y);
            transformed.x += sin(ang) * dy;
            transformed.y += sin(f * 0.7) * 0.03; }`)
    }
    return mat
  }

  // Corpo de papel quente com luz por dentro (8x5 = 80 tris)
  const bPapel = new BancoF()
  addEsferaArcoCor(bPapel, quadroEm(q0, 0, 0.26, 0), 0.16, 0.22, 0.16,
    (_u, v) => mistCor(PAPEL_BORDA, PAPEL_QUENTE, sin(v * PI)), 8, 5)
  const geoPapel = bPapel.construirGeo(T)

  // Aros superior/inferior + borla (24 + 24 + 16 = 64 tris -> total = 144 tris <= 200!)
  const bAro = new BancoF()
  addTuboArcoCor(bAro, q0, [[0, 0.45, 0], [0, 0.50, 0]], 0.082, 6, () => MAD_B)
  addTuboArcoCor(bAro, q0, [[0, 0.02, 0], [0, 0.06, 0]], 0.075, 6, () => MAD_B)
  addTuboArcoCor(bAro, q0, [[0, 0.02, 0], [0, -0.08, 0]], [0.022, 0.008], 4, () => CORAL)
  const geoAro = bAro.construirGeo(T)

  const matPapel = aplicarBalanco(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.72,
    emissive: 0xffb24c, emissiveIntensity: 1.05 * mF.brilho,
  }), 'papel')
  const matAro = aplicarBalanco(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.85,
  }), 'aro')

  const pacote = {
    geometrias: [geoPapel, geoAro],
    materiais: [matPapel, matAro],
    atualizar(t = 0) { uTempo.value = Number.isFinite(t) ? t : 0 },
  }

  return function criarLanternaPapel() {
    return pacote
  }
}
