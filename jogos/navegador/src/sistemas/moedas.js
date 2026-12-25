// Moedas 3D colecionáveis do arquipélago: 1 única InstancedMesh para ~120 moedas
// (+ 1 InstancedMesh leve para brilhos curtos de coleta, desligada no modo calmo).
// Limites: <= 2 chamadas de desenho, <= 25 mil triângulos, < 0,3 ms/quadro, zero alocações em passo().
import * as T from 'three'
import { ilhas, construcoes, paredeGruta, subidaFarol, lanternas } from '../mapa/lugares.js'
import { piso, terreno, pontes, alturaPonte, ponteEm } from '../mapa/relevo.js'

const { abs, cos, hypot, max, min, sin, PI } = Math
const RAIO_COLETA = 1.6
const DURACAO_VOO = 0.18
const DURACAO_BRILHO = 0.32
const PARTICULAS_BRILHO = 36
const ALTURA_BASE = 0.52

function ilhaMaisProxima(x, z) {
  let melhor = 0
  let menor = Infinity
  for (let i = 0; i < ilhas.length; i++) {
    const d = hypot(x - ilhas[i][0], z - ilhas[i][1])
    if (d < menor) { menor = d; melhor = i }
  }
  return ilhas[melhor][4]
}

function livrePadrao(x, z, consultarAltura) {
  if (paredeGruta(x, z)) return false
  for (let i = 0; i < construcoes.length; i++) {
    const c = construcoes[i]
    const folga = c.teto ? max(2.2, c.teto[0] * 0.72) : 2.3
    if (hypot(x - c.x, z - c.z) < folga) return false
  }
  // Evitar colisões com os postes das lanternas do Bosque
  for (let i = 0; i < lanternas.length; i++) {
    if (hypot(x - lanternas[i][0], z - lanternas[i][1]) < 0.75) return false
  }
  if (ponteEm(x, z)) return true
  const h = consultarAltura(x, z)
  if (!Number.isFinite(h) || h < 0.28) return false
  // Verificar inclinação local para nunca enfiar moeda em paredão ou rocha íngreme
  const hL = terreno(x + 0.45, z)
  const hO = terreno(x - 0.45, z)
  const hN = terreno(x, z - 0.45)
  const hS = terreno(x, z + 0.45)
  if (max(abs(hL - hO), abs(hN - hS)) > 0.85) return false
  return true
}

/**
 * Gera ~120 posições determinísticas de moedas distribuídas nas 5 ilhas e pontes de lugares.js:
 * - 'arco': arcos sobre as 8 pontes
 * - 'trilha': filas guiando a lugares bonitos de cada ilha
 * - 'circulo': círculos em clareiras abertas
 * - 'salto': moedas mais altas pedindo pulo
 */
export function gerarPosicoesMoedas({ altura = piso, livre = null } = {}) {
  const obterAltura = (x, z) => {
    const h = altura(x, z)
    return Number.isFinite(h) ? h : null
  }
  const podeColocar = (x, z, emPonte) => {
    if (!emPonte && !livrePadrao(x, z, obterAltura)) return false
    if (typeof livre === 'function' && !livre(x, z)) return false
    return true
  }

  const lista = []
  let seq = 1

  function tentarAdicionar(x, z, elevacao, grupo, emPonte = false) {
    // Pequena busca radial caso um ponto caia rente a obstáculo
    const raios = emPonte ? [0] : [0, 0.55, 1.1]
    for (let ri = 0; ri < raios.length; ri++) {
      const r = raios[ri]
      const passos = r === 0 ? 1 : 8
      for (let k = 0; k < passos; k++) {
        const a = (k / passos) * PI * 2
        const tx = x + cos(a) * r
        const tz = z + sin(a) * r
        if (!podeColocar(tx, tz, emPonte)) continue
        const h = emPonte ? elevacao : obterAltura(tx, tz)
        if (!Number.isFinite(h)) continue
        // Evitar sobrepor moedas já criadas
        let perto = false
        for (let i = 0; i < lista.length; i++) {
          if (hypot(lista[i].x - tx, lista[i].z - tz) < 0.95) { perto = true; break }
        }
        if (perto) continue
        const y = emPonte ? elevacao : h + elevacao
        const id = 'm-' + String(seq++).padStart(3, '0')
        lista.push({ id, x: +tx.toFixed(2), y: +y.toFixed(2), z: +tz.toFixed(2), ilha: ilhaMaisProxima(tx, tz), grupo })
        return true
      }
    }
    return false
  }

  // 1. Arcos sobre as 8 pontes (5 moedas por ponte = 40 moedas)
  for (let i = 0; i < pontes.length; i++) {
    const p = pontes[i]
    const n = 5
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n
      const t = p.inicio + (p.fim - p.inicio) * u
      const x = p.x + p.u * t
      const z = p.z + p.v * t
      const arco = sin(u * PI) * 0.72
      const y = alturaPonte(p, t) + ALTURA_BASE + arco
      tentarAdicionar(x, z, y, 'arco', true)
    }
  }

  // 2. Círculos em clareiras (5 ilhas × 5..6 moedas = 28 moedas)
  const clareiras = [
    { x: 0, z: 0.4, r: 3.1, n: 6 },       // Porto das Velas (praça central)
    { x: -23, z: -17, r: 3.4, n: 6 },     // Bosque de Âmbar (clareira do cristal)
    { x: 23, z: -17, r: 3.4, n: 6 },      // Jardim das Marés (clareira do cristal)
    { x: 1.6, z: -32.2, r: 2.7, n: 5 },   // Alto do Moinho (platô leste)
    { x: 0, z: -56.4, r: 3.6, n: 5 },     // Enseada da Lua (clareira do cristal)
  ]
  for (let c = 0; c < clareiras.length; c++) {
    const cl = clareiras[c]
    for (let k = 0; k < cl.n; k++) {
      const a = (k / cl.n) * PI * 2 + 0.25
      tentarAdicionar(cl.x + cos(a) * cl.r, cl.z + sin(a) * cl.r, ALTURA_BASE, 'circulo')
    }
  }

  // 3. Trilhas guiando a lugares bonitos (40 moedas distribuídas nas 5 ilhas)
  const trilhas = [
    // Porto das Velas: praça ao cais sul e à saída norte
    [[0, 4.2], [-1.6, 5.6], [0, 6.8], [1.8, 5.6], [-2.5, -4.6], [0, -6.2], [2.5, -4.6], [-5.2, -3.5]],
    // Bosque de Âmbar: trilha curva do bosque até a entrada oeste e lanternas
    [[-17.2, -13.5], [-18.8, -15.2], [-20.2, -18.4], [-22.4, -19.8], [-25.0, -19.8], [-27.0, -18.4], [-27.4, -15.6], [-25.6, -12.6]],
    // Jardim das Marés: caminho até o jardim costeiro e acesso às pedras
    [[17.6, -14.2], [19.4, -12.4], [21.6, -11.4], [23.8, -10.8], [26.8, -14.8], [27.2, -17.6], [25.6, -19.8], [22.8, -19.8]],
    // Alto do Moinho: curva panorâmica contornando o topo do moinho
    [[-2.8, -29.0], [-0.8, -27.8], [1.8, -28.0], [3.6, -29.4], [4.2, -31.8], [3.6, -34.6], [1.4, -36.4], [-1.2, -36.0]],
    // Enseada da Lua: subida para o farol e margem leste da enseada
    [
      ...Array.from({ length: 5 }, (_, k) => {
        const t = 0.12 + k * 0.12
        const a = subidaFarol.origem[0]
        const b = subidaFarol.origem[1]
        const x = a + (subidaFarol.destino.x - a) * t + subidaFarol.curva * sin(PI * t) ** 2
        const z = b + (subidaFarol.destino.z - b) * t
        return [x + 1.8, z]
      }),
      [5.4, -52.2], [7.0, -53.8], [6.2, -56.6],
    ],
  ]
  for (let ti = 0; ti < trilhas.length; ti++) {
    const pts = trilhas[ti]
    for (let k = 0; k < pts.length; k++) {
      tentarAdicionar(pts[k][0], pts[k][1], ALTURA_BASE, 'trilha')
    }
  }

  // 4. Moedas altas que pedem salto (12 moedas nas 5 ilhas)
  const saltosAltos = [
    [-3.2, -1.2, 1.42], [3.2, -1.2, 1.42], [0, -8.2, 1.5],           // Porto das Velas
    [-20.0, -12.6, 1.48], [-26.2, -17.2, 1.52],                       // Bosque de Âmbar
    [20.2, -19.6, 1.48], [25.6, -12.6, 1.5],                          // Jardim das Marés
    [0, -29.4, 1.52], [3.6, -34.2, 1.48],                             // Alto do Moinho
    [-4.8, -54.8, 1.48], [4.8, -54.8, 1.48], [0, -51.8, 1.52],        // Enseada da Lua
  ]
  for (let i = 0; i < saltosAltos.length; i++) {
    const [x, z, alt] = saltosAltos[i]
    tentarAdicionar(x, z, alt, 'salto')
  }

  return lista
}

// ---------- Geometria única da moeda: disco com bordo em relevo + peixe nas duas faces ----------
function criarGeometriaMoeda() {
  const segs = 14
  const pos = []
  const col = []
  const idx = []

  const rFora = 0.25
  const rBordo = 0.205
  const espBordo = 0.044
  const espMiolo = 0.026

  const addVert = (x, y, z, r, g, b) => {
    const k = pos.length / 3
    pos.push(x, y, z)
    col.push(r, g, b)
    return k
  }
  const addTri = (a, b, c) => idx.push(a, b, c)

  // Anéis das duas faces (+z frente, -z verso): bordo alto + miolo rebaixado
  const anel = (r, z, cr, cg, cb) => {
    const base = pos.length / 3
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * PI * 2
      addVert(cos(a) * r, sin(a) * r, z, cr, cg, cb)
    }
    return base
  }

  const ligarAneis = (a0, b0, inverter = false) => {
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs
      if (inverter) {
        addTri(a0 + i, b0 + ni, b0 + i)
        addTri(a0 + i, a0 + ni, b0 + ni)
      } else {
        addTri(a0 + i, b0 + i, b0 + ni)
        addTri(a0 + i, b0 + ni, a0 + ni)
      }
    }
  }

  // Lateral externa (borda dourada quente)
  const extF = anel(rFora, espBordo, 0.96, 0.78, 0.28)
  const extV = anel(rFora, -espBordo, 0.96, 0.78, 0.28)
  ligarAneis(extF, extV, false)

  // Frente (+z) e verso (-z)
  for (const s of [1, -1]) {
    const inv = s < 0
    const bordaFora = anel(rFora, s * espBordo, 0.99, 0.85, 0.39)
    const bordaDentro = anel(rBordo, s * espBordo, 0.99, 0.85, 0.39)
    const degrau = anel(rBordo, s * espMiolo, 0.72, 0.50, 0.14)
    const centro = addVert(0, 0, s * espMiolo, 0.88, 0.65, 0.20)
    ligarAneis(bordaFora, bordaDentro, !inv)
    ligarAneis(bordaDentro, degrau, !inv)
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs
      if (inv) addTri(centro, degrau + ni, degrau + i)
      else addTri(centro, degrau + i, degrau + ni)
    }

    // Relevo de peixe estilizado no centro de cada face (corpo, cauda bifurcada e nadadeira)
    const zBase = s * (espMiolo + 0.002)
    const zAlto = s * (espBordo + 0.004)
    const cx = s * 0.012
    const cCorpo = [1.0, 0.88, 0.44]
    const cBorda = [0.82, 0.58, 0.17]

    // Corpo do peixe (losango ovalado em relevo com crista central)
    const pC = addVert(cx, 0, zAlto, ...cCorpo)
    const contorno = [
      [cx + s * 0.115, 0.0],       // boca
      [cx + s * 0.055, 0.062],     // dorso frente
      [cx - s * 0.035, 0.052],     // dorso trás
      [cx - s * 0.092, 0.0],       // pedúnculo da cauda
      [cx - s * 0.035, -0.052],    // barriga trás
      [cx + s * 0.055, -0.062],    // barriga frente
    ]
    const baseP = pos.length / 3
    for (let i = 0; i < contorno.length; i++) {
      addVert(contorno[i][0], contorno[i][1], zBase, ...cBorda)
    }
    for (let i = 0; i < contorno.length; i++) {
      const ni = (i + 1) % contorno.length
      // Como x é espelhado por s, a mesma ordem gera normais para fora nas duas faces (+z e -z).
      addTri(pC, baseP + i, baseP + ni)
    }

    // Cauda bifurcada em relevo
    const r0 = addVert(cx - s * 0.082, 0.0, zAlto, ...cCorpo)
    const r1 = addVert(cx - s * 0.145, 0.062, zBase, ...cBorda)
    const r2 = addVert(cx - s * 0.122, 0.0, zBase, ...cBorda)
    const r3 = addVert(cx - s * 0.145, -0.062, zBase, ...cBorda)
    addTri(r0, r1, r2)
    addTri(r0, r2, r3)

    // Nadadeira dorsal pequena
    const d0 = addVert(cx + s * 0.015, 0.056, zAlto * 0.96, ...cCorpo)
    const d1 = addVert(cx - s * 0.03, 0.095, zBase, ...cBorda)
    const d2 = addVert(cx - s * 0.04, 0.046, zBase, ...cBorda)
    addTri(d0, d1, d2)
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

function criarGeometriaBrilho() {
  const geo = new T.OctahedronGeometry(0.085, 0)
  return geo
}

/**
 * Cria as ~120 moedas 3D do arquipélago numa única InstancedMesh (+ 1 de brilho curto).
 * passo(dt, pos, tempo) devolve a lista reutilizada de IDs apanhados neste quadro, sem alocar.
 */
export function criarMoedas(cena, { altura = piso, livre = null, jaApanhou = null, calmo = false } = {}) {
  const itens = gerarPosicoesMoedas({ altura, livre })
  const n = itens.length

  const geoMoeda = criarGeometriaMoeda()
  const matMoeda = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.08,
    roughness: 0.36,
    emissive: 0xb87408,
    emissiveIntensity: 0.42,
  })
  const malha = new T.InstancedMesh(geoMoeda, matMoeda, max(1, n))
  malha.name = 'moedas-ilha'
  malha.frustumCulled = false
  malha.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cena?.add?.(malha)

  const geoBrilho = criarGeometriaBrilho()
  const matBrilho = new T.MeshBasicMaterial({
    color: 0xffe896,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  })
  const brilho = new T.InstancedMesh(geoBrilho, matBrilho, PARTICULAS_BRILHO)
  brilho.name = 'moedas-brilho'
  brilho.frustumCulled = false
  brilho.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cena?.add?.(brilho)

  // Estruturas planas em memória (zero alocações em passo)
  const bx = new Float32Array(n)
  const by = new Float32Array(n)
  const bz = new Float32Array(n)
  const sx = new Float32Array(n)
  const sy = new Float32Array(n)
  const sz = new Float32Array(n)
  const fase = new Float32Array(n)
  const voo = new Float32Array(n)
  const estado = new Uint8Array(n) // 0: disponivel, 1: voando, 2: apanhada

  const px = new Float32Array(PARTICULAS_BRILHO)
  const py = new Float32Array(PARTICULAS_BRILHO)
  const pz = new Float32Array(PARTICULAS_BRILHO)
  const vx = new Float32Array(PARTICULAS_BRILHO)
  const vy = new Float32Array(PARTICULAS_BRILHO)
  const vz = new Float32Array(PARTICULAS_BRILHO)
  const pt = new Float32Array(PARTICULAS_BRILHO)
  let proxPart = 0
  let temBrilhoAtivo = false

  const mat = new T.Matrix4()
  const vPos = new T.Vector3()
  const vEsc = new T.Vector3()
  const quat = new T.Quaternion()
  const eixoY = new T.Vector3(0, 1, 0)
  const apanhadas = []

  let modoCalmo = !!calmo
  let desligado = false

  function esconderInstancia(inst, i) {
    mat.makeScale(0, 0, 0)
    inst.setMatrixAt(i, mat)
  }

  for (let i = 0; i < PARTICULAS_BRILHO; i++) esconderInstancia(brilho, i)
  brilho.instanceMatrix.needsUpdate = true
  brilho.visible = false // só há partículas depois da primeira coleta

  function aplicarEstadoInicial(fnJaApanhou) {
    for (let i = 0; i < n; i++) {
      const m = itens[i]
      bx[i] = m.x
      by[i] = m.y
      bz[i] = m.z
      fase[i] = (i * 1.17) % (PI * 2)
      voo[i] = 0
      const ja = typeof fnJaApanhou === 'function' && fnJaApanhou(m.id)
      estado[i] = ja ? 2 : 0
      if (ja) {
        esconderInstancia(malha, i)
      } else {
        vPos.set(m.x, m.y, m.z)
        quat.setFromAxisAngle(eixoY, fase[i])
        vEsc.set(1, 1, 1)
        mat.compose(vPos, quat, vEsc)
        malha.setMatrixAt(i, mat)
      }
    }
    malha.instanceMatrix.needsUpdate = true
  }
  aplicarEstadoInicial(jaApanhou)

  function soltarBrilho(x, y, z) {
    if (modoCalmo) return
    temBrilhoAtivo = true
    brilho.visible = true
    for (let k = 0; k < 6; k++) {
      const i = proxPart
      proxPart = (proxPart + 1) % PARTICULAS_BRILHO
      const a = (k / 6) * PI * 2 + (i * 0.31)
      px[i] = x
      py[i] = y
      pz[i] = z
      vx[i] = cos(a) * 1.45
      vy[i] = 1.1 + (k % 3) * 0.35
      vz[i] = sin(a) * 1.45
      pt[i] = DURACAO_BRILHO
    }
  }

  function definirCalmo(sim) {
    modoCalmo = !!sim
    if (modoCalmo) {
      temBrilhoAtivo = false
      for (let i = 0; i < PARTICULAS_BRILHO; i++) {
        pt[i] = 0
        esconderInstancia(brilho, i)
      }
      brilho.instanceMatrix.needsUpdate = true
      brilho.visible = false
    }
  }

  const trisMoeda = (geoMoeda.index ? geoMoeda.index.count : geoMoeda.attributes.position.count) / 3
  const trisBrilho = (geoBrilho.index ? geoBrilho.index.count : geoBrilho.attributes.position.count) / 3
  const triangulos = Math.round(trisMoeda * n + trisBrilho * PARTICULAS_BRILHO)

  function passo(dt, pos, tempo = 0) {
    apanhadas.length = 0
    if (desligado || n === 0) return apanhadas
    const delta = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const t = Number.isFinite(tempo) ? tempo : 0
    const temPos = !!(pos && Number.isFinite(pos.x) && Number.isFinite(pos.z))
    const hx = temPos ? pos.x : 0
    const hy = temPos && Number.isFinite(pos.y) ? pos.y : 0
    const hz = temPos ? pos.z : 0
    const alvoY = hy + 0.85

    if (globalThis.document?.body?.classList?.contains('calmo') && !modoCalmo) {
      definirCalmo(true)
    }

    const raio2 = RAIO_COLETA * RAIO_COLETA
    let mudou = false

    for (let i = 0; i < n; i++) {
      const st = estado[i]
      if (st === 2) continue

      if (st === 0) {
        const x = bx[i]
        const z = bz[i]
        const y = by[i] + (modoCalmo ? 0 : sin(t * 2.3 + fase[i]) * 0.08)

        if (temPos) {
          const dx = x - hx
          const dz = z - hz
          const dy = y - alvoY
          if (dx * dx + dz * dz <= raio2 && abs(dy) <= 1.55) {
            estado[i] = 1
            voo[i] = 0
            sx[i] = x
            sy[i] = y
            sz[i] = z
            mudou = true
            continue
          }
        }

        vPos.set(x, y, z)
        quat.setFromAxisAngle(eixoY, (modoCalmo ? 0.55 : 1.55) * t + fase[i])
        vEsc.set(1, 1, 1)
        mat.compose(vPos, quat, vEsc)
        malha.setMatrixAt(i, mat)
        mudou = true
      } else {
        // Voando até o herói
        voo[i] += delta / DURACAO_VOO
        const u = min(1, voo[i])
        if (u >= 1) {
          estado[i] = 2
          esconderInstancia(malha, i)
          soltarBrilho(hx, alvoY, hz)
          apanhadas.push(itens[i].id)
          mudou = true
        } else {
          const k = u * u * (3 - 2 * u)
          const mx = sx[i] + (hx - sx[i]) * k
          const my = sy[i] + (alvoY - sy[i]) * k + sin(u * PI) * 0.35
          const mz = sz[i] + (hz - sz[i]) * k
          const esc = 1 - u * 0.52
          vPos.set(mx, my, mz)
          quat.setFromAxisAngle(eixoY, fase[i] + t * 2 + u * 8)
          vEsc.set(esc, esc, esc)
          mat.compose(vPos, quat, vEsc)
          malha.setMatrixAt(i, mat)
          mudou = true
        }
      }
    }

    if (mudou) malha.instanceMatrix.needsUpdate = true

    // Atualiza brilhos curtos de coleta (desligados no modo calmo)
    if (temBrilhoAtivo && !modoCalmo) {
      let ainda = false
      for (let i = 0; i < PARTICULAS_BRILHO; i++) {
        if (pt[i] <= 0) continue
        pt[i] -= delta
        if (pt[i] <= 0) {
          pt[i] = 0
          esconderInstancia(brilho, i)
          continue
        }
        ainda = true
        px[i] += vx[i] * delta
        py[i] += vy[i] * delta
        pz[i] += vz[i] * delta
        vy[i] -= 3.2 * delta
        const k = pt[i] / DURACAO_BRILHO
        vPos.set(px[i], py[i], pz[i])
        quat.setFromAxisAngle(eixoY, t * 5 + i)
        vEsc.set(k, k * 1.4, k)
        mat.compose(vPos, quat, vEsc)
        brilho.setMatrixAt(i, mat)
      }
      brilho.instanceMatrix.needsUpdate = true
      temBrilhoAtivo = ainda
      if (!ainda) brilho.visible = false
    }

    return apanhadas
  }

  function repor(fnJaApanhou = null) {
    if (desligado) return
    aplicarEstadoInicial(fnJaApanhou)
  }

  function desligar() {
    if (desligado) return
    desligado = true
    cena?.remove?.(malha)
    cena?.remove?.(brilho)
    geoMoeda.dispose()
    matMoeda.dispose()
    geoBrilho.dispose()
    matBrilho.dispose()
  }

  return {
    passo,
    definirCalmo,
    repor,
    desligar,
    malha,
    brilho,
    itens,
    total: n,
    triangulos,
  }
}
