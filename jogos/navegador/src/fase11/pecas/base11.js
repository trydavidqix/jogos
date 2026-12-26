// Base local das peças da Fase 11 ("Deserto dos Ecos", de O Segredo das Oito Ilhas):
// areia dourada de deserto, arenito esculpido, latão polido, cacto, tornado de areia e luz
// em shader contínuo (sem cintilação) e materiais partilhados respeitando mats.brilho (1 por omissão).
// Zero números negativos colados a sinais em GLSL.
export {
  criarRng, BancoCor, criarQuadro, quadroEm,
  hexLin, mistCor, envelhecer, brilhoVivo,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, mistura, suave, cap, curva3, loftCor, malhaPeca,
} from '../../fase6/pecas/base6.js'
import {
  envelhecer, criarMatPanoCor, criarMatMadeiraCor,
  criarMatFerro,
} from '../../fase6/pecas/base6.js'

/** Shader contínuo da coluna de areia e luz do tornado (sem cintilação rápida nem clarões). */
export function criarMatTornado(T, fatorBrilho = 1) {
  const uTempo = { value: 0 }
  const uForca = { value: 0.7 }
  const uBrilho = { value: fatorBrilho }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { uTempo, uForca, uBrilho },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTempo;
      uniform float uForca;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = uv.y;
        float giro = uTempo * (1.2 + uForca * 1.4) + h * 5.0;
        float osc = (0.25 + 0.55 * uForca) * h;
        p.x += sin(giro) * osc;
        p.z += cos(giro * 0.85) * osc;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTempo;
      uniform float uForca;
      uniform float uBrilho;
      void main() {
        float y = vUv.y;
        float x = vUv.x;
        float esp1 = sin((x * 6.28318 * 3.0) + y * 14.0 - uTempo * (2.2 + uForca * 2.0)) * 0.5 + 0.5;
        float esp2 = sin((x * 6.28318 * 5.0) - y * 9.0 - uTempo * 1.6) * 0.5 + 0.5;
        float faixa = smoothstep(0.28, 0.92, esp1 * 0.65 + esp2 * 0.35);
        float baseSuave = smoothstep(0.0, 0.14, y);
        float topoSuave = smoothstep(1.0, 0.82, y);
        vec3 areia = vec3(0.76, 0.58, 0.36);
        vec3 luzSol = vec3(0.96, 0.82, 0.50);
        vec3 cor = mix(areia, luzSol, (0.22 + faixa * 0.52) * (0.65 + 0.35 * uForca)) * (0.85 + 0.15 * uBrilho);
        float alfa = baseSuave * topoSuave * (0.24 + faixa * 0.42) * (0.45 + 0.55 * uForca);
        gl_FragColor = vec4(cor, clamp(alfa, 0.0, 0.84));
      }
    `,
  })
  return { mat, uTempo, uForca, uBrilho }
}

/** Materiais partilhados entre todas as peças da Fase 11 (respeitando mats.brilho). */
export function criarMatsFase11(T, mats = {}) {
  const brilho = Number.isFinite(mats?.brilho) ? mats.brilho : 1
  return {
    brilho,
    areia: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.92, metalness: 0.02,
    }), { manchas: 0.28, relevo: 0.24, escala: 0.9 }),
    arenito: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0.04,
    }), { manchas: 0.40, relevo: 0.32, escala: 1.1 }),
    escama: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.72, metalness: 0.08,
    }), { manchas: 0.32, relevo: 0.28, escala: 1.6 }),
    cacto: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.80, metalness: 0.0,
    }), { manchas: 0.22, relevo: 0.24, escala: 2.2 }),
    madeira: criarMatMadeiraCor(T, mats, 0.40),
    lata: envelhecer(new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.36, metalness: 0.38,
      clearcoat: 0.34, clearcoatRoughness: 0.30,
    }), { manchas: 0.26, relevo: 0.14, escala: 2.0 }),
    latao: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.32, metalness: 0.80,
    }), { manchas: 0.22, relevo: 0.14, escala: 1.8 }),
    ferro: criarMatFerro(T),
    borracha: new T.MeshStandardMaterial({ color: 0x242220, roughness: 0.88, metalness: 0.04 }),
    pano: criarMatPanoCor(T, mats),
    ambar: new T.MeshPhysicalMaterial({
      color: 0x803008, roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.18,
      transparent: true, opacity: 0.66, emissive: 0x722404, emissiveIntensity: 0.18 * brilho,
    }),
    espelhoDisco: new T.MeshPhysicalMaterial({
      color: 0xf0d69c, roughness: 0.14, metalness: 0.84, clearcoat: 0.90,
      emissive: 0xdca03c, emissiveIntensity: 0.14 * brilho,
    }),
    luzSol: new T.MeshStandardMaterial({
      color: 0xf4d484, vertexColors: true, emissive: 0xe6a83c,
      emissiveIntensity: 0.65 * brilho, roughness: 0.26, transparent: true, opacity: 0.82,
    }),
    olhoCroc: new T.MeshStandardMaterial({
      color: 0x744c14, vertexColors: true, emissive: 0xe8b240,
      emissiveIntensity: 0.72 * brilho, roughness: 0.22,
    }),
  }
}
