// Base local das peças da Fase 10 ("Arquipélago Celestial", de O Segredo das Oito Ilhas):
// luz de fim de tarde dourado (sem branco estourado, sem cintilação rápida), nuvem quente,
// pedra de desfiladeiro, latão de astrolábio, água de cascata e espelho com shaders limpos.
// Todos os brilhos respeitam mats.brilho (1 por omissão). Zero sinais negativos colados em GLSL.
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

/** Shader animado de queda d'água que se desfaz em névoa dourada na base (sem clarões). */
export function criarMatCascata(T, fatorBrilho = 1) {
  const uTempo = { value: 0 }
  const uBrilho = { value: fatorBrilho }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      uTempo,
      uBrilho,
    },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTempo;
      void main() {
        vUv = uv;
        vec3 p = position;
        float onda = sin(uv.y * 12.0 + uTempo * 3.2 + uv.x * 5.0) * 0.14 * (1.0 - uv.y * 0.5);
        p.z += onda;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTempo;
      uniform float uBrilho;
      void main() {
        float y = vUv.y;
        float x = vUv.x;
        float fluxo = fract(y * 3.5 + uTempo * 0.95);
          float fios=sin(93.*x+sin(28.*x+y*5.)*2.+sin(24.*y+uTempo*3.)*.45)*.5+.5;
          float chuva=sin(x*157.+sin(x*86.)*8.+fluxo*6.283)*.5+.5;
        float faixa = sin(x * 18.0 + sin(y * 8.0 + uTempo * 1.8) * 1.4) * 0.5 + 0.5;
        float espuma = smoothstep(0.55, 0.95, faixa) * 0.35 + smoothstep(0.75, 1.0, y) * 0.25;
        float nevoaBase = smoothstep(0.0, 0.34, y);
        float bordaX = smoothstep(0.0, 0.14, x) * (1.-smoothstep(.86,1.,x));
        float topoSuave = 1. - smoothstep(.989,1.,y);
        vec3 agua = vec3(0.42, 0.72, 0.84);
        vec3 solTarde = vec3(0.95, 0.82, 0.58);
        vec3 cor = mix(agua, solTarde, 0.22 + espuma * 0.60 + (1.0 - nevoaBase) * 0.45);
        cor *= (0.86 + 0.14 * sin(fluxo * 6.28318)) * (0.85 + 0.15 * uBrilho);
        float alfa = nevoaBase * bordaX * topoSuave * (0.48 + espuma * 0.3 + .24*fios+.18*chuva);
          cor += vec3(.34,.32,.28)*fios*chuva;
        gl_FragColor = vec4(cor, clamp(alfa, 0.0, 0.88));
      }
    `,
  })
  return { mat, uTempo, uBrilho }
}

/** Shader do espelho d'água de pedra com desenho invertido que gira com uAngulo e brilha com uLuz. */
export function criarMatEspelhoAgua(T, fatorBrilho = 1) {
  const uTempo = { value: 0 }
  const uAngulo = { value: 0 }
  const uLuz = { value: 0 }
  const uBrilho = { value: fatorBrilho }
  const mat = new T.ShaderMaterial({
    transparent: true,
    uniforms: { uTempo, uAngulo, uLuz, uBrilho },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTempo;
      uniform float uAngulo;
      uniform float uLuz;
      uniform float uBrilho;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        // Rotação do desenho invertido (espelhado em X para leitura ao contrário!)
        float c = cos(uAngulo);
        float s = sin(uAngulo);
        vec2 q = vec2(0.0 - p.x, p.y);
        vec2 qr = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
        // Símbolo de rosa-dos-ventos assimétrica + marca invertida de seta
        float anel = smoothstep(0.05, 0.015, abs(r - 0.64));
        float eixoV = smoothstep(0.055, 0.015, abs(qr.x)) * smoothstep(0.75, 0.0, abs(qr.y));
        float eixoH = smoothstep(0.045, 0.015, abs(qr.y)) * smoothstep(0.55, 0.0, abs(qr.x));
        float ponta = smoothstep(0.06, 0.015, abs(abs(qr.x) - (0.68 - qr.y) * 0.45)) * step(0.18, qr.y) * step(qr.y, 0.70);
        // Rabicho lateral assimétrico para ficar claro que o desenho está invertido
        float marca = smoothstep(0.05, 0.015, length(qr - vec2(0.28, 0.28)) - 0.10);
        float desenho = clamp(anel + eixoV + eixoH + ponta + marca, 0.0, 1.0);
        float onda = sin(r * 16.0 - uTempo * 1.4) * 0.04;
        vec3 fundo = mix(vec3(0.14, 0.24, 0.34), vec3(0.46, 0.38, 0.28), r * 0.65 + onda);
        vec3 ouro = vec3(0.95, 0.76, 0.38) * (0.45 + 0.55 * uLuz) * uBrilho;
        vec3 cor = mix(fundo, ouro, desenho * (0.45 + 0.50 * uLuz));
        if(uAngulo<0.){
          // A torre aparece de cabeça para baixo. As ondas quebram o facho em faixas.
          float ond=sin(p.y*38.+uTempo*2.7)*.017+.012*sin(96.*p.y+uTempo*4.+p.x*4.);
          vec2 b=vec2(p.x-ond+p.y*.23,p.y+ond*.44);
          cor=mix(vec3(.015,.095,.15),vec3(.11,.42,.49),p.y*.35+.46+ond*4.);
          float h=b.y;
          if(abs(b.x)<.14+.068*h&&h<.82&&h>-.39)cor=sin(h*15.)>.0?vec3(.51,.19,.09):vec3(1.,.73,.44);
          if(abs(b.x)<.185&&abs(h+.395)<.039)cor=vec3(.12,.06,.02);
          if(abs(b.x)<.152&&abs(h+.55)<.126)cor=vec3(2.2,1.52,.46);
          if(abs(b.x)<(h+.88)*.99&&h<-.66)cor=vec3(.54,.18,.036);
          cor+=vec3(.92,.56,.14)*smoothstep(.0,.17,b.x)*(1.-smoothstep(.07,.17,abs(h+.55-b.x*.39)));
          cor+=vec3(.32,.23,.09)*smoothstep(.86,.95,r);
        }
        gl_FragColor = vec4(cor, 0.99);
      }
    `,
  })
  return { mat, uTempo, uAngulo, uLuz, uBrilho }
}

/** Materiais partilhados entre todas as peças da Fase 10 (fim de tarde dourado, respeitando mats.brilho). */
export function criarMatsFase10(T, mats = {}) {
  const brilho = Number.isFinite(mats?.brilho) ? mats.brilho : 1
  return {
    brilho,
    rocha: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.90, metalness: 0.04,
    }), { manchas: 0.44, relevo: 0.34, escala: 0.55 }),
    relva: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.0,
    }), { manchas: 0.34, relevo: 0.28, escala: 1.4 }),
    madeira: criarMatMadeiraCor(T, mats, 0.38),
    raiz: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0.02,
    }), { manchas: 0.40, relevo: 0.30, escala: 1.1 }),
    pena: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.04,
    }), { manchas: 0.22, relevo: 0.20, escala: 2.6 }),
    pelo: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.84, metalness: 0.0,
    }), { manchas: 0.24, relevo: 0.22, escala: 2.8 }),
    escama: envelhecer(new T.MeshPhysicalMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.16,
      clearcoat: 0.45, clearcoatRoughness: 0.28,
      emissive: 0x6a5838, emissiveIntensity: 0.06 * brilho,
    }), { manchas: 0.20, relevo: 0.18, escala: 1.2 }),
    nuvem: new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.92, metalness: 0.0,
      transparent: true, opacity: 0.84,
      emissive: 0x8a6d48, emissiveIntensity: 0.08 * brilho,
    }),
    latao: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.78,
    }), { manchas: 0.24, relevo: 0.16, escala: 1.8 }),
    ferro: criarMatFerro(T),
    couro: envelhecer(new T.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.82, metalness: 0.04,
    }), { manchas: 0.30, relevo: 0.22, escala: 1.8 }),
    pano: criarMatPanoCor(T, mats),
    ambar: new T.MeshPhysicalMaterial({
      color: 0x823208, roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.18,
      transparent: true, opacity: 0.68, emissive: 0x742404, emissiveIntensity: 0.18 * brilho,
    }),
    luzOuro: new T.MeshStandardMaterial({
      color: 0xf0cf82, vertexColors: true, emissive: 0xe6a83c,
      emissiveIntensity: 0.65 * brilho, roughness: 0.28,
    }),
    rastoVento: new T.MeshStandardMaterial({
      color: 0xf0dec0, vertexColors: true, emissive: 0xdca854,
      emissiveIntensity: 0.32 * brilho, transparent: true, opacity: 0.56,
      roughness: 0.4, side: T.DoubleSide, depthWrite: false,
    }),
    olhoEscuro: new T.MeshPhysicalMaterial({ color: 0x1a1e28, roughness: 0.12, clearcoat: 0.95 }),
    olhoOuro: new T.MeshStandardMaterial({
      color: 0x744612, vertexColors: true, emissive: 0xeba83c,
      emissiveIntensity: 0.72 * brilho, roughness: 0.22,
    }),
  }
}
