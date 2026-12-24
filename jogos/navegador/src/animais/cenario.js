// Orquestração visual do cenário de `animais.html` no estilo pintado do "Mar de Âmbar":
// reaproveita materiais pintados (`src/visual/materiais.js`), tons por sala (`paletas.js`),
// terreno em ilhas (`cenarioTerreno.js`), ruínas/mecanismos (`cenarioEstruturas.js`),
// marcas pintadas no chão, transparência em grupo das paredes e festa final.

import * as T from 'three'
import { carregarMateriais, revestir } from '../visual/materiais.js'
import { MARCAS_CENARIO } from './fase.js'
import { criarTerreno } from './cenarioTerreno.js'
import { criarEstruturas } from './cenarioEstruturas.js'

const { sin, cos, min, max, exp, PI } = Math

// Tom próprio suave para cada sala (céu, névoa e sol quente) para a travessia variar no caminho.
const TONS_SALAS = Object.freeze([
  { ceu: new T.Color(0x78cae8), nevoa: new T.Color(0xa6def2), sol: new T.Color(0xfff0cc) }, // 1. Toca: manhã fresca
  { ceu: new T.Color(0x72c2e6), nevoa: new T.Color(0xb8dff0), sol: new T.Color(0xffe7b8) }, // 2. Pedra: sol dourado
  { ceu: new T.Color(0x5ec6ea), nevoa: new T.Color(0x9be9f2), sol: new T.Color(0xfff4d6) }, // 3. Canal: turquesa brilhante
  { ceu: new T.Color(0x68bcf0), nevoa: new T.Color(0xc5e8fa), sol: new T.Color(0xfff2c9) }, // 4. Penhasco: céu aberto
  { ceu: new T.Color(0x7eb8e2), nevoa: new T.Color(0xe6d6c2), sol: new T.Color(0xffdfa8) }, // 5. Juntos: entardecer âmbar
  { ceu: new T.Color(0x70c4eb), nevoa: new T.Color(0xd2eadf), sol: new T.Color(0xffe9b5) }, // 6. Tudo: dourado festivo
])

function criarTexturaPintada(corBase, corMancha, passo = 26) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = corBase
  g.fillRect(0, 0, 256, 256)
  let s = 1337
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 0xffffffff }
  g.fillStyle = corMancha
  for (let i = 0; i < 95; i++) {
    g.globalAlpha = 0.08 + rnd() * 0.12
    g.beginPath()
    g.ellipse(rnd() * 256, rnd() * 256, passo * (0.4 + rnd()), passo * (0.25 + rnd() * 0.6), rnd() * PI, 0, PI * 2)
    g.fill()
  }
  const tex = new T.CanvasTexture(c)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function criarTexturaMarca(tipo) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  g.clearRect(0, 0, 128, 128)

  g.fillStyle = 'rgba(246, 236, 210, 0.90)'
  g.beginPath(); g.arc(64, 64, 54, 0, PI * 2); g.fill()
  g.strokeStyle = tipo === 'estrela' ? '#e08a2e' : '#23414a'
  g.lineWidth = 6
  g.stroke()

  g.fillStyle = tipo === 'golfinho' ? '#1a8ca3' : tipo === 'estrela' ? '#e08a2e' : '#23414a'
  g.strokeStyle = g.fillStyle
  g.lineCap = 'round'; g.lineJoin = 'round'

  if (tipo === 'pata') {
    g.beginPath(); g.ellipse(64, 74, 20, 16, 0, 0, PI * 2); g.fill()
    for (const [x, y] of [[38, 52], [54, 42], [74, 42], [90, 52]]) {
      g.beginPath(); g.arc(x, y, 8, 0, PI * 2); g.fill()
    }
  } else if (tipo === 'urso') {
    g.beginPath(); g.ellipse(64, 78, 25, 18, 0, 0, PI * 2); g.fill()
    for (const [x, y] of [[34, 52], [49, 40], [64, 36], [79, 40], [94, 52]]) {
      g.beginPath(); g.arc(x, y, 8.5, 0, PI * 2); g.fill()
    }
  } else if (tipo === 'golfinho') {
    g.lineWidth = 8
    g.beginPath()
    g.moveTo(28, 80); g.quadraticCurveTo(56, 30, 92, 46); g.quadraticCurveTo(68, 58, 72, 82)
    g.closePath(); g.fill()
    g.beginPath(); g.moveTo(26, 92); g.quadraticCurveTo(64, 78, 102, 92); g.stroke()
  } else if (tipo === 'falcao') {
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(22, 68); g.quadraticCurveTo(44, 32, 64, 56); g.quadraticCurveTo(84, 32, 106, 68)
    g.stroke()
    g.beginPath()
    g.moveTo(32, 84); g.quadraticCurveTo(48, 58, 64, 74); g.quadraticCurveTo(80, 58, 96, 84)
    g.stroke()
  } else if (tipo === 'alavanca') {
    g.lineWidth = 8
    g.beginPath(); g.moveTo(64, 88); g.lineTo(82, 42); g.stroke()
    g.beginPath(); g.arc(84, 38, 11, 0, PI * 2); g.fill()
    g.fillRect(38, 86, 52, 12)
  } else {
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 36 : 16
      const a = -PI / 2 + (i * PI) / 5
      const x = 64 + cos(a) * r, y = 64 + sin(a) * r
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y)
    }
    g.closePath(); g.fill()
  }

  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function criarTexturaVela() {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#f7edd5'
  g.fillRect(0, 0, 256, 256)
  // Listras de barco do Mar de Âmbar (âmbar + azul petróleo)
  g.fillStyle = '#d97828'
  g.fillRect(0, 28, 256, 28)
  g.fillRect(0, 200, 256, 24)
  g.strokeStyle = '#23414a'
  g.lineWidth = 7
  g.beginPath()
  g.moveTo(56, 146); g.quadraticCurveTo(100, 96, 128, 130); g.quadraticCurveTo(156, 96, 200, 146)
  g.stroke()
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

async function montarMateriais(renderer, tempo) {
  let mapas = null
  try {
    mapas = await carregarMateriais(renderer)
  } catch (erro) {
    console.warn('Materiais do mapa não carregaram; usando pintura local.', erro)
  }

  const fbRelva = criarTexturaPintada('#64b04e', '#4b8f39', 24)
  const fbPedra = criarTexturaPintada('#d9bf8e', '#b99b68', 28)
  const fbTerra = criarTexturaPintada('#b98d59', '#946a3c', 20)

  const relva = new T.MeshStandardMaterial(mapas ? {
    map: mapas.relva0.value, normalMap: mapas.relva1.value, roughnessMap: mapas.relva2.value,
    color: 0xaad97a, roughness: 0.9, normalScale: new T.Vector2(0.45, 0.45),
  } : { map: fbRelva, roughness: 0.88 })

  const trilha = new T.MeshStandardMaterial(mapas ? {
    map: mapas.trilha0.value, normalMap: mapas.trilha1.value, roughnessMap: mapas.trilha2.value,
    color: 0xd9c3a0, roughness: 0.92, normalScale: new T.Vector2(0.4, 0.4),
  } : { map: fbTerra, roughness: 0.9 })
  Object.assign(trilha, { vertexColors: true, transparent: true, depthWrite: false })

  const falesia = new T.MeshStandardMaterial({ color: 0xc2b69d, roughness: 0.86 })
  const pedra = new T.MeshStandardMaterial({ color: 0xdcc496, roughness: 0.80 })
  const pedraRuina = new T.MeshStandardMaterial({ color: 0xd2bc92, roughness: 0.82 })
  const madeira = new T.MeshStandardMaterial({ color: 0xac6f3d, roughness: 0.74 })
  const casca = new T.MeshStandardMaterial(mapas ? {
    map: mapas.casca0.value, normalMap: mapas.casca1.value, roughnessMap: mapas.casca2.value,
    color: 0xb98a62, roughness: 0.9, normalScale: new T.Vector2(0.6, 0.6),
  } : { color: 0x6f4b2f, roughness: 0.9 })

  if (mapas) {
    revestir(falesia, 'rocha', mapas, tempo)
    revestir(pedra, 'gruta', mapas, tempo)
    revestir(pedraRuina, 'rocha', mapas, tempo)
    revestir(madeira, 'bloco', mapas, tempo)
  } else {
    pedra.map = fbPedra
    pedraRuina.map = fbPedra
  }

  return {
    mapas,
    relva,
    trilha,
    falesia,
    pedra,
    pedraRuina,
    muroRachado: new T.MeshStandardMaterial({ color: 0xc07446, roughness: 0.86, map: mapas?.fenda0?.value ?? fbPedra }),
    madeira,
    casca,
    corda: new T.MeshStandardMaterial({ color: 0xd6b57c, roughness: 0.88 }),
    ferro: new T.MeshStandardMaterial({ color: 0x425360, roughness: 0.46, metalness: 0.42 }),
    ouro: new T.MeshStandardMaterial({ color: 0xefb43d, roughness: 0.30, metalness: 0.55 }),
    terra: new T.MeshStandardMaterial({ color: 0x7e4d2d, roughness: 0.95, map: mapas?.trilha0?.value ?? fbTerra }),
    musgo: new T.MeshStandardMaterial({ color: 0x52923c, roughness: 0.92 }),
    vela: new T.MeshStandardMaterial({ map: criarTexturaVela(), roughness: 0.72, side: T.DoubleSide }),
  }
}

export async function criarCenario(cena, renderer, sol) {
  const tempo = { value: 0 }
  const mats = await montarMateriais(renderer, tempo)
  const paredes = []

  const terreno = criarTerreno(cena, mats, tempo)
  const est = criarEstruturas(cena, paredes, mats, tempo)

  // Medalhões pintados no chão (pistas visuais limpas, sempre acima do chão)
  const texMarcas = {}
  const geoMarca = new T.PlaneGeometry(1.38, 1.38)
  geoMarca.rotateX(-PI / 2)
  for (const m of MARCAS_CENARIO) {
    texMarcas[m.tipo] ??= criarTexturaMarca(m.tipo)
    const mat = new T.MeshBasicMaterial({ map: texMarcas[m.tipo], transparent: true, depthWrite: false })
    const placa = new T.Mesh(geoMarca, mat)
    placa.position.set(m.x, m.y + 0.015, m.z)
    if (m.tipo === 'estrela') placa.scale.setScalar(2.45)
    cena.add(placa)
  }

  // Confetes e bolhas douradas/turquesas da pequena festa final (1 InstancedMesh pré-alocado)
  const TOTAL_FESTA = 42
  const festaGeo = new T.SphereGeometry(0.11, 8, 6)
  const festaMat = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe08a2e, emissiveIntensity: 0.35, roughness: 0.28 })
  const festaMesh = new T.InstancedMesh(festaGeo, festaMat, TOTAL_FESTA)
  festaMesh.visible = false
  festaMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const corF = new T.Color()
  for (let i = 0; i < TOTAL_FESTA; i++) {
    corF.setHex([0xffd25a, 0x56e4e0, 0xff8254, 0xf8f1d4][i % 4])
    festaMesh.setColorAt(i, corF)
  }
  cena.add(festaMesh)

  const festaM4 = new T.Matrix4(), festaPos = new T.Vector3(), festaQuat = new T.Quaternion(), festaEsc = new T.Vector3()
  const raio = new T.Ray(), caixaTemp = new T.Box3(), batida = new T.Vector3(), corpoVisto = new T.Vector3()

  function atualizarParedes(dt, dupla, camera) {
    const k = 1 - exp(-9 * dt)
    for (const p of paredes) {
      if (!p.grupo.visible) continue
      const caixa = p.caixaFixa ?? caixaTemp.setFromObject(p.grupo)
      let tapa = false
      for (const b of dupla.bonecos) {
        for (const h of [0.15, b.altura]) {
          corpoVisto.set(b.x, b.y + h, b.z)
          raio.origin.copy(camera.position)
          raio.direction.copy(corpoVisto).sub(camera.position).normalize()
          if (raio.intersectBox(caixa, batida) &&
              batida.distanceTo(camera.position) < corpoVisto.distanceTo(camera.position)) {
            tapa = true
          }
        }
      }
      p.opacidade += ((tapa ? 0.20 : 1) - p.opacidade) * k
      const vazada = p.opacidade < 0.985
      for (const mat of p.materiais) {
        mat.opacity = p.opacidade
        if (mat.transparent !== vazada) {
          mat.transparent = vazada
          mat.depthWrite = !vazada
          mat.needsUpdate = true
        }
      }
    }
  }

  return {
    atualizar(dt, fase, dupla, camera, reduzido) {
      const m = fase.mecanismos
      const t = fase.tempo
      tempo.value = reduzido ? 0 : t

      // Atualiza posição do herói para sombra de contato do shader `revestir`
      if (mats.mapas?.pes) {
        const a = dupla.bonecoAtivo
        mats.mapas.pes.value.set(a.x, a.y, a.z)
      }

      // Tom suave de céu/névoa/sol de acordo com a sala atual
      const tom = TONS_SALAS[fase.salaAtual] ?? TONS_SALAS[0]
      const kCor = min(1, 2.2 * dt)
      cena.background.lerp(tom.ceu, kCor)
      if (cena.fog) cena.fog.color.lerp(tom.nevoa, kCor)
      sol.color.lerp(tom.sol, kCor)

      // Portas, pedras, pontes, velas, manivela e correntes de ar
      est.portaS1.position.y += ((m.portaS1 ? -1.45 : 1.4) - est.portaS1.position.y) * min(1, 7 * dt)
      est.terraS1.monte.scale.y = m.portaS1 ? 0.28 : 1
      est.terraS1.pino.position.y = m.portaS1 ? 0.14 : 0.32

      est.pedraS2.position.set(m.pedraS2.x, 0.475, m.pedraS2.z)
      est.gradeS3.position.y += ((m.gradeS3 ? -1.6 : 1.45) - est.gradeS3.position.y) * min(1, 7 * dt)
      est.trancaS3.roda.rotation.y = m.gradeS3 ? t * 2.8 : t * 0.55
      est.trancaS3.boia.position.y = 1.22 + (reduzido ? 0 : sin(t * 2.4) * 0.05)

      terreno.pontes.ponteS4.visible = m.ponteS4
      est.velaS4.giro.rotation.y = m.ponteS4 ? (reduzido ? 0.25 : sin(t * 6) * 0.32) : (reduzido ? 0 : sin(t * 1.4) * 0.08)
      if (m.ponteS4 && !reduzido) est.velaS4.roldana.rotation.z += dt * 2.4
      est.correnteS4.atualizar(t, true, reduzido)

      est.portaoS5.position.y = 1.6 + m.portaoS5Aberto * 2.9
      est.trancaS5.monte.scale.y = m.portaoS5Travado ? 0.28 : 1
      est.trancaS5.pino.position.y = m.portaoS5Travado ? 0.14 : 0.32

      est.muroS6.visible = !m.muroS6Quebrado
      // Manivela gira de verdade enquanto o menino segura!
      if (m.correnteS6Ativa && !reduzido) est.manivelaS6.roda.rotation.z -= dt * 4.5
      est.correnteS6.atualizar(t, m.correnteS6Ativa, reduzido)
      est.comportaS6.position.y += ((m.comportaS6Aberta ? 0.6 : -1.4) - est.comportaS6.position.y) * min(1, 6 * dt)
      terreno.pontes.ponteS6.visible = m.ponteS6
      est.velaS6.giro.rotation.y = m.comportaS6Aberta ? (reduzido ? 0.25 : sin(t * 6) * 0.32) : (reduzido ? 0 : sin(t * 1.4) * 0.08)
      if (m.comportaS6Aberta && !reduzido) est.velaS6.roldana.rotation.z += dt * 2.4
      est.trancaAguaS6.roda.rotation.y = m.ponteS6 ? t * 2.8 : t * 0.55
      est.trancaAguaS6.boia.position.y = 1.22 + (reduzido ? 0 : sin(t * 2.4 + 1) * 0.05)

      est.tampaTocaS6.position.y = 0.45 + m.portaoS6Aberto * 1.15
      est.portaoS6.position.y = 1.6 + (m.portaoS6Travado ? 2.9 : 0)
      est.trancaS6.monte.scale.y = m.portaoS6Travado ? 0.28 : 1
      est.trancaS6.pino.position.y = m.portaoS6Travado ? 0.14 : 0.32

      terreno.fundo.atualizarNuvens(t, reduzido)
      atualizarParedes(dt, dupla, camera)

      // Pequena festa na estrela final
      festaMesh.visible = fase.concluida
      if (fase.concluida) {
        const tf = reduzido ? 0.8 : fase.festaTempo
        for (let i = 0; i < TOTAL_FESTA; i++) {
          const ang = (i / TOTAL_FESTA) * PI * 2 + tf * (0.9 + (i % 4) * 0.22)
          const r = 1.1 + (i % 5) * 0.42
          const y = 0.45 + ((tf * 1.65 + i * 0.27) % 3.4)
          festaPos.set(101.6 + cos(ang) * r, y, sin(ang) * r)
          festaEsc.setScalar(0.72 + 0.32 * sin(tf * 5 + i))
          festaM4.compose(festaPos, festaQuat, festaEsc)
          festaMesh.setMatrixAt(i, festaM4)
        }
        festaMesh.instanceMatrix.needsUpdate = true
      }
    },
  }
}
