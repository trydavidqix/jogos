// Base local das peças 3D da Luta de Legumes (Valdora — O Segredo das Oito Ilhas):
// luz quente de cozinha, cascas naturais de legumes, madeira de tábua, cerâmica e pano sem textura.
// Todos os brilhos respeitam mats.brilho (1 por omissão). Zero sinais negativos colados em GLSL.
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

/** Materiais partilhados da Luta de Legumes (cozinha quente, sem marcas). */
export function criarMatsLuta(T, mats = {}) {
  const brilho = Number.isFinite(mats?.brilho) ? mats.brilho : 1
  return {
    brilho,
    legume: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.72, metalness: 0.02,
    }), { manchas: 0.24, relevo: 0.22, escala: 2.6 }),
    legumeLiso: envelhecer(new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.02,
      clearcoat: 0.42, clearcoatRoughness: 0.30,
    }), { manchas: 0.18, relevo: 0.14, escala: 2.4 }),
    folha: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.0,
    }), { manchas: 0.22, relevo: 0.18, escala: 2.8 }),
    madeira: criarMatMadeiraCor(T, mats, 0.36),
    madeiraClara: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.02,
    }), { manchas: 0.26, relevo: 0.20, escala: 2.0 }),
    ceramica: criarMatCeramica(T, 0.32),
    ferro: criarMatFerro(T),
    metal: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.30, metalness: 0.78,
    }), { manchas: 0.22, relevo: 0.14, escala: 2.2 }),
    janelaLuz: new T.MeshStandardMaterial({
      color: 0xf4dca4, vertexColors: true, emissive: 0xeeb862,
      emissiveIntensity: 0.58 * brilho, roughness: 0.45,
    }),
    pano: criarMatPanoCor(T, mats),
    olhoBranco: new T.MeshStandardMaterial({ color: 0xeae4d6, roughness: 0.26 }),
    olhoEscuro: new T.MeshPhysicalMaterial({ color: 0x181a20, roughness: 0.10, clearcoat: 0.95 }),
    estrela: new T.MeshStandardMaterial({
      color: 0xf4cc48, vertexColors: true, emissive: 0xe6a62c,
      emissiveIntensity: 0.68 * brilho, roughness: 0.26,
    }),
  }
}
