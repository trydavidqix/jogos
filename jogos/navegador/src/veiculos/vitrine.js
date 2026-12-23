// Vitrine interativa dos veículos para 2 jogadores no navegador (1 · Kart em pista / 2 · Barco no Mar de Âmbar).
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Kart } from './kart.js'
import { criarKart } from './kartModelo.js'
import { criarCenarioKart, altura as alturaKart } from './cenarioKart.js'
import { Barco } from './barco.js'
import { carregarBarco } from './barcoModelo.js'
import { criarCenarioMar, ondaMar, rampaMar } from './cenarioMar.js'

const { sin, cos, abs, min, max, exp, atan2 } = Math

// ---------- Cena, iluminação ACESFilmic e câmera compartilhadas
const tela = document.getElementById('tela')
const renderer = new T.WebGLRenderer({ antialias: true, canvas: tela })
renderer.setPixelRatio(min(devicePixelRatio, 2))
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.0
renderer.outputColorSpace = T.SRGBColorSpace
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap

const cena = new T.Scene()
cena.background = new T.Color(0x8fd0e6)
cena.fog = new T.Fog(0x8fd0e6, 65, 165)
const camera = new T.PerspectiveCamera(65, 1, .1, 400)
cena.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture
cena.environmentIntensity = .55
const luzCeu = new T.HemisphereLight(0xcfeaff, 0x2f6c78, .85)
cena.add(luzCeu)

const sol = new T.DirectionalLight(0xfff0d6, 2.6)
sol.castShadow = true
sol.shadow.mapSize.set(2048, 2048)
Object.assign(sol.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 130 })
sol.shadow.bias = -.0004
cena.add(sol, sol.target)

// ---------- Áudio procedural leve (buzina do kart + tiros e acertos do barco)
const som = {
  ctx: null, osc: [], ganho: null, proxTiro: 0,
  assegurar() {
    this.ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    this.ctx.resume?.()
    return this.ctx
  },
  buzinar(ativo) {
    if (!ativo) { this.osc.forEach(o => o.stop()); this.osc = []; this.ganho?.disconnect(); return }
    if (this.osc.length) return
    const ctx = this.assegurar()
    this.ganho = ctx.createGain(); this.ganho.gain.value = .07; this.ganho.connect(ctx.destination)
    this.osc = [392, 494].map(f => {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(this.ganho); o.start(); return o
    })
  },
  tom(freq1, freq2, dur = .14, tipo = 'sine', vol = .09) {
    const ctx = this.assegurar()
    const t0 = ctx.currentTime
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t0)
    g.gain.exponentialRampToValueAtTime(.001, t0 + dur)
    g.connect(ctx.destination)
    const o = ctx.createOscillator()
    o.type = tipo
    o.frequency.setValueAtTime(freq1, t0)
    o.frequency.exponentialRampToValueAtTime(freq2, t0 + dur)
    o.connect(g)
    o.start(t0); o.stop(t0 + dur)
  },
  tiro() { this.tom(280, 95, .11, 'triangle', .10) },
  acerto() { this.tom(587, 880, .18, 'sine', .11) },
  anel() { this.tom(523, 784, .24, 'triangle', .10) },
}

// ---------- Entradas (teclado + 2 gamepads)
const teclas = new Set()
let camModo = 0, camYaw = 0, camPitch = .32, arrasto = null

function comandos() {
  const l = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []
  return [l[0], l[1]]
}
const zona = (v, z = .18) => abs(v) < z ? 0 : v

function lerEntrada() {
  const [p1, p2] = comandos()
  const k = c => teclas.has(c) ? 1 : 0
  let acelerar = k('KeyW') - k('KeyS'), direcao = k('KeyD') - k('KeyA'), travar = !!k('Space')
  let turbo = !!k('ArrowUp'), acao2 = !!(k('ArrowDown') || k('Enter'))
  let velaDir = k('ArrowRight') - k('ArrowLeft')
  if (p1) {
    const gas = (p1.buttons[7]?.value ?? 0) - (p1.buttons[6]?.value ?? 0)
    if (gas) acelerar = gas
    const x = zona(p1.axes[0] ?? 0); if (x) direcao = x
    if (p1.buttons[0]?.pressed) travar = true
    if (p1.buttons[2]?.pressed) acao2 = true
  }
  if (p2) {
    if (p2.buttons[0]?.pressed) turbo = true
    if (p2.buttons[1]?.pressed) acao2 = true
    const vx = zona(p2.axes[0] ?? 0); if (vx) velaDir = vx
  }
  return { acelerar, direcao, travar, turbo, buzina: acao2, atirar: acao2, velaDir }
}

// ---------- HUD e seleção de veículo
const hud = {
  titulo: document.getElementById('nomeVeiculo'),
  sub: document.getElementById('subtitulo'),
  vel: document.getElementById('vel'),
  barra: document.getElementById('turbo'),
  rotulo: document.getElementById('rotuloBarra'),
  placar: document.getElementById('placar'),
  acertos: document.getElementById('acertos'),
  aneis: document.getElementById('aneis'),
  j1: document.getElementById('j1'),
  j2: document.getElementById('j2'),
  botoes: [...document.querySelectorAll('#troca button')],
}

const META = {
  kart: {
    titulo: 'Kart',
    sub: 'Veículo 1 · dois jogadores, um carro',
    rotulo: 'turbo',
    j1: '<h2>Jogador 1 · piloto</h2><kbd>W</kbd><kbd>S</kbd> acelera e ré <kbd>A</kbd><kbd>D</kbd> direção <kbd>Espaço</kbd> freio de mão',
    j2: '<h2>Jogador 2 · copiloto</h2><kbd>↑</kbd> segura para o turbo <kbd>↓</kbd> buzina e aceno',
  },
  barco: {
    titulo: 'Barco do Mar de Âmbar',
    sub: 'Veículo 2 · dois jogadores no leme, vela e canhão',
    rotulo: 'vela / rajada',
    j1: '<h2>Jogador 1 · piloto</h2><kbd>W</kbd><kbd>S</kbd> leme à frente/ré <kbd>A</kbd><kbd>D</kbd> timão <kbd>Espaço</kbd> curva fechada',
    j2: '<h2>Jogador 2 · copiloto</h2><kbd>↑</kbd> abre a vela <kbd>←</kbd><kbd>→</kbd> ajusta vela e mira <kbd>↓</kbd> canhão d\'água',
  },
}

let modoAtual = null
let ativo = null
let cenarioAtual = null
let trocaSeq = 0
let camA = 0, fov = 65

function resetarCamera() {
  camModo = 0; camYaw = 0; camPitch = .32
  camA = ativo ? ativo.fisica.angulo : 0
}

async function selecionar(modo) {
  const m = modo === 'kart' ? 'kart' : 'barco'
  if (m === modoAtual && ativo) return
  const seq = ++trocaSeq
  som.buzinar(false)
  ativo?.modelo?.desmontar?.()
  if (ativo?.raizKart) cena.remove(ativo.raizKart)
  ativo = null
  cenarioAtual?.desmontar?.()
  cenarioAtual = null
  modoAtual = m

  const info = META[m]
  hud.titulo.textContent = info.titulo
  hud.sub.textContent = info.sub
  hud.rotulo.textContent = info.rotulo
  hud.j1.innerHTML = info.j1
  hud.j2.innerHTML = info.j2
  hud.placar.classList.toggle('visivel', m === 'barco')
  for (const b of hud.botoes) b.classList.toggle('ativo', b.dataset.v === m)
  document.title = `Veículos • ${info.titulo}`

  if (m === 'kart') {
    luzCeu.groundColor.setHex(0x6b8a4a)
    cena.background.setHex(0x8fd0e6)
    cena.fog.color.setHex(0x8fd0e6)
    const cenario = criarCenarioKart(cena)
    cenarioAtual = cenario
    const fisica = new Kart({ altura: alturaKart, raio: 90, x: 0, z: -12, angulo: 0 })
    const modelo = await criarKart()
    if (seq !== trocaSeq) { cenario.desmontar(); if (cenarioAtual === cenario) cenarioAtual = null; return }
    cena.add(modelo.raiz)
    ativo = { tipo: 'kart', fisica, modelo, raizKart: modelo.raiz, cenario, altura: alturaKart }
    resetarCamera()
  } else {
    luzCeu.groundColor.setHex(0x124d64)
    cena.background.setHex(0x88d3eb)
    cena.fog.color.setHex(0x88d3eb)
    const cenario = criarCenarioMar(cena)
    cenarioAtual = cenario
    const fisica = new Barco({ onda: ondaMar, rampa: rampaMar, raio: 95, x: 0, z: -10, angulo: 0, ventoAngulo: .45 })
    const modelo = await carregarBarco(cena)
    if (seq !== trocaSeq) { modelo.desmontar(); cenario.desmontar(); if (cenarioAtual === cenario) cenarioAtual = null; return }
    let aneis = 0
    hud.acertos.textContent = '0'
    hud.aneis.textContent = '0'
    ativo = {
      tipo: 'barco', fisica, modelo, cenario,
      getAneis: () => aneis,
      addAnel: () => { aneis += 1; hud.aneis.textContent = String(aneis) },
      resetPlacar: () => { aneis = 0; cenario.reiniciaPlacar(); hud.acertos.textContent = '0'; hud.aneis.textContent = '0' },
      altura: (x, z) => max(ondaMar(x, z, fisica.tempo), rampaMar(x, z)),
    }
    resetarCamera()
  }
}

for (const b of hud.botoes) {
  b.addEventListener('click', () => { b.blur(); selecionar(b.dataset.v) })
}

addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
  if (e.code === 'Digit1') { selecionar('kart'); return }
  if (e.code === 'Digit2') { selecionar('barco'); return }
  if (e.code === 'KeyR' && ativo) {
    ativo.fisica.repor(0, ativo.tipo === 'kart' ? -12 : -10, 0)
    ativo.resetPlacar?.()
    resetarCamera()
  }
  if (e.code === 'KeyC') { camModo = (camModo + 1) % 2; camYaw = camModo ? 2.6 : 0; camPitch = camModo ? .26 : .32 }
  teclas.add(e.code)
  if (ativo?.tipo === 'kart') som.buzinar(lerEntrada().buzina)
})

tela.addEventListener('pointerdown', e => { arrasto = { x: e.clientX, y: e.clientY }; tela.setPointerCapture?.(e.pointerId) })
tela.addEventListener('pointermove', e => {
  if (!arrasto) return
  camModo = 1
  camYaw -= (e.clientX - arrasto.x) * .008
  camPitch = max(.08, min(1.2, camPitch + (e.clientY - arrasto.y) * .006))
  arrasto = { x: e.clientX, y: e.clientY }
})
addEventListener('pointerup', () => { arrasto = null })
addEventListener('keyup', e => { teclas.delete(e.code); if (ativo?.tipo === 'kart') som.buzinar(lerEntrada().buzina) })
addEventListener('blur', () => { teclas.clear(); som.buzinar(false) })

// ---------- Ciclo principal
function ajustar() {
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
addEventListener('resize', ajustar)
ajustar()

function quadro(dt) {
  if (!ativo) { renderer.render(cena, camera); return }
  const ent = lerEntrada()
  const f = ativo.fisica
  f.passo(dt, ent)

  if (ativo.tipo === 'kart') {
    ativo.modelo?.atualizar(f, dt)
  } else {
    if (f.tiros.length) som.tiro()
    const { passouAnel } = ativo.cenario.atualizar(dt, f)
    if (passouAnel) { ativo.addAnel(); som.anel() }
    ativo.modelo?.atualizar(f, dt, ondaMar, tr => {
      const hit = ativo.cenario.testarTiro(tr)
      if (hit) {
        hud.acertos.textContent = String(hit.totalAcertos)
        som.acerto()
        return true
      }
      return false
    })
  }

  const dif = atan2(sin(f.angulo - camA), cos(f.angulo - camA))
  camA += dif * (1 - exp(-3.2 * dt))
  const barco = ativo.tipo === 'barco'
  const ang = camA + camYaw
  const dist = camModo ? (barco ? 4.8 : 3.6) : (barco ? 6.6 : 4.8)
  const fx = sin(ang), fz = cos(ang)
  const cx = f.x - fx * dist * cos(camPitch)
  const cz = f.z - fz * dist * cos(camPitch)
  const baseY = camModo ? (barco ? 1.4 : 1.1) + dist * sin(camPitch) : (barco ? 2.95 : 2.3)
  const cy = max(f.y + baseY, ativo.altura(cx, cz) + 1.15)
  camera.position.lerp(new T.Vector3(cx, cy, cz), 1 - exp(-8 * dt))
  camera.lookAt(
    f.x + (camModo ? 0 : sin(camA) * (barco ? 3.5 : 3)),
    f.y + (camModo ? (barco ? .85 : .55) : (barco ? 1.45 : 1.1)),
    f.z + (camModo ? 0 : cos(camA) * (barco ? 3.5 : 3)),
  )
  fov += (65 + min(1, f.rapidez / 20) * 14 + (f.turbo ? 6 : 0) - fov) * (1 - exp(-4 * dt))
  camera.fov = fov
  camera.updateProjectionMatrix()

  sol.position.set(f.x + 22, f.y + 36, f.z + 14)
  sol.target.position.set(f.x, f.y, f.z)
  hud.vel.textContent = Math.round(f.rapidez * 3.6)
  hud.barra.style.width = `${Math.round(f.energia * 100)}%`
  hud.barra.classList.toggle('on', f.turbo)
  renderer.render(cena, camera)
}

const inicial = new URLSearchParams(location.search).get('v') === 'kart' ? 'kart' : 'barco'
selecionar(inicial)

let ultimo = performance.now()
function laco(agora) {
  requestAnimationFrame(laco)
  quadro(min((agora - ultimo) / 1000, .05))
  ultimo = agora
}
requestAnimationFrame(laco)
