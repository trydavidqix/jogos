// Peças 3D da Mochila Única (O Segredo das Oito Ilhas).
// export async function carregarItens(T, GLTFLoader, base = '/casa/')
//   -> { criar(tipo), brilho(objeto, t, perto), liberar() }
// Reaproveita os modelos e a fábrica de itens de src/casa/pecas/ para TODOS os tipos de ITENS.
// Limites: <= 1.500 triângulos por item, <= 2 chamadas (corpo + halo), geometria e materiais partilhados,
// zero luzes novas, zero alocações em brilho(), liberar() solta tudo.
import { TIPOS } from '../casa/regras.js'
import { criarMatsCasa, liberarRecursos } from '../casa/pecas/materiais.js'
import { carregarGlbsCasa } from '../casa/pecas/carregador.js'
import { criarFabricaItens } from '../casa/pecas/itens.js'

const { sin, cos, max, min, PI } = Math

const MAX_TRIS_CORPO = 1400 // reserva até 100 tris para o halo suave (total <= 1.500!)
const GLBS_IGNORADOS = ['casa', 'bau', 'bauAberto', 'bancada', 'fogao', 'panela', 'vaso']

/** Conta malhas e triângulos totais dentro de um Object3D. */
function medirObjeto(obj) {
  let malhas = 0
  let tris = 0
  let temTextura = false
  let primeiraMalha = null
  obj.traverse((n) => {
    if (!n.isMesh || !n.geometry) return
    malhas++
    if (!primeiraMalha) primeiraMalha = n
    const g = n.geometry
    const pos = g.attributes?.position
    if (g.index) tris += Math.floor(g.index.count / 3)
    else if (pos) tris += Math.floor(pos.count / 3)
    const m = Array.isArray(n.material) ? n.material[0] : n.material
    if (m?.map) temTextura = true
  })
  return { malhas, tris, temTextura, primeiraMalha }
}

/**
 * Achata um protótipo multi-malha pintado numa única BufferGeometry com cor por vértice
 * (garante 1 chamada de desenho para o corpo + 1 para o halo = máx. 2 chamadas!).
 */
function achatarParaMalhaUnica(T, obj) {
  obj.updateMatrixWorld(true)
  const pos = []
  const norm = []
  const cor = []
  const idx = []

  const v = new T.Vector3()
  const nrm = new T.Vector3()
  const mNorm = new T.Matrix3()
  let faltouNormal = false

  obj.traverse((no) => {
    if (!no.isMesh || !no.geometry) return
    const g = no.geometry
    const aPos = g.attributes?.position
    if (!aPos || aPos.count === 0) return
    const aNorm = g.attributes?.normal
    if (!aNorm) faltouNormal = true
    const aCor = g.attributes?.color
    const mat = Array.isArray(no.material) ? no.material[0] : no.material
    const cr = mat?.color ? mat.color.r : 0.9
    const cg = mat?.color ? mat.color.g : 0.8
    const cb = mat?.color ? mat.color.b : 0.65

    mNorm.getNormalMatrix(no.matrixWorld)
    const baseV = pos.length / 3

    for (let i = 0; i < aPos.count; i++) {
      v.fromBufferAttribute(aPos, i).applyMatrix4(no.matrixWorld)
      pos.push(v.x, v.y, v.z)

      if (aNorm) {
        nrm.fromBufferAttribute(aNorm, i).applyMatrix3(mNorm).normalize()
        norm.push(nrm.x, nrm.y, nrm.z)
      } else {
        norm.push(0, 1, 0)
      }

      if (aCor) {
        cor.push(aCor.getX(i), aCor.getY(i), aCor.getZ(i))
      } else {
        cor.push(cr, cg, cb)
      }
    }

    if (g.index) {
      for (let k = 0; k < g.index.count; k++) idx.push(baseV + g.index.getX(k))
    } else {
      for (let k = 0; k < aPos.count; k++) idx.push(baseV + k)
    }
  })

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(cor, 3))
  geo.setIndex(idx)
  if (faltouNormal) geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

/** Constrói geometria partilhada do halo suave sob/em volta do item (64 triângulos, borda macia sem corte). */
function criarGeoHalo(T) {
  const seg = 16
  const raios = [0.04, 0.16, 0.30]
  const alts = [0.01, 0.01, 0.01]
  const brilhos = [1.0, 0.4, 0.0]
  const pos = []
  const cor = []
  const idx = []

  for (let j = 0; j < raios.length; j++) {
    const r = raios[j]
    const y = alts[j]
    const k = brilhos[j]
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * PI * 2
      pos.push(cos(a) * r, y, -sin(a) * r)
      cor.push(1.0 * k, 0.85 * k, 0.44 * k)
    }
  }
  const passo = seg + 1
  for (let j = 0; j < raios.length - 1; j++) {
    const r0 = j * passo
    const r1 = (j + 1) * passo
    for (let i = 0; i < seg; i++) {
      idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(cor, 3))
  geo.setIndex(idx)
  geo.computeBoundingSphere()
  return geo
}

/** Prepara o par { geo, mat } único (<= 1.400 tris, 1 chamada) para um tipo de item. */
function prepararPrototipo(T, tipo, fabricaPrincipal, obterFabricaReserva, matPintado, geosCriadas, matsExtras) {
  let fonte = fabricaPrincipal.prototipos.get(tipo)
  let info = fonte ? medirObjeto(fonte) : { malhas: 0, tris: 0, temTextura: false, primeiraMalha: null }

  // Se o modelo GLB passar do orçamento de triângulos ou estiver vazio, usa a versão pintada leve da casa
  if (!fonte || info.malhas === 0 || info.tris > MAX_TRIS_CORPO) {
    fonte = obterFabricaReserva().prototipos.get(tipo)
    info = fonte ? medirObjeto(fonte) : { malhas: 0, tris: 0, temTextura: false, primeiraMalha: null }
  }

  // Caso 1: malha única com textura de GLB já dentro do orçamento -> preserva textura e transforma para a origem
  if (fonte && info.malhas === 1 && info.temTextura && info.primeiraMalha) {
    fonte.updateMatrixWorld(true)
    const m0 = info.primeiraMalha
    const geo = m0.geometry.clone()
    geo.applyMatrix4(m0.matrixWorld)
    geo.computeBoundingSphere()
    geosCriadas.add(geo)
    const mat = Array.isArray(m0.material) ? m0.material[0] : m0.material
    if (mat) matsExtras.add(mat)
    return { geo, mat }
  }

  // Caso 2: protótipo pintado (ou multi-malha sem textura) -> achata em 1 única malha com cor por vértice!
  const geo = achatarParaMalhaUnica(T, fonte)
  geosCriadas.add(geo)
  return { geo, mat: matPintado }
}

/**
 * Carrega os modelos dos itens da casa (apenas os GLBs necessários) e monta a fábrica leve
 * para todas as fases: { criar(tipo), brilho(objeto, t, perto), liberar() }.
 */
export async function carregarItens(T, GLTFLoader, base = '/casa/') {
  const glbs = typeof GLTFLoader === 'function'
    ? await carregarGlbsCasa(GLTFLoader, base, GLBS_IGNORADOS)
    : {}
  const matsCasa = criarMatsCasa(T)
  const fabricaPrincipal = criarFabricaItens(T, glbs, matsCasa)

  let fabricaReserva = null
  const obterFabricaReserva = () => {
    if (!fabricaReserva) fabricaReserva = criarFabricaItens(T, {}, matsCasa)
    return fabricaReserva
  }

  const matPintado = new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.0,
    emissive: 0x3b2c1a,
    emissiveIntensity: 0.14,
    side: T.DoubleSide,
  })

  const geoHalo = criarGeoHalo(T)
  const matHalo = new T.MeshBasicMaterial({
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  })

  const geosCriadas = new Set([geoHalo])
  const matsExtras = new Set([matPintado, matHalo])
  const prototipos = new Map()

  for (const tipo of TIPOS) {
    prototipos.set(
      tipo,
      prepararPrototipo(T, tipo, fabricaPrincipal, obterFabricaReserva, matPintado, geosCriadas, matsExtras),
    )
  }

  let seq = 0
  const mqReduz = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null
  let reduzido = Boolean(mqReduz?.matches)
  const onMq = (ev) => { reduzido = Boolean(ev.matches) }
  mqReduz?.addEventListener?.('change', onMq)

  /** Cria um Object3D novo e pequeno (<= 2 chamadas, <= 1.500 tris, geometria e materiais partilhados). */
  function criar(tipo = 'maca') {
    const chave = prototipos.has(tipo) ? tipo : 'maca'
    const proto = prototipos.get(chave)
    const grupo = new T.Group()
    grupo.name = `mochila-item-${chave}`

    const corpo = new T.Mesh(proto.geo, proto.mat)
    corpo.name = `mochila-corpo-${chave}`
    corpo.castShadow = true
    corpo.receiveShadow = true
    corpo.position.y = 0.06

    const halo = new T.Mesh(geoHalo, matHalo)
    halo.name = `mochila-halo-${chave}`
    halo.castShadow = false
    halo.receiveShadow = false
    halo.visible = false
    halo.position.y = 0.02

    grupo.add(corpo, halo)
    grupo.userData = {
      tipo: chave,
      corpo,
      halo,
      fase: (seq++ * 1.37) % (PI * 2),
    }
    return grupo
  }

  /** Flutua o item devagar e acende o halo suave quando o menino está perto (sem alocar objetos!). */
  function brilho(objeto, t = 0, perto = false) {
    const dados = objeto?.userData
    if (!dados || !dados.corpo) return
    const tt = Number.isFinite(t) ? t : 0
    const p = typeof perto === 'boolean' ? (perto ? 1 : 0) : max(0, min(1, Number(perto) || 0))

    if (reduzido) {
      dados.corpo.position.y = 0.06
    } else {
      dados.corpo.position.y = 0.06 + sin(tt * 2.1 + dados.fase) * 0.042
      dados.corpo.rotation.y = tt * 0.85 + dados.fase
    }

    const halo = dados.halo
    if (!halo) return
    if (p > 0.01) {
      halo.visible = true
      const pulso = reduzido ? 1.0 : (1.0 + sin(tt * 3.0 + dados.fase) * 0.08 * p)
      const esc = (0.45 + p * 0.72) * pulso
      halo.scale.set(esc, 1, esc)
      if (!reduzido) halo.rotation.y = -tt * 0.55
    } else {
      halo.visible = false
    }
  }

  /** Liberta todas as geometrias, materiais e modelos temporários carregados. */
  function liberar() {
    mqReduz?.removeEventListener?.('change', onMq)
    for (const g of geosCriadas) g?.dispose?.()
    for (const m of matsExtras) m?.dispose?.()
    geosCriadas.clear()
    matsExtras.clear()
    prototipos.clear()

    const sobras = [
      ...Object.values(glbs),
      ...fabricaPrincipal.prototipos.values(),
      ...(fabricaReserva ? [...fabricaReserva.prototipos.values()] : []),
    ]
    liberarRecursos(sobras, matsCasa)
  }

  return { criar, brilho, liberar }
}
