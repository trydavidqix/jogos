// Página da fase 1: junta luz, chão, mata, aldeia, água, regras, herói e raposa num só ciclo.
import * as T from 'three'
import { criarLuz, criarImagem, SOL, COR_SOL, COR_SOMBRA } from './luz.js'
import { carregarMateriais, uni } from './materiais.js'
import { criarChao } from './chao.js'
import { criarMata } from './mata.js'
import { criarAldeia } from './aldeia.js'
import { cobrirTelhados } from './verde.js'
import { criarAgua } from './agua.js'
import { criarCristal } from './cristal.js'
import { criarEscalada } from './escalada.js'
import { criarCamera } from './camera.js'
import { criarHud } from './hud.js'
import { JogoFase1 } from './jogo.js'
import * as P from './plano.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { criarAsa } from '../sistemas/asa.js'
import { preferencias, ler } from '../conforto/regras.js'
import { painel } from '../conforto/painel.js'
import { Passeio, retomar, missao, especial, SAVE } from './ritmo.js'

const { min, max, exp, atan2, sin, cos, PI } = Math, IDADE = 2
const abre = document.getElementById('abre'), diz = (t, p) => { performance.mark('f1 ' + t); document.getElementById('passo').textContent = t; abre.style.setProperty('--p', p + '%') }
const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
performance.mark('f1 contexto'); const cena = new T.Scene(), luz = criarLuz(cena, renderer); performance.mark('f1 luz')
diz('Plantando as árvores', 12)
const chegaHeroi = carregarHeroi(renderer, IDADE), chegaRaposa = carregarRaposa().catch((e) => { console.warn('raposa', e); return null })
const M = await carregarMateriais(renderer); diz('Espalhando musgo e samambaia', 35); await new Promise((r) => setTimeout(r))
cena.add(criarChao(M)); performance.mark('f1 chao'); const mata = await criarMata(cena, M, renderer); diz('Acendendo as lanternas', 60); await new Promise((r) => setTimeout(r))
const aldeia = criarAldeia(T, M, mata.pecas); cena.add(aldeia.grupo); performance.mark('f1 aldeia'); cobrirTelhados(cena, aldeia, M)
performance.mark('f1 verde'); const agua = criarAgua(T, { sol: SOL, corSol: COR_SOL, corSombra: COR_SOMBRA }); cena.add(agua.grupo)
const cristal = criarCristal(cena, mata.pedras); const heroi = await chegaHeroi, raposa = await chegaRaposa; diz('Chamando a raposa', 85)
const colisores = [...mata.colisores, ...aldeia.colisores], jogo = new JogoFase1({ colisores }), pref = preferencias(), hud = criarHud(document.getElementById('hud'), pref), passeio = new Passeio(jogo, pref)
if (pref.iniciado && retomar(passeio, ler(SAVE)) && jogo.feitos.has('cristal')) cristal.acordar()
const vista = criarCamera(tela, [...colisores, ...P.GIGANTES.map((g) => ({ ...g, y0: -5, y1: 60 }))]), { cam } = vista, imagem = criarImagem(renderer, cena, cam)
cena.add(heroi.modelo); heroi.cana(false); const escalada = criarEscalada(heroi), asa = criarAsa(); asa.visible = false; cena.add(asa)
heroi.modelo.traverse((o) => { if (o.isMesh) o.castShadow = true })

// lanternas: só as mais próximas acendem luz de verdade
const NL = 6, pontos = Array.from({ length: NL }, () => { const l = new T.PointLight(0xffa04a, 0, 9, 1.8); cena.add(l); return l })
const acesas = aldeia.luzes.map((l) => ({ ...l, p: new T.Vector3(l.x, l.y, l.z) }))
// argolas de luz do voo
const argolas = P.ARGOLAS.map((a, i, l) => { const s = l[i + 1] ?? P.PALCO, m = new T.Mesh(new T.TorusGeometry(1.5, .035, 8, 64), new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.9, .7), transparent: true, fog: true })); m.position.set(a.x, a.y, a.z); m.lookAt(s.x, a.y - .3, s.z); cena.add(m); return m })
const vento = P.VENTO.map((v) => { const g = new T.CylinderGeometry(v.r * .7, v.r * .5, v.topo - 1, 40, 1, true), m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: uni.t }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float r=fract(u.x*9.+sin(u.y*3.+t*.6)*.25), l=smoothstep(.06,.0,abs(r-.5))*smoothstep(.55,1.,sin(u.y*9.-t*4.2+floor(u.x*9.+sin(u.y*3.+t*.6)*.25)*2.1)); gl_FragColor=vec4(vec3(1.,.93,.75)*l*.35*smoothstep(0.,.2,u.y)*smoothstep(1.,.6,u.y),1.); }' })); m.position.set(v.x, 1 + (v.topo - 1) / 2, v.z); m.visible = false; cena.add(m); return m })

let entradas = ligarEntradas(window), voltar = false, congelado = false
addEventListener('keydown', (e) => { if (e.code === 'KeyR' && !e.repeat) voltar = true })
vista.por(jogo.mov.angulo + PI, .16)
// abrir um cartão larga as teclas e devolve o rato
const conforto = painel(passeio, tela, especial, missao, () => { entradas.desligar(); entradas = ligarEntradas(window); voltar = false; if (passeio.tela && document.pointerLockElement) document.exitPointerLock() })
document.addEventListener('click', (e) => { if (!e.target.closest?.('[data-recomecar]')) return; if (!passeio.confirma) passeio.confirma = true; else { passeio.recomecar(); vista.por(P.INICIO.rumo + PI, .16); tela.focus() } })
addEventListener('pagehide', () => passeio.salvar())

let escala = 1, larg = 0, alt = 0
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); if (congelado) imagem.desenhar(tempo, vista.dist) }
addEventListener('resize', medir); medir()

// a raposa vê o mundo por esta janela
const olhoRaposa = { get pos() { return jogo.mov.pos }, get angulo() { return jogo.mov.angulo }, get noChao() { return jogo.mov.noChao }, get velocidade() { return jogo.mov.velocidade }, get vy() { return jogo.mov.vy }, get vx() { return jogo.mov.vx }, get vz() { return jogo.mov.vz }, nadando: false, galeria: { bloqueado: (x, z) => jogo.mov.bloqueado(x, z, jogo.mov.pos.y) }, piso: (x, z) => jogo.mov.piso(x, z, jogo.mov.pos.y + .4), get estado() { return jogo.mov.estado }, get agil() { return null } }

let tempo = 0, antes = { chao: true, vy: 0, saltos: 0, angulo: jogo.mov.angulo }, gesto = null, resta = 0, derrapava = false, quieto = 0, banco = 0, triangulos = 0, chamadas = 0
const fazer = (n) => { gesto = n; resta = heroi.duracao(n); quieto = 0 }, tmp = new T.Vector3()
function quadro(dt, desenhar = true) {
  dt = min(dt, .05); passeio.tempo(dt); conforto(); congelado = !!passeio.tela && triangulos > 0; if (congelado) { hud.congelar(passeio.som, passeio.tela === 'lago'); passeio.som = ''; return }
  tempo += dt; const e = entradas.ler(), m = jogo.mov; if (voltar) { e.voltar = true; voltar = false }
  jogo.passo(dt, e, vista.az); passeio.observar(dt); if (passeio.festa) { passeio.festa = false; heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) } const { modo } = jogo, p = m.pos, voa = modo === 'planar', sobe = modo === 'escalar', mexe = e.x || e.z
  for (const v of jogo.eventos) { if (v.tipo === 'raposa' || v.tipo === 'pedras') { heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) } if (v.tipo === 'cristal') cristal.acordar(); if (v.tipo === 'fim') fazer('festejar'); if (v.tipo === 'inicio' || v.tipo === 'reiniciar') cristal.dormir() }
  hud.atualizar(jogo, dt, vista.az); if (passeio.som) { hud.tocar(passeio.som); passeio.som = '' } jogo.eventos.length = 0

  // corpo do menino
  const aterrou = m.noChao && !antes.chao ? max(0, -antes.vy) : 0
  if (mexe || !m.noChao || voa || sobe) { if (gesto !== 'travar' || !m.derrapa) gesto = null; quieto = 0 } else if (aterrou > 1.5) fazer('aterrar'); else if (m.derrapa && !derrapava) fazer('travar'); else if (!gesto && (quieto += dt) > 8) fazer(Math.random() < .6 ? 'olhar' : 'espreguicar')
  derrapava = m.derrapa; if (gesto && (resta -= dt) <= 0) gesto = null
  const nome = voa ? 'saltar' : sobe ? 'andar' : gesto ?? m.estado, passo = VISUAL[IDADE].passo[nome], vel = sobe ? (mexe ? 1.1 : 0) : m.velocidade
  escalada.restaurar(); heroi.estado(nome, nome === 'saltar' && m.saltos !== antes.saltos); let giro = m.angulo - antes.angulo; giro = dt ? atan2(sin(giro), cos(giro)) / dt : 0
  heroi.modelo.position.set(p.x, p.y, p.z); heroi.modelo.rotation.set(0, m.angulo, 0, 'YXZ')
  const mole = heroi.atualizar(dt, passo && !gesto ? min(1.5, max(.55, vel / passo)) : 1, gesto ? cam : null, { velocidade: vel, giro, noChao: m.noChao || sobe, vy: m.vy, fracaoSalto: voa ? .55 : m.fracaoSalto, acelera: m.acelera, derrapa: m.derrapa, aterrou })
  banco += (max(-.5, min(.5, giro * .35)) - banco) * (1 - exp(-dt * 5)); heroi.modelo.rotation.set(voa ? .30 : sobe ? 0 : mole.inclinaX, m.angulo, voa ? -banco : mole.inclinaZ, 'YXZ'); const larga = 1 - mole.achata * .5; heroi.modelo.scale.set(larga, 1 + mole.achata, larga)
  escalada.animar(sobe, p.y, dt); asa.visible = voa; asa.position.copy(heroi.modelo.position); asa.rotation.set(0, m.angulo, -banco, 'YXZ')
  raposa?.atualizar(dt, olhoRaposa, heroi, voa); antes = { chao: m.noChao, vy: m.vy, saltos: m.saltos, angulo: m.angulo }

  vista.atualizar(dt, m, modo, e); uni.t.value = tempo; uni.eu.value.copy(heroi.modelo.position); luz.atualizar(tempo, heroi.modelo.position, cam); mata.atualizar(tempo, cam, alt); aldeia.atualizar(tempo, dt); agua.atualizar(tempo, cam); cristal.atualizar(tempo, dt)
  for (const l of acesas) l.d = l.p.distanceToSquared(heroi.modelo.position); acesas.sort((a, b) => a.d - b.d)
  pontos.forEach((l, i) => { const a = acesas[i]; if (!a) return; if (!l.position.equals(a.p)) { l.position.copy(a.p); l.intensity = 0; if (a.cor) l.color.set(a.cor) } const q = 7 * min(2, a.forca ?? 1) * (.9 + (pref.calmo ? 0 : .1) * sin(tempo * 7 + i * 3) * sin(tempo * 3.1 + i)); l.intensity += (q * T.MathUtils.smoothstep(26 - Math.sqrt(a.d), 0, 8) - l.intensity) * (1 - exp(-dt * 4)) })
  const alto = p.y > 6 && jogo.feitos.has('cristal') || voa; argolas.forEach((a, i) => { const f = jogo.argolas.has(i) || jogo.argolas.has(P.ARGOLAS[i]); a.visible = alto && !f; a.scale.setScalar(pref.calmo ? 1 : 1 + .04 * sin(tempo * 3 + i)) }); vento.forEach((v) => { v.visible = alto })
  imagem.fim.forca.value = pref.calmo ? 0 : pref.desfoque / 100; imagem.fim.tinta.value.setScalar(.78 + .22 * pref.brilho / 100)
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, vista.dist); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
diz('Pronto', 100); quadro(1 / 60); await renderer.compileAsync(cena, cam); quadro(1 / 60)
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()

// resolução adapta-se devagar para não descer dos 60 quadros
let ant = performance.now(), media = 14, conta = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, vista, cam, cena, renderer, luz, imagem, mata, aldeia, heroi, raposa, P, T, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }
