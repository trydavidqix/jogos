// Selas (tamanho 1, uma por grupo), ninhos (por grupo), ovos e petiscos (5 tipos) do Vale das Montarias.
// Origem no chão (y = 0), ao centro. Sem luzes novas nem sombras ligadas à mão.
// userData.atualizar(dt, t, estado) nos itens que mexem (zero alocações).
import {
  BancoM, criarQuadro, quadroEm, hexLin, mistCor, grupoDe, lim,
  addTuboCor, addEsferaOrg, addTabuaIrreg, addGradeCor, malhaM,
} from './baseM.js'

const { sin, cos, max, min, PI } = Math

const COURO = hexLin(0x7c4c2a)
const COURO_ESC = hexLin(0x52311a)
const CREME = hexLin(0xe8d8b5)
const AZUL = hexLin(0x3f6f96)
const VERMELHO = hexLin(0xa8463c)
const OURO = hexLin(0xdca840)
const MARMORE = hexLin(0xe2d8c5)
const VERDE = hexLin(0x4b7838)
const VERDE_CL = hexLin(0x729d48)
const PEDRA_ESC = hexLin(0x4f4640)
const CORAL_A = hexLin(0xd46a5c)
const CORAL_B = hexLin(0x448d88)
const PEIXE_AZ = hexLin(0x4a82a4)
const CRISTAL_C = hexLin(0x6ed4df)

/** 1) sela(id): tira, manta e pega — uma por grupo (prehistoria, grecia, dragao, mar), tamanho ~1 m. */
export function prepararSela(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = new Map()

  const ESTILOS = {
    prehistoria: { mantaA: CREME, mantaB: hexLin(0xa46c3c), pega: CREME, tira: COURO_ESC },
    grecia: { mantaA: AZUL, mantaB: OURO, pega: OURO, tira: COURO },
    dragao: { mantaA: VERMELHO, mantaB: OURO, pega: hexLin(0x9a6e38), tira: COURO_ESC },
    mar: { mantaA: CORAL_B, mantaB: CREME, pega: CREME, tira: hexLin(0x3a645e) },
  }

  function montar(grupoNome) {
    if (cache.has(grupoNome)) return cache.get(grupoNome)
    const st = ESTILOS[grupoNome] || ESTILOS.prehistoria
    const bPano = new BancoM()
    const bCorpo = new BancoM()

    // Manta drapeada (tamanho ~1,0 m em X e Z, centro em y = 0,24, abas descendo até y = 0)
    addGradeCor(bPano, q0, 10, 8, (u, v) => {
      const x = (u - 0.5) * 1.0
      const z = (v - 0.5) * 0.96
      const curvaX = cos((u - 0.5) * PI)
      const dobra = sin(v * PI * 3) * 0.015 * (1 - curvaX)
      return [x, max(0.01, curvaX * 0.28 + dobra), z]
    }, (u, v) => (v < 0.14 || v > 0.86 || u < 0.12 || u > 0.88 ? st.mantaB : st.mantaA), { escalaU: 1, escalaV: 1, dupla: true })

    // Assento almofadado + encosto atrás (-z)
    addEsferaOrg(bCorpo, quadroEm(q0, 0, 0.29, -0.02), 0.30, 0.08, 0.34, () => COURO, 10, 6, 0.05, 1.2)
    addTuboCor(bCorpo, q0, [[-0.26, 0.30, -0.26], [0, 0.42, -0.34], [0.26, 0.30, -0.26]], [0.055, 0.072, 0.055], 7, () => COURO_ESC)

    // Tira (cinta que abraça o tronco por baixo e pelas laterais)
    const ptsTira = []
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * PI * 2
      ptsTira.push([sin(a) * 0.46, 0.15 + cos(a) * 0.15, 0.04])
    }
    addTuboCor(bCorpo, q0, ptsTira, 0.032, 6, () => st.tira, { fecharIni: false, fecharFim: false })

    // Pega (arção da frente em +z, com silhueta própria por grupo!)
    if (grupoNome === 'prehistoria') {
      // Presa/osso esculpido com amarração de corda
      addTuboCor(bCorpo, q0, [[-0.18, 0.32, 0.24], [0, 0.50, 0.29], [0.18, 0.32, 0.24]], [0.042, 0.052, 0.042], 7, () => st.pega)
      addTuboCor(bCorpo, q0, [[-0.14, 0.36, 0.25], [-0.22, 0.48, 0.30]], [0.032, 0.012], 6, () => CREME)
      addTuboCor(bCorpo, q0, [[0.14, 0.36, 0.25], [0.22, 0.48, 0.30]], [0.032, 0.012], 6, () => CREME)
    } else if (grupoNome === 'grecia') {
      // Arco dourado com pequenas asas esculpidas
      addTuboCor(bCorpo, q0, [[-0.20, 0.31, 0.24], [0, 0.52, 0.28], [0.20, 0.31, 0.24]], [0.038, 0.048, 0.038], 7, () => st.pega)
      for (const sx of [-1, 1]) {
        addTabuaIrreg(bCorpo, quadroEm(q0, sx * 0.18, 0.44, 0.22, sx * 0.45, 0.15, -sx * 0.35), 0.22, 0.035, 0.10, () => OURO, { segX: 2, rug: 0.005 })
      }
    } else if (grupoNome === 'dragao') {
      // Chifre duplo forjado para o piloto segurar firme no voo
      addTuboCor(bCorpo, q0, [[-0.19, 0.31, 0.24], [0, 0.49, 0.28], [0.19, 0.31, 0.24]], [0.045, 0.052, 0.045], 7, () => st.pega)
      for (const sx of [-1, 1]) {
        addTuboCor(bCorpo, q0, [[sx * 0.09, 0.45, 0.27], [sx * 0.18, 0.57, 0.19]], [0.034, 0.014], 6, () => OURO)
      }
    } else {
      // Mar: concha curva com pérola central
      addTuboCor(bCorpo, q0, [[-0.20, 0.31, 0.24], [0, 0.51, 0.28], [0.20, 0.31, 0.24]], [0.042, 0.056, 0.042], 8, () => st.pega)
      addEsferaOrg(bCorpo, quadroEm(q0, 0, 0.49, 0.30), 0.068, 0.068, 0.068, () => hexLin(0xf4ead4), 8, 6, 0.02)
    }

    const res = { geoPano: bPano.construirGeo(T), geoCorpo: bCorpo.construirGeo(T) }
    cache.set(grupoNome, res)
    return res
  }

  return function criarSela(id = 'prehistoria') {
    const gr = grupoDe(id)
    const g = montar(gr)
    const root = new T.Group()
    root.name = `mont-sela-${gr}`
    root.add(malhaM(T, g.geoPano, mM.pano, 'sela-manta'))
    root.add(malhaM(T, g.geoCorpo, gr === 'grecia' || gr === 'dragao' ? mM.bronze : mM.fosco, 'sela-corpo'))
    return root
  }
}

/** 2) ninho(grupo): ninho acolhedor de ~2,8 m de diâmetro, base em y = 0, temático por grupo. */
export function prepararNinho(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = new Map()

  function montar(gr) {
    if (cache.has(gr)) return cache.get(gr)
    const b = new BancoM()
    const corA = gr === 'grecia' ? MARMORE : (gr === 'dragao' ? PEDRA_ESC : (gr === 'mar' ? CORAL_A : COURO))
    const corB = gr === 'grecia' ? VERDE : (gr === 'dragao' ? OURO : (gr === 'mar' ? CORAL_B : hexLin(0x9a7444)))

    // Base macia central (fundo do ninho onde o bicho descansa)
    addEsferaOrg(b, quadroEm(q0, 0, 0.14, 0), 1.18, 0.18, 1.18, () => mistCor(corA, CREME, 0.35), 12, 6, 0.08, 2.1)

    // Borda circular trançada / em blocos orgânicos (diâmetro ~2,8 m, altura ~0,58 m)
    const anel = 14
    for (let i = 0; i < anel; i++) {
      const a0 = (i / anel) * PI * 2
      const a1 = ((i + 1.25) / anel) * PI * 2
      const r0 = 1.24 + sin(i * 2.3) * 0.08
      const r1 = 1.24 + cos(i * 1.9) * 0.08
      if (gr === 'grecia') {
        addTabuaIrreg(b, quadroEm(q0, cos(a0) * 1.22, 0.24, sin(a0) * 1.22, -a0 + PI * 0.5),
          0.62, 0.38, 0.34, () => mistCor(MARMORE, CREME, (i % 3) * 0.12), { segX: 2, rug: 0.015, seed: i + 1 })
      } else if (gr === 'mar') {
        addEsferaOrg(b, quadroEm(q0, cos(a0) * r0, 0.24 + (i % 2) * 0.08, sin(a0) * r0),
          0.34, 0.28 + (i % 3) * 0.08, 0.32, () => (i % 2 ? CORAL_A : CORAL_B), 8, 5, 0.16, i + 2)
      } else {
        const y0 = 0.22 + (i % 2) * 0.14
        addTuboCor(b, q0, [
          [cos(a0) * r0, y0, sin(a0) * r0],
          [cos((a0 + a1) * 0.5) * (r0 + 0.08), y0 + 0.14, sin((a0 + a1) * 0.5) * (r0 + 0.08)],
          [cos(a1) * r1, y0 - 0.04, sin(a1) * r1],
        ], [0.16, 0.18, 0.14], 7, () => (i % 3 === 0 ? corB : corA), { rug: 0.12, seed: i + 3 })
      }
    }

    const res = { geo: b.construirGeo(T), mat: gr === 'grecia' || gr === 'dragao' ? mM.pedra : mM.fosco }
    cache.set(gr, res)
    return res
  }

  return function criarNinho(grupo = 'prehistoria') {
    const gr = grupoDe(grupo)
    const g = montar(gr)
    const root = new T.Group()
    root.name = `mont-ninho-${gr}`
    root.add(malhaM(T, g.geo, g.mat, 'ninho-malha'))
    return root
  }
}

/** 3) ovo(cor): ovo gigante pintado com pintinhas (~0,62 x 0,85 x 0,62 m), balança de leve. */
export function prepararOvo(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoM()
  // Forma oval pontuda em cima, base assentada em y = 0
  const segU = 12, segV = 10
  const pos = [], uv = [], cor = [], idx = []
  const passo = segU + 1
  for (let j = 0; j <= segV; j++) {
    const v = j / segV
    const phi = v * PI
    const sp = sin(phi), cp = cos(phi)
    const afina = 1 - 0.22 * max(0, cp)
    const y = 0.425 + cp * 0.425
    const r = 0.31 * sp * afina
    for (let i = 0; i <= segU; i++) {
      const u = i / segU
      const th = u * PI * 2
      const pinta = sin(th * 4 + v * 9) * cos(th * 3 - v * 7) > 0.48 ? 0.72 : 1.0
      pos.push(cos(th) * r, y, -sin(th) * r)
      uv.push(u * 1.9, v * 1.1)
      cor.push(pinta, pinta, pinta)
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < segU; i++) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
  }
  b.anexar(pos, uv, cor, idx)
  const geoOvo = b.construirGeo(T)
  const matsCor = new Map()

  return function criarOvo(corParam = 0xe8d8b5) {
    const chave = String(corParam ?? 0xe8d8b5)
    let mat = matsCor.get(chave)
    if (!mat) {
      mat = mM.fosco.clone()
      mat.color = new T.Color(corParam ?? 0xe8d8b5)
      matsCor.set(chave, mat)
    }
    const root = new T.Group()
    root.name = 'mont-ovo'
    const malha = malhaM(T, geoOvo, mat, 'ovo-casca')
    root.add(malha)
    root.userData.atualizar = (_dt = 0, t = 0, estado = undefined) => {
      const tt = Number.isFinite(t) ? t : 0
      const agita = estado?.choca ? 1 : (Number.isFinite(estado) ? lim(estado) : 0.25)
      malha.rotation.z = sin(tt * 3.6) * 0.08 * agita
      malha.rotation.x = cos(tt * 2.8) * 0.05 * agita
    }
    return root
  }
}

/** 4) petisco(tipo): 5 petiscos bem legíveis (~0,46 m) que flutuam suavemente para atrair a criança. */
export function prepararPetisco(T, mM) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = new Map()

  function montar(tipo) {
    if (cache.has(tipo)) return cache.get(tipo)
    const b = new BancoM()
    let mat = mM.fosco

    if (tipo === 'carne') {
      // Coxa/posta com osso branco bem legível
      addEsferaOrg(b, quadroEm(q0, 0, 0.24, 0), 0.22, 0.16, 0.16, () => VERMELHO, 10, 7, 0.08, 1.4)
      addTuboCor(b, q0, [[-0.28, 0.24, 0], [0.28, 0.24, 0]], 0.048, 7, () => CREME)
      addEsferaOrg(b, quadroEm(q0, -0.29, 0.26, 0), 0.06, 0.06, 0.05, () => CREME, 6, 4)
      addEsferaOrg(b, quadroEm(q0, 0.29, 0.26, 0), 0.06, 0.06, 0.05, () => CREME, 6, 4)
    } else if (tipo === 'folha') {
      // Ramo suculento com 3 folhas largas arqueadas
      mat = mM.folha
      addTuboCor(b, q0, [[0, 0.05, 0], [0, 0.36, 0.03]], [0.028, 0.016], 6, () => VERDE)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2 + 0.3
        addGradeCor(b, quadroEm(q0, 0, 0.20 + i * 0.06, 0, a), 3, 4, (u, v) => {
          const w = sin(v * PI) * 0.14
          return [(u - 0.5) * 2 * w, 0.08 * sin(v * PI) - v * 0.04, v * 0.30]
        }, (_u, v) => mistCor(VERDE, VERDE_CL, v), { dupla: true })
      }
    } else if (tipo === 'fruta') {
      // Fruta tropical dourada-vermelha com folhinhas no topo
      addEsferaOrg(b, quadroEm(q0, 0, 0.22, 0), 0.20, 0.21, 0.19, (_u, v) => mistCor(VERMELHO, OURO, v), 10, 7, 0.06, 2.2)
      addTuboCor(b, q0, [[0, 0.40, 0], [0.04, 0.48, 0.02]], [0.022, 0.012], 5, () => COURO)
      addEsferaOrg(b, quadroEm(q0, 0.09, 0.44, 0, 0, 0, -0.4), 0.10, 0.03, 0.06, () => VERDE_CL, 6, 4)
    } else if (tipo === 'peixe') {
      // Peixe gorducho azul-prateado com cauda aberta
      addTuboCor(b, q0, [[-0.24, 0.22, 0], [-0.04, 0.23, 0], [0.16, 0.22, 0], [0.28, 0.22, 0]],
        [0.03, 0.125, 0.085, 0.025], 8, (t) => mistCor(PEIXE_AZ, CREME, t * 0.25))
      addTabuaIrreg(b, quadroEm(q0, 0.30, 0.22, 0, 0, 0, 0), 0.14, 0.22, 0.03, () => PEIXE_AZ, { segX: 2, rug: 0.008 })
      addTabuaIrreg(b, quadroEm(q0, -0.02, 0.34, 0, 0, 0, -0.3), 0.14, 0.09, 0.03, () => OURO, { segX: 2, rug: 0.005 })
    } else {
      // cristal: aglomerado de 3 prismas turquesa com brilho suave
      mat = mM.cristal
      for (const [dx, dz, h, r, rx, rz] of [[0, 0, 0.46, 0.11, 0.05, 0], [-0.11, 0.06, 0.32, 0.08, 0.22, 0.26], [0.10, -0.05, 0.36, 0.085, -0.18, -0.24]]) {
        addTuboCor(b, quadroEm(q0, dx, 0.02, dz, 0, rx, rz), [[0, 0, 0], [0, h * 0.72, 0], [0, h, 0]], [r, r * 0.92, 0.012], 5,
          (t) => mistCor(AZUL, CRISTAL_C, t))
      }
    }

    const res = { geo: b.construirGeo(T), mat }
    cache.set(tipo, res)
    return res
  }

  return function criarPetisco(tipo = 'fruta') {
    const chave = ['carne', 'folha', 'fruta', 'peixe', 'cristal'].includes(tipo) ? tipo : 'fruta'
    const g = montar(chave)
    const root = new T.Group()
    root.name = `mont-petisco-${chave}`
    const m = malhaM(T, g.geo, g.mat, 'petisco-malha')
    root.add(m)
    root.userData.atualizar = (_dt = 0, t = 0) => {
      const tt = Number.isFinite(t) ? t : 0
      m.position.y = 0.05 + sin(tt * 2.6) * 0.045
      m.rotation.y = tt * 1.15
    }
    return root
  }
}
