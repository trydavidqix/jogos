// Peças subaquáticas para "Olhos de bicho" (O Segredo das Oito Ilhas):
// 1) criarOlharPeixe(T): colado à câmera (espaço câmera, FOV 70°, perto 0,02, centro livre):
//    pontas das duas barbatanas peitorais translúcidas com raios a remar nas margens e reflexo
//    leve de escamas nos cantos. estado: { nada 0..1, fase, vira -1..1, parado 0..1 }.
// 2) criarPeixinho(T, cor): peixe de 0,34 m simpático com barbatanas translúcidas e corpo a
//    ondular por shader (vel 0..1, medo 0..1). Usado em ~40 cópias em 5 cores: partilha geometria!
// 3) criarLanterna(T): peixe-lanterna grande (3,2 m), rechonchudo, boca com dentes tortos (cómico!),
//    isca que brilha e varre (procura 0..1), zanga 0..1, sono 0..1.
// 4) criarAnemona(T): anémona de 2,2 m com tentáculos grossos de 1,1 m que se afastam quando
//    estado.dentro = 1 (cabe um peixe no meio!).
import {
  BancoOlhos, criarRng, hexLin, mistCor, lim, mistura, fbm2,
  texBarbatana, criarMatOrganico, malha, criarColetor, criarCachePartilhado,
} from './base.js'

const { sin, cos, abs, max, PI } = Math

const COR_ESCAMAS = hexLin(0xf6b868)
const COR_ESCAMAS_B = hexLin(0x74d8e8)
const COR_OLHO_B = hexLin(0xf8f4e8)
const COR_OLHO_P = hexLin(0x141822)
const COR_BRILHO = hexLin(0xffffff)

const PALETA_PEIXINHOS = [0xf27b38, 0x3ba8d8, 0xf2c83c, 0xe85a78, 0x52c48c]

/** Converte cor (hex, string ou índice 0..4) em hex numérico estável. */
function normalizarCorPeixe(cor) {
  if (typeof cor === 'number' && Number.isFinite(cor)) {
    if (cor >= 0 && cor < PALETA_PEIXINHOS.length && Math.floor(cor) === cor) return PALETA_PEIXINHOS[cor]
    return cor >>> 0
  }
  if (typeof cor === 'string' && cor.startsWith('#')) {
    const v = parseInt(cor.slice(1), 16)
    if (Number.isFinite(v)) return v
  }
  return PALETA_PEIXINHOS[0]
}

/** 1) Olhar do peixe colado à câmera (barbatanas peitorais translúcidas com raios + reflexo de escamas). */
export function criarOlharPeixe(T) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'olhar-peixe'

  const tBarb = col.t(texBarbatana(T))
  const matBarb = col.m(criarMatOrganico(T, {
    map: tBarb, transparent: true, opacity: 0.93, depthWrite: false,
    side: T.DoubleSide, roughness: 0.24, metalness: 0.06, luzPassa: 1.1, chave: 'px-olhar-b',
  }))
  const matReflexo = col.m(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.14, metalness: 0.35,
    transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide,
  }))

  // Duas pontas de barbatanas peitorais com curvatura macia nas margens laterais inferiores
  const barbatanas = [-1, 1].map((lado) => {
    const b = new BancoOlhos()
    b.addSuperficie(26, 28, (u, v) => {
      // u = 0 raiz na margem externa, u = 1 ponta curvada entrando de leve na borda
      const larg = (0.042 + 0.048 * sin(u * PI * 0.85))
      const x = -lado * u * 0.095
      const y = (v - 0.5) * larg * (1 + 0.05 * sin(v * 40) * u) + sin(u * PI) * 0.008
      const z = -u * 0.045 + sin(v * PI) * 0.010 + 0.0016 * sin(v * PI * 14) * u
      return [x, y, z]
    }, (u, v) => mistCor(mistCor(COR_ESCAMAS, COR_ESCAMAS_B, u * 0.5), u > 0.9 ? hexLin(0x24120c) : COR_ESCAMAS_B, u > 0.82 ? 0.9 : 0.35 + 0.35 * sin(v * PI * 14)), { inverter: lado > 0 })
    const g = col.g(b.construirGeo(T))
    const pivo = new T.Group()
    pivo.position.set(lado * 0.132, -0.068, -0.142)
    pivo.add(malha(T, g, matBarb, `olhar-barb-${lado}`, false))
    grupo.add(pivo)
    return { pivo, lado }
  })

  // Reflexo muito discreto de escamas iridescentes nos cantos inferiores externos (nunca no centro!)
  const bEsc = new BancoOlhos()
  for (const lado of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      bEsc.addElipsoide(
        lado * (0.125 + k * 0.008), -0.088 + (k % 2) * 0.010, -0.108 - k * 0.006,
        0.014, 0.010, 0.003,
        () => (k % 2 ? COR_ESCAMAS : COR_ESCAMAS_B), { segU: 8, segV: 5, rotY: -lado * 0.55 },
      )
    }
  }
  const escamasM = false && malha(T, col.g(bEsc.construirGeo(T)), matReflexo, 'olhar-peixe-escamas', false)

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const nada = lim(Number.isFinite(estado?.nada) ? estado.nada : 0.4)
    const fase = Number.isFinite(estado?.fase) ? estado.fase : tt * 5.0
    const vira = lim(Number.isFinite(estado?.vira) ? estado.vira : 0, -1, 1)
    const parado = lim(Number.isFinite(estado?.parado) ? estado.parado : 0)

    for (let i = 0; i < 2; i++) {
      const { pivo, lado } = barbatanas[i]
      // Remada fluida ao nadar; abanar delicado e calmo quando parado
      const remo = sin(fase + (lado > 0 ? 0.2 : PI + 0.2)) * (0.28 + nada * 0.35) * (1 - parado * 0.55)
      const flut = sin(tt * 3.4 + lado * 1.3) * 0.22 * parado
      const freioVira = (lado * vira > 0 ? 0.38 : -0.14) * abs(vira)
      pivo.position.set(
        lado * (0.132 - abs(remo) * 0.008),
        -0.080 + sin(tt * 2.6 + lado) * 0.004,
        -0.142 - remo * 0.014,
      )
      pivo.rotation.set(
        0.18 + remo * 0.55 + flut * 0.4,
        -lado * (0.28 + freioVira + remo * 0.72),
        lado * (0.15 + flut * 0.35),
      )
    }
    matReflexo.opacity = 0.16 + 0.08 * (sin(tt * 2.2) * 0.5 + 0.5)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar: () => col.desligar() }
}

// === CACHE PARTILHADO DA GEOMETRIA DO PEIXINHO (~40 cópias em 5 cores!) ===
const cacheGeoPeixinho = criarCachePartilhado((T) => {
  const col = criarColetor()
  const tBarb = col.t(texBarbatana(T))

  // 1) Corpo rechonchudo aerodinâmico de 0,34 m (focinho +z = +0,16, raiz cauda -z = -0,10)
  const bCorpo = new BancoOlhos()
  bCorpo.addSuperficie(28, 26, (u, v) => {
    const th = u * PI * 2, phi = v * PI
    const sp = sin(phi), cp = cos(phi)
    // v = 0 focinho (+0,155), v = 1 raiz da cauda (-0,115)
    const z = 0.02 + cp * 0.135
    const afil = v > 0.5 ? 1 - (v - 0.5) * 0.72 : 1
    const rx = 0.042 * sp * afil
    const ry = 0.068 * sp * (1 - 0.38 * v * v)
    return [cos(th) * rx, sin(th) * ry, z]
  }, (u, v) => {
    // Barriga mais clara, lombo mais saturado + risca suave lateral
    const s = sin(u * PI * 2)
    const barra = abs(v - 0.42) < 0.09 ? 0.92 : 1.0
    const base = s < -0.2 ? hexLin(0xf8eedc) : hexLin(0xffffff)
    return [base[0] * barra, base[1] * barra, base[2] * barra]
  })

  // Olhos simpáticos grandes dos dois lados do focinho com brilho
  const bOlhos = new BancoOlhos()
  for (const sx of [-1, 1]) {
    bOlhos.addElipsoide(sx * 0.032, 0.018, 0.096, 0.014, 0.017, 0.016, () => COR_OLHO_B, { segU: 10, segV: 7 })
    bOlhos.addElipsoide(sx * 0.041, 0.018, 0.100, 0.008, 0.010, 0.009, () => COR_OLHO_P, { segU: 8, segV: 6 })
    bOlhos.addElipsoide(sx * 0.046, 0.023, 0.105, 0.003, 0.0035, 0.003, () => COR_BRILHO, { segU: 6, segV: 4 })
  }

  // 2) Barbatanas translúcidas (cauda bifurcada até z = -0,185 -> 0,34 m total, dorsal + 2 peitorais!)
  const bBarb = new BancoOlhos()
  // Cauda bifurcada graciosa
  bBarb.addSuperficie(6, 6, (u, v) => {
    // u = 0 raiz (-0,095), u = 1 ponta (-0,185)
    const z = -0.095 - u * 0.092
    const entalhe = 1 - u * 0.38 * (1 - abs((v - 0.5) * 2))
    const y = (v - 0.5) * (0.042 + u * 0.135)
    return [0, y, -0.095 - u * 0.092 * entalhe]
  }, () => hexLin(0xffffff))
  // Dorsal arqueada em cima
  bBarb.addSuperficie(6, 4, (u, v) => {
    const z = 0.055 - u * 0.125
    const y = 0.056 + v * 0.052 * sin(u * PI * 0.85 + 0.2)
    return [0, y, z]
  }, () => hexLin(0xffffff))
  // Duas peitorais laterais
  for (const sx of [-1, 1]) {
    bBarb.addSuperficie(5, 4, (u, v) => [
      sx * (0.036 + u * 0.058),
      -0.014 + (v - 0.5) * 0.038 * (0.4 + 0.6 * u),
      0.045 - u * 0.042,
    ], () => hexLin(0xffffff), { inverter: sx < 0 })
  }

  const matOlho = col.m(new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.10, metalness: 0.08 }))
  return {
    col, tBarb, matOlho,
    geoCorpo: col.g(bCorpo.construirGeo(T)),
    geoOlhos: col.g(bOlhos.construirGeo(T)),
    geoBarb: col.g(bBarb.construirGeo(T)),
  }
})

/** Aplica ondulação corporal senoidal em shader ao peixinho (MeshStandardMaterial com uniforms próprios). */
function aplicarOndaPeixe(mat, uFase, uAmp, chave) {
  mat.customProgramCacheKey = () => `olhos-peixinho-onda-${chave}`
  mat.onBeforeCompile = (s) => {
    s.uniforms.uFase = uFase
    s.uniforms.uAmp = uAmp
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'uniform float uFase;\nuniform float uAmp;\nvarying vec3 vPeixe;\nvoid main() {\nvPeixe = position;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float atras = clamp((0.14 - position.z) / 0.32, 0.0, 1.0);
          transformed.x += sin(uFase - atras * 4.8) * uAmp * atras * atras; }`)
    // Pele pintada: barriga clara, dorso escuro, duas faixas com contorno, escamas, guelra e boca
    if (chave === 'c') s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'varying vec3 vPeixe;\nvoid main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p = vPeixe; vec3 creme = vec3(.95, .86, .68);
          diffuseColor.rgb *= mix(1.0, .45, smoothstep(.015, .06, p.y));
          vec2 q = vec2(p.z * 88.0, p.y * 96.0); q.x += mod(floor(q.y), 2.0) * .5;
          float esc = length(vec2(fract(q.x) - .5, fract(q.y) - .1)); float corpo = smoothstep(.075, .06, p.z);
          diffuseColor.rgb *= 1.0 - .28 * corpo * smoothstep(.50, .66, esc);
          diffuseColor.rgb = mix(diffuseColor.rgb, creme, .8 * smoothstep(-.012, -.045, p.y));
          float dobra = p.y * p.y * 3.0;
          float f = min(abs(p.z - .048 + dobra), abs(p.z + .040 + dobra) + .003);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .035, .05), smoothstep(.0165, .0145, f));
          diffuseColor.rgb = mix(diffuseColor.rgb, creme, smoothstep(.0125, .0105, f));
          float g = abs(length(vec2(p.z - .098, p.y)) - .034); diffuseColor.rgb *= 1.0 - .45 * smoothstep(.0028, .0008, g) * step(p.z, .086);
          diffuseColor.rgb *= 1.0 - .7 * smoothstep(.0028, .0010, abs(p.y + .006 - (.155 - p.z) * .35)) * step(.136, p.z); }`)
  }
  return mat
}

/** 2) Peixinho de 0,34 m simpático com corpo a ondular por shader (geometria partilhada em ~40 cópias). */
export function criarPeixinho(T, cor = 0) {
  const c = cacheGeoPeixinho.adquirir(T)
  const colLocal = criarColetor()
  const corHex = normalizarCorPeixe(cor)
  const uFase = { value: 0 }
  const uAmp = { value: 0.016 }

  const matCorpo = colLocal.m(aplicarOndaPeixe(new T.MeshStandardMaterial({
    color: corHex, vertexColors: true, roughness: 0.36, metalness: 0.10,
  }), uFase, uAmp, 'c'))

  const matBarb = colLocal.m(aplicarOndaPeixe(new T.MeshStandardMaterial({
    color: corHex, vertexColors: true,
    ...(c.tBarb ? { map: c.tBarb } : {}),
    transparent: true, opacity: 0.92, depthWrite: false,
    side: T.DoubleSide, roughness: 0.28,
  }), uFase, uAmp, 'b'))

  const grupo = new T.Group()
  grupo.name = 'peixinho'
  grupo.add(
    malha(T, c.geoCorpo, matCorpo, 'peixinho-corpo'),
    malha(T, c.geoOlhos, c.matOlho, 'peixinho-olhos', false),
    malha(T, c.geoBarb, matBarb, 'peixinho-barbatanas', false),
  )

  let fase = 0
  let desligado = false

  function atualizar(_t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.08) : 0
    const vel = lim(Number.isFinite(estado?.vel) ? estado.vel : 0.35)
    const medo = lim(Number.isFinite(estado?.medo) ? estado.medo : 0)
    fase += d * (5.5 + vel * 9.5 + medo * 11.0)
    uFase.value = fase
    uAmp.value = 0.012 + vel * 0.026 + medo * 0.022
  }

  function desligar() {
    if (desligado) return
    desligado = true
    colLocal.desligar()
    cacheGeoPeixinho.liberar()
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar }
}

/** 3) Peixe-lanterna grande (3,2 m), rechonchudo, boca com dentes tortos cómicos e isca luminosa! */
export function criarLanterna(T) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'peixe-lanterna'
  const rng = criarRng(709)

  const COR_PELE_E = hexLin(0x28324a)
  const COR_PELE_M = hexLin(0x465274)
  const COR_PELE_B = hexLin(0x7c869e)
  const COR_BOCA_IN = hexLin(0x6e3642)
  const COR_DENTE = hexLin(0xf4ecd8)
  const COR_ISCA = hexLin(0xffe680)

  const tBarb = col.t(texBarbatana(T))
  const matPele = col.m(criarMatOrganico(T, { roughness: 0.62, metalness: 0.06, ruido: 0.22, escalaR: 2.2, chave: 'lant-pele' }))
  const matOlho = col.m(new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.12 }))
  const matBarb = col.m(criarMatOrganico(T, {
    map: tBarb, transparent: true, opacity: 0.72, depthWrite: false,
    side: T.DoubleSide, roughness: 0.32, luzPassa: 0.75, chave: 'lant-barb',
  }))
  const matIsca = col.m(new T.MeshStandardMaterial({
    color: 0xfff4c2, emissive: 0xffc848, emissiveIntensity: 2.2,
    roughness: 0.18, transparent: true, opacity: 0.94,
  }))

  // 1) Corpo rechonchudo (z = -1,2..+1,25; cauda vai até -1,95 -> ~3,2 m de comprimento total!)
  const bCorpo = new BancoOlhos()
  bCorpo.addSuperficie(72, 54, (u, v) => {
    const th = u * PI * 2, phi = v * PI
    const sp = sin(phi), cp = cos(phi)
    const z = 0.10 + cp * 1.18
    const bochecha = 1 + 0.12 * sin(v * PI) * cos(th * 2)
    const verruga = 1 + 0.035 * fbm2(cos(th) * 3 + z * 3.2, sin(th) * 3 - z * 2.1) + 0.018 * sin(th * 9 + z * 4)
    const rx = 0.88 * sp * bochecha * (1 - 0.35 * v * v) * verruga
    const ry = 0.84 * sp * (1 - 0.28 * v * v) * verruga
    return [cos(th) * rx, 1.05 + sin(th) * ry, z]
  }, (u, v) => {
    const s = sin(u * PI * 2)
    const m = fbm2(cos(u * PI * 2) * 4 + v * 9, sin(u * PI * 2) * 4 - v * 6), barriga = lim(0.5 - s * 1.4)
    return mistCor(mistCor(mistCor(COR_PELE_E, hexLin(0x2f6f86), lim(m * 1.6 - 0.3)), COR_PELE_M, lim(0.55 * (1 - v))), hexLin(0xc9a98c), barriga * 0.75)
  })
  // Interior rosado da boca na frente (+z) + dentes superiores tortinhos e engraçados
  bCorpo.addElipsoide(0, 0.88, 1.08, 0.64, 0.34, 0.32, () => COR_BOCA_IN, { segU: 12, segV: 8 })
  for (let i = 0; i < 7; i++) {
    const a = -0.92 + (i / 6) * 1.84
    const comp = 0.16 + (i % 3) * 0.055
    const torto = (rng() - 0.5) * 0.08
    bCorpo.addTubo([
      [sin(a) * 0.62, 1.04, 1.02 + cos(a) * 0.28],
      [sin(a) * 0.60 + torto, 1.04 - comp, 1.06 + cos(a) * 0.30],
    ], [0.044, 0.008], 6, () => COR_DENTE)
  }
  // Espinhos dorsais macios nas costas (cómicos)
  for (let i = 0; i < 4; i++) {
    bCorpo.addTubo([[0, 1.78 - i * 0.06, 0.32 - i * 0.28], [0, 2.08 - i * 0.08, 0.12 - i * 0.30]], [0.07, 0.018], 6, () => COR_PELE_B)
  }

  // Luzinhas ao longo dos flancos, como nos peixes do fundo
  const bLuz = new BancoOlhos()
  for (const l of [-1, 1]) for (let i = 0; i < 9; i++) {
    const z = 0.72 - i * 0.19, ry = 0.84 * Math.sqrt(max(0, 1 - ((z - 0.10) / 1.18) ** 2)), k = 0.52 + 0.16 * sin(i * 1.1)
    bLuz.addElipsoide(l * ry * 0.98 * sin(PI * k), 1.05 + ry * cos(PI * k), z, 0.040 - i * 0.0022, 0.040 - i * 0.0022, 0.040 - i * 0.0022, () => COR_ISCA, { segU: 10, segV: 7 })
  }

  // 2) Mandíbula inferior articulada com 8 dentes tortos para cima (sorriso bobo!)
  const bMand = new BancoOlhos()
  bMand.addSuperficie(18, 8, (u, v) => {
    const a = (u - 0.5) * PI * 1.25
    const r = 0.68 * (0.55 + 0.45 * v)
    const x = sin(a) * r
    const z = cos(a) * r * 0.88
    const y = -0.18 + v * 0.24 - cos(a) * 0.06
    return [x, y, z]
  }, () => COR_PELE_M)
  for (let i = 0; i < 8; i++) {
    const a = -0.95 + (i / 7) * 1.90
    const comp = 0.18 + ((i * 5) % 3) * 0.065
    const torto = (rng() - 0.5) * 0.09
    bMand.addTubo([
      [sin(a) * 0.62, 0.02, cos(a) * 0.56],
      [sin(a) * 0.60 + torto, 0.04 + comp, cos(a) * 0.58 + 0.04],
    ], [0.048, 0.009], 6, () => COR_DENTE)
  }

  // 3) Olhos redondos expressivos + pálpebras pesadas (sono/zanga!)
  const bOlhos = new BancoOlhos()
  const bPalp = new BancoOlhos()
  for (const sx of [-1, 1]) {
    bOlhos.addElipsoide(sx * 0.56, 1.38, 0.88, 0.19, 0.21, 0.16, () => COR_OLHO_B, { segU: 12, segV: 8 })
    bOlhos.addElipsoide(sx * 0.59, 1.37, 1.00, 0.088, 0.096, 0.055, () => COR_OLHO_P, { segU: 10, segV: 6 })
    bOlhos.addElipsoide(sx * 0.62, 1.43, 1.04, 0.032, 0.034, 0.022, () => COR_BRILHO, { segU: 6, segV: 4 })
    bPalp.addElipsoide(sx * 0.56, 0, 0, 0.21, 0.22, 0.19, () => COR_PELE_M, { segU: 12, segV: 7 })
  }

  // 4) Barbatanas peitorais + cauda larga translúcidas
  const bCauda = new BancoOlhos()
  bCauda.addSuperficie(8, 8, (u, v) => {
    const z = -u * 0.92
    const y = (v - 0.5) * (0.45 + u * 1.15)
    return [sin(u * PI) * 0.06, y, z]
  }, () => COR_PELE_B)
  const bPec = (lado) => {
    const b = new BancoOlhos()
    b.addSuperficie(7, 5, (u, v) => [
      lado * u * 0.62, (v - 0.5) * (0.28 + u * 0.44), -u * 0.24,
    ], () => COR_PELE_B, { inverter: lado < 0 })
    return col.g(b.construirGeo(T))
  }

  // 5) Haste curvada + isca lanterna brilhante pendurada à frente da testa!
  const bHaste = new BancoOlhos()
  bHaste.addTubo([
    [0, 0, 0], [0, 0.58, 0.42], [0, 0.72, 1.02], [0, 0.36, 1.38], [0, 0.08, 1.44],
  ], [0.058, 0.042, 0.032, 0.024, 0.018], 8, () => COR_PELE_B)
  const bBulbo = new BancoOlhos()
  bBulbo.addElipsoide(0, -0.02, 1.44, 0.16, 0.21, 0.16, () => COR_ISCA, { segU: 12, segV: 9 })

  const raiz = new T.Group()
  raiz.add(
    malha(T, col.g(bCorpo.construirGeo(T)), matPele, 'lanterna-corpo'),
    malha(T, col.g(bLuz.construirGeo(T)), matIsca, 'lanterna-luzinhas', false),
    malha(T, col.g(bOlhos.construirGeo(T)), matOlho, 'lanterna-olhos', false),
  )

  const palpebras = new T.Group()
  palpebras.position.set(0, 1.54, 0.89)
  palpebras.add(malha(T, col.g(bPalp.construirGeo(T)), matPele, 'lanterna-palpebras', false))
  raiz.add(palpebras)

  const mandibula = malha(T, col.g(bMand.construirGeo(T)), matPele, 'lanterna-mandibula')
  mandibula.position.set(0, 0.78, 0.68)
  raiz.add(mandibula)

  const cauda = malha(T, col.g(bCauda.construirGeo(T)), matBarb, 'lanterna-cauda', false)
  cauda.position.set(0, 1.05, -1.04)
  const pecE = malha(T, bPec(1), matBarb, 'lanterna-pec-e', false)
  pecE.position.set(0.82, 0.86, 0.18)
  const pecD = malha(T, bPec(-1), matBarb, 'lanterna-pec-d', false)
  pecD.position.set(-0.82, 0.86, 0.18)
  raiz.add(cauda, pecE, pecD)

  const iscaPivo = new T.Group()
  iscaPivo.position.set(0, 1.66, 0.62)
  iscaPivo.add(
    malha(T, col.g(bHaste.construirGeo(T)), matPele, 'lanterna-haste'),
    malha(T, col.g(bBulbo.construirGeo(T)), matIsca, 'lanterna-isca', false),
  )
  raiz.add(iscaPivo)
  grupo.add(raiz)

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const nada = lim(Number.isFinite(estado?.nada) ? estado.nada : 0.4)
    const procura = lim(Number.isFinite(estado?.procura) ? estado.procura : 0.3)
    const zanga = lim(Number.isFinite(estado?.zanga) ? estado.zanga : 0)
    const sono = lim(Number.isFinite(estado?.sono) ? estado.sono : 0)

    const vel = (1 - sono * 0.65) * (1.8 + nada * 2.4 + zanga * 2.2)
    raiz.position.y = sin(tt * 1.4) * 0.08 - sono * 0.14
    raiz.rotation.z = sin(tt * 1.1) * 0.05
    cauda.rotation.y = sin(tt * vel) * (0.20 + nada * 0.25 + zanga * 0.18)
    pecE.rotation.y = -0.35 + sin(tt * vel + 0.5) * 0.35
    pecD.rotation.y = 0.35 - sin(tt * vel + 0.5) * 0.35

    // Mandíbula: boceja relaxada no sono, abre divertida na zanga!
    mandibula.rotation.x = 0.08 + zanga * 0.42 + sono * 0.16 + sin(tt * 1.8) * 0.06

    // Pálpebras: fecham no sono, semicerram na zanga!
    const fecha = lim(0.18 + sono * 0.72 + zanga * 0.32, 0.1, 0.96)
    palpebras.scale.set(1, fecha, 1)
    palpebras.position.y = 1.54 - sono * 0.12 - zanga * 0.06

    // Isca varre de lado quando procura > 0 e pulsa quente (diminui no sono)
    iscaPivo.rotation.set(
      sin(tt * 1.8) * 0.08 + sono * 0.32 - zanga * 0.18,
      sin(tt * (1.4 + procura * 1.8)) * (0.12 + procura * 0.72) * (1 - sono * 0.8),
      0,
    )
    matIsca.emissiveIntensity = (2.1 + procura * 1.1 + zanga * 0.9) * (1 - sono * 0.75) + sin(tt * 3.0) * 0.22
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar: () => col.desligar() }
}

/** 4) Anémona de 2,2 m de largura com tentáculos grossos de 1,1 m que se abrem quando estado.dentro = 1! */
export function criarAnemona(T) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'anemona-mar'
  const rng = criarRng(751)

  const COR_BASE_E = hexLin(0x7c2a4c)
  const COR_BASE_C = hexLin(0xc84e6c)
  const COR_TENT_B = hexLin(0xd8627c)
  const COR_TENT_M = hexLin(0xf092a4)
  const COR_TENT_P = hexLin(0xfce2a8)

  // Base carnuda canelada de ~1,35 m de largura com centro côncavo acolhedor (cabe um peixe no meio!)
  const bBase = new BancoOlhos()
  bBase.addSuperficie(24, 12, (u, v) => {
    const th = u * PI * 2
    const sulco = 1 + 0.07 * sin(th * 12)
    let r, y
    if (v < 0.72) {
      const f = v / 0.72
      r = (0.76 - 0.12 * sin(f * PI) + f * 0.12) * sulco
      y = f * 0.44
    } else {
      // Cova macia no centro para o peixe se abrigar
      const f = (v - 0.72) / 0.28
      r = 0.78 * (1 - f)
      y = 0.44 - sin(f * PI * 0.5) * 0.16
    }
    return [cos(th) * r, y, -sin(th) * r]
  }, (_u, v) => mistCor(COR_BASE_E, COR_BASE_C, lim(v * 1.1)), { inverter: true })

  // 44 tentáculos grossos de ~1,1 m em 2 coroas (com atributo aRaiz para dobrarem para fora em dentro = 1!)
  const bTent = new BancoOlhos()
  const aRaiz = [] // [dirX, dirZ, altura0..1] por vértice!
  const addTent = (ang, raioBase, comp, r0) => {
    const ca = cos(ang), sa = sin(ang)
    const seg = 9, lados = 8
    const pts = []
    const raios = []
    for (let i = 0; i <= seg; i++) {
      const f = i / seg
      const rOut = raioBase + f * 0.42 + f * f * 0.16
      const y = 0.36 + f * comp * 0.92 - f * f * 0.10
      pts.push([ca * rOut, y, sa * rOut])
      raios.push(r0 * (1 - f * 0.42) + (i === seg ? 0.015 : 0))
    }
    const vAntes = bTent.pos.length / 3
    bTent.addTubo(pts, raios, lados, (t) => (t > 0.78 ? mistCor(COR_TENT_M, COR_TENT_P, (t - 0.78) / 0.22) : mistCor(COR_TENT_B, COR_TENT_M, t / 0.78)))
    const vDepois = bTent.pos.length / 3
    for (let k = vAntes; k < vDepois; k++) {
      const py = bTent.pos[k * 3 + 1]
      const h = lim((py - 0.36) / max(0.2, comp * 0.9), 0, 1)
      aRaiz.push(ca, sa, h)
    }
  }

  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI * 2 + (rng() - 0.5) * 0.12
    addTent(a, 0.52 + rng() * 0.12, 1.02 + rng() * 0.18, 0.078 + rng() * 0.014)
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2 + 0.15 + (rng() - 0.5) * 0.14
    addTent(a, 0.34 + rng() * 0.10, 0.96 + rng() * 0.18, 0.072 + rng() * 0.014)
  }

  const geoTent = col.g(bTent.construirGeo(T))
  geoTent.setAttribute('aRaiz', new T.Float32BufferAttribute(aRaiz, 3))

  const uTempo = { value: 0 }
  const uDentro = { value: 0 }
  const matBase = col.m(criarMatOrganico(T, { roughness: 0.68, ruido: 0.18, escalaR: 5.0, chave: 'anem-b' }))
  const matTent = col.m(new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.52, metalness: 0.0,
    emissive: 0xdc7288, emissiveIntensity: 0.14,
  }))
  matTent.customProgramCacheKey = () => 'olhos-anemona-tent-v1'
  matTent.onBeforeCompile = (s) => {
    s.uniforms.uTempo = uTempo
    s.uniforms.uDentro = uDentro
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute vec3 aRaiz;\nuniform float uTempo;\nuniform float uDentro;\nvarying float vH;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vH = aRaiz.z;
        { float k = aRaiz.z * aRaiz.z;
          // Corrente marinha suave + abertura radial para fora quando uDentro -> 1 (abre espaço no meio!)
          float w = uTempo * 1.45 + aRaiz.x * 3.2 + aRaiz.y * 2.7;
          transformed.x += sin(w) * 0.11 * k + aRaiz.x * uDentro * 0.58 * k;
          transformed.z += cos(w * 0.85) * 0.11 * k + aRaiz.y * uDentro * 0.58 * k;
          transformed.y -= uDentro * 0.28 * k; }`)
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'varying float vH;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { totalEmissiveRadiance += vec3(0.45, 0.28, 0.18) * smoothstep(0.65, 1.0, vH); }`)
  }

  grupo.add(
    malha(T, col.g(bBase.construirGeo(T)), matBase, 'anemona-base'),
    malha(T, geoTent, matTent, 'anemona-tentaculos'),
  )

  let dentroSuave = 0
  function atualizar(t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0
    const alvo = lim(Number.isFinite(estado?.dentro) ? estado.dentro : 0)
    dentroSuave += d > 0 ? (alvo - dentroSuave) * Math.min(1, d * 5.0) : (alvo - dentroSuave)
    uTempo.value = Number.isFinite(t) ? t : 0
    uDentro.value = dentroSuave
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, desligar: () => col.desligar() }
}
