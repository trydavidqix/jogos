// Colmeia selvagem para "Olhos de bicho" (O Segredo das Oito Ilhas):
// Tronco grosso oco (3,2 m altura x 2,8 m largura), casca rugosa com musgo e raízes na base,
// boca oval aberta virada para +z (1,7 m larg x 1,9 m alt, centro a 1,5 m do chão),
// favo VERTICAL grande (1,6 x 1,8 m) a 0,9 m para dentro da boca com alvéolos hexagonais 3D
// de cera e mel translúcido luminoso controlado por estado.mel (0..1), mais tábua de pouso
// natural (cogumelo orelha-de-pau) sob a boca. Devolve pista: { x, y, z } = centro do favo.
import {
  BancoOlhos, criarRng, hexLin, mistCor, lim, fbm2,
  criarMatOrganico, malha, criarColetor,
} from './base.js'

const { sin, cos, abs, max, min, hypot, PI } = Math

const COR_CASCA_E = hexLin(0x3a2a1e)
const COR_CASCA_M = hexLin(0x5c4430)
const COR_CASCA_C = hexLin(0x785b40)
const COR_INTERIOR = hexLin(0x2c1d13)
const COR_CERA_B = hexLin(0xd49a34)
const COR_CERA_T = hexLin(0xf4cc64)
const COR_MEL_A = hexLin(0xe08212)
const COR_MEL_B = hexLin(0xffcc3c)
const COR_COG_B = hexLin(0x884c28)
const COR_COG_T = hexLin(0xdca86c)
const COR_COG_CR = hexLin(0xf0dec0)

/** Constrói a colmeia selvagem com favo vertical de alvéolos hexagonais e mel dinâmico. */
export function criarColmeia(T) {
  const col = criarColetor()
  const grupo = new T.Group()
  grupo.name = 'colmeia-selvagem'
  const rng = criarRng(307)

  const bCasca = new BancoOlhos()
  const bCera = new BancoOlhos()
  const bCog = new BancoOlhos()

  // Medidas exatas do contrato:
  // Altura 3,2 m, largura 2,8 m (rX = 1,40, rZ = 1,28), boca oval em +z: 1,7 m x 1,9 m, centro y = 1,5 m!
  const zBoca = 1.28
  const zFavo = zBoca - 0.90 // 0,38 m (exatamente 0,9 m para dentro da boca!)
  const yBoca = 1.50
  const rxBoca = 0.85 // largura 1,7 m
  const ryBoca = 0.95 // altura 1,9 m

  // === 1. TRONCO GROSSO OCO COM BOCA OVAL ABERTA PARA +Z ===
  // Anel externo (pula faces dentro da oval da boca em +z para abrir a cavidade real!)
  const nu = 36, nv = 24
  const passo = nu + 1
  const baseExt = bCasca.pos.length / 3
  const ehBoca = []

  for (let j = 0; j <= nv; j++) {
    const v = j / nv
    const y = v * 3.25 - 0.05
    const raizF = Math.exp(-max(0, y) * 1.45)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu
      const th = u * PI * 2 // th = 0 -> +x, th = PI/2 -> +z (frente!), th = PI -> -x, 3PI/2 -> -z
      const cx = cos(th), sz = sin(th)
      const sulco = 0.065 * sin(th * 14 + y * 1.1) + 0.05 * fbm2(cx * 3.1 + 1.2, y * 1.8 + sz * 3.1)
      const raiz = max(0, cos(th * 6 + 0.5)) * raizF * 0.42
      const rx = (1.38 - v * 0.16) * (1 + sulco) + raiz
      const rz = (1.28 - v * 0.12) * (1 + sulco) + raiz * 0.85
      const px = cx * rx
      const pz = sz * rz
      const cor = mistCor(COR_CASCA_E, COR_CASCA_C, lim(0.25 + v * 0.45 + sulco * 3.5))
      bCasca._v(px, y, pz, u * 6, y, cor)

      // Marca vértices estritamente dentro da elipse da boca virada para +z
      const dOval = hypot(px / rxBoca, (y - yBoca) / ryBoca)
      ehBoca.push(pz > 0.35 && dOval < 0.98)
    }
  }
  for (let j = 0; j < nv; j++) {
    const r0 = baseExt + j * passo
    const r1 = baseExt + (j + 1) * passo
    for (let i = 0; i < nu; i++) {
      const a = r0 + i, b = r0 + i + 1, c = r1 + i + 1, d = r1 + i
      if (ehBoca[a - baseExt] && ehBoca[b - baseExt] && ehBoca[c - baseExt] && ehBoca[d - baseExt]) continue
      // Nota: x=cos(th), z=+sin(th) -> d/dth=(-sin,0,+cos), d/dy=(0,+1,0) -> (d/dy)x(d/dth) = (+cos,0,+sin) = FORA!
      bCasca.idx.push(a, d, c, a, c, b)
      bCasca.tris += 2
    }
  }

  // Topo quebrado irregular do tronco (em y ~ 3,2 m, normal para cima +Y)
  bCasca.addSuperficie(20, 4, (u, v) => {
    const th = u * PI * 2
    const r = (1 - v) * 1.22
    const y = 3.20 + sin(th * 3 + 0.7) * 0.14 * (1 - v) - v * 0.25
    return [cos(th) * r, y, sin(th) * r * 0.92]
  }, (_u, v) => mistCor(COR_CASCA_M, COR_CASCA_E, v), { inverter: false })

  // Moldura orgânica grossa em volta da boca oval (esconde borda do corte e dá profundidade de madeira viva!)
  const segB = 30
  const ptsBoca = []
  for (let i = 0; i <= segB; i++) {
    const a = (i / segB) * PI * 2
    const x = cos(a) * rxBoca
    const y = yBoca + sin(a) * ryBoca
    const zCurva = Math.sqrt(max(0.05, 1 - (x / 1.42) * (x / 1.42))) * 1.28
    ptsBoca.push([x, y, zCurva])
  }
  bCasca.addTubo(ptsBoca, 0.16, 8, (t) => mistCor(COR_CASCA_E, COR_CASCA_M, 0.4 + 0.4 * sin(t * PI * 6)),
    { rug: 0.14, seed: 4.2, fecharIni: false, fecharFim: false })

  // Parede interna da câmara oca (liga a boca oval até atrás do favo em z = zFavo - 0,25, normais para DENTRO!)
  bCasca.addSuperficie(28, 6, (u, v) => {
    const a = u * PI * 2
    const x = cos(a) * rxBoca * (1.02 + v * 0.08)
    const y = yBoca + sin(a) * ryBoca * (1.02 + v * 0.06)
    const zFrente = Math.sqrt(max(0.05, 1 - (x / 1.44) * (x / 1.44))) * 1.24
    const z = zFrente + (zFavo - 0.26 - zFrente) * v
    return [x, y, z]
  }, (_u, v) => mistCor(COR_CASCA_E, COR_INTERIOR, v), { inverter: true })

  // Fundo escuro atrás do favo (normal para frente +Z)
  bCasca.addSuperficie(14, 4, (u, v) => {
    const a = u * PI * 2
    return [cos(a) * rxBoca * 1.12 * v, yBoca + sin(a) * ryBoca * 1.10 * v, zFavo - 0.24]
  }, () => COR_INTERIOR, { inverter: false })

  // 5 raízes grossas espalhando-se sobre o chão y = 0
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.65
    const ca = cos(a), sa = sin(a)
    bCasca.addTubo([
      [ca * 1.15, 0.72, sa * 1.10],
      [ca * 1.65, 0.28, sa * 1.55],
      [ca * 2.15, -0.05, sa * 2.02],
    ], [0.34, 0.24, 0.11], 7, (t) => mistCor(COR_CASCA_M, COR_CASCA_E, t), { rug: 0.14, seed: 12 + i })
  }

  // === 2. FAVO VERTICAL GRANDE (1,6 x 1,8 m) DE ALVÉOLOS HEXAGONAIS 3D + MEL TRANSLÚCIDO ===
  // Base de cera atrás dos alvéolos (normal para frente +Z)
  bCera.addSuperficie(40, 8, (u, v) => {
    const x = cos(u * PI * 2) * v * (0.84 + 0.02 * sin(u * 31))
    const y = yBoca + sin(u * PI * 2) * v * (0.93 + 0.02 * sin(u * 25))
    const z = zFavo - 0.065
    return [x, y, z]
  }, (u, v) => mistCor(COR_CERA_B, COR_CERA_T, 0.75 - v * 0.55))

  // Malha separada do mel com atributo aOrdem (0..1) para encher os alvéolos conforme estado.mel!
  const melPos = [], melUv = [], melCor = [], melOrd = [], melIdx = []
  let melTris = 0

  const rCel = 0.068 // raio de cada alvéolo hexagonal (~13 cm de ponta a ponta -> legível de perto!)
  const dxHex = rCel * 1.78
  const dyHex = rCel * 1.54
  const cols = 15, lins = 19

  for (let lin = 0; lin < lins; lin++) {
    for (let colI = 0; colI < cols; colI++) {
      const cx = (colI - (cols - 1) * 0.5) * dxHex + (lin % 2 ? dxHex * 0.5 : 0)
      const cy = yBoca + (lin - (lins - 1) * 0.5) * dyHex
      // Mantém forma oval/orgânica dentro do favo 1,6 x 1,8 m
      if (hypot(cx / 0.78, (cy - yBoca) / 0.88) > 0.98) continue

      const zFront = zFavo + sin((cx / 1.6 + 0.5) * PI) * 0.02
      const zBack = zFront - 0.065
      const rIn = rCel * 0.80
      const rOut = rCel * 0.98

      // 6 paredes hexagonais da célula (borda externa + parede interna com profundidade real!)
      const bV = bCera.pos.length / 3
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * PI * 2 + PI / 6
        const ca = cos(a), sa = sin(a)
        const cTop = mistCor(COR_CERA_B, COR_CERA_T, 0.55 + rng() * 0.35)
        const cBot = mistCor(COR_CERA_B, COR_INTERIOR, 0.38)
        bCera._v(cx + ca * rOut, cy + sa * rOut, zFront, 0, 1, cTop) // 0: borda ext
        bCera._v(cx + ca * rIn, cy + sa * rIn, zFront, 0.5, 1, cTop) // 1: borda int
        bCera._v(cx + ca * rIn, cy + sa * rIn, zBack, 1, 0, cBot) // 2: fundo int
      }
      for (let k = 0; k < 6; k++) {
        const k2 = (k + 1) % 6
        const i0 = bV + k * 3, j0 = bV + k2 * 3
        // Borda frontal (+z)
        bCera.idx.push(i0, j0, j0 + 1, i0, j0 + 1, i0 + 1)
        // Parede interna do alvéolo (normal apontando para dentro da célula!)
        bCera.idx.push(i0 + 1, j0 + 1, j0 + 2, i0 + 1, j0 + 2, i0 + 2)
        bCera.tris += 4
      }

      // Piscina de mel translúcido no interior do alvéolo (ordem determinística do centro para fora!)
      const distC = hypot(cx / 0.80, (cy - yBoca) / 0.90)
      const ordem = lim(distC * 0.65 + rng() * 0.35, 0.02, 0.98)
      const mBase = melPos.length / 3
      const zMel = zFront - 0.016
      melPos.push(cx, cy, zMel + 0.008)
      melUv.push(0.5, 0.5)
      melCor.push(COR_MEL_B[0], COR_MEL_B[1], COR_MEL_B[2])
      melOrd.push(ordem)
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * PI * 2 + PI / 6
        melPos.push(cx + cos(a) * rIn * 0.96, cy + sin(a) * rIn * 0.96, zMel)
        melUv.push(0.5 + cos(a) * 0.5, 0.5 + sin(a) * 0.5)
        melCor.push(COR_MEL_A[0], COR_MEL_A[1], COR_MEL_A[2])
        melOrd.push(ordem)
      }
      for (let k = 0; k < 6; k++) {
        melIdx.push(mBase, mBase + 1 + k, mBase + 1 + ((k + 1) % 6))
        melTris++
      }
    }
  }

  const geoMel = new T.BufferGeometry()
  geoMel.setAttribute('position', new T.Float32BufferAttribute(melPos, 3))
  geoMel.setAttribute('uv', new T.Float32BufferAttribute(melUv, 2))
  geoMel.setAttribute('color', new T.Float32BufferAttribute(melCor, 3))
  geoMel.setAttribute('aOrdem', new T.Float32BufferAttribute(melOrd, 1))
  geoMel.setIndex(melIdx)
  geoMel.computeVertexNormals()
  geoMel.computeBoundingSphere()

  // === 3. TÁBUA DE POUSO NATURAL (COGUMELO ORELHA-DE-PAU EM 3 PRATELEIRAS SOB A BOCA!) ===
  const orelhas = [
    [0, 0.50, zBoca - 0.02, 0.68, 0.52, 0.14],
    [-0.46, 0.42, zBoca - 0.12, 0.42, 0.34, 0.11],
    [0.48, 0.44, zBoca - 0.12, 0.40, 0.32, 0.10],
  ]
  for (let o = 0; o < orelhas.length; o++) {
    const [ox, oy, oz, larg, proj, esp] = orelhas[o]
    // Face superior ondulada concêntrica (normal para cima +Y!)
    bCog.addSuperficie(14, 6, (u, v) => {
      const a = (u - 0.5) * PI * 1.15
      const r = v * (1 + 0.07 * sin(u * PI * 7 + o))
      const x = ox + sin(a) * larg * r
      const z = oz + cos(a) * proj * r
      const onda = sin(v * PI * 3) * 0.015
      const y = oy + (1 - v) * esp * 0.35 + onda
      return [x, y, z]
    }, (_u, v) => {
      if (v > 0.86) return COR_COG_CR
      const faixa = sin(v * PI * 6) * 0.5 + 0.5
      return mistCor(COR_COG_B, COR_COG_T, faixa * 0.7 + v * 0.25)
    }, { inverter: false })
    // Face inferior porosa creme arredondada (normal para baixo -Y!)
    bCog.addSuperficie(14, 5, (u, v) => {
      const a = (u - 0.5) * PI * 1.15
      const r = v * (1 + 0.07 * sin(u * PI * 7 + o))
      const x = ox + sin(a) * larg * r
      const z = oz + cos(a) * proj * r
      const y = oy - (1 - v * v) * esp
      return [x, y, z]
    }, () => COR_COG_CR, { inverter: true })
  }

  // Materiais (MeshStandardMaterial recebendo luz e sombra, mel com shader de preenchimento + brilho quente)
  const matCasca = col.m(criarMatOrganico(T, { roughness: 0.90, ruido: 0.28, escalaR: 3.2, musgo: 0.78, chave: 'col-casca' }))
  const matCera = col.m(criarMatOrganico(T, {
    roughness: 0.56, ruido: 0.16, escalaR: 12, luzPassa: 0.45,
    emissive: 0xd88818, emissiveIntensity: 0.14, chave: 'col-cera',
  }))
  const matCog = col.m(criarMatOrganico(T, { roughness: 0.78, ruido: 0.18, escalaR: 10, luzPassa: 0.35, chave: 'col-cog' }))

  const uMel = { value: 0.5 }
  const uTempo = { value: 0 }
  const matMel = col.m(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.04,
    transparent: true,
    opacity: 0.88,
    emissive: 0xffa01e,
    emissiveIntensity: 0.85,
  }))
  matMel.customProgramCacheKey = () => 'olhos-colmeia-mel-v1'
  matMel.onBeforeCompile = (s) => {
    s.uniforms.uMel = uMel
    s.uniforms.uTempo = uTempo
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute float aOrdem;\nvarying float vOrd;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOrd = aOrdem;')
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform float uMel;\nuniform float uTempo;\nvarying float vOrd;\nvoid main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { if (vOrd > uMel + 0.005) discard;
          float br = 0.90 + 0.10 * sin(uTempo * 1.4 + vOrd * 18.0);
          diffuseColor.rgb *= br; }`)
  }

  grupo.add(
    malha(T, col.g(bCasca.construirGeo(T)), matCasca, 'colmeia-tronco'),
    malha(T, col.g(bCera.construirGeo(T)), matCera, 'colmeia-favo'),
    malha(T, col.g(geoMel), matMel, 'colmeia-mel', false),
    malha(T, col.g(bCog.construirGeo(T)), matCog, 'colmeia-orelha'),
  )

  function atualizar(t = 0, _dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const mel = lim(Number.isFinite(estado?.mel) ? estado.mel : 0.45)
    uMel.value = mel
    uTempo.value = tt
    matMel.emissiveIntensity = 0.55 + mel * 0.70 + sin(tt * 1.5) * 0.06
    matCera.emissiveIntensity = 0.08 + mel * 0.16
  }

  atualizar(0, 0, undefined)
  return {
    grupo,
    pista: { x: 0, y: yBoca, z: zFavo + 0.03 },
    atualizar,
    desligar: () => col.desligar(),
  }
}
