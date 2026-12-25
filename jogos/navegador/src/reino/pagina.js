import { comando } from '../sistemas/comando.js'
// Página do Reino: luz, chão com seis ambientes, fontes, obras, ajudantes e o Grande Farol num só ciclo.
import * as T from 'three'
import { criarLuz, criarImagem } from '../fase1/luz.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { audioDaPagina } from '../conforto/audio.js'
import { criarCeu, CEU } from '../casa/fora.js'
import { criarTerreno } from '../ilha/terreno.js'
import { criarVista } from '../ilha/camera.js'
import { N, TERRA, altura, centro } from '../ilha/relevo.js'
import { criarRecurso } from '../ilha/pecas/recursos.js'
import { criarAjudante, AJUDANTES } from '../ilha/pecas/ajudantes.js'
import { criarFarol } from '../ilha/pecas/construcoes.js'
import { TERRAS, RECURSOS, TEXTOS } from './regras.js'
import { criarSonsReino, preparar, acoes } from './sons.js'
import { JogoReino, TERRENO, meio, terraDe } from './jogo.js'
import { Governo, retomar, SAVE } from './ritmo.js'
import { criarHud, FERRAMENTAS } from './hud.js'
import { criarLotes } from './lotes.js'
import { criarGraos } from './graos.js'
import { pintura, corDe, partesDe, criarMarcas, criarVulto, todasFotos, vento } from './pecas.js'

const { min, max, exp, sin, cos, atan2, hypot, PI, floor, random } = Math, az = (n) => { const v = sin(n * 91.7 + 13.1) * 43758.5453; return v - floor(v) }
const abre = document.getElementById('abre'), diz = (t, p) => { document.getElementById('passo').textContent = t; abre.style.setProperty('--p', p + '%') }
const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), luz = criarLuz(cena, renderer), hemi0 = luz.hemi.intensity * 1.15, sol0 = luz.sol.intensity * .92, ceu = criarCeu(luz.ceu, CEU); cena.fog = null
const pref = preferencias(), jogo = new JogoReino(), governo = new Governo(jogo, pref); if (pref.iniciado) retomar(governo, ler(SAVE)); diz('Juntando areia', 20)
const noFarol = (c) => { const x = c % N, z = floor(c / N); return (x === 9 || x === 10) && (z === 9 || z === 10) }, MEIO_FAROL = [189, 190, 209, 210]

// ---- o mapa como o chão e a câmera o leem: ilhotas com letreiro no lugar das terras fechadas
const terreno = criarTerreno(pintura()); cena.add(terreno.grupo)
const mapa = { terra: new Uint8Array(N * N), alto: new Uint8Array(N * N), especiais: [] }, toque = { terra: mapa.terra, alto: new Uint8Array(N * N) }
const fechadas = () => TERRAS.filter((t) => !jogo.reino.abertas.has(t)), miolos = (t) => { const [x, z] = TERRENO[t]; return [0, 1, N, N + 1].map((k) => (z + 2) * N + x + 2 + k) }
function lerMapa() {
  const r = jogo.reino; mapa.terra.set(r.terra); mapa.alto.fill(0); toque.alto.fill(0)
  for (const t of fechadas()) for (const c of miolos(t)) mapa.terra[c] = 1
  for (const f of r.fontes) if (r.terra[f.c]) mapa.alto[f.c] = 1
  for (const o of r.construcoes) if (o.tipo !== 'caminho') { mapa.alto[o.c] = 1; if (o.tipo !== 'fogueira') toque.alto[o.c] = 1 }
  for (const c of MEIO_FAROL) { mapa.alto[c] = 1; toque.alto[c] = [0, 1, 2][r.farol] ?? 3 }
  mapa.especiais = [{ id: 'rua', celulas: r.construcoes.filter((o) => o.tipo === 'caminho').map((o) => o.c) }]
}

const lotes = criarLotes(cena, partesDe), chao = (x, z) => altura(mapa, x, z) - .02
function listar() {
  const r = jogo.reino, l = [], por = (id, chave, c, rot = 0, e = 1) => { const p = centro(c); l.push({ id, chave, x: p.x, y: chao(p.x, p.z), z: p.z, r: rot, e }) }
  for (const f of r.fontes) if (r.terra[f.c]) por('f' + f.c, `fonte:${f.recurso}:${!f.acordada ? 3 : f.pronta ? 0 : 1}`, f.c, floor(az(f.c) * 4) * PI / 2 + .3)
  for (const e of r.enfeites) if (r.terra[e.c]) por('e' + e.c, `bioma:${e.terra}:${e.qual}`, e.c, az(e.c) * 6.3, .85 + .25 * az(e.c * 3))
  for (const o of r.construcoes) if (o.tipo !== 'caminho') por('o' + o.id, `obra:${o.tipo}:${o.tipo === 'cabana' ? AJUDANTES.indexOf(o.oficio) : 0}`, o.c, o.tipo === 'fogueira' ? az(o.c) * 6 : viradas.get(o.id) ?? 0)
  for (const t of fechadas()) { const p = meio(t); l.push({ id: 'p' + t, chave: 'obra:placa:0', x: p.x, y: chao(p.x, p.z), z: p.z, r: .62, e: 1.15 }) }
  lotes.por(l)
}
/** As portas olham para um caminho ou para o lado mais livre. */
const viradas = new Map()
function virar() {
  const r = jogo.reino, cheia = new Set([...r.fontes, ...r.enfeites, ...r.construcoes.filter((o) => o.tipo !== 'caminho')].map((x) => x.c)), rua = new Set(r.construcoes.filter((o) => o.tipo === 'caminho').map((o) => o.c))
  for (const o of r.construcoes) { if (!['cabana', 'armazem', 'poco'].includes(o.tipo)) continue; let m = 0, n = -9; for (const [d, k] of [[N, 0], [1, 1], [-N, 2], [-1, 3]]) { const c = o.c + d, v = (r.terra[c] ? 2 : 0) + (cheia.has(c) ? -3 : 0) + (rua.has(c) ? 3 : 0) + (k < 2 ? 1 : 0); if (v > n) { n = v; m = k } } viradas.set(o.id, m * PI / 2) }
}
const farol = criarFarol(T); farol.grupo.position.y = TERRA - .02; farol.grupo.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.transparent }); cena.add(farol.grupo); farol.atualizar(0, 0, { calmo: true }); farol.etapa(jogo.reino.farol); // já erguido: sem crescer ao abrir a página
diz('Erguendo cabanas', 45)

// ---- ajudantes
const gente = new Map(), fardos = {}, fardo = (r) => fardos[r] ??= criarRecurso(T, r, 2).partes
function moverGente(dt) {
  const vivos = new Set(); for (const a of jogo.reino.ajudantes) {
    vivos.add(a.id); let g = gente.get(a.id); if (g && g.oficio !== a.oficio) { cena.remove(g.o.grupo); g.o.desligar(); gente.delete(a.id); graos.solta({ x: a.x, y: 1, z: a.z }, 10, .13, 1.6, .13); g = null }
    if (!g) { const o = criarAjudante(T, a.oficio); o.grupo.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); o.grupo.scale.setScalar(1.45); cena.add(o.grupo); gente.set(a.id, g = { o, oficio: a.oficio, leva: null, y: chao(a.x, a.z), r: a.rumo, passo: az(a.id) * 9 }) }
    if (g.leva !== a.carrega) { g.leva = a.carrega; g.o.mao.clear(); if (a.carrega) for (const p of fardo(a.carrega)) { const m = new T.Mesh(p.geo, p.mat); m.castShadow = true; g.o.mao.add(m) } }
    g.y += (chao(a.x, a.z) - g.y) * (1 - exp(-dt * 14)); g.r += atan2(sin(a.rumo - g.r), cos(a.rumo - g.r)) * (1 - exp(-dt * 11)); g.o.grupo.position.set(a.x, g.y, a.z); g.o.grupo.rotation.y = g.r
    g.o.atualizar(tempo + g.passo, dt, { anda: a.anda, trabalha: a.trabalha, carrega: a.carrega ? 1 : 0, contente: a.contente, noite })
  }
  for (const [id, g] of gente) if (!vivos.has(id)) { cena.remove(g.o.grupo); g.o.desligar(); gente.delete(id) }
}

const cam = new T.PerspectiveCamera(34, 1, .3, 640), vista = criarVista(cam), imagem = criarImagem(renderer, cena, cam), graos = criarGraos(cena), marcar = criarMarcas(cena, mapa), vulto = criarVulto(cena, chao); vista.alvo.dist = 34
const luzes = Array.from({ length: 5 }, () => { const l = new T.PointLight(0xffa24e, 0, 10, 1.6); cena.add(l); return l })

// ---- sons, botões, rato e teclas
const sons = audioDaPagina(pref, (mix) => criarSonsReino(mix), preparar, acoes)
let congelado = false, noite = 0, querNoite = 0, tempo = 0, dedo = null, vista0 = '', estadoFontes = ''
const escurecer = () => { querNoite = querNoite ? 0 : 1; hud.noite(!!querNoite) }
const hud = criarHud(document.getElementById('hud'), jogo, { som: () => sons.tocar('ui-click'), corDe, ferramenta: (f) => escolher(f), noite: escurecer, fazer: (a, calado) => agir(a, calado), ver(t) { const p = meio(t); vista.ver(p.x, p.z, 30) } })
function escolher(f) { jogo.ferramenta = f; dedo = null; vista0 = ''; hud.pintar(); sons.tocar('ui-click') }
function agir(a, calado) { const r = jogo.fazer(a); if (r.ok) mudou(); else if (!calado) hud.nota(r.motivo); return r }
function mudou() { lerMapa(); terreno.refazer(mapa); virar(); listar(); farol.etapa(jogo.reino.farol); hud.pintar(); vista0 = '' }
const obraEm = (c) => jogo.reino.construcoes.find((o) => o.c === c), fonteEm = (c) => jogo.reino.fontes.find((f) => f.c === c), terraFechada = (c) => fechadas().find((t) => { const [x, z] = TERRENO[t], a = c % N, b = floor(c / N); return a >= x && a < x + 6 && b >= z && b < z + 6 })
/** Clique com a mão: apanha, ou abre a carta do que lá está. */
function tocar(c) {
  const t = terraFechada(c); if (t) return hud.abrir({ terra: t }, true); if (noFarol(c)) return hud.abrir({ farol: true }, true)
  const o = obraEm(c); if (o?.tipo === 'cabana') return hud.abrir({ c }, true); if (o) return hud.nota(o.tipo === 'armazem' ? `Cabem ${jogo.reino.limite} de cada coisa` : 'Segure e arraste para mudar de lugar')
  const f = fonteEm(c); if (!f) return hud.fechar(); if (!f.acordada) { hud.abrir({ terra: terraDe(jogo.reino, c) }, true); return hud.nota('Esta fonte está dormindo') }
  const r = agir({ tipo: 'apanhar', c }); if (r.ok) lotes.pular('f' + c, -.35)
}
function usar(c, calado) {
  const f = jogo.ferramenta, p = centro(c); if (f === 'tirar') { if (agir({ tipo: 'tirar', c }, calado).ok) graos.solta({ x: p.x, y: 1, z: p.z }, 8, .09, 1.6, .15); return }
  const t = terraFechada(c); if (t) { if (!calado) hud.abrir({ terra: t }, true); return }
  if (!agir({ tipo: 'por', qual: f, c, ...(f === 'cabana' && { oficio: jogo.oficio }) }, calado).ok) return
  const o = obraEm(c); if (o) lotes.pular('o' + o.id); if (!pref.calmo) graos.solta({ x: p.x, y: .8, z: p.z }, 7, .1, 1.5, .13); if (f === 'cabana') { escolher('mao'); hud.abrir({ c }) } else if (f === 'armazem') escolher('mao')
}
const teclas = new Set(), rato = { x: 0, y: 0 }
addEventListener('keydown', (e) => {
  if (governo.tela || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'Escape' && (hud.fechar() || jogo.ferramenta !== 'mao')) { escolher('mao'); return e.stopImmediatePropagation() }
  const k = /^Digit([1-7])$/.exec(e.code), solta = { KeyN: escurecer, KeyM: () => hud.melhorias(), KeyG: () => hud.abrir({ farol: true }, true) }[e.code] ?? (k && (() => escolher(Object.keys(FERRAMENTAS)[k[1] - 1])))
  if (solta) { if (!e.repeat) solta(); return } teclas.add(e.code)
}, true); addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', () => { teclas.clear(); dedo = null })
const onde = (e) => { rato.x = e.clientX / innerWidth * 2 - 1; rato.y = 1 - e.clientY / innerHeight * 2; rato.dentro = e.target === tela }, celula = () => vista.tocar(toque, rato.x, rato.y)
addEventListener('pointerdown', (e) => {
  if (governo.tela || e.target !== tela) return; onde(e); tela.focus(); if (e.button) { dedo = { gira: e.button === 2, move: e.button === 1 }; e.preventDefault(); return }
  const c = celula(); if (jogo.ferramenta !== 'mao') { dedo = { pinta: ['caminho', 'tirar'].includes(jogo.ferramenta), feitas: new Set([c]) }; if (c >= 0) usar(c); return }
  dedo = { c, x: e.clientX, y: e.clientY, obra: c >= 0 ? obraEm(c) : null, longe: false }
})
addEventListener('pointermove', (e) => {
  onde(e); if (!dedo || governo.tela) return; if (dedo.gira) return vista.girar(e.movementX * .006, e.movementY * .005)
  const desliza = () => vista.andar(-e.movementX * vista.real.dist * .0011, -e.movementY * vista.real.dist * .0014); if (dedo.move) return desliza()
  if (dedo.pinta) { const c = celula(); if (c >= 0 && !dedo.feitas.has(c)) { dedo.feitas.add(c); usar(c, true) } return }
  if (dedo.x != null) { if (hypot(e.clientX - dedo.x, e.clientY - dedo.y) > 8) dedo.longe = true; if (dedo.longe && !dedo.obra) desliza() }
})
addEventListener('pointerup', (e) => {
  const d = dedo; dedo = null; vista0 = ''; if (!d || d.x == null || governo.tela) return; onde(e); if (!d.longe) { if (d.c >= 0) tocar(d.c); return }
  const c = d.obra && rato.dentro ? celula() : -1; if (c >= 0 && c !== d.c && agir({ tipo: 'mudar', de: d.c, c }).ok) lotes.pular('o' + d.obra.id, -.4)
})
addEventListener('contextmenu', (e) => { if (e.target === tela) e.preventDefault() }); addEventListener('wheel', (e) => { if (e.target === tela && !governo.tela) vista.zoom(exp(e.deltaY * .0011)) }, { passive: true })
const conforto = ligarGuia(governo, tela, () => { teclas.clear(); dedo = null }, () => { hud.fechar(); mudou(); vista.ver(0, 0, 34) })

let escala = 1, larg = 0, alt = 0
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); graos.altura(h); if (congelado) imagem.desenhar(tempo, vista.real.dist) }
addEventListener('resize', medir); medir()

/** O que o chão mostra: o alcance e o efeito do que se está a pôr ou a mudar. */
function apontar() {
  const alvo = rato.dentro && !dedo?.gira && !dedo?.move ? celula() : -1, leva = dedo?.obra && dedo.longe ? dedo.obra : null, f = jogo.ferramenta, r = jogo.reino, v = [alvo, f, leva?.id, r.versao, ...RECURSOS.map((x) => r.tem[x])].join(); if (v === vista0) return; vista0 = v
  tela.style.cursor = leva ? 'grabbing' : ''; if (alvo < 0) { marcar([]); return vulto('') }
  const l = [], tipo = leva?.tipo ?? (f !== 'mao' && f !== 'tirar' ? f : ''), a = leva ? { tipo: 'mudar', de: leva.c, c: alvo } : tipo ? { tipo: 'por', qual: tipo, c: alvo, oficio: jogo.oficio } : f === 'tirar' ? { tipo: 'tirar', c: alvo } : null
  const alcance = (t, c) => { if (['poco', 'fogueira'].includes(t)) for (const q of r.alcance(t, c)) if (q !== alvo && r.terra[q]) l.push([q, ...(t === 'poco' ? [.2, .5, .8] : [.8, .4, .12])]) }
  if (!a) { const t = terraFechada(alvo), o = obraEm(alvo), q = t ? miolos(t) : noFarol(alvo) ? MEIO_FAROL : fonteEm(alvo) || o ? [alvo] : []; if (o) alcance(o.tipo, o.c); if (q.length) tela.style.cursor = 'pointer'; marcar([...l, ...q.map((c) => [c, 1, .86, .5])]); return vulto('') }
  const p = r.pode(a), e = r.efeito(a); if (tipo) alcance(tipo, alvo); for (const c of e.acorda) l.push([c, .5, 1.2, .3]); for (const c of e.adormece) l.push([c, .75, .3, 1.05]); l.push([alvo, ...(p.ok ? [1, .86, .5] : [1, .3, .2])]); marcar(l)
  vulto(tipo ? `obra:${tipo}:${tipo === 'cabana' ? AJUDANTES.indexOf(leva?.oficio ?? jogo.oficio) : 0}` : '', alvo, p.ok)
}

const corNoite = new T.Vector3(.50, .62, .98), corDia = new T.Vector3(1, 1, 1), alvoSol = new T.Vector3(); let triangulos = 0, chamadas = 0, fumo = 0, gravaEm = 0, gravada = jogo.reino.versao, autosalva = 20
/** Neve, folhas, brasas e brilhos em cada terra; fumo nas cabanas e fogueiras. */
function ambiente(dt) {
  if (pref.calmo || (fumo += dt) < .12) return; fumo = 0; const r = jogo.reino, um = (l) => l[floor(random() * l.length)], t = um([...r.abertas]), [x0, z0] = TERRENO[t], { x, z } = centro((z0 + floor(random() * 6)) * N + x0 + floor(random() * 6))
  if (t === 'neve') graos.um({ x, z, y: 7, vx: .3, vy: -1.1, vz: .1, r: 1, g: 1.05, b: 1.15, a: .8, vida: 6, tam: .12 }); if (t === 'outono') graos.um({ x, z, y: 4, vx: .6, vy: -.6, vz: .2, r: 1, g: .42, b: .1, a: .9, vida: 5, tam: .13 })
  if (t === 'vulcao') graos.um({ x, z, y: .7, vx: .1, vy: .9, r: 1.7, g: .5, b: .1, a: .9, vida: 2.4, tam: .08 }); if (t === 'cristal') graos.um({ x, z, y: .8 + random() * 2, vy: .15, r: .5, g: 1.1, b: 1.5, a: .9, vida: 1.6, tam: .1 })
  const f = um(r.construcoes.filter((o) => o.tipo === 'fogueira' || o.tipo === 'cabana')); if (f) { const p = centro(f.c), fogo = f.tipo === 'fogueira'; graos.um({ x: p.x, y: fogo ? 1.1 : 2.3, z: p.z, vx: .25, vy: .75, vz: .08, r: .62 - .5 * noite, g: .60 - .47 * noite, b: .58 - .40 * noite, a: fogo ? .3 : .2, vida: 3, tam: .4, g0: -.05, cresce: .4 }) }
}
function acontecer(v) {
  const p = v.c >= 0 ? centro(v.c) : v
  if (v.tipo === 'acordou') { graos.solta({ x: p.x, y: 1, z: p.z }, 26, .14, 3, .17); lotes.pular('f' + v.c, -.6) } if (v.tipo === 'adormeceu') lotes.pular('f' + v.c, .15)
  if (v.tipo === 'apanhou' && v.c >= 0) { graos.solta({ x: p.x, y: 1, z: p.z }, 5, .1, 1.5, .12); lotes.pular('f' + v.c, -.25) }
  if (v.tipo === 'abriu') { hud.nota(`${TEXTOS.terras[v.terra]?.nome ?? 'Uma terra'} subiu do mar!`, 4); const m = meio(v.terra); for (let i = 0; i < 5; i++) graos.solta({ x: m.x + (az(i) - .5) * 12, y: 1.5, z: m.z + (az(i + 9) - .5) * 12 }, 18, null, 4, .2) }
  if (v.tipo === 'etapa') graos.solta({ x: 0, y: 2, z: 0 }, 60, .13, 5, .2); if (v.tipo === 'festa') for (let i = 0; i < 9; i++) graos.solta({ x: (az(i) - .5) * 14, y: 5 + az(i * 3) * 5, z: (az(i + 5) - .5) * 14 }, 26, null, 4.5, .24)
  if (['abriu', 'etapa', 'festa', 'inicio'].includes(v.tipo)) mudou()
}
function quadro(dt, desenhar = true) {
  if (comando(dt, jogo, governo)) return
  conforto(); if (governo.tela) { congelado = true; sons.congelar(governo.som); governo.som = ''; governo.tempo(dt); return } congelado = false
  dt = max(0, min(dt, .05)); tempo += dt; const t = (...x) => +x.some((k) => teclas.has(k)), a = dt * vista.real.dist * .75
  vista.andar((t('KeyD', 'ArrowRight') - t('KeyA', 'ArrowLeft')) * a, (t('KeyS', 'ArrowDown') - t('KeyW', 'ArrowUp')) * a); if (t('KeyQ', 'KeyE')) vista.girar((t('KeyE') - t('KeyQ')) * dt * 1.6, 0)
  jogo.passo(dt); for (const v of jogo.eventos) acontecer(v)
  governo.observar(dt); governo.tempo(dt); if (jogo.reino.versao !== gravada) { gravada = jogo.reino.versao; gravaEm = 1.5 } if (gravaEm && (gravaEm -= dt) <= 0) { gravaEm = 0; governo.salvar() } if ((autosalva -= dt) <= 0) { autosalva = 20; governo.salvar() }
  sons.atualizar(jogo, dt); if (governo.som) { sons.tocar(governo.som); governo.som = '' } jogo.eventos.length = 0
  const s = jogo.reino.fontes.map((f) => f.acordada ? f.pronta ? 0 : 1 : 3).join(''); if (s !== estadoFontes) { if (estadoFontes) jogo.reino.fontes.forEach((f, i) => { if (s[i] === '0' && estadoFontes[i] === '1') lotes.pular('f' + f.c, -.5) }); estadoFontes = s; listar() }
  const calma = pref.calmo ? .4 : 1; noite += (querNoite - noite) * (1 - exp(-dt * 1.4)); vento.t.value = tempo * calma; terreno.atualizar(tempo * calma, dt, noite); lotes.atualizar(dt)
  farol.atualizar(tempo, dt, { noite, calmo: !!pref.calmo }); moverGente(dt); ambiente(dt); graos.atualizar(dt); vista.atualizar(dt); apontar(); hud.atualizar(dt)
  cam.getWorldDirection(alvoSol).setY(0).normalize().multiplyScalar(-24); alvoSol.x += vista.real.x * .5; alvoSol.z += vista.real.z * .5; luz.atualizar(tempo, alvoSol, cam); ceu.noite.value = noite; ceu.t.value = tempo
  luz.sol.intensity = sol0 * (1 - .93 * noite); luz.hemi.intensity = hemi0 * (1 - .18 * noite); cena.environmentIntensity = .85 - .6 * noite
  const longe = (p) => hypot(p.x - vista.real.x, p.z - vista.real.z), fogos = jogo.reino.construcoes.filter((o) => o.tipo === 'fogueira').map((o) => centro(o.c)).sort((p, q) => longe(p) - longe(q)); luzes.forEach((q, i) => { const p = fogos[i]; q.intensity = p ? (5 + 21 * noite) * (.9 + .1 * sin(tempo * 9 + i * 2)) : 0; if (p) q.position.set(p.x, TERRA + .9, p.z) })
  imagem.fim.tinta.value.lerp(noite > .5 ? corNoite : corDia, 1 - exp(-dt * 3)); imagem.fim.forca.value = pref.calmo ? 0 : .7 * pref.desfoque / 100
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, vista.real.dist); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
hud.fotos(todasFotos(renderer, RECURSOS)); mudou(); diz('Chamando os ajudantes', 80); quadro(1 / 60)
await renderer.compileAsync(cena, cam); diz('Pronto', 100); quadro(1 / 60); abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!governo.tela) tela.focus()
let ant = performance.now(), media = 14, conta = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.6, escala - .08); medir(); conta = 0 } else if (media < 12.5 && escala < 1) { escala = min(1, escala + .05); medir(); conta = 0 } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, governo, vista, cam, cena, renderer, hud, gente, lotes, mudou, agir, escolher, tocar, T, pausa: false, get medida() { return { triangulos, chamadas, escala, larg, alt } } }
