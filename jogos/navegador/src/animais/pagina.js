// Cena 3D, iluminação pintada, câmara 1P/2P, controles (teclado + 2 gamepads),
// áudio e interface da primeira fase "Dois amigos, cinco formas" (animais.html).
// Em desenvolvimento expõe `window.jogo = { quadro, fase, dupla }`.

import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { FORMAS } from './formas.js'
import { FaseAnimais, SALAS, MARCAS_CENARIO } from './fase.js'
import { criarCorpos } from './corpos.js'
import { criarAudio } from '../sistemas/audio.js'

const { sin, cos, min, max, exp, hypot, PI } = Math

const tela = document.getElementById('tela')
const renderer = new T.WebGLRenderer({ antialias: true, canvas: tela, powerPreference: 'high-performance' })
renderer.setPixelRatio(min(devicePixelRatio, 1.5))
renderer.toneMapping = T.NeutralToneMapping
renderer.toneMappingExposure = 1.05
renderer.outputColorSpace = T.SRGBColorSpace
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap

// ---------- Cena ao ar livre: estilo pintado, sol quente e sombras azuladas
const cena = new T.Scene()
cena.background = new T.Color(0x7ccae8)
cena.fog = new T.Fog(0x9ed8ee, 34, 98)

const camera = new T.PerspectiveCamera(46, 1, 0.1, 180)
const pm = new T.PMREMGenerator(renderer)
cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
cena.environmentIntensity = 0.28

// Sombra azulada vinda do céu + luz quente do sol
const luzCeu = new T.HemisphereLight(0xd9f4ff, 0x3b6f8c, 0.95)
cena.add(luzCeu)

const sol = new T.DirectionalLight(0xfff0ce, 2.55)
sol.castShadow = true
sol.shadow.mapSize.set(2048, 2048)
Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 18, bottom: -18, near: 2, far: 85 })
sol.shadow.bias = -0.0004
sol.shadow.normalBias = 0.02
cena.add(sol, sol.target)

// ---------- Materiais pintados compartilhados (poucas chamadas de desenho)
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

  // Medalhão de pedra clara
  g.fillStyle = 'rgba(246, 236, 210, 0.88)'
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

const texRelva = criarTexturaPintada('#62ac4d', '#498c38', 22)
texRelva.repeat.set(16, 4)
const texPedra = criarTexturaPintada('#d8be8e', '#b99b68', 28)
texPedra.repeat.set(4, 2)

const mats = {
  relva: new T.MeshStandardMaterial({ map: texRelva, roughness: 0.85 }),
  pedra: new T.MeshStandardMaterial({ map: texPedra, roughness: 0.78 }),
  pedraEscura: new T.MeshStandardMaterial({ color: 0x8f7d64, roughness: 0.82 }),
  muroRachado: new T.MeshStandardMaterial({ color: 0xb8774b, roughness: 0.86 }),
  madeira: new T.MeshStandardMaterial({ color: 0xa4693a, roughness: 0.72 }),
  portao: new T.MeshStandardMaterial({ color: 0x4b5c69, roughness: 0.52, metalness: 0.35 }),
  ouro: new T.MeshStandardMaterial({ color: 0xebb03c, roughness: 0.35, metalness: 0.45 }),
  terra: new T.MeshStandardMaterial({ color: 0x875432, roughness: 0.92 }),
  vela: new T.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.65, side: T.DoubleSide }),
  agua: new T.MeshStandardMaterial({
    color: 0x20aec2,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  }),
  marFundo: new T.MeshStandardMaterial({ color: 0x168ea3, roughness: 0.28 }),
  corrente: new T.MeshBasicMaterial({
    color: 0xe6fbff,
    transparent: true,
    opacity: 0.42,
    side: T.DoubleSide,
    depthWrite: false,
  }),
}

// Paredes e portas altas: cada uma com o seu material, para sumir quando tapa um dos amigos.
const paredes = []
function criarBloco(w, h, d, mat, x, y, z, sombra = true) {
  const alta = h >= 2.8 && y > 1
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), alta ? mat.clone() : mat)
  if (alta) paredes.push(m)
  m.position.set(x, y, z)
  m.castShadow = sombra
  m.receiveShadow = true
  cena.add(m)
  return m
}

// ---------- Construção das 6 salas ao ar livre
const marGeral = new T.Mesh(new T.PlaneGeometry(240, 140), mats.marFundo)
marGeral.rotation.x = -PI / 2
marGeral.position.set(52, -3.2, 0)
cena.add(marGeral)

// Terrenos base de cada seção seca (evitando cobrir os canais e abismos)
criarBloco(26.0, 2.0, 11.2, mats.relva, 13.0, -1.0, 0, false)   // Salas 1 e 2 oeste
criarBloco(4.6, 3.85, 11.2, mats.pedra, 28.3, -0.075, 0)        // Platô Sala 2 (topo y=1.85)
// Rampa de descida Sala 2 -> Sala 3
const rampaS2 = criarBloco(2.3, 0.3, 11.2, mats.pedra, 31.3, 0.85, 0, false)
rampaS2.rotation.z = -0.92
criarBloco(4.0, 2.0, 11.2, mats.relva, 33.8, -1.0, 0, false)    // Entrada Sala 3
criarBloco(9.6, 2.0, 6.4, mats.relva, 40.3, -1.0, -2.4, false)  // Lado norte Sala 3 (seco)
criarBloco(9.6, 2.0, 1.2, mats.relva, 40.3, -1.0, 5.0, false)   // Borda sul Sala 3
criarBloco(8.0, 2.0, 11.2, mats.relva, 49.0, -1.0, 0, false)    // Saída Sala 3 + entrada Sala 4
criarBloco(3.1, 4.4, 11.2, mats.pedra, 61.05, 0.2, 0)           // Penhasco alto Sala 4 (topo y=2.4)
const rampaS4 = criarBloco(2.8, 0.3, 11.2, mats.pedra, 63.3, 1.15, 0, false)
rampaS4.rotation.z = -1.04
criarBloco(24.2, 2.0, 11.2, mats.relva, 76.1, -1.0, 0, false)   // Sala 5 + entrada Sala 6 (até x=88.2)
criarBloco(5.0, 2.0, 1.0, mats.relva, 90.7, -1.0, 4.9, false)   // Borda sul Sala 6
criarBloco(11.0, 2.0, 11.2, mats.relva, 98.5, -1.0, 0, false)   // Leste Sala 6 + terraço final
criarBloco(2.8, 4.4, 3.2, mats.pedra, 94.4, 0.2, -3.6)          // Balcão alto do falcão Sala 6 (y=2.4)

// Muretas baixas decorativas no fundo (norte z=-5.6) para dar leitura clara ao ar livre
criarBloco(104, 0.8, 0.45, mats.pedraEscura, 52, 0.4, -5.65)

// Canais de água turquesa translúcida (Salas 3 e 6)
criarBloco(9.5, 0.2, 3.6, mats.pedraEscura, 40.25, -2.2, 2.6, false)
const aguaS3 = criarBloco(9.5, 0.14, 3.6, mats.agua, 40.25, -0.15, 2.6, false)
criarBloco(10.0, 0.2, 3.2, mats.pedraEscura, 90.8, -2.2, 2.8, false)
const aguaS6 = criarBloco(10.0, 0.14, 3.2, mats.agua, 90.8, -0.15, 2.8, false)

// Paredes divisórias e portas dinâmicas
// Sala 1 (Toca)
criarBloco(2.0, 5.2, 3.5, mats.pedra, 8.5, 2.6, -3.75)
criarBloco(2.0, 5.2, 1.4, mats.pedra, 8.5, 2.6, 1.1)
criarBloco(2.0, 5.2, 1.9, mats.pedra, 8.5, 2.6, 4.55)
criarBloco(2.0, 4.35, 1.8, mats.pedra, 8.5, 3.025, 2.7) // Teto da toca (h=0.85 livre embaixo)
const portaS1 = criarBloco(0.6, 2.8, 2.4, mats.madeira, 8.5, 1.4, -0.8)
const terraS1 = new T.Mesh(new T.CylinderGeometry(0.85, 1.05, 0.32, 14), mats.terra)
terraS1.position.set(11.8, 0.16, 2.7); terraS1.receiveShadow = true; cena.add(terraS1)

// Sala 2 (Pedra)
const pedraS2 = criarBloco(1.7, 0.95, 1.7, mats.pedraEscura, 21.0, 0.475, 0)

// Sala 3 (Canal)
criarBloco(2.8, 5.2, 1.9, mats.pedra, 40.2, 2.6, -4.55)
criarBloco(2.8, 5.2, 2.0, mats.pedra, 40.2, 2.6, 0.0)
criarBloco(2.8, 5.2, 1.3, mats.pedra, 40.2, 2.6, 4.85)
criarBloco(2.8, 5.8, 3.2, mats.pedra, 40.2, 2.3, 2.6) // Desce até y=-0.60 sobre o túnel submerso
const gradeS3 = criarBloco(0.5, 2.9, 2.6, mats.portao, 40.2, 1.45, -2.3)
const trancaS3 = new T.Mesh(new T.TorusGeometry(0.36, 0.08, 8, 18), mats.ouro)
trancaS3.position.set(42.4, -1.35, 2.6); cena.add(trancaS3)

// Sala 4 (Penhasco + Ponte + Vela)
const ponteS4 = criarBloco(6.95, 0.24, 3.4, mats.madeira, 56.25, 1.2, 0)
ponteS4.rotation.z = Math.atan2(2.4, 6.5)
ponteS4.visible = false
const mastroS4 = criarBloco(0.16, 1.9, 0.16, mats.madeira, 60.8, 3.35, 0)
const velaS4 = new T.Mesh(new T.BoxGeometry(0.08, 1.15, 0.95), mats.vela)
velaS4.position.set(60.8, 3.65, 0); cena.add(velaS4)

// Sala 5 (Portão pesado + tranca)
criarBloco(1.2, 5.2, 3.7, mats.pedra, 72.1, 2.6, -3.65)
criarBloco(1.2, 5.2, 3.7, mats.pedra, 72.1, 2.6, 3.65)
const portaoS5 = criarBloco(0.55, 3.2, 3.6, mats.portao, 72.1, 1.6, 0)
const trancaS5 = new T.Mesh(new T.CylinderGeometry(0.85, 1.05, 0.32, 14), mats.terra)
trancaS5.position.set(74.8, 0.16, 1.5); trancaS5.receiveShadow = true; cena.add(trancaS5)

// Sala 6 (Tudo)
criarBloco(1.0, 5.2, 2.0, mats.pedra, 84.5, 2.6, -4.5)
criarBloco(1.0, 5.2, 5.7, mats.pedra, 84.5, 2.6, 2.65)
const muroS6 = criarBloco(0.95, 3.2, 3.3, mats.muroRachado, 84.5, 1.6, -1.85)
const alavancaBase = criarBloco(0.55, 0.75, 0.55, mats.pedraEscura, 86.2, 0.375, -2.0)
const alavancaHaste = criarBloco(0.12, 0.85, 0.12, mats.ouro, 86.2, 0.95, -2.0)
criarBloco(2.8, 5.2, 1.0, mats.pedra, 91.0, 2.6, 0.7)
criarBloco(2.8, 5.2, 1.1, mats.pedra, 91.0, 2.6, 4.95)
criarBloco(2.8, 5.8, 3.2, mats.pedra, 91.0, 2.3, 2.8) // Teto túnel submerso Sala 6
const comportaS6 = criarBloco(0.4, 1.8, 3.1, mats.portao, 91.0, -1.4, 2.8)
const ponteS6 = criarBloco(4.8, 0.22, 2.0, mats.madeira, 90.6, -0.11, -0.8)
ponteS6.visible = false
criarBloco(0.16, 1.9, 0.16, mats.madeira, 94.4, 3.35, -3.4)
const velaS6 = new T.Mesh(new T.BoxGeometry(0.08, 1.15, 0.95), mats.vela)
velaS6.position.set(94.4, 3.65, -3.4); cena.add(velaS6)
const trancaAguaS6 = new T.Mesh(new T.TorusGeometry(0.36, 0.08, 8, 18), mats.ouro)
trancaAguaS6.position.set(93.4, -1.35, 2.8); cena.add(trancaAguaS6)

criarBloco(1.2, 5.2, 2.3, mats.pedra, 97.9, 2.6, -4.35)
criarBloco(1.2, 5.2, 0.8, mats.pedra, 97.9, 2.6, -1.0)
criarBloco(1.2, 5.2, 3.3, mats.pedra, 97.9, 2.6, 3.85)
criarBloco(1.2, 4.35, 1.8, mats.pedra, 97.9, 3.025, -2.3) // Teto toca final
const tampaTocaS6 = criarBloco(0.45, 0.9, 1.8, mats.portao, 97.9, 0.45, -2.3)
const portaoS6 = criarBloco(0.55, 3.2, 2.8, mats.portao, 97.9, 1.6, 0.8)
const trancaS6 = new T.Mesh(new T.CylinderGeometry(0.85, 1.05, 0.32, 14), mats.terra)
trancaS6.position.set(99.6, 0.16, -2.3); trancaS6.receiveShadow = true; cena.add(trancaS6)

// Fitas de corrente de ar (Salas 4 e 6) — pré-alocadas
function criarCorrenteVisual(x, z, largura) {
  const g = new T.Group()
  g.position.set(x, 0, z)
  const geo = new T.CylinderGeometry(largura * 0.42, largura * 0.34, 3.6, 12, 1, true)
  const tubo = new T.Mesh(geo, mats.corrente)
  tubo.position.y = 1.6
  g.add(tubo)
  cena.add(g)
  return g
}
const correnteS4Vis = criarCorrenteVisual(56.0, 0, 3.4)
const correnteS6Vis = criarCorrenteVisual(90.6, -3.5, 2.8)
correnteS6Vis.visible = false

// Medalhões pintados no chão (pistas visuais)
const texMarcas = {}
const geoMarca = new T.PlaneGeometry(1.35, 1.35)
geoMarca.rotateX(-PI / 2)
for (const m of MARCAS_CENARIO) {
  texMarcas[m.tipo] ??= criarTexturaMarca(m.tipo)
  const mat = new T.MeshBasicMaterial({ map: texMarcas[m.tipo], transparent: true, depthWrite: false })
  const placa = new T.Mesh(geoMarca, mat)
  placa.position.set(m.x, m.y, m.z)
  if (m.tipo === 'estrela') placa.scale.setScalar(2.4)
  cena.add(placa)
}

// Partículas da festa final (InstancedMesh único pré-alocado)
const TOTAL_FESTA = 36
const festaGeo = new T.SphereGeometry(0.11, 8, 6)
const festaMat = new T.MeshStandardMaterial({ color: 0xffd25a, emissive: 0xe08a2e, emissiveIntensity: 0.45, roughness: 0.3 })
const festaMesh = new T.InstancedMesh(festaGeo, festaMat, TOTAL_FESTA)
festaMesh.visible = false
festaMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
cena.add(festaMesh)
const festaM4 = new T.Matrix4(), festaPos = new T.Vector3(), festaQuat = new T.Quaternion(), festaEsc = new T.Vector3()

// ---------- Estado lógico, corpos e áudio
const fase = new FaseAnimais()
const dupla = fase.dupla
const audio = criarAudio()
let somLigado = true
const reduzidoMQ = window.matchMedia?.('(prefers-reduced-motion: reduce)')
const reduzido = () => Boolean(reduzidoMQ?.matches)

function tocar(nome) {
  if (!somLigado) return
  try { audio.tocar(nome) } catch { /* áudio indisponível */ }
}

const corpos = await criarCorpos(cena, renderer)

// ---------- Entradas (teclado + até 2 controles)
const teclas = new Set()
const pulsos = { p1Saltar: false, p1Trocar: false, p1Poder: false, p2Saltar: false, p2Trocar: false, p2Poder: false }
const padAnt = [{ a: false, x: false, y: false, lb: false, b: false }, { a: false, x: false, y: false, lb: false, b: false }]

const TECLAS_BLOQ = new Set(['Tab', 'Backspace', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

function emCampoTexto(alvo) {
  return Boolean(alvo?.closest?.('input, textarea, select'))
}

addEventListener('keydown', e => {
  if (emCampoTexto(e.target)) return
  if (TECLAS_BLOQ.has(e.code)) e.preventDefault()
  if (e.repeat) return
  teclas.add(e.code)

  if (e.code === 'Space') pulsos.p1Saltar = true
  if (e.code === 'KeyQ') pulsos.p1Trocar = true
  if (e.code === 'KeyF') pulsos.p1Poder = true

  if (e.code === 'Enter') pulsos.p2Saltar = true
  if (e.code === 'Backspace') pulsos.p2Trocar = true
  if (e.code === 'ShiftRight') pulsos.p2Poder = true

  if (e.code === 'Tab' && dupla.jogadores === 1) { dupla.trocarAtivo(); tocar('ui') }
  if (e.code === 'KeyC' && dupla.jogadores === 1) { dupla.chamarOutro((o, d) => fase.temCaminho(o, d)); tocar('interacao') }
  if (e.code === 'KeyR') { fase.reiniciarSala(); tocar('ui') }
})

addEventListener('keyup', e => { teclas.delete(e.code) })
addEventListener('blur', () => { teclas.clear() })

function lerGamepad(pad, ant, idx) {
  if (!pad) return null
  const zona = v => (Math.abs(v) < 0.18 ? 0 : v)
  const gx = zona(pad.axes[0] ?? 0)
  const gz = zona(pad.axes[1] ?? 0)
  const bt = i => Boolean(pad.buttons[i]?.pressed || pad.buttons[i]?.value > 0.5)
  const a = bt(0), b = bt(1), x = bt(2), y = bt(3), lb = bt(4)
  const usou = Math.abs(gx) > 0 || Math.abs(gz) > 0 || a || b || x || y || lb
  if (idx === 1 && usou && dupla.jogadores === 1) {
    dupla.definirJogadores(2)
    atualizarBotaoModo()
  }
  const out = {
    x: gx, z: gz,
    saltar: a && !ant.a, segurarSalto: a,
    trocar: y && !ant.y,
    poder: x && !ant.x, segurarPoder: x,
    trocarBoneco: lb && !ant.lb,
    chamar: b && !ant.b,
  }
  ant.a = a; ant.b = b; ant.x = x; ant.y = y; ant.lb = lb
  return out
}

function lerEntradas() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected !== false) : []
  const g0 = lerGamepad(pads[0], padAnt[0], 0)
  const g1 = lerGamepad(pads[1], padAnt[1], 1)

  if (dupla.jogadores === 1 && g0?.trocarBoneco) { dupla.trocarAtivo(); tocar('ui') }
  if (dupla.jogadores === 1 && g0?.chamar) { dupla.chamarOutro((o, d) => fase.temCaminho(o, d)); tocar('interacao') }

  const k = c => (teclas.has(c) ? 1 : 0)
  const e1 = {
    x: (k('KeyD') - k('KeyA')) + (g0?.x ?? 0),
    z: (k('KeyS') - k('KeyW')) + (g0?.z ?? 0),
    saltar: pulsos.p1Saltar || Boolean(g0?.saltar),
    segurarSalto: teclas.has('Space') || Boolean(g0?.segurarSalto),
    trocar: pulsos.p1Trocar || Boolean(g0?.trocar),
    poder: pulsos.p1Poder || Boolean(g0?.poder),
    segurarPoder: teclas.has('KeyF') || Boolean(g0?.segurarPoder),
  }
  const e2 = {
    x: (k('ArrowRight') - k('ArrowLeft')) + (g1?.x ?? 0),
    z: (k('ArrowDown') - k('ArrowUp')) + (g1?.z ?? 0),
    saltar: pulsos.p2Saltar || Boolean(g1?.saltar),
    segurarSalto: teclas.has('Enter') || Boolean(g1?.segurarSalto),
    trocar: pulsos.p2Trocar || Boolean(g1?.trocar),
    poder: pulsos.p2Poder || Boolean(g1?.poder),
    segurarPoder: teclas.has('ShiftRight') || Boolean(g1?.segurarPoder),
  }
  pulsos.p1Saltar = pulsos.p1Trocar = pulsos.p1Poder = false
  pulsos.p2Saltar = pulsos.p2Trocar = pulsos.p2Poder = false
  return [e1, e2]
}

// ---------- HUD
const ICONES = {
  menino: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4" fill="currentColor"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7" fill="currentColor"/></svg>',
  urso: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="7" r="3" fill="currentColor"/><circle cx="18" cy="7" r="3" fill="currentColor"/><circle cx="12" cy="13" r="7" fill="currentColor"/></svg>',
  golfinho: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16c4-9 11-10 18-6-5 2-6 5-5 8-4-2-8-2-13-2z" fill="currentColor"/></svg>',
  raposa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l5 5h6l5-5v10l-8 7-8-7z" fill="currentColor"/></svg>',
  falcao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 14c4-7 8-7 10-2 2-5 6-5 10 2-4-1-7 1-10 5-3-4-6-6-10-5z" fill="currentColor"/></svg>',
}

const el = {
  salaNome: document.getElementById('salaNome'),
  salaResumo: document.getElementById('salaResumo'),
  pontos: document.getElementById('pontosSalas'),
  aviso: document.getElementById('aviso'),
  btnModo: document.getElementById('btnModo'),
  btnRecomecar: document.getElementById('btnRecomecar'),
  btnSom: document.getElementById('btnSom'),
  card0: document.getElementById('cardMenino'),
  card1: document.getElementById('cardRaposa'),
  icone0: document.getElementById('iconeMenino'),
  icone1: document.getElementById('iconeRaposa'),
  forma0: document.getElementById('formaMenino'),
  forma1: document.getElementById('formaRaposa'),
  teclas0: document.getElementById('teclasMenino'),
  teclas1: document.getElementById('teclasRaposa'),
  barraEnergia: document.getElementById('barraFalcao'),
  trilhaEnergia: document.getElementById('trilhaFalcao'),
  festaBanner: document.getElementById('festaBanner'),
  btnJogarNovo: document.getElementById('btnJogarNovo'),
}

const bolinhas = SALAS.map(s => {
  const span = document.createElement('span')
  span.title = `Sala ${s.id + 1}: ${s.nome}`
  el.pontos.append(span)
  return span
})

function atualizarBotaoModo() {
  el.btnModo.textContent = dupla.jogadores === 2 ? '2 jogadores' : '1 jogador'
  el.btnModo.classList.toggle('ativo', dupla.jogadores === 2)
}

el.btnModo.addEventListener('click', () => {
  el.btnModo.blur()
  dupla.definirJogadores(dupla.jogadores === 1 ? 2 : 1)
  atualizarBotaoModo()
  tocar('ui')
})
el.btnRecomecar.addEventListener('click', () => {
  el.btnRecomecar.blur()
  fase.recomecarFase()
  tocar('ui')
})
el.btnJogarNovo?.addEventListener('click', () => {
  el.btnJogarNovo.blur()
  fase.recomecarFase()
  tocar('ui')
})
el.btnSom.addEventListener('click', () => {
  el.btnSom.blur()
  somLigado = !somLigado
  el.btnSom.textContent = somLigado ? 'Som: ligado' : 'Som: mudo'
  el.btnSom.classList.toggle('desligado', !somLigado)
})
atualizarBotaoModo()

let ultimoHud = ''
function atualizarHud() {
  const b0 = dupla.menino, b1 = dupla.raposa
  const s = SALAS[fase.salaAtual] ?? SALAS[0]
  const chave = `${fase.salaAtual}|${fase.salasFeitas.size}|${dupla.jogadores}|${dupla.ativo}|${b0.forma}|${b1.forma}|${b0.segurando}|${dupla.aviso}|${fase.concluida}`

  el.trilhaEnergia.hidden = b1.forma !== 'falcao'
  if (b1.forma === 'falcao') el.barraEnergia.style.width = `${Math.round(b1.energia * 100)}%`

  if (chave === ultimoHud) return
  ultimoHud = chave

  el.salaNome.textContent = `Sala ${s.id + 1} de ${SALAS.length} · ${s.nome}`
  el.salaResumo.textContent = s.resumo
  bolinhas.forEach((b, i) => {
    b.className = fase.salasFeitas.has(i) ? 'feita' : (i === fase.salaAtual ? 'atual' : '')
  })

  el.aviso.textContent = dupla.aviso
  el.aviso.hidden = !dupla.aviso
  el.festaBanner.hidden = !fase.concluida

  const f0 = FORMAS[b0.forma], f1 = FORMAS[b1.forma]
  el.icone0.innerHTML = ICONES[b0.forma]
  el.icone1.innerHTML = ICONES[b1.forma]
  el.forma0.textContent = b0.segurando ? `${f0.nome} (segurando)` : f0.nome
  el.forma1.textContent = f1.nome

  el.card0.classList.toggle('ativo', dupla.jogadores === 2 || dupla.ativo === 0)
  el.card1.classList.toggle('ativo', dupla.jogadores === 2 || dupla.ativo === 1)

  if (dupla.jogadores === 2) {
    el.teclas0.innerHTML = '<kbd>WASD</kbd> <kbd>Espaço</kbd> <kbd>Q</kbd> forma <kbd>F</kbd> poder'
    el.teclas1.innerHTML = '<kbd>Setas</kbd> <kbd>Enter</kbd> <kbd>⌫</kbd> forma <kbd>Shift Dir</kbd> poder'
  } else {
    el.teclas0.innerHTML = dupla.ativo === 0
      ? '<kbd>Q</kbd> forma · <kbd>F</kbd> poder · <kbd>Tab</kbd> trocar'
      : 'Aguardando · <kbd>Tab</kbd> controlar · <kbd>C</kbd> chamar'
    el.teclas1.innerHTML = dupla.ativo === 1
      ? '<kbd>Q</kbd> forma · <kbd>F</kbd> poder · <kbd>Tab</kbd> trocar'
      : 'Aguardando · <kbd>Tab</kbd> controlar · <kbd>C</kbd> chamar'
  }
}

// ---------- Câmara suave (1P desliza até o ativo; 2P enquadra os dois até um limite)
const alvoCam = new T.Vector3(4, 1.2, 0)
const posCam = new T.Vector3(4, 7.6, 13.5)
const alvoDesejado = new T.Vector3()
const posDesejada = new T.Vector3()

function atualizarCamera(dt) {
  const b0 = dupla.menino, b1 = dupla.raposa
  let dist = 12.2
  if (dupla.jogadores === 2) {
    alvoDesejado.set((b0.x + b1.x) * 0.5, max(0.8, (b0.y + b1.y) * 0.5 + 0.8), (b0.z + b1.z) * 0.35)
    const sep = hypot(b0.x - b1.x, b0.z - b1.z)
    dist = min(21.5, max(12.2, 10.5 + sep * 0.85))
  } else {
    const a = dupla.bonecoAtivo
    alvoDesejado.set(a.x + 1.2, max(0.8, a.y + 0.9), a.z * 0.45)
  }
  posDesejada.set(alvoDesejado.x - 0.8, alvoDesejado.y + dist * 0.52, alvoDesejado.z + dist * 0.96)
  const k = reduzido() ? 1 : 1 - exp(-5.2 * dt)
  alvoCam.lerp(alvoDesejado, k)
  posCam.lerp(posDesejada, k)
  camera.position.copy(posCam)
  camera.lookAt(alvoCam)

  sol.position.set(alvoCam.x + 14, 24, 15)
  sol.target.position.set(alvoCam.x, 0, 0)
}

const raio = new T.Ray(), caixaParede = new T.Box3(), batida = new T.Vector3(), corpoVisto = new T.Vector3()
function atualizarParedes(dt) {
  for (const m of paredes) {
    caixaParede.setFromObject(m)
    let tapa = false
    for (const b of dupla.bonecos) {
      for (const h of [0.15, b.altura]) {
        corpoVisto.set(b.x, b.y + h, b.z)
        raio.origin.copy(camera.position)
        raio.direction.copy(corpoVisto).sub(camera.position).normalize()
        if (raio.intersectBox(caixaParede, batida) &&
            batida.distanceTo(camera.position) < corpoVisto.distanceTo(camera.position)) tapa = true
      }
    }
    const mat = m.material
    mat.opacity += ((tapa ? 0.22 : 1) - mat.opacity) * (1 - exp(-9 * dt))
    const vazada = mat.opacity < 0.985
    if (mat.transparent !== vazada) {
      mat.transparent = vazada
      mat.depthWrite = !vazada
      mat.needsUpdate = true
    }
  }
}

function atualizarCenario(dt) {
  const m = fase.mecanismos
  const t = fase.tempo

  portaS1.position.y += ((m.portaS1 ? -1.45 : 1.4) - portaS1.position.y) * min(1, 7 * dt)
  terraS1.scale.y = m.portaS1 ? 0.25 : 1
  pedraS2.position.set(m.pedraS2.x, 0.475, m.pedraS2.z)
  gradeS3.position.y += ((m.gradeS3 ? -1.6 : 1.45) - gradeS3.position.y) * min(1, 7 * dt)
  trancaS3.rotation.y = m.gradeS3 ? t * 2.5 : t * 0.5
  ponteS4.visible = m.ponteS4
  velaS4.rotation.y = m.ponteS4 ? sin(t * 6) * 0.35 : sin(t * 1.4) * 0.08
  portaoS5.position.y = 1.6 + m.portaoS5Aberto * 2.9
  trancaS5.scale.y = m.portaoS5Travado ? 0.25 : 1

  muroS6.visible = !m.muroS6Quebrado
  alavancaHaste.rotation.z = m.correnteS6Ativa ? -0.55 : 0.35
  correnteS6Vis.visible = m.correnteS6Ativa
  comportaS6.position.y += ((m.comportaS6Aberta ? 0.6 : -1.4) - comportaS6.position.y) * min(1, 6 * dt)
  ponteS6.visible = m.ponteS6
  velaS6.rotation.y = m.comportaS6Aberta ? sin(t * 6) * 0.35 : sin(t * 1.4) * 0.08
  trancaAguaS6.rotation.y = m.ponteS6 ? t * 2.5 : t * 0.5
  tampaTocaS6.position.y = 0.45 + m.portaoS6Aberto * 1.15
  portaoS6.position.y = 1.6 + (m.portaoS6Travado ? 2.9 : 0)
  trancaS6.scale.y = m.portaoS6Travado ? 0.25 : 1

  // Movimento suave das correntes de ar e água
  if (!reduzido()) {
    correnteS4Vis.rotation.y = t * 1.8
    correnteS6Vis.rotation.y = t * 2.1
    aguaS3.position.y = -0.15 + sin(t * 2.2) * 0.03
    aguaS6.position.y = -0.15 + sin(t * 2.4 + 1) * 0.03
  }

  // Pequena festa na estrela final
  festaMesh.visible = fase.concluida
  if (fase.concluida) {
    const tf = fase.festaTempo
    for (let i = 0; i < TOTAL_FESTA; i++) {
      const ang = (i / TOTAL_FESTA) * PI * 2 + tf * (0.9 + (i % 4) * 0.25)
      const r = 1.1 + (i % 5) * 0.38
      const y = 0.5 + ((tf * 1.6 + i * 0.27) % 3.2)
      festaPos.set(101.6 + cos(ang) * r, y, sin(ang) * r)
      festaEsc.setScalar(0.75 + 0.35 * sin(tf * 5 + i))
      festaM4.compose(festaPos, festaQuat, festaEsc)
      festaMesh.setMatrixAt(i, festaM4)
    }
    festaMesh.instanceMatrix.needsUpdate = true
  }
}

function tocarEventos(eventos) {
  for (const ev of eventos) {
    if (ev.tipo === 'troca') tocar('descoberta')
    else if (ev.tipo === 'troca_negada') tocar('ui')
    else if (ev.tipo === 'porta' || ev.tipo === 'alavanca' || ev.tipo === 'vela') tocar('interacao')
    else if (ev.tipo === 'quebrar' || ev.tipo === 'empurrar') tocar('golpePesado')
    else if (ev.tipo === 'cavar') tocar('passo')
    else if (ev.tipo === 'agua') tocar('aguaEntrada')
    else if (ev.tipo === 'queda') tocar('retornoQueda')
    else if (ev.tipo === 'sala') tocar('medalha')
    else if (ev.tipo === 'festa') tocar('conclusao')
  }
}

function ajustar() {
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
addEventListener('resize', ajustar)
ajustar()

function quadro(dt = 1 / 60) {
  const [e1, e2] = lerEntradas()
  const eventos = fase.passo(dt, e1, e2)
  tocarEventos(eventos)
  atualizarCenario(dt)
  corpos.atualizar(dt, dupla, camera, fase.concluida, reduzido())
  atualizarCamera(dt)
  atualizarParedes(dt)
  atualizarHud()
  renderer.render(cena, camera)
}

if (import.meta.env.DEV) {
  window.jogo = { quadro, fase, dupla }
}

addEventListener('pagehide', () => { corpos.desligar() })

let ultimo = performance.now()
function laco(agora) {
  requestAnimationFrame(laco)
  const dt = min((agora - ultimo) / 1000, 0.05)
  ultimo = agora
  quadro(dt)
}
requestAnimationFrame(laco)
