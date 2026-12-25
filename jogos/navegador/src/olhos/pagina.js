import { comando, olharBicho } from '../sistemas/comando.js'
// Página dos olhos de bicho: um bicho por visita, em primeira pessoa.
import * as T from 'three'
import { SOL, criarImagem } from '../fase1/luz.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { audioDaPagina } from '../conforto/audio.js'
import { criarHud, escolher } from './hud.js'
import { criarVisao } from './visao.js'
import { Passeio, retomar, guardar, FASES } from './ritmo.js'
import { criarSonsOlhos, preparar, acoes } from './sons.js'
import { giro } from './base.js'

const { min, max, exp, sin, cos, PI, abs } = Math, bicho = new URLSearchParams(location.search).get('bicho')
const abre = document.getElementById('abre'), diz = (t, p) => { if (import.meta.env.DEV) (window.tempos ??= []).push([t, performance.now() | 0]); document.getElementById('passo').textContent = t; abre.style.setProperty('--p', p + '%') }
if (!Object.hasOwn(FASES, bicho)) { abre.remove(); escolher(document.getElementById('escolha')); requestAnimationFrame(function menu(){ comando(1/60); requestAnimationFrame(menu) }) } else await jogar()

async function jogar() {
  const titulo = FASES[bicho].titulo; document.title = `O Segredo das Oito Ilhas • ${titulo}`; abre.querySelector('h1').textContent = titulo
  const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false }); tela.setAttribute('aria-label', titulo)
  renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(70, 1, .02, 420); cena.add(cam); diz('Encolhendo', 10); const base = { T, cena, renderer, dizer: diz }
  let jogo, mundo, olhar
  if (bicho === 'abelha') { const m = await import('./mundo-abelha.js'), { JogoAbelha } = await import('./abelha.js'); jogo = new JogoAbelha({ altura: m.altura, colisores: m.colisores }); mundo = await m.criarMundoAbelha({ ...base, jogo }); olhar = (await import('./pecas/abelha.js')).criarOlharAbelha(T) }
  if (bicho === 'esquilo') { const m = await import('./mundo-esquilo.js'), { JogoEsquilo } = await import('./esquilo.js'); jogo = new JogoEsquilo(); mundo = await m.criarMundoEsquilo({ ...base, jogo }); olhar = (await import('./pecas/esquilo.js')).criarOlharEsquilo(T) }
  if (bicho === 'peixe') { const m = await import('./mundo-peixe.js'), { JogoPeixe } = await import('./peixe.js'), pecas = { ...await import('./pecas/peixe.js'), ...await import('./pecas/lanterna.js') }; jogo = new JogoPeixe(); mundo = await m.criarMundoPeixe({ ...base, jogo, pecas }); olhar = pecas.criarOlharPeixe(T) }
  const m = jogo.mov, lista = m.lugar?.colisores ?? m.mapa.colisores; lista.push(...mundo.colisores)
  cam.add(olhar.grupo); olhar.grupo.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false } })
  const pref = preferencias(), passeio = new Passeio(jogo, pref), hud = criarHud(jogo, pref); if (pref.iniciado) retomar(passeio, ler(guardar(bicho)))
  const imagem = criarImagem(renderer, cena, cam), visao = criarVisao(renderer, imagem, cam, bicho, SOL), sons = audioDaPagina(pref, (mix) => criarSonsOlhos(mix, bicho), preparar, acoes); diz('Quase pronto', 90)

  // ---- teclas e rato
  const teclas = new Set(), novas = new Set(); let ratoX = 0, ratoY = 0, puxa = false
  const largar = () => { teclas.clear(); novas.clear(); ratoX = ratoY = 0; puxa = false }
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.altKey || e.metaKey || passeio.tela) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyV'].includes(e.code) && !e.target.closest?.('button,a')) e.preventDefault(); if (!e.repeat) novas.add(e.code); teclas.add(e.code) })
  addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', largar)
  tela.addEventListener('pointerdown', () => { puxa = true; tela.focus(); if (!passeio.tela) tela.requestPointerLock?.()?.catch?.(() => {}) }); addEventListener('pointerup', () => { puxa = false })
  addEventListener('pointermove', (e) => { if (document.pointerLockElement === tela || puxa) { ratoX += max(-90, min(90, e.movementX)); ratoY += max(-90, min(90, e.movementY)) } })
  const tem = (...l) => +l.some((k) => teclas.has(k)), nova = (...l) => l.some((k) => novas.has(k))
  function entrada(dt) {
    const [dx,dy] = olharBicho(dt)
    const e = {
      frente: tem('KeyW', 'ArrowUp') - tem('KeyS', 'ArrowDown'), vira: tem('KeyD', 'ArrowRight') - tem('KeyA', 'ArrowLeft'), sobe: tem('Space') - tem('KeyQ', 'KeyC'),
      olhaX: ratoX * .0024 + dx, olhaY: ratoY * .0022 + dy, sentido: teclas.has('KeyV'), agir: teclas.has('KeyF'), agiu: nova('KeyF'), salta: nova('Space'), voltar: nova('KeyR'),
      passoX: +nova('KeyD', 'ArrowRight') - +nova('KeyA', 'ArrowLeft'), passoY: +nova('KeyW', 'ArrowUp') - +nova('KeyS', 'ArrowDown'),
    }
    ratoX = ratoY = 0; novas.clear(); return e
  }
  const conforto = ligarGuia(passeio, tela, largar, () => { olho.pronto = false })

  // ---- resolução
  let escala = 1, larg = 0, alt = 0, congelado = false, tempo = 0
  function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); visao.tamanho(w, h); if (congelado) visao.desenhar(tempo, 3, jogo.sentido) }
  addEventListener('resize', medir); medir()

  // ---- olhos
  const olho = { pronto: false, y: 0, tomba: 0, ergue: 0, baixa: 0 }, est = {}, FOV = { abelha: 74, esquilo: 80, peixe: 78 }[bicho]
  function olhos(dt) {
    const p = m.pos, k = 1 - exp(-dt * 14), calmo = !!pref.calmo
    if (!olho.pronto) { olho.pronto = true; olho.y = p.y; olho.baixa = olho.ergue = olho.tomba = 0 }
    let altura = 0, balanco = 0, tomba = 0, levanta = 0, frente = 0
    if (bicho === 'esquilo') {
      const preso = m.estado === 'tronco'; altura = .30; olho.y += (p.y - olho.y) * (1 - exp(-dt * 20)); balanco = calmo ? 0 : min(1, m.velocidade / 4) * .022 * sin(m.fase * 5.7); levanta = preso ? .95 : 0; frente = preso ? -.10 : 0; tomba = -m.curva * .05
      olho.baixa += ((jogo.cava > 0 ? .75 : 0) - olho.baixa) * (1 - exp(-dt * 6))
    } else { olho.y = p.y; altura = .02; balanco = calmo ? 0 : .012 * sin(tempo * (bicho === 'abelha' ? 7 : 2.1)); tomba = -m.curva * (calmo ? .04 : .13); if (bicho === 'abelha') { altura = .1; olho.baixa += ((jogo.flor >= 0 ? .8 : 0) - olho.baixa) * (1 - exp(-dt * 5)) } }
    olho.ergue += (levanta - olho.ergue) * (1 - exp(-dt * 7)); olho.tomba += (tomba - olho.tomba) * k
    cam.position.set(p.x + sin(m.rumo) * frente, olho.y + altura + balanco, p.z + cos(m.rumo) * frente); cam.rotation.set(m.olha * (m.inclina ? 1 : .9) + olho.ergue - olho.baixa, m.rumo + PI, olho.tomba, 'YXZ')
    const abreFov = FOV + (calmo ? 0 : 5 * min(1, m.velocidade / 5)) + 5 * jogo.sentido; if (abs(cam.fov - abreFov) > .05) { cam.fov += (abreFov - cam.fov) * (1 - exp(-dt * 5)); cam.updateProjectionMatrix() }
    cam.updateMatrixWorld()
    const v = min(1, m.velocidade / 4)
    if (bicho === 'abelha') Object.assign(est, { voa: jogo.flor >= 0 ? 0 : 1, vel: v, vira: m.curva, polen: min(1, jogo.nectar / 3), pousa: jogo.flor >= 0 ? 1 : 0 })
    if (bicho === 'esquilo') Object.assign(est, { corre: m.noChao && m.estado !== 'tronco' ? v : 0, fase: m.fase, sobe: m.estado === 'tronco' ? 1 : 0, leva: jogo.leva >= 0 ? 1 : 0, cava: jogo.cava > 0 ? 1 : 0 })
    if (bicho === 'peixe') Object.assign(est, { nada: v, fase: m.fase, vira: m.curva, parado: 1 - v })
    olhar.atualizar(tempo, dt, est)
  }

  let triangulos = 0, chamadas = 0
  function quadro(dt, desenhar = true) {
  if (comando(dt, jogo, passeio)) return
    dt = min(dt, .05); passeio.tempo(dt); conforto(); congelado = !!passeio.tela && triangulos > 0; if (passeio.tela && document.pointerLockElement) document.exitPointerLock()
    if (congelado) { hud.atualizar(jogo, 0, passeio); sons.congelar(passeio.som, passeio.tela === 'lago'); passeio.som = ''; return }
    tempo += dt; const semente = jogo.semente; jogo.passo(dt, entrada(dt)); passeio.observar(dt); passeio.festa = false
    for (const v of jogo.eventos) if (v.tipo === 'voltar' || v.tipo === 'inicio' || v.tipo === 'folhas') { hud.escurecer(); olho.pronto = false }
    jogo.eventos.length = 0; hud.atualizar(jogo, dt, passeio); sons.atualizar(jogo, dt); if (passeio.som) { sons.tocar(passeio.som); passeio.som = '' }
    olhos(dt); mundo.atualizar(pref.calmo ? tempo * .6 : tempo, dt, jogo, cam, alt); if (jogo.ondas) visao.ondas(jogo.sentido > .02 ? jogo.ondas(jogo.tempo) : [])
    imagem.fim.tinta.value.setScalar(.78 + .22 * pref.brilho / 100); imagem.fim.forca.value = pref.calmo ? 0 : .35 * pref.desfoque / 100 * (1 - jogo.sentido)
    if (desenhar) { renderer.info.reset(); visao.desenhar(tempo, 1.6, jogo.sentido); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
  }
  quadro(1 / 60); await renderer.compileAsync(cena, cam); quadro(1 / 60); diz('Pronto', 100)
  abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()
  let ant = performance.now(), media = 14, conta = 0
  renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() } } })
  if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, cam, cena, renderer, imagem, visao, mundo, olhar, teclas, T, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }
}
