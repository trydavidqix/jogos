// Página da fase 3: junta luz da água, fundo, lugares, lavagem, regras e herói num só ciclo.
import * as T from 'three'
import { criarLuz, COR_SOL } from './luz3.js'
import { criarImagem, SOL } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { criarCamera } from '../fase1/camera.js'
import { desfaz } from '../fase2/desfaz.js'
import { criarFundo } from './fundo3.js'
import { criarLugares } from './lugares.js'
import { criarAgua } from './agua.js'
import { criarLavar } from './lavar.js'
import { criarSala } from './sala3.js'
import { criarPortao } from './portao3.js'
import { criarCriaturas } from './criaturas3.js'
import { criarHud } from './hud.js'
import { JogoFase3, tecto } from './jogo.js'
import * as P from './plano.js'
import { ligarMochila } from '../mochila/ligar.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { criarArticulacao } from '../heroi/articula.js'
import { criarNado } from '../heroi/nado.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { Passeio, retomar, SAVE } from './ritmo.js'

const { min, max, exp, atan2, sin, cos, PI } = Math, IDADE = 2, suave = P.suave
const abre = document.getElementById('abre'), passoTexto = document.getElementById('passo'), diz = (t, p) => { passoTexto.textContent = t; abre.style.setProperty('--p', p + '%') }, folga = () => new Promise((r) => setTimeout(r))
const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), luz = criarLuz(cena, renderer); diz('Enchendo o mar', 10)
const chegaHeroi = carregarHeroi(renderer, IDADE), M = await carregarMateriais(renderer); diz('Plantando os corais', 30); await folga()
const fundo = await criarFundo(cena, M); diz('Acordando as medusas', 60); await folga()
const lugares = criarLugares(T, M, {}); cena.add(lugares.grupo); diz('Assentando as pastilhas', 75); await folga()
const agua = criarAgua(T, { sol: SOL, corSol: COR_SOL }); cena.add(agua.grupo); const lavar = criarLavar(T); cena.add(lavar.grupo); const sala = criarSala(M); cena.add(sala.grupo); const portao = criarPortao(M); cena.add(portao.grupo); const bichos = criarCriaturas(); cena.add(bichos.grupo); desfaz(lugares.grupo)
const heroi = await chegaHeroi, colisores = [...fundo.colisores, ...lugares.colisores], jogo = new JogoFase3({ colisores }), pref = preferencias(), hud = criarHud(document.getElementById('hud'), pref), passeio = new Passeio(jogo, pref)
const retomou = pref.iniciado && retomar(passeio, ler(SAVE))
const chaoCam = (x, z) => P.naSala(x, z) ? max(P.altura(x, z), P.SALA.chao - 3.4) : P.altura(x, z)
const vista = criarCamera(tela, colisores, chaoCam, (x, z) => P.naSala(x, z) ? P.SALA.teto - 1 : tecto(x, z) + 1.2, 2.2), { cam } = vista, imagem = criarImagem(renderer, cena, cam)
cena.add(heroi.modelo); heroi.cana(false); heroi.modelo.traverse((o) => { if (o.isMesh) o.castShadow = true }); const corpo = criarArticulacao(heroi), nado = criarNado(heroi), osCabeca = heroi.ossos('cabeca'); let mira = 0
const brilho = new T.PointLight(0xffe2b8, 0, 7, 1.5); cena.add(brilho) // as pérolas que ele leva
const NL = 5, pontos = Array.from({ length: NL }, () => { const l = new T.PointLight(0xffa04a, 0, 10, 1.7); cena.add(l); return l }), acesas = [...lugares.luzes, ...sala.luzes, ...portao.luzes, ...bichos.luzes].map((l) => Object.assign(l, { p: new T.Vector3(l.x, l.y, l.z) }))

const mochila = await ligarMochila({ fase: 3, cena, jogo, plano: P, guia: passeio, tela, save: SAVE, retomou })
let entradas = ligarEntradas(window), voltar = false, rato = false, congelado = false; const teclas = new Set()
addEventListener('keydown', (e) => { teclas.add(e.code); if (e.code === 'KeyR' && !e.repeat) voltar = true }); addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', () => { teclas.clear(); rato = false })
tela.addEventListener('pointerdown', (e) => { if (e.button === 0) rato = true }); addEventListener('pointerup', () => { rato = false }); vista.por(jogo.mov.angulo + PI, .1)
const conforto = ligarGuia(passeio, tela, () => { entradas.desligar(); entradas = ligarEntradas(window); teclas.clear(); voltar = rato = false }, () => vista.por(P.INICIO.rumo + PI, .1))
let escala = 1, larg = 0, alt = 0
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); if (congelado) imagem.desenhar(tempo, vista.dist) }
addEventListener('resize', medir); medir()

const pesos = { recife: 1, catedral: 0, fenda: 0, largo: 0, submersa: 0, sala: 0 }
function zonas() { // pela câmera: é ela que está dentro ou fora de água
  const { y, z } = cam.position, sala = z < P.SALA.z0 + .2, seca = sala && y > P.SALA.agua, f = suave(4, -7, z), l = suave(-37, -46, z), c = suave(39, 29, z)
  pesos.sala = seca ? 1 : 0; pesos.submersa = sala && !seca ? 1 : 0; const m = sala ? 0 : 1; pesos.recife = m * (1 - c); pesos.catedral = m * c * (1 - f); pesos.fenda = m * f * (1 - l); pesos.largo = m * l
}
const raioMira = new T.Vector3(), cab = new T.Vector3(), clara = new T.Vector3(1, 1, 1), nadador = { get nadando() { return jogo.mov.nadando }, get faseNado() { return jogo.mov.faseNado }, get imersao() { return max(0, jogo.mov.imersao) }, get velocidade() { return jogo.mov.velocidade }, get vy() { return jogo.mov.vy }, get angulo() { return jogo.mov.angulo }, pertoRocha: false }
let tempo = 0, antes = { chao: true, vy: 0, saltos: 0, angulo: jogo.mov.angulo }, gesto = null, resta = 0, quieto = 0, sopro = 0, triangulos = 0, chamadas = 0, derrapava = false, antesModo = 'nadar', vira = 0
const fazer = (n) => { gesto = n; resta = heroi.duracao(n); quieto = 0 }
function quadro(dt, desenhar = true) {
  if (mochila.passo(dt)) return
  dt = min(dt, .05); passeio.tempo(dt); conforto(); congelado = !!passeio.tela && triangulos > 0; if (congelado) { hud.congelar(passeio.som, passeio.tela === 'lago'); passeio.som = ''; return }
  tempo += dt; const e = entradas.ler(), m = jogo.mov; e.agir = teclas.has('KeyF') || rato && jogo.pega; e.subir = m.nadando && (teclas.has('Space') || e.segurarSalto); e.descer = teclas.has('KeyQ') || !!e.deslizar && m.nadando; if (voltar) { e.voltar = true; voltar = false }
  cam.getWorldDirection(raioMira); e.mira = { x: cam.position.x, y: cam.position.y, z: cam.position.z, dx: raioMira.x, dy: raioMira.y, dz: raioMira.z }
  jogo.passo(dt, e, vista.az); passeio.observar(dt); if (passeio.festa) { passeio.festa = false; heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) } const { modo } = jogo, p = m.pos, mexe = e.x || e.z
  for (const v of jogo.eventos) { if (['nacar', 'fogo', 'mosaico', 'raia'].includes(v.tipo)) { heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) } if (v.tipo === 'fim') fazer('festejar'); if (v.tipo === 'agua' || v.tipo === 'inicio' || v.tipo === 'medusa') fundo.soltar(p.x, p.y + .4, p.z, tempo, 16) }
  hud.atualizar(jogo, dt, vista.az); if (passeio.som) { hud.tocar(passeio.som); passeio.som = '' } jogo.eventos.length = 0

  const aterrou = m.noChao && !antes.chao && !m.nadando ? max(0, -antes.vy) : 0
  if (mexe || !m.noChao || jogo.pega) { gesto = null; quieto = 0 } else if (aterrou > 1.5) fazer('aterrar'); else if (m.derrapa && !derrapava) fazer('travar'); else if (!gesto && (quieto += dt) > 8 && modo === 'pe') fazer('olhar')
  derrapava = m.derrapa; if (gesto && (resta -= dt) <= 0) gesto = null
  const nome = gesto ?? (m.nadando ? 'parado' : m.estado), ritmo = VISUAL[IDADE].passo[nome]
  corpo.restaurar(); nado.restaurar(); heroi.estado(nome, nome === 'saltar' && m.saltos !== antes.saltos); let giro = m.angulo - antes.angulo; giro = dt ? atan2(sin(giro), cos(giro)) / dt : 0
  heroi.modelo.position.set(p.x, p.y, p.z); heroi.modelo.rotation.set(0, m.angulo, 0, 'YXZ')
  const mole = heroi.atualizar(dt, ritmo && !gesto ? min(1.5, max(.55, m.velocidade / ritmo)) : 1, gesto ? cam : null, { velocidade: m.velocidade, giro, noChao: m.noChao || m.nadando, vy: m.nadando ? 0 : m.vy, fracaoSalto: m.fracaoSalto, acelera: m.acelera, derrapa: m.derrapa, aterrou })
  heroi.modelo.rotation.set(mole.inclinaX, m.angulo, mole.inclinaZ, 'YXZ'); const lado = 1 - mole.achata * .5; heroi.modelo.scale.set(lado, 1 + mole.achata, lado)
  nado.animar(nadador, dt, giro)
  if (m.nadando) { const i = heroi.modelo.rotation.x, r = .62 * sin(i); heroi.modelo.position.x -= sin(m.angulo) * r; heroi.modelo.position.z -= cos(m.angulo) * r } // roda à volta da cintura
  mira += (+(modo === 'jato') - mira) * (1 - exp(-dt * 9))
  if (mira > .01 && !m.nadando) { corpo.guardar(); const treme = jogo.jato ? .02 * sin(tempo * 38) : 0, a = -raioMira.y * .8; corpo.inclinar(corpo.tronco, (jogo.jato ? -.09 : .02) * mira, 0, 0); for (const { s, braco, manga, cotovelo } of corpo.lados) { corpo.apontar(braco, s * .22, -.55 + treme - a * .5, .85, mira, manga); corpo.apontar(cotovelo, -s * .55, .18 + treme - a, 1, mira) } corpo.limitar(dt) } else corpo.esquecer()
  if (m.nadando && (sopro -= dt) < 0) { osCabeca.getWorldPosition(cab); fundo.soltar(cab.x + sin(m.angulo) * .15, cab.y + .08, cab.z + cos(m.angulo) * .15, tempo, 1 + (Math.random() * 3 | 0)); sopro = m.velocidade > 3.6 ? .12 : .25 + Math.random() * .8 }
  antes = { chao: m.noChao, vy: m.vy, saltos: m.saltos, angulo: m.angulo }

  if (modo !== antesModo) { antesModo = modo; vira = modo === 'altar' ? 1.6 : 0 }
  if (vira > 0) { vira -= dt; const a = atan2(sin(-vista.az), cos(-vista.az)), k = 1 - exp(-dt * 3.2); vista.girar(-a * k, dt * .07) } // o altar mostra o tanque
  vista.atualizar(dt, m, modo, e); zonas(); uni.t.value = tempo; uni.eu.value.copy(heroi.modelo.position); luz.atualizar(tempo, dt, heroi.modelo.position, cam, pesos)
  const sc = pesos.sala, ff = pesos.fenda; clara.set(1.02 + .10 * sc + .06 * ff, 1.04 - .02 * sc - .02 * ff, 1.04 - .10 * sc + .10 * ff).multiplyScalar(1.12 * (.78 + .22 * pref.brilho / 100)); imagem.fim.forca.value = pref.calmo ? 0 : pref.desfoque / 100; imagem.fim.tinta.value.lerp(clara, 1 - exp(-dt * 3))
  fundo.atualizar(tempo, dt, p, pesos, cam, alt); lugares.atualizar(tempo, dt, jogo); agua.atualizar(tempo, cam, m); lavar.atualizar(tempo, dt, jogo, cam, alt); sala.atualizar(tempo, cam); portao.atualizar(tempo, jogo); bichos.atualizar(tempo, dt, jogo, cam)
  for (const l of acesas) { l.p.y = l.y; l.d = l.ligada && !l.ligada() ? 1e9 : l.p.distanceToSquared(heroi.modelo.position) } acesas.sort((a, b) => a.d - b.d)
  pontos.forEach((l, i) => { const a = acesas[i]; if (!a || a.d > 1e8) { l.intensity *= .9; return } if (Math.hypot(l.position.x - a.p.x, l.position.z - a.p.z) > .1) { l.position.copy(a.p); l.intensity = 0; l.color.set(a.cor ?? 0xffa04a) } l.position.y = a.p.y; l.intensity += (6 * min(4, a.forca ?? 1) * .6 * suave(26, 18, Math.sqrt(a.d)) - l.intensity) * (1 - exp(-dt * 5)) })
  const leva = m.nadando ? jogo.perolas.size : 0; brilho.color.set(jogo.perolas.has('fogo') ? 0xffb070 : 0xe4f0ff); brilho.position.set(p.x + sin(m.angulo) * .5 - sin(vista.az) * .2, p.y + 1.1, p.z + cos(m.angulo) * .5 + 1.1); brilho.intensity += (leva * 5 - brilho.intensity) * (1 - exp(-dt * 2))
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, vista.dist); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
diz('Pronto', 100); quadro(1 / 60); await renderer.compileAsync(cena, cam); quadro(1 / 60)
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()
let ant = performance.now(), media = 14, conta = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, vista, cam, cena, renderer, luz, imagem, fundo, lugares, lavar, agua, heroi, P, T, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }
