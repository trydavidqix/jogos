// Cabana do batedor vista em escala minúscula e objetos gigantes do dia a dia (Fase 9):
// - cabana(modulo?): 'completo' (padrão) ou 'mesa' | 'prateleira' | 'janela' | 'lareira',
//   em módulos que encaixam sem folgas. Expõe alturas dos tampos e referências dos módulos.
// - objeto(tipo): 'livro', 'caneca', 'lapis', 'luva', 'colher', 'novelo', 'dado', 'mapa'.
//   Cada um com superfície andável clara e altura exposta.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  malhaPeca,
} from './base9.js'

const { sin, cos, abs, PI } = Math

const COR_TABUA_A = hexLin(0x7c5434)
const COR_TABUA_B = hexLin(0x5e3d24)
const COR_TABUA_CL = hexLin(0x9a6f46)
const COR_PEDRA_A = hexLin(0x6c727a)
const COR_PEDRA_B = hexLin(0x525860)
const COR_NEVE_J = hexLin(0xd4e2f2)
const COR_BRASA_L = hexLin(0xe87c24)

const COR_CAPA_LIV = hexLin(0x365b7a)
const COR_CAPA_DET = hexLin(0xc89a42)
const COR_PAGINA = hexLin(0xdcd4be)
const COR_CANECA = hexLin(0xb84638)
const COR_CANECA_B = hexLin(0xd8d2c6)
const COR_CACAU = hexLin(0x56321e)
const COR_LAPIS = hexLin(0xd49a34)
const COR_PALITO_A_OBJ = hexLin(0xdcb884)
const COR_BORRACHA = hexLin(0xc87a7a)
const COR_GRAFITE = hexLin(0x2a2e36)
const COR_LUVA_A = hexLin(0x3a6a86)
const COR_LUVA_B = hexLin(0xc8d4e0)
const COR_COLHER = hexLin(0xaeb6c2)
const COR_NOVELO = hexLin(0xb44842)
const COR_DADO = hexLin(0xd6c29a)
const COR_PINO = hexLin(0x2c2620)
const COR_MAPA_A = hexLin(0xd4c298)
const COR_MAPA_B = hexLin(0x88a4b8)

const ALTURAS_CABANA = {
  chao: 0,
  mesa: 3.20,
  prateleira: 5.40,
  janela: 3.80,
  lareira: 4.80,
  lareiraBase: 0.30,
}

/** Constrói módulos encaixáveis da cabana do batedor e devolve fábrica cabana(modulo?). */
export function prepararCabana(T, m9) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = new Map()

  function montarModulo(nome) {
    if (cache.has(nome)) return cache.get(nome)
    const bMad = new BancoCor()
    const bPedra = new BancoCor()
    const bNeve = new BancoCor()
    const bVidro = new BancoCor()
    const bBrasa = new BancoCor()

    if (nome === 'mesa') {
      // Tampo de mesa gigante de pranchas grossas: y topo = 3,20 m (x = -4,8..+4,8, z = -3,0..+3,0)
      for (let i = 0; i < 6; i++) {
        const tz = -2.50 + i * 1.00
        addCaixaBoleada(bMad, quadroEm(q0, 0, 3.04, tz), 9.6, 0.32, 0.96, 0.04,
          i % 2 === 0 ? COR_TABUA_A : COR_TABUA_CL)
      }
      // Travessas sob o tampo + 4 pernas robustas encostadas exatamente em y = 0
      addCaixaBoleada(bMad, quadroEm(q0, 0, 2.66, 0), 8.6, 0.44, 5.2, 0.05, COR_TABUA_B)
      for (const sx of [-4.0, 4.0]) {
        for (const sz of [-2.3, 2.3]) {
          addCaixaBoleada(bMad, quadroEm(q0, sx, 1.44, sz), 0.56, 2.88, 0.56, 0.06, COR_TABUA_B)
        }
      }
    } else if (nome === 'prateleira') {
      // Parede de toras ao fundo (z = -4,85 m, largura 13,4 m fechando cantos com janela e lareira!) + prateleira em y = 5,40 m
      addCaixaBoleada(bMad, quadroEm(q0, 0, 3.60, -4.85), 13.4, 7.20, 0.50, 0.04, COR_TABUA_B)
      addCaixaBoleada(bMad, quadroEm(q0, 0, 5.26, -3.72), 9.2, 0.28, 1.85, 0.04, COR_TABUA_CL)
      // 3 suportes triangulares firmes colados à parede e sob a prateleira
      for (const sx of [-3.6, 0, 3.6]) {
        addCaixaBoleada(bMad, quadroEm(q0, sx, 4.55, -4.42), 0.30, 1.25, 0.34, 0.03, COR_TABUA_A)
        addTuboArcoCor(bMad, q0, [[sx, 4.05, -4.35], [sx, 5.14, -3.05]], 0.14, 6, () => COR_TABUA_A)
      }
    } else if (nome === 'janela') {
      // Parede lateral esquerda com janela grande com geada (peitoril andável em y topo = 3,80 m, x = -6,4 m!)
      // Segmento inferior até y = 3,80 + laterais + verga superior
      addCaixaBoleada(bMad, quadroEm(q0, -6.40, 1.82, 0), 0.56, 3.64, 9.6, 0.04, COR_TABUA_B)
      addCaixaBoleada(bMad, quadroEm(q0, -6.40, 5.25, -3.55), 0.56, 3.50, 2.5, 0.04, COR_TABUA_B)
      addCaixaBoleada(bMad, quadroEm(q0, -6.40, 5.25, 3.55), 0.56, 3.50, 2.5, 0.04, COR_TABUA_B)
      addCaixaBoleada(bMad, quadroEm(q0, -6.40, 6.72, 0), 0.56, 0.96, 9.6, 0.04, COR_TABUA_B)
      // Peitoril largo andável (topo = 3,80 m) + moldura e cruzeta da janela
      addCaixaBoleada(bMad, quadroEm(q0, -6.10, 3.68, 0), 1.35, 0.24, 4.95, 0.04, COR_TABUA_CL)
      addCaixaBoleada(bMad, quadroEm(q0, -6.36, 5.02, 0), 0.20, 2.48, 0.16, 0.02, COR_TABUA_A)
      addCaixaBoleada(bMad, quadroEm(q0, -6.36, 5.02, 0), 0.20, 0.16, 4.65, 0.02, COR_TABUA_A)
      // Vidraça com geada azulada + montinho de neve assentado sobre a borda externa do peitoril!
      addCaixaBoleada(bVidro, quadroEm(q0, -6.48, 5.02, 0), 0.06, 2.40, 4.55, 0.01, COR_NEVE_J)
      for (const sz of [-1.45, 0, 1.45]) {
        addEsferaArcoCor(bNeve, quadroEm(q0, -6.58, 3.84, sz), 0.22, 0.16, 0.68, () => COR_NEVE_J, 9, 6)
      }
    } else if (nome === 'lareira') {
      // Lareira de pedra ao fundo-direita (x = 6,4 m): base/soleira em y = 0,30 m, consolo superior em y = 4,80 m!
      addCaixaBoleada(bPedra, quadroEm(q0, 6.10, 0.15, 0), 2.40, 0.30, 5.20, 0.05, COR_PEDRA_A)
      // Pilares laterais de pedra + fundo fechado + chaminé acima
      for (const sz of [-1.85, 1.85]) {
        addCaixaBoleada(bPedra, quadroEm(q0, 6.25, 2.45, sz), 1.65, 4.30, 1.35, 0.08, COR_PEDRA_B)
      }
      addCaixaBoleada(bPedra, quadroEm(q0, 6.95, 2.45, 0), 0.55, 4.30, 3.20, 0.06, COR_PEDRA_B)
      addCaixaBoleada(bPedra, quadroEm(q0, 6.45, 5.95, 0), 1.45, 2.30, 3.40, 0.08, COR_PEDRA_A)
      // Prateleira/consolo de madeira maciça da lareira (topo exato em y = 4,80 m!)
      addCaixaBoleada(bMad, quadroEm(q0, 5.95, 4.64, 0), 2.25, 0.32, 5.45, 0.05, COR_TABUA_CL)
      // Toras de lenha assentadas sobre a soleira (y = 0,30 m) + brasas calmas no fundo da lareira
      for (const [lz, ry] of [[-0.35, 0.25], [0.32, -0.32], [0, 0.05]]) {
        addTuboArcoCor(bMad, quadroEm(q0, 6.20, 0.46, lz, ry, 0, PI * 0.5), [[0, -0.75, 0], [0, 0.75, 0]], 0.18, 8, () => COR_TABUA_B)
      }
      for (const [bx, bz, br] of [[6.18, -0.45, 0.34], [6.22, 0.05, 0.42], [6.16, 0.52, 0.32]]) {
        addEsferaArcoCor(bBrasa, quadroEm(q0, bx, 0.44, bz), br, br * 0.52, br, () => COR_BRASA_L, 8, 5)
      }
    }

    const res = {
      mad: bMad.construirGeo(T),
      pedra: bPedra.construirGeo(T),
      neve: bNeve.construirGeo(T),
      vidro: bVidro.construirGeo(T),
      brasa: bBrasa.construirGeo(T),
    }
    cache.set(nome, res)
    return res
  }

  function instanciarModulo(nome, matBrasa) {
    const g = montarModulo(nome)
    const mod = new T.Group()
    mod.name = `cabana-${nome}`
    if (g.mad) mod.add(malhaPeca(T, g.mad, m9.madeira, `cabana-${nome}-mad`))
    if (g.pedra) mod.add(malhaPeca(T, g.pedra, m9.pedra, `cabana-${nome}-pedra`))
    if (g.neve) mod.add(malhaPeca(T, g.neve, m9.neve, `cabana-${nome}-neve`))
    if (g.vidro) mod.add(malhaPeca(T, g.vidro, m9.vidroGeada, `cabana-${nome}-vidro`, false))
    if (g.brasa) mod.add(malhaPeca(T, g.brasa, matBrasa, `cabana-${nome}-brasa`, false))
    return mod
  }

  return function criarCabana(modulo = 'completo') {
    const modo = modulo || 'completo'
    const grupo = new T.Group()
    grupo.name = `peca-cabana-${modo}`

    const matBrasa = new T.MeshStandardMaterial({
      color: 0x62240c, vertexColors: true, emissive: 0xe6681c,
      emissiveIntensity: 0.65 * m9.brilho, roughness: 0.48,
    })

    const chaves = modo === 'completo'
      ? ['mesa', 'prateleira', 'janela', 'lareira']
      : (['mesa', 'prateleira', 'janela', 'lareira'].includes(modo) ? [modo] : ['mesa'])

    const modulos = {}
    for (const k of chaves) {
      const m = instanciarModulo(k, matBrasa)
      grupo.add(m)
      modulos[k] = m
    }

    const alturas = { ...ALTURAS_CABANA }
    const tampos = [
      { nome: 'mesa', altura: alturas.mesa, x: 0, z: 0, largura: 9.6, profundidade: 6.0 },
      { nome: 'prateleira', altura: alturas.prateleira, x: 0, z: -3.72, largura: 9.2, profundidade: 1.85 },
      { nome: 'janela', altura: alturas.janela, x: -6.10, z: 0, largura: 1.35, profundidade: 4.95 },
      { nome: 'lareira', altura: alturas.lareira, x: 5.95, z: 0, largura: 2.25, profundidade: 5.45 },
    ]

    function atualizar(t = 0) {
      const tt = Number.isFinite(t) ? t : 0
      // Respiração bem suave das brasas na lareira (sem cintilação rápida!)
      matBrasa.emissiveIntensity = (0.58 + 0.12 * sin(tt * 1.4)) * m9.brilho
    }

    atualizar(0)
    return { grupo, atualizar, alturas, tampos, modulos }
  }
}

/** Constrói geometrias cacheadas dos 8 objetos gigantes do dia a dia e devolve fábrica objeto(tipo). */
export function prepararObjeto(T, m9) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = new Map()

  function montar(tipo) {
    if (cache.has(tipo)) return cache.get(tipo)
    const bA = new BancoCor()
    const bB = new BancoCor()
    let matA = m9.madeira
    let matB = m9.papel
    let altura = 1.0
    let superficie = { largura: 2.0, comprimento: 2.0, altura: 1.0, inclinada: false }

    if (tipo === 'livro') {
      // Livro de capa dura do batedor: degrau plano firme (altura = 0,90 m, 2,6 x 3,4 m)
      matA = m9.pano; matB = m9.papel
      altura = 0.90
      superficie = { largura: 2.6, comprimento: 3.4, altura, inclinada: false }
      addCaixaBoleada(bA, quadroEm(q0, 0, 0.08, 0), 2.65, 0.16, 3.45, 0.03, COR_CAPA_LIV)
      addCaixaBoleada(bA, quadroEm(q0, 0, 0.82, 0), 2.65, 0.16, 3.45, 0.03,
        (nx, ny, nz) => (abs(nx) < 0.55 && abs(nz) < 0.35 && ny > 0.3 ? COR_CAPA_DET : COR_CAPA_LIV))
      addCaixaBoleada(bA, quadroEm(q0, -1.24, 0.45, 0), 0.22, 0.90, 3.45, 0.06, COR_CAPA_LIV)
      addCaixaBoleada(bB, quadroEm(q0, 0.06, 0.45, 0), 2.42, 0.62, 3.24, 0.02, COR_PAGINA)
    } else if (tipo === 'caneca') {
      // Caneca gigante esmaltada cheia de chocolate quente visível no topo (altura = 2,00 m, diâmetro 2,10 m!)
      matA = m9.ceramica; matB = m9.madeira
      altura = 2.00
      superficie = { largura: 2.1, comprimento: 2.1, altura, inclinada: false }
      addTuboArcoCor(bA, q0, [[0, 0, 0], [0, 1.98, 0]], [1.02, 1.06], 20,
        (t) => (t > 0.90 ? COR_CANECA_B : COR_CANECA))
      // Alça curva lateral robusta (serve como degrau intermediário em y ~ 1,10 m!)
      addTuboArcoCor(bA, q0, [
        [0.98, 1.64, 0], [1.62, 1.56, 0], [1.74, 1.02, 0], [1.58, 0.48, 0], [0.98, 0.40, 0],
      ], 0.18, 8, () => COR_CANECA)
      // Superfície interna plana do cacau quente visível acima da tampa do cilindro (y = 2,00 m!)
      addTuboArcoCor(bB, q0, [[0, 1.96, 0], [0, 2.005, 0]], 0.94, 18, () => COR_CACAU)
    } else if (tipo === 'lapis') {
      // Lápis sextavado gigante deitado como ponte/viga (altura = 0,68 m, base firme em y = 0!)
      matA = m9.madeiraClara; matB = m9.metal
      altura = 0.68
      superficie = { largura: 0.62, comprimento: 5.4, altura, inclinada: false }
      // Corpo hexagonal de madeira amarela assentado em y = 0 (centro y = 0,35, raio 0,35 -> sem vazar abaixo de 0!)
      addTuboArcoCor(bA, quadroEm(q0, 0, 0.35, -2.40, 0, PI * 0.5, 0), [[0, 0, 0], [0, 4.00, 0]], 0.35, 6, () => COR_LAPIS)
      // Ponta apontada de madeira + grafite rombudo (+z)
      addTuboArcoCor(bA, quadroEm(q0, 0, 0.35, 1.60, 0, PI * 0.5, 0), [[0, 0, 0], [0, 0.85, 0]], [0.34, 0.12], 8, () => COR_PALITO_A_OBJ)
      addTuboArcoCor(bA, quadroEm(q0, 0, 0.35, 2.45, 0, PI * 0.5, 0), [[0, 0, 0], [0, 0.32, 0]], [0.12, 0.03], 8, () => COR_GRAFITE)
      // Virola metálica + borracha atrás (-z)
      addTuboArcoCor(bB, quadroEm(q0, 0, 0.35, -2.78, 0, PI * 0.5, 0), [[0, 0, 0], [0, 0.40, 0]], 0.35, 10, () => COR_CAPA_DET)
      addTuboArcoCor(bA, quadroEm(q0, 0, 0.35, -3.16, 0, PI * 0.5, 0), [[0, 0, 0], [0, 0.40, 0]], 0.33, 10, () => COR_BORRACHA)
    } else if (tipo === 'luva') {
      // Luva grossa de lã tricotada pousada macia (altura = 0,85 m)
      matA = m9.la; matB = m9.la
      altura = 0.85
      superficie = { largura: 2.1, comprimento: 3.1, altura, inclinada: false }
      addCaixaBoleada(bA, quadroEm(q0, 0, 0.42, 0.25), 1.95, 0.84, 2.35, 0.34,
        (nx, ny, nz) => (abs(nz) < 0.15 ? COR_LUVA_B : COR_LUVA_A))
      // Polegar lateral + punho sanfonado
      addCaixaBoleada(bA, quadroEm(q0, 1.05, 0.36, 0.20, 0.48), 0.78, 0.68, 1.15, 0.28, COR_LUVA_A)
      addCaixaBoleada(bB, quadroEm(q0, 0, 0.44, -1.18), 1.72, 0.88, 0.72, 0.16, COR_LUVA_B)
    } else if (tipo === 'colher') {
      // Colher metálica gigante apoiada no cabo formando rampa suave de y = 0,08 até altura = 1,35 m!
      matA = m9.metal; matB = m9.metal
      altura = 1.35
      superficie = { largura: 1.5, comprimento: 5.2, altura, inclinada: true }
      const yRampa = (u) => 0.10 + u * 1.25
      // Faixa superior andável do cabo -> concha (u = 0..1 ao longo de z = -2,4..+2,6 m)
      addSuperficieArco(bA, q0, 16, 6, (u, v) => {
        const w = u < 0.62 ? 0.46 + u * 0.24 : 0.62 + sin(((u - 0.62) / 0.38) * PI) * 0.66
        const conc = u > 0.62 ? -sin((v) * PI) * sin(((u - 0.62) / 0.38) * PI) * 0.16 : 0
        return [(v * 2 - 1) * w, yRampa(u) + conc, -2.4 + u * 5.0]
      }, () => COR_COLHER, { inverter: true })
      // Espessura inferior da colher fechando a rampa com solidez
      addSuperficieArco(bA, q0, 16, 6, (u, v) => {
        const w = u < 0.62 ? 0.46 + u * 0.24 : 0.62 + sin(((u - 0.62) / 0.38) * PI) * 0.66
        return [(v * 2 - 1) * w, Math.max(0.0, yRampa(u) - 0.14), -2.4 + u * 5.0]
      }, () => COR_COLHER, { inverter: false })
      // Apoio traseiro sob a concha alta para ficar firme em y = 0 (tucked abaixo da concha em y = 1,02!)
      addEsferaArcoCor(bA, quadroEm(q0, 0, 0.56, 1.85), 0.66, 0.56, 0.84, () => COR_COLHER, 10, 7)
    } else if (tipo === 'novelo') {
      // Novelo gigante de lã macia com fios cruzados e topo levemente achatado (altura = 1,85 m)
      matA = m9.la; matB = m9.la
      altura = 1.85
      superficie = { largura: 1.9, comprimento: 1.9, altura, inclinada: false }
      addEsferaArcoCor(bA, quadroEm(q0, 0, 0.92, 0), 1.15, 0.93, 1.15,
        (u, v) => mistCor(COR_NOVELO, COR_LUVA_B, (sin(u * PI * 10 + v * 12) * 0.5 + 0.5) * 0.18), 16, 12)
      // Meadas grossas cruzadas em volta do novelo + pontinha de fio caído no chão
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * PI
        const pts = []
        for (let i = 0; i <= 16; i++) {
          const th = (i / 16) * PI * 2
          pts.push([cos(a) * cos(th) * 1.14, 0.92 + sin(th) * 0.92, sin(a) * cos(th) * 1.14])
        }
        addTuboArcoCor(bB, q0, pts, 0.11, 6, () => COR_NOVELO, { fecharIni: false, fecharFim: false })
      }
      addTuboArcoCor(bB, q0, [[0.46, 0.50, 0.60], [0.85, 0.10, 0.75], [1.45, 0.08, 1.15], [1.75, 0.08, 0.75]], 0.08, 6, () => COR_NOVELO)
    } else if (tipo === 'dado') {
      // Dado de madeira gigante com cantos boleados e 6 pintas no topo (altura = 1,40 m!)
      matA = m9.madeiraClara; matB = m9.madeira
      altura = 1.40
      superficie = { largura: 1.4, comprimento: 1.4, altura, inclinada: false }
      addCaixaBoleada(bA, quadroEm(q0, 0, 0.70, 0), 1.40, 1.40, 1.40, 0.16, COR_DADO)
      // 6 pintas no topo (+y) + 1 pinta na frente (+z) + 3 na lateral (+x)
      for (const px of [-0.36, 0.36]) {
        for (const pz of [-0.40, 0, 0.40]) {
          addEsferaArcoCor(bB, quadroEm(q0, px, 1.38, pz), 0.10, 0.04, 0.10, () => COR_PINO, 7, 4)
        }
      }
      addEsferaArcoCor(bB, quadroEm(q0, 0, 0.70, 0.69), 0.13, 0.13, 0.04, () => COR_PINO, 7, 4)
      for (const d of [-0.34, 0, 0.34]) {
        addEsferaArcoCor(bB, quadroEm(q0, 0.69, 0.70 + d, d), 0.04, 0.10, 0.10, () => COR_PINO, 7, 4)
      }
    } else {
      // 'mapa' (padrão): mapa do batedor aberto no chão/mesa com uma borda enrolada (altura = 0,56 m no rolo!)
      matA = m9.papel; matB = m9.madeira
      altura = 0.56
      superficie = { largura: 3.4, comprimento: 2.8, altura, inclinada: false }
      addCaixaBoleada(bA, quadroEm(q0, 0, 0.04, 0.15), 3.40, 0.08, 2.40, 0.02,
        (nx, _ny, nz) => (abs(nx + nz * 0.4) < 0.22 ? COR_MAPA_B : COR_MAPA_A))
      // Rolo enrolado na borda traseira (-z) formando lombada suave (y = 0..0,56 m)
      addTuboArcoCor(bA, quadroEm(q0, 0, 0.28, -1.15, 0, 0, PI * 0.5), [[0, -1.72, 0], [0, 1.72, 0]], 0.28, 14, () => COR_MAPA_A)
      addTuboArcoCor(bB, quadroEm(q0, 0, 0.28, -1.15, 0, 0, PI * 0.5), [[0, -1.80, 0], [0, 1.80, 0]], 0.11, 10, () => COR_TABUA_B)
    }

    const res = {
      geoA: bA.construirGeo(T),
      geoB: bB.construirGeo(T),
      matA, matB, altura, superficie,
    }
    cache.set(tipo, res)
    return res
  }

  return function criarObjeto(tipo = 'livro') {
    const chave = ['livro', 'caneca', 'lapis', 'luva', 'colher', 'novelo', 'dado', 'mapa'].includes(tipo) ? tipo : 'livro'
    const g = montar(chave)
    const grupo = new T.Group()
    grupo.name = `peca-objeto-${chave}`
    if (g.geoA) grupo.add(malhaPeca(T, g.geoA, g.matA, `obj-${chave}-a`))
    if (g.geoB) grupo.add(malhaPeca(T, g.geoB, g.matB, `obj-${chave}-b`))

    function atualizar() {}

    return {
      grupo,
      atualizar,
      altura: g.altura,
      superficie: { ...g.superficie },
    }
  }
}
