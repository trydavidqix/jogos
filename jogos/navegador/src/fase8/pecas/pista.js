// Troços modulares de 4 m da pista de corrida na bancada da forja, feitos de ferramentas gigantes:
// 'regua', 'rampa' (martelo), 'curva' (ferradura), 'ponte' (serrote sem fio), 'looping' (mola), 'salto' (fole).
// Todas as pontas têm a mesma largura (2,6 m) e encaixam pela interface { entrada, saida, largura }.
import {
  BancoCor, criarQuadro, quadroEm, hexLin,
  addSuperficieArco, addTuboArcoCor, addCaixaBoleada,
  malhaPeca,
} from './base8.js'

const { sin, cos, abs, PI } = Math

const LARGURA = 2.6
const MEIA = LARGURA * 0.5 // 1,3 m
const ALT_PISO = 0.14
const R_CURVA = 4.0 / (PI * 0.5) // ~2,5465 m -> arco de 90 graus tem exatamente 4,0 m!

const COR_ACO = hexLin(0x7c828a)
const COR_ACO_ESC = hexLin(0x4b5058)
const COR_LATAO = hexLin(0xc89a42)
const COR_FERRO = hexLin(0x3e4046)
const COR_MAD_A = hexLin(0x885c34)
const COR_MAD_B = hexLin(0x5e3c20)
const COR_COURO = hexLin(0x5c361e)
const COR_COBRE = hexLin(0xb87034)

/** Constrói geometrias cacheadas para os 6 tipos de pista e devolve fábrica pista(tipo). */
export function prepararPista(T, m8) {
  const cache = new Map()
  const q0 = criarQuadro(0, 0, 0)

  function montar(tipo) {
    if (cache.has(tipo)) return cache.get(tipo)
    const bMetal = new BancoCor()
    const bMad = new BancoCor()
    const bCouro = new BancoCor()
    let saida = { x: 0, y: ALT_PISO, z: 4.0, rumo: 0 }

    if (tipo === 'rampa') {
      // Martelo gigante formando rampa suave de y = 0,14 até y = 1,14 m em z = 0..4 m
      saida = { x: 0, y: ALT_PISO + 1.0, z: 4.0, rumo: 0 }
      const yEm = (u) => ALT_PISO + u * 1.0
      // Faixa superior da rampa (normal +y: dP/du=+z, dP/dv=+x => (+x)x(+z)=-y -> inverter: true dá +y!)
      addSuperficieArco(bMad, q0, 12, 4, (u, v) => [(v * 2 - 1) * MEIA, yEm(u), u * 4.0],
        (u) => (u > 0.72 ? COR_ACO_ESC : COR_MAD_A), { inverter: true })
      // Laterais da rampa descendo até y = 0 (sólida, sem flutuar!)
      for (const sx of [-1, 1]) {
        addSuperficieArco(bMad, q0, 12, 2, (u, v) => [sx * MEIA, v * yEm(u), u * 4.0],
          (u) => (u > 0.72 ? COR_FERRO : COR_MAD_B), { inverter: sx < 0 })
      }
      addCaixaBoleada(bMad,quadroEm(q0,0,.55,3.96),2.58,1.1,.08,.02,COR_MAD_B)
      // Cabeça pesada do martelo coroando a ponta alta (z = 3,35..4,0 m, sem tapar a pista!)
      for (const sx of [-1, 1]) {
        addCaixaBoleada(bMetal, quadroEm(q0, sx * (MEIA + 0.36), 0.62, 3.55), 0.72, 1.24, 0.92, 0.08, COR_FERRO)
      }
    } else if (tipo === 'curva') {
      // Ferradura gigante de ferro forjado fazendo curva exata de 90 graus (arco = 4,0 m!)
      saida = { x: R_CURVA, y: ALT_PISO, z: R_CURVA, rumo: PI * 0.5 }
      const ptCurva = (a, lado, y) => [R_CURVA * (1 - cos(a)) + cos(a) * lado, y, R_CURVA * sin(a) - sin(a) * lado]
      // Piso curvo da ferradura (u=a, v=lado de -MEIA a +MEIA): em a=0, dP/du=+z, dP/dv=+x => inverter: true dá +y!
      addSuperficieArco(bMetal, q0, 20, 6, (u, v) => ptCurva(u * PI * 0.5, (v * 2 - 1) * MEIA, ALT_PISO),
        (u, v) => (abs(v - 0.5) > 0.40 ? COR_ACO : COR_FERRO), { inverter: true })
      // Bordas laterais descendo até y = 0 + guarda baixa da ferradura
      for (const sx of [-1, 1]) {
        addSuperficieArco(bMetal, q0, 20, 2, (u, v) => ptCurva(u * PI * 0.5, sx * MEIA, v * ALT_PISO),
          () => COR_ACO_ESC, { inverter: sx < 0 })
      }
      // Cravos/furos salientes típicos de ferradura nas bordas externas
      for (let k = 1; k <= 5; k++) {
        const a = (k / 6) * PI * 0.5
        const p = ptCurva(a, -(MEIA + 0.12), ALT_PISO + 0.08)
        addCaixaBoleada(bMetal, criarQuadro(p[0], p[1], p[2], a), 0.22, 0.16, 0.28, 0.03, COR_LATAO)
      }
    } else if (tipo === 'ponte') {
      // Serrote gigante sem fio deitado plano (z = 0..4 m, y = 0,14 m) com dentes rombudos seguros + cabo lateral!
      addCaixaBoleada(bMetal, quadroEm(q0, 0, ALT_PISO * 0.5, 2.0), LARGURA, ALT_PISO, 4.0, 0.02,
        (nx) => (abs(nx) > 0.85 ? COR_ACO_ESC : COR_ACO))
      // Dentes rombudos decorativos ao longo da borda esquerda (+x) — sem pontas afiadas!
      for (let k = 0; k < 8; k++) {
        const lz = 0.25 + k * 0.50
        addCaixaBoleada(bMetal, quadroEm(q0, MEIA + 0.14, ALT_PISO * 0.5, lz, 0.45), 0.28, ALT_PISO * 0.85, 0.28, 0.04, COR_ACO_ESC)
      }
      // Cabo de madeira torneado do serrote encostado na lateral direita (-x)
      addCaixaBoleada(bMad, quadroEm(q0, -(MEIA + 0.34), 0.24, 0.72), 0.66, 0.46, 1.15, 0.08, COR_MAD_A)
      addCaixaBoleada(bMad, quadroEm(q0, -(MEIA + 0.34), 0.24, 0.72), 0.22, 0.50, 0.52, 0.05, COR_MAD_B)
    } else if (tipo === 'looping') {
      // Mola gigante de aço forjado contínua: entrada (0, 0.14, 0) -> espira vertical de 360° -> saída (0, 0.14, 4)
      const nS = 90
      const ptMola = (u) => {
        if (u <= 0.2) {
          const t = u / 0.2
          return [-0.36 * (3 * t * t - 2 * t * t * t), ALT_PISO, 2.0 * t, 0, 1, 0]
        }
        if (u >= 0.8) {
          const t = (u - 0.8) / 0.2
          return [0.36 * (1 - (3 * t * t - 2 * t * t * t)), ALT_PISO, 2.0 + 2.0 * t, 0, 1, 0]
        }
        const t = (u - 0.2) / 0.6, th = t * PI * 2, Rl = 1.48
        return [-0.36 + 0.72 * t, ALT_PISO + Rl * (1 - cos(th)), 2.0 + Rl * sin(th), 0, cos(th), -sin(th)]
      }
      // Face interna e face externa da fita de aço da mola (espessura real de 0,08 m, sem back-face sumindo!)
      for (const [off, inv] of [[0, true], [-0.08, false]]) {
        addSuperficieArco(bMetal, q0, nS, 4, (u, v) => {
          const [cx, cy, cz, _nx, ny, nz] = ptMola(u)
          const w = u > 0.22 && u < 0.78 ? 1.05 : MEIA
          return [cx + (v * 2 - 1) * w, cy + ny * off, cz + nz * off]
        }, (u, v) => (abs(v - 0.5) > 0.38 ? COR_COBRE : COR_ACO_ESC), { inverter: inv })
      }
      // Base de ferro firme ligando entrada (z = 0) até saída (z = 4) sob a mola
      addCaixaBoleada(bMetal, quadroEm(q0, 0, ALT_PISO * 0.5, 2.0), LARGURA, ALT_PISO, 4.0, 0.02, COR_FERRO)
    } else if (tipo === 'salto') {
      // Fole gigante de ferreiro formando rampa de salto (y = 0,14 -> 0,92 m em z = 0..4 m)
      saida = { x: 0, y: ALT_PISO + 0.78, z: 4.0, rumo: 0 }
      const yEm = (u) => ALT_PISO + u * 0.78
      // Tábua superior de madeira do fole com rebites de latão
      addSuperficieArco(bMad, q0, 10, 4, (u, v) => [(v * 2 - 1) * MEIA, yEm(u), u * 4.0],
        (u, v) => (abs(v - 0.5) > 0.42 ? COR_LATAO : COR_MAD_A), { inverter: true })
      // Sanfona de couro dobrado nas laterais do fole até y = 0
      for (const sx of [-1, 1]) {
        addSuperficieArco(bCouro, q0, 10, 5, (u, v) => {
          const dobra = sin(v * PI * 4) * 0.12 * u
          return [sx * (MEIA - dobra), v * yEm(u), u * 4.0]
        }, () => COR_COURO, { inverter: sx < 0 })
      }
      addCaixaBoleada(bCouro,quadroEm(q0,0,.425,3.95),2.52,.85,.08,.025,COR_COURO)
      for (let k=1;k<=4;k++)addCaixaBoleada(bCouro,quadroEm(q0,0,k*.175,4),2.44,.05,.04,.01,COR_MAD_B)
      // Bico de latão do fole saindo na base frontal (z = 4,0)
      addTuboArcoCor(bMetal, quadroEm(q0, 0, 0.24, 3.85, 0, PI * 0.5, 0), [[0, 0, 0], [0, 0.55, 0]], [0.24, 0.12], 8, () => COR_LATAO)
    } else {
      // 'regua' (padrão): régua gigante de latão e aço (z = 0..4 m, y = 0,14 m) com marcações milimetradas!
      addCaixaBoleada(bMetal, quadroEm(q0, 0, ALT_PISO * 0.5, 2.0), LARGURA, ALT_PISO, 4.0, 0.02, COR_ACO)
      // Traços de medição em latão ao longo das duas bordas (fora da pista central)
      for (let k = 0; k <= 16; k++) {
        const lz = 0.12 + (k / 16) * 3.76
        const comp = k % 4 === 0 ? 0.34 : 0.18
        for (const sx of [-1, 1]) {
          addCaixaBoleada(bMad, quadroEm(q0, sx * (MEIA - comp * 0.5 - 0.04), ALT_PISO + 0.008, lz), comp, 0.016, 0.032, 0.004, COR_LATAO)
        }
      }
    }

    const res = {
      metal: bMetal.construirGeo(T),
      mad: bMad.construirGeo(T),
      couro: bCouro.construirGeo(T),
      saida,
    }
    cache.set(tipo, res)
    return res
  }

  return function criarPista(tipo = 'regua') {
    const chave = ['regua', 'rampa', 'curva', 'ponte', 'looping', 'salto'].includes(tipo) ? tipo : 'regua'
    const g = montar(chave)
    const grupo = new T.Group()
    grupo.name = `peca-pista-${chave}`

    if (g.metal) grupo.add(malhaPeca(T, g.metal, m8.metalForja, `pista-${chave}-metal`))
    if (g.mad) grupo.add(malhaPeca(T, g.mad, m8.madeira, `pista-${chave}-mad`))
    if (g.couro) grupo.add(malhaPeca(T, g.couro, m8.couro, `pista-${chave}-couro`))

    const entrada = { x: 0, y: ALT_PISO, z: 0, rumo: 0 }
    const saida = { ...g.saida }

    function atualizar() {}

    return { grupo, atualizar, entrada, saida, largura: LARGURA }
  }
}
