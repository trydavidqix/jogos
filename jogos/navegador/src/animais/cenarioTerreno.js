// Terreno orgânico em ilhas com falésias até o mar, caminho de terra pisada,
// escadas de pedra, pontes de tábuas e cordas, mar ondulante com espuma,
// ilhas distantes, nuvens e vegetação em InstancedMesh (sem invadir passagens ou marcas).

import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { macico } from '../mapa/geologia.js'
import { ramagem } from '../mapa/arvores.js'
import { luzNatural } from '../visual/materiais.js'
import { MARCAS_CENARIO } from './fase.js'

const { sin, cos, abs, min, max, hypot, PI } = Math

function criarRand(semente = 2401) {
  let s = semente >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function prepararMerge(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone()
  if (!g.attributes.normal) g.computeVertexNormals()
  if (!g.attributes.uv) {
    const n = g.attributes.position.count
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2))
  }
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k)
  }
  return g
}

function unirGeometrias(lista) {
  const limpas = lista.map(prepararMerge)
  const unida = mergeGeometries(limpas, false)
  for (const g of limpas) g.dispose()
  return unida
}

// Cria uma ilha/plataforma com topo plano exato (coincide com a colisão de fase.js)
// e bordas laterais/falésia orgânicas que descem até o mar (y = -3.4).
function criarIlhaFalesia(x0, x1, z0, z1, yTopo, yBase = -3.4, {
  bordaNorte = true,
  bordaSul = true,
  bordaOeste = false,
  bordaLeste = false,
  semente = 1,
} = {}) {
  const w = x1 - x0, d = z1 - z0, h = yTopo - yBase
  const segX = max(4, Math.round(w * 1.1))
  const segY = max(3, Math.round(h * 1.2))
  const segZ = max(3, Math.round(d * 1.1))
  const geo = new T.BoxGeometry(w, h, d, segX, segY, segZ)
  geo.translate((x0 + x1) * 0.5, (yTopo + yBase) * 0.5, (z0 + z1) * 0.5)

  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  const hw = w * 0.5, hd = d * 0.5
  const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const baixo = max(0, (yTopo - y) / max(0.01, h)) // 0 no topo, 1 no mar
    const ehTopo = y >= yTopo - 0.015

    // Deformação orgânica só nas bordas externas livres (nunca nas emendas internas nem na superfície pisável).
    if (!ehTopo) {
      const saliencia = 0.22 * sin(x * 0.72 + y * 0.85 + semente) + 0.14 * cos(z * 0.91 - y * 1.2 + semente * 2)
      const abertura = baixo * (0.48 + 0.26 * sin(x * 0.55 + z * 0.45 + semente))
      if (bordaNorte && z <= z0 + 0.05) z -= abertura + max(0, saliencia) * 0.55
      if (bordaSul && z >= z1 - 0.05) z += abertura + max(0, saliencia) * 0.55
      if (bordaOeste && x <= x0 + 0.05) x -= abertura + max(0, saliencia) * 0.55
      if (bordaLeste && x >= x1 - 0.05) x += abertura + max(0, saliencia) * 0.55
    } else {
      // Borda do topo suavemente recortada apenas fora do corredor jogável (z fora de [-5.4, 5.4]).
      const ondulacao = 0.24 * sin(x * 0.65 + semente) + 0.14 * cos(x * 1.35 + semente * 3)
      if (bordaNorte && z <= z0 + 0.05) z -= max(0, ondulacao)
      if (bordaSul && z >= z1 - 0.05) z += max(0, ondulacao)
    }

    // Mapeia UV proporcional ao mundo para textura pintada nunca esticar
    const ehLateral = abs(x - cx) >= hw - 0.05 || abs(z - cz) >= hd - 0.05
    if (ehTopo) uv.setXY(i, x * 0.28, z * 0.28)
    else if (ehLateral) uv.setXY(i, (x + z) * 0.24, y * 0.28)
    pos.setXYZ(i, x, y, z)
  }
  geo.computeVertexNormals()
  return geo
}

// Cria o plano de relva verde-vivo no topo (com borda recortada suave) e falésia rochosa por baixo.
function criarSecoesTerreno(cena, mats) {
  const grupo = new T.Group()
  grupo.name = 'terreno_ilhas'

  const secoesRelva = [
    // Salas 1 e 2 oeste (x=0..26)
    [0, 26.0, -5.6, 5.6, 0, { bordaNorte: true, bordaSul: true, bordaOeste: true, semente: 1 }],
    // Entrada Sala 3 (x=32..35.5)
    [32.0, 35.6, -5.6, 5.6, 0, { bordaNorte: true, bordaSul: true, semente: 3 }],
    // Lado norte seco da Sala 3 (x=35.5..45.1, z=-5.6..0.8)
    [35.5, 45.1, -5.6, 0.8, 0, { bordaNorte: true, semente: 4 }],
    // Margem sul estreita da Sala 3 (z=4.4..5.6)
    [35.5, 45.1, 4.4, 5.6, 0, { bordaSul: true, semente: 5 }],
    // Saída Sala 3 + Entrada Sala 4 (x=45..53)
    [45.0, 53.0, -5.6, 5.6, 0, { bordaNorte: true, bordaSul: true, bordaLeste: true, semente: 6 }],
    // Sala 5 + Entrada Sala 6 oeste (x=64..88.2)
    [64.0, 88.2, -5.6, 5.6, 0, { bordaNorte: true, bordaSul: true, semente: 8 }],
    // Borda sul Sala 6 (x=88.2..95.8, z=4.4..5.6)
    [88.2, 95.8, 4.4, 5.6, 0, { bordaSul: true, semente: 9 }],
    // Leste Sala 6 + Terraço da festa (x=95.8..104)
    [95.8, 104.0, -5.6, 5.6, 0, { bordaNorte: true, bordaSul: true, bordaLeste: true, semente: 10 }],
    // Faixa leste entre canal e balcão na Sala 6 (x=93.0..95.8, z=-2.0..1.2)
    [93.0, 95.8, -2.0, 1.2, 0, { semente: 11 }],
  ]

  const geosRelva = []
  const geosFalesia = []
  for (const [x0, x1, z0, z1, y, opts] of secoesRelva) {
    // Camada superior de relva (0.28 m)
    geosRelva.push(criarIlhaFalesia(x0, x1, z0, z1, y, y - 0.28, opts))
    // Falésia rochosa descendo até o mar
    geosFalesia.push(criarIlhaFalesia(x0, x1, z0, z1, y - 0.26, -3.5, opts))
  }

  // Fundos rochosos dos dois canais (Salas 3 e 6) + rampas submersas de entrada/saída
  geosFalesia.push(criarIlhaFalesia(35.5, 45.0, 0.8, 4.4, -2.1, -3.5, { semente: 12 }))
  geosFalesia.push(criarIlhaFalesia(85.8, 95.8, 1.2, 4.4, -2.1, -3.5, { semente: 13 }))

  // Rampas submersas nas pontas dos canais (para ver o chão descer suave sob a água turquesa)
  for (const [rx, rz, rw, rot] of [
    [36.5, 2.6, 3.5, -0.82],
    [44.0, 2.6, 3.5, 0.82],
    [86.8, 2.8, 3.1, -0.82],
    [94.8, 2.8, 3.1, 0.82],
  ]) {
    const r = new T.BoxGeometry(2.8, 0.35, rw)
    r.rotateZ(rot)
    r.translate(rx, -1.05, rz)
    geosFalesia.push(r)
  }

  const malhaRelva = new T.Mesh(unirGeometrias(geosRelva), mats.relva)
  malhaRelva.receiveShadow = true
  const malhaFalesia = new T.Mesh(unirGeometrias(geosFalesia), mats.falesia)
  malhaFalesia.castShadow = true
  malhaFalesia.receiveShadow = true
  grupo.add(malhaRelva, malhaFalesia)

  // Platôs elevados de pedra talhada (Sala 2: y=1.85; Sala 4: y=2.4; Sala 6 balcão: y=2.4)
  // Construídos em camadas de pedra visíveis para ler claramente que são altos demais para pular!
  const geosPlataformas = []
  const geosLajesTopo = []

  function adicionarPlato(x0, x1, z0, z1, yTopo, opts) {
    // Corpo principal rochoso com falésia até o mar
    geosPlataformas.push(criarIlhaFalesia(x0, x1, z0, z1, yTopo - 0.18, -3.5, opts))
    // Laje superior polida + fileiras de blocos chanfrados na borda frontal (x0)
    const topo = new RoundedBoxGeometry(x1 - x0 + 0.04, 0.22, z1 - z0 + 0.04, 2, 0.06)
    topo.translate((x0 + x1) * 0.5, yTopo - 0.11, (z0 + z1) * 0.5)
    geosLajesTopo.push(topo)

    // Fiadas de pedra talhada na face oeste para dar leitura imediata de altura
    const fiadas = yTopo > 2.0 ? 4 : 3
    const altFiada = yTopo / fiadas
    for (let f = 0; f < fiadas; f++) {
      const n = max(2, Math.round((z1 - z0) / 1.45))
      const larg = (z1 - z0) / n
      for (let j = 0; j < n; j++) {
        const blk = new RoundedBoxGeometry(0.28, altFiada - 0.04, larg - 0.06, 1, 0.04)
        blk.translate(x0 + 0.06, (f + 0.5) * altFiada, z0 + (j + 0.5) * larg)
        geosLajesTopo.push(blk)
      }
    }
  }

  adicionarPlato(26.0, 30.6, -5.6, 5.6, 1.85, { bordaNorte: true, bordaSul: true, semente: 21 })
  adicionarPlato(59.5, 62.6, -5.6, 5.6, 2.40, { bordaNorte: true, bordaSul: true, bordaOeste: true, semente: 22 })
  adicionarPlato(93.0, 95.8, -5.2, -2.0, 2.40, { bordaNorte: true, bordaOeste: true, semente: 23 })

  // Degraus de pedra esculpidos nas descidas das Salas 2 (x=30.6..32.0) e 4 (x=62.6..64.0)
  function adicionarEscada(xIni, xFim, yAlto, z0, z1, degraus) {
    const dx = (xFim - xIni) / degraus
    const dy = yAlto / degraus
    for (let i = 0; i < degraus; i++) {
      const h = yAlto - i * dy
      const g = new RoundedBoxGeometry(dx + 0.06, h + 0.3, z1 - z0, 1, 0.05)
      g.translate(xIni + (i + 0.5) * dx, h * 0.5 - 0.15, (z0 + z1) * 0.5)
      geosLajesTopo.push(g)
    }
  }
  adicionarEscada(30.6, 32.0, 1.85, -5.4, 5.4, 5)
  adicionarEscada(62.6, 64.0, 2.40, -5.4, 5.4, 6)

  const malhaPlatos = new T.Mesh(unirGeometrias(geosPlataformas), mats.falesia)
  malhaPlatos.castShadow = malhaPlatos.receiveShadow = true
  const malhaLajes = new T.Mesh(unirGeometrias(geosLajesTopo), mats.pedra)
  malhaLajes.castShadow = malhaLajes.receiveShadow = true
  grupo.add(malhaPlatos, malhaLajes)

  // Caminho de terra pisada sinuoso ligando as salas (levemente acima da relva, y=0.012)
  const trechosCaminho = [
    [1.0, -0.5, 7.2, -0.8, 1.8],
    [9.8, -0.8, 20.0, 0.0, 1.8],
    [32.2, -1.6, 38.6, -2.2, 1.7],
    [41.8, -2.2, 52.5, 0.0, 1.8],
    [64.2, 0.0, 71.2, 0.0, 1.9],
    [73.0, 0.0, 83.8, -1.6, 1.8],
    [85.2, -1.6, 87.8, -1.0, 1.6],
    [93.2, -0.8, 97.1, 0.6, 1.7],
    [98.6, 0.4, 101.4, 0.0, 1.8],
  ]
  const geosCaminho = []
  for (const [ax, az, bx, bz, larg] of trechosCaminho) {
    const comp = hypot(bx - ax, bz - az)
    const n = max(3, Math.round(comp / 1.1))
    const seg = new T.PlaneGeometry(comp, larg, n * 3, 6)
    seg.rotateX(-PI / 2)
    const p = seg.attributes.position
    const cores = new Float32Array(p.count * 4).fill(1)
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), pz = p.getZ(i)
      // Bordas e pontas gastas: a terra desfaz-se na relva em vez de acabar em linha reta.
      const lado = abs(pz) / (larg * 0.5), ponta = (comp * 0.5 - abs(px)) / 0.7
      const gasto = 0.2 * sin(px * 2.3 + pz * 3 + ax) + 0.14 * sin(px * 5.1 - pz)
      cores[i * 4 + 3] = max(0, min(1, (1 - lado) * 2.6 + gasto * min(1, (1 - lado) * 4))) * max(0, min(1, ponta))
      p.setZ(i, pz + sin(px * 0.9 + ax) * 0.16)
    }
    seg.setAttribute('color', new T.BufferAttribute(cores, 4))
    const ang = Math.atan2(-(bz - az), bx - ax)
    seg.rotateY(ang)
    seg.translate((ax + bx) * 0.5, 0.012, (az + bz) * 0.5)
    const uv = seg.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.3, p.getZ(i) * 0.3)
    geosCaminho.push(seg)
  }
  const malhaCaminho = new T.Mesh(mergeGeometries(geosCaminho, false), mats.trilha)
  malhaCaminho.receiveShadow = true
  grupo.add(malhaCaminho)

  // Mureta rústica baixa de pedras ao longo da borda norte (z=-5.65) para emoldurar a cena
  const rand = criarRand(808)
  const geosMureta = []
  for (let x = 0.8; x < 103.5; x += 1.55) {
    // Deixa livre os vãos dos abismos (Sala 4 e Sala 6)
    if ((x > 52.8 && x < 59.6) || (x > 88.1 && x < 93.1)) continue
    const yBase = (x >= 26.0 && x <= 30.8) ? 1.85
      : (x >= 59.5 && x <= 62.8) ? 2.40
      : (x >= 93.0 && x <= 95.8) ? 2.40
      : 0
    const h = 0.42 + rand() * 0.24
    const g = new RoundedBoxGeometry(1.38 + rand() * 0.22, h, 0.42 + rand() * 0.1, 1, 0.07)
    g.rotateY((rand() - 0.5) * 0.08)
    g.translate(x, yBase + h * 0.5 - 0.04, -5.58 + (rand() - 0.5) * 0.08)
    geosMureta.push(g)
  }
  const malhaMureta = new T.Mesh(unirGeometrias(geosMureta), mats.pedra)
  malhaMureta.castShadow = malhaMureta.receiveShadow = true
  grupo.add(malhaMureta)

  cena.add(grupo)
  return grupo
}

// Pontes de tábuas e cordas (Sala 4 rampa inclinada + Sala 6 passarela horizontal).
export function criarPontes(cena, mats) {
  function montarPonte(comp, larg, inclinacaoZ = 0) {
    const g = new T.Group()
    const geosTabuas = []
    const geosCordas = []
    const nTabuas = max(8, Math.round(comp / 0.42))
    const passo = comp / nTabuas

    // Duas vigas longitudinais sob as tábuas
    for (const sz of [-1, 1]) {
      const viga = new RoundedBoxGeometry(comp, 0.14, 0.14, 1, 0.03)
      viga.translate(0, -0.09, sz * (larg * 0.42))
      geosTabuas.push(viga)
    }

    // Tábuas transversais ligeiramente irregulares
    for (let i = 0; i < nTabuas; i++) {
      const x = -comp * 0.5 + (i + 0.5) * passo
      const tabua = new RoundedBoxGeometry(passo * 0.84, 0.10, larg * (0.97 + 0.03 * sin(i * 2.1)), 1, 0.025)
      tabua.rotateY(0.018 * sin(i * 1.7))
      tabua.translate(x, 0.02, 0)
      geosTabuas.push(tabua)
    }

    // Postes laterais e corrimãos de corda
    const nPostes = max(3, Math.round(comp / 2.2) + 1)
    for (const sz of [-1, 1]) {
      const z = sz * (larg * 0.48)
      for (let i = 0; i < nPostes; i++) {
        const x = -comp * 0.5 + (i / (nPostes - 1)) * comp
        const poste = new T.CylinderGeometry(0.055, 0.07, 0.82, 7)
        poste.translate(x, 0.40, z)
        geosTabuas.push(poste)
      }
      // Corda superior e intermediária com leve barriga
      for (const hCorda of [0.74, 0.42]) {
        const pts = []
        for (let k = 0; k <= 12; k++) {
          const u = k / 12
          pts.push(new T.Vector3(-comp * 0.5 + u * comp, hCorda - sin(u * PI) * 0.10, z))
        }
        const curva = new T.CatmullRomCurve3(pts)
        geosCordas.push(new T.TubeGeometry(curva, 16, 0.032, 6, false))
      }
    }

    const mTabuas = new T.Mesh(unirGeometrias(geosTabuas), mats.madeira)
    mTabuas.castShadow = mTabuas.receiveShadow = true
    const mCordas = new T.Mesh(unirGeometrias(geosCordas), mats.corda)
    mCordas.castShadow = true
    g.add(mTabuas, mCordas)
    g.rotation.z = inclinacaoZ
    cena.add(g)
    return g
  }

  // Sala 4: rampa inclinada de x=53.0 (y=0) até x=58.7..59.5 (y=2.4)
  const ponteS4 = montarPonte(6.9, 3.3, Math.atan2(2.4, 6.2))
  ponteS4.position.set(56.2, 1.18, 0)
  ponteS4.visible = false

  // Sala 6: passarela horizontal x=88.2..93.0, z=-1.8..0.2
  const ponteS6 = montarPonte(4.85, 1.95, 0)
  ponteS6.position.set(90.6, -0.02, -0.8)
  ponteS6.visible = false

  return { ponteS4, ponteS6 }
}

// Mar ondulante com espuma costeira nas falésias e água cristalina nos 2 canais.
function criarMarEAgua(cena, tempo) {
  // Shader leve de mar turquesa-azul com ondas suaves e espuma nas bordas das ilhas
  const matMar = new T.ShaderMaterial({
    uniforms: {
      segundos: tempo,
      corRaso: { value: new T.Color(0x28b8c8) },
      corFundo: { value: new T.Color(0x11739a) },
      corEspuma: { value: new T.Color(0xeefbff) },
    },
    vertexShader: `
      uniform float segundos;
      varying vec3 vMundo;
      void main() {
        vec3 p = position;
        vec4 m = modelMatrix * vec4(p, 1.0);
        float onda = sin(m.x * 0.28 + segundos * 1.35) * 0.10 + cos(m.z * 0.34 - segundos * 1.1) * 0.08;
        m.y += onda;
        vMundo = m.xyz;
        gl_Position = projectionMatrix * viewMatrix * m;
      }
    `,
    fragmentShader: `
      uniform float segundos;
      uniform vec3 corRaso, corFundo, corEspuma;
      varying vec3 vMundo;
      void main() {
        // Distância aproximada até a faixa das ilhas jogáveis (x=0..104, z=-5.6..5.6)
        float dx = max(0.0, max(-vMundo.x, vMundo.x - 104.0));
        float dz = max(0.0, abs(vMundo.z) - 6.0);
        float dIlha = length(vec2(dx, dz));
        float brisa = sin(vMundo.x * 0.85 + segundos * 1.7) * cos(vMundo.z * 0.9 - segundos * 1.2);
        float raso = 1.0 - smoothstep(1.0, 26.0, dIlha + brisa * 1.4);
        vec3 cor = mix(corFundo, corRaso, raso);
        float ondaEspuma = sin(dIlha * 2.4 - segundos * 2.4 + brisa * 1.5);
        float espuma = (1.0 - smoothstep(0.0, 2.2, dIlha)) * smoothstep(0.15, 0.72, ondaEspuma + 0.45);
        // Cristas curtas e tortas, que somem ao longe: nunca riscas direitas.
        float torto = sin(vMundo.x * 0.31 + segundos * 0.4) * 1.9 + sin(vMundo.x * 0.83 - vMundo.z * 0.27) * 1.1;
        float crista = sin(vMundo.z * 1.15 + torto - segundos * 0.9);
        float pedaco = sin(vMundo.x * 0.57 + sin(vMundo.z * 0.71) * 2.3 + segundos * 0.35);
        float brilho = smoothstep(0.86, 0.99, crista) * smoothstep(0.25, 0.8, pedaco);
        // Por baixo das ilhas e no abismo não há margem: sem espuma.
        espuma *= smoothstep(0.0, 0.35, dIlha);
        cor = mix(cor, corEspuma, clamp(espuma * 0.78 + brilho * 0.4, 0.0, 0.85));
        gl_FragColor = vec4(cor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })

  const mar = new T.Mesh(new T.PlaneGeometry(280, 180, 72, 48), matMar)
  mar.rotation.x = -PI / 2
  mar.position.set(52, -3.15, -10)
  cena.add(mar)

  // Água turquesa translúcida dos canais das Salas 3 e 6 (deixa ver o golfinho e o túnel!)
  const matCanal = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { segundos: tempo },
    vertexShader: `
      uniform float segundos;
      varying vec2 vUv;
      varying vec3 vMundo;
      void main() {
        vUv = uv;
        vec4 m = modelMatrix * vec4(position, 1.0);
        m.y += sin(m.x * 1.8 + segundos * 2.6) * 0.025 + cos(m.z * 2.2 - segundos * 2.0) * 0.02;
        vMundo = m.xyz;
        gl_Position = projectionMatrix * viewMatrix * m;
      }
    `,
    fragmentShader: `
      uniform float segundos;
      varying vec2 vUv;
      varying vec3 vMundo;
      void main() {
        float borda = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float brilho = sin(vMundo.x * 3.1 + segundos * 2.2) * sin(vMundo.z * 3.7 - segundos * 1.8);
        float espuma = (1.0 - smoothstep(0.02, 0.11, borda)) * (0.55 + 0.35 * brilho);
        vec3 cor = mix(vec3(0.11, 0.70, 0.78), vec3(0.92, 0.99, 1.0), clamp(espuma + max(0.0, brilho) * 0.16, 0.0, 0.88));
        gl_FragColor = vec4(cor, 0.44 + espuma * 0.35);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })

  const aguaS3 = new T.Mesh(new T.PlaneGeometry(9.5, 3.6, 20, 8), matCanal)
  aguaS3.rotation.x = -PI / 2
  aguaS3.position.set(40.25, -0.14, 2.6)

  const aguaS6 = new T.Mesh(new T.PlaneGeometry(10.0, 3.2, 20, 8), matCanal)
  aguaS6.rotation.x = -PI / 2
  aguaS6.position.set(90.8, -0.14, 2.8)

  cena.add(aguaS3, aguaS6)
  return { mar, aguaS3, aguaS6 }
}

// Ilhas distantes ao fundo e nuvens pintadas que flutuam suavemente.
function criarFundoENuvens(cena, mats) {
  const rand = criarRand(4040)
  const geoPico = macico(2.2, 'pico')
  const geoLaje = macico(0.9, 'laje')
  const geoCopa = new T.IcosahedronGeometry(1, 1)

  const ilhas = [
    [-18, -32, 9, 14, true], [8, -40, 14, 18, false], [32, -36, 11, 16, true],
    [56, -44, 16, 22, false], [78, -34, 10, 14, true], [102, -40, 15, 19, false],
    [122, -26, 11, 13, true], [126, 14, 9, 10, false], [-20, 16, 8, 9, false],
    [44, -64, 22, 28, true], [88, -66, 24, 30, false],
  ]

  const matIlha = mats.falesia.clone()
  matIlha.color = new T.Color(0xc9ad84)
  matIlha.fog = false
  const matCopaLonge = new T.MeshLambertMaterial({ color: 0x6fb866, fog: false })

  const picos = new T.InstancedMesh(geoPico, matIlha, ilhas.length)
  const lajes = new T.InstancedMesh(geoLaje, matIlha, ilhas.length)
  const copas = new T.InstancedMesh(geoCopa, matCopaLonge, ilhas.length * 3)
  const m4 = new T.Matrix4(), pos = new T.Vector3(), quat = new T.Quaternion(), esc = new T.Vector3()
  const eu = new T.Euler()

  let ci = 0
  ilhas.forEach(([x, zPerto, raio, alto, agudo], i) => {
    const z = zPerto * 1.35, r = raio * 1.15, h = alto * 0.55
    eu.set(0, rand() * PI * 2, 0)
    quat.setFromEuler(eu)
    pos.set(x, -3.2 + h * 0.42, z)
    esc.set(r, h, r * (0.78 + rand() * 0.35))
    m4.compose(pos, quat, esc)
    if (agudo) { picos.setMatrixAt(i, m4); esc.setScalar(0.001); m4.compose(pos, quat, esc); lajes.setMatrixAt(i, m4) }
    else { lajes.setMatrixAt(i, m4); esc.setScalar(0.001); m4.compose(pos, quat, esc); picos.setMatrixAt(i, m4) }

    // Verdinho no topo das ilhas distantes
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + i
      pos.set(x + cos(a) * r * 0.2, -3.2 + h * 0.86, z + sin(a) * r * 0.18)
      esc.set(r * 0.34, r * 0.17, r * 0.32)
      m4.compose(pos, quat, esc)
      copas.setMatrixAt(ci++, m4)
    }
  })
  cena.add(picos, lajes, copas)

  // Nuvens fofas pintadas (1 InstancedMesh)
  const totalNuvens = 16
  const geoNuvem = new T.IcosahedronGeometry(1, 2)
  const matNuvem = new T.MeshLambertMaterial({ color: 0xfffaf0, emissive: 0xffe4be, emissiveIntensity: 0.14 })
  const nuvens = new T.InstancedMesh(geoNuvem, matNuvem, totalNuvens * 3)
  const dadosNuvens = []
  for (let i = 0; i < totalNuvens; i++) {
    dadosNuvens.push({
      x: -20 + i * 10.5 + rand() * 4,
      y: 13 + rand() * 7,
      z: -28 - rand() * 34,
      s: 2.4 + rand() * 2.6,
      vel: 0.25 + rand() * 0.35,
    })
  }
  cena.add(nuvens)

  function atualizarNuvens(t, reduzido) {
    let idx = 0
    quat.identity()
    for (const n of dadosNuvens) {
      const x = reduzido ? n.x : ((n.x + t * n.vel + 35) % 175) - 35
      for (const [ox, oy, oz, sx, sy] of [[0, 0, 0, 1.35, 0.52], [-0.95, -0.15, 0.15, 0.9, 0.42], [0.95, -0.12, -0.1, 0.95, 0.44]]) {
        pos.set(x + ox * n.s, n.y + oy * n.s, n.z + oz * n.s)
        esc.set(sx * n.s, sy * n.s, 0.72 * n.s)
        m4.compose(pos, quat, esc)
        nuvens.setMatrixAt(idx++, m4)
      }
    }
    nuvens.instanceMatrix.needsUpdate = true
  }
  atualizarNuvens(0, true)

  return { atualizarNuvens }
}

// Vegetação nas margens (relva, samambaias, flores, pedrinhas, arbustos e árvores de moldura).
// Nunca nasce em cima de marcas, trancas, paredes, canais ou passagens.
function criarVegetacao(cena, mats, tempo) {
  const rand = criarRand(9191)

  function livreParaDetalhe(x, z) {
    if (x < 0.7 || x > 103.3 || abs(z) > 5.35) return false
    // Evita paredes divisórias, portas, tocas e pontes
    const bloqueiosX = [
      [7.1, 9.9], [25.6, 32.3], [38.3, 42.1], [52.6, 64.3],
      [71.1, 73.1], [83.6, 85.4], [87.8, 96.2], [96.9, 98.9],
    ]
    for (const [a, b] of bloqueiosX) if (x >= a && x <= b) return false
    // Evita canais de água
    if (x >= 35.1 && x <= 45.4 && z >= 0.4 && z <= 4.7) return false
    if (x >= 85.4 && x <= 96.2 && z >= 0.8 && z <= 4.7) return false
    // Evita corredor central do caminho de terra
    if (abs(z) < 1.35) return false
    // Evita distância mínima de todas as marcas e mecanismos
    for (const m of MARCAS_CENARIO) {
      if (hypot(x - m.x, z - m.z) < 1.85) return false
    }
    return true
  }

  // 1. Tufos de erva (geometria cruzada de 3 folhas curvadas com balanço no vento)
  const geoTufo = (() => {
    const geos = []
    // Nove lâminas finas que abrem do centro
    for (let k = 0; k < 9; k++) {
      const alt = 0.24 + 0.13 * ((k * 5) % 9) / 9
      const p = new T.PlaneGeometry(0.05, alt, 1, 3)
      const a = p.attributes.position
      for (let i = 0; i < a.count; i++) {
        const y = a.getY(i) + alt * 0.5, u = y / alt
        a.setXYZ(i, a.getX(i) * (1 - u * 0.88), y, 0.03 + u * u * (0.1 + 0.05 * (k % 3)))
      }
      p.rotateY(k * 2.4)
      geos.push(p)
    }
    const g = unirGeometrias(geos)
    // Luz igual à do chão, para não ficarem escuras de costas para o sol
    const nor = g.attributes.normal
    for (let i = 0; i < nor.count; i++) nor.setXYZ(i, 0, 1, 0)
    for (const q of geos) q.dispose()
    return g
  })()

  const matTufo = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide })
  matTufo.onBeforeCompile = s => {
    s.uniforms.segundos = tempo
    s.vertexShader = luzNatural + s.vertexShader.replace('#include <begin_vertex>', `
      vec2 pt = instanceMatrix[3].xz;
      vec3 transformed = position + vec3(0.06, 0.0, 0.03) * position.y * position.y * lufada(pt);
    `)
    // O verso da lâmina recebe a mesma luz da frente
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>',
      'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
  }

  // 2. Samambaias reutilizadas de src/mapa/arvores.js (`ramagem`)
  const geoSamambaia = ramagem(false, tempo)
  const matSamambaia = geoSamambaia.userData.mat

  // 3. Flores coloridas (corola simples de 5 pétalas)
  const geoFlor = new T.DodecahedronGeometry(0.11, 0)
  const matFlor = new T.MeshLambertMaterial({ color: 0xffffff })

  // 4. Pedrinhas soltas reutilizando `macico` de geologia.js
  const geoPedrinha = macico(3.1, 'cascalho')

  // 5. Arbustos arredondados nas margens
  const geoArbusto = new T.IcosahedronGeometry(0.42, 1)
  const matArbusto = new T.MeshLambertMaterial({ color: 0xffffff })

  const tufosPos = [], samPos = [], florPos = [], pedraPos = [], arbustoPos = []
  for (let i = 0; i < 1500; i++) {
    const x = 0.9 + rand() * 102.2
    // Concentra detalhes nas margens (z próximo de -5..-2.2 e +2.2..+5.1)
    const lado = rand() < 0.5 ? -1 : 1
    const z = lado * (1.7 + rand() * 3.5)
    if (!livreParaDetalhe(x, z)) continue
    tufosPos.push([x, 0, z, 0.75 + rand() * 0.65, rand() * PI])
    if (i > 640) continue
    if (abs(z) > 3.1 && rand() < 0.34) samPos.push([x + (rand() - 0.5) * 0.3, 0, z, 0.45 + rand() * 0.45, rand() * PI * 2])
    if (abs(z) > 2.4 && rand() < 0.28) florPos.push([x + (rand() - 0.5) * 0.4, 0.14 + rand() * 0.08, z + (rand() - 0.5) * 0.4, 0.8 + rand() * 0.5])
    if (abs(z) > 2.8 && rand() < 0.32) pedraPos.push([x, 0.06, z, 0.16 + rand() * 0.24, rand() * PI * 2])
    if (abs(z) > 4.2 && rand() < 0.24) arbustoPos.push([x, 0.24, z, 0.7 + rand() * 0.65, rand() * PI * 2])
  }

  const m4 = new T.Matrix4(), pos = new T.Vector3(), quat = new T.Quaternion(), esc = new T.Vector3(), eu = new T.Euler()
  const cor = new T.Color()

  function instanciar(geo, mat, lista, configurarCor, sombra = false) {
    if (!lista.length) return null
    const mesh = new T.InstancedMesh(geo, mat, lista.length)
    mesh.castShadow = sombra
    mesh.receiveShadow = true
    lista.forEach((item, i) => {
      const [x, y, z, s, rot = 0] = item
      pos.set(x, y, z)
      eu.set(0, rot, 0)
      quat.setFromEuler(eu)
      esc.set(s, s * (0.85 + 0.3 * ((i * 37) % 10) / 10), s)
      m4.compose(pos, quat, esc)
      mesh.setMatrixAt(i, m4)
      if (configurarCor) {
        configurarCor(cor, x, i)
        mesh.setColorAt(i, cor)
      }
    })
    cena.add(mesh)
    return mesh
  }

  // Tons variados por sala para a vegetação acompanhar o clima de cada etapa
  const tonsRelvaSala = [0x6ab84d, 0x82b846, 0x4db87e, 0x9bc448, 0xc79b3e, 0x72be52]
  const coresFlores = [0xffd15c, 0xff7b54, 0x7ce3ff, 0xfff5d6, 0xf28dc7]

  instanciar(geoTufo, matTufo, tufosPos, (c, x) => {
    const idx = min(5, max(0, Math.floor(x / 16.5)))
    c.setHex(tonsRelvaSala[idx])
  })
  instanciar(geoSamambaia, matSamambaia, samPos, (c, x, i) => {
    const idx = min(5, max(0, Math.floor(x / 16.5)))
    c.setHex(tonsRelvaSala[idx]).multiplyScalar(i % 2 ? 0.92 : 1.08)
  })
  instanciar(geoFlor, matFlor, florPos, (c, _x, i) => c.setHex(coresFlores[i % coresFlores.length]))
  instanciar(geoPedrinha, mats.pedra, pedraPos, (c, _x, i) => c.setHex(i % 2 ? 0xcab693 : 0xa99b82), true)
  instanciar(geoArbusto, matArbusto, arbustoPos, (c, x, i) => {
    const idx = min(5, max(0, Math.floor(x / 16.5)))
    c.setHex(tonsRelvaSala[idx]).multiplyScalar(i % 2 ? 0.78 : 0.92)
  }, true)

  // Árvores pintadas de moldura atrás da mureta norte (z = -6.1..-6.8, nunca tapam a câmara!)
  const arvoresPos = [
    [3.5, 0, -6.3, 1.15, 0x56a844],
    [13.5, 0, -6.4, 1.05, 0x6ab444],
    [22.5, 0, -6.3, 1.20, 0x82b43c],
    [34.5, 0, -6.4, 1.00, 0x3fa878],
    [47.0, 0, -6.3, 1.18, 0x4ca86a],
    [66.5, 0, -6.3, 1.22, 0xd88836],
    [77.5, 0, -6.4, 1.10, 0xe09a3a],
    [82.5, 0, -6.3, 1.05, 0x62af4c],
    [101.8, 0, -6.3, 1.28, 0x5cb858],
    [104.2, 0, -3.6, 1.05, 0xe8a43c],
    [104.2, 0, 3.6, 1.05, 0x5cb858],
  ]
  const geoTronco = new T.CylinderGeometry(0.16, 0.28, 2.6, 8)
  geoTronco.translate(0, 1.3, 0)
  const geoCopaArv = new T.IcosahedronGeometry(1.15, 1)
  const troncos = new T.InstancedMesh(geoTronco, mats.casca, arvoresPos.length)
  const copasArv = new T.InstancedMesh(geoCopaArv, matArbusto, arvoresPos.length * 3)
  troncos.castShadow = copasArv.castShadow = true
  troncos.receiveShadow = copasArv.receiveShadow = true

  let ci = 0
  arvoresPos.forEach(([x, y, z, s, hex], i) => {
    pos.set(x, y - 0.1, z)
    eu.set(0, i * 1.3, 0)
    quat.setFromEuler(eu)
    esc.setScalar(s)
    m4.compose(pos, quat, esc)
    troncos.setMatrixAt(i, m4)

    for (const [ox, oy, oz, cs] of [[0, 2.9, 0, 1.0], [-0.75, 2.45, 0.35, 0.72], [0.72, 2.55, -0.25, 0.76]]) {
      pos.set(x + ox * s, y + oy * s, z + oz * s)
      esc.set(cs * s * 1.15, cs * s * 0.85, cs * s)
      m4.compose(pos, quat, esc)
      copasArv.setMatrixAt(ci, m4)
      cor.setHex(hex).multiplyScalar(0.92 + (ci % 3) * 0.08)
      copasArv.setColorAt(ci, cor)
      ci++
    }
  })
  cena.add(troncos, copasArv)
}

export function criarTerreno(cena, mats, tempo) {
  const ilhas = criarSecoesTerreno(cena, mats)
  const pontes = criarPontes(cena, mats)
  const aguas = criarMarEAgua(cena, tempo)
  const fundo = criarFundoENuvens(cena, mats)
  criarVegetacao(cena, mats, tempo)
  return { ilhas, pontes, aguas, fundo }
}
