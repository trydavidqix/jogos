// Peças de cenário ("coisas") de A Minha Ilha (O Segredo das Oito Ilhas):
// criarCoisa(T, nome, variante) -> { partes: [{ geo, mat }], altura }
// Máximo 2 partes por peça (pronto para InstancedMesh), base em y = 0 (barco com linha d'água em y = 0),
// cabe em 2,2 x 2,2 m (copas até +0,4 m), até 2500 triângulos por peça, curvas suaves (>= 16 pts),
// massas arredondadas com folhas de ponta redonda e cores pintadas por vértice.
import {
  BancoIlha, criarRng, hexLin, mistCor, lim, criarMatIlha,
} from './base.js'

const { sin, cos, abs, PI } = Math

const C_TRONCO_E = hexLin(0x4e3522)
const C_TRONCO_C = hexLin(0x7c5838)
const C_PALM_TR = hexLin(0x886240)
const C_VERDE_E = hexLin(0x2e5e28)
const C_VERDE_M = hexLin(0x4c8a36)
const C_VERDE_C = hexLin(0x82b846)
const C_OURO_F = hexLin(0xc8a63e)
const C_ROSA_F = hexLin(0xeb9cb0)
const C_ROSA_C = hexLin(0xfce0e6)
const C_PEDRA_E = hexLin(0x5e6268)
const C_PEDRA_C = hexLin(0xa8a69c)
const C_TERRA = hexLin(0x5a3b24)
const C_TERRA_C = hexLin(0x7c5436)
const C_MAD_E = hexLin(0x6b4528)
const C_MAD_C = hexLin(0xa87648)
const C_FERRO = hexLin(0x2f343c)
const C_VERM = hexLin(0xc24034)
const C_CREME = hexLin(0xf4e8ce)
const C_AZUL = hexLin(0x3a6f98)
const C_OCRE = hexLin(0xe2a83c)
const C_LARANJA = hexLin(0xe87628)
const C_LAV = hexLin(0x7a5cc0)
const C_LAV_C = hexLin(0xb8a2f0)

/** Quantidade oficial de variantes por nome em COISAS. */
const VARIANTES = {
  arvore: 3, palmeira: 2, flores: 3, horta: 2,
  banco: 1, lampiao: 1, banca: 2, barco: 2, fogueira: 1,
}

/** Constrói a peça 3D solicitada com no máximo 2 partes ({ geo, mat }) e <= 2500 triângulos. */
export function criarCoisa(T, nome = 'arvore', variante = 0) {
  const nVar = VARIANTES[nome] || 1
  const v = ((Math.round(Number(variante) || 0) % nVar) + nVar) % nVar

  const b1 = new BancoIlha()
  const b2 = new BancoIlha()
  let mat1 = criarMatIlha(T, { roughness: 0.86 })
  let mat2 = null
  let altura = 1.5

  if (nome === 'arvore') {
    // 3 variantes de árvore cheia com tronco orgânico suave (>= 16 pts) + raízes + copa redonda em tufos!
    const paletas = [
      [C_VERDE_E, C_VERDE_M, C_VERDE_C],
      [C_VERDE_E, C_VERDE_C, C_OURO_F],
      [hexLin(0xbf6882), C_ROSA_F, C_ROSA_C],
    ]
    const corCopa = paletas[v]
    const incl = v === 1 ? 0.24 : (v === 2 ? -0.18 : 0.10)
    const hT = v === 1 ? 2.15 : (v === 2 ? 1.85 : 1.95)
    altura = hT + (v === 1 ? 1.55 : 1.35)

    // Parte 1: tronco curvado suave + 4 raízes + 2 galhos
    b1.addTubo([[0, -0.04, 0], [incl * 0.4, hT * 0.45, -incl * 0.2], [incl, hT, incl * 0.25]],
      [0.34, 0.24, 0.16], 8, (t) => mistCor(C_TRONCO_E, C_TRONCO_C, t), { seg: 16, rug: 0.10, seed: 10 + v })
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * PI * 2 + v * 0.7
      b1.addTubo([[cos(a) * 0.22, 0.36, sin(a) * 0.22], [cos(a) * 0.48, 0.12, sin(a) * 0.48], [cos(a) * 0.72, -0.04, sin(a) * 0.72]],
        [0.14, 0.10, 0.04], 6, () => C_TRONCO_E, { seg: 16, rug: 0.08, seed: 20 + k })
    }
    // Parte 2: copa cheia arredondada com tufos pequenos em vários tons (zero losangos!)
    b2.addCopaRedonda(incl, hT + 0.58, incl * 0.25, 1.05, 0.88, 1.02, corCopa, 30 + v * 17, 10, 7, 5)
    if (v === 1) {
      b2.addCopaRedonda(incl - 0.55, hT + 0.12, -0.25, 0.68, 0.58, 0.65, corCopa, 77, 6, 6, 4)
    } else if (v === 2) {
      b2.addCopaRedonda(incl + 0.48, hT + 0.18, 0.30, 0.66, 0.56, 0.64, corCopa, 91, 6, 6, 4)
    }
    mat2 = criarMatIlha(T, { roughness: 0.80 })
  } else if (nome === 'palmeira') {
    // 2 variantes de palmeira praiana curvada com cocos e frondes de ponta redonda!
    const troncos = v === 0
      ? [[0, 0, 0.58, 2.85, 0.20]]
      : [[-0.24, -0.10, 0.62, 2.75, 0.18], [0.28, 0.12, -0.42, 2.10, 0.15]]
    altura = v === 0 ? 3.25 : 3.15

    for (let ti = 0; ti < troncos.length; ti++) {
      const [x0, z0, lean, hP, r0] = troncos[ti]
      const topoX = x0 + lean, topoZ = z0 + lean * 0.35
      b1.addTubo([
        [x0, -0.04, z0],
        [x0 + lean * 0.38, hP * 0.45, z0 + lean * 0.12],
        [x0 + lean * 0.78, hP * 0.82, z0 + lean * 0.26],
        [topoX, hP, topoZ],
      ], (t) => r0 * (1.15 - t * 0.48) * (1 + 0.08 * sin(t * PI * 18)), 8,
      (t) => mistCor(C_TRONCO_E, C_PALM_TR, 0.35 + t * 0.55), { seg: 18, rug: 0.04, seed: 40 + ti })
      // 3 cocos redondos sob a copa
      for (let c = 0; c < 3; c++) {
        const a = (c / 3) * PI * 2 + ti
        b1.addVolume(topoX + cos(a) * 0.16, hP - 0.12, topoZ + sin(a) * 0.16, 0.11, 0.12, 0.11, C_TRONCO_E, C_MAD_E, { nu: 7, nv: 5, rug: 0.06 })
      }
      // 7 frondes curvas largas de ponta bem arredondada (DoubleSide)
      const nFr = ti === 0 ? 7 : 6
      for (let f = 0; f < nFr; f++) {
        const a = (f / nFr) * PI * 2 + ti * 0.5
        b2.addFolhaRedonda(topoX, hP + 0.02, topoZ, a, -0.12 + (f % 2) * 0.22,
          ti === 0 ? 1.25 : 0.98, 0.42, 0.45, C_VERDE_E, C_VERDE_C, { nu: 4, nv: 6 })
      }
    }
    mat2 = criarMatIlha(T, { roughness: 0.76, side: T.DoubleSide })
  } else if (nome === 'flores') {
    // 3 variantes de canteiro florido (margaridas, papoilas com pedrinhas, lavanda azul/roxa, <= 2150 tris!)
    const rng = criarRng(110 + v * 29)
    altura = v === 2 ? 0.78 : 0.62
    // Parte 1: tapete verde fofo de folhinhas redondas (+ pedrinhas na variante 1)
    const nTap = v === 1 ? 5 : 6
    for (let i = 0; i < nTap; i++) {
      const a = (i / nTap) * PI * 2 + rng() * 0.3
      const d = 0.24 + rng() * 0.42
      b1.addVolume(cos(a) * d, 0.12, sin(a) * d, 0.28, 0.14, 0.26, C_VERDE_E, C_VERDE_C, { nu: 6, nv: 4, rug: 0.14, seed: i * 3 + v })
    }
    if (v === 1) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2
        b1.addVolume(cos(a) * 0.80, 0.11, sin(a) * 0.80, 0.22, 0.12, 0.17, C_PEDRA_E, C_PEDRA_C, { nu: 6, nv: 4, rug: 0.16, rotY: -a })
      }
    }
    // Parte 2: flores redondas e vistosas (lê-se de 25 m e de perto!)
    const coresFlor = v === 0 ? [C_CREME, C_OCRE] : (v === 1 ? [C_VERM, C_LARANJA] : [C_LAV, C_LAV_C])
    const nFl = v === 2 ? 8 : (v === 1 ? 5 : 6)
    for (let i = 0; i < nFl; i++) {
      const a = i * 2.399 + v
      const r = i === 0 ? 0.05 : 0.22 + (i / nFl) * 0.54
      const fx = cos(a) * r, fz = sin(a) * r
      const fy = 0.30 + rng() * (v === 2 ? 0.38 : 0.24)
      b1.addTubo([[fx, 0.05, fz], [fx + 0.03, fy * 0.55, fz], [fx, fy, fz]], 0.022, 4, () => C_VERDE_M, { seg: 16, rug: 0.02 })
      if (v === 2) {
        // Espiga fofa de lavanda
        b2.addVolume(fx, fy + 0.08, fz, 0.092, 0.17, 0.092, coresFlor[0], coresFlor[1], { nu: 6, nv: 5, rug: 0.18, seed: 50 + i })
      } else {
        // Flor com miolo dourado e 5 pétalas redondas cheias
        b2.addVolume(fx, fy + 0.02, fz, 0.072, 0.048, 0.072, C_OCRE, C_CREME, { nu: 5, nv: 3 })
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * PI * 2 + i
          b2.addVolume(fx + cos(pa) * 0.105, fy + 0.01, fz + sin(pa) * 0.105, 0.076, 0.034, 0.076,
            coresFlor[i % 2], C_CREME, { nu: 5, nv: 3, rug: 0.06 })
        }
      }
    }
    mat2 = criarMatIlha(T, { roughness: 0.68 })
  } else if (nome === 'horta') {
    // 2 variantes de horta cercada de madeira com terra fofa e legumes reconhecíveis!
    altura = v === 0 ? 0.65 : 1.15
    // Parte 1: canteiro elevado de madeira boleada + leiras de terra escura
    b1.addBlocoBoleado(0, 0, 0, 1.88, 0.26, 1.72, 0, C_MAD_E, C_MAD_C, { nu: 10, nv: 6, rug: 0.05, seed: 5 + v })
    b1.addBlocoBoleado(0, 0.14, 0, 1.66, 0.18, 1.48, 0, C_TERRA, C_TERRA_C, { nu: 10, nv: 5, rug: 0.09, seed: 9 + v })
    // Parte 2: verduras/legumes
    if (v === 0) {
      // Repolhos redondos + cenouras com rama
      for (const [cx, cz] of [[-0.45, -0.36], [0.0, -0.36], [0.46, -0.36]]) {
        b2.addVolume(cx, 0.42, cz, 0.21, 0.17, 0.21, C_VERDE_E, C_VERDE_C, { nu: 8, nv: 6, rug: 0.14, seed: cx * 9 })
      }
      for (const [cx, cz] of [[-0.50, 0.34], [-0.16, 0.36], [0.18, 0.32], [0.52, 0.36]]) {
        b2.addVolume(cx, 0.33, cz, 0.075, 0.11, 0.075, C_LARANJA, C_OCRE, { nu: 7, nv: 5, rug: 0.06 })
        b2.addVolume(cx, 0.48, cz, 0.12, 0.11, 0.12, C_VERDE_M, C_VERDE_C, { nu: 6, nv: 4, rug: 0.16 })
      }
    } else {
      // Abóboras gordas + treliça com tomates vermelhos!
      for (const [px, pz, s] of [[-0.44, 0.32, 0.23], [0.36, 0.28, 0.26]]) {
        b2.addVolume(px, 0.42, pz, s, s * 0.78, s, C_LARANJA, C_OCRE, { nu: 10, nv: 6, rug: 0.12, seed: px * 7 })
        b2.addVolume(px, 0.42 + s * 0.78, pz, 0.04, 0.08, 0.04, C_VERDE_E, C_VERDE_M, { nu: 5, nv: 4 })
      }
      // Estacas e folhagem com tomatinhos atrás
      for (const sx of [-0.55, 0, 0.55]) {
        b1.addTubo([[sx, 0.25, -0.42], [sx, 1.10, -0.38]], 0.035, 6, () => C_MAD_C, { seg: 16 })
      }
      b2.addCopaRedonda(0, 0.76, -0.38, 0.72, 0.32, 0.26, [C_VERDE_E, C_VERDE_M, C_VERDE_C], 88, 5, 6, 4)
      for (const [tx, ty] of [[-0.38, 0.74], [-0.08, 0.86], [0.22, 0.70], [0.44, 0.84]]) {
        b2.addVolume(tx, ty, -0.18, 0.065, 0.065, 0.065, C_VERM, C_LARANJA, { nu: 6, nv: 4 })
      }
    }
    mat2 = criarMatIlha(T, { roughness: 0.76 })
  } else if (nome === 'banco') {
    // Banco de praça aconchegante de madeira curvada e pés de pedra arredondados (~0,95 m)
    altura = 0.96
    // Parte 1: madeira (assento em 3 ripas boleadas, encosto em 2 ripas, braços curvos)
    for (const zR of [-0.20, 0.0, 0.20]) {
      b1.addBlocoBoleado(0, 0.42, zR, 1.66, 0.08, 0.17, 0, C_MAD_E, C_MAD_C, { nu: 10, nv: 5, rug: 0.03, seed: zR * 10 })
    }
    for (const [yE, zE] of [[0.66, -0.32], [0.84, -0.36]]) {
      b1.addBlocoBoleado(0, yE, zE, 1.64, 0.14, 0.075, 0, C_MAD_E, C_MAD_C, { nu: 10, nv: 5, rug: 0.03, seed: yE * 10 })
    }
    for (const sx of [-0.74, 0.74]) {
      b1.addTubo([[sx, 0.45, 0.28], [sx, 0.62, 0.22], [sx, 0.64, -0.26], [sx, 0.90, -0.36]], 0.055, 7, () => C_MAD_E, { seg: 16 })
      // Parte 2: pés de pedra esculpidos assentes em y = 0
      b2.addBlocoBoleado(sx, 0, 0, 0.18, 0.44, 0.64, 0, C_PEDRA_E, C_PEDRA_C, { nu: 8, nv: 6, rug: 0.06, seed: sx * 5 })
    }
    mat2 = criarMatIlha(T, { roughness: 0.90 })
  } else if (nome === 'lampiao') {
    // Lampião curvo de ferro forjado com vidro âmbar brilhante (~2,85 m)
    altura = 2.88
    // Parte 1: base de pedra + poste curvo suave em 18 pontos + chapéu de ferro
    b1.addVolume(0, 0.16, 0, 0.30, 0.20, 0.30, C_PEDRA_E, C_PEDRA_C, { nu: 10, nv: 6, rug: 0.08, achataBase: 0.4 })
    b1.addTubo([
      [0, 0.12, 0], [0, 1.10, 0], [0, 2.25, 0.02], [0, 2.74, 0.16], [0, 2.78, 0.46], [0, 2.54, 0.56],
    ], [0.095, 0.068, 0.052, 0.044, 0.038, 0.030], 8, () => C_FERRO, { seg: 20, rug: 0.03 })
    b1.addVolume(0, 2.52, 0.56, 0.24, 0.10, 0.24, C_FERRO, C_PEDRA_E, { nu: 10, nv: 5 })
    b1.addVolume(0, 2.08, 0.56, 0.16, 0.06, 0.16, C_FERRO, C_PEDRA_E, { nu: 8, nv: 4 })
    // Parte 2: vidro âmbar acolhedor
    b2.addVolume(0, 2.30, 0.56, 0.18, 0.21, 0.18, hexLin(0xffcc58), hexLin(0xfff2b8), { nu: 10, nv: 7, rug: 0.02 })
    mat1 = criarMatIlha(T, { roughness: 0.58, metalness: 0.35 })
    mat2 = criarMatIlha(T, { roughness: 0.28, emissive: 0xffb840, emissiveIntensity: 0.85 })
  } else if (nome === 'banca') {
    // 2 variantes de banca de feira (0: frutas vermelho-creme; 1: peixe/flores azul-creme)
    altura = 2.15
    const corToldo = v === 0 ? C_VERM : C_AZUL
    // Parte 1: balcão de madeira + 4 postes + caixotes
    b1.addBlocoBoleado(0, 0, 0.10, 1.86, 0.88, 0.96, 0, C_MAD_E, C_MAD_C, { nu: 10, nv: 6, rug: 0.04 })
    for (const [px, pz] of [[-0.84, -0.32], [0.84, -0.32], [-0.84, 0.50], [0.84, 0.50]]) {
      const hP = pz < 0 ? 2.02 : 1.72
      b1.addTubo([[px, 0, pz], [px, hP, pz]], 0.058, 6, () => C_MAD_E, { seg: 16 })
    }
    // Parte 2: toldo listrado ondulado + mercadorias vistosas sobre o balcão!
    b2.addSuperficie(10, 6, (u, w) => {
      const x = (u - 0.5) * 2.08
      const z = -0.44 + w * 1.18
      const y = 2.08 - w * 0.36 + sin(w * PI) * 0.08 + (w > 0.88 ? -0.14 * ((w - 0.88) / 0.12) : 0)
      return [x, y, z]
    }, (u) => (Math.floor(u * 7) % 2 === 0 ? corToldo : C_CREME), { inverter: false })
    // Mercadorias redondas em cima do balcão
    const coresM = v === 0 ? [C_VERM, C_LARANJA, C_OCRE] : [C_AZUL, C_CREME, C_ROSA_F]
    for (let i = 0; i < 9; i++) {
      const mx = -0.62 + (i % 3) * 0.62 + ((i * 3) % 3 - 1) * 0.12
      const mz = -0.05 + Math.floor(i / 3) * 0.16
      b2.addVolume(mx, 0.96, mz, 0.13, 0.11, 0.13, coresM[i % 3], C_CREME, { nu: 7, nv: 5, rug: 0.06 })
    }
    mat2 = criarMatIlha(T, { roughness: 0.80, side: T.DoubleSide })
  } else if (nome === 'barco') {
    // 2 variantes de barco flutuando com LINHA D'ÁGUA EM y = 0! (Quilha abaixo de 0, borda acima de 0!)
    altura = v === 0 ? 0.68 : 2.25
    const corCasco = v === 0 ? C_AZUL : C_VERM
    // Parte 1: casco curvado suave (z = -0,95..+0,95, quilha y = -0,26, borda y = +0,30) + bancos
    b1.addSuperficie(14, 10, (u, w) => {
      const z = (w - 0.5) * 1.96
      const afil = sin(Math.pow(lim(w, 0.001, 0.999), 0.85) * PI)
      const a = (u - 0.5) * PI // -PI/2 (borda esq) -> 0 (quilha) -> +PI/2 (borda dir)
      const x = sin(a) * 0.62 * afil
      const y = -0.26 * cos(a) * (0.4 + 0.6 * afil) + 0.28 * (1 - cos(a)) + (1 - afil) * 0.14
      return [x, y, z]
    }, (u, w) => (abs(u - 0.5) > 0.36 ? C_CREME : mistCor(C_MAD_E, corCasco, 0.45 + 0.45 * sin(w * PI))), { inverter: false })
    // Bancos transversais internos
    for (const zb of [-0.30, 0.25]) {
      b1.addBlocoBoleado(0, 0.10, zb, 0.92, 0.06, 0.22, 0, C_MAD_E, C_MAD_C, { nu: 8, nv: 4 })
    }
    // Parte 2: remos + boia (var 0) OU mastro + vela enfunada (var 1)
    if (v === 0) {
      b2.addTubo([[-0.22, 0.22, -0.58], [-0.14, 0.24, 0.48]], 0.028, 6, () => C_MAD_C, { seg: 16 })
      b2.addTubo([[0.22, 0.22, -0.52], [0.16, 0.24, 0.52]], 0.028, 6, () => C_MAD_C, { seg: 16 })
      b2.addVolume(0.0, 0.24, 0.68, 0.16, 0.12, 0.16, C_VERM, C_CREME, { nu: 8, nv: 5 })
    } else {
      b1.addTubo([[0, 0.06, 0.05], [0, 2.22, 0.02]], [0.055, 0.032], 7, () => C_MAD_E, { seg: 16 })
      // Vela triangular enfunada macia (DoubleSide!)
      b2.addSuperficie(6, 8, (u, w) => {
        const y = 0.46 + w * 1.68
        const larg = (1 - w * 0.88) * 1.05
        const z = 0.06 - u * larg
        const bojo = sin(u * PI) * sin(w * PI) * 0.26
        return [bojo, y, z]
      }, (_u, w) => (Math.floor(w * 4) % 2 === 0 ? C_CREME : C_OCRE))
    }
    mat1 = criarMatIlha(T, { roughness: 0.82, side: T.DoubleSide })
    mat2 = criarMatIlha(T, { roughness: 0.78, side: T.DoubleSide })
  } else {
    // fogueira: anel de pedras redondas, toras cruzadas, brasas e chamas quentes (~0,88 m)
    altura = 0.90
    // Parte 1: 9 pedras arredondadas + 4 toras cruzadas
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2
      b1.addVolume(cos(a) * 0.68, 0.14, sin(a) * 0.68, 0.24, 0.16, 0.20, C_PEDRA_E, C_PEDRA_C, { nu: 7, nv: 5, rug: 0.16, rotY: -a, seed: 10 + i })
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.4
      b1.addTubo([[cos(a) * 0.46, 0.10, sin(a) * 0.46], [-cos(a) * 0.12, 0.34, -sin(a) * 0.12]], [0.095, 0.075], 7, () => C_TRONCO_E, { seg: 16 })
    }
    // Parte 2: brasas e 4 línguas de fogo esculpidas quentes
    b2.addVolume(0, 0.18, 0, 0.42, 0.14, 0.42, hexLin(0xb82814), hexLin(0xff9224), { nu: 10, nv: 5, rug: 0.15 })
    const chamas = [[0, 0.52, 0, 0.20, 0.38], [0.16, 0.42, 0.12, 0.14, 0.26], [-0.15, 0.44, -0.10, 0.14, 0.28], [0.04, 0.38, -0.16, 0.12, 0.22]]
    for (let i = 0; i < chamas.length; i++) {
      const [cx, cy, cz, cr, ch] = chamas[i]
      b2.addVolume(cx, cy, cz, cr, ch, cr, hexLin(0xf05818), hexLin(0xffe066), { nu: 8, nv: 6, rug: 0.12, seed: 30 + i })
    }
    mat2 = criarMatIlha(T, { roughness: 0.45, emissive: 0xff7c22, emissiveIntensity: 0.95 })
  }

  const partes = [{ geo: b1.construirGeo(T), mat: mat1 }]
  if (b2.idx.length > 0 && mat2) partes.push({ geo: b2.construirGeo(T), mat: mat2 })

  return { partes, altura }
}
