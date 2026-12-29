// Cena 3D, iluminação pintada, câmara 1P/2P, controles (teclado + 2 gamepads),
// áudio e interface da primeira fase "Dois amigos, cinco formas" (animais.html).
// Em desenvolvimento expõe `window.jogo = { quadro, fase, dupla }`.

import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { FORMAS } from './formas.js'
import { FaseAnimais, SALAS } from './fase.js'
import { criarCorpos } from './corpos.js'
import { criarCenario } from './cenario.js'
import { criarAudio } from '../sistemas/audio.js'

const { min, max, exp, hypot } = Math

const tela = document.getElementById('tela')
const renderer = new T.WebGLRenderer({ antialias: true, canvas: tela, powerPreference: 'high-performance' })
renderer.setPixelRatio(min(devicePixelRatio, 1.5))
renderer.toneMapping = T.NeutralToneMapping
renderer.toneMappingExposure = 1.05
renderer.outputColorSpace = T.SRGBColorSpace
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap

// ---------- Cena ao ar livre: estilo pintado do Mar de Âmbar, sol quente e sombras azuladas
const cena = new T.Scene()
cena.background = new T.Color(0x78cae8)
cena.fog = new T.Fog(0xa6def2, 36, 118)

const camera = new T.PerspectiveCamera(46, 1, 0.1, 210)
const pm = new T.PMREMGenerator(renderer)
cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
cena.environmentIntensity = 0.28

// Sombras azuladas vindas do céu + sol quente com recorte suave
const luzCeu = new T.HemisphereLight(0xd9f4ff, 0x3b6f8c, 1.05)
const recorteAzul = new T.DirectionalLight(0x84bfff, 0.36)
recorteAzul.position.set(1, 2, -3)
cena.add(luzCeu, recorteAzul)

const sol = new T.DirectionalLight(0xfff0cc, 2.7)
sol.castShadow = true
sol.shadow.mapSize.set(2048, 2048)
Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 18, bottom: -18, near: 2, far: 85 })
sol.shadow.bias = -0.0003
sol.shadow.normalBias = 0.02
cena.add(sol, sol.target)

// ---------- Estado lógico, cenário, corpos e áudio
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

const [cenario, corpos] = await Promise.all([
  criarCenario(cena, renderer, sol),
  criarCorpos(cena, renderer),
])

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
  const pads = controlesDaDupla()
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

import { comando, controlesDaDupla } from '../sistemas/comando.js'
function quadro(dt = 1 / 60) {
  if (comando(dt, fase)) return
  const [e1, e2] = lerEntradas()
  const eventos = fase.passo(dt, e1, e2)
  tocarEventos(eventos)
  corpos.atualizar(dt, dupla, camera, fase.concluida, reduzido())
  atualizarCamera(dt)
  cenario.atualizar(dt, fase, dupla, camera, reduzido())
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
