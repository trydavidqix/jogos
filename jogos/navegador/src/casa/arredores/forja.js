// Arredores da ilha Coração Vulcânico / Forja (20 a 160 m):
// Vulcão imponente com cratera acesa e rios de lava a correr, rochas negras de basalto
// escalonadas, plumas de fumo e faíscas quentes a subir devagar. À noite a lava domina a luz.
// Orçamento: ~7 chamadas, ~32 mil triângulos.
import {
  CX, CZ, BancoArredor, criarRng, hexLin, mistCor, pontoAnel,
  criarMatPintado, adicionarMalha, criarRecursos,
  criarParticulasGPU, geoParticulaSimples, lim, fbm2,
} from './base.js'

const { sin, cos, max, min, PI } = Math

const COR_BASALTO_B = hexLin(0x201d22)
const COR_BASALTO_T = hexLin(0x4b4240)
const COR_FERRUGEM = hexLin(0x6e3a28)
const COR_CINZA = hexLin(0x3a3538)
const COR_LAVA_A = hexLin(0xd43e14)
const COR_LAVA_B = hexLin(0xffa634)

/** Constrói os arredores do Coração Vulcânico (forja). */
export function criarArredoresForja(T) {
  const grupo = new T.Group()
  grupo.name = 'arredores-forja'
  const rec = criarRecursos()
  const rng = criarRng(804)
  const uNoite = { value: 0 }
  const uTempo = { value: 0 }

  const bRocha = new BancoArredor()
  const bLava = new BancoArredor()

  // === 1. VULCÃO PRINCIPAL COM CRATERA ABERTA (fundo-norte, dist = 108 m, altura ~68 m) ===
  const [vx, vz] = pontoAnel(1.48, 108)
  const nuV = 28, nvV = 12
  bRocha.addGrade(nuV, nvV, (u, v) => {
    // v = 0 base larga (r = 56 m), v = 0,84 borda dentada da cratera (r = 16 m), v = 1 fundo interno da cratera
    const th = u * PI * 2
    const n = fbm2(cos(th) * 2.4 + 3.1, sin(th) * 2.4 + v * 3.0)
    let r, y
    if (v <= 0.84) {
      const f = v / 0.84
      r = 56 * (1 - f * 0.70) * (1 + n * 0.16)
      y = -3.0 + Math.pow(max(0.0001, f), 1.12) * 68 + n * 4.5 * f
    } else {
      const f = (v - 0.84) / 0.16
      r = 16.8 * (1 - f * 0.62)
      y = 65 - f * 12 + n * 2.0
    }
    return [vx + cos(th) * r, y, vz - sin(th) * r]
  }, (u, v, _x, y) => {
    const borda = lim((y - 54) / 14)
    const base = mistCor(COR_BASALTO_B, COR_BASALTO_T, lim(y / 65))
    return v > 0.80 ? mistCor(base, COR_FERRUGEM, 0.55 + borda * 0.35) : mistCor(base, COR_FERRUGEM, (sin(u * PI * 10) * 0.5 + 0.5) * 0.18)
  }, true)

  // Lago de magma brilhante no fundo da cratera do vulcão
  bLava.addGrade(12, 3, (u, v) => {
    const th = u * PI * 2
    const r = max(0.2, v * 14.5)
    return [vx + cos(th) * r, 55.2 + sin(th * 3) * 0.4, vz - sin(th) * r]
  }, (_u, v) => mistCor(COR_LAVA_B, COR_LAVA_A, v * 0.85), false)

  // 3 rios de lava escorrendo pelas encostas do vulcão em direção à frente
  const angRios = [4.15, 4.65, 5.15]
  for (let i = 0; i < angRios.length; i++) {
    const a0 = angRios[i]
    const pts = []
    const largs = []
    for (let k = 0; k <= 10; k++) {
      const f = k / 10
      const a = a0 + sin(f * PI * 2 + i) * 0.18
      const r = 16.5 + f * 44
      const y = 62.5 * (1 - f) + 1.0 + sin(f * PI) * 2.5
      pts.push([vx + cos(a) * r, y, vz - sin(a) * r])
      largs.push(3.2 + sin(f * PI) * 2.6 + (1 - f) * 1.4)
    }
    bLava.addFita(pts, largs, (t) => mistCor(COR_LAVA_B, COR_LAVA_A, t * 0.6), 'horizontal')
  }

  // === 2. CINTURÃO DE ROCHAS NEGRAS, COLUNAS DE BASALTO E VEIOS DE LAVA (24 a 145 m) ===
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * PI * 2 + (rng() - 0.5) * 0.16
    const dist = 25 + (i % 4) * 26 + rng() * 14
    const [rx, rz] = pontoAnel(a, dist)
    const tam = 5.5 + (dist / 120) * 16 + rng() * 5
    const alt = 7.0 + (dist / 110) * 26 + rng() * 8
    bRocha.addRocha(rx, -2.0, rz, tam, alt, tam * (0.78 + rng() * 0.36),
      COR_BASALTO_B, i % 3 === 0 ? COR_FERRUGEM : COR_BASALTO_T, 40 + i * 7, 9, 6, 0.32, { crista: 0.62 })
  }
  // Colunas prismáticas de basalto agrupadas perto da borda (24..46 m)
  for (let i = 0; i < 14; i++) {
    const a = -0.3 + i * 0.44
    const [bx, bz] = pontoAnel(a, 24 + (i % 3) * 7.5)
    for (let c = 0; c < 3; c++) {
      const ox = (c - 1) * 1.6, oz = ((c * 7) % 3 - 1) * 1.4
      const hC = 4.2 + rng() * 7.5
      bRocha.addTuboOrg([[bx + ox, -1.5, bz + oz], [bx + ox, hC, bz + oz]], [1.15, 1.05], 6,
        (t) => mistCor(COR_BASALTO_B, COR_CINZA, t), { rug: 0.06, seed: 120 + i * 3 + c })
    }
  }
  // Rios / fendas de lava baixos serpenteando ao redor entre 24 e 68 m
  for (let i = 0; i < 4; i++) {
    const aIni = -2.4 + i * 1.55
    const pts = []
    for (let k = 0; k <= 8; k++) {
      const f = k / 8
      const [lx, lz] = pontoAnel(aIni + f * 0.85, 27 + f * 36 + sin(f * PI * 2) * 4)
      pts.push([lx, 0.35 + f * 0.5, lz])
    }
    bLava.addFita(pts, [2.6, 3.8, 3.4, 2.8, 3.6, 3.0, 2.4, 2.0, 1.4],
      (t) => mistCor(COR_LAVA_B, COR_LAVA_A, 0.25 + 0.5 * sin(t * PI)), 'horizontal')
  }

  const matRocha = criarMatPintado(T, uNoite, {
    escala: 0.07, manchas: 0.30, roughness: 0.92, tintaNoite: [0.30, 0.22, 0.26], chave: 'arr-forja-rocha',
  })

  // Shader contínuo e acolhedor de lava fluindo (sem clarões rápidos; aquece ainda mais à noite!)
  const matLava = new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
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
        float fluxo = vUv.y * 8.0 - uTempo * 0.32;
        float veio = sin(fluxo + sin(vUv.x * 9.0 + uTempo * 0.25) * 1.4) * 0.5 + 0.5;
        float centro = sin(vUv.x * 3.14159);
        float calor = smoothstep(0.15, 0.92, veio * 0.6 + centro * 0.55);
        vec3 crosta = vec3(0.26, 0.08, 0.05);
        vec3 brasa = vec3(0.95, 0.36, 0.08);
        vec3 ouro = vec3(1.18, 0.78, 0.26);
        vec3 cor = mix(crosta, mix(brasa, ouro, calor), 0.35 + calor * 0.65);
        cor *= (0.95 + clamp(uNoite, 0.0, 1.0) * 0.48);
        gl_FragColor = vec4(cor, 1.0);
      }
    `,
  })

  adicionarMalha(T, grupo, bRocha.construirGeo(T), matRocha, 'forja-vulcao-rochas', rec)
  adicionarMalha(T, grupo, bLava.construirGeo(T), matLava, 'forja-rios-lava', rec)

  // === 3. PLUMA DE FUMO ESCURO-QUENTE SUBINDO DO VULCÃO (22 nuvens suaves) ===
  const fumo = criarParticulasGPU(T, grupo, geoParticulaSimples(T, 5.2, 3.8, 5.2, hexLin(0x524644)), 22, {
    nome: 'forja-fumo',
    seed: 811,
    modo: 'sobe',
    rMin: 95,
    rMax: 122,
    yMin: 60,
    yMax: 112,
    escMin: 0.75,
    escMax: 1.85,
    velCiclo: 0.035,
    ampX: 7.5,
    corDia: [0.46, 0.38, 0.36],
    corNoite: [0.34, 0.20, 0.18],
    alfaDia: 0.52,
    alfaNoite: 0.44,
  }, rec)
  // Centraliza o fumo sobre a cratera do vulcão (ajusta aCentro para perto de vx, vz!)
  const aCF = fumo.mesh.geometry.getAttribute('aCentro')
  for (let i = 0; i < 22; i++) {
    const a = rng() * PI * 2, d = rng() * 11
    aCF.setXYZ(i, vx + cos(a) * d, 62 + rng() * 44, vz + sin(a) * d)
  }
  aCF.needsUpdate = true

  // === 4. FAÍSCAS QUENTES SUBINDO DEVAGAR POR TODA A VOLTA (88 instâncias) ===
  const faiscas = criarParticulasGPU(T, grupo, geoParticulaSimples(T, 0.10, 0.16, 0.10, hexLin(0xffb848)), 88, {
    nome: 'forja-faiscas',
    seed: 829,
    modo: 'sobe',
    rMin: 4,
    rMax: 68,
    yMin: 0.6,
    yMax: 28,
    escMin: 0.55,
    escMax: 1.45,
    velCiclo: 0.055,
    ampX: 2.6,
    corDia: [1.0, 0.68, 0.26],
    corNoite: [1.32, 0.84, 0.34],
    alfaDia: 0.68,
    alfaNoite: 0.96,
    aditivo: true,
  }, rec)

  let tempoSuave = 0
  function atualizar(_t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)
    const calmo = Boolean(estado?.calmo)
    tempoSuave += d * (calmo ? 0.38 : 1.0)
    uTempo.value = tempoSuave
    uNoite.value = noite
    fumo.atualizar(d, noite, calmo)
    faiscas.atualizar(d, noite, calmo)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, liberar: () => rec.liberar() }
}
