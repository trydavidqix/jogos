// Flores gigantes e relva alta para "Olhos de bicho" (O Segredo das Oito Ilhas):
// 1) criarFlores(T, lista): até 220 flores gigantes (altura 0,9..1,6 m, corola 0,45..0,7 m) em
//    InstancedMesh (máx. 10 chamadas <= 12). Cinco tipos bem diferentes: 0 margarida, 1 papoila,
//    2 campânula, 3 girassol, 4 lavanda. Pétalas com espessura, nervuras, contraluz e balanço ao vento.
//    estado: { uv 0..1, cheias: Set }. Em uv = 0, alvo true/false são 100% iguais; em uv = 1,
//    pétalas viram violeta/azul/branco e SÓ alvo = true revela anéis e raios luminosos para o centro!
//    Devolve também pouso(i) -> { x, y, z } no mundo.
// 2) criarRelvaAlta(T, lista): lâminas de relva curvas e trevos de perto (0,3..0,8 m) em 2 InstancedMesh.
import {
  BancoOlhos, criarRng, hexLin, mistCor, lim, criarColetor,
} from './base.js'

const { sin, cos, abs, max, min, hypot, atan2, PI } = Math

const COR_CAULE_B = hexLin(0x2d5422)
const COR_CAULE_T = hexLin(0x5a8c38)
const COR_FOLHA_S = hexLin(0x366428)
const COR_FOLHA_C = hexLin(0x76aa46)
const COR_FOLHA_PR = hexLin(0x628a6e) // prata-verde da lavanda
const COR_BRANCO = hexLin(0xf8f4e8)
const COR_CREME = hexLin(0xe8dcbe)
const COR_OURO = hexLin(0xf0b224)
const COR_OURO_E = hexLin(0xb86e14)
const COR_PAP_B = hexLin(0x3a1012)
const COR_PAP_M = hexLin(0xc8241e)
const COR_PAP_P = hexLin(0xf24e32)
const COR_CAMP_B = hexLin(0x4b58b4)
const COR_CAMP_P = hexLin(0x9caaf4)
const COR_GIRA_C = hexLin(0x4a2c16)
const COR_GIRA_B = hexLin(0xd88814)
const COR_GIRA_P = hexLin(0xfad238)
const COR_LAV_B = hexLin(0x52348c)
const COR_LAV_P = hexLin(0xa27ee0)

/** Adiciona folha curva de caule com nervura central. */
function addFolhaCaule(b, x, y, z, yaw, comp, larg, corB, corP) {
  b.addPetala(x, y, z, yaw, -0.35, comp, larg, 0.012, 0.24, corB, corP)
}

/** Calcula e adiciona atributo aCorola (vec2: raio 0..1 do centro, ângulo 0..2PI) para o shader UV! */
function anexarAtributoCorola(T, geo, centro, raioMax) {
  const pos = geo.getAttribute('position')
  const n = pos.count
  const arr = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const dx = pos.getX(i) - centro[0]
    const dy = pos.getY(i) - centro[1]
    const dz = pos.getZ(i) - centro[2]
    const r = lim(hypot(dx, dz, dy * 0.45) / max(0.05, raioMax), 0, 1)
    const ang = atan2(dz, dx)
    arr[i * 2] = r
    arr[i * 2 + 1] = ang
  }
  geo.setAttribute('aCorola', new T.BufferAttribute(arr, 2))
  return geo
}

/** Constrói geometria (caule + corola) e centro de pouso local para cada um dos 5 tipos de flor. */
function construirTipoFlor(T, tipo) {
  const bCaule = new BancoOlhos()
  const bCorola = new BancoOlhos()
  let centro = [0, 1.15, 0]
  let raioCor = 0.30

  if (tipo === 0) {
    // 0 — MARGARIDA (altura ~1,18 m, corola ~0,62 m, 16 pétalas espessas brancas + miolo ouro!)
    centro = [0.06, 1.18, 0.04]
    raioCor = 0.31
    bCaule.addTubo([[0, -0.04, 0], [0.02, 0.42, 0.01], [0.05, 0.85, 0.03], [0.06, 1.14, 0.04]],
      [0.024, 0.020, 0.017, 0.015], 8, (t) => mistCor(COR_CAULE_B, COR_CAULE_T, t))
    addFolhaCaule(bCaule, 0.02, 0.32, 0.01, 0.4, 0.32, 0.13, COR_FOLHA_S, COR_FOLHA_C)
    addFolhaCaule(bCaule, 0.03, 0.54, 0.02, 2.5, 0.28, 0.12, COR_FOLHA_S, COR_FOLHA_C)
    addFolhaCaule(bCaule, 0.04, 0.72, 0.03, -1.5, 0.24, 0.10, COR_FOLHA_S, COR_FOLHA_C)
    // Cálice verde sob a corola
    bCaule.addElipsoide(centro[0], centro[1] - 0.035, centro[2], 0.12, 0.045, 0.12, () => COR_CAULE_T, { segU: 10, segV: 6 })
    // Miolo dourado fofo
    bCorola.addElipsoide(centro[0], centro[1] + 0.015, centro[2], 0.125, 0.058, 0.125,
      (_u, v) => mistCor(COR_OURO, COR_OURO_E, v * 0.75), { segU: 14, segV: 8, rug: 0.08, seed: 2.1 })
    // 16 pétalas brancas com nervura suave e espessura real
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2
      bCorola.addPetala(
        centro[0] + sin(a) * 0.095, centro[1], centro[2] + cos(a) * 0.095,
        a, -0.06 + (i % 2) * 0.08, 0.23, 0.074, 0.014, 0.14, COR_CREME, COR_BRANCO, null, 1,
      )
    }
  } else if (tipo === 1) {
    // 1 — PAPOILA (altura ~1,26 m, corola ~0,58 m, 4 pétalas grandes escarlate em taça + sementes!)
    centro = [-0.06, 1.24, 0.05]
    raioCor = 0.29
    bCaule.addTubo([[0, -0.04, 0], [-0.02, 0.45, 0.03], [-0.05, 0.90, 0.05], [-0.06, 1.20, 0.05]],
      [0.022, 0.018, 0.015, 0.014], 8, (t) => mistCor(COR_CAULE_B, COR_CAULE_T, t))
    addFolhaCaule(bCaule, -0.02, 0.36, 0.02, 1.0, 0.34, 0.14, COR_FOLHA_S, COR_FOLHA_C)
    addFolhaCaule(bCaule, -0.04, 0.64, 0.04, -1.8, 0.28, 0.12, COR_FOLHA_S, COR_FOLHA_C)
    // Cápsula escura central + coroa de estames
    bCorola.addElipsoide(centro[0], centro[1] + 0.035, centro[2], 0.072, 0.068, 0.072, () => COR_PAP_B, { segU: 12, segV: 8, rug: 0.07 })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2
      bCorola.addTubo([
        [centro[0] + sin(a) * 0.055, centro[1] + 0.01, centro[2] + cos(a) * 0.055],
        [centro[0] + sin(a) * 0.095, centro[1] + 0.075, centro[2] + cos(a) * 0.095],
      ], [0.006, 0.010], 5, (t) => mistCor(COR_PAP_B, COR_OURO, t))
    }
    // 4 pétalas largas onduladas formando taça aberta
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.35
      bCorola.addPetala(
        centro[0] + sin(a) * 0.03, centro[1] + (i % 2) * 0.012, centro[2] + cos(a) * 0.03,
        a, -0.44, 0.31, 0.30, 0.013, 0.26, COR_PAP_B, i % 2 ? COR_PAP_P : COR_PAP_M, COR_PAP_M, 2,
      )
    }
  } else if (tipo === 2) {
    // 2 — CAMPÂNULA (altura ~1,38 m, haste arqueada com sino azul-lavanda de 5 pontas viradas!)
    centro = [0.03, 1.18, 0.16]
    raioCor = 0.26
    bCaule.addTubo([[0, -0.04, 0], [0.01, 0.55, 0.02], [0.02, 1.12, 0.05], [0.03, 1.40, 0.11], [0.03, 1.34, 0.16]],
      [0.022, 0.018, 0.015, 0.012, 0.014], 8, (t) => mistCor(COR_CAULE_B, COR_CAULE_T, t))
    addFolhaCaule(bCaule, 0.01, 0.34, 0.02, -0.7, 0.30, 0.11, COR_FOLHA_S, COR_FOLHA_C)
    addFolhaCaule(bCaule, 0.02, 0.66, 0.03, 1.7, 0.26, 0.10, COR_FOLHA_S, COR_FOLHA_C)
    // Sino canelado aberto de 5 pétalas curvadas para fora
    bCorola.addSuperficie(20, 10, (u, v) => {
      const th = u * PI * 2
      const lobo = 1 + 0.14 * cos(th * 5) * v * v
      const r = (0.045 + 0.215 * Math.pow(max(0.0001, v), 0.72)) * lobo
      const y = centro[1] + 0.16 - v * 0.28 + sin(v * PI) * 0.03
      return [centro[0] + cos(th) * r, y, centro[2] - sin(th) * r]
    }, (u, v) => mistCor(COR_CAMP_B, COR_CAMP_P, lim(v * 0.9 + 0.1 * sin(u * PI * 10))))
    // Estames internos dourados convidando a abelha
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2
      bCorola.addTubo([
        [centro[0], centro[1] + 0.12, centro[2]],
        [centro[0] + sin(a) * 0.045, centro[1] - 0.03, centro[2] + cos(a) * 0.045],
      ], [0.008, 0.014], 5, () => COR_OURO)
    }
  } else if (tipo === 3) {
    // 3 — GIRASSOL (altura ~1,52 m, corola ~0,68 m, disco de sementes + 20 pétalas ouro em 2 camadas!)
    centro = [0.04, 1.50, 0.06]
    raioCor = 0.35
    bCaule.addTubo([[0, -0.05, 0], [0.02, 0.52, 0.02], [0.04, 1.05, 0.04], [0.04, 1.44, 0.06]],
      [0.038, 0.032, 0.028, 0.026], 9, (t) => mistCor(COR_CAULE_B, COR_CAULE_T, t))
    addFolhaCaule(bCaule, 0.02, 0.42, 0.02, 0.5, 0.42, 0.22, COR_FOLHA_S, COR_FOLHA_C)
    addFolhaCaule(bCaule, 0.03, 0.78, 0.03, -2.2, 0.38, 0.20, COR_FOLHA_S, COR_FOLHA_C)
    addFolhaCaule(bCaule, 0.04, 1.08, 0.04, 2.1, 0.30, 0.16, COR_FOLHA_S, COR_FOLHA_C)
    bCaule.addElipsoide(centro[0], centro[1] - 0.04, centro[2], 0.21, 0.06, 0.21, () => COR_CAULE_T, { segU: 12, segV: 6 })
    // Disco central de sementes com textura orgânica
    bCorola.addElipsoide(centro[0], centro[1] + 0.02, centro[2], 0.195, 0.062, 0.195,
      (_u, v) => mistCor(COR_GIRA_C, COR_GIRA_B, v * 0.55), { segU: 16, segV: 8, rug: 0.10, seed: 5.5 })
    // 20 pétalas douradas em 2 anéis alternados
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * PI * 2
      const seg = i % 2
      bCorola.addPetala(
        centro[0] + sin(a) * 0.16, centro[1] + seg * 0.012, centro[2] + cos(a) * 0.16,
        a, -0.05 + seg * 0.14, 0.21, 0.095, 0.015, 0.16, COR_GIRA_B, COR_GIRA_P,
      )
    }
  } else {
    // 4 — LAVANDA (altura ~1,12 m, espiga aromática roxa de 24 florezinhas + folhas prateadas!)
    centro = [0.02, 1.02, 0.02]
    raioCor = 0.24
    bCaule.addTubo([[0, -0.04, 0], [0.01, 0.40, 0.01], [0.02, 0.78, 0.02], [0.02, 1.14, 0.02]],
      [0.018, 0.015, 0.013, 0.008], 7, (t) => mistCor(COR_CAULE_B, COR_FOLHA_PR, t))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2 + 0.2
      addFolhaCaule(bCaule, 0.01, 0.16 + (i % 3) * 0.14, 0.01, a, 0.28, 0.065, COR_FOLHA_S, COR_FOLHA_PR)
    }
    // 24 florezinhas em andares formando espiga volumosa e reconhecível
    for (let k = 0; k < 24; k++) {
      const f = k / 23
      const a = k * 2.399
      const y = 0.72 + f * 0.44
      const r = (0.095 - f * 0.055) * (1 + 0.15 * sin(f * PI))
      const tam = 0.055 * (1.15 - f * 0.42)
      bCorola.addElipsoide(
        centro[0] + cos(a) * r, y, centro[2] + sin(a) * r,
        tam, tam * 1.25, tam * 0.9,
        (_u, v) => mistCor(COR_LAV_B, COR_LAV_P, lim(v * 0.9 + f * 0.2)), { segU: 7, segV: 5, rotZ: cos(a) * 0.4 },
      )
    }
  }

  const geoCaule = bCaule.construirGeo(T)
  const geoCorola = anexarAtributoCorola(T, bCorola.construirGeo(T), centro, raioCor)
  return { geoCaule, geoCorola, centro }
}

/** Cria material de caule/folha de flor com vento e contraluz (MeshStandardMaterial). */
function criarMatCauleFlor(T, uTempo) {
  const mat = new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.76, metalness: 0.0, side: T.DoubleSide,
  })
  mat.customProgramCacheKey = () => 'olhos-flor-caule-v1'
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTempo = uTempo
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute float aFase;\nuniform float uTempo;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float k = clamp(position.y * 0.8, 0.0, 1.3);
          float w = uTempo * 1.55 + aFase * 6.28318;
          transformed.x += sin(w) * 0.055 * k * k;
          transformed.z += cos(w * 0.83) * 0.042 * k * k; }`)
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      void RE_Caule(const in IncidentLight l, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial mt, inout ReflectedLight rl) {
        RE_Direct_Physical(l, gp, gn, gv, gc, mt, rl);
        float a = clamp(dot(0.0 - gn, l.direction) * 0.7 + 0.3, 0.0, 1.0);
        rl.directDiffuse += l.color * mt.diffuseColor * vec3(1.15, 1.20, 0.45) * RECIPROCAL_PI * a * 0.55;
      }
      #undef RE_Direct
      #define RE_Direct RE_Caule`)
  }
  return mat
}

/** Cria material de corola/pétalas com contraluz, vento e visão UV de abelha! */
function criarMatCorolaFlor(T, uTempo, uUv) {
  const mat = new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.62, metalness: 0.0, side: T.DoubleSide,
  })
  mat.customProgramCacheKey = () => 'olhos-flor-corola-uv-v1'
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTempo = uTempo
    s.uniforms.uUv = uUv
    s.vertexShader = s.vertexShader
      .replace('void main() {', `attribute vec2 aCorola;
        attribute float aAlvo;
        attribute float aCheia;
        attribute float aFase;
        uniform float uTempo;
        varying vec2 vCorola;
        varying float vAlvo;
        varying float vCheia;
        void main() {`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCorola = aCorola;
        vAlvo = aAlvo;
        vCheia = aCheia;
        { float k = clamp(position.y * 0.8, 0.0, 1.3);
          float w = uTempo * 1.55 + aFase * 6.28318;
          transformed.x += sin(w) * 0.055 * k * k;
          transformed.z += cos(w * 0.83) * 0.042 * k * k; }`)
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `uniform float uUv;
        uniform float uTempo;
        varying vec2 vCorola;
        varying float vAlvo;
        varying float vCheia;
        float vGuiaUv = 0.0;
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float uvF = clamp(uUv, 0.0, 1.0);
          float r = vCorola.x;
          float ang = vCorola.y;
          // Em uv = 1 todas as pétalas passam para paleta de abelha (violeta, azul e branco)
          float lum = dot(diffuseColor.rgb, vec3(0.30, 0.58, 0.12));
          vec3 corUv = mix(vec3(0.18, 0.06, 0.42), vec3(0.24, 0.42, 0.96), smoothstep(0.10, 0.68, lum));
          corUv = mix(corUv, vec3(0.92, 0.95, 1.0), smoothstep(0.65, 0.98, r * 0.55 + lum * 0.55));
          // APENAS flores com aAlvo = 1 mostram anéis e raios luminosos apontando para o centro quando uv > 0!
          float aneis = smoothstep(0.45, 0.92, sin(r * 25.13 - uTempo * 1.2) * 0.5 + 0.5);
          float raios = smoothstep(0.55, 0.95, cos(ang * 8.0) * 0.5 + 0.5) * smoothstep(0.12, 0.92, r);
          float centroAlvo = 1.0 - smoothstep(0.08, 0.28, r);
          float padrao = clamp(centroAlvo * 0.95 + aneis * 0.55 + raios * 0.72, 0.0, 1.0);
          vGuiaUv = uvF * vAlvo * padrao * (0.58 + 0.42 * vCheia);
          vec3 alvoCor = mix(vec3(0.35, 0.72, 1.0), vec3(1.0, 0.96, 1.0), centroAlvo * 0.65 + raios * 0.35);
          vec3 corFinalUv = mix(corUv, alvoCor, vGuiaUv * 0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, corFinalUv, uvF); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { totalEmissiveRadiance += vec3(0.52, 0.78, 1.15) * vGuiaUv * 0.95; }`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_Petala(const in IncidentLight l, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial mt, inout ReflectedLight rl) {
          RE_Direct_Physical(l, gp, gn, gv, gc, mt, rl);
          float a = clamp(dot(0.0 - gn, l.direction) * 0.75 + 0.25, 0.0, 1.0);
          float vd = clamp(dot(0.0 - gv, l.direction), 0.0, 1.0);
          rl.directDiffuse += l.color * mt.diffuseColor * vec3(1.24, 1.10, 0.68) * RECIPROCAL_PI * (a * 0.85 + vd * vd * vd * 1.2) * 0.95;
        }
        #undef RE_Direct
        #define RE_Direct RE_Petala`)
  }
  return mat
}

/** 1) Flores gigantes em InstancedMesh (<= 10 chamadas) com visão UV e pouso(i). */
export function criarFlores(T, lista = []) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'flores-gigantes'
  const rng = criarRng(203)

  const itens = Array.isArray(lista) ? lista : []
  const uTempo = { value: 0 }
  const uUv = { value: 0 }
  const matCaule = col.m(criarMatCauleFlor(T, uTempo))
  const matCorola = col.m(criarMatCorolaFlor(T, uTempo, uUv))

  // Agrupa por tipo (0..4) e guarda mapeamento índice global -> (grupoTipo, idxLocal) + ponto pouso(i)
  const porTipo = [[], [], [], [], []]
  const pousos = new Array(itens.length)
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i] || {}
    const tp = ((Math.round(Number(it.tipo) || 0) % 5) + 5) % 5
    porTipo[tp].push({ it, idxGlobal: i })
  }

  const gruposCheias = [] // para atualizar aCheia em O(n) com zero alocações!
  const m4 = new T.Matrix4()
  const quat = new T.Quaternion()
  const eixoY = new T.Vector3(0, 1, 0)
  const pos = new T.Vector3()
  const esc = new T.Vector3()

  for (let tp = 0; tp < 5; tp++) {
    const arr = porTipo[tp]
    if (!arr.length) continue
    const { geoCaule, geoCorola, centro } = construirTipoFlor(T, tp)
    col.g(geoCaule); col.g(geoCorola)

    const n = arr.length
    const fases = new Float32Array(n)
    const alvos = new Float32Array(n)
    const cheias = new Float32Array(n)
    const indicesGlobais = new Int32Array(n)

    for (let k = 0; k < n; k++) {
      const { it, idxGlobal } = arr[k]
      fases[k] = rng()
      alvos[k] = it.alvo ? 1 : 0
      cheias[k] = 1
      indicesGlobais[k] = idxGlobal

      const x = Number.isFinite(it.x) ? it.x : 0
      const y = Number.isFinite(it.y) ? it.y : 0
      const z = Number.isFinite(it.z) ? it.z : 0
      const e = Number.isFinite(it.escala) && it.escala > 0 ? it.escala : 1
      const r = Number.isFinite(it.rumo) ? it.rumo : 0
      // Transforma o centro local da corola para coordenadas do mundo!
      const cr = cos(r), sr = sin(r)
      const lx = centro[0] * e, ly = centro[1] * e, lz = centro[2] * e
      pousos[idxGlobal] = {
        x: x + lx * cr + lz * sr,
        y: y + ly,
        z: z - lx * sr + lz * cr,
      }
    }

    geoCaule.setAttribute('aFase', new T.InstancedBufferAttribute(fases, 1))
    geoCorola.setAttribute('aFase', new T.InstancedBufferAttribute(fases, 1))
    geoCorola.setAttribute('aAlvo', new T.InstancedBufferAttribute(alvos, 1))
    const attrCheia = new T.InstancedBufferAttribute(cheias, 1)
    geoCorola.setAttribute('aCheia', attrCheia)

    const imCaule = new T.InstancedMesh(geoCaule, matCaule, n)
    const imCorola = new T.InstancedMesh(geoCorola, matCorola, n)
    imCaule.name = `flores-caule-t${tp}`
    imCorola.name = `flores-corola-t${tp}`
    imCaule.castShadow = true; imCaule.receiveShadow = true
    imCorola.castShadow = true; imCorola.receiveShadow = true

    for (let k = 0; k < n; k++) {
      const { it } = arr[k]
      const x = Number.isFinite(it.x) ? it.x : 0
      const y = Number.isFinite(it.y) ? it.y : 0
      const z = Number.isFinite(it.z) ? it.z : 0
      const e = Number.isFinite(it.escala) && it.escala > 0 ? it.escala : 1
      const r = Number.isFinite(it.rumo) ? it.rumo : 0
      pos.set(x, y, z)
      quat.setFromAxisAngle(eixoY, r)
      esc.set(e, e, e)
      m4.compose(pos, quat, esc)
      imCaule.setMatrixAt(k, m4)
      imCorola.setMatrixAt(k, m4)
    }
    imCaule.instanceMatrix.needsUpdate = true
    imCorola.instanceMatrix.needsUpdate = true
    grupo.add(imCaule, imCorola)
    gruposCheias.push({ cheias, attrCheia, indicesGlobais })
  }

  function pouso(i) {
    const p = pousos[i]
    return p ? { x: p.x, y: p.y, z: p.z } : { x: 0, y: 1.15, z: 0 }
  }

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    uTempo.value = Number.isFinite(t) ? t : 0
    uUv.value = lim(Number.isFinite(estado?.uv) ? estado.uv : 0)
    const conj = estado?.cheias
    if (conj && typeof conj.has === 'function') {
      for (let g = 0; g < gruposCheias.length; g++) {
        const { cheias, attrCheia, indicesGlobais } = gruposCheias[g]
        let mudou = false
        for (let k = 0; k < cheias.length; k++) {
          const nv = conj.has(indicesGlobais[k]) ? 1 : 0
          if (cheias[k] !== nv) { cheias[k] = nv; mudou = true }
        }
        if (mudou) attrCheia.needsUpdate = true
      }
    }
  }

  atualizar(0, 0, undefined)
  return { grupo, pouso, atualizar, desligar: () => col.desligar() }
}

/** 2) Relva alta curva e trevos de perto (0,3 a 0,8 m) em 2 InstancedMesh com contraluz e vento. */
export function criarRelvaAlta(T, lista = []) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'relva-alta'
  const rng = criarRng(251)
  const itens = Array.isArray(lista) ? lista : []
  const uTempo = { value: 0 }
  const matRelva = col.m(criarMatCauleFlor(T, uTempo))

  // Protótipo 1: Tufo de 9 lâminas de relva curvas com dobra em V (altura ~0,62 m na escala 1)
  const bRelva = new BancoOlhos()
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2 + rng() * 0.4
    const d0 = rng() * 0.14
    const alt = 0.38 + rng() * 0.42
    const dobra = 0.18 + rng() * 0.24
    const larg = 0.036 + rng() * 0.018
    const ca = cos(a), sa = sin(a)
    bRelva.addSuperficie(2, 5, (u, v) => {
      const s = (u - 0.5) * 2
      const w = larg * (1 - v * v * 0.85)
      const av = dobra * v * v
      const x = ca * (d0 + av) - sa * s * w
      const z = sa * (d0 + av) + ca * s * w
      const y = alt * v * (1 - 0.22 * v) - abs(s) * w * 0.18
      return [x, y, z]
    }, (_u, v) => mistCor(COR_CAULE_B, COR_FOLHA_C, lim(v * 1.05)))
  }
  const geoRelva = col.g(bRelva.construirGeo(T))

  // Protótipo 2: Trevo de 3 folhas em coração com marca pálida no centro (~0,34 m)
  const bTrevo = new BancoOlhos()
  bTrevo.addTubo([[0, -0.02, 0], [0.01, 0.16, 0.01], [0, 0.30, 0]], [0.010, 0.008, 0.007], 5, () => COR_CAULE_T)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2
    bTrevo.addPetala(0, 0.30, 0, a, -0.18, 0.16, 0.15, 0.008, 0.18, COR_FOLHA_S, COR_FOLHA_C, COR_CREME)
  }
  const geoTrevo = col.g(bTrevo.construirGeo(T))

  if (itens.length > 0) {
    const nR = itens.length
    const fasesR = new Float32Array(nR)
    for (let i = 0; i < nR; i++) fasesR[i] = rng()
    geoRelva.setAttribute('aFase', new T.InstancedBufferAttribute(fasesR, 1))
    const imRelva = new T.InstancedMesh(geoRelva, matRelva, nR)
    imRelva.name = 'relva-laminas'
    imRelva.receiveShadow = true

    // Um trevo a cada ~3 tufos de relva para riqueza natural de perto
    const trevos = itens.filter((_it, i) => i % 3 === 0)
    const fasesT = new Float32Array(trevos.length)
    for (let i = 0; i < trevos.length; i++) fasesT[i] = rng()
    geoTrevo.setAttribute('aFase', new T.InstancedBufferAttribute(fasesT, 1))
    const imTrevo = new T.InstancedMesh(geoTrevo, matRelva, trevos.length)
    imTrevo.name = 'relva-trevos'
    imTrevo.receiveShadow = true

    const m4 = new T.Matrix4()
    const q = new T.Quaternion()
    const eixoY = new T.Vector3(0, 1, 0)
    const p = new T.Vector3()
    const s = new T.Vector3()

    for (let i = 0; i < nR; i++) {
      const it = itens[i] || {}
      const e = Number.isFinite(it.escala) && it.escala > 0 ? it.escala : 1
      p.set(Number.isFinite(it.x) ? it.x : 0, Number.isFinite(it.y) ? it.y : 0, Number.isFinite(it.z) ? it.z : 0)
      q.setFromAxisAngle(eixoY, Number.isFinite(it.rumo) ? it.rumo : 0)
      s.set(e, e, e)
      m4.compose(p, q, s)
      imRelva.setMatrixAt(i, m4)
    }
    imRelva.instanceMatrix.needsUpdate = true

    for (let i = 0; i < trevos.length; i++) {
      const it = trevos[i] || {}
      const e = (Number.isFinite(it.escala) && it.escala > 0 ? it.escala : 1) * (0.85 + rng() * 0.4)
      const r = (Number.isFinite(it.rumo) ? it.rumo : 0) + 0.9
      p.set((Number.isFinite(it.x) ? it.x : 0) + cos(r) * 0.16, Number.isFinite(it.y) ? it.y : 0, (Number.isFinite(it.z) ? it.z : 0) + sin(r) * 0.16)
      q.setFromAxisAngle(eixoY, r)
      s.set(e, e, e)
      m4.compose(p, q, s)
      imTrevo.setMatrixAt(i, m4)
    }
    imTrevo.instanceMatrix.needsUpdate = true
    grupo.add(imRelva, imTrevo)
  }

  function atualizar(t = 0) {
    uTempo.value = Number.isFinite(t) ? t : 0
  }

  atualizar(0)
  return { grupo, atualizar, desligar: () => col.desligar() }
}
