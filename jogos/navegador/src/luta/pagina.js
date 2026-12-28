import { comando, impacto as pulsar } from '../sistemas/comando.js'
// Página principal da Luta de Legumes (minijogo da feira de Valdora — O Segredo das Oito Ilhas).
// Câmera próxima (lutadores ~metade da altura da tela), preview 3D respirando ao lado do menu,
// público variado com alguns sentados em potes reagindo aos golpes, impacto físico sem clarões
// (achatar/esticar, lascas e gotinhas em pool fixo, hit-stop curto) e fundo suavemente desfocado.
import * as T from 'three'
import { criarImagem } from '../fase1/luz.js'
import { criarLuz } from './luz.js'
import { criarPecas } from './pecas.js'
import { Luta } from './regras.js'
import { RivalLuta } from './rival.js'
import { RitmoLuta } from './ritmo.js'
import { criarHudLuta } from './hud.js'
import { criarSonsLuta } from './sons.js'

const { min, max, abs, exp, sin, cos, atan2, PI } = Math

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
const cam = new T.PerspectiveCamera(36, innerWidth / innerHeight, 0.2, 65)
cam.position.set(-0.78, 0.96, 3.25)
cam.lookAt(-0.78, 0.68, 0)

const luz = criarLuz(cena, renderer)
const imagem = criarImagem(renderer, cena, cam)
const ritmo = new RitmoLuta()
const sons = criarSonsLuta(ritmo.p)

diz('Arrumando a cozinha da feira', 30)
const pecas = criarPecas(T, { brilho: ritmo.p.calmo ? 0.65 : 1 })
const bancada = pecas.bancada()
cena.add(bancada.grupo)

// Público variado em tamanhos, alturas e distância, com 4 sentados em potes/caixote atrás da tábua
diz('Chamando os legumes da feira', 55)
const pubTipos = [0, 1, 2].map((tipo) => pecas.publico(tipo))
const pubInstancias = []
const posPublico = []

// 4 espectadores empoleirados nos potes e no caixote expostos por bancada.assentosPublico
const assentos = bancada.assentosPublico || []
assentos.forEach((a, i) => {
  posPublico.push({
    x: a.x,
    y: a.y,
    z: a.z,
    tipo: i % 3,
    fase: (i * 0.29 + 0.11) % 1,
    sx: 0.84 + (i % 3) * 0.10,
    sy: 0.82 + ((i + 1) % 3) * 0.11,
  })
})

// 16 espectadores espalhados em duas profundidades variadas atrás da tábua (sem encostar nos potes)
const posChao = [
  [-3.85, -1.56, 0.88, 0.86], [-3.25, -2.35, 1.12, 1.16], [-2.78, -1.64, 0.76, 0.80], [-2.12, -2.48, 1.06, 1.02],
  [-1.65, -1.58, 0.94, 0.96], [-1.05, -2.30, 1.18, 1.12], [-0.52, -1.68, 0.78, 0.84], [-0.04, -2.52, 1.04, 1.08],
  [0.52, -1.62, 0.92, 0.90], [1.08, -2.38, 1.14, 1.18], [1.62, -1.56, 0.80, 0.84], [2.15, -2.44, 1.08, 1.02],
  [2.72, -1.66, 0.96, 0.94], [3.22, -2.32, 1.10, 1.14], [3.68, -1.58, 0.82, 0.86], [0.22, -1.96, 0.86, 0.82],
]
posChao.forEach(([x, z, sx, sy], i) => {
  posPublico.push({
    x,
    y: -0.10, // assente no tampo de pedra atrás da tábua
    z,
    tipo: (i + 1) % 3,
    fase: ((i + 4) * 0.37) % 1,
    sx,
    sy,
  })
})

const _mat4 = new T.Matrix4()
const _quat = new T.Quaternion()
const _eixoY = new T.Vector3(0, 1, 0)
const _pos = new T.Vector3()
const _esc = new T.Vector3()
const _euler = new T.Euler()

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
      // Vira suavemente em direção ao centro da tábua de corte
      const yaw = atan2(-it.x * 0.45, -it.z)
      _quat.setFromAxisAngle(_eixoY, yaw)
      _esc.set(it.sx, it.sy, it.sx)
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
const slots = [0, 1].map(() => {
  return [0, 1, 2, 3].map((tp) => {
    const l = pecas.lutador(tp)
    l.grupo.visible = false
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
})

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

// Pool fixo de lascas e gotinhas de impacto (1 chamada de desenho, ZERO criações em quadro()!)
const MAX_LASCAS = 32
const geoLasca = new T.IcosahedronGeometry(0.044, 1)
const matLasca = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.04 })
const imLascas = new T.InstancedMesh(geoLasca, matLasca, MAX_LASCAS)
imLascas.name = 'lascas-impacto'
imLascas.frustumCulled = false
imLascas.count = 0
const _corLasca = new T.Color(0xffffff)
for (let i = 0; i < MAX_LASCAS; i++) imLascas.setColorAt(i, _corLasca)
if (imLascas.instanceColor) imLascas.instanceColor.needsUpdate = true
cena.add(imLascas)

const CORES_LASCAS = [
  [0xd9b372, 0xf0dfad], // Batata
  [0xe87d2c, 0xf5ad52], // Cenoura
  [0x7e489e, 0xd8cce6], // Beringela
  [0xe68928, 0xf6c458], // Abóbora
]
const particulas = Array.from({ length: MAX_LASCAS }, () => ({
  viva: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, esc: 1, vida: 0, vidaMax: 0.5, cor: 0xffffff,
}))
let sementePart = 19

function randPart() {
  sementePart = (sementePart * 1664525 + 1013904223) >>> 0
  return sementePart / 4294967296
}

function soltarLascas(x, y, tipo, qtd, ehApara = false) {
  if (ritmo.p.calmo) return
  const paleta = CORES_LASCAS[tipo % 4]
  let soltas = 0
  for (let i = 0; i < MAX_LASCAS && soltas < qtd; i++) {
    const p = particulas[i]
    if (p.viva) continue
    const ang = randPart() * PI * 2
    const vel = 1.4 + randPart() * 2.1
    p.viva = true
    p.x = x + (randPart() - 0.5) * 0.18
    p.y = y + (randPart() - 0.5) * 0.18
    p.z = 0.08 + (randPart() - 0.5) * 0.16
    p.vx = cos(ang) * vel
    p.vy = 1.6 + randPart() * 2.4
    p.vz = (randPart() - 0.35) * 1.4
    p.rx = randPart() * 6
    p.ry = randPart() * 6
    p.esc = 0.65 + randPart() * 0.75
    p.vidaMax = 0.42 + randPart() * 0.30
    p.vida = p.vidaMax
    p.cor = ehApara ? (soltas % 2 ? 0xc2eedc : 0xffe49c) : paleta[soltas % 2]
    soltas++
  }
}

function atualizarLascas(dt) {
  let ativos = 0
  for (let i = 0; i < MAX_LASCAS; i++) {
    const p = particulas[i]
    if (!p.viva) continue
    p.vida -= dt
    if (p.vida <= 0) { p.viva = false; continue }
    p.vy -= 9.2 * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.z += p.vz * dt
    if (p.y < 0.03) { p.y = 0.03; p.vy = abs(p.vy) * 0.35; p.vx *= 0.75; p.vz *= 0.75 }
    p.rx += dt * 7
    p.ry += dt * 5
    const f = max(0.01, p.vida / p.vidaMax)
    _pos.set(p.x, p.y, p.z)
    _euler.set(p.rx, p.ry, 0)
    _quat.setFromEuler(_euler)
    _esc.set(p.esc * f * 1.25, p.esc * f * 0.78, p.esc * f * 0.95)
    _mat4.compose(_pos, _quat, _esc)
    imLascas.setMatrixAt(ativos, _mat4)
    _corLasca.setHex(p.cor)
    imLascas.setColorAt(ativos, _corLasca)
    ativos++
  }
  imLascas.count = ativos
  if (ativos > 0) {
    imLascas.instanceMatrix.needsUpdate = true
    if (imLascas.instanceColor) imLascas.instanceColor.needsUpdate = true
  }
}

// Estado da luta, rival e impacto físico
let semente = 101
let rival = new RivalLuta(ritmo.degrau, semente, ritmo.tipo2)
let luta = new Luta({ tipo1: ritmo.tipo1, tipo2: ritmo.tipo2, avisoExtra2: ritmo.modo === 'solo' ? rival.avisoExtra : 0 })
let tempoInicioRonda = 0
let hitStop = 0
let empolgaPub = 0
// Fim de ronda: câmera lenta curta e aproximação a quem ganhou (nunca no modo calmo)
let lento = 0
let vencedor = -1
const impacto = [0, 0]
const estica = [0, 0]

let hud = null

function sincronizarTipos() {
  const ehMenu = !hud || hud.tela === 'escolha'
  for (let lado = 0; lado < 2; lado++) {
    const ativo = lado === 0 ? ritmo.tipo1 : ritmo.tipo2
    const mostrarLado = !(ehMenu && ritmo.modo === 'solo' && lado === 1)
    slots[lado].forEach((m, tp) => {
      m.grupo.visible = mostrarLado && tp === ativo
      if (ehMenu) m.armas.forEach((a) => { a.grupo.visible = false })
    })
  }
}

function aplicarConforto() {
  document.body.classList.toggle('calmo', ritmo.p.calmo)
  // Fundo da cozinha suavemente desfocado atrás dos lutadores (sem desfoque no modo calmo)
  imagem.fim.forca.value = ritmo.p.calmo ? 0 : 14.5
  for (const pi of pubInstancias) {
    for (const im of pi.meshes) im.count = ritmo.p.calmo ? max(2, Math.floor(pi.total / 3)) : pi.total
  }
  if (ritmo.p.calmo) {
    hitStop = 0
    empolgaPub = 0
    for (const p of particulas) p.viva = false
    imLascas.count = 0
  }
  if (ritmo.modo === 'solo') {
    rival = new RivalLuta(ritmo.degrau, semente, ritmo.tipo2)
    luta.definirAvisoExtra(1, rival.avisoExtra)
  }
}

function iniciarPartida() {
  semente += 17
  ritmo.novaPartida()
  rival = new RivalLuta(ritmo.degrau, semente, ritmo.tipo2)
  luta = new Luta({
    tipo1: ritmo.tipo1,
    tipo2: ritmo.tipo2,
    avisoExtra2: ritmo.modo === 'solo' ? rival.avisoExtra : 0,
  })
  tempoInicioRonda = 0
  hitStop = 0
  empolgaPub = 0
  lento = 0
  vencedor = -1
  impacto[0] = 0; impacto[1] = 0
  estica[0] = 0; estica[1] = 0
  for (const p of particulas) p.viva = false
  imLascas.count = 0
  sincronizarTipos()
  aplicarConforto()
}

// Entradas por teclado — solta TODAS as teclas ao perder foco!
const teclas = new Set()
function largarTeclas() { teclas.clear() }
window.addEventListener('keydown', (e) => {
  if (hud && !hud.pausado && ['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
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

hud = criarHudLuta(document.getElementById('hud'), ritmo, {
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

// Câmera próxima sem tremor (no menu foca o lutador escolhido em 3D à direita; na luta enquadra os dois)
let camX = -0.78, camY = 0.96, camZ = 3.25, aprox = 0
let tempo = 0, triangulos = 0, chamadas = 0

function quadro(dt, desenhar = true) {
  if (comando(dt, luta.estado, ritmo, hud.pausado)) return
  dt = min(0.05, Number.isFinite(dt) && dt > 0 ? dt : 1 / 60)
  lento = max(0, lento - dt)
  if (lento > 0 && !hud.pausado && !ritmo.p.calmo) dt *= 0.32
  tempo += dt
  ritmo.atualizar(dt)

  const ehMenu = hud.tela === 'escolha'
  let est = luta.estado

  if (!hud.pausado) {
    if (hitStop > 0 && !ritmo.p.calmo) {
      hitStop = max(0, hitStop - dt)
    } else {
      const c1 = lerComandosJ1()
      const c2 = ritmo.modo === 'dupla' ? lerComandosJ2() : rival.decidir(est, dt, 1)
      est = luta.passo(dt, c1, c2)
      tempoInicioRonda += dt

      for (const ev of est.eventos) {
        if (ev.tipo === 'acerto') {
          pulsar(ritmo.p, ev.defensor === 0)
          const forte = ev.combo === 3
          impacto[ev.defensor] = min(1, impacto[ev.defensor] + (ritmo.p.calmo ? 0.36 : (forte ? 0.95 : 0.62)))
          estica[ev.atacante] = min(1, estica[ev.atacante] + (ritmo.p.calmo ? 0.20 : (forte ? 0.72 : 0.45)))
          if (!ritmo.p.calmo) {
            hitStop = max(hitStop, forte ? 0.068 : 0.042)
            aprox = min(1, aprox + (forte ? 0.78 : 0.36))
            empolgaPub = min(1, empolgaPub + (forte ? 0.95 : 0.52))
            const alvoF = est.lutadores[ev.defensor]
            soltarLascas(alvoF.x, 0.74, ev.defensor === 0 ? ritmo.tipo1 : ritmo.tipo2, forte ? 10 : 6, false)
          }
        } else if (ev.tipo === 'defendeu') {
          impacto[ev.defensor] = min(1, impacto[ev.defensor] + (ritmo.p.calmo ? 0.16 : 0.32))
        } else if (ev.tipo === 'aparou') {
          estica[ev.defensor] = min(1, estica[ev.defensor] + (ritmo.p.calmo ? 0.25 : 0.75))
          impacto[ev.atacante] = min(1, impacto[ev.atacante] + (ritmo.p.calmo ? 0.30 : 0.68))
          if (!ritmo.p.calmo) {
            hitStop = max(hitStop, 0.058)
            aprox = min(1, aprox + 0.75)
            empolgaPub = min(1, empolgaPub + 0.92)
            const alvoF = est.lutadores[ev.atacante]
            soltarLascas(alvoF.x, 0.78, ev.atacante === 0 ? ritmo.tipo1 : ritmo.tipo2, 8, true)
          }
        } else if (ev.tipo === 'membro_solto') {
          if (!ritmo.p.calmo) {
            empolgaPub = 1
            soltarLascas(ev.x, 0.68, ev.vitima === 0 ? ritmo.tipo1 : ritmo.tipo2, 9, false)
          }
        } else if (ev.tipo === 'inicio_ronda') {
          vencedor = -1
        } else if (ev.tipo === 'fim_ronda') {
          vencedor = ev.vencedor
          lento = ritmo.p.calmo ? 0 : 0.85
          empolgaPub = ritmo.p.calmo ? 0 : 1
          ritmo.registrarRonda(ev.vencedor, tempoInicioRonda)
          tempoInicioRonda = 0
          if (ritmo.modo === 'solo') {
            rival = new RivalLuta(ritmo.degrau, semente + est.ronda * 7, ritmo.tipo2)
            luta.definirAvisoExtra(1, rival.avisoExtra)
          }
        } else if (ev.tipo === 'fim_luta') {
          ritmo.registrarFimPartida(ev.vencedor)
        }
      }
      sons.atualizar(est, dt)
      luta.consumirEventos()
    }
  }

  // Decaimento suave do achatar/esticar e da animação da plateia
  const decImp = exp(-dt * 9.5)
  const decEst = exp(-dt * 8.5)
  impacto[0] *= decImp; impacto[1] *= decImp
  estica[0] *= decEst; estica[1] *= decEst
  empolgaPub *= exp(-dt * 2.2)

  // Atualiza os lutadores 3D (modo preview respirando no menu, ou luta com rotação ~30° para a câmera)
  const [f0, f1] = est.lutadores
  const dist = abs(f1.x - f0.x)
  const rivalAvisa = !ehMenu && ritmo.modo === 'solo' && f1.faseAtaque === 'aviso' && dist < 2.2
  const avisarApara = ritmo.mostraAvisoAparar && rivalAvisa && (f1.combo < 3 || f1.t >= 0.12)

  if (ehMenu) {
    const mod0 = slots[0][ritmo.tipo1]
    mod0.grupo.position.set(ritmo.modo === 'dupla' ? -0.34 : 0.08, 0, 0.14)
    mod0.atualizar(tempo, dt, { pose: 'parado', vira: 1, humor: 1, preview: true })
    if (ritmo.modo === 'dupla') {
      const mod1 = slots[1][ritmo.tipo2]
      mod1.grupo.position.set(0.56, 0, 0.14)
      mod1.atualizar(tempo + 0.9, dt, { pose: 'parado', vira: -1, humor: 1, preview: true })
    }
    for (const s of poolMembros) s.grp.visible = false
  } else {
    for (let lado = 0; lado < 2; lado++) {
      const f = est.lutadores[lado]
      const ativo = lado === 0 ? ritmo.tipo1 : ritmo.tipo2
      const mod = slots[lado][ativo]
      mod.grupo.position.set(f.x, 0, 0)
      mod.atualizar(tempo, dt, {
        ...f,
        impacto: impacto[lado],
        estica: estica[lado],
        sinalAviso: lado === 1 && ritmo.mostraSinalRival && rivalAvisa ? 1 : 0,
      })
      mod.armas.forEach((a, idx) => { a.grupo.visible = Boolean(f.arma && f.arma.tipo === idx) })
    }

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
  }

  atualizarLascas(dt)

  // Público torcendo atrás da bancada (reage aos golpes; no modo calmo só balança de leve)
  const velPub = ritmo.p.calmo ? 0.42 : 1.0
  const animPub = ritmo.p.calmo ? 0 : empolgaPub
  for (const pi of pubInstancias) pi.atualizar(tempo * velPub, animPub)

  // Câmera próxima (~metade da altura da tela para os lutadores), sem tremor e sem aproximação no modo calmo
  aprox *= exp(-dt * (ritmo.p.calmo ? 8 : 3.4))
  let alvoX, alvoY, alvoZ, olhaY
  if (ehMenu) {
    alvoX = -0.78
    alvoY = 0.96
    alvoZ = ritmo.modo === 'dupla' ? 3.55 : 3.15
    olhaY = 0.68
  } else {
    alvoX = (f0.x + f1.x) * 0.5
    alvoY = 1.04
    alvoZ = max(3.95, min(5.45, 3.05 + dist * 0.62)) - (ritmo.p.calmo ? 0 : aprox * 0.34)
    olhaY = 0.72
  }
  if (!ehMenu && vencedor >= 0 && lento <= 0) {
    alvoX = est.lutadores[vencedor].x * 0.72 + alvoX * 0.28
    alvoZ = ritmo.p.calmo ? alvoZ : 3.7
  }
  const kCam = 1 - exp(-dt * (ritmo.p.calmo ? 3.5 : 6.5))
  camX += (alvoX - camX) * kCam
  camY += (alvoY - camY) * kCam
  camZ += (alvoZ - camZ) * kCam
  cam.position.set(camX, camY, camZ)
  cam.lookAt(camX, olhaY, 0)

  const brilhoF = (0.76 + 0.24 * (ritmo.p.brilho / 100)) * (ritmo.p.calmo ? 0.86 : 1)
  luz.atualizar(tempo, camX, brilhoF)
  imagem.fim.tinta.value.set(1.03, 1.0, 0.94).multiplyScalar(brilhoF)
  hud.atualizar(est, dt, avisarApara)

  if (!desenhar) return
  renderer.info.reset()
  // Mantém lutadores e tábua totalmente nítidos, desfocando suavemente a cozinha ao fundo
  const focoFundo = (camZ + 0.72) / 3.2
  imagem.desenhar(tempo, focoFundo)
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
