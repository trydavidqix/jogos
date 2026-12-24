// Ruínas, paredes orgânicas com musgo e trepadeiras, toca de raposa entre raízes,
// arcos de pedra sobre os túneis do golfinho, portões com ferragens e mecanismos
// animados (terra fofa com torrões, pedra do urso, manivela giratória, velas de barco,
// trancas douradas e fitas de vento que sobem nas correntes de ar).
//
// Cada parede alta/portão devolve um grupo em `paredes`, com seus próprios materiais
// clonados, para que TODO o grupo (pedras, musgo, raízes, trepadeiras e ferro) fique
// transparente junto quando tapa um dos amigos. Nenhuma peça sai mais de 0,15 m das
// caixas de colisão de `fase.js` nem invade passagens.

import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { macico } from '../mapa/geologia.js'
import { ramagem } from '../mapa/arvores.js'

const { sin, cos, abs, min, max, PI } = Math

function criarRand(semente = 5151) {
  let s = semente >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function prepararMerge(geo, manterCor = false) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone()
  if (!g.attributes.normal) g.computeVertexNormals()
  if (!g.attributes.uv) {
    const n = g.attributes.position.count
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2))
  }
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv' && !(manterCor && k === 'color')) {
      g.deleteAttribute(k)
    }
  }
  return g
}

function unir(lista, manterCor = false) {
  const limpas = lista.map(g => prepararMerge(g, manterCor))
  const u = mergeGeometries(limpas, false)
  for (const g of limpas) g.dispose()
  return u
}

function clonarMat(mat) {
  const c = mat.clone()
  if (mat.onBeforeCompile) c.onBeforeCompile = mat.onBeforeCompile
  if (mat.customProgramCacheKey) c.customProgramCacheKey = mat.customProgramCacheKey
  return c
}

// Registra um grupo de parede alta para o sistema de transparência quando tapa um boneco.
function registrarParede(paredes, grupo, caixaFixa = null) {
  const matsUnicos = new Set()
  grupo.traverse(o => {
    if (!o.isMesh) return
    const lista = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of lista) if (m) matsUnicos.add(m)
  })
  paredes.push({
    grupo,
    caixaFixa,
    materiais: [...matsUnicos],
    opacidade: 1,
  })
}

// Constrói uma parede de ruína em pedras empilhadas, topo irregular, musgo e heras pendentes,
// respeitando os limites exatos da caixa de colisão (folga <= 0,12 m).
function criarRuinaParede(cena, paredes, mats, tempo, {
  x0, x1, z0, z1, y0 = 0, y1 = 4.9,
  comMusgo = true,
  comHera = true,
  topoIrregular = true,
  semente = 1,
}) {
  const rand = criarRand(semente)
  const grupo = new T.Group()
  const matPedra = clonarMat(mats.pedraRuina)
  const matMusgo = clonarMat(mats.musgo)

  const w = x1 - x0, d = z1 - z0, h = y1 - y0
  const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5
  const geosPedra = []
  const geosMusgo = []

  // Núcleo chanfrado recuado (evita frestas por onde se veja o céu entre pedras)
  const miolo = new RoundedBoxGeometry(max(0.3, w - 0.14), max(0.3, h - 0.35), max(0.3, d - 0.14), 1, 0.08)
  miolo.translate(cx, y0 + (h - 0.35) * 0.5, cz)
  geosPedra.push(miolo)

  // Fiadas de pedras empilhadas com cantos gastos
  const fiadas = max(3, Math.round(h / 0.82))
  const altFiada = (h - 0.25) / fiadas
  const colunasZ = max(1, Math.round(d / 0.95))
  const largZ = d / colunasZ

  for (let f = 0; f < fiadas; f++) {
    const desalinho = (f % 2) * 0.18
    for (let c = 0; c < colunasZ; c++) {
      const zMin = z0 + c * largZ
      const zMax = z0 + (c + 1) * largZ
      const zC = (zMin + zMax) * 0.5 + (colunasZ > 1 ? (rand() - 0.5) * 0.08 : 0)
      const bz = max(0.45, (zMax - zMin) - 0.05)
      const bx = w + (rand() - 0.5) * 0.14 // máximo +0.07 m além da colisão
      const by = altFiada * (0.92 + rand() * 0.12)
      const yC = y0 + (f + 0.5) * altFiada
      const pedra = new RoundedBoxGeometry(bx, by, bz, 1, 0.09)
      pedra.rotateY((rand() - 0.5) * 0.06)
      pedra.rotateZ((rand() - 0.5) * 0.03)
      pedra.translate(cx + (desalinho - 0.09) * 0.25, yC, zC)
      geosPedra.push(pedra)
    }
  }

  // Topo irregular de ruína + almofadas de musgo
  if (topoIrregular) {
    const nTopo = max(2, Math.round(d / 0.85))
    for (let i = 0; i < nTopo; i++) {
      const u = (i + 0.5) / nTopo
      const tz = z0 + u * d
      const extraH = 0.18 + rand() * 0.42
      const cap = new RoundedBoxGeometry(w * (0.78 + rand() * 0.24), extraH, (d / nTopo) * 0.86, 1, 0.10)
      cap.rotateZ((rand() - 0.5) * 0.08)
      cap.translate(cx, y1 - 0.22 + extraH * 0.42, tz)
      geosPedra.push(cap)

      if (comMusgo && rand() < 0.78) {
        const m = new T.IcosahedronGeometry(0.28 + rand() * 0.16, 1)
        m.scale(1.3, 0.55, 1.2)
        m.translate(cx + (rand() - 0.5) * (w * 0.4), y1 - 0.3 + extraH * 0.78, tz)
        geosMusgo.push(m)
      }
    }
  }

  // Trepadeiras pendentes nas faces visíveis (geometria de `ramagem(true)` com material sem instanceMatrix)
  if (comHera && d >= 1.1) {
    const geoHeraBase = ramagem(true, tempo)
    const matHera = new T.MeshLambertMaterial({
      color: 0x5c963c,
      vertexColors: true,
      side: T.DoubleSide,
    })
    const geosHera = []
    const nHeras = max(2, Math.round(d * 0.95))
    for (let i = 0; i < nHeras; i++) {
      const gz = z0 + 0.3 + ((i + 0.5) / nHeras) * max(0.2, d - 0.6)
      const faceZ = i % 2 === 0 ? 1 : -1
      const g = geoHeraBase.clone()
      const comp = 1.2 + rand() * 1.4
      g.scale(2.1, comp, 0.95)
      g.rotateY(faceZ > 0 ? PI * 0.5 : -PI * 0.5)
      g.translate(cx + faceZ * (w * 0.5 + 0.05), y1 - 0.25 - rand() * 0.4, gz)
      geosHera.push(g)
    }
    // Cortina na face virada para a câmara: a que se vê de frente
    const nFrente = max(3, Math.round(w * 3))
    for (let i = 0; i < nFrente; i++) {
      const g = geoHeraBase.clone()
      g.scale(2.1, 0.7 + rand() * 1.5, 0.6)
      g.translate(x0 + 0.15 + (i + 0.5) / nFrente * (w - 0.3), y1 - 0.05 - rand() * 0.3, z1 + 0.04)
      geosHera.push(g)
    }
    const malhaHera = new T.Mesh(unir(geosHera, true), matHera)
    grupo.add(malhaHera)
    geoHeraBase.dispose()
  }

  const malhaPedra = new T.Mesh(unir(geosPedra), matPedra)
  malhaPedra.castShadow = malhaPedra.receiveShadow = true
  grupo.add(malhaPedra)

  if (geosMusgo.length) {
    const malhaMusgo = new T.Mesh(unir(geosMusgo), matMusgo)
    malhaMusgo.receiveShadow = true
    grupo.add(malhaMusgo)
  }

  cena.add(grupo)
  const caixa = new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1 + 0.3, z1))
  registrarParede(paredes, grupo, caixa)
  return grupo
}

// Toca de raposa entre raízes contorcidas e pedras musgosas (deixa y=0..0.85 totalmente livre!).
function criarTocaRaizes(cena, paredes, mats, { x0, x1, z0, z1, yLivre = 0.85, yTopo = 4.9, semente = 10 }) {
  const grupo = criarRuinaParede(cena, paredes, mats, { value: 0 }, {
    x0, x1, z0, z1, y0: yLivre + 0.05, y1: yTopo,
    comMusgo: true, comHera: false, semente,
  })
  // Acrescenta raízes grossas curvadas abraçando o arco da toca (dentro do mesmo grupo para sumir junto!)
  const matRaiz = clonarMat(mats.casca)
  const geosRaiz = []
  const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5, rArco = (z1 - z0) * 0.5

  for (const ladoX of [x0 + 0.04, x1 - 0.04]) {
    // Arco principal de raiz sobre a boca da toca
    const pts = []
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * PI
      const z = cz - cos(a) * (rArco - 0.04)
      const y = max(0.05, sin(a) * (yLivre + 0.14))
      pts.push(new T.Vector3(ladoX + sin(a * 3) * 0.06, y, z))
    }
    geosRaiz.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, 0.11, 7, false))

    // Raízes laterais descendo até o chão nas duas laterais da abertura
    for (const sz of [-1, 1]) {
      const p2 = [
        new T.Vector3(ladoX, yLivre + 0.75, cz + sz * (rArco * 0.65)),
        new T.Vector3(ladoX + (ladoX > cx ? 0.10 : -0.10), yLivre * 0.65, cz + sz * (rArco + 0.06)),
        new T.Vector3(ladoX + (ladoX > cx ? 0.12 : -0.12), 0.06, cz + sz * (rArco + 0.12)),
      ]
      geosRaiz.push(new T.TubeGeometry(new T.CatmullRomCurve3(p2), 10, 0.085, 6, false))
    }
  }

  const malhaRaiz = new T.Mesh(unir(geosRaiz), matRaiz)
  malhaRaiz.castShadow = malhaRaiz.receiveShadow = true
  grupo.add(malhaRaiz)
  // Adiciona o material das raízes ao último registro de `paredes` para sumir junto com o bloco
  paredes[paredes.length - 1].materiais.push(matRaiz)
  return grupo
}

// Arco de pedra sobre o túnel submerso do golfinho (com aduelas, chave e musgo na linha d'água).
function criarArcoTunelAgua(cena, paredes, mats, tempo, { x0, x1, z0, z1, yTopo = 4.9, semente = 30 }) {
  // Parte superior de ruína acima do arco (y = 0.25..yTopo)
  const grupo = criarRuinaParede(cena, paredes, mats, tempo, {
    x0, x1, z0, z1, y0: -0.60, y1: yTopo,
    comMusgo: true, comHera: true, semente,
  })
  // Aduelas de pedra esculpidas formando o arco visível sobre a entrada e saída do canal
  const matArco = clonarMat(mats.pedra)
  const geosArco = []
  const cz = (z0 + z1) * 0.5
  const raio = (z1 - z0) * 0.46
  for (const fx of [x0 + 0.04, x1 - 0.04]) {
    for (let i = 0; i < 9; i++) {
      const a = 0.15 + (i / 8) * (PI - 0.3)
      const aduela = new RoundedBoxGeometry(0.24, 0.42, 0.36, 1, 0.04)
      aduela.rotateX(a - PI * 0.5)
      aduela.translate(fx, -0.52 + sin(a) * 0.52, cz - cos(a) * raio)
      geosArco.push(aduela)
    }
  }
  const malhaArco = new T.Mesh(unir(geosArco), matArco)
  malhaArco.castShadow = malhaArco.receiveShadow = true
  grupo.add(malhaArco)
  paredes[paredes.length - 1].materiais.push(matArco)
  return grupo
}

// Porta de madeira reforçada com ferragens de ferro e rebites (Sala 1).
function criarPortaMadeira(cena, paredes, mats, { x, y, z, larg, alt }) {
  const grupo = new T.Group()
  grupo.position.set(x, y, z)
  const matMad = clonarMat(mats.madeira)
  const matFerro = clonarMat(mats.ferro)

  const geosMad = []
  const nTabuas = 5
  const passo = larg / nTabuas
  for (let i = 0; i < nTabuas; i++) {
    const t = new RoundedBoxGeometry(0.32, alt, passo - 0.03, 1, 0.03)
    t.translate(0, 0, -larg * 0.5 + (i + 0.5) * passo)
    geosMad.push(t)
  }
  const geosFerro = []
  for (const fy of [-alt * 0.30, alt * 0.28]) {
    const barra = new RoundedBoxGeometry(0.42, 0.16, larg - 0.08, 1, 0.025)
    barra.translate(0, fy, 0)
    geosFerro.push(barra)
    for (let r = -2; r <= 2; r++) {
      const rebite = new T.SphereGeometry(0.055, 6, 5)
      rebite.translate(0.21, fy, r * (larg * 0.18))
      geosFerro.push(rebite)
      const reb2 = new T.SphereGeometry(0.055, 6, 5)
      reb2.translate(-0.21, fy, r * (larg * 0.18))
      geosFerro.push(reb2)
    }
  }
  // Argola central da porta
  const argola = new T.TorusGeometry(0.18, 0.04, 7, 14)
  argola.rotateY(PI * 0.5)
  argola.translate(-0.24, -0.1, 0)
  geosFerro.push(argola)

  const mMad = new T.Mesh(unir(geosMad), matMad)
  const mFerro = new T.Mesh(unir(geosFerro), matFerro)
  mMad.castShadow = mMad.receiveShadow = true
  mFerro.castShadow = true
  grupo.add(mMad, mFerro)
  cena.add(grupo)
  registrarParede(paredes, grupo)
  return grupo
}

// Portão de ferro e vigas pesadas (grade da Sala 3, portões pesados das Salas 5 e 6).
function criarPortaoGrade(cena, paredes, mats, { x, y, z, larg, alt, pesado = false }) {
  const grupo = new T.Group()
  grupo.position.set(x, y, z)
  const matFerro = clonarMat(mats.ferro)
  const matMad = clonarMat(mats.madeira)
  const matOuro = clonarMat(mats.ouro)

  const geosFerro = []
  const geosMad = []

  // Moldura externa
  for (const sz of [-1, 1]) {
    const lateral = new RoundedBoxGeometry(pesado ? 0.36 : 0.24, alt, 0.18, 1, 0.03)
    lateral.translate(0, 0, sz * (larg * 0.5 - 0.09))
    ;(pesado ? geosMad : geosFerro).push(lateral)
  }
  for (const fy of [-alt * 0.45, 0, alt * 0.45]) {
    const travessa = new RoundedBoxGeometry(pesado ? 0.42 : 0.28, pesado ? 0.22 : 0.14, larg, 1, 0.03)
    travessa.translate(0, fy, 0)
    ;(pesado ? geosMad : geosFerro).push(travessa)
  }

  // Barras verticais de ferro forjado com pontas
  const nBarras = max(5, Math.round(larg / 0.42))
  for (let i = 1; i < nBarras; i++) {
    const bz = -larg * 0.5 + (i / nBarras) * larg
    const barra = new T.CylinderGeometry(0.055, 0.055, alt - 0.14, 7)
    barra.translate(0, 0, bz)
    geosFerro.push(barra)
  }

  const mFerro = new T.Mesh(unir(geosFerro), matFerro)
  mFerro.castShadow = mFerro.receiveShadow = true
  grupo.add(mFerro)

  if (geosMad.length) {
    const mMad = new T.Mesh(unir(geosMad), matMad)
    mMad.castShadow = mMad.receiveShadow = true
    grupo.add(mMad)
    // Brasão/ferragem dourada no centro do portão pesado
    const brasao = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.46, 12), matOuro)
    brasao.rotation.z = PI * 0.5
    grupo.add(brasao)
  }

  cena.add(grupo)
  registrarParede(paredes, grupo)
  return grupo
}

// Monte de terra fofa com torrões irregulares e argola enterrada (Salas 1, 5 e 6).
function criarTerraFofa(cena, mats, x, z, semente = 1) {
  const rand = criarRand(semente)
  const g = new T.Group()
  g.position.set(x, 0, z)

  const geosTorroes = []
  const base = new T.SphereGeometry(0.88, 12, 8)
  base.scale(1.08, 0.34, 1.02)
  base.translate(0, 0.06, 0)
  geosTorroes.push(base)

  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * PI * 2 + rand() * 0.4
    const r = 0.25 + rand() * 0.65
    const t = new T.DodecahedronGeometry(0.14 + rand() * 0.13, 0)
    t.scale(1.1, 0.72, 1.0)
    t.rotateY(rand() * PI)
    t.translate(cos(a) * r, 0.08 + (1 - r / 0.95) * 0.18, sin(a) * r)
    geosTorroes.push(t)
  }

  const monte = new T.Mesh(unir(geosTorroes), mats.terra)
  monte.castShadow = monte.receiveShadow = true
  g.add(monte)

  // Pontinha da tranca dourada aparecendo no meio da terra fofa (dá leitura à distância!)
  const pino = new T.Mesh(new T.TorusGeometry(0.18, 0.045, 7, 14), mats.ouro)
  pino.position.set(0, 0.32, 0)
  pino.rotation.y = 0.5
  pino.castShadow = true
  g.add(pino)

  cena.add(g)
  return { grupo: g, monte, pino }
}

// Pedra do urso (Sala 2): arredondada nas laterais mas com TOPO PLANO em y=0.95 para pisar!
function criarPedraUrso(cena, mats) {
  const g = new T.Group()
  const geo = macico(1.4, 'pedra')
  const pos = geo.attributes.position
  // Escala para caber em 1,7 x 0,95 x 1,7 e achata o topo em y=0.475 (metade da altura)
  geo.computeBoundingBox()
  const b = geo.boundingBox
  const sx = 1.66 / (b.max.x - b.min.x)
  const sy = 0.96 / (b.max.y - b.min.y)
  const sz = 1.66 / (b.max.z - b.min.z)
  const cy = (b.max.y + b.min.y) * 0.5
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) * sx
    let y = (pos.getY(i) - cy) * sy
    const z = pos.getZ(i) * sz
    if (y > 0.34) y = 0.475 // topo plano firme para subir e pular
    if (y < -0.44) y = -0.475
    pos.setXYZ(i, x, y, z)
  }
  geo.computeVertexNormals()

  const rocha = new T.Mesh(geo, mats.pedraRuina)
  rocha.castShadow = rocha.receiveShadow = true
  g.add(rocha)

  // Laje superior gravada (reforça visualmente que o topo é um degrau!)
  const tampo = new T.Mesh(new RoundedBoxGeometry(1.38, 0.08, 1.38, 1, 0.03), mats.pedra)
  tampo.position.y = 0.445
  tampo.receiveShadow = true
  g.add(tampo)

  // Berço de encaixe gravado no destino (25.05, 0, 0)
  const berco = new T.Mesh(new T.RingGeometry(0.75, 1.02, 16), new T.MeshBasicMaterial({
    color: 0xe8b54c, transparent: true, opacity: 0.42, side: T.DoubleSide, depthWrite: false,
  }))
  berco.rotation.x = -PI / 2
  berco.position.set(25.05, 0.025, 0)
  cena.add(berco)

  g.position.set(21.0, 0.475, 0)
  cena.add(g)
  return g
}

// Vela de barco num mastro de madeira com verga, tecido enfunado e roldana (Salas 4 e 6).
function criarVelaBarco(cena, mats, x, y, z) {
  const g = new T.Group()
  g.position.set(x, y, z)

  const mastro = new T.Mesh(new T.CylinderGeometry(0.07, 0.10, 2.25, 8), mats.madeira)
  mastro.position.y = 1.12
  mastro.castShadow = true
  const base = new T.Mesh(new T.CylinderGeometry(0.32, 0.40, 0.24, 10), mats.pedra)
  base.position.y = 0.12
  base.receiveShadow = true
  const remate = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), mats.ouro)
  remate.position.y = 2.28

  const giro = new T.Group()
  giro.position.y = 1.48

  const verga = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.32, 7), mats.madeira)
  verga.rotation.x = PI * 0.5
  verga.position.y = 0.56
  const vergaBaixo = verga.clone()
  vergaBaixo.position.y = -0.56

  // Pano de vela curvado (barrigudo como vela cheia de vento)
  const geoPano = new T.PlaneGeometry(1.18, 1.12, 8, 6)
  geoPano.rotateY(PI * 0.5)
  const pp = geoPano.attributes.position
  for (let i = 0; i < pp.count; i++) {
    const py = pp.getY(i), pz = pp.getZ(i)
    const barriga = (1 - (py / 0.62) ** 2) * (1 - (pz / 0.65) ** 2)
    pp.setX(i, max(0, barriga) * 0.28)
  }
  geoPano.computeVertexNormals()
  const pano = new T.Mesh(geoPano, mats.vela)
  pano.castShadow = true

  // Roda de madeira/latão no pé do mastro que gira quando a vela é soprada
  const roldana = new T.Mesh(new T.TorusGeometry(0.24, 0.05, 7, 14), mats.ouro)
  roldana.position.set(0.14, 0.55, 0)

  giro.add(verga, vergaBaixo, pano)
  g.add(base, mastro, remate, roldana, giro)
  cena.add(g)
  return { grupo: g, giro, roldana }
}

// Manivela com engrenagem e braço que gira de verdade (Sala 6).
function criarManivela(cena, mats, x, z) {
  const g = new T.Group()
  g.position.set(x, 0, z)

  const pedestal = new T.Mesh(new RoundedBoxGeometry(0.68, 0.86, 0.68, 1, 0.07), mats.pedra)
  pedestal.position.y = 0.43
  pedestal.castShadow = pedestal.receiveShadow = true

  const rodaGrupo = new T.Group()
  rodaGrupo.position.set(0, 0.88, 0)

  const aro = new T.Mesh(new T.TorusGeometry(0.34, 0.055, 8, 18), mats.ouro)
  const raio1 = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.66, 6), mats.ferro)
  const raio2 = raio1.clone(); raio2.rotation.z = PI * 0.5
  const cabo = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.28, 7), mats.madeira)
  cabo.rotation.x = PI * 0.5
  cabo.position.set(0.32, 0, 0.16)
  rodaGrupo.add(aro, raio1, raio2, cabo)

  // Cano de cobre levando visualmente a energia da manivela até a corrente de ar
  const cano = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 2.2, 8), mats.ouro)
  cano.rotation.z = PI * 0.5
  cano.rotation.y = 0.48
  cano.position.set(1.15, 0.12, -0.62)

  g.add(pedestal, rodaGrupo, cano)
  cena.add(g)
  return { grupo: g, roda: rodaGrupo }
}

// Tranca submersa dourada com aro de brilho suave para ler fácil de longe (Salas 3 e 6).
function criarTrancaAgua(cena, mats, x, y, z) {
  const g = new T.Group()
  g.position.set(x, y, z)

  const poste = new T.Mesh(new T.CylinderGeometry(0.14, 0.20, 1.0, 8), mats.pedra)
  poste.position.y = -0.35
  const roda = new T.Group()
  const aro = new T.Mesh(new T.TorusGeometry(0.42, 0.075, 8, 18), mats.ouro)
  const eixo = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.84, 6), mats.ouro)
  const eixo2 = eixo.clone(); eixo2.rotation.z = PI * 0.5
  const joia = new T.Mesh(new T.OctahedronGeometry(0.18), new T.MeshBasicMaterial({ color: 0x6ff7ff }))
  roda.add(aro, eixo, eixo2, joia)

  // Boia sutil à superfície marcando o ponto da tranca submersa
  const boia = new T.Mesh(new T.SphereGeometry(0.18, 10, 8), mats.ouro)
  boia.position.y = 1.24
  g.add(poste, roda, boia)
  cena.add(g)
  return { grupo: g, roda, boia }
}

// Muro rachado da Sala 6: blocos soltos e fendas marcantes para o urso quebrar!
function criarMuroRachado(cena, paredes, mats, { x, z0, z1 }) {
  const grupo = new T.Group()
  const matBloco = clonarMat(mats.muroRachado)
  const matFenda = clonarMat(mats.terra)
  const geosBloco = []
  const geosFenda = []

  const rand = criarRand(660)
  const d = z1 - z0
  for (let f = 0; f < 4; f++) {
    const n = 3
    for (let i = 0; i < n; i++) {
      const bz = d / n - 0.07
      const z = z0 + (i + 0.5) * (d / n) + (f % 2 ? 0.05 : -0.05)
      const g = new RoundedBoxGeometry(0.76 + rand() * 0.14, 0.72, bz, 1, 0.09)
      g.rotateZ((rand() - 0.5) * 0.10)
      g.rotateY((rand() - 0.5) * 0.10)
      g.translate(x, 0.4 + f * 0.78, z)
      geosBloco.push(g)
    }
  }
  // Fenda diagonal escura visível dos dois lados
  const fenda = new T.BoxGeometry(0.96, 2.2, 0.16)
  fenda.rotateX(0.42)
  fenda.translate(x, 1.55, (z0 + z1) * 0.5)
  geosFenda.push(fenda)

  const mBloco = new T.Mesh(unir(geosBloco), matBloco)
  mBloco.castShadow = mBloco.receiveShadow = true
  const mFenda = new T.Mesh(unir(geosFenda), matFenda)
  grupo.add(mBloco, mFenda)
  cena.add(grupo)
  registrarParede(paredes, grupo)
  return grupo
}

// Corrente de ar em fitas de vento espirais que sobem continuamente + poeira clara (sem copo!).
function criarCorrenteVento(cena, x, z, raio = 1.35) {
  const g = new T.Group()
  g.position.set(x, 0, z)

  const matFita = new T.MeshBasicMaterial({
    color: 0xeefcff,
    transparent: true,
    opacity: 0.48,
    side: T.DoubleSide,
    depthWrite: false,
  })

  const fitas = []
  const nFitas = 6
  for (let k = 0; k < nFitas; k++) {
    const fase = (k / nFitas) * PI * 2
    const r = raio * (0.45 + (k % 3) * 0.24)
    const pts = []
    for (let i = 0; i <= 14; i++) {
      const u = i / 14
      const a = fase + u * PI * 2.1
      pts.push(new T.Vector3(cos(a) * r, u * 1.85, sin(a) * r))
    }
    const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 18, 0.045, 5, false)
    const mesh = new T.Mesh(geo, matFita)
    g.add(mesh)
    fitas.push({ mesh, desloc: k / nFitas, vel: 0.52 + (k % 3) * 0.12 })
  }

  // Grade de vento no chão/abismo como pista extra
  const anel = new T.Mesh(new T.RingGeometry(raio * 0.55, raio * 0.85, 20), new T.MeshBasicMaterial({
    color: 0xcff8ff, transparent: true, opacity: 0.32, side: T.DoubleSide, depthWrite: false,
  }))
  anel.rotation.x = -PI / 2
  anel.position.y = 0.04
  g.add(anel)

  cena.add(g)
  return {
    grupo: g,
    atualizar(t, ativo, reduzido) {
      g.visible = ativo
      if (!ativo) return
      for (const f of fitas) {
        const u = reduzido ? f.desloc : (t * f.vel + f.desloc) % 1
        f.mesh.position.y = -0.3 + u * 2.3
        f.mesh.rotation.y = reduzido ? 0 : t * 1.4
        const s = sin(u * PI)
        f.mesh.scale.set(0.85 + s * 0.25, 0.7 + s * 0.45, 0.85 + s * 0.25)
      }
    },
  }
}

export function criarEstruturas(cena, paredes, mats, tempo) {
  // === SALA 1: Toca ===
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 7.5, x1: 9.5, z0: -5.5, z1: -2.0, semente: 101 })
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 7.5, x1: 9.5, z0: 0.4, z1: 1.8, semente: 102 })
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 7.5, x1: 9.5, z0: 3.6, z1: 5.5, semente: 103 })
  criarTocaRaizes(cena, paredes, mats, { x0: 7.5, x1: 9.5, z0: 1.8, z1: 3.6, yLivre: 0.85, semente: 104 })
  const portaS1 = criarPortaMadeira(cena, paredes, mats, { x: 8.5, y: 1.4, z: -0.8, larg: 2.38, alt: 2.8 })
  const terraS1 = criarTerraFofa(cena, mats, 11.8, 2.7, 105)

  // === SALA 2: Pedra ===
  const pedraS2 = criarPedraUrso(cena, mats)

  // === SALA 3: Canal ===
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 38.8, x1: 41.6, z0: -5.5, z1: -3.6, semente: 301 })
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 38.8, x1: 41.6, z0: -1.0, z1: 1.0, semente: 302 })
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 38.8, x1: 41.6, z0: 4.2, z1: 5.5, semente: 303 })
  criarArcoTunelAgua(cena, paredes, mats, tempo, { x0: 38.8, x1: 41.6, z0: 1.0, z1: 4.2, semente: 304 })
  const gradeS3 = criarPortaoGrade(cena, paredes, mats, { x: 40.2, y: 1.45, z: -2.3, larg: 2.55, alt: 2.9 })
  const trancaS3 = criarTrancaAgua(cena, mats, 42.4, -1.35, 2.6)

  // === SALA 4: Penhasco ===
  const velaS4 = criarVelaBarco(cena, mats, 60.8, 2.4, 0)
  const correnteS4 = criarCorrenteVento(cena, 56.0, 0, 1.55)

  // === SALA 5: Juntos ===
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 71.5, x1: 72.7, z0: -5.5, z1: -1.8, semente: 501 })
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 71.5, x1: 72.7, z0: 1.8, z1: 5.5, semente: 502 })
  const portaoS5 = criarPortaoGrade(cena, paredes, mats, { x: 72.1, y: 1.6, z: 0, larg: 3.55, alt: 3.2, pesado: true })
  const trancaS5 = criarTerraFofa(cena, mats, 74.8, 1.5, 503)

  // === SALA 6: Tudo ===
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 84.0, x1: 85.0, z0: -5.5, z1: -3.5, semente: 601 })
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 84.0, x1: 85.0, z0: -0.2, z1: 5.5, semente: 602 })
  const muroS6 = criarMuroRachado(cena, paredes, mats, { x: 84.5, z0: -3.5, z1: -0.2 })
  const manivelaS6 = criarManivela(cena, mats, 86.2, -2.0)

  criarRuinaParede(cena, paredes, mats, tempo, { x0: 89.6, x1: 92.4, z0: 0.2, z1: 1.2, semente: 603 })
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 89.6, x1: 92.4, z0: 4.4, z1: 5.5, semente: 604 })
  criarArcoTunelAgua(cena, paredes, mats, tempo, { x0: 89.6, x1: 92.4, z0: 1.2, z1: 4.4, semente: 605 })
  const comportaS6 = criarPortaoGrade(cena, paredes, mats, { x: 91.0, y: -1.4, z: 2.8, larg: 3.05, alt: 1.8 })
  const velaS6 = criarVelaBarco(cena, mats, 94.4, 2.4, -3.4)
  const correnteS6 = criarCorrenteVento(cena, 90.6, -3.5, 1.35)
  const trancaAguaS6 = criarTrancaAgua(cena, mats, 93.4, -1.35, 2.8)

  criarRuinaParede(cena, paredes, mats, tempo, { x0: 97.3, x1: 98.5, z0: -5.5, z1: -3.2, semente: 606 })
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 97.3, x1: 98.5, z0: -1.4, z1: -0.6, semente: 607 })
  criarRuinaParede(cena, paredes, mats, tempo, { x0: 97.3, x1: 98.5, z0: 2.2, z1: 5.5, semente: 608 })
  criarTocaRaizes(cena, paredes, mats, { x0: 97.3, x1: 98.5, z0: -3.2, z1: -1.4, yLivre: 0.85, semente: 609 })
  const tampaTocaS6 = criarPortaoGrade(cena, paredes, mats, { x: 97.9, y: 0.45, z: -2.3, larg: 1.75, alt: 0.9 })
  const portaoS6 = criarPortaoGrade(cena, paredes, mats, { x: 97.9, y: 1.6, z: 0.8, larg: 2.75, alt: 3.2, pesado: true })
  const trancaS6 = criarTerraFofa(cena, mats, 99.6, -2.3, 610)

  // Quatro lanterninhas de pedra ao redor da estrela final (festa!)
  for (const [lx, lz] of [[99.8, -2.0], [99.8, 2.0], [103.3, -2.0], [103.3, 2.0]]) {
    const poste = new T.Mesh(new T.CylinderGeometry(0.08, 0.11, 1.35, 7), mats.madeira)
    poste.position.set(lx, 0.675, lz); poste.castShadow = true
    const lamp = new T.Mesh(new T.OctahedronGeometry(0.18), new T.MeshBasicMaterial({ color: 0xffdf7a }))
    lamp.position.set(lx, 1.46, lz)
    cena.add(poste, lamp)
  }

  return {
    portaS1, terraS1, pedraS2, gradeS3, trancaS3,
    velaS4, correnteS4, portaoS5, trancaS5,
    muroS6, manivelaS6, comportaS6, velaS6, correnteS6,
    trancaAguaS6, tampaTocaS6, portaoS6, trancaS6,
  }
}
