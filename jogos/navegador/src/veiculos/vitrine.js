// Vitrine interativa dos 4 veículos cooperativos para 2 jogadores:
// 1 · Kart | 2 · Barco | 3 · Nave-estrela | 4 · Vagonete-foguete.
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Kart } from './kart.js'
import { criarKart } from './kartModelo.js'
import { criarCenarioKart, altura as alturaKart } from './cenarioKart.js'
import { Barco } from './barco.js'
import { carregarBarco } from './barcoModelo.js'
import { criarCenarioMar, ondaMar, rampaMar } from './cenarioMar.js'
import { Nave } from './nave.js'
import { carregarNave } from './naveModelo.js'
import { criarCenarioNave, soloNave } from './cenarioNave.js'
import { Vagonete } from './vagonete.js'
import { carregarVagonete } from './vagoneteModelo.js'
import { criarCenarioVagonete } from './cenarioVagonete.js'
import { criarMotores } from './motores.js'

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
cena.fog = new T.Fog(0x8fd0e6, 65, 175)
const camera = new T.PerspectiveCamera(65, 1, .1, 450)
cena.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture
cena.environmentIntensity = .55
const luzCeu = new T.HemisphereLight(0xcfeaff, 0x2f6c78, .85)
cena.add(luzCeu)

const sol = new T.DirectionalLight(0xfff0d6, 2.6)
sol.castShadow = true
sol.shadow.mapSize.set(2048, 2048)
Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 })
sol.shadow.bias = -.0004
cena.add(sol, sol.target)

// ---------- Áudio procedural leve + som contínuo dos veículos
const motores = criarMotores()
let somLigado = true

const som = {
  ctx: null, osc: [], ganho: null,
  assegurar() {
    const Ctor = window.AudioContext || window.webkitAudioContext
    if (!Ctor) return null
    try {
      this.ctx ??= new Ctor()
      this.ctx.resume?.()
      return this.ctx
    } catch {
      return null
    }
  },
  buzinar(ativo) {
    if (!ativo || !somLigado) { this.osc.forEach(o => { try { o.stop() } catch {} }); this.osc = []; this.ganho?.disconnect(); return }
    if (this.osc.length) return
    const ctx = this.assegurar()
    if (!ctx) return
    this.ganho = ctx.createGain(); this.ganho.gain.value = .07; this.ganho.connect(ctx.destination)
    this.osc = [392, 494].map(f => {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(this.ganho); o.start(); return o
    })
  },
  tom(freq1, freq2, dur = .14, tipo = 'sine', vol = .09) {
    if (!somLigado) return
    const ctx = this.assegurar()
    if (!ctx) return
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
  tiro() { this.tom(300, 105, .11, 'triangle', .09) },
  acerto() { this.tom(587, 880, .18, 'sine', .10) },
  anel() { this.tom(523, 784, .24, 'triangle', .10) },
  salto() { this.tom(220, 440, .14, 'triangle', .08) },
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
  let acelerar = k('KeyW') - k('KeyS'), direcao = k('KeyD') - k('KeyA')
  let travar = !!k('Space'), subir = !!k('Space'), descer = !!(k('ShiftLeft') || k('ShiftRight'))
  let turbo = !!k('ArrowUp'), acao2 = !!(k('ArrowDown') || k('Enter'))
  let velaDir = k('ArrowRight') - k('ArrowLeft')
  if (p1) {
    const gas = (p1.buttons[7]?.value ?? 0) - (p1.buttons[6]?.value ?? 0)
    if (gas) acelerar = gas
    const x = zona(p1.axes[0] ?? 0); if (x) direcao = x
    if (p1.buttons[0]?.pressed) { travar = true; subir = true }
    if (p1.buttons[1]?.pressed) descer = true
    if (p1.buttons[2]?.pressed) acao2 = true
  }
  if (p2) {
    if (p2.buttons[0]?.pressed) turbo = true
    if (p2.buttons[1]?.pressed) acao2 = true
    const vx = zona(p2.axes[0] ?? 0); if (vx) velaDir = vx
  }
  return { acelerar, direcao, travar, pular: travar, subir, descer, turbo, buzina: acao2, atirar: acao2, velaDir, miraDir: velaDir }
}

// ---------- HUD e metadados dos 4 veículos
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
  botoes: [...document.querySelectorAll('#troca button[data-v]')],
  btnSom: document.getElementById('btnSom'),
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
  nave: {
    titulo: 'Nave-estrela',
    sub: 'Veículo 3 · voo livre em dupla entre ilhotas no céu',
    rotulo: 'propulsor estelar',
    j1: '<h2>Jogador 1 · piloto</h2><kbd>W</kbd><kbd>S</kbd> voa e paira <kbd>A</kbd><kbd>D</kbd> asas <kbd>Espaço</kbd> sobe <kbd>Shift</kbd> desce',
    j2: '<h2>Jogador 2 · copiloto</h2><kbd>↑</kbd> turbo espacial <kbd>←</kbd><kbd>→</kbd> mira torreão <kbd>↓</kbd> raios estelares',
  },
  vagonete: {
    titulo: 'Vagonete-foguete',
    sub: 'Veículo 4 · trilhos elevados, saltos em vãos e barris-foguete',
    rotulo: 'barril-foguete',
    j1: '<h2>Jogador 1 · piloto</h2><kbd>W</kbd><kbd>S</kbd> velocidade no trilho <kbd>A</kbd><kbd>D</kbd> inclina <kbd>Espaço</kbd> salta vãos',
    j2: '<h2>Jogador 2 · copiloto</h2><kbd>↑</kbd> liga barris-foguete / plana <kbd>←</kbd><kbd>→</kbd> mira <kbd>↓</kbd> atira nos barris',
  },
}

const MODOS = ['kart', 'barco', 'nave', 'vagonete']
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
  const m = MODOS.includes(modo) ? modo : 'nave'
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
  hud.placar.classList.toggle('visivel', m !== 'kart')
  for (const b of hud.botoes) b.classList.toggle('ativo', b.dataset.v === m)
  document.title = `Veículos • ${info.titulo} • Ravi Gael: O Segredo das Oito Ilhas`

  let aneis = 0
  hud.acertos.textContent = '0'
  hud.aneis.textContent = '0'

  if (m === 'kart') {
    luzCeu.groundColor.setHex(0x6b8a4a)
    cena.background.setHex(0x8fd0e6)
    cena.fog.color.setHex(0x8fd0e6)
    const cenario = criarCenarioKart(cena); cenarioAtual = cenario
    const fisica = new Kart({ altura: alturaKart, raio: 90, x: 0, z: -12, angulo: 0 })
    const modelo = await criarKart()
    if (seq !== trocaSeq) { cenario.desmontar(); if (cenarioAtual === cenario) cenarioAtual = null; return }
    cena.add(modelo.raiz)
    ativo = { tipo: 'kart', fisica, modelo, raizKart: modelo.raiz, cenario, altura: alturaKart }
  } else if (m === 'barco') {
    luzCeu.groundColor.setHex(0x124d64)
    cena.background.setHex(0x88d3eb)
    cena.fog.color.setHex(0x88d3eb)
    const cenario = criarCenarioMar(cena); cenarioAtual = cenario
    const fisica = new Barco({ onda: ondaMar, rampa: rampaMar, raio: 95, x: 0, z: -10, angulo: 0, ventoAngulo: .45 })
    const modelo = await carregarBarco(cena)
    if (seq !== trocaSeq) { modelo.desmontar(); cenario.desmontar(); if (cenarioAtual === cenario) cenarioAtual = null; return }
    ativo = {
      tipo: 'barco', fisica, modelo, cenario,
      addAnel: () => { aneis += 1; hud.aneis.textContent = String(aneis) },
      resetPlacar: () => { aneis = 0; cenario.reiniciaPlacar(); hud.acertos.textContent = '0'; hud.aneis.textContent = '0' },
      altura: (x, z) => max(ondaMar(x, z, fisica.tempo), rampaMar(x, z)),
    }
  } else if (m === 'nave') {
    luzCeu.groundColor.setHex(0x184f78)
    cena.background.setHex(0x5fa8e6)
    cena.fog.color.setHex(0x5fa8e6)
    const cenario = criarCenarioNave(cena); cenarioAtual = cenario
    const fisica = new Nave({ solo: soloNave, raio: 105, x: 0, y: 5.5, z: -12, angulo: 0 })
    const modelo = await carregarNave(cena)
    if (seq !== trocaSeq) { modelo.desmontar(); cenario.desmontar(); if (cenarioAtual === cenario) cenarioAtual = null; return }
    ativo = {
      tipo: 'nave', fisica, modelo, cenario,
      addAnel: () => { aneis += 1; hud.aneis.textContent = String(aneis) },
      resetPlacar: () => { aneis = 0; cenario.reiniciaPlacar(); hud.acertos.textContent = '0'; hud.aneis.textContent = '0' },
      altura: soloNave,
    }
  } else {
    luzCeu.groundColor.setHex(0x3a6e3e)
    cena.background.setHex(0x8bd6e8)
    cena.fog.color.setHex(0x8bd6e8)
    const cenario = criarCenarioVagonete(cena); cenarioAtual = cenario
    const fisica = new Vagonete({ s: 0 })
    const modelo = await carregarVagonete(cena)
    if (seq !== trocaSeq) { modelo.desmontar(); cenario.desmontar(); if (cenarioAtual === cenario) cenarioAtual = null; return }
    ativo = {
      tipo: 'vagonete', fisica, modelo, cenario,
      addAnel: () => { aneis += 1; hud.aneis.textContent = String(aneis) },
      resetPlacar: () => { aneis = 0; cenario.reiniciaPlacar(); hud.acertos.textContent = '0'; hud.aneis.textContent = '0' },
      altura: () => -1,
    }
  }
  resetarCamera()
}

for (const b of hud.botoes) {
  b.addEventListener('click', () => { b.blur(); motores.desbloquear(); selecionar(b.dataset.v) })
}

function atualizarBotaoSom() {
  if (!hud.btnSom) return
  hud.btnSom.textContent = somLigado ? 'Som: ligado' : 'Som: mudo'
  hud.btnSom.setAttribute('aria-pressed', String(somLigado))
  hud.btnSom.classList.toggle('desligado', !somLigado)
}

hud.btnSom?.addEventListener('click', () => {
  hud.btnSom.blur()
  somLigado = !somLigado
  motores.definirLigado(somLigado)
  if (somLigado) motores.desbloquear()
  else som.buzinar(false)
  atualizarBotaoSom()
})
atualizarBotaoSom()

let noTrilhoAntes = true

addEventListener('keydown', e => {
  if (somLigado) motores.desbloquear()
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
  if (e.code === 'Digit1') { selecionar('kart'); return }
  if (e.code === 'Digit2') { selecionar('barco'); return }
  if (e.code === 'Digit3') { selecionar('nave'); return }
  if (e.code === 'Digit4') { selecionar('vagonete'); return }
  if (e.code === 'KeyR' && ativo) {
    ativo.fisica.repor(0, -12, 0)
    ativo.resetPlacar?.()
    resetarCamera()
  }
  if (e.code === 'KeyC') { camModo = (camModo + 1) % 2; camYaw = camModo ? 2.6 : 0; camPitch = camModo ? .26 : .32 }
  teclas.add(e.code)
  if (ativo?.tipo === 'kart') som.buzinar(lerEntrada().buzina)
})

tela.addEventListener('pointerdown', e => { if (somLigado) motores.desbloquear(); arrasto = { x: e.clientX, y: e.clientY }; tela.setPointerCapture?.(e.pointerId) })
tela.addEventListener('pointermove', e => {
  if (!arrasto) return
  camModo = 1
  camYaw -= (e.clientX - arrasto.x) * .008
  camPitch = max(.08, min(1.2, camPitch + (e.clientY - arrasto.y) * .006))
  arrasto = { x: e.clientX, y: e.clientY }
})
addEventListener('pointerup', () => { arrasto = null })
addEventListener('keyup', e => { teclas.delete(e.code); if (ativo?.tipo === 'kart') som.buzinar(lerEntrada().buzina) })
addEventListener('blur', () => { teclas.clear(); som.buzinar(false); motores.definirPausa(true) })
addEventListener('focus', () => { motores.definirPausa(document.hidden) })
document.addEventListener('visibilitychange', () => {
  motores.definirPausa(document.hidden)
  if (document.hidden) { teclas.clear(); som.buzinar(false) }
})
addEventListener('pagehide', () => { som.buzinar(false); motores.desligar() })

// ---------- Ciclo principal
function ajustar() {
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
addEventListener('resize', ajustar)
ajustar()

const PERFIS_CAM = {
  kart: { dist0: 4.8, dist1: 3.6, by0: 2.3, by1: 1.1, f0: 3.0, ly0: 1.1, ly1: .55 },
  barco: { dist0: 6.6, dist1: 4.8, by0: 2.95, by1: 1.4, f0: 3.5, ly0: 1.45, ly1: .85 },
  nave: { dist0: 6.6, dist1: 5.0, by0: 2.2, by1: 1.3, f0: 4.2, ly0: .85, ly1: .60 },
  vagonete: { dist0: 5.8, dist1: 4.4, by0: 2.5, by1: 1.3, f0: 3.6, ly0: 1.2, ly1: .75 },
}

function quadro(dt) {
  if (!ativo) { motores.silenciar(); renderer.render(cena, camera); return }
  const ent = lerEntrada()
  const f = ativo.fisica
  f.passo(dt, ent)
  motores.atualizar(ativo.tipo, {
    velocidade: f.velocidade,
    rapidez: f.rapidez,
    velMax: ativo.tipo === 'kart' ? f.velMax : ativo.tipo === 'barco' ? f.velBase : ativo.tipo === 'nave' ? f.velMax : 18,
    acelerar: ent.acelerar,
    turbo: f.turbo,
    energia: f.energia,
    noChao: f.noChao,
    noMar: f.noMar,
    noTrilho: f.noTrilho,
    vela: f.vela,
    derrapa: f.derrapa,
  }, dt)

  if (ativo.tipo === 'kart') {
    ativo.modelo?.atualizar(f, dt)
  } else {
    if (f.tiros?.length) som.tiro()
    if (ativo.tipo === 'vagonete') {
      if (noTrilhoAntes && !f.noTrilho && f.vy > 4) som.salto()
      noTrilhoAntes = f.noTrilho
    }
    const { passouAnel } = ativo.cenario.atualizar(dt, f)
    if (passouAnel) { ativo.addAnel(); som.anel() }
    const aoAcertar = tr => {
      const hit = ativo.cenario.testarTiro(tr)
      if (hit) { hud.acertos.textContent = String(hit.totalAcertos); som.acerto(); return true }
      return false
    }
    if (ativo.tipo === 'barco') ativo.modelo?.atualizar(f, dt, ondaMar, aoAcertar)
    else ativo.modelo?.atualizar(f, dt, aoAcertar)
  }

  const dif = atan2(sin(f.angulo - camA), cos(f.angulo - camA))
  camA += dif * (1 - exp(-3.6 * dt))
  const pc = PERFIS_CAM[ativo.tipo]
  const ang = camA + camYaw
  const dist = camModo ? pc.dist1 : pc.dist0
  const fx = sin(ang), fz = cos(ang)
  const cx = f.x - fx * dist * cos(camPitch)
  const cz = f.z - fz * dist * cos(camPitch)
  const baseY = camModo ? pc.by1 + dist * sin(camPitch) : pc.by0
  const cy = max(f.y + baseY, ativo.altura(cx, cz) + 1.15)
  camera.position.lerp(new T.Vector3(cx, cy, cz), 1 - exp(-8 * dt))
  camera.lookAt(
    f.x + (camModo ? 0 : sin(camA) * pc.f0),
    f.y + (camModo ? pc.ly1 : pc.ly0),
    f.z + (camModo ? 0 : cos(camA) * pc.f0),
  )
  fov += (65 + min(1, f.rapidez / 22) * 14 + (f.turbo ? 6 : 0) - fov) * (1 - exp(-4 * dt))
  camera.fov = fov
  camera.updateProjectionMatrix()

  sol.position.set(f.x + 22, f.y + 36, f.z + 14)
  sol.target.position.set(f.x, f.y, f.z)
  hud.vel.textContent = Math.round(f.rapidez * 3.6)
  hud.barra.style.width = `${Math.round(f.energia * 100)}%`
  hud.barra.classList.toggle('on', f.turbo)
  renderer.render(cena, camera)
}

const qp = new URLSearchParams(location.search).get('v')
selecionar(MODOS.includes(qp) ? qp : 'nave')

let ultimo = performance.now()
function laco(agora) {
  requestAnimationFrame(laco)
  quadro(min((agora - ultimo) / 1000, .05))
  ultimo = agora
}
requestAnimationFrame(laco)
