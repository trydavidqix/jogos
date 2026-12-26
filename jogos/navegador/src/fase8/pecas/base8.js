// Base local das peças da Fase 8 ("Coração Vulcânico", de O Segredo das Oito Ilhas):
// basalto com fendas de brasa moderada (respeitando mats.brilho), metal forjado, couro gasto,
// âmbar translúcido profundo e materiais partilhados. Zero números negativos colados a sinais em GLSL.
export {
  criarRng, BancoCor, criarQuadro, quadroEm,
  hexLin, mistCor, envelhecer, brilhoVivo,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, mistura, suave, cap, curva3, loftCor, malhaPeca,
} from '../../fase6/pecas/base6.js'
import {
  envelhecer, criarMatPanoCor, criarMatMadeiraCor,
  criarMatCeramica, criarMatFerro,
} from '../../fase6/pecas/base6.js'

/** Basalto vulcânico escuro com veios de brasa moderada controlados por uCalor e uBrilho (sem clarões). */
export function criarMatBasaltoBrasa(T, fatorBrilho = 1) {
  const uCalor = { value: 0.45 }
  const uBrilho = { value: fatorBrilho }
  const m = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.08,
    clearcoat: 0.06,
  })
  m.customProgramCacheKey = () => 'vulcao-basalto-brasa-v1'
  m.onBeforeCompile = (s) => {
    s.uniforms.uCalor = uCalor
    s.uniforms.uBrilho = uBrilho
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vBp;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vBp = transformed;')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec3 vBp; uniform float uCalor, uBrilho;
        float vh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(vh(i), vh(i + vec3(1,0,0)), f.x), mix(vh(i + vec3(0,1,0)), vh(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(vh(i + vec3(0,0,1)), vh(i + vec3(1,0,1)), f.x), mix(vh(i + vec3(0,1,1)), vh(i + vec3(1,1,1)), f.x), f.y), f.z); }
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float n = vn(vBp * 1.8) * 0.65 + vn(vBp * 5.2) * 0.35;
          diffuseColor.rgb *= (0.76 + 0.38 * n); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float n1 = vn(vBp * 1.45 + vec3(2.1, 0.7, 1.3));
          float n2 = vn(vBp * 3.8);
          float fenda = smoothstep(0.08, 0.0, abs(n1 - 0.50)) * (0.55 + 0.45 * n2);
          float forca = (0.24 + 0.56 * uCalor) * uBrilho;
          totalEmissiveRadiance += vec3(0.92, 0.30, 0.05) * (fenda * forca); }`)
  }
  return { mat: m, uCalor, uBrilho }
}

/** Materiais partilhados entre todas as peças da Fase 8 (respeitando mats.brilho). */
export function criarMatsFase8(T, mats = {}) {
  const brilho = Number.isFinite(mats?.brilho) ? mats.brilho : 1
  return {
    brilho,
    basalto: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0.06,
    }), { manchas: 0.42, relevo: 0.36, escala: 1.3 }),
    metalForja: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.44, metalness: 0.68,
    }), { manchas: 0.38, relevo: 0.24, escala: 1.8 }),
    lataOficina: envelhecer(new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.36, clearcoat: 0.38, clearcoatRoughness: 0.28,
    }), { manchas: 0.24, relevo: 0.14, escala: 2.2 }),
    couro: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.02,
    }), { manchas: 0.36, relevo: 0.26, escala: 1.6 }),
    ambar: new T.MeshPhysicalMaterial({
      color: 0x7a2b06, roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.18,
      transparent: true, opacity: 0.64, emissive: 0x6e2002, emissiveIntensity: 0.18 * brilho,
    }),
    madeira: criarMatMadeiraCor(T, mats, 0.40),
    ferro: criarMatFerro(T),
    ceramica: criarMatCeramica(T, 0.46),
    pano: criarMatPanoCor(T, mats),
    borracha: new T.MeshStandardMaterial({ color: 0x202226, roughness: 0.86, metalness: 0.05 }),
    olhoBrasa: new T.MeshStandardMaterial({
      color: 0x804210, vertexColors: true, emissive: 0xffa634, emissiveIntensity: 0.95 * brilho, roughness: 0.24,
    }),
    olhoEscuro: new T.MeshPhysicalMaterial({ color: 0x101116, roughness: 0.10, clearcoat: 1.0 }),
    olhoBrilho: new T.MeshBasicMaterial({ color: 0xfff2dc }),
  }
}
