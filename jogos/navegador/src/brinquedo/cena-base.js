// Base partilhada do cenário "O Caminho de Brinquedo" (O Segredo das Oito Ilhas):
// geometria de distância ao caminho/rios/pontos do plano, materiais artesanais com shaders
// (feltro com fibras + remendos cosidos + caminho por píxel com pesponto, resina de rio com
// ondinhas finas e espuma nas pontes/passadiço, madeira de mesa) e construtores reutilizáveis.
import {
  BancoIlha, criarRng, hexLin, mistCor, lim, mistura, suave, fbm2, pintarCor, criarMatIlha, malha, criarColetor,
} from '../ilha/pecas/base.js'

export {
  BancoIlha, criarRng, hexLin, mistCor, lim, mistura, suave, fbm2, pintarCor, criarMatIlha, malha, criarColetor,
}

const { sin, cos, abs, min, max, hypot, PI } = Math

const C_MAD_E = hexLin(0x5c3c22)
const C_MAD_C = hexLin(0x8e6038)
const C_TIJ_E = hexLin(0x864c3a)
const C_TIJ_C = hexLin(0xbc745a)
const C_JAN_A = hexLin(0xffc858)
const C_JAN_B = hexLin(0xfff0b4)
const C_JAN_M = hexLin(0x5e3c24)
const C_PORTA_E = hexLin(0x58341c)
const C_PORTA_C = hexLin(0x925e36)
const C_PALHA_A = hexLin(0xc8983c)
const C_PALHA_B = hexLin(0xead078)
const C_PEDRA_E = hexLin(0x62666c)
const C_PEDRA_C = hexLin(0xa8a49c)

/** Distância mínima de (x, z) à polilinha CAMINHO do plano. */
export function distCaminho(x, z, caminho) {
  let d = Infinity
  for (let i = 0; i + 1 < caminho.length; i++) {
    const ax = caminho[i][0], az = caminho[i][1]
    const bx = caminho[i + 1][0] - ax, bz = caminho[i + 1][1] - az
    const den = bx * bx + bz * bz || 1
    const t = lim(((x - ax) * bx + (z - az) * bz) / den)
    d = min(d, hypot(x - (ax + bx * t), z - (az + bz * t)))
  }
  return d
}

/** Verifica se z cai dentro de alguma faixa de rio (com margem opcional). */
export function emRio(z, rios, margem = 0) {
  for (let i = 0; i < rios.length; i++) {
    const r = rios[i]
    const lo = min(r.z0, r.z1) - margem
    const hi = max(r.z0, r.z1) + margem
    if (z >= lo && z <= hi) return i
  }
  return -1
}

/** Retorna true somente se um obstáculo circular (x, z, r) NÃO tapa caminho, placa, portão, pontes, passadiço, apoios, fim nem rios. */
export function pontoLivre(x, z, r, plano, permitirRio = false) {
  if (abs(x) + r > plano.LADO - 0.25) return false
  if (distCaminho(x, z, plano.CAMINHO) < plano.LARGURA * 0.5 + r + 0.55) return false

  // Placa de peso (com margem generosa para o bando dar voltas!)
  if (hypot(x - plano.PLACA.x, z - plano.PLACA.z) < plano.PLACA.r + r + 0.95) return false

  // Portão
  if (hypot(x - plano.PORTAO.x, z - plano.PORTAO.z) < 2.2 + r) return false

  // Passadiço e suas margens de entrada/saída
  const pLo = min(plano.PASSADICO.z0, plano.PASSADICO.z1) - 2.4
  const pHi = max(plano.PASSADICO.z0, plano.PASSADICO.z1) + 2.4
  if (z >= pLo - r && z <= pHi + r && abs(x - plano.PASSADICO.x) < plano.PASSADICO.largura * 0.5 + r + 1.1) return false

  // Pontes e suas margens
  for (const pt of plano.PONTES) {
    const rio = plano.RIOS[pt.rio]
    if (!rio) continue
    const rLo = min(rio.z0, rio.z1) - 2.0
    const rHi = max(rio.z0, rio.z1) + 2.0
    if (z >= rLo - r && z <= rHi + r && abs(x - pt.x) < pt.largura * 0.5 + r + 0.9) return false
  }

  // Apoios (checkpoints) e Fim
  for (const ap of plano.APOIOS) {
    if (hypot(x - ap.x, z - ap.z) < 2.1 + r) return false
  }
  if (hypot(x - plano.FIM.x, z - plano.FIM.z) < 2.8 + r) return false

  // Faixas dos rios
  if (!permitirRio && emRio(z, plano.RIOS, r + 0.45) >= 0) return false

  return true
}

/**
 * Materiais artesanais de brinquedo:
 * - feltroChao: shader por píxel com fibras de feltro, remendos cosidos, borda orgânica do caminho e pesponto;
 * - feltro: feltro fibroso para árvores, colinas e musgo;
 * - resina: rios com ondinhas finas variadas, margem luminosa e espuma junto às pontes e ao passadiço;
 * - madeira, papel, metal, algodao, brilhoPlaca, mesa.
 */
export function criarMatsBrinquedo(T, col, plano) {
  const feltro = col.m(criarMatIlha(T, { roughness: 0.96, metalness: 0.0 }))
  const madeira = col.m(criarMatIlha(T, { roughness: 0.78, metalness: 0.02 }))
  const papel = col.m(criarMatIlha(T, { roughness: 0.88, metalness: 0.0, side: T.DoubleSide }))
  const metal = col.m(criarMatIlha(T, { roughness: 0.44, metalness: 0.35 }))
  const algodao = col.m(criarMatIlha(T, { roughness: 0.95, metalness: 0.0, emissive: 0xfff3dc, emissiveIntensity: 0.14 }))
  const brilhoPlaca = col.m(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.05,
    emissive: 0xffb848,
    emissiveIntensity: 0.32,
  }))

  // Prepara uniforms do plano (polilinha do caminho, 3 rios e pontos de espuma nas pontes/passadiço)
  const camPts = []
  const srcCam = plano?.CAMINHO || [[0, 6], [0, -102]]
  for (let i = 0; i < 11; i++) {
    const pt = srcCam[min(i, srcCam.length - 1)]
    camPts.push(new T.Vector2(pt[0], pt[1]))
  }
  const riosVec = []
  const srcRios = plano?.RIOS || [{ z0: -35, z1: -30 }, { z0: -54, z1: -50 }, { z0: -76, z1: -70 }]
  for (let i = 0; i < 3; i++) {
    const r = srcRios[min(i, srcRios.length - 1)]
    riosVec.push(new T.Vector2(min(r.z0, r.z1), max(r.z0, r.z1)))
  }
  // Pontos de espuma das 2 pontes + passadiço: (x, zCentro, largura/2)
  const espVec = []
  if (plano?.PONTES) {
    for (const pt of plano.PONTES) {
      const r = srcRios[pt.rio]
      if (!r) continue
      espVec.push(new T.Vector3(pt.x, (r.z0 + r.z1) * 0.5, pt.largura * 0.5 + 0.6))
    }
  }
  if (plano?.PASSADICO) {
    const ps = plano.PASSADICO
    espVec.push(new T.Vector3(ps.x, (ps.z0 + ps.z1) * 0.5, ps.largura * 0.5 + 0.5))
  }
  while (espVec.length < 3) espVec.push(new T.Vector3(0, -50, 1.8))

  // === 1. FELTRO DO CHÃO COM CAMINHO POR PÍXEL, PESPONTOS DE COSTURA, FIBRAS E REMENDOS ===
  const feltroChao = col.m(criarMatIlha(T, { roughness: 0.96, metalness: 0.0 }))
  const uCam = { value: camPts }
  const uMeiaCam = { value: (plano?.LARGURA ?? 3.2) * 0.5 }
  const uRios = { value: riosVec }
  feltroChao.customProgramCacheKey = () => 'brinquedo-feltro-chao-v2'
  feltroChao.onBeforeCompile = (s) => {
    s.uniforms.uCam = uCam
    s.uniforms.uMeiaCam = uMeiaCam
    s.uniforms.uRios = uRios
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vFp;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vFp = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec3 vFp;
        uniform vec2 uCam[11];
        uniform float uMeiaCam;
        uniform vec2 uRios[3];
        float bHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float bRuido(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = bHash(i);
          float b = bHash(i + vec2(1.0, 0.0));
          float c = bHash(i + vec2(0.0, 1.0));
          float d = bHash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }
        float bFbm(vec2 p) {
          float v = bRuido(p) * 0.58;
          v += bRuido(p * 2.13 + vec2(4.7, 1.9)) * 0.28;
          v += bRuido(p * 4.41 + vec2(1.3, 8.2)) * 0.14;
          return v;
        }
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 xz = vFp.xz;
          float nz = 0.0 - xz.y;

          // Distância exata à polilinha CAMINHO + comprimento de arco para pespontos regulares
          float dMin = 999.0;
          float sMin = 0.0;
          float sAcum = 0.0;
          for (int i = 0; i < 10; i++) {
            vec2 a = uCam[i];
            vec2 b = uCam[i + 1];
            vec2 ab = b - a;
            float l2 = max(0.0001, dot(ab, ab));
            float t = clamp(dot(xz - a, ab) / l2, 0.0, 1.0);
            float dd = length(xz - (a + ab * t));
            float segLen = sqrt(l2);
            if (dd < dMin) {
              dMin = dd;
              sMin = sAcum + t * segLen;
            }
            sAcum += segLen;
          }

          // Máscara suave dos 3 rios e zonas (chegada, tabuleiro de brinquedo, floresta)
          float emRio = 0.0;
          float margemRio = 0.0;
          for (int i = 0; i < 3; i++) {
            float lo = uRios[i].x;
            float hi = uRios[i].y;
            float meio = (lo + hi) * 0.5;
            float meia = (hi - lo) * 0.5;
            float dz = abs(xz.y - meio);
            emRio = max(emRio, 1.0 - smoothstep(meia - 0.30, meia + 0.25, dz));
            margemRio = max(margemRio, 1.0 - smoothstep(meia - 0.05, meia + 0.95, dz));
          }
          float tTab = smoothstep(8.0, 14.0, nz) * (1.0 - smoothstep(82.0, 89.0, nz));
          float tFlor = smoothstep(83.0, 91.0, nz);

          // Textura táctil de fibras de feltro (lã cruzada + bolinhas sutis)
          vec2 pF1 = vec2(xz.x * 0.82 + xz.y * 0.57, xz.y * 0.82 - xz.x * 0.57);
          float fibA = bRuido(vec2(pF1.x * 24.0, pF1.y * 6.5));
          float fibB = bRuido(vec2(pF1.x * 7.5, pF1.y * 26.0));
          float fibFina = bRuido(xz * 48.0);
          float tramaFeltro = (fibA * 0.42 + fibB * 0.42 + fibFina * 0.16) - 0.5;

          // Remendos de feltro cosidos em vários verdes e ocres no tabuleiro!
          vec2 pRem = xz * 0.165 + vec2(sin(xz.y * 0.22) * 0.24, cos(xz.x * 0.25) * 0.24);
          vec2 idRem = floor(pRem);
          vec2 frRem = fract(pRem);
          float hRem = bHash(idRem);
          vec3 corRemA = vec3(0.16, 0.30, 0.08);
          vec3 corRemB = vec3(0.30, 0.38, 0.10);
          vec3 corRemC = vec3(0.46, 0.28, 0.07);
          vec3 corRem = hRem < 0.45 ? mix(corRemA, corRemB, hRem / 0.45) : mix(corRemB, corRemC, (hRem - 0.45) / 0.55);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, corRem, 0.36), tTab * (1.0 - emRio));

          // Linha de costura discreta entre remendos de feltro
          float dBordaRem = min(min(frRem.x, 1.0 - frRem.x), min(frRem.y, 1.0 - frRem.y));
          float eixoRem = min(frRem.x, 1.0 - frRem.x) < min(frRem.y, 1.0 - frRem.y) ? pRem.y : pRem.x;
          float frEixo = fract(eixoRem * 8.0);
          float pontoRem = (1.0 - smoothstep(0.008, 0.024, dBordaRem)) * smoothstep(0.28, 0.40, frEixo) * (1.0 - smoothstep(0.80, 0.92, frEixo));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.64, 0.42), pontoRem * 0.48 * tTab * (1.0 - emRio));

          // Cor e borda limpa (ligeiramente orgânica) do caminho por píxel!
          float ondBorda = (bFbm(xz * 1.15) - 0.5) * 0.18;
          float dOrg = dMin + ondBorda;
          float noCam = (1.0 - smoothstep(uMeiaCam - 0.08, uMeiaCam + 0.06, dOrg)) * (1.0 - emRio);
          float sombraCorte = (1.0 - smoothstep(uMeiaCam + 0.02, uMeiaCam + 0.26, dOrg)) * (1.0 - noCam) * (1.0 - emRio);

          // Superfície do caminho: feltro creme/areia quente no tabuleiro, terra musgosa na floresta
          float graoCam = bFbm(xz * 2.6) - 0.5;
          vec3 corCamTab = mix(vec3(0.76, 0.57, 0.30), vec3(0.90, 0.77, 0.49), 0.52 + graoCam * 0.55);
          vec3 corCamFlor = mix(vec3(0.24, 0.22, 0.14), vec3(0.38, 0.33, 0.21), 0.50 + graoCam * 0.50);
          vec3 corCam = mix(corCamTab, corCamFlor, tFlor);

          diffuseColor.rgb *= (1.0 - sombraCorte * 0.26);
          diffuseColor.rgb = mix(diffuseColor.rgb, corCam, noCam);

          // Pesponto de linha de costura ao longo dos dois lados do caminho!
          float dLinha = abs(dOrg - (uMeiaCam + 0.17));
          float traco = 1.0 - smoothstep(0.016, 0.048, dLinha);
          float fracS = fract(sMin * 1.55);
          float ponto = smoothstep(0.18, 0.26, fracS) * (1.0 - smoothstep(0.76, 0.84, fracS));
          float visCostura = (1.0 - emRio) * (1.0 - tFlor * 0.92) * smoothstep(2.0, 9.0, nz);
          float maskCostura = traco * ponto * visCostura;
          float furo = (1.0 - smoothstep(0.022, 0.068, abs(dOrg - (uMeiaCam + 0.19)))) * ponto * visCostura;
          diffuseColor.rgb *= (1.0 - furo * 0.18);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.88, 0.72), maskCostura * 0.88);

          // Margem arenosa clara perto dos rios e leito mais escuro debaixo da água
          float mSolo = margemRio * (1.0 - emRio) * (1.0 - noCam * 0.55);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.42, 0.22), mSolo * 0.42);
          float profRio = smoothstep(0.12, 0.58, 0.0 - vFp.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.16, 0.18), profRio * 0.78);

          // Aplica micro-relevo de fibras de feltro sobre tudo (mais forte fora da água)
          float forcaFibra = mix(0.16, 0.07, noCam) * (1.0 - profRio * 0.7);
          diffuseColor.rgb *= (1.0 + tramaFeltro * forcaFibra);
        }`)
  }

  // === 2. RESINA BRILHANTE DOS RIOS (ondinhas finas variadas + margem clara + espuma nas pontes/passadiço) ===
  const uTempo = { value: 0 }
  const uCalmo = { value: 0 }
  const uEspuma = { value: espVec }
  const resina = col.m(new T.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.09,
    metalness: 0.04,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
  }))
  resina.customProgramCacheKey = () => 'brinquedo-resina-rio-v2'
  resina.onBeforeCompile = (s) => {
    s.uniforms.uTempo = uTempo
    s.uniforms.uCalmo = uCalmo
    s.uniforms.uRios = uRios
    s.uniforms.uEspuma = uEspuma
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vRp;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vRp = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec3 vRp;
        uniform float uTempo, uCalmo;
        uniform vec2 uRios[3];
        uniform vec3 uEspuma[3];
        float rHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float rRuido(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(rHash(i), rHash(i + vec2(1.0, 0.0)), u.x), mix(rHash(i + vec2(0.0, 1.0)), rHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float vel = mix(1.0, 0.25, uCalmo);
          float tt = uTempo * vel;

          // Margem mais clara e rasinha perto das bordas z0/z1 de cada rio
          float distMargem = 9.0;
          for (int i = 0; i < 3; i++) {
            float lo = uRios[i].x;
            float hi = uRios[i].y;
            if (vRp.z >= lo - 0.6 && vRp.z <= hi + 0.6) {
              distMargem = min(distMargem, min(abs(vRp.z - lo), abs(vRp.z - hi)));
            }
          }
          float raso = 1.0 - smoothstep(0.05, 0.95, distMargem);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.78, 0.88), raso * 0.55);

          // Ondinhas finas, curtas e variadas (sem faixas grossas repetidas!)
          vec2 q1 = vec2(vRp.x * 1.45 - tt * 0.65, vRp.z * 3.8 + sin(vRp.x * 1.3 + tt * 0.4) * 0.45);
          vec2 q2 = vec2(vRp.x * 3.10 - tt * 1.05, vRp.z * 7.2 - cos(vRp.x * 2.2) * 0.35);
          float n1 = rRuido(q1);
          float n2 = rRuido(q2);
          float n3 = rRuido(vec2(vRp.x * 6.5 - tt * 1.5, vRp.z * 12.0));
          float crista = smoothstep(0.66, 0.90, n1 * 0.48 + n2 * 0.34 + n3 * 0.18);
          float brilhoFino = smoothstep(0.76, 0.94, n2 * 0.55 + n3 * 0.45);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.95, 0.99), crista * 0.24 + brilhoFino * 0.20);

          // Filete de espuma fina na beira das margens
          float espMargem = (1.0 - smoothstep(0.04, 0.26, distMargem + (n2 - 0.5) * 0.14)) * 0.55;

          // Espuma orgânica junto às duas pontes e ao passadiço!
          float espPonte = 0.0;
          for (int i = 0; i < 3; i++) {
            vec2 dp = vRp.xz - uEspuma[i].xy;
            float rx = uEspuma[i].z;
            float dP = length(vec2(dp.x / max(0.4, rx), dp.y / 2.2));
            float anel = (1.0 - smoothstep(0.78, 1.38, dP)) * smoothstep(0.28, 0.72, dP);
            float bolha = smoothstep(0.38, 0.78, n2 * 0.6 + n3 * 0.4);
            espPonte = max(espPonte, anel * bolha);
          }

          float espTot = clamp(espMargem + espPonte * 0.72, 0.0, 0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.98, 1.0), espTot);
        }`)
  }

  // === 3. MESA DE MADEIRA QUENTE DE OFICINA (veios suaves + tábuas + calor ao longe) ===
  const mesa = col.m(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.02,
  }))
  mesa.customProgramCacheKey = () => 'brinquedo-mesa-oficina-v1'
  mesa.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying vec3 vMp;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vMp = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying vec3 vMp;
        float mHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float mRuido(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(mHash(i), mHash(i + vec2(1.0, 0.0)), u.x), mix(mHash(i + vec2(0.0, 1.0)), mHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          // Tábuas largas da mesa correndo ao longo de Z com veios orgânicos de madeira quente
          float tabua = floor(vMp.x * 0.22);
          float hTab = mHash(vec2(tabua, 3.7));
          float dTab = 1.0 - abs(fract(vMp.x * 0.22) - 0.5) * 2.0;
          float bordaTab = 1.0 - smoothstep(0.008, 0.036, dTab);
          float veio = sin((vMp.x * 2.8 + mRuido(vec2(vMp.x * 0.65, vMp.z * 0.14)) * 3.8 + hTab * 6.0));
          float veioSuave = veio * 0.5 + 0.5;
          float nFino = mRuido(vec2(vMp.x * 3.5, vMp.z * 0.55));
          vec3 cClaro = vec3(0.34, 0.20, 0.10);
          vec3 cEscuro = vec3(0.21, 0.11, 0.05);
          vec3 cMad = mix(cEscuro, cClaro, veioSuave * 0.68 + nFino * 0.32);
          cMad *= (0.88 + hTab * 0.22);
          cMad *= (1.0 - bordaTab * 0.28);
          // Escurece suavemente nas bordas distantes para dar aconchego de oficina iluminada
          float distCentro = length((vMp.xz - vec2(0.0, -48.0)) * vec2(0.016, 0.011));
          cMad *= mix(1.06, 0.58, smoothstep(0.35, 1.35, distCentro));
          diffuseColor.rgb *= cMad * 2.4;
        }`)
  }

  return { feltro, feltroChao, madeira, papel, metal, algodao, brilhoPlaca, resina, mesa, uTempo, uCalmo }
}

/** Constrói uma árvore de outono de brinquedo (tronco torneado + copa em bola de feltro/papel) num BancoIlha. */
export function addArvoreFeltro(bTronco, bCopa, x, z, esc, corPaleta, seed) {
  bTronco.addTubo([[x, -0.04, z], [x + sin(seed) * 0.08, 0.72 * esc, z + cos(seed) * 0.06], [x, 1.48 * esc, z]],
    [0.24 * esc, 0.16 * esc, 0.11 * esc], 7, (t) => mistCor(C_MAD_E, C_MAD_C, t), { seg: 8, direto: false, rug: 0.04 })
  bCopa.addCopaRedonda(x, 1.82 * esc, z, 0.88 * esc, 0.72 * esc, 0.86 * esc, corPaleta, seed, 6, 6, 4)
}

/** Constrói um pinheiro de cone de papel dobrado (3 camadas frisadas + tronquinho torneado). */
export function addPinheiroPapel(bTronco, bPapel, x, z, esc, cBase, cTopo, seed) {
  bTronco.addTubo([[x, -0.04, z], [x, 0.78 * esc, z]], [0.18 * esc, 0.12 * esc], 6,
    (t) => mistCor(C_MAD_E, C_MAD_C, t), { seg: 6, direto: true, rug: 0.03 })

  // 3 cones de papel empilhados com borda ondulada de papel dobrado (origami/cartolina)
  const camadas = [
    { y0: 0.58, h: 1.05, r: 0.86 },
    { y0: 1.24, h: 0.92, r: 0.66 },
    { y0: 1.82, h: 0.84, r: 0.44 },
  ]
  for (let k = 0; k < camadas.length; k++) {
    const cam = camadas[k]
    const y0 = cam.y0 * esc
    const h = cam.h * esc
    const r = cam.r * esc
    const corA = mistCor(cBase, cTopo, k * 0.28)
    const corB = mistCor(cBase, cTopo, lim(0.45 + k * 0.28))
    bPapel.addSuperficie(10, 3, (u, v) => {
      const a = u * PI * 2 + seed * 0.37 + k * 0.4
      const plissado = 1 + sin(u * PI * 2 * 10) * 0.055 * (1 - v)
      const rad = max(0.012, r * (1 - v * 0.96) * plissado)
      const y = y0 + v * h + sin(u * PI * 2 * 5 + seed) * 0.035 * esc * (1 - v)
      return [x + cos(a) * rad, y, z - sin(a) * rad]
    }, (_u, v, p) => pintarCor(mistCor(corA, corB, v), lim(0.32 + v * 0.68), p[0], p[1], p[2], 0.14), { inverter: true })
  }
}

/**
 * Constrói uma casinha pintada de brinquedo com mais detalhe artesanal:
 * base de pedra, corpo chanfrado, porta com batente, janelas acesas com moldura e portadas,
 * chaminé de tijolinho e telhado de telhas pintadas em camadas.
 */
export function addCasinhaBrinquedo(bCorpo, bTelha, x, z, rotY, esc, cParede, cTelha) {
  const cr = cos(rotY), sr = sin(rotY)
  const pt = (lx, ly, lz) => [x + lx * cr + lz * sr, ly, z - lx * sr + lz * cr]

  // Rodapé de pedrinha pintada + corpo de madeira pintada
  bCorpo.addBlocoBoleado(x, -0.04, z, 1.86 * esc, 0.24 * esc, 1.58 * esc, rotY, C_PEDRA_E, C_PEDRA_C, { nu: 7, nv: 3, rug: 0.02 })
  bCorpo.addBlocoBoleado(x, 0.12 * esc, z, 1.74 * esc, 1.24 * esc, 1.46 * esc, rotY, mistCor(cParede, hexLin(0x8a6c4c), 0.18), cParede, { nu: 8, nv: 5, rug: 0.02 })

  // Porta com moldura + degrau na frente (+z)
  const pDeg = pt(0, 0.0, 0.80 * esc)
  bCorpo.addBlocoBoleado(pDeg[0], pDeg[1], pDeg[2], 0.62 * esc, 0.12 * esc, 0.24 * esc, rotY, C_PEDRA_E, C_PEDRA_C, { nu: 5, nv: 3 })
  const pP = pt(0, 0.10 * esc, 0.74 * esc)
  bCorpo.addBlocoBoleado(pP[0], pP[1], pP[2], 0.48 * esc, 0.78 * esc, 0.10 * esc, rotY, C_PORTA_E, C_PORTA_C, { nu: 6, nv: 4 })

  // Duas janelas frontais quentes com moldura de madeira + 2 janelas laterais!
  for (const sx of [-0.49, 0.49]) {
    const pMold = pt(sx * esc, 0.62 * esc, 0.73 * esc)
    bCorpo.addBlocoBoleado(pMold[0], pMold[1], pMold[2], 0.36 * esc, 0.36 * esc, 0.07 * esc, rotY, C_JAN_M, C_MAD_C, { nu: 5, nv: 3 })
    const pJ = pt(sx * esc, 0.66 * esc, 0.76 * esc)
    bCorpo.addBlocoBoleado(pJ[0], pJ[1], pJ[2], 0.26 * esc, 0.26 * esc, 0.06 * esc, rotY, C_JAN_A, C_JAN_B, { nu: 5, nv: 3 })
  }
  for (const sx of [-0.88, 0.88]) {
    const pJL = pt(sx * esc, 0.64 * esc, 0.0)
    bCorpo.addBlocoBoleado(pJL[0], pJL[1], pJL[2], 0.08 * esc, 0.30 * esc, 0.32 * esc, rotY, C_JAN_A, C_JAN_B, { nu: 5, nv: 3 })
  }

  // Chaminé de tijolinho com coroa
  const pC = pt(0.46 * esc, 1.32 * esc, -0.26 * esc)
  bCorpo.addBlocoBoleado(pC[0], pC[1], pC[2], 0.28 * esc, 0.76 * esc, 0.28 * esc, rotY, C_TIJ_E, C_TIJ_C, { nu: 6, nv: 4 })
  const pCT = pt(0.46 * esc, 2.02 * esc, -0.26 * esc)
  bCorpo.addBlocoBoleado(pCT[0], pCT[1], pCT[2], 0.36 * esc, 0.12 * esc, 0.36 * esc, rotY, C_TIJ_E, C_TIJ_E, { nu: 6, nv: 3 })

  // Empenas fechando os lados do telhado
  for (const sx of [-1, 1]) {
    const pE = pt(sx * 0.83 * esc, 1.32 * esc, 0)
    bCorpo.addVolume(pE[0], pE[1] + 0.24 * esc, pE[2], 0.08 * esc, 0.36 * esc, 0.66 * esc, cParede, cParede, { nu: 5, nv: 4, rotY })
  }

  // Telhado de duas águas com 4 fiadas de telhas pintadas em relevo e tons variados!
  const cTelhaEsc = mistCor(cTelha, hexLin(0x281810), 0.24)
  const cTelhaCla = mistCor(cTelha, hexLin(0xfff0d0), 0.22)
  bTelha.addSuperficie(10, 6, (u, v) => {
    const lx = (u - 0.5) * 2.12 * esc
    const s = (v - 0.5) * 2
    const degrau = sin(abs(s) * PI * 4) * 0.025 * esc
    const ondaTelha = sin(u * PI * 10) * 0.018 * esc
    const lz = s * 1.00 * esc
    const ly = (2.14 - abs(s) * 0.82 + (1 - abs(s)) * 0.05) * esc + degrau + ondaTelha
    return pt(lx, ly, lz)
  }, (u, v, p) => {
    const faixa = Math.floor(abs(v - 0.5) * 8) % 2
    const telha = Math.floor(u * 9) % 2
    const base = faixa === telha ? cTelha : (faixa === 0 ? cTelhaCla : cTelhaEsc)
    return pintarCor(base, 0.45 + (1 - abs(v - 0.5)) * 0.55, p[0], p[1], p[2], 0.14)
  })
  // Cumeeira boleada no topo do telhado
  const pC0 = pt(-1.04 * esc, 2.18 * esc, 0)
  const pC1 = pt(1.04 * esc, 2.18 * esc, 0)
  bTelha.addTubo([pC0, pC1], 0.085 * esc, 6, () => cTelhaEsc, { seg: 6, direto: true })
}

/** Constrói um monte de feno amarrado com corda (de brinquedo, super legível de cima!). */
export function addMonteFeno(bFeno, x, z, rotY, esc = 1) {
  bFeno.addVolume(x, 0.34 * esc, z, 0.54 * esc, 0.40 * esc, 0.46 * esc, C_PALHA_A, C_PALHA_B, {
    nu: 9, nv: 5, rug: 0.13, seed: x * 3 + z, achataBase: 0.35, rotY,
  })
  bFeno.addVolume(x + cos(rotY) * 0.36 * esc, 0.24 * esc, z + sin(rotY) * 0.36 * esc,
    0.34 * esc, 0.28 * esc, 0.32 * esc, C_PALHA_A, C_PALHA_B, {
      nu: 7, nv: 4, rug: 0.12, seed: x * 5 - z, achataBase: 0.35,
    })
}

/** Constrói uma flor de botão artesanal (haste verde + botão redondo pintado com miolo de costura). */
export function addFlorBotao(bFlor, x, z, esc, corBotao, corMiolo, seed) {
  const h = (0.34 + (sin(seed) * 0.5 + 0.5) * 0.22) * esc
  const ox = sin(seed * 1.7) * 0.06 * esc
  const oz = cos(seed * 2.1) * 0.06 * esc
  bFlor.addTubo([[x, -0.02, z], [x + ox, h, z + oz]], [0.032 * esc, 0.024 * esc], 5,
    () => hexLin(0x4a7e34), { seg: 4, direto: true })
  // Botão chato e brilhante voltado um pouco para cima (lê-se lindamente da câmera a 60°!)
  bFlor.addVolume(x + ox, h + 0.03 * esc, z + oz, 0.17 * esc, 0.055 * esc, 0.17 * esc,
    corBotao, mistCor(corBotao, hexLin(0xffffff), 0.18), { nu: 8, nv: 4, rug: 0.02, rotX: 0.25, rotY: seed })
  bFlor.addVolume(x + ox, h + 0.075 * esc, z + oz, 0.065 * esc, 0.032 * esc, 0.065 * esc,
    corMiolo, corMiolo, { nu: 6, nv: 3, rug: 0 })
}
