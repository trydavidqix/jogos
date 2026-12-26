// Arredores da ilha Cordilheira de Cristal / Geada (20 a 160 m):
// Picos de gelo translúcido e montanhas nevadas de sombra azulada, pinheiros nevados em
// camadas (InstancedMesh, nunca cones lisos), neve a cair devagar e aurora boreal à noite.
// Orçamento: ~8 chamadas, ~38 mil triângulos.
import {
  CX, CZ, BancoArredor, criarRng, hexLin, mistCor, pontoAnel,
  criarMatPintado, adicionarMalha, criarInstanciasArredor, criarRecursos,
  criarParticulasGPU, geoParticulaSimples, lim,
} from './base.js'

const { sin, cos, min, PI } = Math

const COR_ROCHA_FRIA = hexLin(0x4c6278)
const COR_NEVE_S = hexLin(0x9cb8d4)
const COR_NEVE_C = hexLin(0xe8f0f8)
const COR_GELO_B = hexLin(0x5292b8)
const COR_GELO_T = hexLin(0xb8e6fa)
const COR_TRONCO = hexLin(0x4c3626)
const COR_PINHO_S = hexLin(0x22463c)
const COR_PINHO_M = hexLin(0x366452)

/** Pinheiro nevado orgânico (tronco + 4 andares de galhos caídos cobertos de neve). */
function criarGeoPinheiroNevado(T) {
  const bTronco = new BancoArredor()
  const bCopa = new BancoArredor()
  bTronco.addTuboOrg([[0, -0.8, 0], [0.08, 3.8, -0.05], [0, 7.6, 0]], [0.46, 0.30, 0.14], 6, () => COR_TRONCO, { rug: 0.10, seed: 4.1 })

  // 4 saias irregulares de ramos inclinados + manto de neve azul-clara em cima
  const andares = [
    [2.6, 3.1, 2.3], [4.4, 2.5, 2.1], [6.1, 1.85, 1.9], [7.6, 1.15, 1.6],
  ]
  for (let i = 0; i < andares.length; i++) {
    const [y, r, h] = andares[i]
    bCopa.addRocha(0, y, 0, r, h * 0.62, r, COR_PINHO_S, COR_PINHO_M, 20 + i * 5, 8, 5, 0.24, { crista: 0.65 })
    // Neve descansando nos galhos do andar
    bCopa.addRocha(0, y + h * 0.26, 0, r * 0.88, h * 0.34, r * 0.88, COR_NEVE_S, COR_NEVE_C, 40 + i * 5, 8, 4, 0.22, { crista: 0.55 })
  }
  return { geoTronco: bTronco.construirGeo(T), geoCopa: bCopa.construirGeo(T) }
}

/** Constrói os arredores da Cordilheira de Cristal (geada). */
export function criarArredoresGeada(T) {
  const grupo = new T.Group()
  grupo.name = 'arredores-geada'
  const rec = criarRecursos()
  const rng = criarRng(905)
  const uNoite = { value: 0 }
  const uTempo = { value: 0 }

  const bMontanha = new BancoArredor()
  const bGelo = new BancoArredor()
  const bAurora = new BancoArredor()

  // === 1. CORDILHEIRA DE MONTANHAS NEVADAS E PICOS DE CRISTAL DE GELO (32 a 158 m) ===
  const picos = [
    [0.12, 92, 24, 42], [0.68, 118, 34, 58], [1.22, 134, 40, 68], [1.85, 126, 36, 62],
    [2.45, 112, 32, 54], [3.02, 98, 28, 44], [-2.68, 122, 36, 56], [-1.95, 138, 42, 64],
    [-1.12, 120, 34, 52], [-0.45, 96, 26, 40],
  ]
  for (let i = 0; i < picos.length; i++) {
    const [a, d, r, h] = picos[i]
    const [mx, mz] = pontoAnel(a, d)
    bMontanha.addRocha(mx, -3.0, mz, r, h, r * (0.78 + rng() * 0.34),
      COR_ROCHA_FRIA, COR_NEVE_C, 10 + i * 9, 11, 7, 0.28, { crista: 0.85 })
  }
  // Colinas macias de neve em torno da clareira (26 a 68 m)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2 + 0.15
    const [cx, cz] = pontoAnel(a, 34 + (i % 3) * 16)
    bMontanha.addRocha(cx, -2.5, cz, 16 + rng() * 10, 5.5 + rng() * 5, 15 + rng() * 10,
      COR_NEVE_S, COR_NEVE_C, 90 + i * 4, 9, 5, 0.16, { achataTopo: 0.24 })
  }

  // Agulhas e cristas de cristal de gelo azul-turquesa (28 a 95 m) — silhueta inconfundível!
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2 + rng() * 0.2
    const dist = 28 + (i % 3) * 24 + rng() * 14
    const [gx, gz] = pontoAnel(a, dist)
    const hG = 7.5 + (dist / 100) * 18 + rng() * 7
    const rG = 1.8 + rng() * 2.2
    const incl = (rng() - 0.5) * 2.4
    bGelo.addTuboOrg([
      [gx, -1.5, gz],
      [gx + incl * 0.5, hG * 0.65, gz + incl * 0.4],
      [gx + incl, hG, gz + incl * 0.8],
    ], [rG, rG * 0.62, 0.16], 6, (t) => mistCor(COR_GELO_B, COR_GELO_T, t), { rug: 0.08, seed: 140 + i })
  }

  // === 2. PINHEIROS NEVADOS (64 instâncias em 24 a 112 m, variando alturas e portes) ===
  const { geoTronco, geoCopa } = criarGeoPinheiroNevado(T)
  const pinheiros = []
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * PI * 2 + (rng() - 0.5) * 0.15
    const dist = 24 + Math.sqrt(rng()) * 86
    const [x, z] = pontoAnel(a, dist)
    const esc = 0.72 + rng() * 0.95
    pinheiros.push({ x, y: -0.4, z, ry: rng() * PI * 2, sx: esc, sy: esc * (0.9 + rng() * 0.35), sz: esc })
  }

  const matMont = criarMatPintado(T, uNoite, {
    escala: 0.04, manchas: 0.18, roughness: 0.86, tintaNoite: [0.24, 0.34, 0.52], chave: 'arr-geada-mont',
  })
  const matPinho = criarMatPintado(T, uNoite, {
    escala: 0.12, manchas: 0.22, roughness: 0.88, tintaNoite: [0.22, 0.32, 0.48], chave: 'arr-geada-pinho',
  })
  const matGelo = criarMatPintado(T, uNoite, {
    escala: 0.09, manchas: 0.16, roughness: 0.26, metalness: 0.08,
    tintaNoite: [0.32, 0.54, 0.76], chave: 'arr-geada-gelo',
  })

  adicionarMalha(T, grupo, bMontanha.construirGeo(T), matMont, 'geada-montanhas', rec)
  adicionarMalha(T, grupo, bGelo.construirGeo(T), matGelo, 'geada-cristais', rec)
  criarInstanciasArredor(T, grupo, geoTronco, matPinho, pinheiros, 'geada-pinheiros-tronco', rec)
  criarInstanciasArredor(T, grupo, geoCopa, matPinho, pinheiros, 'geada-pinheiros-copa', rec)

  // === 3. AURORA BOREAL NO CÉU NOTURNO (3 cortinas ondulantes; invisível de dia, mágica à noite!) ===
  for (let c = 0; c < 3; c++) {
    const pts = []
    const rA = 98 + c * 18
    const yA = 46 + c * 11
    for (let k = 0; k <= 24; k++) {
      const f = k / 24
      const a = -0.4 + c * 0.55 + f * 3.8
      const onda = sin(f * PI * 3 + c * 2.1) * 14
      pts.push([CX + cos(a) * (rA + onda), yA + cos(f * PI * 2 + c) * 4, CZ + sin(a) * (rA + onda)])
    }
    bAurora.addFita(pts, 22 + c * 5, (t, lado) => (lado === 0 ? hexLin(0x4cf0b4) : hexLin(0x7c74f0)), 'vertical')
  }
  const matAurora = new T.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { uTempo, uNoite },
    vertexShader: `
      uniform float uTempo;
      varying vec2 vUv;
      varying vec3 vCorV;
      void main() {
        vUv = uv;
        vCorV = color.rgb;
        vec3 p = position;
        p.x += sin(uTempo * 0.35 + vUv.y * 9.42) * 3.2;
        p.z += cos(uTempo * 0.28 + vUv.y * 7.85) * 3.2;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTempo;
      uniform float uNoite;
      varying vec2 vUv;
      varying vec3 vCorV;
      void main() {
        float base = smoothstep(0.0, 0.24, vUv.x);
        float topo = smoothstep(1.0, 0.25, vUv.x);
        float pontas = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float cortina = 0.55 + 0.45 * sin(vUv.y * 28.0 + uTempo * 0.65 + sin(vUv.y * 9.0 - uTempo * 0.3) * 2.0);
        vec3 verde = vec3(0.28, 0.94, 0.68);
        vec3 ciano = vec3(0.32, 0.78, 0.96);
        vec3 violeta = vec3(0.58, 0.42, 0.94);
        vec3 cor = mix(mix(verde, ciano, vUv.x), violeta, smoothstep(0.45, 0.95, vUv.x));
        float visNoite = smoothstep(0.22, 0.85, clamp(uNoite, 0.0, 1.0));
        float alfa = base * topo * pontas * cortina * visNoite * 0.58;
        if (alfa < 0.01) discard;
        gl_FragColor = vec4(cor, alfa);
      }
    `,
  })
  adicionarMalha(T, grupo, bAurora.construirGeo(T), matAurora, 'geada-aurora', rec)

  // === 4. NEVE A CAIR DEVAGAR (136 flocos suaves) ===
  const neve = criarParticulasGPU(T, grupo, geoParticulaSimples(T, 0.11, 0.11, 0.11, hexLin(0xf0f6ff)), 136, {
    nome: 'geada-neve',
    seed: 919,
    modo: 'cai',
    rMin: 2,
    rMax: 58,
    yMin: 0.3,
    yMax: 24,
    escMin: 0.55,
    escMax: 1.35,
    velCiclo: 0.075,
    ampX: 2.4,
    corDia: [0.96, 0.98, 1.0],
    corNoite: [0.68, 0.80, 0.96],
    alfaDia: 0.86,
    alfaNoite: 0.80,
  }, rec)

  let tempoSuave = 0
  function atualizar(_t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)
    const calmo = Boolean(estado?.calmo)
    tempoSuave += d * (calmo ? 0.38 : 1.0)
    uTempo.value = tempoSuave
    uNoite.value = noite
    neve.atualizar(d, noite, calmo)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, liberar: () => rec.liberar() }
}
