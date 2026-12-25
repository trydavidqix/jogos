// Entrada densa e fechada da Floresta dos Antigos (z = -86 até z = -140):
// fundo fechado com 3 filas escalonadas de troncos gigantes e copas (sem fundo cinzento!),
// chão musgoso contínuo até z = -144, arco acolhedor de raízes em volta de FIM (0, -100),
// raízes a ladear o caminho, salgueiros-mãe, cogumelos grandes, fetos, musgo, pedras e flores.
// ZERO planos duros de névoa.
import {
  BancoIlha, criarRng, hexLin, mistCor, lim, suave, fbm2, malha, pontoLivre,
} from './cena-base.js'
import { criarMatsFase7 } from '../fase7/pecas/base7.js'
import { prepararSalgueiro, prepararCogumelo, prepararCapim } from '../fase7/pecas/floresta.js'

const { sin, cos, abs, hypot, PI } = Math

const C_CHAO_A = hexLin(0x284a22)
const C_CHAO_B = hexLin(0x3e642e)
const C_CHAO_T = hexLin(0x4a3c28)
const C_RAIZ_E = hexLin(0x3a2a1c)
const C_RAIZ_C = hexLin(0x5e442c)
const C_MUSGO_E = hexLin(0x2d5424)
const C_MUSGO_C = hexLin(0x5c8c38)
const C_MUSGO_L = hexLin(0x82aa46)
const C_COPA_1 = hexLin(0x224620)
const C_COPA_2 = hexLin(0x34622a)
const C_COPA_3 = hexLin(0x528238)
const C_COPA_SOL = hexLin(0x86a444)
const C_FETO_A = hexLin(0x366a2c)
const C_FETO_B = hexLin(0x6ca442)
const C_PEDRA_E = hexLin(0x4c5250)
const C_PEDRA_C = hexLin(0x7c827c)
const C_FLOR_OURO = hexLin(0xf2cf58)
const C_FLOR_AZUL = hexLin(0x8ac4e8)
const C_FLOR_ROSA = hexLin(0xe8a4b2)
const C_BRILHO_ARCO = hexLin(0xf8cf62)

function registrarComSombra(col, obj, cast = true) {
  if (!obj) return
  obj.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = cast
      n.receiveShadow = true
    }
    if (n.geometry) col.g(n.geometry)
    if (Array.isArray(n.material)) n.material.forEach((m) => col.m(m))
    else if (n.material) col.m(n.material)
  })
}

/** Chão musgoso estendido de z = -103 até z = -144 (largo de -34 a +34) para fechar o horizonte da floresta. */
function criarGeoChaoFloresta(T) {
  const b = new BancoIlha()
  b.addSuperficie(28, 18, (u, v) => {
    const x = -34 + u * 68
    const z = -144 + v * 41 // v=0 -> -144, v=1 -> -103
    const n = fbm2(x * 0.14 + 2.3, z * 0.14 - 4.1)
    const fundo = 1 - suave(0.55, 0.98, v)
    const bordaX = suave(4.5, 22.0, abs(x))
    // Flush em y = -0,01 perto da emenda com o tabuleiro (z = -103..-107) e suave colina no fundo!
    const y = -0.01 + (fundo * 0.95 + bordaX * 0.85) * (0.45 + 0.55 * n) * (1 - suave(0.84, 1.0, v))
    return [x, y, z]
  }, (_u, v, p) => {
    const n = fbm2(p[0] * 0.28 + 1.5, p[2] * 0.28)
    const trilha = (1 - suave(1.5, 3.2, abs(p[0]))) * suave(0.65, 1.0, v)
    let c = mistCor(C_CHAO_A, C_CHAO_B, 0.5 + 0.5 * n)
    c = mistCor(c, C_CHAO_T, trilha * 0.65)
    return c
  })
  return b.construirGeo(T)
}

/** Adiciona um tronco gigante antigo com raízes sapopembas e copa densa em camadas (estilo Fase 7). */
function addArvoreAntiga(bTr, bCo, x, z, altura, raio, seed) {
  const inclinX = sin(seed * 2.1) * 0.45
  const inclinZ = cos(seed * 1.7) * 0.35
  // Tronco principal robusto e ligeiramente retorcido
  bTr.addTubo([
    [x, -0.35, z],
    [x + inclinX * 0.35, altura * 0.35, z + inclinZ * 0.35],
    [x + inclinX * 0.85, altura * 0.72, z + inclinZ * 0.75],
    [x + inclinX, altura, z + inclinZ],
  ], [raio * 1.38, raio * 0.92, raio * 0.72, raio * 0.46], 8,
    (t) => mistCor(C_RAIZ_E, t < 0.25 ? C_MUSGO_E : C_RAIZ_C, t * 0.7), { seg: 10, rug: 0.11, seed })

  // 3 raízes sapopembas saindo da base para o chão
  for (let k = 0; k < 3; k++) {
    const a = seed * 1.3 + (k / 3) * PI * 2
    const ca = cos(a), sa = sin(a)
    bTr.addTubo([
      [x + ca * raio * 0.5, altura * 0.18, z + sa * raio * 0.5],
      [x + ca * raio * 1.45, 0.36, z + sa * raio * 1.45],
      [x + ca * raio * 2.25, -0.25, z + sa * raio * 2.25],
    ], [raio * 0.45, raio * 0.30, raio * 0.14], 6,
      (t) => mistCor(C_RAIZ_E, C_MUSGO_E, 0.3 + t * 0.5), { seg: 8, rug: 0.08 })
  }

  // Copa larga e cheia com 5 tufos macios sobrepostos (fecha totalmente o céu atrás do arco!)
  const cx = x + inclinX
  const cz = z + inclinZ
  const rC = raio * 3.8 + 1.6
  const paleta = [C_COPA_1, C_COPA_2, C_COPA_3, C_COPA_SOL]
  bCo.addCopaRedonda(cx, altura * 0.92, cz, rC, rC * 0.62, rC, paleta, seed, 5, 6, 4)
}

/** Adiciona um feto (samambaia) com 6 a 8 frondes arqueadas de ponta redonda. */
function addFeto(bFeto, x, z, esc, seed) {
  const n = 7
  for (let i = 0; i < n; i++) {
    const yaw = seed + (i / n) * PI * 2 + sin(seed + i) * 0.22
    const comp = (0.78 + (i % 3) * 0.16) * esc
    const larg = 0.28 * esc
    bFeto.addFolhaRedonda(x, 0.04, z, yaw, -0.34 - (i % 2) * 0.14, comp, larg, 0.42, C_FETO_A, C_FETO_B, { nu: 2, nv: 4 })
  }
}

/** Monta toda a Floresta dos Antigos (z = -86..-144) e devolve `{ grupo, atualizar }`. */
export function montarFloresta(T, col, mats, plano, casas, tentarPor) {
  const grupo = new T.Group()
  grupo.name = 'brinquedo-floresta'
  const rng = criarRng(7709)

  const m7 = criarMatsFase7(T)
  for (const m of Object.values(m7)) col.m(m)
  const criarSalgueiro = prepararSalgueiro(T, m7)
  const criarCogumelo = prepararCogumelo(T, m7)
  const criarCapim = prepararCapim(T, m7)
  const salgueirosAnim = []

  // === 1. CHÃO MUSGOSO ESTENDIDO ATÉ z = -144 (recebe sombra!) ===
  const chaoFl = malha(T, col.g(criarGeoChaoFloresta(T)), mats.feltro, 'floresta-chao-fundo', false)
  chaoFl.receiveShadow = true
  grupo.add(chaoFl)

  // === 2. ARCO GRANDIOSO DE RAÍZES À VOLTA DO PONTO FIM (0, -100): "a entrada é aqui!" ===
  // Largura livre > 5,4 m e altura > 4,8 m -> acolhedor, icônico e NUNCA tapa o menino nem a câmera!
  const bArco = new BancoIlha()
  const fx = plano.FIM.x
  const fz = plano.FIM.z - 1.6 // logo atrás do marco FIM (-101,6) para emoldurar a chegada!
  // Dois troncos-raízes trançados subindo dos dois lados e cruzando lá no alto
  bArco.addTubo([
    [fx - 4.4, -0.25, fz + 0.7],
    [fx - 3.6, 1.85, fz + 0.15],
    [fx - 2.3, 4.15, fz - 0.15],
    [fx + 0.1, 5.25, fz],
    [fx + 2.4, 4.10, fz + 0.18],
    [fx + 3.6, 1.85, fz - 0.1],
    [fx + 4.4, -0.25, fz + 0.6],
  ], [0.72, 0.56, 0.44, 0.36, 0.44, 0.56, 0.72], 9,
    (t) => mistCor(C_RAIZ_E, C_MUSGO_C, 0.25 + sin(t * PI) * 0.45), { seg: 28, rug: 0.11, seed: 4 })
  // Raiz secundária entrelaçada dando silhueta orgânica de conto de fadas
  bArco.addTubo([
    [fx - 3.8, -0.20, fz - 0.8],
    [fx - 3.2, 2.35, fz - 0.3],
    [fx - 1.3, 4.75, fz + 0.28],
    [fx + 1.4, 4.70, fz - 0.22],
    [fx + 3.3, 2.20, fz + 0.32],
    [fx + 3.9, -0.20, fz - 0.7],
  ], [0.44, 0.34, 0.26, 0.26, 0.34, 0.44], 7,
    (t) => mistCor(C_RAIZ_C, C_MUSGO_L, 0.30 + sin(t * PI) * 0.35), { seg: 24, rug: 0.09, seed: 9 })
  // Raízes que se esparramam das duas bases para abraçar o chão
  for (const sx of [-1, 1]) {
    bArco.addTubo([
      [fx + sx * 3.9, 0.72, fz + 0.4],
      [fx + sx * 5.2, 0.28, fz + 1.8],
      [fx + sx * 6.4, -0.15, fz + 3.0],
    ], [0.36, 0.24, 0.12], 6, (t) => mistCor(C_RAIZ_E, C_MUSGO_E, t * 0.6), { seg: 10 })
    bArco.addTubo([
      [fx + sx * 4.0, 0.68, fz - 0.5],
      [fx + sx * 5.6, 0.24, fz - 1.9],
      [fx + sx * 7.0, -0.18, fz - 3.2],
    ], [0.34, 0.22, 0.11], 6, (t) => mistCor(C_RAIZ_E, C_MUSGO_E, t * 0.6), { seg: 10 })
  }
  grupo.add(malha(T, col.g(bArco.construirGeo(T)), m7.madeiraViva, 'floresta-arco-fim', true))

  // Copinha musgosa + folhagem sobre o topo do arco + 5 botões de luz dourada acolhedora
  const bArcoFolha = new BancoIlha()
  for (let i = 0; i < 9; i++) {
    const u = i / 8
    const ang = 0.25 + u * (PI - 0.5)
    const ax = fx - cos(ang) * 3.45
    const ay = 1.65 + sin(ang) * 3.75
    const az = fz + sin(i * 2.1) * 0.32
    bArcoFolha.addVolume(ax, ay, az, 0.62, 0.44, 0.56, C_COPA_2, C_MUSGO_L, { nu: 7, nv: 4, rug: 0.16, seed: 40 + i })
  }
  grupo.add(malha(T, col.g(bArcoFolha.construirGeo(T)), mats.feltro, 'floresta-arco-folhas', true))

  const bLuzArco = new BancoIlha()
  for (let i = 0; i < 5; i++) {
    const u = (i + 0.5) / 5
    const ang = 0.38 + u * (PI - 0.76)
    const lx = fx - cos(ang) * 3.05
    const ly = 1.55 + sin(ang) * 3.42
    bLuzArco.addVolume(lx, ly, fz + 0.25, 0.16, 0.22, 0.16, C_BRILHO_ARCO, hexLin(0xfff4c4), { nu: 7, nv: 4 })
  }
  const matLuzArco = col.m(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.32,
    emissive: 0xf4b840,
    emissiveIntensity: 0.72,
  }))
  grupo.add(malha(T, col.g(bLuzArco.construirGeo(T)), matLuzArco, 'floresta-arco-luzes', false))

  // === 3. FUNDO FECHADO: 3 FILAS ESCALONADAS DE TRONCOS GIGANTES + LATERAIS (z = -88..-136) ===
  const bFundoTr = new BancoIlha()
  const bFundoCo = new BancoIlha()

  // Fila 1 (z = -107..-112): emoldura logo atrás do arco, deixando uma pequena fenda central acolhedora!
  const fila1 = [-22, -16.5, -11.4, -7.0, -3.6, 3.8, 7.4, 11.8, 17.0, 22.5]
  for (let i = 0; i < fila1.length; i++) {
    const tx = fila1[i] + (rng() - 0.5) * 1.0
    const tz = -108.0 - rng() * 3.6
    addArvoreAntiga(bFundoTr, bFundoCo, tx, tz, 11.5 + rng() * 3.5, 0.85 + rng() * 0.38, 100 + i * 3)
  }
  // Fila 2 (z = -115..-122): escalonada cobrindo cada vão da fila 1 (inclusive atrás de x = 0!)
  const fila2 = [-24.5, -19.2, -14.0, -9.2, -5.2, -1.6, 1.9, 5.6, 9.8, 14.5, 19.6, 24.8]
  for (let i = 0; i < fila2.length; i++) {
    const tx = fila2[i] + (rng() - 0.5) * 0.9
    const tz = -116.0 - rng() * 5.2
    addArvoreAntiga(bFundoTr, bFundoCo, tx, tz, 13.0 + rng() * 4.0, 0.98 + rng() * 0.42, 200 + i * 5)
  }
  // Fila 3 (z = -126..-136): parede florestal profunda de gigantes fechando 100% do horizonte!
  const fila3 = [-26, -20.5, -15.2, -10.5, -6.4, -2.8, 0.2, 3.4, 7.0, 11.2, 16.0, 21.2, 26.5]
  for (let i = 0; i < fila3.length; i++) {
    const tx = fila3[i] + (rng() - 0.5) * 1.1
    const tz = -126.5 - rng() * 8.5
    addArvoreAntiga(bFundoTr, bFundoCo, tx, tz, 14.5 + rng() * 4.5, 1.12 + rng() * 0.45, 300 + i * 7)
  }
  // Laterais altas fora do caminho (z = -88..-104, |x| = 9.5..19.5) para abraçar quem entra na floresta!
  const laterais = [
    [-11.2, -89.5], [11.0, -90.2], [-15.8, -92.8], [16.0, -93.2],
    [-12.2, -99.8], [12.0, -100.4], [-17.5, -101.2], [17.4, -102.0],
    [-9.6, -104.2], [9.8, -104.5],
  ]
  for (let i = 0; i < laterais.length; i++) {
    const [tx, tz] = laterais[i]
    addArvoreAntiga(bFundoTr, bFundoCo, tx, tz, 10.5 + rng() * 3.0, 0.78 + rng() * 0.28, 400 + i * 4)
    if (abs(tx) < plano.LADO - 1.2 && tentarPor(tx, tz, 1.1)) {
      casas.push({ x: tx, z: tz, r: 1.05 })
    }
  }
  grupo.add(malha(T, col.g(bFundoTr.construirGeo(T)), m7.madeiraViva, 'floresta-troncos-fundo', true))
  grupo.add(malha(T, col.g(bFundoCo.construirGeo(T)), mats.feltro, 'floresta-copas-fundo', true))

  // === 4. DOIS SALGUEIROS-MÃE DA FASE 7 EMOLDURANDO A ENTRADA ===
  for (const [sx, sz, rot] of [[-7.6, -95.2, 0.72], [7.6, -95.8, -0.72]]) {
    if (!tentarPor(sx, sz, 1.75)) continue
    const s = criarSalgueiro()
    s.grupo.scale.setScalar(0.58)
    s.grupo.position.set(sx, 0, sz)
    s.grupo.rotation.y = rot
    registrarComSombra(col, s.grupo, true)
    grupo.add(s.grupo)
    salgueirosAnim.push(s)
    casas.push({ x: sx, z: sz, r: 1.72 })
  }

  // === 5. RAÍZES MUSGOSAS LADEANDO O CAMINHO (z = -86..-106) ===
  const bRaiz = new BancoIlha()
  const raizesDef = [
    [[-11.8, -88.2], [-7.4, -89.6], [-4.4, -88.8]],
    [[11.8, -88.5], [7.5, -89.8], [4.5, -89.0]],
    [[-10.6, -92.5], [-6.6, -93.8], [-3.8, -93.2]],
    [[10.8, -92.8], [6.8, -94.0], [3.9, -93.4]],
    [[-11.2, -97.6], [-6.8, -98.2], [-4.0, -97.4]],
    [[11.2, -97.4], [6.9, -98.0], [4.1, -97.2]],
    [[-10.8, -104.2], [-6.4, -103.5], [-3.8, -105.0]],
    [[10.8, -104.0], [6.4, -103.4], [3.8, -104.8]],
  ]
  for (let i = 0; i < raizesDef.length; i++) {
    const [p0, p1, p2] = raizesDef[i]
    bRaiz.addTubo([[p0[0], 0.82, p0[1]], [p1[0], 0.38, p1[1]], [p2[0], -0.10, p2[1]]],
      [0.48, 0.34, 0.15], 7, (t) => mistCor(C_RAIZ_E, C_MUSGO_C, 0.32 + t * 0.48), { seg: 16, rug: 0.10, seed: 20 + i })
  }
  grupo.add(malha(T, col.g(bRaiz.construirGeo(T)), m7.madeiraViva, 'floresta-raizes', true))

  // === 6. COGUMELOS GRANDES E CAPIM DA FASE 7 ===
  const cogPos = [
    [-4.8, -88.4, 0, 0.68], [5.0, -88.8, 1, 0.64],
    [-5.6, -93.6, 2, 0.74], [5.5, -93.2, 0, 0.70],
    [-4.9, -98.8, 1, 0.62], [5.1, -98.6, 2, 0.66],
    [-5.4, -103.4, 0, 0.78], [5.3, -103.6, 1, 0.76],
    [-3.4, -106.2, 2, 0.64], [3.6, -106.4, 0, 0.68],
  ]
  for (const [cx, cz, tp, sc] of cogPos) {
    if (cz > -104 && !pontoLivre(cx, cz, 0.55, plano)) continue
    const c = criarCogumelo(tp, 1.05)
    c.grupo.scale.setScalar(sc)
    c.grupo.position.set(cx, 0, cz)
    registrarComSombra(col, c.grupo, true)
    grupo.add(c.grupo)
  }

  const capPos = [
    [-4.3, -90.6], [4.4, -90.8], [-5.8, -96.5], [5.9, -96.8],
    [-4.4, -99.8], [4.5, -100.0], [-6.8, -104.2], [6.8, -104.5],
  ]
  for (const [gx, gz] of capPos) {
    if (gz > -104 && !pontoLivre(gx, gz, 0.45, plano)) continue
    const cp = criarCapim()
    cp.grupo.scale.setScalar(0.54)
    cp.grupo.position.set(gx, 0, gz)
    registrarComSombra(col, cp.grupo, false)
    grupo.add(cp.grupo)
  }

  // === 7. FETOS, MUSGO NO CHÃO, PEDRAS MUSGOSAS E FLORES PEQUENAS (batched em 3 malhas!) ===
  const bFetos = new BancoIlha()
  const bPedraMusgo = new BancoIlha()
  const bFlores = new BancoIlha()

  const fetoPts = [
    [-3.6, -87.4], [3.7, -87.8], [-6.2, -89.8], [6.4, -90.0],
    [-3.8, -91.8], [3.9, -92.0], [-8.8, -92.4], [8.6, -92.6],
    [-4.2, -95.0], [4.3, -95.2], [-9.4, -97.2], [9.5, -97.4],
    [-3.7, -98.0], [3.8, -98.2], [-6.6, -101.2], [6.5, -101.4],
    [-4.6, -104.8], [4.8, -104.6], [-8.2, -106.5], [8.0, -106.8],
    [-2.8, -108.5], [2.9, -108.8], [-5.5, -110.2], [5.6, -110.4],
  ]
  for (let i = 0; i < fetoPts.length; i++) {
    const [fxP, fzP] = fetoPts[i]
    addFeto(bFetos, fxP, fzP, 0.85 + (i % 3) * 0.24, 15 + i * 2.7)
  }
  grupo.add(malha(T, col.g(bFetos.construirGeo(T)), mats.papel, 'floresta-fetos', false))

  // Almofadas de musgo no chão + pedras musgosas ladeando o caminho e o arco FIM
  const pedraMusgoPts = [
    [-3.5, -88.6, 0.58], [3.6, -89.0, 0.52], [-6.8, -91.2, 0.84], [6.6, -91.6, 0.78],
    [-3.8, -94.4, 0.62], [4.0, -94.8, 0.56], [-9.2, -95.6, 0.92], [9.4, -96.0, 0.88],
    [-3.6, -99.2, 0.64], [3.7, -99.4, 0.60], [-5.2, -102.2, 0.86], [5.2, -102.4, 0.82],
    [-7.6, -105.6, 1.05], [7.8, -105.8, 0.98], [-2.9, -107.6, 0.74], [3.1, -107.8, 0.78],
  ]
  for (let i = 0; i < pedraMusgoPts.length; i++) {
    const [px, pz, sc] = pedraMusgoPts[i]
    // Pedra arredondada parcialmente enterrada + capinha de musgo verde no topo
    bPedraMusgo.addVolume(px, 0.22 * sc, pz, 0.72 * sc, 0.42 * sc, 0.64 * sc, C_PEDRA_E, C_PEDRA_C, {
      nu: 8, nv: 5, rug: 0.14, seed: 50 + i, achataBase: 0.4,
    })
    bPedraMusgo.addVolume(px + 0.08 * sc, 0.44 * sc, pz - 0.05 * sc, 0.58 * sc, 0.16 * sc, 0.52 * sc,
      C_MUSGO_E, C_MUSGO_L, { nu: 7, nv: 4, rug: 0.16, seed: 80 + i })
    // Almofada rasa de musgo no chão ao lado
    bPedraMusgo.addVolume(px + (px > 0 ? -0.65 : 0.65), 0.04, pz + 0.45, 0.72 * sc, 0.14 * sc, 0.62 * sc,
      C_MUSGO_E, C_MUSGO_C, { nu: 7, nv: 4, rug: 0.12, seed: 110 + i, achataBase: 0.5 })
  }
  grupo.add(malha(T, col.g(bPedraMusgo.construirGeo(T)), mats.feltro, 'floresta-pedras-musgo', true))

  // Pequenas flores luminosas da floresta em tufinhos junto às margens e ao arco FIM
  const coresFlor = [C_FLOR_OURO, C_FLOR_AZUL, C_FLOR_ROSA]
  const florCentros = [
    [-2.9, -87.8], [2.9, -88.2], [-3.1, -91.2], [3.2, -91.5],
    [-3.0, -95.4], [3.1, -95.8], [-3.2, -99.6], [3.3, -99.8],
    [-4.2, -102.6], [4.2, -102.8], [-2.6, -105.0], [2.7, -105.2],
  ]
  for (let i = 0; i < florCentros.length; i++) {
    const [cx, cz] = florCentros[i]
    for (let k = 0; k < 4; k++) {
      const a = i * 1.9 + k * 1.65
      const r = 0.22 + (k % 2) * 0.28
      const fxF = cx + cos(a) * r
      const fzF = cz + sin(a) * r
      const h = 0.24 + (k % 3) * 0.08
      const cF = coresFlor[(i + k) % coresFlor.length]
      bFlores.addTubo([[fxF, -0.02, fzF], [fxF, h, fzF]], [0.022, 0.016], 4, () => C_FETO_A, { seg: 3, direto: true })
      bFlores.addVolume(fxF, h + 0.04, fzF, 0.11, 0.055, 0.11, cF, hexLin(0xffffff), { nu: 6, nv: 3, rug: 0.04 })
    }
  }
  grupo.add(malha(T, col.g(bFlores.construirGeo(T)), mats.feltro, 'floresta-flores', false))

  const estSalg = { acordado: 0.55, vento: 0.65 }

  function atualizar(dt, t, estado) {
    const calmo = Boolean(estado?.calmo)
    estSalg.vento = calmo ? 0.15 : 0.65
    for (let i = 0; i < salgueirosAnim.length; i++) salgueirosAnim[i].atualizar(t, dt, estSalg)
    // Brilho suave e respirante dos botões de luz no arco de FIM
    matLuzArco.emissiveIntensity = calmo ? 0.65 : (0.64 + sin(t * 1.8) * 0.12)
  }

  return { grupo, atualizar }
}
