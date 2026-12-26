// Arredores da ilha Arquipélago Celestial (20 a 160 m):
// 14 ilhas flutuantes de rocha com pontas em baixo, raízes pendentes, relva dourada, arcos de pedra
// e cascatas que se desfazem em névoa; mar de nuvens quentes por baixo e pássaros a planar longe.
// Orçamento: ~8 chamadas, ~40 mil triângulos.
import {
  CX, CZ, BancoArredor, criarRng, hexLin, mistCor, pontoAnel,
  criarMatPintado, adicionarMalha, criarRecursos,
  criarParticulasGPU, geoPassaro, lim, fbm2,
} from './base.js'

const { sin, cos, max, min, PI } = Math

const COR_ROCHA_B = hexLin(0x524844)
const COR_ROCHA_T = hexLin(0xa68e74)
const COR_RELVA_S = hexLin(0x52823a)
const COR_RELVA_O = hexLin(0xa8ba52)
const COR_RAIZ = hexLin(0x6e4e34)
const COR_NUVEM_B = hexLin(0xc8a48c)
const COR_NUVEM_T = hexLin(0xfaf0dc)
const COR_AVE_B = hexLin(0xf4e8d2)
const COR_AVE_A = hexLin(0x4c7c9a)

/** Constrói os arredores do Arquipélago Celestial. */
export function criarArredoresCeleste(T) {
  const grupo = new T.Group()
  grupo.name = 'arredores-celeste'
  const rec = criarRecursos()
  const rng = criarRng(1006)
  const uNoite = { value: 0 }
  const uTempo = { value: 0 }

  const bRocha = new BancoArredor()
  const bRelva = new BancoArredor()
  const bCascata = new BancoArredor()
  const bNuvem = new BancoArredor()

  // === 1. ILHAS FLUTUANTES COM RAÍZES, RELVA E CASCATAS (30 a 146 m) ===
  const ilhas = [
    // [ang, dist, yTopo, raio, profCone, temCascata, temArco]
    [0.24, 42, 6, 8.5, 16, true, false],
    [0.85, 62, 16, 13.5, 26, true, true],
    [1.46, 86, 28, 18.0, 34, true, false],
    [2.05, 58, 11, 11.0, 21, false, true],
    [2.68, 76, 22, 15.0, 28, true, false],
    [3.22, 46, 4, 9.0, 17, false, false],
    [-2.42, 68, 15, 13.0, 24, true, false],
    [-1.72, 108, 32, 22.0, 40, true, true],
    [-1.02, 74, 14, 13.5, 25, false, false],
    [-0.38, 52, 9, 10.0, 18, false, false],
    [0.52, 124, 38, 24.0, 44, false, false],
    [2.32, 132, 34, 21.0, 38, false, false],
    [-2.92, 128, 26, 19.0, 34, false, false],
    [-0.68, 136, 30, 22.0, 42, false, false],
  ]

  for (let i = 0; i < ilhas.length; i++) {
    const [a, d, yT, r, prof, temCasc, temArco] = ilhas[i]
    const [ix, iz] = pontoAnel(a, d)

    // Corpo inferior da ilha (ponta de rocha esculpida afunilando para baixo!)
    const nu = 12, nv = 6
    bRocha.addGrade(nu, nv, (u, v) => {
      const th = u * PI * 2
      const n = fbm2(cos(th) * 2.2 + i * 3.1, sin(th) * 2.2 + v * 2.8)
      // v = 0 borda superior (raio r), v = 1 ponta em baixo (raio ~0,2)
      const rf = max(0.18, r * Math.pow(max(0.0001, 1 - v), 0.72) * (1 + n * 0.22))
      const y = yT - Math.pow(max(0.0001, v), 1.15) * prof + n * 1.4
      return [ix + cos(th) * rf, y, iz - sin(th) * rf]
    }, (_u, v) => mistCor(COR_ROCHA_T, COR_ROCHA_B, lim(v * 1.1)), false)

    // Manto verde-dourado arredondado no topo da ilha
    bRelva.addRocha(ix, yT - 0.5, iz, r * 1.06, r * 0.34, r * 1.02, COR_RELVA_S, COR_RELVA_O, 40 + i * 7, 10, 5, 0.16, { achataBase: 0.55 })

    // 3 raízes penduradas sob a ilha
    for (let k = 0; k < 3; k++) {
      const ka = k * 2.1 + i
      const rx = ix + cos(ka) * r * 0.45
      const rz = iz + sin(ka) * r * 0.45
      const compR = prof * (0.45 + rng() * 0.45)
      bRocha.addTuboOrg([
        [rx, yT - prof * 0.35, rz],
        [rx + sin(ka) * 1.4, yT - prof * 0.35 - compR * 0.55, rz + cos(ka) * 1.2],
        [rx + cos(ka) * 0.9, yT - prof * 0.35 - compR, rz - sin(ka) * 0.8],
      ], [0.55, 0.30, 0.08], 5, () => COR_RAIZ, { rug: 0.14, seed: 80 + i * 3 + k })
    }

    // Arcos antigos de pedra sobre ilhas selecionadas
    if (temArco) {
      const rot = -a + PI * 0.5
      const ca = cos(rot), sa = sin(rot)
      const ptsA = []
      for (let k = 0; k <= 8; k++) {
        const f = k / 8
        const lx = (f - 0.5) * r * 1.1
        const ly = yT + sin(f * PI) * (r * 0.65)
        ptsA.push([ix + lx * ca, ly, iz - lx * sa])
      }
      bRocha.addTuboOrg(ptsA, [1.2, 1.0, 0.88, 0.82, 0.80, 0.82, 0.88, 1.0, 1.2], 7,
        (t) => mistCor(COR_ROCHA_B, COR_ROCHA_T, sin(t * PI) * 0.8 + 0.2), { rug: 0.10, seed: 130 + i })
    }

    // Cascata virada para o centro da casa, desfazendo-se em névoa antes das nuvens!
    if (temCasc) {
      const angC = Math.atan2(CZ - iz, CX - ix)
      const cx0 = ix + cos(angC) * (r * 0.88)
      const cz0 = iz + sin(angC) * (r * 0.88)
      const queda = max(18, yT + 14)
      const ptsC = []
      for (let k = 0; k <= 8; k++) {
        const f = k / 8
        const av = sin(f * PI * 0.5) * 3.8
        ptsC.push([cx0 + cos(angC) * av, yT - f * queda, cz0 + sin(angC) * av])
      }
      bCascata.addFita(ptsC, [r * 0.24, r * 0.28, r * 0.34, r * 0.42, r * 0.52, r * 0.62, r * 0.72, r * 0.82, r * 0.92],
        () => hexLin(0x98d8ec), 'horizontal')
    }
  }

  // === 2. MAR DE NUVENS POR BAIXO (anel contínuo 24 a 160 m, y = -17..-8 m + bancos fofos!) ===
  bNuvem.addGrade(36, 9, (u, v) => {
    const th = u * PI * 2
    const dist = 24 + v * 136
    const x = CX + cos(th) * dist
    const z = CZ + sin(th) * dist
    const ond = fbm2(x * 0.028, z * 0.028) * 6.5
    const y = -14.5 + ond + v * 3.5
    return [x, y, z]
  }, (_u, v, _x, y) => mistCor(COR_NUVEM_B, COR_NUVEM_T, lim((y + 19) / 14 + v * 0.1)), true)

  // Camada extra de nuvens fofas em volume espalhadas sobre o mar de nuvens
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2 + rng() * 0.2
    const dist = 30 + rng() * 118
    const [nx, nz] = pontoAnel(a, dist)
    const rn = 10 + rng() * 14
    bNuvem.addRocha(nx, -11.5 + rng() * 5, nz, rn, rn * 0.36, rn * (0.75 + rng() * 0.4),
      COR_NUVEM_B, COR_NUVEM_T, 200 + i * 5, 8, 5, 0.20)
  }

  // Materiais
  const matRocha = criarMatPintado(T, uNoite, {
    escala: 0.06, manchas: 0.28, roughness: 0.90, tintaNoite: [0.24, 0.28, 0.46], chave: 'arr-cel-rocha',
  })
  const matRelva = criarMatPintado(T, uNoite, {
    escala: 0.08, manchas: 0.24, roughness: 0.88, tintaNoite: [0.22, 0.30, 0.48], chave: 'arr-cel-relva',
  })

  // Shader de cascata com queda animada e névoa na base
  const matCascata = new T.ShaderMaterial({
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
        p.x += sin(uTempo * 1.8 + vUv.y * 10.0) * 0.22 * vUv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTempo;
      uniform float uNoite;
      varying vec2 vUv;
      varying vec3 vCorV;
      void main() {
        float bordaX = sin(vUv.x * 3.14159);
        float topo = smoothstep(0.0, 0.08, vUv.y);
        float nevoa = smoothstep(1.0, 0.62, vUv.y);
        float fio = sin(vUv.x * 22.0 + sin(vUv.y * 8.0 - uTempo * 2.2) * 1.4) * 0.5 + 0.5;
        vec3 dia = mix(vec3(0.46, 0.78, 0.90), vec3(0.98, 0.88, 0.70), 0.30 + fio * 0.45);
        vec3 noi = mix(vec3(0.24, 0.40, 0.62), vec3(0.68, 0.80, 0.96), 0.30 + fio * 0.45);
        vec3 cor = mix(dia, noi, clamp(uNoite, 0.0, 1.0));
        float alfa = bordaX * topo * nevoa * (0.45 + fio * 0.35);
        if (alfa < 0.015) discard;
        gl_FragColor = vec4(cor, clamp(alfa, 0.0, 0.85));
      }
    `,
  })

  // Shader de mar de nuvens ondulante (dourado ao fim de tarde, azul-prata à noite)
  const matNuvem = new T.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: true,
    uniforms: { uTempo, uNoite },
    vertexShader: `
      uniform float uTempo;
      varying vec3 vCorV, vMundo;
      void main() {
        vCorV = color.rgb;
        vec3 p = position;
        p.y += sin(uTempo * 0.35 + p.x * 0.045 + p.z * 0.038) * 0.95;
        vMundo = (modelMatrix * vec4(p, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNoite, uTempo;
      varying vec3 vCorV, vMundo;
      float nh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      float nn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(nh(i), nh(i + vec3(1,0,0)), f.x), mix(nh(i + vec3(0,1,0)), nh(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(nh(i + vec3(0,0,1)), nh(i + vec3(1,0,1)), f.x), mix(nh(i + vec3(0,1,1)), nh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {
        // nuvens fofas: luz por cima, azul nas covas, e a borda a perder-se no horizonte
        vec3 q = vMundo + vec3(uTempo * 0.35, 0.0, 0.0), n = normalize(cross(dFdx(vMundo), dFdy(vMundo)));
        float fofo = nn(q * 0.055) * 0.55 + nn(q * 0.14 + 3.7) * 0.30 + nn(q * 0.38) * 0.15;
        float luz = smoothstep(0.28, 0.68, fofo) * 0.75 + 0.25 * abs(n.y), longe = smoothstep(50.0, 165.0, length(vMundo.xz - cameraPosition.xz));
        vec3 dia = mix(mix(vec3(0.50, 0.60, 0.95), vec3(1.10, 1.05, 1.02), luz), vec3(0.66, 0.74, 0.98), longe);
        vec3 noi = mix(mix(vec3(0.05, 0.06, 0.18), vec3(0.24, 0.27, 0.50), luz), vec3(0.12, 0.10, 0.28), longe);
        gl_FragColor = vec4(mix(dia, noi, clamp(uNoite, 0.0, 1.0)), 0.94);
      }
    `,
  })

  adicionarMalha(T, grupo, bRocha.construirGeo(T), matRocha, 'celeste-ilhas-rocha', rec)
  adicionarMalha(T, grupo, bRelva.construirGeo(T), matRelva, 'celeste-ilhas-relva', rec)
  adicionarMalha(T, grupo, bCascata.construirGeo(T), matCascata, 'celeste-cascatas', rec)
  adicionarMalha(T, grupo, bNuvem.construirGeo(T), matNuvem, 'celeste-mar-nuvens', rec)

  // === 3. PÁSSAROS PLANANDO AO LONGE ENTRE AS ILHAS (24 instâncias) ===
  const passaros = criarParticulasGPU(T, grupo, geoPassaro(T, COR_AVE_B, COR_AVE_A), 24, {
    nome: 'celeste-passaros',
    seed: 1021,
    modo: 'circula',
    rMin: 34,
    rMax: 118,
    yMin: 12,
    yMax: 44,
    escMin: 0.95,
    escMax: 1.65,
    velCiclo: 0.11,
    ampY: 2.2,
    corDia: [1.0, 0.96, 0.88],
    corNoite: [0.46, 0.58, 0.78],
    alfaDia: 0.98,
    alfaNoite: 0.82,
    depthWrite: true,
  }, rec)

  let tempoSuave = 0
  function atualizar(_t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)
    const calmo = Boolean(estado?.calmo)
    tempoSuave += d * (calmo ? 0.38 : 1.0)
    uTempo.value = tempoSuave
    uNoite.value = noite
    passaros.atualizar(d, noite, calmo)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, liberar: () => rec.liberar() }
}
