// Base local das peças da Fase 9 ("Cordilheira de Cristal", de O Segredo das Oito Ilhas):
// neve com sombra azulada (sem branco estourado), gelo translúcido com borda fria,
// cristal ótico, âmbar fundo e materiais partilhados respeitando mats.brilho (1 por omissão).
// Zero números negativos colados a sinais em GLSL.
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

/** Neve suave com sombra azulada natural e brilho contido (nunca branco estourado). */
export function criarMatNeve(T, { rugosidade = 0.86, azulSombra = 0.28, escala = 2.0 } = {}) {
  const m = new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: rugosidade,
    metalness: 0.02,
  })
  m.customProgramCacheKey = () => `cordilheira-neve-${rugosidade}-${azulSombra}-${escala}`
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vNp; varying vec3 vNw;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vNp = transformed; vNw = normalize(mat3(modelMatrix) * objectNormal);')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec3 vNp; varying vec3 vNw;
        float nh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        float nn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(nh(i), nh(i + vec3(1,0,0)), f.x), mix(nh(i + vec3(0,1,0)), nh(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(nh(i + vec3(0,0,1)), nh(i + vec3(1,0,1)), f.x), mix(nh(i + vec3(0,1,1)), nh(i + vec3(1,1,1)), f.x), f.y), f.z); }
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float n = nn(vNp * ${escala.toFixed(2)}) * 0.65 + nn(vNp * ${(escala * 2.9).toFixed(2)}) * 0.35;
          float cima = clamp(vNw.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 tomSombra = vec3(0.70, 0.81, 0.96);
          vec3 tomLuz = vec3(0.92, 0.95, 0.99);
          diffuseColor.rgb *= mix(tomSombra, tomLuz, mix(1.0 - ${azulSombra.toFixed(2)}, 1.0, cima));
          diffuseColor.rgb *= (0.91 + 0.11 * n); }`)
  }
  return m
}

/** Gelo esculpido translúcido com leve brilho frio nas bordas, controlado por fatorBrilho. */
export function criarMatGelo(T, fatorBrilho = 1, opacidade = 0.80) {
  const m = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.04,
    clearcoat: 0.88,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: opacidade,
    emissive: 0x3a84b8,
    emissiveIntensity: 0.12 * fatorBrilho,
  })
  return m
}

/** Materiais partilhados entre todas as peças da Fase 9 (respeitando mats.brilho). */
export function criarMatsFase9(T, mats = {}) {
  const brilho = Number.isFinite(mats?.brilho) ? mats.brilho : 1
  return {
    brilho,
    neve: criarMatNeve(T, { rugosidade: 0.88, azulSombra: 0.32, escala: 1.8 }),
    peloNeve: criarMatNeve(T, { rugosidade: 0.92, azulSombra: 0.36, escala: 2.6 }),
    gelo: criarMatGelo(T, brilho, 0.82),
    geloSolido: envelhecer(new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.22, metalness: 0.06,
      clearcoat: 0.78, clearcoatRoughness: 0.20,
      emissive: 0x2d6d9e, emissiveIntensity: 0.08 * brilho,
    }), { manchas: 0.22, relevo: 0.18, escala: 1.9 }),
    madeira: criarMatMadeiraCor(T, mats, 0.38),
    madeiraClara: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.78, metalness: 0.02,
    }), { manchas: 0.24, relevo: 0.22, escala: 2.4 }),
    lata: envelhecer(new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.32, metalness: 0.42,
      clearcoat: 0.42, clearcoatRoughness: 0.24,
    }), { manchas: 0.22, relevo: 0.14, escala: 2.2 }),
    metal: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.36, metalness: 0.78,
    }), { manchas: 0.26, relevo: 0.16, escala: 2.0 }),
    ferro: criarMatFerro(T),
    pedra: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0.05,
    }), { manchas: 0.36, relevo: 0.30, escala: 1.4 }),
    pano: criarMatPanoCor(T, mats),
    la: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.95, metalness: 0.0,
    }), { manchas: 0.28, relevo: 0.34, escala: 3.4 }),
    ceramica: criarMatCeramica(T, 0.34),
    papel: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.0,
    }), { manchas: 0.22, relevo: 0.12, escala: 2.2 }),
    vidroGeada: new T.MeshPhysicalMaterial({
      color: 0xb6d8ee, roughness: 0.34, metalness: 0.04, clearcoat: 0.65,
      transparent: true, opacity: 0.62, emissive: 0x3b6c94, emissiveIntensity: 0.12 * brilho,
    }),
    ambar: new T.MeshPhysicalMaterial({
      color: 0x7c2d08, roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.18,
      transparent: true, opacity: 0.66, emissive: 0x6e2204, emissiveIntensity: 0.16 * brilho,
    }),
    olhoLobo: new T.MeshStandardMaterial({
      color: 0x6c4212, vertexColors: true, emissive: 0xe6a83c, emissiveIntensity: 0.72 * brilho, roughness: 0.22,
    }),
    olhoEscuro: new T.MeshPhysicalMaterial({ color: 0x161c26, roughness: 0.12, clearcoat: 0.95 }),
    olhoBrilho: new T.MeshBasicMaterial({ color: 0xdcebf8 }),
  }
}
