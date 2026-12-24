// Peças 3D da casa do Porto das Velas (O Segredo das Oito Ilhas).
// Cumpre src/casa/CONTRATO.md: ESCALA = 0.11, carregarPecas(T, GLTFLoader, base = '/casa/'),
// retornando { grupo, colisores, pontos, luzes, itens, atualizar(t, dt, estado), liberar() }.
import { criarMatsCasa, liberarRecursos } from './pecas/materiais.js'
import {
  carregarGlbsCasa, normalizarModelo, criarAmostradorPiso,
  amostrarTopoObjeto, extrairNosComMalha,
} from './pecas/carregador.js'
import { montarBau } from './pecas/bau.js'
import { montarVidaCasa } from './pecas/vida.js'
import { criarFabricaItens } from './pecas/itens.js'

const { atan2, max, PI } = Math

export const ESCALA = 0.11

/** Calcula o rumo do menino em `ponto` olhando para `alvo` (0 = +z, PI = -z). */
function rumoPara(ponto, alvo) {
  return atan2(alvo.x - ponto.x, alvo.z - ponto.z)
}

/** Detecta eventuais nós de palmeiras ou barris nomeados dentro de casa.glb para gerar colisores. */
function detectarColisoresExtrasCasa(T, casaObj) {
  const extras = []
  if (!casaObj) return extras
  const box = new T.Box3()
  const tam = new T.Vector3()
  const cen = new T.Vector3()
  casaObj.updateMatrixWorld(true)
  casaObj.traverse((n) => {
    if (!n.visible || !n.name || n.name === 'Object_6') return
    if (!/(palm|coqueir|tree|barrel|barril)/i.test(n.name)) return
    box.setFromObject(n)
    if (box.isEmpty()) return
    box.getSize(tam)
    box.getCenter(cen)
    const r = max(0.24, Math.min(0.85, max(tam.x, tam.z) * 0.32))
    extras.push({ x: cen.x, z: cen.z, r, y0: box.min.y, y1: box.max.y })
  })
  return extras
}

/**
 * Carrega casa.glb e os modelos opcionais em paralelo, escala para metros (ESCALA = 0.11),
 * esconde Object_6, monta vida animada, colisores, pontos interativos e fábrica de itens.
 */
export async function carregarPecas(T, GLTFLoader, base = '/casa/') {
  const glbs = await carregarGlbsCasa(GLTFLoader, base)
  const mats = criarMatsCasa(T)

  const grupo = new T.Group()
  grupo.name = 'casa-porto-das-velas'

  // === 1. CASA PRINCIPAL (ESCALA = 0.11, esconde Object_6 = céu pintado) ===
  let casaRaiz = null
  if (glbs.casa) {
    casaRaiz = glbs.casa
    casaRaiz.name = 'casa-modelo'
    casaRaiz.scale.setScalar(ESCALA)
    casaRaiz.traverse((obj) => {
      if (obj.name === 'Object_6') obj.visible = false
    })
    casaRaiz.updateMatrixWorld(true)
    grupo.add(casaRaiz)
  }

  // Amostrador de piso sobre a própria malha de casa.glb (fallback nas medidas exatas do contrato)
  const amostrarPiso = criarAmostradorPiso(T, casaRaiz)
  const nivelAgua = 5 * ESCALA // 0,55 m
  const pisoSala = amostrarPiso(2.75, -0.80, 26 * ESCALA)
  const pisoAlpendre = amostrarPiso(2.97, -4.50, 27 * ESCALA)
  const pisoDeck = amostrarPiso(1.55, 6.20, 29.5 * ESCALA)

  // === 2. POSIÇÕES FINAIS EM METROS (conforme CONTRATO.md) ===
  // Baú dentro da sala encostado à parede oeste (x = 0,99..4,62; z = -2,75..1,43)
  const posBau = { x: 1.48, y: amostrarPiso(1.48, -0.75, pisoSala), z: -0.75 }
  // Bancada no alpendre encostada à parede da casa, a leste da porta (porta: x = 2,20..3,74)
  const posBancada = { x: 4.85, y: amostrarPiso(4.85, -3.45, pisoAlpendre), z: -3.45 }
  // Fogão no deck de trás ao lado do polvo (polvo perto de x = 3,08, z = 5,72)
  const posFogao = { x: 1.55, y: amostrarPiso(1.55, 5.45, pisoDeck), z: 5.45 }
  const posPolvo = { x: 28 * ESCALA, y: pisoDeck, z: 52 * ESCALA }

  // === 3. MONTAGEM DOS MÓVEIS GLB (medidos por Box3, assentados e centrados) ===
  const bau = montarBau(T, glbs, mats)
  bau.grupo.position.set(posBau.x, posBau.y, posBau.z)
  bau.grupo.rotation.y = PI * 0.5 // frente (+z local) virada para +x (centro da sala)
  grupo.add(bau.grupo)

  let bancadaTam = { x: 1.4, y: 1.7, z: 0.72 }
  if (glbs.bancada) {
    const norm = normalizarModelo(T, glbs.bancada, 1.7, { nome: 'casa-bancada', larguraEmX: true })
    norm.grupo.position.set(posBancada.x, posBancada.y, posBancada.z)
    norm.grupo.rotation.y = PI // encostada à parede (+z), frente virada para o alpendre (-z)
    norm.grupo.updateMatrixWorld(true)
    bancadaTam = { x: norm.tamanho.x, y: norm.tamanho.y, z: norm.tamanho.z }
    grupo.add(norm.grupo)
  }

  let fogaoObj = null
  let fogaoTam = { x: 1.05, y: 1.3, z: 0.85 }
  if (glbs.fogao) {
    const norm = normalizarModelo(T, glbs.fogao, 1.3, { nome: 'casa-fogao', larguraEmX: true })
    norm.grupo.position.set(posFogao.x, posFogao.y, posFogao.z)
    norm.grupo.updateMatrixWorld(true)
    fogaoObj = norm.grupo
    fogaoTam = { x: norm.tamanho.x, y: norm.tamanho.y, z: norm.tamanho.z }
    grupo.add(fogaoObj)
  }

  // Panela (0,3 m) assentada sobre o tampo do fogão
  const yTopoFogao = amostrarTopoObjeto(T, fogaoObj, posFogao.x, posFogao.z, posFogao.y + 0.55, posFogao.y + 1.15, posFogao.y + 0.86)
  const posPanela = { x: posFogao.x, y: yTopoFogao, z: posFogao.z + 0.04 }
  if (glbs.panela) {
    const norm = normalizarModelo(T, glbs.panela, 0.30, { nome: 'casa-panela' })
    norm.grupo.position.set(posPanela.x, posPanela.y, posPanela.z)
    grupo.add(norm.grupo)
  }

  // === 4. FÁBRICA DE ITENS (10 tipos, clones leves partilhando geometria e material) ===
  const fabricaItens = criarFabricaItens(T, glbs, mats)
  if (fabricaItens.trocasFrutas.length > 0) {
    console.info('[casa] Frutas substituídas por semelhança:', fabricaItens.trocasFrutas)
  }

  // === 5. VIDA PRÓPRIA (lanternas, vapor/lume, faíscas, varal, bandeirinhas, gaivotas, boia, tapete, prateleira) ===
  const vida = montarVidaCasa(T, mats, {
    pisoSala,
    pisoAlpendre,
    pisoDeck,
    nivelAgua,
    posFogao,
    posPanela,
    posBancada,
  })
  grupo.add(vida.grupo)

  // === 6. DECORAÇÃO COM MODELOS PRONTOS (peixe, frutas/carne na bancada de preparo, vasos e utensílios) ===
  const colDecor = []

  // Peixe (0,25 m), fruta e carne no caixote/tábua de preparo ao lado do fogão
  const peixeDec = fabricaItens.criar('peixe')
  peixeDec.position.set(vida.apoioDeck.x - 0.08, vida.apoioDeck.y, vida.apoioDeck.z - 0.04)
  peixeDec.rotation.y = 0.42
  grupo.add(peixeDec)

  const frutaDec = fabricaItens.criar('maca')
  frutaDec.position.set(vida.apoioDeck.x + 0.16, vida.apoioDeck.y, vida.apoioDeck.z + 0.08)
  grupo.add(frutaDec)

  const carneDec = fabricaItens.criar('carne')
  carneDec.position.set(vida.apoioDeck.x + 0.12, vida.apoioDeck.y, vida.apoioDeck.z - 0.12)
  carneDec.rotation.y = -0.35
  grupo.add(carneDec)

  // Vasos (vaso.glb, clones partilhando geometria/material) nos cantos do alpendre e do deck
  if (glbs.vaso) {
    const protVaso = normalizarModelo(T, glbs.vaso, 0.56, { nome: 'casa-vaso-prot' }).grupo
    const locaisVaso = [
      { x: 0.55, z: -7.25, yBase: pisoAlpendre, rotY: 0.4 },
      { x: 5.42, z: -7.25, yBase: pisoAlpendre, rotY: 2.1 },
      { x: -5.10, z: 8.25, yBase: pisoDeck, rotY: 1.2 },
    ]
    for (let i = 0; i < locaisVaso.length; i++) {
      const lv = locaisVaso[i]
      const v = i === 0 ? protVaso : protVaso.clone(true)
      v.name = `casa-vaso-${i}`
      const yV = amostrarPiso(lv.x, lv.z, lv.yBase)
      v.position.set(lv.x, yV, lv.z)
      v.rotation.y = lv.rotY
      grupo.add(v)
      colDecor.push({ x: lv.x, z: lv.z, r: 0.28, y0: yV, y1: yV + 0.62 })
    }
  }

  // Utensílios escolhidos de utensilios.glb na prateleira da sala e perto do fogão (sem inflar chamadas)
  const nosUtens = extrairNosComMalha(glbs.utensilios)
  if (nosUtens.length > 0) {
    const lugaresUt = [
      { x: vida.prateleiraTopo.x, y: vida.prateleiraTopo.y, z: vida.prateleiraTopo.z, alt: 0.22, rotY: -PI * 0.5 },
      { x: vida.prateleiraTopo.x + 0.02, y: vida.prateleiraTopo.y + 0.50, z: vida.prateleiraTopo.z - 0.10, alt: 0.20, rotY: -PI * 0.4 },
      { x: vida.apoioDeck.x - 0.18, y: vida.apoioDeck.y, z: vida.apoioDeck.z + 0.14, alt: 0.22, rotY: 0.3 },
    ]
    for (let i = 0; i < lugaresUt.length; i++) {
      const no = nosUtens[(i * 5) % nosUtens.length]
      const lu = lugaresUt[i]
      const norm = normalizarModelo(T, no, lu.alt, { nome: `casa-utensilio-${i}`, clonar: true })
      norm.grupo.position.set(lu.x, lu.y, lu.z)
      norm.grupo.rotation.y = lu.rotY
      grupo.add(norm.grupo)
    }
  }

  // === 7. COLISORES SIMPLES (paredes deixando porta livre, corrimões, barris, palmeiras e móveis) ===
  const colisores = [
    // Paredes da sala (x: 0,99..4,62, z: -2,75..1,43; porta LIVRE em x: 2,20..3,74, z = -2,75)
    { x0: 0.72, x1: 1.02, z0: -2.90, z1: 1.56, y0: pisoSala, y1: pisoSala + 3.1 },
    { x0: 4.58, x1: 4.90, z0: -2.90, z1: 1.56, y0: pisoSala, y1: pisoSala + 3.1 },
    { x0: 0.80, x1: 4.86, z0: 1.38, z1: 1.72, y0: pisoSala, y1: pisoSala + 3.1 },
    { x0: 0.80, x1: 2.16, z0: -2.92, z1: -2.62, y0: pisoSala, y1: pisoSala + 3.1 },
    { x0: 3.78, x1: 4.86, z0: -2.92, z1: -2.62, y0: pisoSala, y1: pisoSala + 3.1 },

    // Corrimões do alpendre (escada LIVRE em x: 1,54..3,30, z = -7,92)
    { x0: -0.08, x1: 1.48, z0: -8.04, z1: -7.76, y0: pisoAlpendre, y1: pisoAlpendre + 1.2 },
    { x0: 3.36, x1: 6.12, z0: -8.04, z1: -7.76, y0: pisoAlpendre, y1: pisoAlpendre + 1.2 },
    { x0: -0.14, x1: 0.10, z0: -8.04, z1: -2.74, y0: pisoAlpendre, y1: pisoAlpendre + 1.2 },
    { x0: 5.94, x1: 6.18, z0: -8.04, z1: -2.74, y0: pisoAlpendre, y1: pisoAlpendre + 1.2 },

    // Corrimões do deck de trás (x: -5,72..5,94, z: 3,74..9,02)
    { x0: -5.82, x1: 6.02, z0: 8.88, z1: 9.16, y0: pisoDeck, y1: pisoDeck + 1.2 },
    { x0: -5.86, x1: -5.58, z0: 3.66, z1: 9.12, y0: pisoDeck, y1: pisoDeck + 1.2 },
    { x0: 5.80, x1: 6.08, z0: 3.66, z1: 9.12, y0: pisoDeck, y1: pisoDeck + 1.2 },

    // Móveis: baú, cama no fundo da sala, bancada no alpendre, fogão e polvo no deck
    {
      x0: posBau.x - bau.tamanho.z * 0.52,
      x1: posBau.x + bau.tamanho.z * 0.52,
      z0: posBau.z - bau.tamanho.x * 0.52,
      z1: posBau.z + bau.tamanho.x * 0.52,
      y0: posBau.y,
      y1: posBau.y + 0.65,
    },
    { x0: 1.65, x1: 4.18, z0: 0.62, z1: 1.38, y0: pisoSala, y1: pisoSala + 0.85 },
    {
      x0: posBancada.x - bancadaTam.x * 0.52,
      x1: posBancada.x + bancadaTam.x * 0.52,
      z0: posBancada.z - bancadaTam.z * 0.52,
      z1: posBancada.z + bancadaTam.z * 0.52,
      y0: posBancada.y,
      y1: posBancada.y + 1.8,
    },
    {
      x0: posFogao.x - fogaoTam.x * 0.52,
      x1: posFogao.x + fogaoTam.x * 0.52,
      z0: posFogao.z - fogaoTam.z * 0.52,
      z1: posFogao.z + fogaoTam.z * 0.52,
      y0: posFogao.y,
      y1: posFogao.y + 1.4,
    },
    { x: posPolvo.x, z: posPolvo.z, r: 0.72, y0: pisoDeck, y1: pisoDeck + 1.2 },

    // Postes do varal, apoio de preparo, barris e vasos
    ...vida.colisores,
    ...colDecor,
    ...detectarColisoresExtrasCasa(T, casaRaiz),
  ]

  // === 8. PONTOS INTERATIVOS (~0,8 m do objeto, área livre, rumo: 0 = +z, PI = -z) ===
  const pBau = { x: posBau.x + 0.80, y: pisoSala, z: posBau.z }
  const pCama = { x: 2.82, y: pisoSala, z: 0.08 }
  const pBancada = { x: posBancada.x, y: pisoAlpendre, z: posBancada.z - 0.92 }
  const pFogao = { x: posFogao.x, y: pisoDeck, z: posFogao.z + 0.96 }
  const pPorta = { x: 2.97, y: pisoAlpendre, z: -25 * ESCALA - 0.80 }

  const pontos = {
    bau: { ...pBau, rumo: rumoPara(pBau, posBau) },
    cama: { ...pCama, rumo: rumoPara(pCama, { x: 2.82, z: 1.05 }) },
    bancada: { ...pBancada, rumo: rumoPara(pBancada, posBancada) },
    fogao: { ...pFogao, rumo: rumoPara(pFogao, posFogao) },
    porta: { ...pPorta, rumo: rumoPara(pPorta, { x: 2.97, z: -25 * ESCALA }) },
  }

  // === 9. CICLO DE ANIMAÇÃO (ZERO alocações em atualizar, estado opcional) ===
  function atualizar(t = 0, dt = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const d = Number.isFinite(dt) && dt >= 0 ? dt : 0
    bau.atualizar(tt, d, estado?.bauAberto ?? 0)
    vida.atualizar(tt, d, estado)
  }

  function liberar() {
    liberarRecursos([grupo, ...bau.recursos, ...vida.recursos, ...fabricaItens.prototipos.values()], mats)
  }

  grupo.updateMatrixWorld(true)

  return {
    grupo,
    colisores,
    pontos,
    luzes: vida.luzes,
    itens: { criar: fabricaItens.criar },
    atualizar,
    liberar,
  }
}
