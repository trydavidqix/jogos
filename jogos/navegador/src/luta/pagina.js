// Página principal da Luta de Legumes (minijogo da feira de Valdora — O Segredo das Oito Ilhas).
// Segue o padrão visual e de ciclo de fase6/pagina.js e fase3/pagina.js, com resolução adaptativa,
// luz quente de cozinha, público em InstancedMesh atrás da bancada (sem tapar os lutadores),
// câmera sem tremor (e sem aproximação no modo calmo) e window.jogo em DEV.
import * as T from 'three'
import { criarImagem } from '../fase1/luz.js'
import { criarLuz } from './luz.js'
import { criarPecas } from './pecas.js'
import { Luta } from './regras.js'
import { RivalLuta } from './rival.js'
import { RitmoLuta } from './ritmo.js'
import { criarHudLuta } from './hud.js'
import { criarSonsLuta } from './sons.js'

const { min, max, abs, exp, sin } = Math

const tela = document.getElementById('tela')
const abre = document.getElementById('abre')
const passoTexto = document.getElementById('passo')
const diz = (txt, pct) => {
  if (passoTexto) passoTexto.textContent = txt
  if (abre) abre.style.setProperty('--p', `${pct}%`)
}

const renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping
renderer.outputColorSpace = T.LinearSRGBColorSpace
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.info.autoReset = false

const cena = new T.Scene()
const cam = new T.PerspectiveCamera(40, innerWidth / innerHeight, 0.2, 65)
cam.position.set(0, 1.55, 6.8)
cam.lookAt(0, 0.85, 0)

const luz = criarLuz(cena, renderer)
const imagem = criarImagem(renderer, cena, cam)
const ritmo = new RitmoLuta()
const sons = criarSonsLuta(ritmo.p)

diz('Arrumando a tábua de corte', 30)
const pecas = criarPecas(T, { brilho: ritmo.p.calmo ? 0.65 : 1 })
const bancada = pecas.bancada()
cena.add(bancada.grupo)

// Público em InstancedMesh posicionado ATRÁS da linha de luta (z = -1.75..-2.15), nunca tapando os lutadores!
diz('Chamando os legumes da feira', 55)
const pubTipos = [0, 1, 2].map((tipo) => pecas.publico(tipo))
const pubInstancias = []
const posPublico = []
for (let i = 0; i < 18; i++) {
  const x = -4.25 + (i / 17) * 8.5
  const fila = i % 2
  posPublico.push({
    x: x + (fila ? 0.12 : -0.10),
    y: -0.08, // assente no tampo de pedra atrás da tábua de corte!
    z: fila === 0 ? -1.76 : -2.12,
    tipo: i % 3,
    fase: (i * 0.37) % 1,
  })
}
const _mat4 = new T.Matrix4()
const _quat = new T.Quaternion()
const _pos = new T.Vector3()
const _esc = new T.Vector3(1, 1, 1)

for (let tp = 0; tp < 3; tp++) {
  const lista = posPublico.filter((p) => p.tipo === tp)
  const p = pubTipos[tp]
  const fases = new Float32Array(lista.length)
  lista.forEach((it, k) => { fases[k] = it.fase })
  const meshes = p.geometrias.map((geo, gIdx) => {
    const gInst = geo.clone()
    gInst.setAttribute('aFase', new T.InstancedBufferAttribute(fases, 1))
    const im = new T.InstancedMesh(gInst, p.materiais[gIdx], lista.length)
    im.name = `publico-t${tp}-g${gIdx}`
    im.castShadow = gIdx === 0
    im.receiveShadow = true
    lista.forEach((it, k) => {
      _pos.set(it.x, it.y, it.z)
      _quat.setFromAxisAngle(new T.Vector3(0, 1, 0), sin(it.x) * 0.25)
      _mat4.compose(_pos, _quat, _esc)
      im.setMatrixAt(k, _mat4)
    })
    im.instanceMatrix.needsUpdate = true
    cena.add(im)
    return im
  })
  pubInstancias.push({ meshes, total: lista.length, atualizar: p.atualizar })
}

// Pré-aloca os 4 tipos de lutadores para cada lado e pool fixo de membros soltos (ZERO criações em quadro()!)
diz('Preparando os lutadores', 78)
const slots = [0, 1].map((lado) => {
  const modelos = [0, 1, 2, 3].map((tp) => {
    const l = pecas.lutador(tp)
    l.grupo.visible = false
    // Pré-anexa 4 armas (membros) na mão de cada lutador para alternar só por .visible!
    const armas = [0, 1, 2, 3].map((atp) => {
      const m = pecas.membro(atp, 'braco')
      m.grupo.visible = false
      m.grupo.scale.setScalar(1.05)
      l.maoArma.add(m.grupo)
      return m
    })
    cena.add(l.grupo)
    return { ...l, armas }
  })
  return modelos
})

// Pool de até 4 membros soltos na bancada (pré-alocados por tipo/parte -> zero GC na luta!)
const poolMembros = []
for (let i = 0; i < 4; i++) {
  const vars = [0, 1, 2, 3].map((tp) => ({
    braco: pecas.membro(tp, 'braco'),
    perna: pecas.membro(tp, 'perna'),
  }))
  const grp = new T.Group()
  for (const v of vars) {
    v.braco.grupo.visible = false
    v.perna.grupo.visible = false
    grp.add(v.braco.grupo, v.perna.grupo)
  }
  grp.visible = false
  cena.add(grp)
  poolMembros.push({ grp, vars })
}

// Estado da luta e do rival
let semente = 101
let rival = new RivalLuta(ritmo.degrau, semente)
let luta = new Luta({ tipo1: ritmo.tipo1, tipo2: ritmo.tipo2, avisoExtra2: ritmo.modo === 'solo' ? rival.avisoExtra : 0 })
let tempoInicioRonda = 0

function sincronizarTipos() {
  for (let lado = 0; lado < 2; lado++) {
    const ativo = lado === 0 ? ritmo.tipo1 : ritmo.tipo2
    slots[lado].forEach((m, tp) => { m.grupo.visible = tp === ativo })
  }
}

function aplicarConforto() {
  document.body.classList.toggle('calmo', ritmo.p.calmo)
  imagem.fim.forca.value = ritmo.p.calmo ? 0 : 0.45
  // No modo calmo reduz o número de espectadores para manter a bancada bem serena
  for (const pi of pubInstancias) {
    for (const im of pi.meshes) im.count = ritmo.p.calmo ? Math.max(2, Math.floor(pi.total / 3)) : pi.total
  }
  if (ritmo.modo === 'solo') {
    rival = new RivalLuta(ritmo.degrau, semente)
    luta.definirAvisoExtra(1, rival.avisoExtra)
  }
}

function iniciarPartida() {
  semente += 17
  ritmo.novaPartida()
  rival = new RivalLuta(ritmo.degrau, semente)
  luta = new Luta({
    tipo1: ritmo.tipo1,
    tipo2: ritmo.tipo2,
    avisoExtra2: ritmo.modo === 'solo' ? rival.avisoExtra : 0,
  })
  tempoInicioRonda = 0
  sincronizarTipos()
  aplicarConforto()
}

// Entradas por teclado — solta TODAS as teclas ao perder foco!
const teclas = new Set()
function largarTeclas() { teclas.clear() }
window.addEventListener('keydown', (e) => {
  if (!hud.pausado && ['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
  teclas.add(e.code)
})
window.addEventListener('keyup', (e) => { teclas.delete(e.code) })
window.addEventListener('blur', largarTeclas)
document.addEventListener('visibilitychange', () => { if (document.hidden) largarTeclas() })

function lerComandosJ1() {
  return {
    mover: (teclas.has('KeyD') ? 1 : 0) - (teclas.has('KeyA') ? 1 : 0),
    atacar: teclas.has('KeyJ'),
    defender: teclas.has('KeyK'),
    aparar: false,
    pegar: teclas.has('KeyF'),
  }
}

function lerComandosJ2() {
  return {
    mover: (teclas.has('ArrowRight') ? 1 : 0) - (teclas.has('ArrowLeft') ? 1 : 0),
    atacar: teclas.has('Numpad1'),
    defender: teclas.has('Numpad2'),
    aparar: false,
    pegar: teclas.has('Numpad3'),
  }
}

const hud = criarHudLuta(document.getElementById('hud'), ritmo, {
  iniciarPartida,
  trocarVisual: sincronizarTipos,
  aplicarConforto,
  pausar: largarTeclas,
  focarTela: () => tela.focus(),
})

sincronizarTipos()
aplicarConforto()

// Resolução adaptativa (idêntica a fase3/pagina.js)
let escala = 1, larg = 0, alt = 0
function medir() {
  const r = min(devicePixelRatio || 1, 1.5) * escala
  const w = max(320, (innerWidth * r) | 0) & ~1
  const h = max(200, (innerHeight * r) | 0) & ~1
  if (w === larg && h === alt) return
  larg = w; alt = h
  renderer.setSize(w, h, false)
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
  imagem.tamanho(w, h)
}
addEventListener('resize', medir)
medir()

// Câmera lateral que sempre enquadra os dois lutadores, aproxima um pouco nos golpes e NUNCA treme!
let camX = 0, camZ = 6.8, aprox = 0
let tempo = 0, triangulos = 0, chamadas = 0

function quadro(dt, desenhar = true) {
  dt = min(0.05, Number.isFinite(dt) && dt > 0 ? dt : 1 / 60)
  tempo += dt
  ritmo.atualizar(dt)

  let est = luta.estado
  if (!hud.pausado) {
    const c1 = lerComandosJ1()
    const c2 = ritmo.modo === 'dupla' ? lerComandosJ2() : rival.decidir(est, dt, 1)
    est = luta.passo(dt, c1, c2)
    tempoInicioRonda += dt

    for (const ev of est.eventos) {
      if (ev.tipo === 'acerto' || ev.tipo === 'aparou') {
        if (!ritmo.p.calmo) aprox = min(1, aprox + (ev.combo === 3 || ev.tipo === 'aparou' ? 0.85 : 0.42))
      } else if (ev.tipo === 'fim_ronda') {
        ritmo.registrarRonda(ev.vencedor, tempoInicioRonda)
        tempoInicioRonda = 0
        if (ritmo.modo === 'solo') {
          rival = new RivalLuta(ritmo.degrau, semente + est.ronda * 7)
          luta.definirAvisoExtra(1, rival.avisoExtra)
        }
      } else if (ev.tipo === 'fim_luta') {
        ritmo.registrarFimPartida(ev.vencedor)
      }
    }
    sons.atualizar(est, dt)
    luta.consumirEventos()
  }

  // Atualiza os 2 lutadores 3D + armas na mão + sinal de ajuda da raposa
  const [f0, f1] = est.lutadores
  const dist = abs(f1.x - f0.x)
  const rivalAvisa = ritmo.modo === 'solo' && f1.faseAtaque === 'aviso' && dist < 2.1
  const avisarApara = ritmo.mostraAvisoAparar && rivalAvisa && (f1.combo < 3 || f1.t >= 0.12)

  for (let lado = 0; lado < 2; lado++) {
    const f = est.lutadores[lado]
    const ativo = lado === 0 ? ritmo.tipo1 : ritmo.tipo2
    const mod = slots[lado][ativo]
    mod.grupo.position.set(f.x, 0, 0)
    mod.atualizar(tempo, dt, {
      ...f,
      sinalAviso: lado === 1 && ritmo.mostraSinalRival && rivalAvisa ? 1 : 0,
    })
    // Exibe o membro apanhado como arma na mão frontal
    mod.armas.forEach((a, idx) => { a.grupo.visible = Boolean(f.arma && f.arma.tipo === idx) })
  }

  // Atualiza membros soltos na bancada usando o pool pré-alocado
  for (let i = 0; i < poolMembros.length; i++) {
    const slot = poolMembros[i]
    const m = est.membros[i]
    if (!m) {
      slot.grp.visible = false
      continue
    }
    slot.grp.visible = true
    slot.grp.position.set(m.x, m.y, 0.08)
    slot.vars.forEach((v, tp) => {
      const ehB = tp === m.tipo && m.parte !== 'perna'
      const ehP = tp === m.tipo && m.parte === 'perna'
      v.braco.grupo.visible = ehB
      v.perna.grupo.visible = ehP
      if (ehB) v.braco.atualizar(tempo, dt, m)
      if (ehP) v.perna.atualizar(tempo, dt, m)
    })
  }

  // Público torcendo atrás da bancada (mais calmo no modo calmo)
  const velPub = ritmo.p.calmo ? 0.45 : 1.0
  for (const pi of pubInstancias) pi.atualizar(tempo * velPub)

  // Câmera lateral suave, enquadrando sempre os dois, aproximando um pouco nos golpes (nunca no modo calmo!)
  aprox *= exp(-dt * (ritmo.p.calmo ? 8 : 3.2))
  const alvoX = (f0.x + f1.x) * 0.5
  const alvoZ = max(5.6, min(8.6, 5.2 + dist * 0.62)) - (ritmo.p.calmo ? 0 : aprox * 0.62)
  const kCam = 1 - exp(-dt * (ritmo.p.calmo ? 3.2 : 6.0))
  camX += (alvoX - camX) * kCam
  camZ += (alvoZ - camZ) * kCam
  cam.position.set(camX, 1.52, camZ)
  cam.lookAt(camX, 0.82, 0)

  const brilhoF = (0.75 + 0.25 * (ritmo.p.brilho / 100)) * (ritmo.p.calmo ? 0.85 : 1)
  luz.atualizar(tempo, camX, brilhoF)
  imagem.fim.tinta.value.set(1.04, 1.0, 0.94).multiplyScalar(brilhoF)
  hud.atualizar(est, dt, avisarApara)

  if (!desenhar) return
  renderer.info.reset()
  imagem.desenhar(tempo, camZ)
  triangulos = renderer.info.render.triangles
  chamadas = renderer.info.render.calls
}

diz('Pronto para a luta!', 100)
quadro(1 / 60)
await renderer.compileAsync(cena, cam)
quadro(1 / 60)
if (abre) {
  abre.classList.add('sai')
  setTimeout(() => abre.remove(), 1150)
}

let ant = performance.now(), media = 16, conta = 0
renderer.setAnimationLoop((agora) => {
  const d = agora - ant
  ant = agora
  if (window.jogo?.pausa || document.hidden) return
  quadro(d / 1000)
  if (d < 200) media += (d - media) * 0.03
  if (++conta > 90) {
    if (media > 17.8 && escala > 0.62) { escala = max(0.62, escala * 0.92); conta = 0; medir() }
    else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() }
  }
})

if (import.meta.env.DEV) {
  window.jogo = {
    quadro,
    get luta() { return luta },
    pausa: false,
    cam,
    ritmo,
    hud,
    cena,
    renderer,
    get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } },
  }
}
