// Árvores escaláveis com galhos andáveis e 10 marcos da floresta para "Olhos de bicho"
// (O Segredo das Oito Ilhas):
// 1) criarArvores(T, plano): troncos com casca funda, raízes e musgo; galhos com o topo EXATAMENTE
//    no segmento recto de a até b mais r (para a física andar sem tropeçar), nós/casca/raminhos
//    com folhas só nos lados e por baixo; copas de outono acima de 9 m que passam de verde a ruivo
//    e dourado com estado.outono (0..1). Apenas 3 chamadas (<< 14).
// 2) criarMarcos(T, lista): 10 marcos bem distintos (0,5..1,4 m) + montinho de terra a +0,75 m
//    que muda com estado.montes[i] (0 liso, 1 remexido) e tapete de folhas com estado.folhas (0..1).
import {
  BancoOlhos, criarRng, hexLin, mistCor, lim, mistura, suave, fbm2,
  texFolhaCopa, criarMatOrganico, malha, criarColetor,
} from './base.js'

const { sin, cos, abs, max, min, hypot, PI } = Math

const COR_CASCA_E = hexLin(0x3a2a1e)
const COR_CASCA_M = hexLin(0x5c432e)
const COR_CASCA_C = hexLin(0x7c5d40)
const COR_FOLHA_A = hexLin(0x3a6a2a)
const COR_FOLHA_B = hexLin(0x6e9e3e)
const COR_TERRA_A = hexLin(0x523926)
const COR_TERRA_B = hexLin(0x765438)
const COR_TERRA_REM = hexLin(0x3a2416)
const COR_OUT_A = hexLin(0xb84a22)
const COR_OUT_B = hexLin(0xe29a32)

/** Cria material de folhagem de árvore que transita suavemente de verde a ruivo/dourado com uOutono. */
function criarMatFolhaOutono(T, tex, uOutono, uTempo) {
  const mat = new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    ...(tex ? { map: tex } : {}),
    alphaTest: 0.36,
    side: T.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
  })
  mat.customProgramCacheKey = () => 'olhos-arvore-outono-v1'
  mat.onBeforeCompile = (s) => {
    s.uniforms.uOutono = uOutono
    s.uniforms.uTempo = uTempo
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'uniform float uTempo;\nvarying vec3 vAfPos;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vAfPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float brisa = sin(uTempo * 1.35 + vAfPos.x * 0.45 + vAfPos.z * 0.38) * 0.06;
        transformed.x += brisa * uv.y;
        transformed.z += cos(uTempo * 1.15 + vAfPos.z * 0.5) * 0.045 * uv.y;`)
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform float uOutono;\nvarying vec3 vAfPos;\nvoid main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float varC = sin(vAfPos.x * 0.65 + vAfPos.z * 0.55 + vAfPos.y * 0.35) * 0.5 + 0.5;
          vec3 ruivo = vec3(0.76, 0.24, 0.08);
          vec3 ouro = vec3(0.82, 0.46, 0.09);
          vec3 corOut = mix(ruivo, ouro, varC);
          float tom = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
          diffuseColor.rgb = mix(diffuseColor.rgb, corOut * (0.65 + tom * 0.9), clamp(uOutono, 0.0, 1.0)); }`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_Copa(const in IncidentLight l, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial mt, inout ReflectedLight rl) {
          RE_Direct_Physical(l, gp, gn, gv, gc, mt, rl);
          float a = clamp(dot(0.0 - gn, l.direction) * 0.72 + 0.28, 0.0, 1.0);
          float vd = clamp(dot(0.0 - gv, l.direction), 0.0, 1.0);
          rl.directDiffuse += l.color * mt.diffuseColor * vec3(1.22, 1.08, 0.48) * RECIPROCAL_PI * (a * 0.8 + vd * vd * vd * 1.1) * 0.9;
        }
        #undef RE_Direct
        #define RE_Direct RE_Copa`)
  }
  return mat
}

/** 1) Árvores escaláveis com troncos fundos, galhos com topo exato a->b + r e copas de outono (3 chamadas!). */
export function criarArvores(T, plano = {}) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'arvores-esquilo'
  const rng = criarRng(509)

  const troncos = Array.isArray(plano?.troncos) ? plano.troncos : []
  const galhos = Array.isArray(plano?.galhos) ? plano.galhos : []

  const bCasca = new BancoOlhos()
  const bFolhas = new BancoOlhos()

  // === 1. TRONCOS COM CASCA FUNDA, RAÍZES E COPAS ACIMA DE 9 m ===
  for (let ti = 0; ti < troncos.length; ti++) {
    const tr = troncos[ti] || {}
    const tx = Number.isFinite(tr.x) ? tr.x : 0
    const tz = Number.isFinite(tr.z) ? tr.z : 0
    const r0 = Number.isFinite(tr.r) && tr.r > 0 ? tr.r : 1.0
    const alto = Number.isFinite(tr.alto) && tr.alto > 0 ? tr.alto : 14

    const lados = 48, aneis = 26
    const nr = 5 + (ti % 3)
    const fase = rng() * 6.28
    bCasca.addSuperficie(lados, aneis, (u, v) => {
      const a = u * PI * 2
      const y = -0.35 + v * (alto + 0.35)
      const raiz = Math.pow(max(0.0001, max(0, cos(a * nr + fase))), 1.5) * Math.exp(-max(0, y) / max(0.5, r0 * 1.1))
      const sulco = 0.065 * sin(a * 11 + fase + sin(y * 0.45) * 0.8) + 0.04 * fbm2(cos(a) * 2.2 + ti, sin(a) * 2.2 + y * 0.6)
      const rf = r0 * (1 - v * 0.28) * (1 + sulco) + r0 * raiz * 0.58
      return [tx + cos(a) * rf, y, tz - sin(a) * rf]
    }, (u, v) => {
      const sulco = sin(u * PI * 22 + v * 6) * 0.5 + 0.5
      return mistCor(COR_CASCA_E, COR_CASCA_C, lim(0.2 + v * 0.4 + sulco * 0.35))
    }, { inverter: true })

    // 5 raízes tabulares saindo da base para o chão y = 0
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * PI * 2 + fase
      const ca = cos(a), sa = sin(a)
      bCasca.addTubo([
        [tx + ca * r0 * 0.45, r0 * 1.05, tz + sa * r0 * 0.45],
        [tx + ca * r0 * 0.92, r0 * 0.52, tz + sa * r0 * 0.92],
        [tx + ca * r0 * 1.32, r0 * 0.14, tz + sa * r0 * 1.32],
        [tx + ca * r0 * 1.85, -0.10, tz + sa * r0 * 1.85],
      ], [r0 * 0.36, r0 * 0.30, r0 * 0.19, r0 * 0.07], 14, (t) => mistCor(COR_CASCA_M, COR_CASCA_E, t), { rug: 0.05, seed: ti * 7 + k })
    }

    // Copas frondosas de outono SEMPRE por cima de y = 9 m!
    const yCopaIni = max(9.4, alto * 0.68)
    const yCopaFim = max(yCopaIni + 3.2, alto + 2.6)
    const nCartoes = 64
    for (let c = 0; c < nCartoes; c++) {
      const f = c / nCartoes
      const a = c * 2.399 + ti * 1.7
      const hC = mistura(yCopaIni, yCopaFim, f)
      const distC = r0 * 0.85 + (1 - abs(f - 0.45)) * (2.6 + r0 * 1.4) * (0.65 + rng() * 0.55)
      const tam = (2.1 + rng() * 1.6) * (0.8 + r0 * 0.25)
      bFolhas.addCartao(
        tx + cos(a) * distC, hC, tz + sin(a) * distC,
        tam, tam * 0.92,
        -0.45 + (rng() - 0.5) * 0.7, a + PI * 0.5, (rng() - 0.5) * 0.5,
        COR_FOLHA_A, COR_FOLHA_B, 0.28, 2,
      )
    }
  }

  // === 2. GALHOS ANDÁVEIS (TOPO EXATAMENTE NO SEGMENTO a->b + r; NÓS E RAMINHOS SÓ NOS LADOS/BAIXO!) ===
  for (let gi = 0; gi < galhos.length; gi++) {
    const g = galhos[gi] || {}
    const a = Array.isArray(g.a) ? g.a : [0, 3, 0]
    const b = Array.isArray(g.b) ? g.b : [4, 3, 0]
    const r = Number.isFinite(g.r) && g.r > 0 ? g.r : 0.35

    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const comp = hypot(dx, dy, dz) || 1
    const hLen = hypot(dx, dz)
    // Vetor lateral horizontal estritamente perpendicular em XZ; vetor vertical estrito = (0, 1, 0)!
    // Assim, em ang = PI/2 (topo), o vértice fica EXATAMENTE em lerp(a, b, t) + (0, r, 0)!
    const sx = hLen > 1e-4 ? -dz / hLen : 1
    const sz = hLen > 1e-4 ? dx / hLen : 0

    const segL = max(6, Math.round(comp * 2.4))
    const lados = 14
    const seedG = gi * 13.7 + 1.3

    bCasca.addSuperficie(lados, segL, (u, v) => {
      const ang = u * PI * 2 // PI/2 = topo (+Y), 3PI/2 = baixo (-Y)
      const ca = cos(ang), sa = sin(ang)
      const px = a[0] + dx * v
      const py = a[1] + dy * v
      const pz = a[2] + dz * v
      // Rugosidade e nós ZERAM no topo andável (sa >= 0.55) para a física assentar exatamente em y + r!
      const pesoRug = 1 - suave(0.20, 0.62, sa)
      const sulco = 0.08 * sin(ang * 9 + v * comp * 2.2 + seedG) + 0.06 * fbm2(ang * 2 + seedG, v * comp * 0.9)
      const noh = 0.14 * max(0, sin(v * comp * 1.4 + seedG)) * max(0, -sa + 0.2)
      const rf = r * (1 + (sulco + noh) * pesoRug)
      return [px + sx * ca * rf, py + sa * rf, pz + sz * ca * rf]
    }, (u, v) => {
      const ang = u * PI * 2
      const topo = lim(sin(ang) * 0.5 + 0.5)
      return mistCor(COR_CASCA_E, COR_CASCA_C, lim(0.2 + topo * 0.55 + sin(v * 12 + gi) * 0.12))
    }, { inverter: false })

    // Tampas arredondadas nas extremidades do galho
    for (const pt of [a, b]) {
      bCasca.addElipsoide(pt[0], pt[1], pt[2], r * 0.96, r * 0.96, r * 0.96, () => COR_CASCA_M, { segU: 8, segV: 6 })
    }

    // Raminhos com folhas saindo APENAS dos lados e por baixo do galho (NUNCA tapando o topo!)
    const nRamos = max(2, Math.floor(comp * 1.1))
    for (let k = 0; k < nRamos; k++) {
      const v = 0.14 + ((k + 0.4) / nRamos) * 0.72
      const lado = k % 2 === 0 ? 1 : -1
      const bx = a[0] + dx * v + sx * lado * r * 0.92
      const by = a[1] + dy * v - r * 0.18 // nasce ligeiramente abaixo da linha média!
      const bz = a[2] + dz * v + sz * lado * r * 0.92
      const compR = 0.45 + rng() * 0.55
      const ex = bx + sx * lado * compR
      const ey = by - 0.16 - rng() * 0.24 // cai suavemente para baixo, deixando o topo livre!
      const ez = bz + sz * lado * compR
      bCasca.addTubo([[bx, by, bz], [(bx + ex) * 0.5, (by + ey) * 0.5 - 0.04, (bz + ez) * 0.5], [ex, ey, ez]],
        [r * 0.16, r * 0.10, 0.025], 5, () => COR_CASCA_M)
      // 2 cartões de folha na ponta lateral/inferior do raminho
      const yawR = Math.atan2(sx * lado, sz * lado)
      bFolhas.addCartao(ex, ey - 0.06, ez, 0.55 + rng() * 0.28, 0.52 + rng() * 0.24,
        -0.55, yawR, lado * 0.35, COR_FOLHA_A, COR_FOLHA_B, 0.25, 2)
    }
  }

  const tFolha = col.t(texFolhaCopa(T, 53))
  const uOutono = { value: 0 }
  const uTempo = { value: 0 }
  const matCasca = col.m(criarMatOrganico(T, { roughness: 0.90, ruido: 0.28, escalaR: 2.8, musgo: 0.62, chave: 'arv-casca' }))
  const matFolha = col.m(criarMatFolhaOutono(T, tFolha, uOutono, uTempo))

  if (bCasca.idx.length > 0) grupo.add(malha(T, col.g(bCasca.construirGeo(T)), matCasca, 'arvores-casca'))
  if (bFolhas.idx.length > 0) grupo.add(malha(T, col.g(bFolhas.construirGeo(T)), matFolha, 'arvores-folhas', false))

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    uTempo.value = Number.isFinite(t) ? t : 0
    uOutono.value = lim(Number.isFinite(estado?.outono) ? estado.outono : 0)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar: () => col.desligar() }
}

// === 10 MARCOS RECONHECÍVEIS DA FLORESTA (0,5 a 1,4 m) + MONTINHO A +0,75 m ===
const MAPA_MARCO = {
  cogumelo: 0, arco: 1, toco: 2, ninho: 3, seixos: 4,
  feto: 5, regador: 6, osso: 7, raiz: 8, lanterna: 9,
}

function resolverTipoMarco(tipo) {
  if (typeof tipo === 'number' && Number.isFinite(tipo)) return ((Math.round(tipo) % 10) + 10) % 10
  const s = String(tipo || '').toLowerCase()
  for (const [k, v] of Object.entries(MAPA_MARCO)) {
    if (s.includes(k)) return v
  }
  return 0
}

/** Constrói geometria única (cor por vértice) de cada um dos 10 marcos (base em y = 0, 0,5..1,4 m). */
function geoMarcoTipo(T, idx) {
  const b = new BancoOlhos()
  const rng = criarRng(600 + idx * 17)

  if (idx === 0) {
    // 0 — Cogumelo vermelho gigante (~1,02 m) com pintas creme e cogumelinho
    const cCreme = hexLin(0xf0e4c8), cVerm = hexLin(0xc82c22), cVermE = hexLin(0x881a14)
    b.addTubo([[0, 0, 0], [0.05, 0.36, 0.02], [0, 0.72, 0]], [0.18, 0.14, 0.12], 12, (t) => mistCor(hexLin(0xc8b490), cCreme, t))
    b.addElipsoide(0, 0.76, 0, 0.48, 0.28, 0.46, (_u, v) => mistCor(cVerm, cVermE, v * 0.55), { segU: 32, segV: 18 })
    b.addElipsoide(0, 0.62, 0, 0.40, 0.08, 0.39, () => cCreme, { segU: 14, segV: 6 })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + 0.3
      const r = 0.20 + (i % 2) * 0.17, qx = cos(a) * r, qz = sin(a) * r
      b.addElipsoide(qx, 0.76 + 0.28 * Math.sqrt(max(0, 1 - (qx / 0.48) ** 2 - (qz / 0.46) ** 2)), qz, 0.062 + (i % 3) * 0.008, 0.024 + (i % 2) * 0.03, 0.062, () => cCreme, { segU: 14, segV: 8 })
    }
    b.addTubo([[0.32, 0, 0.16], [0.38, 0.26, 0.18]], [0.075, 0.055], 8, () => cCreme)
    b.addElipsoide(0.39, 0.30, 0.18, 0.19, 0.12, 0.18, () => cVerm, { segU: 10, segV: 6 })
  } else if (idx === 1) {
    // 1 — Pedra em arco musgosa (~1,24 m)
    const cPedB = hexLin(0x565c62), cPedT = hexLin(0x9ea29e), cMus = hexLin(0x4c7a36)
    const pts = []
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * PI
      pts.push([cos(a) * 0.62, sin(a) * 1.08 - 0.04, sin(a * 2) * 0.08])
    }
    b.addTubo(pts, [0.28, 0.25, 0.22, 0.20, 0.19, 0.21, 0.22, 0.21, 0.19, 0.20, 0.23, 0.26, 0.30], 10,
      (t, g) => mistCor(mistCor(cPedB, cPedT, sin(t * PI)), cMus, max(0, sin(g)) * 0.5), { rug: 0.18, seed: 11 })
  } else if (idx === 2) {
    // 2 — Toco velho com anéis de corte e hera verde (~0,88 m)
    const cAnel = hexLin(0xc8a472), cHera = hexLin(0x3a7a2e)
    b.addTubo([[0, -0.04, 0], [0.03, 0.42, -0.02], [0, 0.84, 0]], [0.46, 0.34, 0.32], 14,
      (t) => mistCor(COR_CASCA_E, COR_CASCA_C, t * 0.8), { rug: 0.14, seed: 22 })
    b.addElipsoide(0, 0.84, 0, 0.31, 0.035, 0.30, () => cAnel, { segU: 14, segV: 5 })
    for (let i = 0; i < 4; i++) {
      const a0 = i * 1.55
      const pts = []
      for (let k = 0; k <= 6; k++) {
        const f = k / 6, a = a0 + f * 1.4
        pts.push([cos(a) * (0.37 - f * 0.02), f * 0.82, sin(a) * (0.36 - f * 0.02)])
      }
      b.addTubo(pts, 0.022, 5, () => cHera)
      for (let k = 1; k < 6; k++) {
        b.addElipsoide(pts[k][0] * 1.08, pts[k][1], pts[k][2] * 1.08, 0.065, 0.025, 0.08, () => cHera, { segU: 6, segV: 4, rotY: a0 + k })
      }
    }
  } else if (idx === 3) {
    // 3 — Ninho caído de galhos entrelaçados com 3 ovos azul-claro (~0,62 m larg)
    const cGal = hexLin(0x6e4e30), cOvo = hexLin(0x98d4e4)
    for (let k = 0; k < 14; k++) {
      const a0 = (k / 14) * PI * 2
      const pts = []
      for (let s = 0; s <= 6; s++) {
        const a = a0 + s * 0.45
        const r = 0.24 + (k % 3) * 0.045
        pts.push([cos(a) * r, 0.06 + (k % 4) * 0.055 + sin(s) * 0.02, sin(a) * r])
      }
      b.addTubo(pts, 0.026, 5, () => mistCor(COR_CASCA_E, cGal, rng()))
    }
    b.addElipsoide(0, 0.09, 0, 0.26, 0.08, 0.26, () => COR_CASCA_E, { segU: 12, segV: 6 })
    for (const [ox, oz] of [[-0.08, 0.04], [0.09, 0.03], [0.0, -0.08]]) {
      b.addElipsoide(ox, 0.19, oz, 0.068, 0.092, 0.068, () => cOvo, { segU: 10, segV: 7, rotZ: ox * 2 })
    }
  } else if (idx === 4) {
    // 4 — Três seixos lisos empilhados em equilíbrio (~0,96 m)
    const p1 = hexLin(0x7c848a), p2 = hexLin(0x9aa0a2), p3 = hexLin(0xc4bfb4)
    b.addElipsoide(0, 0.18, 0, 0.42, 0.20, 0.36, (_u, v) => mistCor(p1, p2, v), { segU: 14, segV: 9, rug: 0.08, seed: 41 })
    b.addElipsoide(0.03, 0.48, -0.02, 0.30, 0.16, 0.27, (_u, v) => mistCor(p2, p3, v), { segU: 14, segV: 9, rug: 0.07, seed: 42, rotZ: 0.08 })
    b.addElipsoide(-0.01, 0.74, 0.01, 0.20, 0.14, 0.18, (_u, v) => mistCor(p1, p3, v), { segU: 12, segV: 8, rug: 0.06, seed: 43, rotZ: -0.06 })
  } else if (idx === 5) {
    // 5 — Feto azul frondoso em roseta (~0,98 m)
    const cAzB = hexLin(0x1f4e78), cAzP = hexLin(0x5ec6e8)
    b.addElipsoide(0, 0.08, 0, 0.14, 0.10, 0.14, () => cAzB, { segU: 8, segV: 5 })
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2 + (i % 2) * 0.18
      const alt = 0.65 + (i % 3) * 0.18
      b.addPetala(cos(a) * 0.06, 0.10, sin(a) * 0.06, a, -0.68 + (i % 2) * 0.18, alt, 0.22, 0.016, 0.36, cAzB, cAzP)
    }
  } else if (idx === 6) {
    // 6 — Regador esquecido vintage verde-turquesa e cobre (~0,78 m)
    const cReg = hexLin(0x3a787e), cRegC = hexLin(0x64a4a6), cCob = hexLin(0xc88042)
    b.addTubo([[0, 0, 0], [0, 0.26, 0], [0, 0.52, 0]], [0.24, 0.23, 0.20], 14, (t) => mistCor(cReg, cRegC, t))
    // Bico longo + crivo de cobre
    b.addTubo([[0.20, 0.14, 0], [0.46, 0.36, 0], [0.64, 0.56, 0]], [0.055, 0.036, 0.028], 8, () => cRegC)
    b.addElipsoide(0.68, 0.60, 0, 0.085, 0.085, 0.055, () => cCob, { segU: 10, segV: 6, rotZ: -0.7 })
    // Alça traseira e superior em arco
    b.addTubo([[-0.20, 0.12, 0], [-0.36, 0.34, 0], [-0.22, 0.56, 0], [0.04, 0.68, 0], [0.18, 0.50, 0]],
      0.026, 7, () => cCob, { fecharIni: false, fecharFim: false })
  } else if (idx === 7) {
    // 7 — Osso de baleia (grande costela branca arqueada meio enterrada, ~1,36 m!)
    const cOssB = hexLin(0xbeb298), cOssT = hexLin(0xf0eadc)
    const pts = []
    for (let i = 0; i <= 10; i++) {
      const f = i / 10
      const a = f * PI * 0.88 - 0.1
      pts.push([cos(a) * 0.58 - 0.15, sin(a) * 1.32 - 0.06, sin(f * PI) * 0.16])
    }
    b.addTubo(pts, [0.15, 0.13, 0.12, 0.11, 0.10, 0.095, 0.09, 0.085, 0.08, 0.075, 0.065], 10,
      (t) => mistCor(cOssB, cOssT, lim(0.2 + t * 0.8)), { rug: 0.07, seed: 71 })
    // Segunda costela menor ao lado para leitura imediata
    b.addTubo([[0.32, -0.04, -0.22], [0.22, 0.56, -0.18], [-0.05, 0.92, -0.10]], [0.11, 0.09, 0.06], 8, () => cOssT)
  } else if (idx === 8) {
    // 8 — Raiz em espiral escultórica (~1,18 m)
    const pts = []
    const raios = []
    for (let i = 0; i <= 22; i++) {
      const f = i / 22
      const a = f * PI * 3.8
      const r = 0.34 * (1 - f * 0.72)
      pts.push([cos(a) * r, f * 1.15 - 0.04, sin(a) * r])
      raios.push(0.14 * (1 - f * 0.72) + 0.02)
    }
    b.addTubo(pts, raios, 9, (t) => mistCor(COR_CASCA_E, COR_CASCA_C, t), { rug: 0.12, seed: 88 })
  } else {
    // 9 — Lanterna velha pendurada num poste torto de ferro (~1,32 m)
    const cFer = hexLin(0x323438), cVid = hexLin(0xf8cf6a), cCob = hexLin(0x9a6434)
    b.addTubo([[0, -0.04, 0], [-0.04, 0.65, 0], [0.02, 1.24, 0], [0.28, 1.32, 0], [0.34, 1.18, 0]],
      [0.055, 0.042, 0.036, 0.030, 0.024], 8, () => cFer)
    b.addElipsoide(0.34, 0.96, 0, 0.14, 0.18, 0.14, () => cVid, { segU: 10, segV: 7 })
    b.addTubo([[0.34, 1.12, 0], [0.34, 1.20, 0]], [0.18, 0.04], 8, () => cCob)
    b.addElipsoide(0.34, 0.78, 0, 0.15, 0.04, 0.15, () => cFer, { segU: 10, segV: 5 })
  }

  return b.construirGeo(T)
}

/** 2) Dez marcos bem distintos com montinho de terra a +0,75 m (liso vs remexido + tapete de folhas). */
export function criarMarcos(T, lista = []) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'marcos-floresta'
  const itens = Array.isArray(lista) ? lista : []

  const matMarco = col.m(criarMatOrganico(T, { roughness: 0.78, ruido: 0.18, escalaR: 6.5, musgo: 0.25, chave: 'mar-obj' }))
  const matTerra = col.m(criarMatOrganico(T, { roughness: 0.94, ruido: 0.28, escalaR: 9.0, chave: 'mar-ter' }))
  const tFolha = col.t(texFolhaCopa(T, 61))
  const matFolhas = col.m(criarMatOrganico(T, {
    map: tFolha, alphaTest: 0.34, side: T.DoubleSide, roughness: 0.78, luzPassa: 0.45, chave: 'mar-fol',
  }))

  // Geometrias partilhadas para o montinho liso, montinho remexido (torrões + cova) e tapete de folhas!
  const bLiso = new BancoOlhos()
  bLiso.addElipsoide(0, 0.02, 0, 0.38, 0.13, 0.36, (_u, v) => mistCor(COR_TERRA_B, COR_TERRA_A, v), { segU: 14, segV: 7, rug: 0.08, seed: 3 })
  const geoLiso = col.g(bLiso.construirGeo(T))

  const bRem = new BancoOlhos()
  // Borda de terra revolvida ao redor de uma covinha central + 10 torrões soltos
  const rngR = criarRng(655)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2 + rngR() * 0.25
    const r = 0.22 + rngR() * 0.16
    const t = 0.065 + rngR() * 0.055
    bRem.addElipsoide(cos(a) * r, t * 0.65, sin(a) * r, t * 1.2, t * 0.85, t,
      () => (i % 2 ? COR_TERRA_REM : COR_TERRA_A), { segU: 16, segV: 10, rug: 0.22, seed: 10 + i })
  }
  bRem.addElipsoide(0, 0.015, 0, 0.26, 0.03, 0.25, () => COR_TERRA_REM, { segU: 10, segV: 4 })
  const geoRem = col.g(bRem.construirGeo(T))

  // Tapete de folhas caídas cobrindo APENAS o montinho (r ~ 0,48 m em torno de z = +0,75 m!)
  const bTap = new BancoOlhos()
  const rngF = criarRng(677)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2 + rngF() * 0.4
    const r = rngF() * 0.34
    const y = 0.04 + (1 - r / 0.36) * 0.11 + rngF() * 0.02
    bTap.addCartao(cos(a) * r, y, sin(a) * r, 0.28 + rngF() * 0.14, 0.26 + rngF() * 0.12,
      -PI * 0.5 + (rngF() - 0.5) * 0.35, rngF() * PI * 2, 0,
      i % 2 ? COR_OUT_A : COR_OUT_B, COR_OUT_B, 0.16, 2)
  }
  const geoTapete = col.g(bTap.construirGeo(T))

  const cacheMarco = new Array(10).fill(null)
  const entradas = []

  for (let i = 0; i < itens.length; i++) {
    const it = itens[i] || {}
    const tp = resolverTipoMarco(it.tipo)
    if (!cacheMarco[tp]) cacheMarco[tp] = col.g(geoMarcoTipo(T, tp))

    const pivo = new T.Group()
    pivo.name = `marco-${i}-t${tp}`
    pivo.position.set(Number.isFinite(it.x) ? it.x : 0, 0, Number.isFinite(it.z) ? it.z : 0)
    pivo.rotation.y = Number.isFinite(it.rumo) ? it.rumo : 0

    pivo.add(malha(T, cacheMarco[tp], matMarco, `marco-obj-${i}`))

    // Montinho exatamente à frente (+z local = 0,75 m)
    const montePivo = new T.Group()
    montePivo.position.set(0, 0, 0.75)
    const mLiso = malha(T, geoLiso, matTerra, `monte-liso-${i}`)
    const mRem = malha(T, geoRem, matTerra, `monte-rem-${i}`)
    mRem.visible = false
    const mTap = malha(T, geoTapete, matFolhas, `monte-folhas-${i}`, false)
    mTap.visible = false
    montePivo.add(mLiso, mRem, mTap)
    pivo.add(montePivo)

    grupo.add(pivo)
    entradas.push({ mLiso, mRem, mTap })
  }

  function atualizar(_t = 0, _dt = 0, estado = undefined) {
    const montes = Array.isArray(estado?.montes) ? estado.montes : null
    const folhas = lim(Number.isFinite(estado?.folhas) ? estado.folhas : 0)
    for (let i = 0; i < entradas.length; i++) {
      const { mLiso, mRem, mTap } = entradas[i]
      const rem = montes ? lim(Number.isFinite(montes[i]) ? montes[i] : 0) : 0
      mLiso.visible = rem < 0.92
      mLiso.scale.set(1, max(0.05, 1 - rem * 0.85), 1)
      mRem.visible = rem > 0.08
      if (mRem.visible) {
        const s = 0.25 + rem * 0.75
        mRem.scale.set(1, s, 1)
      }
      mTap.visible = folhas > 0.03
      if (mTap.visible) {
        const sf = 0.35 + folhas * 0.75
        mTap.scale.set(sf, 0.25 + folhas * 0.75, sf)
      }
    }
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar: () => col.desligar() }
}
