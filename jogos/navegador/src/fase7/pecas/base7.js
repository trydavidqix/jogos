// Base local das peças da Fase 7 ("Floresta dos Antigos"):
// materiais de madeira viva com musgo nas faces superiores, lata pintada com lama dinâmica,
// âmbar profundo, folha de floresta, cogumelo aveludado e gota de água transparente.
export {
  criarRng, BancoCor, criarQuadro, quadroEm,
  hexLin, mistCor, envelhecer, brilhoVivo,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, mistura, suave, cap, curva3, loftCor, malhaPeca,
} from '../../fase6/pecas/base6.js'
import {
  envelhecer, brilhoVivo, criarMatPanoCor, criarMatMadeiraCor,
  criarMatCeramica, criarMatFerro,
} from '../../fase6/pecas/base6.js'

/** Casca de árvore antiga viva com musgo verde nas faces voltadas para cima e brilho úmido da chuva. */
function criarMatMadeiraViva(T) {
  const m = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.0,
    clearcoat: 0.14,
    clearcoatRoughness: 0.55,
  })
  m.customProgramCacheKey = () => 'floresta-madeira-viva-v1'
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vMp, vMn;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vMp = (modelMatrix * vec4(transformed, 1.0)).xyz; vMn = normalize(mat3(modelMatrix) * objectNormal);')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec3 vMp, vMn;
        float mh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        float mn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(mh(i), mh(i + vec3(1,0,0)), f.x), mix(mh(i + vec3(0,1,0)), mh(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(mh(i + vec3(0,0,1)), mh(i + vec3(1,0,1)), f.x), mix(mh(i + vec3(0,1,1)), mh(i + vec3(1,1,1)), f.x), f.y), f.z); }
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p = vMp;
          float veio = mn(vec3(p.x * 2.4, p.y * 0.65, p.z * 2.4)) * 0.65 + mn(p * 5.2) * 0.35;
          float mus = smoothstep(0.28, 0.78, vMn.y + (veio - 0.5) * 0.65) * smoothstep(0.35, 0.68, mn(p * 0.9 + 4.0));
          diffuseColor.rgb *= (0.76 + 0.40 * veio);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.19, 0.06) * (0.7 + 0.6 * veio), mus * 0.82); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { float rm = smoothstep(0.32, 0.78, vMn.y); roughnessFactor = mix(roughnessFactor, 0.94, rm * 0.55); }`)
  }
  return m
}

/** Lata pintada de brinquedo antigo com desgaste e mancha de lama controlada por uLama (0..1). */
export function criarMatLataFurgao(T) {
  const uLama = { value: 0 }
  const m = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.32,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
  })
  m.customProgramCacheKey = () => 'furgao-lata-lama-v1'
  m.onBeforeCompile = (s) => {
    s.uniforms.uLama = uLama
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vLp;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vLp = transformed;')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec3 vLp; uniform float uLama;
        float lh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        float ln(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(lh(i), lh(i + vec3(1,0,0)), f.x), mix(lh(i + vec3(0,1,0)), lh(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(lh(i + vec3(0,0,1)), lh(i + vec3(1,0,1)), f.x), mix(lh(i + vec3(0,1,1)), lh(i + vec3(1,1,1)), f.x), f.y), f.z); }
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float n = ln(vLp * 5.2) * 0.65 + ln(vLp * 14.0) * 0.35;
          float salp = smoothstep(0.95, 0.18, vLp.y + (n - 0.5) * 0.45) * uLama;
          diffuseColor.rgb *= (0.90 + 0.18 * n);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.14, 0.09, 0.05) * (0.75 + 0.5 * n), salp * 0.88); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { float sm = smoothstep(0.92, 0.20, vLp.y) * uLama; roughnessFactor = mix(roughnessFactor, 0.88, sm); }`)
  }
  return { mat: m, uLama }
}

/** Materiais partilhados entre todas as peças da Fase 7. */
export function criarMatsFase7(T, mats = {}) {
  return {
    madeiraViva: criarMatMadeiraViva(T),
    madeira: criarMatMadeiraCor(T, mats, 0.40),
    ambar: new T.MeshPhysicalMaterial({
      color: 0x7a2b06, roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.18,
      transparent: true, opacity: 0.64, emissive: 0x6e2002, emissiveIntensity: 0.20,
    }),
    folha: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.68, side: T.DoubleSide,
    }), { manchas: 0.28, relevo: 0.18, escala: 2.2 }),
    cogumelo: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.72, metalness: 0.0,
    }), { manchas: 0.24, relevo: 0.18, escala: 1.8 }),
    papel: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.0,
    }), { manchas: 0.26, relevo: 0.14, escala: 3.5 }),
    borracha: new T.MeshStandardMaterial({ color: 0x222428, roughness: 0.85, metalness: 0.05 }),
    lataOuro: new T.MeshStandardMaterial({ color: 0xc89838, roughness: 0.34, metalness: 0.76 }),
    ferro: criarMatFerro(T),
    ceramica: criarMatCeramica(T, 0.42),
    pano: criarMatPanoCor(T, mats),
    olhoEscuro: new T.MeshPhysicalMaterial({ color: 0x101116, roughness: 0.10, clearcoat: 1.0 }),
    olhoBrilho: new T.MeshBasicMaterial({ color: 0xfff6e6 }),
    olhoQuente: brilhoVivo(new T.MeshStandardMaterial({
      color: 0x785016, vertexColors: true, emissive: 0xffc858, emissiveIntensity: 1.35, roughness: 0.22,
    }), 0.32, 1.55),
    brotoVivo: brilhoVivo(new T.MeshStandardMaterial({
      color: 0x4ea836, vertexColors: true, emissive: 0x8ef25a, emissiveIntensity: 0.65, roughness: 0.42, side: T.DoubleSide,
    }), 0.30, 1.45),
  }
}
