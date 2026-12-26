// Arredores da ilha Floresta dos Antigos (20 a 160 m):
// Catedral de árvores gigantes com raízes grossas e musgo, feixes de luz dourada a filtrar
// entre as copas, folhas a cair devagar e pirilampos luminosos que acendem à noite.
// Orçamento: ~7 chamadas, ~44 mil triângulos.
import {
  CX, CZ, BancoArredor, criarRng, hexLin, mistCor, pontoAnel,
  criarMatPintado, adicionarMalha, criarInstanciasArredor, criarRecursos,
  criarParticulasGPU, geoParticulaSimples, lim,
} from './base.js'

const { sin, cos, min, PI } = Math

const COR_CASCA_B = hexLin(0x3a2a1e)
const COR_CASCA_T = hexLin(0x6c5138)
const COR_MUSGO_B = hexLin(0x2f542c)
const COR_MUSGO_T = hexLin(0x5c8c3e)
const COR_COPA_S = hexLin(0x254826)
const COR_COPA_M = hexLin(0x467836)
const COR_COPA_O = hexLin(0x88a846)
const COR_MORRO_B = hexLin(0x2b3e24)
const COR_MORRO_T = hexLin(0x4a6834)

/** Constrói uma árvore gigante protótipo (tronco retorcido + 5 raízes grossas + galhos) para InstancedMesh. */
function criarGeoArvoreGigante(T) {
  const bTronco = new BancoArredor()
  const bCopa = new BancoArredor()

  // Tronco monumental levemente curvado (~32 m de altura na escala 1)
  bTronco.addTuboOrg([
    [0, -1.5, 0], [0.4, 7, -0.3], [-0.5, 16, 0.5], [0.3, 25, -0.2], [0, 31, 0.2],
  ], [3.4, 2.35, 1.85, 1.35, 0.85], 10, (t) => mistCor(COR_CASCA_B, COR_CASCA_T, t * 0.85), { rug: 0.14, seed: 3.1 })

  // 5 raízes grossas saindo do tronco até 8 m no chão
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.35
    const ca = cos(a), sa = sin(a)
    bTronco.addTuboOrg([
      [ca * 1.4, 5.2, sa * 1.4],
      [ca * 3.8, 2.2, sa * 3.8],
      [ca * 6.5, 0.4, sa * 6.5],
      [ca * 8.6, -1.4, sa * 8.6],
    ], [1.25, 0.92, 0.58, 0.28], 7, (t) => mistCor(COR_CASCA_B, COR_MUSGO_B, t * 0.55), { rug: 0.15, seed: 10 + i })
  }

  // 4 galhos principais abrindo alto acima da clareira
  const galhos = [
    [[0, 21, 0], [4.5, 25.5, 2.2], [8.8, 27.8, 4.0]],
    [[0, 23, 0], [-4.8, 26.8, 2.6], [-8.4, 29.2, 4.6]],
    [[0, 22, 0], [2.4, 26.2, -4.8], [4.4, 28.4, -8.5]],
    [[0, 24, 0], [-3.2, 27.4, -4.2], [-6.2, 30.0, -7.2]],
  ]
  for (let i = 0; i < galhos.length; i++) {
    bTronco.addTuboOrg(galhos[i], [0.95, 0.62, 0.30], 6, () => COR_CASCA_T, { rug: 0.12, seed: 30 + i })
  }

  // Copa pintada em massas orgânicas frondosas (nunca esferas lisas!)
  const massas = [
    [0, 32.5, 0, 9.5, 5.8, 9.2], [7.8, 28.5, 3.6, 6.8, 4.6, 6.4],
    [-7.5, 29.6, 4.2, 6.6, 4.5, 6.2], [4.2, 29.0, -7.8, 6.4, 4.4, 6.6],
    [-5.8, 30.4, -6.8, 6.2, 4.2, 6.0], [1.8, 35.8, -1.2, 6.5, 4.2, 6.2],
  ]
  for (let i = 0; i < massas.length; i++) {
    const [mx, my, mz, rx, ry, rz] = massas[i]
    bCopa.addRocha(mx, my, mz, rx, ry, rz, COR_COPA_S, i % 2 === 0 ? COR_COPA_O : COR_COPA_M, 50 + i * 7, 9, 6, 0.24)
  }

  return { geoTronco: bTronco.construirGeo(T), geoCopa: bCopa.construirGeo(T) }
}

/** Constrói os arredores da Floresta dos Antigos. */
export function criarArredoresFloresta(T) {
  const grupo = new T.Group()
  grupo.name = 'arredores-floresta'
  const rec = criarRecursos()
  const rng = criarRng(703)
  const uNoite = { value: 0 }
  const uTempo = { value: 0 }

  // === 1. MORROS COM MUSGO E RAÍZES-ARCO AO REDOR (26 a 155 m) ===
  const bChao = new BancoArredor()
  const bFeixes = new BancoArredor()
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2 + rng() * 0.25
    const dist = 42 + (i % 3) * 32 + rng() * 20
    const [mx, mz] = pontoAnel(a, dist)
    const r = 18 + rng() * 18
    const h = 6 + (dist / 150) * 14 + rng() * 5
    bChao.addRocha(mx, -2.5, mz, r, h, r * (0.85 + rng() * 0.3), COR_MORRO_B, COR_MORRO_T, 10 + i * 3, 10, 6, 0.20, { achataTopo: 0.22 })
  }
  // 5 grandes raízes-arco emergindo do chão musgoso em 25..44 m (deixando vista da casa aberta!)
  for (let i = 0; i < 5; i++) {
    const a = 0.25 + i * 1.15
    const [x0, z0] = pontoAnel(a - 0.14, 26 + (i % 2) * 8)
    const [x1, z1] = pontoAnel(a + 0.14, 30 + (i % 2) * 8)
    const alto = 5.2 + (i % 2) * 2.2, pts = []
    for (let k = 0; k <= 12; k++) { const t = k / 12, u = (1 - cos(t * PI)) * 0.5, b = sin(t * PI * 2 + i) * 0.7; pts.push([x0 + (x1 - x0) * u + b, -1.5 + alto * sin(t * PI) + sin(t * 9 + i) * 0.25, z0 + (z1 - z0) * u - b]) }
    bChao.addTuboOrg(pts, [1.5, 1.2, 1.0, 0.85, 0.75, 0.7, 0.66, 0.7, 0.78, 0.9, 1.05, 1.25, 1.5], 9,
      (t) => mistCor(COR_CASCA_B, COR_MUSGO_T, 0.12 + sin(t * PI) * 0.35), { rug: 0.16, seed: 80 + i })
  }

  // === 2. ANÉIS DE ÁRVORES GIGANTES (36 instâncias de 28 a 148 m, altura 28..62 m!) ===
  const { geoTronco, geoCopa } = criarGeoArvoreGigante(T)
  const arvores = []
  // Primeiro anel catedral (27 a 48 m — espaçadas para deixar entrar luz e nunca tapar a casa!)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2 + (rng() - 0.5) * 0.20
    const dist = 29 + rng() * 18
    const [x, z] = pontoAnel(a, dist)
    const esc = 0.92 + rng() * 0.45
    arvores.push({ x, y: -0.6, z, ry: rng() * PI * 2, sx: esc, sy: esc * (0.95 + rng() * 0.25), sz: esc })
  }
  // Segundo e terceiro anéis profundos (55 a 146 m — floresta densa até ao horizonte)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2 + (rng() - 0.5) * 0.18
    const dist = 56 + rng() * 88
    const [x, z] = pontoAnel(a, dist)
    const esc = 1.15 + rng() * 0.78
    arvores.push({ x, y: -1.2, z, ry: rng() * PI * 2, sx: esc, sy: esc * (0.9 + rng() * 0.35), sz: esc })
  }

  const matChao = criarMatPintado(T, uNoite, { escala: 0.05, manchas: 0.28, roughness: 0.94, chave: 'arr-flor-chao' })
  const matTronco = criarMatPintado(T, uNoite, { escala: 0.10, manchas: 0.30, roughness: 0.92, chave: 'arr-flor-tronco' })
  const matCopa = criarMatPintado(T, uNoite, { escala: 0.07, manchas: 0.26, roughness: 0.88, chave: 'arr-flor-copa' })

  adicionarMalha(T, grupo, bChao.construirGeo(T), matChao, 'floresta-morros-raizes', rec)
  criarInstanciasArredor(T, grupo, geoTronco, matTronco, arvores, 'floresta-troncos', rec)
  criarInstanciasArredor(T, grupo, geoCopa, matCopa, arvores, 'floresta-copas', rec)

  // === 3. FEIXES DE LUZ DOURADA DIAGONAL (somem suavemente à noite) ===
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.3
    const dist = 22 + (i % 3) * 14
    const [fx, fz] = pontoAnel(a, dist)
    bFeixes.addFita([
      [fx - 4.5, 34, fz - 3.0],
      [fx, 18, fz],
      [fx + 4.5, 1.5, fz + 3.0],
    ], [3.6, 5.2, 6.8], () => hexLin(0xffdfa0), 'horizontal')
  }
  const matFeixe = new T.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { uTempo, uNoite },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vCorV;
      void main() {
        vUv = uv;
        vCorV = color.rgb;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTempo;
      uniform float uNoite;
      varying vec2 vUv;
      varying vec3 vCorV;
      void main() {
        float bordaX = sin(vUv.x * 3.14159);
        float bordaY = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float brisa = 0.82 + 0.18 * sin(uTempo * 0.55 + vUv.x * 6.283);
        float dia = 1.0 - smoothstep(0.15, 0.85, clamp(uNoite, 0.0, 1.0));
        float alfa = bordaX * bordaX * bordaY * brisa * dia * 0.22;
        if (alfa < 0.008) discard;
        gl_FragColor = vec4(vCorV, alfa);
      }
    `,
  })
  adicionarMalha(T, grupo, bFeixes.construirGeo(T), matFeixe, 'floresta-feixes', rec)

  // === 4. FOLHAS A CAIR DEVAGAR (84 instâncias) ===
  const folhas = criarParticulasGPU(T, grupo, geoParticulaSimples(T, 0.16, 0.06, 0.24, hexLin(0xaec856), 'folha'), 84, {
    nome: 'floresta-folhas',
    seed: 711,
    modo: 'cai',
    rMin: 3,
    rMax: 52,
    yMin: 0.4,
    yMax: 24,
    escMin: 0.65,
    escMax: 1.4,
    velCiclo: 0.065,
    ampX: 2.8,
    corDia: [0.98, 0.94, 0.78],
    corNoite: [0.36, 0.44, 0.56],
    alfaDia: 0.92,
    alfaNoite: 0.65,
  }, rec)

  // === 5. PIRILAMPOS LUMINOSOS À NOITE (72 instâncias; quase invisíveis de dia, mágicos à noite!) ===
  const pirilampos = criarParticulasGPU(T, grupo, geoParticulaSimples(T, 0.09, 0.09, 0.09, hexLin(0xe8ff7a)), 72, {
    nome: 'floresta-pirilampos',
    seed: 733,
    modo: 'flutua',
    rMin: 4,
    rMax: 46,
    yMin: 1.0,
    yMax: 12.5,
    escMin: 0.6,
    escMax: 1.35,
    ampX: 2.2,
    ampY: 1.4,
    corDia: [0.85, 0.95, 0.55],
    corNoite: [1.35, 1.25, 0.48],
    alfaDia: 0.04,
    alfaNoite: 0.94,
    aditivo: true,
  }, rec)

  let tempoSuave = 0
  function atualizar(_t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)
    const calmo = Boolean(estado?.calmo)
    tempoSuave += d * (calmo ? 0.40 : 1.0)
    uTempo.value = tempoSuave
    uNoite.value = noite
    folhas.atualizar(d, noite, calmo)
    pirilampos.atualizar(d, noite, calmo)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, liberar: () => rec.liberar() }
}
