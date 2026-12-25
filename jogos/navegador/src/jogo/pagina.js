import { comando } from '../sistemas/comando.js'
// Entrada do jogo: a ilha-maquete, onde se escolhe a fase ou um passeio.
import * as T from 'three'
import { criarLuz, criarImagem } from '../fase1/luz.js'
import { criarMaquete } from './maquete.js'
import { LUGARES, PASSEIOS, casaDe } from './lugares.js'
import { lerJogo, continuar, comecou, copiar, repor } from './registo.js'
import { preferencias } from '../conforto/regras.js'
import { icone } from '../conforto/arte.js'
import './jogo.css'

const { min, max, exp, atan2, sin, cos, PI, abs } = Math, $ = (s) => document.querySelector(s)
const tela = $('#tela'), hud = $('#hud'), abre = $('#abre'), pref = preferencias()
document.body.classList.toggle('calmo', pref.calmo)
const renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), cam = new T.PerspectiveCamera(34, innerWidth / innerHeight, .5, 400)
const luz = criarLuz(cena, renderer), imagem = criarImagem(renderer, cena, cam); cena.fog.density = .0014
// Céu próprio: visto de cima, o das fases fica cinzento abaixo do horizonte.
const tons = { noite: { value: 0 } }
const ceu = new T.Mesh(new T.SphereGeometry(10, 32, 24), new T.ShaderMaterial({ uniforms: tons, side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
  fragmentShader: `varying vec3 d; uniform float noite; void main(){ vec3 n=normalize(d); float h=n.y;
    vec3 dia=mix(vec3(.16,.40,.62),mix(vec3(.98,.80,.58),vec3(.30,.58,.84),smoothstep(-.02,.2,h)),smoothstep(-.5,.02,h));
    vec3 esc=mix(vec3(.05,.09,.19),mix(vec3(.24,.22,.38),vec3(.04,.07,.17),smoothstep(-.12,.25,h)),smoothstep(-.7,-.08,h));
    gl_FragColor=vec4(mix(dia,esc,noite),1.); }` }))
ceu.frustumCulled = false; ceu.renderOrder = -4; luz.ceu.visible = false; cena.add(ceu)
const S = luz.sol.shadow.camera; Object.assign(S, { left: -34, right: 34, top: 34, bottom: -34 }); S.updateProjectionMatrix(); luz.hemi.intensity = 1.7
const maquete = criarMaquete(cena)

let estado = lerJogo(), escolhido = LUGARES.indexOf(continuar(estado)), tempo = 0
hud.innerHTML = `<div class="marcas"></div>
  <div class="titulo"><h1>O Segredo das Oito Ilhas</h1><p></p></div>
  <section class="lugar" aria-live="polite"><small></small><h2></h2><p></p><div class="linha"><button data-ir="-1" aria-label="Lugar anterior">←</button><button class="principal" data-cmd="entrar"></button><button data-cmd="casa">Casa</button><button data-ir="1" aria-label="Lugar seguinte">→</button></div></section>
  <nav class="passeios"><h3>Passeios, sem ordem</h3>${PASSEIOS.map((p) => `<button data-pagina="${p.pagina}">${icone(p.desenho)}${p.nome}</button>`).join('')}</nav>
  <div class="copia"><button data-cmd="copiar">Guardar cópia</button><button data-cmd="abrir">Usar uma cópia</button><input type="file" accept=".json,application/json" hidden></div>
  <div class="recado" role="status"></div>
  <div class="confirma" hidden><div role="dialog" aria-modal="true"><h2>Usar esta cópia?</h2><p>O que está gravado agora neste computador será trocado pelo que está no arquivo.</p><div class="linha"><button data-cmd="nao" class="principal">Deixar como está</button><button data-cmd="sim">Usar a cópia</button></div></div></div>`
const marcas = LUGARES.map((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.title = l.nome; b.setAttribute('aria-label', l.nome); b.onclick = () => i === escolhido ? entrar() : escolher(i); $('.marcas').append(b); return b })
let espera = '', somRecado = 0
const recado = (t) => { $('.recado').textContent = t; somRecado = 4 }
function desenhar() {
  const l = LUGARES[escolhido], feita = estado.feitas.includes(l.id)
  $('.titulo p').textContent = estado.feitas.length ? `${estado.feitas.length} de ${LUGARES.length} aventuras completas` : 'Escolha por onde começar'
  $('.lugar small').textContent = `${escolhido + 1} de ${LUGARES.length}${feita ? ' • completa' : comecou(l) ? ' • a meio do caminho' : ''}`
  $('.lugar h2').textContent = l.nome; $('.lugar p').textContent = l.frase
  $('[data-cmd=entrar]').textContent = (feita ? 'Visitar' : comecou(l) ? 'Continuar' : 'Entrar') + ' ↵'
  $('[data-cmd=casa]').hidden = !casaDe(l.id)
  marcas.forEach((b, i) => { b.className = (i === escolhido ? 'aqui ' : '') + (estado.feitas.includes(LUGARES[i].id) ? 'feita' : ''); b.textContent = estado.feitas.includes(LUGARES[i].id) && i !== escolhido ? '✓' : i + 1 })
}
function escolher(i) { escolhido = (i + LUGARES.length) % LUGARES.length; desenhar() }
function entrar() { location.href = LUGARES[escolhido].pagina }
const fecha = () => { espera = ''; $('.confirma').hidden = true; tela.focus() }
hud.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return
  const d = b.dataset
  if (d.ir) escolher(escolhido + Number(d.ir))
  else if (d.pagina) location.href = d.pagina
  else if (d.cmd === 'entrar') entrar()
  else if (d.cmd === 'casa') location.href = casaDe(LUGARES[escolhido].id)
  else if (d.cmd === 'copiar') {
    const u = URL.createObjectURL(new Blob([copiar()], { type: 'application/json' })), a = document.createElement('a')
    a.href = u; a.download = 'oito-ilhas-copia.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); recado('Cópia guardada nos downloads')
  } else if (d.cmd === 'abrir') $('.copia input').click()
  else if (d.cmd === 'nao') fecha()
  else if (d.cmd === 'sim') { const n = repor(espera); fecha(); if (n) { estado = lerJogo(); escolhido = LUGARES.indexOf(continuar(estado)); desenhar() } recado(n ? 'Cópia pronta para jogar' : 'Este arquivo não é uma cópia do jogo') }
})
$('.copia input').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; espera = f.size < 4e6 ? await f.text() : ''; $('.confirma').hidden = false; $('[data-cmd=nao]').focus() }
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (!$('.confirma').hidden) { if (e.code === 'Escape') fecha(); return }
  if (['ArrowRight', 'ArrowDown', 'KeyD'].includes(e.code)) { e.preventDefault(); escolher(escolhido + 1) }
  else if (['ArrowLeft', 'ArrowUp', 'KeyA'].includes(e.code)) { e.preventDefault(); escolher(escolhido - 1) }
  else if (e.code === 'Enter' && !e.repeat && !document.activeElement?.closest?.('#hud button')) entrar()
})
// Ao voltar com o botão do navegador, a página pode vir da memória com o registo antigo.
addEventListener('pageshow', (e) => { if (e.persisted) { estado = lerJogo(); desenhar() } })
let arrasta = null, giroMao = 0
tela.addEventListener('pointerdown', (e) => { arrasta = e.clientX; if (e.isTrusted) tela.setPointerCapture(e.pointerId) })
tela.addEventListener('pointermove', (e) => { if (arrasta !== null) { giroMao -= (e.clientX - arrasta) * .005; arrasta = e.clientX } })
tela.addEventListener('pointerup', () => { arrasta = null })

let escala = 1, larg = 0, alt = 0
function medir() {
  const r = min(devicePixelRatio || 1, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1
  if (w === larg && h === alt) return
  larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h)
}
addEventListener('resize', medir); medir()

// A luz acompanha a hora do relógio: manhã clara, tarde dourada, noite azul com janelas acesas.
const hora = new Date().getHours() + new Date().getMinutes() / 60
const passo = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const luzDaHora = { noite: 1 - passo(5.5, 8, hora) * (1 - passo(17.5, 20.5, hora)) }
const v = new T.Vector3(), alvo = new T.Vector3(0, 2.6, 0)
let giro = null, chamadas = 0, triangulos = 0
function quadro(dt, mostra = true) {
  if (comando(dt)) return
  dt = min(.05, dt); tempo += dt
  const l = LUGARES[escolhido], centro = l.id === 'geada', quer = (centro ? .5 : atan2(l.x, l.z)) + giroMao
  giroMao *= arrasta === null ? exp(-dt * .5) : 1
  if (giro === null) giro = quer
  let d = quer - giro; d -= Math.round(d / (2 * PI)) * 2 * PI; giro += d * (1 - exp(-dt * (pref.calmo ? 1.1 : 2.2)))
  const g = giro + .05 * sin(tempo * .13), k = 1 - exp(-dt * 2.2), D = max(1, 1.62 / cam.aspect)
  v.set(l.x * .3, 1.6 + (l.alto ? 2.4 : 0), l.z * .3); alvo.lerp(v, mostra === 'ja' ? 1 : k)
  cam.position.set(sin(g) * 54 * D, 26 * D, cos(g) * 54 * D); cam.lookAt(alvo)
  maquete.atualizar(tempo, dt, { calmo: pref.calmo, noite: luzDaHora.noite })
  luz.atualizar(tempo, v.set(0, 0, 0), cam)
  const n = tons.noite.value = luzDaHora.noite; luz.sol.intensity = 7.6 - 5.6 * n; imagem.fim.tinta.value.set(1 - .42 * n, 1 - .3 * n, 1 - .08 * n); imagem.fim.forca.value = pref.calmo ? 0 : 1.1
  if (somRecado > 0 && (somRecado -= dt) <= 0) $('.recado').textContent = ''
  if (!mostra) return
  cam.updateMatrixWorld()
  marcas.forEach((b, i) => {
    maquete.marca(LUGARES[i].id, v); const atras = (v.x * sin(g) + v.z * cos(g)) < -5
    v.project(cam); const m = i === escolhido ? 26 : 20
    b.style.transform = `translate(${((v.x * .5 + .5) * innerWidth - m).toFixed(1)}px,${((-v.y * .5 + .5) * innerHeight - m).toFixed(1)}px)`; b.style.opacity = atras && i !== escolhido ? .5 : 1; b.style.zIndex = i === escolhido ? 3 : atras ? 1 : 2
  })
  renderer.info.reset(); imagem.desenhar(tempo, 17); chamadas = renderer.info.render.calls; triangulos = renderer.info.render.triangles
}
desenhar(); quadro(1 / 60, 'ja'); await renderer.compileAsync(cena, cam); quadro(1 / 60, 'ja')
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1200); tela.focus()
let ant = performance.now(), media = 16, conta = 0
renderer.setAnimationLoop((agora) => {
  const d = agora - ant; ant = agora; if (document.hidden || window.jogo?.pausa) return
  quadro(d / 1000); if (d < 200) media += (d - media) * .03
  if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() } }
})
if (import.meta.env.DEV) window.jogo = { quadro, pausa: false, cena, cam, imagem, luzDaHora, escolher, get medida() { return { fps: 1000 / media, escala, larg, alt, chamadas, triangulos } } }
