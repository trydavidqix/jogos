// Base local da Fase 5 ("Forte da Ressaca"): terreno, helpers do caminho fuga(s, lado),
// recorte automático dos VAOS, materiais partilhados (já corrigidos em base4.js/base3.js)
// e utilitário para verificar peças/tábuas partidas em jogo.partidos.
import { altura, normal, fuga, VAOS, TRECHOS, MEIA } from '../plano.js'
export {
  criarRng, BancoMalhas, BancoCor, pegarMaterial, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo, addGrade, addGradeCor, addCristalCor,
  hexLin, mistCor, envelhecer, brilhoVivo,
  criarMatPanoCor, criarMatOrganicoCor,
  criarInstancias, extrairPeca, instanciarPeca, contarTris,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  criarMatNacar, criarMatBronze, criarMatPedraTemplo, criarMatPerola,
  criarMatMadeiraCor, criarMatCal, criarMatCeramica, criarMatFerro,
} from '../../fase4/lugares/base4.js'
import {
  criarQuadro, addSuperficieArco, addCaixaBoleada,
  criarMatMadeiraCor, criarMatCal, criarMatPedraTemplo,
  criarMatFerro, criarMatBronze, criarMatPanoCor, criarMatCeramica,
  criarMatNacar, brilhoVivo,
} from '../../fase4/lugares/base4.js'

const { abs, max, floor, ceil } = Math

/** Meia largura oficial do piso da fuga: 2,9 m (0,6 m além de MEIA = 2,3 m). */
export const MEIA_PISO = MEIA + 0.6

/** Altura do terreno da Fase 5. */
export const chao = (x, z) => altura(x, z)

/** Normal do terreno da Fase 5. */
export function inclinarNoChao(x, z) {
  const n = normal(x, z, 0.35)
  return { nx: n.x, ny: n.y, nz: n.z }
}

/**
 * Quadro local alinhado ao caminho fuga(s, lado):
 * +z aponta para frente (rumo), -x aponta para +lado (direita), +y aponta para cima.
 */
export function quadroFuga(s, lado = 0, dy = 0, comInclina = false) {
  const f = fuga(s, lado)
  return criarQuadro(f.x, f.y + dy, f.z, f.rumo, comInclina ? -f.inclina : 0, 0)
}

/** Encontra o trecho em TRECHOS correspondente a uma posição s. */
export function trechoEm(s) {
  for (let i = 0; i < TRECHOS.length; i++) {
    const tr = TRECHOS[i]
    if (s >= tr.de && s <= tr.ate) return tr
  }
  return TRECHOS[0]
}

/**
 * Divide [de, ate] removendo todos os VAOS que cruzam esse intervalo.
 * Garante que nos VAOS nunca existe chão nem pranchas a tapar o buraco!
 */
export function subtrechosLivres(de, ate) {
  let segs = [[de, ate]]
  for (let i = 0; i < VAOS.length; i++) {
    const [v0, v1] = VAOS[i]
    const prox = []
    for (let j = 0; j < segs.length; j++) {
      const [a, b] = segs[j]
      if (v1 <= a || v0 >= b) {
        prox.push([a, b])
      } else {
        if (v0 > a + 0.05) prox.push([a, v0])
        if (v1 < b - 0.05) prox.push([v1, b])
      }
    }
    segs = prox
  }
  return segs
}

/**
 * Superfície varrida ao longo de fuga(s, lado) com UV medido pelo arco real em metros.
 * fnLadoY(s, v, u) -> [lado, dy].
 * Com v crescendo da esquerda (-lado) para a direita (+lado):
 * - inverter: false -> normal para CIMA (+y) ou para DENTRO.
 * - inverter: true  -> normal para BAIXO (-y) ou para FORA.
 */
export function addFaixaFuga(banco, s0, s1, nS, nV, fnLadoY, corFn, opt = {}) {
  const comp = max(0.2, s1 - s0)
  const passosS = max(2, nS || ceil(comp / 1.5))
  const qId = (x, y, z) => [x, y, z]
  addSuperficieArco(banco, qId, passosS, nV, (u, v) => {
    const s = s0 + comp * u
    const [lado, dy] = fnLadoY(s, v, u)
    const f = fuga(s, lado)
    return [f.x, f.y + dy, f.z]
  }, (u, v) => corFn(s0 + comp * u, v, u), opt)
}

/**
 * Adiciona uma caixa boleada alinhada com fuga(s, lado).
 * lLado = largura transversal, lAlt = altura, lFrente = comprimento ao longo do caminho.
 * dy = altura do CENTRO da caixa acima de fuga(s).y.
 */
export function addCaixaFuga(banco, s, lado, dy, lLado, lAlt, lFrente, ch, corFn, comInclina = true) {
  const q = quadroFuga(s, lado, dy, comInclina)
  addCaixaBoleada(banco, q, lLado, lAlt, lFrente, ch, corFn)
}

/**
 * Arco de pedra fechado com aduelas encostadas em cunha (sem blocos soltos a flutuar).
 * Construído no quadro `q`, abrindo no plano XY (largura livre `vao`, altura até o arranque `hPilar`).
 */
export function addArcoAduelas(banco, q, vao, hPilar, prof, espAduela, nAduelas, corA, corB) {
  const rInt = vao * 0.5
  const rMed = rInt + espAduela * 0.5
  const largPilar = espAduela * 1.15
  const passoAng = Math.PI / nAduelas
  // Pilares laterais com base enterrada (-0.6 m) e encostados no arranque do arco
  for (const sx of [-1, 1]) {
    const px = sx * (rInt + largPilar * 0.5)
    addCaixaBoleada(banco, (x, y, z) => q(px + x, hPilar * 0.5 - 0.3 + y, z), largPilar, hPilar + 0.6, prof, 0.08, corA)
    // Imposta/capitel marcando o encontro do pilar com o arco
    addCaixaBoleada(banco, (x, y, z) => q(px + x, hPilar + y, z), largPilar + 0.24, 0.28, prof + 0.22, 0.05, corB)
  }
  // Aduelas trapezoidais sobrepostas levemente nas juntas (0% fresta!)
  const corda = 2 * (rInt + espAduela) * Math.sin(passoAng * 0.52)
  for (let i = 0; i < nAduelas; i++) {
    const a = (i + 0.5) * passoAng
    const cx = Math.cos(a) * rMed
    const cy = hPilar + Math.sin(a) * rMed
    const chave = i === floor(nAduelas / 2)
    const altAd = espAduela * (chave ? 1.24 : 1.04)
    const pAd = prof * (chave ? 1.12 : 1.0)
    const ca = Math.cos(a - Math.PI * 0.5), sa = Math.sin(a - Math.PI * 0.5)
    const qAd = (x, y, z) => q(cx + x * ca - y * sa, cy + x * sa + y * ca, z)
    addCaixaBoleada(banco, qAd, corda, altAd, pAd, 0.06, i % 2 === 0 ? corA : corB)
  }
}

/** Verifica se um obstáculo ou tábua na posição `s` (ou índice `idx`) já foi partido em jogo.partidos. */
export function foiPartido(jogo, s, idx = -1, tol = 1.4) {
  const set = jogo?.partidos
  if (!set || set.size === 0) return false
  if (idx >= 0 && set.has(idx)) return true
  if (set.has(s)) return true
  for (const v of set) {
    if (typeof v === 'number' && abs(v - s) <= tol) return true
    if (typeof v === 'string') {
      const n = Number(v.replace(/[^0-9.\-]/g, ''))
      if (Number.isFinite(n) && abs(n - s) <= tol) return true
    }
  }
  return false
}

/** Materiais partilhados da Fase 5 (poucos programas WebGL, UV sempre em metros, pano sem textura). */
export function criarMatsFase5(T, mats) {
  return {
    pedra: criarMatPedraTemplo(T, mats, T.FrontSide, true),
    cal: criarMatCal(T, mats, T.FrontSide, 1.0, 0.48),
    madeira: criarMatMadeiraCor(T, mats, 0.35),
    madeiraCasco: criarMatMadeiraCor(T, mats, 0.26),
    ferro: criarMatFerro(T),
    bronze: criarMatBronze(T),
    pano: criarMatPanoCor(T, mats),
    ceramica: criarMatCeramica(T, 0.65),
    nacar: criarMatNacar(T, mats),
    luzQuente: brilhoVivo(new T.MeshStandardMaterial({
      color: 0x6e471a, vertexColors: true, emissive: 0xffb64c, emissiveIntensity: 1.75, roughness: 0.35,
    }), 0.25, 1.65),
    corda: criarMatCeramica(T, 0.88),
  }
}

/** Finaliza um dicionário { chave: BancoCor } dentro de um grupo de trecho, com boundingSphere exata. */
export function montarGrupoTrecho(T, nome, bancos, matMap, opt = {}) {
  const g = new T.Group()
  g.name = nome
  for (const [k, banco] of Object.entries(bancos)) {
    if (!banco || banco.idx.length === 0) continue
    const mat = matMap[k]
    const emissivo = k === 'luzQuente'
    const mesh = banco.finalizar(T, mat, `${nome}-${k}`, {
      sombra: opt.sombra ?? !emissivo,
      recebeSombra: opt.recebeSombra ?? !emissivo,
    })
    if (mesh) g.add(mesh)
  }
  return g
}
