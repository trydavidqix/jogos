// Arredores da ilha Deserto dos Ecos (20 a 160 m):
// Dunas douradas em ondas até ao horizonte, ruínas de arenito meio enterradas (arco, colunas e
// obeliscos), palmeiras curvadas em InstancedMesh, areia fina ao vento e miragem leve ao longe.
// Orçamento: ~8 chamadas, ~34 mil triângulos.
import {
  CX, CZ, BancoArredor, criarRng, hexLin, mistCor, pontoAnel,
  criarMatPintado, adicionarMalha, criarInstanciasArredor, criarRecursos,
  criarParticulasGPU, geoParticulaSimples, lim, fbm2,
} from './base.js'

const { sin, cos, abs, min, PI } = Math

const COR_AREIA_S = hexLin(0xb8783e)
const COR_AREIA_M = hexLin(0xdca058)
const COR_AREIA_C = hexLin(0xf0c27a)
const COR_ARENITO_B = hexLin(0x9a6b44)
const COR_ARENITO_T = hexLin(0xd6ad78)
const COR_PALM_TR = hexLin(0x7c5434)
const COR_PALM_F1 = hexLin(0x3f6e32)
const COR_PALM_F2 = hexLin(0x6c9c44)

/** Altura das dunas do deserto fora do círculo da casa (0 em r <= 20 m, crescendo até 160 m). */
function alturaDuna(x, z) {
  const dist = Math.hypot(x - CX, z - CZ)
  const f = lim((dist - 20) / 34)
  const onda1 = sin(x * 0.048 + sin(z * 0.035) * 1.8)
  const crista = 1 - abs(onda1) // cristas afiadas típicas de duna de vento!
  const onda2 = fbm2(x * 0.022 + 3.1, z * 0.022 - 1.7)
  return f * f * (3.5 + crista * (8.5 + dist * 0.075) + onda2 * 5.2)
}

/** Constrói palmeira de oásis curvada com 7 frondes arqueadas para InstancedMesh. */
function criarGeoPalmeira(T) {
  const bTronco = new BancoArredor()
  const bCopa = new BancoArredor()
  bTronco.addTuboOrg([
    [0, -1.0, 0], [0.45, 2.5, 0.2], [1.15, 5.6, 0.35], [1.65, 8.4, 0.25], [1.85, 10.6, 0.1],
  ], [0.42, 0.34, 0.28, 0.24, 0.20], 7, (t) => mistCor(COR_PALM_TR, COR_ARENITO_T, t * 0.25), { rug: 0.10, seed: 5.2 })

  // 13 folhas em duas coroas; cada uma tem um talo e folíolos dos dois lados, a cair com o peso
  for (let i = 0; i < 13; i++) {
    const alta = i % 2, a = (i / 13) * PI * 2 + 0.2, ca = cos(a), sa = sin(a), L = alta ? 3.6 : 4.5
    const talo = (t) => [1.85 + ca * L * t * (1 - 0.12 * t), 10.6 + (alta ? 2.3 : 1.1) * t - (alta ? 2.9 : 3.6) * t * t, 0.1 + sa * L * t * (1 - 0.12 * t)]
    bCopa.addFita([talo(0), talo(0.35), talo(0.7), talo(1)], [0.16, 0.13, 0.09, 0.03], () => COR_PALM_F2, 'horizontal')
    for (let k = 1; k < 13; k++) for (const lado of [-1, 1]) {
      const t = k / 13, p = talo(t), c = 1.15 * sin(PI * (0.16 + t * 0.78)), dx = ca * 0.55 - sa * lado, dz = sa * 0.55 + ca * lado
      bCopa.addFita([p, [p[0] + dx * c * 0.5, p[1] - c * 0.16, p[2] + dz * c * 0.5], [p[0] + dx * c, p[1] - c * 0.62, p[2] + dz * c]], [0.17, 0.24, 0.02], (u) => mistCor(COR_PALM_F1, COR_PALM_F2, 0.25 + u * 0.6 + (k % 3) * 0.08), 'horizontal')
    }
  }
  return { geoTronco: bTronco.construirGeo(T), geoCopa: bCopa.construirGeo(T) }
}

/** Constrói os arredores do Deserto dos Ecos. */
export function criarArredoresEcos(T) {
  const grupo = new T.Group()
  grupo.name = 'arredores-ecos'
  const rec = criarRecursos()
  const rng = criarRng(1107)
  const uNoite = { value: 0 }
  const uTempo = { value: 0 }

  const bDunas = new BancoArredor()
  const bRuinas = new BancoArredor()
  const bMiragem = new BancoArredor()

  // === 1. DUNAS EM ONDAS CONTÍNUAS ATÉ AO HORIZONTE (anel 20 a 160 m) ===
  bDunas.addGrade(52, 16, (u, v) => {
    const th = u * PI * 2
    const dist = 20 + v * v * 140
    const x = CX + cos(th) * dist
    const z = CZ + sin(th) * dist
    return [x, alturaDuna(x, z) - 0.35, z]
  }, (_u, _v, x, y, z) => {
    const h = lim(y / 18)
    const sombra = sin(x * 0.048 + sin(z * 0.035) * 1.8) * 0.5 + 0.5
    return mistCor(COR_AREIA_S, mistCor(COR_AREIA_M, COR_AREIA_C, h), 0.32 + sombra * 0.68)
  }, true)

  // === 2. RUÍNAS DE ARENITO MEIO ENTERRADAS (arco partido, colunas e obeliscos em 28 a 112 m) ===
  // Grande portal / arco de templo meio afundado na areia ao fundo-norte
  const [ax, az] = pontoAnel(1.55, 62)
  const ay = alturaDuna(ax, az)
  bRuinas.addBlocoOrg(ax - 7.5, ay - 3, az, 4.2, 18, 4.4, 0.12, COR_ARENITO_B, COR_ARENITO_T, 20, { segX: 2, segY: 3, rug: 0.12 })
  bRuinas.addBlocoOrg(ax + 7.5, ay - 3, az, 4.2, 15, 4.4, 0.12, COR_ARENITO_B, COR_ARENITO_T, 21, { segX: 2, segY: 3, rug: 0.12 })
  bRuinas.addBlocoOrg(ax - 1.5, ay + 13.5, az, 15.5, 3.2, 4.8, 0.12, COR_ARENITO_B, COR_ARENITO_T, 22, { segX: 3, segY: 1, rug: 0.14 })

  // 2 Obeliscos altos ao longe (silhueta forte de deserto antigo!)
  for (const [ang, dist, hOb] of [[0.55, 96, 26], [2.42, 108, 30]]) {
    const [ox, oz] = pontoAnel(ang, dist)
    const oy = alturaDuna(ox, oz)
    bRuinas.addTuboOrg([[ox, oy - 3, oz], [ox + 0.4, oy + hOb * 0.85, oz], [ox + 0.6, oy + hOb, oz]],
      [3.2, 2.1, 0.2], 4, (t) => mistCor(COR_ARENITO_B, COR_ARENITO_T, t), { rug: 0.06, seed: 35 + dist })
  }

  // Colunas quebradas e blocos meio soterrados ao redor (26 a 88 m)
  const cols = [
    [0.25, 36, 9.5], [0.78, 44, 7.2], [1.98, 48, 10.5], [2.75, 40, 8.0],
    [-2.45, 52, 9.0], [-1.55, 72, 12.0], [-0.55, 46, 7.8], [3.12, 64, 11.0],
  ]
  for (let i = 0; i < cols.length; i++) {
    const [a, d, hC] = cols[i]
    const [cx, cz] = pontoAnel(a, d)
    const cy = alturaDuna(cx, cz)
    const incl = (rng() - 0.5) * 1.4
    bRuinas.addTuboOrg([[cx, cy - 2.5, cz], [cx + incl * 0.5, cy + hC * 0.5, cz], [cx + incl, cy + hC, cz + incl * 0.4]],
      [1.35, 1.18, 1.12], 8, (t) => mistCor(COR_ARENITO_B, COR_ARENITO_T, t), { rug: 0.09, seed: 60 + i })
    // Tambor de coluna tombado ao lado
    if (i % 2 === 0) {
      bRuinas.addTuboOrg([[cx + 2.8, cy + 0.4, cz - 1.5], [cx + 5.6, cy + 0.9, cz + 0.8]], [1.15, 1.1], 8,
        () => COR_ARENITO_T, { rug: 0.09, seed: 80 + i })
    }
  }

  // === 3. PALMEIRAS EM GRUPOS DE OÁSIS (22 instâncias em 25 a 86 m, sem bloquear a casa) ===
  const { geoTronco, geoCopa } = criarGeoPalmeira(T)
  const palmeiras = []
  const gruposOasis = [[0.15, 30], [2.85, 34], [-2.25, 42], [-0.65, 38], [1.22, 54], [2.15, 62]]
  for (let g = 0; g < gruposOasis.length; g++) {
    const [ga, gd] = gruposOasis[g]
    const qtd = g < 4 ? 4 : 3
    for (let k = 0; k < qtd; k++) {
      const [px, pz] = pontoAnel(ga + (k - 1.5) * 0.09, gd + (k % 2) * 5.5 + rng() * 3)
      const py = alturaDuna(px, pz)
      const esc = 0.78 + rng() * 0.52
      palmeiras.push({ x: px, y: py - 0.4, z: pz, ry: rng() * PI * 2, sx: esc, sy: esc * (0.9 + rng() * 0.25), sz: esc })
    }
  }

  const matDunas = criarMatPintado(T, uNoite, {
    escala: 0.035, manchas: 0.18, roughness: 0.92, tintaNoite: [0.24, 0.28, 0.46], chave: 'arr-ecos-dunas',
  })
  const matRuinas = criarMatPintado(T, uNoite, {
    escala: 0.08, manchas: 0.30, roughness: 0.90, tintaNoite: [0.26, 0.28, 0.44], chave: 'arr-ecos-ruinas',
  })
  const matPalm = criarMatPintado(T, uNoite, {
    escala: 0.12, manchas: 0.22, roughness: 0.86, tintaNoite: [0.22, 0.30, 0.44], chave: 'arr-ecos-palm',
  })

  const matCopa = criarMatPintado(T, uNoite, {
    escala: 0.12, manchas: 0.22, roughness: 0.86, tintaNoite: [0.22, 0.30, 0.44], side: T.DoubleSide, chave: 'arr-ecos-copa',
  })

  adicionarMalha(T, grupo, bDunas.construirGeo(T), matDunas, 'ecos-dunas', rec)
  adicionarMalha(T, grupo, bRuinas.construirGeo(T), matRuinas, 'ecos-ruinas', rec)
  criarInstanciasArredor(T, grupo, geoTronco, matPalm, palmeiras, 'ecos-palmeiras-tronco', rec)
  criarInstanciasArredor(T, grupo, geoCopa, matCopa, palmeiras, 'ecos-palmeiras-copa', rec)

  // === 4. MIRAGEM LEVE TRÊMULA NO HORIZONTE DAS DUNAS (suaviza à noite!) ===
  const ptsMir = []
  for (let k = 0; k <= 36; k++) {
    const a = (k / 36) * PI * 2
    const [mx, mz] = pontoAnel(a, 108)
    ptsMir.push([mx, alturaDuna(mx, mz) + 5.5, mz])
  }
  bMiragem.addFita(ptsMir, 12.0, () => hexLin(0xf8e6c2), 'vertical')
  const matMiragem = new T.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { uTempo, uNoite },
    vertexShader: `
      uniform float uTempo;
      varying vec2 vUv;
      varying vec3 vCorV;
      void main() {
        vUv = uv;
        vCorV = color.rgb;
        vec3 p = position;
        p.y += sin(uTempo * 1.6 + vUv.y * 28.0) * 0.45;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTempo;
      uniform float uNoite;
      varying vec2 vUv;
      varying vec3 vCorV;
      void main() {
        float meio = sin(vUv.x * 3.14159);
        float trem = 0.65 + 0.35 * sin(vUv.y * 42.0 + uTempo * 1.9 + sin(vUv.x * 12.0 - uTempo * 1.1));
        float dia = 1.0 - smoothstep(0.15, 0.85, clamp(uNoite, 0.0, 1.0));
        vec3 cor = mix(vec3(0.96, 0.86, 0.66), vec3(0.76, 0.90, 0.96), vUv.x * 0.45);
        float alfa = meio * meio * trem * dia * 0.24;
        if (alfa < 0.008) discard;
        gl_FragColor = vec4(cor, alfa);
      }
    `,
  })
  adicionarMalha(T, grupo, bMiragem.construirGeo(T), matMiragem, 'ecos-miragem', rec)

  // === 5. AREIA AO VENTO RENTE ÀS DUNAS (104 partículas rasantes) ===
  const areia = criarParticulasGPU(T, grupo, geoParticulaSimples(T, 0.48, 0.04, 0.07, hexLin(0xf0cb8a)), 104, {
    nome: 'ecos-areia-vento',
    seed: 1129,
    modo: 'vento',
    rMin: 3,
    rMax: 66,
    yMin: 0.4,
    yMax: 8.5,
    escMin: 0.65,
    escMax: 1.6,
    velCiclo: 0.085,
    ampX: 2.2,
    ampY: 0.85,
    corDia: [0.96, 0.82, 0.56],
    corNoite: [0.38, 0.42, 0.56],
    alfaDia: 0.56,
    alfaNoite: 0.34,
  }, rec)

  let tempoSuave = 0
  function atualizar(_t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)
    const calmo = Boolean(estado?.calmo)
    tempoSuave += d * (calmo ? 0.36 : 1.0)
    uTempo.value = tempoSuave
    uNoite.value = noite
    areia.atualizar(d, noite, calmo)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, liberar: () => rec.liberar() }
}
