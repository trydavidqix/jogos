// Porto das Velas — aldeia de pescadores escondida na mata (Fase 1).
// API do contrato: criarAldeia(T, mats, pecas) -> { grupo, colisores, luzes, atualizar(t, dt) }
import {
  BancoMalhas, pegarMaterial, criarQuadro, quadroEm,
  addCilindroOrg, addTubo,
  geoGalhoFino, geoFeixePalha, geoFolhaTrepadeira, geoBandeirinha,
  geoBoia, geoPeixe, geoFruta, geoLanterna,
  criarInstancias, extrairPeca, instanciarPeca,
} from './aldeia/base.js'
import { construirCabanas } from './aldeia/cabana.js'
import { construirPraca } from './aldeia/praca.js'
import { construirVida } from './aldeia/vida.js'

const { sin, cos, PI } = Math
const MAX_LUZES = 14

/** Constrói toda a aldeia do Porto das Velas. */
export function criarAldeia(T, mats = {}, pecas = {}) {
  const p = pecas || {}
  const grupo = new T.Group()
  grupo.name = 'aldeia'

  const banco = new BancoMalhas()
  const colisores = []
  const luzesBrutas = []
  const inst = {
    galhos: [],
    palha: [],
    folhas: [],
    boias: [],
    peixes: [],
    frutas: [],
    bandeirinhas: [],
    lanternas: [],
    barris: [],
    cestos: [],
    cestosAltos: [],
    vasos: [],
    troncos: [],
    tocos: [],
  }

  const ctx = { T, mats, banco, inst, colisores, luzes: luzesBrutas }

  // 1. Constrói cabanas, praça/palco/passadeira e vida cotidiana
  const ancorasCabanas = construirCabanas(ctx)
  construirPraca(ctx)
  construirVida(ctx, ancorasCabanas)

  // 2. Peças opcionais: usa pecas.* via InstancedMesh se fornecidas; caso contrário, fallback procedural no banco
  const partesBarril = extrairPeca(T, p.barril)
  const partesCesto = extrairPeca(T, p.cesto)
  const partesCestoAlto = extrairPeca(T, p.cestoAlto)
  const partesVaso = extrairPeca(T, p.vaso)
  const partesTronco = extrairPeca(T, p.tronco)
  const partesToco = extrairPeca(T, p.toco)
  const partesLanterna = extrairPeca(T, p.lanterna)

  if (!partesBarril) gerarBarrisProcedurais(banco, inst.barris)
  if (!partesCesto) gerarCestosProcedurais(banco, inst.cestos, false)
  if (!partesCestoAlto) gerarCestosProcedurais(banco, inst.cestosAltos, true)
  if (!partesVaso) gerarVasosProcedurais(banco, inst.vasos)
  if (!partesTronco) gerarTroncosProcedurais(banco, inst.troncos)
  if (!partesToco) gerarTocosProcedurais(banco, inst.tocos)

  // 3. Finaliza malhas estáticas mescladas por material (até 12 chamadas)
  const est = banco.finalizar(T, mats)
  grupo.add(est.grupo)

  // 4. InstancedMeshes das peças externas fornecidas
  if (partesBarril) instanciarPeca(T, grupo, partesBarril, inst.barris, 'barril')
  if (partesCesto) instanciarPeca(T, grupo, partesCesto, inst.cestos, 'cesto')
  if (partesCestoAlto) instanciarPeca(T, grupo, partesCestoAlto, inst.cestosAltos, 'cestoAlto')
  if (partesVaso) instanciarPeca(T, grupo, partesVaso, inst.vasos, 'vaso')
  if (partesTronco) instanciarPeca(T, grupo, partesTronco, inst.troncos, 'tronco')
  if (partesToco) instanciarPeca(T, grupo, partesToco, inst.tocos, 'toco')

  // 5. InstancedMeshes de alto detalhe (galhos trançados, palha desfiada, folhas, boias, peixes, frutas)
  const addInst = (geo, chaveMat, itens, nome, opt) => {
    const m = criarInstancias(T, geo, pegarMaterial(T, mats, chaveMat), itens, { nome, ...opt })
    if (m) grupo.add(m)
    return m
  }

  addInst(geoGalhoFino(T), 'galho', inst.galhos, 'parede-galhos')
  addInst(geoFeixePalha(T), 'palha', inst.palha, 'beiral-palha')
  // folhas pequenas e muitas, em vez de poucas e enormes
  let sorteFolha = 5
  const azar = () => ((sorteFolha = Math.imul(sorteFolha, 1664525) + 1013904223 >>> 0) / 4294967296) - .5
  inst.folhas = inst.folhas.flatMap((f) => [0, 1, 2].map((k) => ({ ...f, x: f.x + azar() * .16 * !!k, y: f.y + azar() * .20 * !!k, z: f.z + azar() * .16 * !!k, ry: f.ry + azar() * 2 * !!k, sx: f.sx * .48, sy: f.sy * .48, sz: f.sz * .48 })))
  addInst(geoFolhaTrepadeira(T), 'folha', inst.folhas, 'trepadeira-folhas')
  addInst(geoBoia(T), 'pano', inst.boias, 'boias-cortica')
  addInst(geoPeixe(T), 'pano', inst.peixes, 'barraca-peixes')
  addInst(geoFruta(T), 'pano', inst.frutas, 'barraca-frutas')

  // 6. Bandeirinhas de vela (InstancedMesh animado em atualizar)
  const meshBandeiras = addInst(geoBandeirinha(T), 'pano', inst.bandeirinhas, 'varal-bandeirinhas')

  // 7. Lanternas penduradas (animadas em atualizar como pêndulo a partir do gancho)
  const meshesLanterna = montarLanternas(T, grupo, mats, partesLanterna, inst.lanternas)

  // 8. Prioriza e limita luzes a no máximo 14 (mais importantes primeiro)
  const luzes = luzesBrutas
    .map((l, i) => ({ l, i }))
    .sort((a, b) => (b.l.prio - a.l.prio) || (a.i - b.i))
    .slice(0, MAX_LUZES)
    .map(({ l }) => ({ x: l.x, y: l.y, z: l.z, cor: l.cor, forca: l.forca }))

  // 9. Loop de animação leve (sem alocações por quadro)
  const _mat = new T.Matrix4()
  const _matFinal = new T.Matrix4()
  const _pos = new T.Vector3()
  const _eul = new T.Euler()
  const _quat = new T.Quaternion()
  const _esc = new T.Vector3()

  function atualizar(t = 0, _dt = 0) {
    // Bandeirinhas de vela ondulando devagar na brisa
    if (meshBandeiras) {
      const lista = inst.bandeirinhas
      for (let i = 0; i < lista.length; i++) {
        const b = lista[i]
        const vento = sin(t * b.vel + b.fase) * b.amp + sin(t * 0.75 + b.x * 0.22 + b.z * 0.18) * 0.09
        const tremor = cos(t * (b.vel * 1.3) + b.fase) * (b.amp * 0.22)
        _pos.set(b.x, b.y, b.z)
        _eul.set(vento, b.ry, tremor, 'YXZ')
        _quat.setFromEuler(_eul)
        _esc.set(b.sx, b.sy, b.sz)
        _mat.compose(_pos, _quat, _esc)
        meshBandeiras.setMatrixAt(i, _mat)
      }
      meshBandeiras.instanceMatrix.needsUpdate = true
    }

    // Lanternas balançando suavemente como pêndulo
    if (meshesLanterna.length > 0) {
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
        for (let k = 0; k < meshesLanterna.length; k++) {
          const entry = meshesLanterna[k]
          if (entry.matrizLocal) {
            _matFinal.multiplyMatrices(_mat, entry.matrizLocal)
            entry.mesh.setMatrixAt(i, _matFinal)
          } else {
            entry.mesh.setMatrixAt(i, _mat)
          }
        }
      }
      for (let k = 0; k < meshesLanterna.length; k++) {
        meshesLanterna[k].mesh.instanceMatrix.needsUpdate = true
      }
    }
  }

  // Inicializa posições já no quadro 0 e recalcula esferas de recorte após preencher matrizes
  atualizar(0, 0)
  if (meshBandeiras) {
    meshBandeiras.computeBoundingSphere()
    if (meshBandeiras.boundingSphere) meshBandeiras.boundingSphere.radius += 1.0
  }
  for (let k = 0; k < meshesLanterna.length; k++) {
    const m = meshesLanterna[k].mesh
    m.computeBoundingSphere()
    if (m.boundingSphere) m.boundingSphere.radius += 1.0
  }

  return { grupo, colisores, luzes, atualizar }
}

/** Cria InstancedMesh das lanternas (usando pecas.lanterna se disponível, ou modelo artesanal). */
function montarLanternas(T, grupo, mats, partesLanterna, lista) {
  const n = lista.length
  if (n === 0) return []
  const saida = []

  if (partesLanterna) {
    // Mede altura aproximada para pendurar pelo topo (já que pecas têm base em y = 0)
    const box = new T.Box3()
    const tmpBox = new T.Box3()
    for (let k = 0; k < partesLanterna.length; k++) {
      const pt = partesLanterna[k]
      pt.geo.computeBoundingBox()
      if (pt.geo.boundingBox) {
        tmpBox.copy(pt.geo.boundingBox).applyMatrix4(pt.matriz)
        box.union(tmpBox)
      }
    }
    const hMax = box.isEmpty() ? 0.45 : box.max.y
    const shift = new T.Matrix4().makeTranslation(0, -hMax, 0)

    for (let k = 0; k < partesLanterna.length; k++) {
      const pt = partesLanterna[k]
      const mesh = new T.InstancedMesh(pt.geo, pt.mat, n)
      mesh.name = `lanterna-peca-${k}`
      mesh.castShadow = false
      mesh.receiveShadow = false
      const mLocal = new T.Matrix4().multiplyMatrices(shift, pt.matriz)
      grupo.add(mesh)
      saida.push({ mesh, matrizLocal: mLocal })
    }
  } else {
    const { gaiola, miolo } = geoLanterna(T)
    const mGaiola = new T.InstancedMesh(gaiola, pegarMaterial(T, mats, 'metal'), n)
    mGaiola.name = 'lanternas-gaiola'
    mGaiola.castShadow = true
    mGaiola.receiveShadow = true
    const mMiolo = new T.InstancedMesh(miolo, pegarMaterial(T, mats, 'papelAceso'), n)
    mMiolo.name = 'lanternas-miolo'
    mMiolo.castShadow = false
    mMiolo.receiveShadow = false
    grupo.add(mGaiola, mMiolo)
    saida.push({ mesh: mGaiola, matrizLocal: null })
    saida.push({ mesh: mMiolo, matrizLocal: null })
  }

  return saida
}

// ---- Fallbacks procedurais artesanais (usados apenas quando pecas[nome] vier undefined)

function gerarBarrisProcedurais(banco, itens) {
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i]
    const s = it.sx ?? 1
    const q = criarQuadro(it.x, it.y, it.z, it.ry ?? 0, 0, 0)
    // Corpo bojudinho com aduelas
    addCilindroOrg(banco, 'madeira', q, {
      rBase: 0.28 * s, rTopo: 0.28 * s, y0: 0, y1: 0.88 * s,
      lados: 11, aneis: 4, barriga: 0.068 * s, rug: 0.025, freq: 11, seed: i * 1.7,
    })
    // Tampo de tábuas levemente rebaixado
    addCilindroOrg(banco, 'tabua', q, {
      rBase: 0.25 * s, rTopo: 0.25 * s, y0: 0.83 * s, y1: 0.86 * s, lados: 11, aneis: 1,
    })
    // 3 aros de ferro forjado
    for (const fy of [0.14, 0.45, 0.76]) {
      const rAro = (0.282 + 0.068 * sin(fy * PI) + 0.008) * s
      addCilindroOrg(banco, 'metal', quadroEm(q, 0, fy * 0.88 * s, 0), {
        rBase: rAro, rTopo: rAro, y0: -0.024 * s, y1: 0.024 * s, lados: 11, aneis: 1, tampaBase: false, tampaTopo: false,
      })
    }
  }
}

function gerarCestosProcedurais(banco, itens, alto) {
  const h = alto ? 0.72 : 0.44
  const r0 = alto ? 0.22 : 0.24
  const r1 = alto ? 0.29 : 0.31
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i]
    const s = it.sx ?? 1
    const q = criarQuadro(it.x, it.y, it.z, it.ry ?? 0, 0, 0)
    // Corpo trançado
    addCilindroOrg(banco, 'palha', q, {
      rBase: r0 * s, rTopo: r1 * s, y0: 0, y1: h * s,
      lados: 10, aneis: 4, barriga: 0.025 * s, rug: 0.045, freq: 10, seed: i * 2.3, tampaTopo: false,
    })
    // Fundo interno escuro
    addCilindroOrg(banco, 'escuro', q, {
      rBase: (r1 - 0.03) * s, rTopo: (r1 - 0.03) * s, y0: (h - 0.08) * s, y1: (h - 0.06) * s, lados: 10, aneis: 1,
    })
    // Borda grossa de corda + 2 alças laterais
    const aro = []
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * PI * 2
      aro.push([cos(a) * r1 * s, h * s, -sin(a) * r1 * s])
    }
    addTubo(banco, 'corda', q, aro, 0.026 * s, 4, { fecharIni: false, fecharFim: false })
    for (const lado of [-1, 1]) {
      addTubo(banco, 'corda', q, [
        [lado * r1 * s, (h - 0.03) * s, -0.07 * s],
        [lado * (r1 + 0.05) * s, (h + 0.07) * s, 0],
        [lado * r1 * s, (h - 0.03) * s, 0.07 * s],
      ], 0.016 * s, 4)
    }
  }
}

function gerarVasosProcedurais(banco, itens) {
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i]
    const s = it.sx ?? 1
    const q = criarQuadro(it.x, it.y, it.z, it.ry ?? 0, 0, 0)
    // Corpo bojudinho de barro
    addCilindroOrg(banco, 'barro', q, {
      rBase: 0.16 * s, rTopo: 0.21 * s, y0: 0, y1: 0.42 * s,
      lados: 10, aneis: 4, barriga: 0.075 * s, rug: 0.03, freq: 5, seed: i * 1.9, tampaTopo: false,
    })
    // Lábio superior
    const aro = []
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * PI * 2
      aro.push([cos(a) * 0.225 * s, 0.43 * s, -sin(a) * 0.225 * s])
    }
    addTubo(banco, 'barro', q, aro, 0.030 * s, 5, { fecharIni: false, fecharFim: false })
    // Terra escura dentro do vaso
    addCilindroOrg(banco, 'escuro', q, {
      rBase: 0.19 * s, rTopo: 0.19 * s, y0: 0.36 * s, y1: 0.39 * s, lados: 9, aneis: 1,
    })
  }
}

function gerarTroncosProcedurais(banco, itens) {
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i]
    const s = it.sx ?? 1
    const q = criarQuadro(it.x, it.y, it.z, it.ry ?? 0, 0, 0)
    const qt = quadroEm(q, 0, 0.24 * s, 0, 0, 0, PI * 0.5)
    addCilindroOrg(banco, 'casca', qt, {
      rBase: 0.21 * s, rTopo: 0.19 * s, y0: -0.95 * s, y1: 0.95 * s,
      lados: 8, aneis: 4, rug: 0.10, freq: 6, seed: i * 2.5, tampaBase: false, tampaTopo: false,
    })
    // Pontas cortadas
    addCilindroOrg(banco, 'tabua', qt, { rBase: 0.19 * s, rTopo: 0.19 * s, y0: 0.94 * s, y1: 0.96 * s, lados: 8, aneis: 1 })
    addCilindroOrg(banco, 'tabua', qt, { rBase: 0.21 * s, rTopo: 0.21 * s, y0: -0.96 * s, y1: -0.94 * s, lados: 8, aneis: 1 })
    // Calços laterais de apoio
    for (const lx of [-0.62, 0.62]) {
      addCilindroOrg(banco, 'casca', quadroEm(q, lx * s, 0.05 * s, 0, 0, PI * 0.5, 0), {
        rBase: 0.09 * s, rTopo: 0.08 * s, y0: -0.26 * s, y1: 0.26 * s, lados: 6, aneis: 1,
      })
    }
  }
}

function gerarTocosProcedurais(banco, itens) {
  for (let i = 0; i < itens.length; i++) {
    const it = itens[i]
    const s = it.sx ?? 1
    const q = criarQuadro(it.x, it.y, it.z, it.ry ?? 0, 0, 0)
    addCilindroOrg(banco, 'casca', q, {
      rBase: 0.30 * s, rTopo: 0.25 * s, y0: -0.05 * s, y1: 0.52 * s,
      lados: 9, aneis: 3, rug: 0.12, freq: 5, seed: i * 3.1, tampaTopo: false,
    })
    addCilindroOrg(banco, 'tabua', q, {
      rBase: 0.24 * s, rTopo: 0.24 * s, y0: 0.50 * s, y1: 0.53 * s, lados: 9, aneis: 1,
    })
  }
}
