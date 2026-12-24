// Fase 2 — Bosque de Âmbar → Gruta das Correntes: construções, plataformas, gruta e mecanismos.
// API do contrato: criarLugares(T, mats, pecas) -> { grupo, colisores, luzes, atualizar(t, dt, jogo) }
import {
  BancoMalhas, BancoCor, pegarMaterial, criarQuadro, quadroEm,
  addCilindroOrg, addTubo,
  geoFeixePalha, geoFolhaTrepadeira, geoBandeirinha, geoLanterna,
  criarInstancias, extrairPeca, instanciarPeca,
  criarMatPanoCor,
} from './lugares/base2.js'
import { construirAcampamento } from './lugares/acampamento.js'
import { construirLanternas } from './lugares/lanternas.js'
import { construirPlataformas } from './lugares/plataformas.js'
import { construirToco } from './lugares/toco.js'
import { construirGruta } from './lugares/gruta.js'
import { construirMecanismo } from './lugares/mecanismo.js'
import { construirVarandaEResinas } from './lugares/varanda.js'

const { sin, cos, PI } = Math

/** Constrói todos os lugares e objetos interativos da Fase 2. */
export function criarLugares(T, mats = {}, pecas = {}) {
  const p = pecas || {}
  const grupo = new T.Group()
  grupo.name = 'fase2-lugares'

  const banco = new BancoMalhas()
  const panoCor = new BancoCor()
  const colisores = []
  const luzes = []
  const inst = {
    palha: [],
    folhas: [],
    bandeirinhas: [],
    lanternas: [],
    barris: [],
    cestos: [],
  }

  const ctx = { T, mats, grupo, banco, panoCor, inst, colisores, luzes }

  // 1. Constrói cada área da fase 2
  construirAcampamento(ctx)
  const atLanternas = construirLanternas(ctx)
  const atPlataformas = construirPlataformas(ctx)
  const atToco = construirToco(ctx)
  construirGruta(ctx)
  const atMecanismo = construirMecanismo(ctx)
  const atResinas = construirVarandaEResinas(ctx)

  // 2. Peças opcionais externas (barril, cesto, lanterna de ambiente) com fallback procedural à escala do menino
  const partesBarril = extrairPeca(T, p.barril)
  const partesCesto = extrairPeca(T, p.cesto)
  const partesLanterna = extrairPeca(T, p.lanterna)

  if (!partesBarril) gerarBarrisProcedurais(banco, inst.barris)
  if (!partesCesto) gerarCestosProcedurais(banco, inst.cestos)

  // 3. Finaliza malhas estáticas mescladas por material + pano com cor nos vértices
  const est = banco.finalizar(T, mats)
  grupo.add(est.grupo)

  const meshPano = panoCor.finalizar(T, criarMatPanoCor(T, mats), 'fase2-pano-cor', { sombra: true, recebeSombra: true })
  if (meshPano) grupo.add(meshPano)

  // 4. InstancedMeshes das peças externas fornecidas
  if (partesBarril) instanciarPeca(T, grupo, partesBarril, inst.barris, 'fase2-barril')
  if (partesCesto) instanciarPeca(T, grupo, partesCesto, inst.cestos, 'fase2-cesto')

  // 5. InstancedMeshes de palha, folhas e bandeirinhas do acampamento
  const addInst = (geo, chaveMat, itens, nome, opt) => {
    const m = criarInstancias(T, geo, pegarMaterial(T, mats, chaveMat), itens, { nome, ...opt })
    if (m) grupo.add(m)
    return m
  }
  addInst(geoFeixePalha(T), 'palha', inst.palha, 'fase2-palha')
  addInst(geoFolhaTrepadeira(T), 'folha', inst.folhas, 'fase2-folhas')
  const meshBandeiras = addInst(geoBandeirinha(T), 'pano', inst.bandeirinhas, 'fase2-bandeirinhas')

  // 6. Lanternas de ambiente (gruta e varanda), animadas como pêndulo
  const meshesLantAmb = montarLanternasAmbiente(T, grupo, mats, partesLanterna, inst.lanternas)

  // 7. Loop de animação leve (sem alocações por quadro); jogo pode vir undefined
  const _mat = new T.Matrix4()
  const _matFinal = new T.Matrix4()
  const _pos = new T.Vector3()
  const _eul = new T.Euler()
  const _quat = new T.Quaternion()
  const _esc = new T.Vector3()

  function atualizar(t = 0, _dt = 0, jogo = undefined) {
    // Peças reativas ao estado de jogo
    atLanternas(t, jogo)
    atPlataformas(t, jogo)
    atToco(t, jogo)
    atMecanismo(t, jogo)
    atResinas(t, jogo)

    // Bandeirinhas do acampamento na brisa
    if (meshBandeiras) {
      const lista = inst.bandeirinhas
      for (let i = 0; i < lista.length; i++) {
        const b = lista[i]
        const vento = sin(t * b.vel + b.fase) * b.amp + sin(t * 0.7 + b.x * 0.25) * 0.08
        const tremor = cos(t * (b.vel * 1.25) + b.fase) * (b.amp * 0.2)
        _pos.set(b.x, b.y, b.z)
        _eul.set(vento, b.ry, tremor, 'YXZ')
        _quat.setFromEuler(_eul)
        _esc.set(b.sx, b.sy, b.sz)
        _mat.compose(_pos, _quat, _esc)
        meshBandeiras.setMatrixAt(i, _mat)
      }
      meshBandeiras.instanceMatrix.needsUpdate = true
    }

    // Lanternas de ambiente (gruta + varanda) em balanço suave
    if (meshesLantAmb.length > 0) {
      const lista = inst.lanternas
      for (let i = 0; i < lista.length; i++) {
        const l = lista[i]
        const rx = sin(t * l.vel + l.fase) * l.amp
        const rz = cos(t * l.vel * 0.83 + l.fase) * (l.amp * 0.75)
        _pos.set(l.x, l.y, l.z)
        _eul.set(rx, 0, rz, 'YXZ')
        _quat.setFromEuler(_eul)
        _esc.set(1, 1, 1)
        _mat.compose(_pos, _quat, _esc)
        for (let k = 0; k < meshesLantAmb.length; k++) {
          const entry = meshesLantAmb[k]
          if (entry.matrizLocal) {
            _matFinal.multiplyMatrices(_mat, entry.matrizLocal)
            entry.mesh.setMatrixAt(i, _matFinal)
          } else {
            entry.mesh.setMatrixAt(i, _mat)
          }
        }
      }
      for (let k = 0; k < meshesLantAmb.length; k++) {
        meshesLantAmb[k].mesh.instanceMatrix.needsUpdate = true
      }
    }
  }

  // Inicializa estado inicial no quadro 0 e recalcula esferas de recorte
  atualizar(0, 0, undefined)
  if (meshBandeiras) {
    meshBandeiras.computeBoundingSphere()
    if (meshBandeiras.boundingSphere) meshBandeiras.boundingSphere.radius += 1.0
  }
  for (let k = 0; k < meshesLantAmb.length; k++) {
    const m = meshesLantAmb[k].mesh
    m.computeBoundingSphere()
    if (m.boundingSphere) m.boundingSphere.radius += 1.0
  }

  return { grupo, colisores, luzes, atualizar }
}

/** Cria InstancedMesh das lanternas de ambiente (gruta e varanda). */
function montarLanternasAmbiente(T, grupo, mats, partesLanterna, lista) {
  const n = lista.length
  if (n === 0) return []
  const saida = []

  if (partesLanterna) {
    const box = new T.Box3()
    const tmp = new T.Box3()
    for (let k = 0; k < partesLanterna.length; k++) {
      const pt = partesLanterna[k]
      pt.geo.computeBoundingBox()
      if (pt.geo.boundingBox) {
        tmp.copy(pt.geo.boundingBox).applyMatrix4(pt.matriz)
        box.union(tmp)
      }
    }
    const hMax = box.isEmpty() ? 0.45 : box.max.y
    const shift = new T.Matrix4().makeTranslation(0, -hMax, 0)
    for (let k = 0; k < partesLanterna.length; k++) {
      const pt = partesLanterna[k]
      const mesh = new T.InstancedMesh(pt.geo, pt.mat, n)
      mesh.name = `fase2-lant-amb-${k}`
      mesh.castShadow = false
      const mLocal = new T.Matrix4().multiplyMatrices(shift, pt.matriz)
      grupo.add(mesh)
      saida.push({ mesh, matrizLocal: mLocal })
    }
  } else {
    const { gaiola, miolo } = geoLanterna(T)
    const mGaiola = new T.InstancedMesh(gaiola, pegarMaterial(T, mats, 'metal'), n)
    mGaiola.name = 'fase2-lant-gaiola'
    const mMiolo = new T.InstancedMesh(miolo, pegarMaterial(T, mats, 'papelAceso'), n)
    mMiolo.name = 'fase2-lant-miolo'
    grupo.add(mGaiola, mMiolo)
    saida.push({ mesh: mGaiola, matrizLocal: null })
    saida.push({ mesh: mMiolo, matrizLocal: null })
  }
  return saida
}

// ---- Fallbacks procedurais à escala do menino (1,16 m) caso pecas.barril/cesto venham undefined

function gerarBarrisProcedurais(banco, itens) {
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i]
    const s = it.sx ?? 0.78
    const q = criarQuadro(it.x, it.y, it.z, it.ry ?? 0, 0, 0)
    addCilindroOrg(banco, 'madeira', q, {
      rBase: 0.28 * s, rTopo: 0.28 * s, y0: 0, y1: 0.88 * s,
      lados: 10, aneis: 4, barriga: 0.065 * s, rug: 0.025, freq: 10, seed: i * 1.9,
    })
    addCilindroOrg(banco, 'tabua', q, {
      rBase: 0.25 * s, rTopo: 0.25 * s, y0: 0.83 * s, y1: 0.86 * s, lados: 10, aneis: 1,
    })
    for (const fy of [0.15, 0.48, 0.78]) {
      const rAro = (0.282 + 0.065 * sin(fy * PI) + 0.008) * s
      addCilindroOrg(banco, 'metal', quadroEm(q, 0, fy * 0.88 * s, 0), {
        rBase: rAro, rTopo: rAro, y0: -0.022 * s, y1: 0.022 * s, lados: 10, aneis: 1, tampaBase: false, tampaTopo: false,
      })
    }
  }
}

function gerarCestosProcedurais(banco, itens) {
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i]
    const s = it.sx ?? 0.76
    const h = 0.42 * s, r0 = 0.22 * s, r1 = 0.29 * s
    const q = criarQuadro(it.x, it.y, it.z, it.ry ?? 0, 0, 0)
    addCilindroOrg(banco, 'palha', q, {
      rBase: r0, rTopo: r1, y0: 0, y1: h,
      lados: 10, aneis: 3, barriga: 0.02 * s, rug: 0.04, freq: 10, seed: i * 2.1, tampaTopo: false,
    })
    addCilindroOrg(banco, 'madeira', q, {
      rBase: r1 - 0.03 * s, rTopo: r1 - 0.03 * s, y0: h - 0.07 * s, y1: h - 0.05 * s, lados: 9, aneis: 1,
    })
    const aro = []
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * PI * 2
      aro.push([cos(a) * r1, h, -sin(a) * r1])
    }
    addTubo(banco, 'corda', q, aro, 0.022 * s, 4, { fecharIni: false, fecharFim: false })
  }
}
