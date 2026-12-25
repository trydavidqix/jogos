// Página da fase 2: junta luz, chão, mata, lugares, água, regras, herói e raposa num só ciclo.
import * as T from 'three'
import { criarLuz, criarImagem, SOL, COR_SOL, COR_SOMBRA } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { criarChao } from '../fase1/chao.js'
import { criarCamera } from '../fase1/camera.js'
import { desfaz } from './desfaz.js'
import { criarMata2, pintaChao } from './mata2.js'
import { criarLugares } from './lugares.js'
import { criarAgua } from './agua.js'
import { criarHud } from './hud.js'
import { JogoFase2 } from './jogo.js'
import * as P from './plano.js'
import { ligarMochila } from '../mochila/ligar.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { criarArticulacao } from '../heroi/articula.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { Passeio, retomar, SAVE } from './ritmo.js'

const { min, max, exp, atan2, sin, cos, PI } = Math, IDADE = 2, lerp = T.MathUtils.lerp
const abre = document.getElementById('abre'), passoTexto = document.getElementById('passo'), diz = (t, p) => { passoTexto.textContent = t; abre.style.setProperty('--p', p + '%') }, folga = () => new Promise((r) => setTimeout(r))
const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), luz = criarLuz(cena, renderer); luz.sol.color.setRGB(1, .68, .34); luz.hemi.groundColor.set(0x8a6a30)
diz('Plantando as árvores', 12)
const chegaHeroi = carregarHeroi(renderer, IDADE), chegaRaposa = carregarRaposa().catch((e) => { console.warn('raposa', e); return null })
const M = await carregarMateriais(renderer); diz('Dourando as folhas', 35); await folga()
// o chão que se vê recua por trás das paredes da gruta; a física usa a altura verdadeira
const alturaVista = (x, z) => { const y = P.altura(x, z), g = P.naGruta(x, z); if (z > P.PLANALTO.z - 1 || g.d > g.l + 3 || x < P.MIRANTE.x + 5 || y < P.GRUTA.chao) return y; if (g.d < g.l + .3) return y; const b = P.GRUTA.chao - .1; return b + (y - b) * P.suave(g.l + 1.7, g.l + 2.8, g.d) }
const chao = criarChao(M, { ...P, altura: alturaVista }, pintaChao); chao.material.color.setRGB(1.22, 1, .74); cena.add(chao); const mata = await criarMata2(cena, M); diz('Procurando os vigias', 60); await folga()
const lugares = criarLugares(T, M, mata.pecas); cena.add(lugares.grupo)
const agua = criarAgua(T, { sol: SOL, corSol: COR_SOL, corSombra: COR_SOMBRA }); cena.add(agua.grupo)
const heroi = await chegaHeroi, raposa = await chegaRaposa; diz('Chamando a raposa', 85)
desfaz(mata.grupo); desfaz(lugares.grupo)
// Folhas, chão e céu por último: o que fica tapado já não se pinta.
cena.traverse((o) => { const m = o.isMesh && [o.material].flat()[0]; if (m && !m.transparent && !o.renderOrder && m.alphaTest > 0) o.renderOrder = 10 }); chao.renderOrder = 20; luz.ceu.renderOrder = 30
const colisores = [...mata.colisores, ...lugares.colisores], jogo = new JogoFase2({ colisores }), pref = preferencias(), hud = criarHud(document.getElementById('hud'), pref), passeio = new Passeio(jogo, pref)
const retomou = pref.iniciado && retomar(passeio, ler(SAVE))
const vista = criarCamera(tela, [...colisores, ...P.GIGANTES.map((g) => ({ ...g, y0: -5, y1: 60 })), { ...P.TOCO, y0: -5, y1: P.TOCO.y }], P.altura, (x, z) => P.coberto(x, z) ? P.GRUTA.chao + 4.2 : null, 3.2), { cam } = vista, imagem = criarImagem(renderer, cena, cam)
cena.add(heroi.modelo); heroi.cana(false); heroi.modelo.traverse((o) => { if (o.isMesh) o.castShadow = true })
const corpo = criarArticulacao(heroi); let forca = 0

// lanternas e cristais: só os mais próximos acendem luz de verdade
const NL = 6, pontos = Array.from({ length: NL }, () => { const l = new T.PointLight(0xffa04a, 0, 9, 1.8); cena.add(l); return l })
const acesas = lugares.luzes.map((l) => ({ ...l, p: new T.Vector3(l.x, l.y, l.z) }))

const mochila = await ligarMochila({ fase: 2, cena, jogo, plano: P, guia: passeio, tela, save: SAVE, retomou })
let entradas = ligarEntradas(window), voltar = false, congelado = false; const teclas = new Set()
addEventListener('keydown', (e) => { teclas.add(e.code); if (e.code === 'KeyR' && !e.repeat) voltar = true }); addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear())
vista.por(jogo.mov.angulo + PI, .16)
const conforto = ligarGuia(passeio, tela, () => { entradas.desligar(); entradas = ligarEntradas(window); teclas.clear(); voltar = false }, () => vista.por(P.INICIO.rumo + PI, .16))

let escala = 1, larg = 0, alt = 0
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); if (congelado) imagem.desenhar(tempo, vista.dist) }
addEventListener('resize', medir); medir()

// a raposa vê o mundo por esta janela
const olhoRaposa = { get pos() { return jogo.mov.pos }, get angulo() { return jogo.mov.angulo }, get noChao() { return jogo.mov.noChao }, get velocidade() { return jogo.mov.velocidade }, get vy() { return jogo.mov.vy }, get vx() { return jogo.mov.vx }, get vz() { return jogo.mov.vz }, nadando: false, galeria: { bloqueado: (x, z) => jogo.mov.bloqueado(x, z, jogo.mov.pos.y) }, piso: (x, z) => jogo.mov.piso(x, z, jogo.mov.pos.y + .4), get estado() { return jogo.mov.estado }, get agil() { return null } }

let tempo = 0, dentro = 0, antes = { chao: true, vy: 0, saltos: 0, angulo: jogo.mov.angulo }, gesto = null, resta = 0, derrapava = false, quieto = 0, triangulos = 0, chamadas = 0
const fazer = (n) => { gesto = n; resta = heroi.duracao(n); quieto = 0 }
function quadro(dt, desenhar = true) {
  if (mochila.passo(dt)) return
  dt = min(dt, .05); passeio.tempo(dt); conforto(); congelado = !!passeio.tela && triangulos > 0; if (congelado) { hud.congelar(passeio.som, passeio.tela === 'lago'); passeio.som = ''; return }
  tempo += dt; const e = entradas.ler(), m = jogo.mov; e.agir = e.agir || teclas.has('KeyF'); if (voltar) { e.voltar = true; voltar = false }
  jogo.passo(dt, e, vista.az); passeio.observar(dt); if (passeio.festa) { passeio.festa = false; heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) } const { modo } = jogo, p = m.pos, mexe = e.x || e.z, roda = modo === 'agir'
  for (const v of jogo.eventos) { if (v.tipo === 'lanternas' || v.tipo === 'cristal' || v.tipo === 'ponte') { heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) } if (v.tipo === 'fim') fazer('festejar') }
  hud.atualizar(jogo, dt, vista.az); if (passeio.som) { hud.tocar(passeio.som); passeio.som = '' } jogo.eventos.length = 0

  // corpo do menino
  const aterrou = m.noChao && !antes.chao ? max(0, -antes.vy) : 0
  if (mexe || !m.noChao || roda) { if (gesto !== 'travar' || !m.derrapa) gesto = null; quieto = 0 } else if (aterrou > 1.5) fazer('aterrar'); else if (m.derrapa && !derrapava) fazer('travar'); else if (!gesto && (quieto += dt) > 8) fazer(Math.random() < .6 ? 'olhar' : 'espreguicar')
  derrapava = m.derrapa; if (gesto && (resta -= dt) <= 0) gesto = null
  const nome = gesto ?? m.estado, passo = VISUAL[IDADE].passo[nome]
  corpo.restaurar(); heroi.estado(nome, nome === 'saltar' && m.saltos !== antes.saltos); let giro = m.angulo - antes.angulo; giro = dt ? atan2(sin(giro), cos(giro)) / dt : 0
  heroi.modelo.position.set(p.x, p.y, p.z); heroi.modelo.rotation.set(0, m.angulo, 0, 'YXZ')
  const mole = heroi.atualizar(dt, passo && !gesto ? min(1.5, max(.55, m.velocidade / passo)) : 1, gesto ? cam : null, { velocidade: m.velocidade, giro, noChao: m.noChao, vy: m.vy, fracaoSalto: m.fracaoSalto, acelera: m.acelera, derrapa: m.derrapa, aterrou })
  heroi.modelo.rotation.set(mole.inclinaX, m.angulo, mole.inclinaZ, 'YXZ'); const lado = 1 - mole.achata * .5; heroi.modelo.scale.set(lado, 1 + mole.achata, lado)
  // à roda: mãos no leme, a rodar com ele
  forca += (+roda - forca) * (1 - exp(-dt * 9))
  if (forca > .01) { corpo.guardar(); const a = (jogo.roda ?? 0) * PI * 4; corpo.inclinar(corpo.tronco, .16 * forca, .16 * sin(a) * forca, .08 * cos(a) * forca); for (const { s, braco, manga, cotovelo } of corpo.lados) { corpo.apontar(braco, s * .30, -.15 + .45 * sin(a + (s > 0 ? 0 : PI)), 1, forca, manga); corpo.apontar(cotovelo, -s * .10, .15 + .35 * sin(a + (s > 0 ? 0 : PI)), 1, forca) } corpo.limitar(dt) } else corpo.esquecer()
  raposa?.atualizar(dt, olhoRaposa, heroi, false); antes = { chao: m.noChao, vy: m.vy, saltos: m.saltos, angulo: m.angulo }

  // dentro da gruta a claridade do céu quase some e o ar fica fresco
  const g = P.naGruta(p.x, p.z), fundo = P.coberto(p.x, p.z) ? T.MathUtils.smoothstep(P.PLANALTO.z - p.z, .5, 7) * T.MathUtils.smoothstep(p.x - P.MIRANTE.x, 3, 9) : 0; dentro += (fundo - dentro) * (1 - exp(-dt * 2.4))
  cena.environmentIntensity = lerp(.85, .58, dentro); luz.hemi.intensity = lerp(1.25, 1.3, dentro); cena.fog.density = lerp(.0145, .0035, dentro); imagem.fim.tinta.value.set(lerp(1.03, 1.35, dentro), lerp(.99, 1.5, dentro), lerp(.92, 1.55, dentro)).multiplyScalar(.78 + .22 * pref.brilho / 100); imagem.fim.forca.value = pref.calmo ? 0 : pref.desfoque / 100
  vista.atualizar(dt, m, modo, e); uni.t.value = tempo; uni.eu.value.copy(heroi.modelo.position); luz.atualizar(tempo, heroi.modelo.position, cam); mata.atualizar(tempo, cam, dentro); mata.brotar(jogo.feitos.has('cristal'), dt); lugares.atualizar(tempo, dt, jogo); agua.atualizar(tempo, cam)
  mata.resina.emissiveIntensity = .55 + .15 * sin(tempo * .9)
  for (const l of acesas) l.d = l.ligada && !l.ligada() ? 1e9 : l.p.distanceToSquared(heroi.modelo.position); acesas.sort((a, b) => a.d - b.d)
  pontos.forEach((l, i) => { const a = acesas[i]; if (!a || a.d > 1e8) { l.intensity *= .9; return } if (!l.position.equals(a.p)) { l.position.copy(a.p); l.intensity = 0; l.color.set(a.cor ?? 0xffa04a) } const q = 7 * min(2, a.forca ?? 1) * (1 + dentro * .15) * (.9 + (pref.calmo ? 0 : .1) * sin(tempo * 7 + i * 3) * sin(tempo * 3.1 + i)); l.intensity += (q * T.MathUtils.smoothstep(26 - Math.sqrt(a.d), 0, 8) - l.intensity) * (1 - exp(-dt * 5)) })
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, vista.dist); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
diz('Pronto', 100); quadro(1 / 60); await renderer.compileAsync(cena, cam); quadro(1 / 60)
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()

// resolução adapta-se devagar para não descer dos 60 quadros
let ant = performance.now(), media = 14, conta = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, vista, cam, cena, renderer, luz, imagem, mata, lugares, heroi, raposa, P, T, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }
