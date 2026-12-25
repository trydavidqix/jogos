import { comando } from '../sistemas/comando.js'
// Mar Aberto: junta mar, céu, ilhas, barco, baleia, menino e pesca num só ciclo.
import * as T from 'three'
import { ligarEntradas } from '../heroi/controlo.js'
import { carregarHeroi } from '../heroi/heroi.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { audioDaPagina } from '../conforto/audio.js'
import { retomar } from '../conforto/guia.js'
import { uni, criarRuido } from './tinta.js'
import { criarAgua, criarRastro, HORIZONTE } from './agua.js'
import { criarCeu } from './ceu.js'
import { criarIlhas } from './ilhas.js'
import { criarBarco } from './barco.js'
import { criarPeixes, criarTesouro, criarSaltos, criarGaivotas, criarBaleia } from './bichos.js'
import { criarGotas, criarLinha } from './efeitos.js'
import { criarMenino } from './menino.js'
import { criarCamera } from './camera.js'
import { criarPaineis } from './paineis.js'
import { criarSonsMar, preparar, acoes } from './sons.js'
import { JogoMar, Passeio, SAVE } from './jogo.js'
import { MODOS, PEIXES, TESOUROS, BRILHOS, peixe, terra } from './plano.js'

const { min, max, exp, atan2, sin, cos, PI, hypot, random } = Math
const $ = (id) => document.getElementById(id), abre = $('abre'), seta = $('seta'), agulha = seta.querySelector('svg'), rumo = seta.querySelector('span'), dica = $('dica'), nomeEl = $('nome')
const diz = (t, p) => { $('passo').textContent = t; abre.style.setProperty('--p', p + '%') }
const tela = $('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(); cena.fog = new T.Fog(0xa9dcf6, 140, 1150); criarRuido()
const pref = preferencias(), jogo = new JogoMar(), passeio = new Passeio(jogo, pref); if (pref.iniciado) retomar(passeio, ler(SAVE))
const ceu = criarCeu(cena), agua = criarAgua(cena, jogo.campo), rastro = criarRastro(cena); diz('Erguendo as ilhas', 30); await new Promise((r) => setTimeout(r)); const ilhas = criarIlhas(cena), barco = criarBarco(cena), modelos = criarPeixes(), tesouros = new Map(TESOUROS.map((t) => [t.id, criarTesouro(t.id)])), saltos = criarSaltos(cena, modelos), gaivotas = criarGaivotas(cena), gotas = criarGotas(cena), linha = criarLinha(cena); diz('Chamando a baleia', 55)
const [heroi, baleia] = await Promise.all([carregarHeroi(renderer, 2), criarBaleia(cena)]); diz('Içando a vela', 88)
cena.add(heroi.modelo); heroi.modelo.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false } }); const menino = criarMenino(heroi, barco)
const sol = new T.DirectionalLight(0xffffff, 3), ceuLuz = new T.HemisphereLight(0xffffff, 0x3f78b8, 1.5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 60 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .025; cena.add(sol, sol.target, ceuLuz)
// a cana do corso fica presa à popa
const suporte = new T.Mesh(new T.CylinderGeometry(.008, .024, 2, 6).translate(0, 1, 0), new T.MeshToonMaterial({ color: 0x8a5530 })); suporte.position.set(-.55, .3, -1.35); suporte.rotation.set(-.95, 0, .22); barco.grupo.add(suporte); const pontaCorso = new T.Vector3()

const vista = criarCamera(tela), { cam } = vista; let vozes = null; const sons = audioDaPagina(pref, (mix) => vozes = criarSonsMar(mix), preparar, acoes)
let trocar = null, esperar = false; const paineis = criarPaineis($('hud'), { trocar: (m) => { trocar = m; tela.focus() }, esperar: () => { esperar = true; tela.focus() }, aoFechar: () => tela.focus() })
let entradas = ligarEntradas(window); const largar = () => { entradas.desligar(); entradas = ligarEntradas(window); trocar = null; esperar = seguraF = false }
// aqui o F segura-se: enquanto está em baixo, puxa
let seguraF = false; addEventListener('keyup', (e) => { if (e.code === 'KeyF') seguraF = false }); addEventListener('blur', () => { seguraF = false })
addEventListener('keydown', (e) => {
  if (passeio.tela || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); if (paineis.aberto) { paineis.fechar(); tela.focus() } else { if (document.pointerLockElement) document.exitPointerLock(); paineis.album(jogo) } }
  else if (e.code === 'Escape' && paineis.aberto) { e.stopImmediatePropagation(); paineis.fechar(); tela.focus() }
  else if (e.code === 'KeyF' && !document.activeElement?.matches('input, select')) seguraF = true; else if (e.code === 'KeyQ') esperar = true; else if (/^(Digit|Numpad)[1-4]$/.test(e.code)) trocar = MODOS[+e.code.at(-1) - 1].id
}, true)
const mov = jogo.mov, altura = (x, z) => mov.altura(x, z), conforto = ligarGuia(passeio, tela, largar, () => { paineis.fechar(); vista.por(mov.angulo + PI) }); vista.por(mov.angulo + PI); addEventListener('pagehide', () => passeio.salvar())

// ---- retratos do álbum, tirados dos próprios modelos
{ const c2 = new T.Scene(), k = new T.PerspectiveCamera(24, 1.6, .1, 20), l = new T.DirectionalLight(0xffffff, 3), f = {}; l.position.set(2, 4, 3); c2.add(l, new T.HemisphereLight(0xffffff, 0x88aacc, 2)); renderer.setPixelRatio(1); renderer.setSize(240, 150, false); renderer.setClearColor(0, 0); const b = new T.Box3(), t = new T.Vector3(), s = new T.Vector3(), copia = document.createElement('canvas'); copia.width = 240; copia.height = 150; const g = copia.getContext('2d')
  for (const [id, m] of [...modelos, ...tesouros]) { c2.add(m); m.position.set(0, 0, 0); m.rotation.set(0, modelos.has(id) ? PI / 2 - .35 : .3, 0); b.setFromObject(m); b.getCenter(t); b.getSize(s); const d = max(s.x / 1.6, s.y) / 2 / Math.tan(.21) * 1.12 + s.z / 2; k.position.set(t.x, t.y + d * .16, t.z + d); k.lookAt(t); renderer.render(c2, k); g.clearRect(0, 0, 240, 150); g.drawImage(tela, 0, 0); f[id] = copia.toDataURL(); c2.remove(m); m.rotation.set(0, 0, 0) } paineis.fotos(f) }

let escala = 1, larg = 0, alt = 0, tempo = 0, congelado = false, triangulos = 0, chamadas = 0, nomeAte = 0, caixaDica = '', gesto = null, resta = 0, trofeu = null, pescava = false, fRede = null, balanca = 0, spray = 0, luzDia = new T.Color('#fff6e4'), luzTarde = new T.Color('#ff9a6a'), hd = new T.Color('#e6f4ff'), ht = new T.Color('#c58be0'), gd = new T.Color('#4d8ccc'), gt = new T.Color('#5a3a86')
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); if (congelado) renderer.render(cena, cam) }
addEventListener('resize', medir); medir()
const mostra = (t, s = 2.6) => { nomeEl.textContent = t; nomeEl.classList.add('v'); nomeAte = tempo + s }, chapinhar = (x, z, s = 1) => { if (hypot(x - mov.pos.x, z - mov.pos.z) > 70) return; gotas.chapa(x, altura(x, z), z, .55 + s * .5, 10 + s * 12 | 0); jogo.campo.empurrar(x, z, .9 + s * .6, -5 * s, 1 / 20); jogo.campo.espumar(x, z, .8 + s * .5, .75) }
const v = new T.Vector3(), u = new T.Vector3(), boia = new T.Vector3()

let peixeLuta = null, nivelB = 0; const tirar = () => { if (peixeLuta) { cena.remove(peixeLuta.m); peixeLuta = null } }
function eventos() {
  for (const x of jogo.eventos) {
    vozes?.evento(x)
    if (x.tipo === 'pulo') { if (hypot(x.x - mov.pos.x, x.z - mov.pos.z) < 60) saltos.soltar(x.id, x.x, x.z, chapinhar) }
    if (x.tipo === 'caiu') { chapinhar(x.x, x.z, x.n === undefined ? .2 : 1.2); if (x.n === 0) fRede = { x: x.x, z: x.z, t: 0 } }
    if (x.tipo === 'pescou') { const q = peixe.get(x.id); mostra(`${x.n > 1 ? x.n + ' × ' : ''}${q.nome} • ${x.tam} cm${x.novo ? ' • novo!' : x.recorde ? ' • recorde!' : ''}`, 3.4); erguer(modelos.get(x.id), max(.55, min(1.5, x.tam / 100 * 1.15))) }
    if (x.tipo === 'tesouro') { mostra(x.nome, 3.4); erguer(tesouros.get(x.id), 1) }
    if (x.tipo === 'escapou') mostra(x.porque === 'linha' ? 'A linha rebentou!' : x.porque === 'tarde' ? 'Escapou! Aperte F na mordida' : 'O peixe fugiu!')
    if (x.tipo === 'vazia') mostra('A rede veio vazia'); if (x.tipo === 'nada') mostra('Procure um brilho dourado'); if (x.tipo === 'devagar') mostra('Pare o barco primeiro'); if (x.tipo === 'semPeixe') mostra('Aqui não há peixe. Olhe as sombras'); if (x.tipo === 'tarde') mostra('O céu fica roxo…', 3); if (x.tipo === 'dia') mostra('O sol voltou', 3); if (x.tipo === 'fim') mostra('Pescador do Mar Aberto!', 5)
    if (x.tipo === 'aterrou') { const f = x.forca; if (!pref.calmo) vista.tremer(f * .8); for (const s of [-1, 1]) for (let i = 0; i < 26 * f + 6; i++) { const a = mov.angulo + s * (PI / 2 + (random() - .5) * 1.7), w = 1.5 + random() * 3 * f; gotas.gota(mov.pos.x + sin(a) * .7, mov.pos.y + .1, mov.pos.z + cos(a) * .7, sin(a) * w + mov.vx * .5, 1.5 + random() * 3 * f, cos(a) * w + mov.vz * .5, .06 + random() * .1, .8) } }
    if (x.tipo === 'sopro') { baleiaCabeca(v); for (let i = 0; i < 170; i++) gotas.gota(v.x + (random() - .5) * .4, v.y + .2, v.z + (random() - .5) * .4, (random() - .5) * 2.2 + sin(jogo.baleia.angulo) * 5, 6 + random() * 5.5, (random() - .5) * 2.2 + cos(jogo.baleia.angulo) * 5, .08 + random() * .14, 1.5); for (let i = 0; i < 40; i++) gotas.gota(v.x, v.y + i * .07, v.z, (random() - .5) * 1.6 + sin(jogo.baleia.angulo) * 4, 2 + random() * 3, (random() - .5) * 1.6 + cos(jogo.baleia.angulo) * 4, random() * .6 + .3, 1.7, 1) }
    if (x.tipo === 'cauda') { gotas.chapa(x.x, altura(x.x, x.z), x.z, 2.7, 130); gotas.nevoa(x.x, .5, x.z, 12, 2.6, 2); if (!pref.calmo) vista.tremer(.6) }
  }
  jogo.eventos.length = 0
}
const baleiaCabeca = (q) => { const b = jogo.baleia; return q.set(b.pos.x + sin(b.angulo) * 5, b.altura(5) + 1.3 + nivelB, b.pos.z + cos(b.angulo) * 5) }
function erguer(m, s) { if (trofeu) cena.remove(trofeu.m); const f = jogo.pesca, c = m.clone(); c.scale.setScalar(s); cena.add(c); trofeu = { m: c, t: 0, de: boia.clone(), s, ouro: 0 }; gesto = 'festejar'; resta = 2.6; heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) }

function quadro(dt, desenhar = true) {
  if (comando(dt, jogo, passeio, paineis.aberto)) return
  dt = min(dt, .05); passeio.tempo(dt); conforto(); document.body.classList.toggle('com-ecra', paineis.aberto); document.body.classList.toggle('calmo', !!pref.calmo)
  if (passeio.tela && paineis.aberto) paineis.fechar(); $('hud').hidden = !!passeio.tela; if (passeio.tela) { seta.hidden = dica.hidden = true }
  congelado = !!passeio.tela && triangulos > 0; if (congelado) { sons.congelar(passeio.som, passeio.tela === 'lago'); passeio.som = ''; return }
  tempo += dt; const lidas = entradas.ler(), e = paineis.aberto ? { x: 0, z: 0 } : lidas; Object.assign(e, { puxar: !paineis.aberto && (seguraF || !!e.segurarSalto), trocar, esperar }); trocar = null; esperar = false; jogo.mar = pref.calmo ? .6 : 1
  menino.guardar(); const f = jogo.pesca; jogo.passo(dt, e, vista.az + PI); passeio.observar(dt); if (passeio.festa) { passeio.festa = false; heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2400) }
  if (f.boia) boia.set(f.boia.x, altura(f.boia.x, f.boia.z), f.boia.z); eventos(); const b = mov, p = b.pos, tarde = jogo.tarde

  // ---- luz do dia e da tarde
  uni.t.value = jogo.t; uni.tarde.value = tarde; uni.sol.value.set(.45 + .1 * tarde, .62 - .36 * tarde, .64 + .25 * tarde).normalize(); sol.color.copy(luzDia).lerp(luzTarde, tarde); sol.intensity = 3.1 - .7 * tarde; ceuLuz.color.copy(hd).lerp(ht, tarde); ceuLuz.groundColor.copy(gd).lerp(gt, tarde); ceuLuz.intensity = 1.75 - .35 * tarde; cena.fog.color.copy(HORIZONTE[0]).lerp(HORIZONTE[1], tarde)
  sol.target.position.set(p.x, p.y + .8, p.z); sol.position.copy(sol.target.position).addScaledVector(uni.sol.value, 26); barco.atualizar(dt, b, tarde, f.ocupado && f.fase !== 'corso' || !!trofeu)
  barco.chama.getWorldPosition(agua.u.luz.value); agua.u.luz.value.y = tarde; ilhas.atualizar(tarde)

  // ---- corpo do menino
  const pesca = f.ocupado && f.fase !== 'corso' || !!trofeu, comCana = pesca && f.modo !== 'rede' && !trofeu, nome = gesto && (resta -= dt) > 0 ? gesto : (gesto = null, !pesca ? 'parado' : f.fase === 'luta' || f.fase === 'gancho' || f.fase === 'puxarede' ? 'puxar' : f.fase === 'voa' || f.fase === 'carrega' || f.fase === 'mira' ? 'lancar' : 'esperar')
  heroi.cana(comCana); heroi.estado(nome); heroi.atualizar(dt, 1, null, { velocidade: min(4, b.velocidade * .35), giro: b.giro, noChao: true, vy: b.vy * .4, fracaoSalto: 0, acelera: 0, derrapa: 0, aterrou: 0 })
  const alvoR = f.boia && f.fase !== 'corso' ? atan2(boia.x - p.x, boia.z - p.z) : f.fase === 'gancho' ? b.angulo - PI / 2 : trofeu ? vista.az : b.angulo, bw = jogo.baleia; let olhar = 0; if (bw.ativa && bw.pos.y > -4) { const q = atan2(bw.pos.x - p.x, bw.pos.z - p.z) - b.angulo; olhar = max(-1, min(1, atan2(sin(q), cos(q)))) }
  menino.por(dt, b, { pescar: pesca, rumo: alvoR, forca: f.forca, olhar }); menino.vergar(dt, f.boia ? boia : v.set(p.x, -5, p.z), comCana ? f.forca : 0)

  // ---- linha, boia, rede e peixe na linha
  suporte.visible = f.fase === 'corso'; const voa = f.fase === 'voa' ? min(1, f.t / (f.modo === 'rede' ? .75 : .8)) : 1; linha.mira.visible = f.fase === 'mira' || f.fase === 'carrega'
  if (linha.mira.visible) { const s = f.modo === 'rede' ? 3.1 * jogo.ritmo.largo : 1.1; linha.mira.position.set(boia.x, boia.y + .12, boia.z); linha.mira.scale.setScalar(s) }
  if (f.boia && f.modo !== 'rede' && !['carrega'].includes(f.fase)) {
    const de = f.fase === 'corso' ? suporte.localToWorld(pontaCorso.set(0, 2, 0)) : menino.ponta, fundo = f.fase === 'gancho'; u.copy(boia); if (f.fase === 'voa') { u.lerpVectors(de, boia, voa); u.y += sin(voa * PI) * 2 } else if (f.fase === 'morde') u.y -= .12 + .08 * sin(tempo * 28); else if (fundo) u.y -= .3 + f.fundo * 3
    linha.boia.visible = f.fase !== 'luta' && !fundo; linha.boia.position.copy(u); linha.boia.rotation.set(sin(tempo * 2) * .2, 0, cos(tempo * 1.7) * .2); linha.boia.scale.setScalar(max(1, u.distanceTo(cam.position) * .11)); linha.fio(de, u, f.fase === 'luta' ? .02 * (1 - f.tensao) : fundo ? 0 : .09, cam.position, fundo ? null : altura)
    if (f.fase === 'corso' && b.velocidade > 1.5) jogo.campo.espumar(boia.x, boia.z, .7, .5)
  } else { linha.boia.visible = false; linha.fio(null) }
  if (fRede && (fRede.t += dt) > .9) fRede = null
  if (f.modo === 'rede' && (f.fase === 'voa' || f.fase === 'puxarede')) { const R = 3.1 * jogo.ritmo.largo; if (f.fase === 'voa') { v.copy(heroi.modelo.position).setY(p.y + 1.1).lerp(boia, voa); v.y += sin(voa * PI) * 2.1; linha.lancarRede(true, v.x, v.y, v.z, R * (.12 + .88 * min(1, voa * 1.5)), .5 * (1 - voa) + .12, null) } else { linha.lancarRede(true, boia.x, boia.y - .05, boia.z, R * (1 - .72 * f.puxada), .1 + .4 * f.puxada, f.puxada < .7 ? altura : null); linha.fio(heroi.modelo.localToWorld(v.set(0, .75, .35)), u.copy(boia).setY(boia.y + .4), .02, cam.position, null); jogo.campo.espumar(boia.x, boia.z, 1.9 * (1 - .5 * f.puxada), .5); if (random() < dt * 14) gotas.chapa(boia.x + random() - .5, boia.y + .1, boia.z + random() - .5, .5, 4) } }
  else if (fRede) linha.lancarRede(true, fRede.x, altura(fRede.x, fRede.z) - fRede.t * .8, fRede.z, 3.1 * (1 - fRede.t * .4), .1, null); else linha.lancarRede(false)
  // o peixe da luta: corre à tona e salta
  if (f.fase === 'luta') { if (peixeLuta?.id !== f.peixe.id) { tirar(); const m = modelos.get(f.peixe.id).clone(), s = max(.6, min(2, f.tam / 100 * 1.15)); m.scale.setScalar(s); cena.add(m); peixeLuta = { m, id: f.peixe.id, s, no: false } } const L = peixeLuta, ar = f.salto > 0, k = 1 - f.salto, a = atan2(boia.x - p.x, boia.z - p.z) - (f.puxa || 1) * PI / 2; L.m.position.set(boia.x, boia.y + (ar ? sin(k * PI) * (1 + L.s * .6) - .1 : -.12 * L.s - .1), boia.z); L.m.rotation.set(ar ? -cos(k * PI) * 1.05 : 0, a, ar ? sin(tempo * 21) * .5 : 0, 'YXZ'); L.m.rotateY(sin(tempo * (10 + 12 * f.tensao)) * .28); if (ar !== L.no) { chapinhar(boia.x, boia.z, L.s); L.no = ar } if (!ar) { jogo.campo.espumar(boia.x, boia.z, .8 + L.s * .4, .7); if (random() < dt * 18 * f.tensao) gotas.chapa(boia.x, boia.y, boia.z, .6 + L.s * .3, 5) } } else tirar()
  if (trofeu) { const q = trofeu; q.t += dt; const k = min(1, q.t / .55), K = 1 - (1 - k) ** 3; heroi.modelo.localToWorld(v.set(0, 1.27 + q.s * .14, .1)); q.m.position.lerpVectors(q.de, v, K); q.m.position.y += sin(k * PI) * 1.1; q.m.rotation.set(0, vista.az + PI / 2 - .3 + sin(q.t * 2) * .25, sin(q.t * 15) * .16 * exp(-q.t)); if (k === 1 && !q.ouro) { q.ouro = 1; gotas.ouro(v.x, v.y, v.z, 40) } if (q.t > 2.7) { cena.remove(q.m); trofeu = null } }

  // ---- baleia, saltos, espuma da proa
  { let h = 0; for (const o of [-6, 0, 6]) h += altura(bw.pos.x + sin(bw.angulo) * o, bw.pos.z + cos(bw.angulo) * o) / 3; nivelB += (h - nivelB) * (1 - exp(-dt * 3)) } baleia.atualizar(dt, bw, nivelB); if (bw.ativa) { for (let i = 0; i < 3; i++) { const o = -7 + random() * 14, y = bw.altura(o); if (y > -1.3) { const l = random() < .5 ? 1 : -1, w = 1.5 * (1 - (o / 10) ** 2), x = bw.pos.x + sin(bw.angulo) * o + cos(bw.angulo) * l * w, z = bw.pos.z + cos(bw.angulo) * o - sin(bw.angulo) * l * w; gotas.gota(x, altura(x, z) + .2, z, cos(bw.angulo) * l * 1.6 + sin(bw.angulo) * 3, 1.4 + random() * 2, -sin(bw.angulo) * l * 1.6 + cos(bw.angulo) * 3, .08 + random() * .13, .9) } } if (bw.t > 7.6 && baleia.ponta.y > .4) for (let i = 0; i < 6; i++) gotas.gota(baleia.ponta.x + cos(bw.angulo) * (random() - .5) * 5.4, baleia.ponta.y - .1, baleia.ponta.z - sin(bw.angulo) * (random() - .5) * 5.4, sin(bw.angulo) * 3, -.5, cos(bw.angulo) * 3, .07 + random() * .1, .9) }
  saltos.atualizar(dt, altura, chapinhar); gaivotas.atualizar(jogo.t, jogo)
  if ((spray += dt * max(0, b.velocidade - 2.6) * (b.noAr ? 0 : 1 + max(0, -b.vi) * 5)) > .1) { const n = min(7, spray / .1 | 0); spray = 0; for (let i = 0; i < n; i++) { const s = random() < .5 ? 1 : -1, a = b.angulo; gotas.gota(p.x + sin(a) * 1.7 - cos(a) * s * .3, p.y + .12, p.z + cos(a) * 1.7 + sin(a) * s * .3, b.vx * .75 - cos(a) * s * (1 + random() * 1.6), .9 + random() * (1 + b.velocidade * .15), b.vz * .75 + sin(a) * s * (1 + random() * 1.6), .035 + random() * .07, .7) } }
  rastro.atualizar(dt, b, altura); gotas.atualizar(dt)

  // ---- painéis
  const o = jogo.objetivo, livre = !paineis.aberto; paineis.atualizar(jogo); seta.hidden = !livre || o.id === 'fim' || !!passeio.tela; agulha.style.visibility = o.semRumo ? 'hidden' : ''; agulha.style.rotate = (atan2(o.x - p.x, p.z - o.z) + vista.az) + 'rad'; if (rumo.textContent !== o.texto) rumo.textContent = o.texto
  const D = !livre || passeio.tela ? '' : f.fase === 'morde' ? '<kbd>F</kbd> Agora!' : f.fase === 'luta' ? `<kbd>F</kbd> puxar, solte se ficar vermelho <kbd>${f.puxa > 0 ? 'A' : f.puxa < 0 ? 'D' : 'A D'}</kbd> contra o peixe` : f.fase === 'puxarede' ? '<kbd>F</kbd> segure para puxar a rede' : f.fase === 'mira' || f.fase === 'carrega' ? 'Solte <kbd>F</kbd> para lançar' : f.fase === 'espera' ? 'Espere a boia afundar' : f.fase === 'corso' ? (f.boa ? 'Boa velocidade! <kbd>F</kbd> recolher' : '<kbd>W</kbd> Navegue para a isca correr') : f.fase === 'gancho' ? '<kbd>F</kbd> desce, soltar sobe. Fique no brilho' : '<kbd>W</kbd> vela <kbd>A</kbd><kbd>D</kbd> leme <kbd>Shift</kbd> depressa <kbd>F</kbd> ' + { vara: 'lançar', rede: 'lançar a rede', corso: 'largar a linha', gancho: 'descer o gancho' }[f.modo] + ' <kbd>Tab</kbd> álbum'
  if (D !== caixaDica) { caixaDica = D; dica.innerHTML = D } dica.hidden = !D; if (nomeAte && tempo > nomeAte) { nomeAte = 0; nomeEl.classList.remove('v') }

  // ---- câmera, mar e imagem
  vista.atualizar(dt, p, { angulo: b.angulo, velocidade: b.velocidade, rola: b.rola, pesca: f.ocupado && f.fase !== 'corso' && f.fase !== 'carrega' && f.fase !== 'mira', prende: f.prende, boia: f.boia, trofeu: !!trofeu, baleia: bw.ativa && bw.t > 1 && bw.t < 12 ? bw.pos : null, calmo: pref.calmo, altura }, e)
  sons.atualizar(jogo, dt); if (passeio.som) { sons.tocar(passeio.som); passeio.som = '' }
  BRILHOS.forEach((k, i) => agua.u.brilhos.value[i].set(k.x, k.z, jogo.tesouros.has(k.id) ? -1 : 1)); barco.grupo.updateMatrixWorld(true); agua.atualizar(jogo, barco); ceu.atualizar(cam, jogo.t)
  if (desenhar) { renderer.info.reset(); renderer.render(cena, cam); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
diz('Pronto', 100); quadro(1 / 60); await renderer.compileAsync(cena, cam); quadro(1 / 60); abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()
let ant = performance.now(), media = 14, conta90 = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta90 > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta90 = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta90 = 0; medir() } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, paineis, vista, cam, cena, renderer, heroi, menino, barco, baleia, agua, ceu, ilhas, gotas, T, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }
