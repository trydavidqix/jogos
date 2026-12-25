// Página da fase 4: junta luz, colina, moinho, cozinha, brinquedos, areia, regras, herói e raposa num só ciclo.
import * as T from 'three'
import { criarLuz } from './luz4.js'
import { criarImagem } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { criarCamera } from '../fase1/camera.js'
import { desfaz } from '../fase2/desfaz.js'
import { criarMata4 } from './mata4.js'
import { criarBrinquedos } from './brinquedos.js'
import { criarLugares } from './lugares.js'
import { criarAreia } from './areia.js'
import { criarHud } from './hud.js'
import { JogoFase4, pontoTrilho } from './jogo.js'
import * as P from './plano.js'
import { ligarMochila } from '../mochila/ligar.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { criarArticulacao } from '../heroi/articula.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { Passeio, retomar, SAVE } from './ritmo.js'

const { min, max, abs, exp, atan2, sin, cos, sqrt, PI } = Math, IDADE = 2
const abre = document.getElementById('abre'), corte = document.getElementById('corte'), passoTexto = document.getElementById('passo'), diz = (t, p) => { passoTexto.textContent = t; abre.style.setProperty('--p', p + '%') }, folga = () => new Promise((r) => setTimeout(r))
const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), luz = criarLuz(cena, renderer); diz('Semeando papoilas', 12)
const chegaHeroi = carregarHeroi(renderer, IDADE), chegaRaposa = carregarRaposa().catch((e) => { console.warn('raposa', e); return null })
const M = await carregarMateriais(renderer); diz('Subindo o moinho', 35); await folga()
const mata = await criarMata4(cena, M); diz('Pondo a mesa', 60); await folga()
const lugares = criarLugares(T, M, mata.pecas); cena.add(lugares.grupo, lugares.cozinha); diz('Alisando a areia', 75); await folga()
const areia = criarAreia(T, M); cena.add(areia.grupo); const brinq = criarBrinquedos(pontoTrilho); cena.add(brinq.grupo)
const heroi = await chegaHeroi, raposa = await chegaRaposa; diz('Dando corda', 88); desfaz(mata.grupo); desfaz(lugares.grupo)
const colisores = [...mata.colisores, ...lugares.colisores], jogo = new JogoFase4({ colisores }), pref = preferencias(), hud = criarHud(document.getElementById('hud'), pref), passeio = new Passeio(jogo, pref)
const retomou = pref.iniciado && retomar(passeio, ler(SAVE))
const chaoCam = (x, z) => P.altura(x, z), vista = criarCamera(tela, colisores, chaoCam, null, 2.4), { cam } = vista, imagem = criarImagem(renderer, cena, cam)
cena.add(heroi.modelo); heroi.cana(false); heroi.modelo.traverse((o) => { if (o.isMesh) o.castShadow = true }); const corpo = criarArticulacao(heroi); let braco1 = 0

// pá na mão enquanto cava
const pa = lugares.pa?.clone?.() ?? null; if (pa) { pa.visible = false; cena.add(pa) }

const NL = 6, pontos = Array.from({ length: NL }, () => { const l = new T.PointLight(0xffa04a, 0, 9, 1.8); cena.add(l); return l })
const acesas = lugares.luzes.map((l) => ({ ...l, p: new T.Vector3(l.x, l.y, l.z), alc: l.alcance ?? (P.naCozinha(l.x) ? 34 : 10) }))
const mochila = await ligarMochila({ fase: 4, cena, jogo, plano: P, guia: passeio, tela, save: SAVE, retomou })
let entradas = ligarEntradas(window), voltar = false, rato = false, planar = false, congelado = false; const teclas = new Set()
addEventListener('keydown', (e) => { teclas.add(e.code); if (e.repeat) return; if (e.code === 'KeyR') voltar = true; if (e.code === 'KeyG') planar = true }); addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', () => { teclas.clear(); rato = false })
tela.addEventListener('pointerdown', (e) => { if (e.button === 0) rato = true }); addEventListener('pointerup', () => { rato = false }); vista.por(jogo.mov.angulo + PI, -.06)
const conforto = ligarGuia(passeio, tela, () => { entradas.desligar(); entradas = ligarEntradas(window); teclas.clear(); voltar = rato = planar = false }, () => vista.por(P.INICIO.rumo + PI, -.06))

let escala = 1, larg = 0, alt = 0
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); if (congelado) imagem.desenhar(tempo, jogo.modo === 'aviao' ? longe : vista.dist) }
addEventListener('resize', medir); medir()

// ---- câmera do avião: atrás e por cima, sem entrar nos móveis
const K = P.COZINHA, caixas = Object.values(P.MOVEIS), alvoC = new T.Vector3(), olhoC = new T.Vector3(), frente = new T.Vector3(), cimaC = new T.Vector3(), prova = new T.Vector3(); let longe = 6.4, novoVoo = true
const tapado = (p) => p.x < K.x - K.hx + .6 || p.x > K.x + K.hx - .6 || p.z < K.z - K.hz + .6 || p.z > K.z + K.hz - .6 || p.y < .5 || p.y > K.alto - .8 || caixas.some((c) => abs(p.x - c.x) < c.hx + .35 && abs(p.z - c.z) < c.hz + .35 && p.y > c.y0 - .35 && p.y < c.y1 + .35)
function seguirAviao(dt, a) {
  frente.set(sin(a.rumo) * cos(a.inclina), sin(a.inclina), cos(a.rumo) * cos(a.inclina)); olhoC.copy(frente).multiplyScalar(-1); olhoC.y = -frente.y * .75 + .34; olhoC.normalize()
  let l = 6.6; for (let i = 1; i <= 14; i++) { prova.set(a.x, a.y + .7, a.z).addScaledVector(olhoC, 6.6 * i / 14); if (tapado(prova)) { l = max(2.6, 6.6 * (i - 1) / 14); break } }
  longe += (l - longe) * (novoVoo ? 1 : 1 - exp(-dt * (l < longe ? 14 : 2.4))); prova.set(a.x, a.y + .7, a.z).addScaledVector(olhoC, longe); prova.y = max(.45, prova.y)
  if (novoVoo) cam.position.copy(prova); else cam.position.lerp(prova, 1 - exp(-dt * 9)); alvoC.set(a.x, a.y + .95, a.z).addScaledVector(frente, 9)
  cimaC.set(sin(a.rola * .30) * cos(a.rumo), 1, -sin(a.rola * .30) * sin(a.rumo)).normalize(); cam.up.lerp(cimaC, novoVoo ? 1 : 1 - exp(-dt * 6)).normalize(); cam.lookAt(alvoC); const fv = 56 + max(0, a.velocidade - 11) * 1.6; cam.fov += (fv - cam.fov) * (1 - exp(-dt * 3)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); novoVoo = false
}

const solto = { pos: new T.Vector3(), angulo: 0, noChao: true, velocidade: 0, vy: 0, vx: 0, vz: 0, nadando: false, galeria: { bloqueado: () => false }, piso: (x, z) => solto.pos.y, estado: 'parado', agil: null }
const olhoRaposa = { get pos() { return jogo.mov.pos }, get angulo() { return jogo.mov.angulo }, get noChao() { return jogo.mov.noChao }, get velocidade() { return jogo.mov.velocidade }, get vy() { return jogo.mov.vy }, get vx() { return jogo.mov.vx }, get vz() { return jogo.mov.vz }, nadando: false, galeria: { bloqueado: (x, z) => jogo.mov.bloqueado(x, z, jogo.mov.pos.y) }, piso: (x, z) => jogo.mov.piso(x, z, jogo.mov.pos.y + .4), get estado() { return jogo.mov.estado }, get agil() { return null } }
const tinta = new T.Vector3(), banco = new T.Vector3(), eu = new T.Vector3()

let tempo = 0, antes = { chao: true, vy: 0, saltos: 0, angulo: jogo.mov.angulo }, gesto = null, resta = 0, derrapava = false, quieto = 0, triangulos = 0, chamadas = 0, eraDentro = false, veu = 0, cavou = 0
const fazer = (n) => { gesto = n; resta = heroi.duracao(n); quieto = 0 }
function quadro(dt, desenhar = true) {
  if (mochila.passo(dt)) return
  dt = min(dt, .05); passeio.tempo(dt); conforto(); congelado = !!passeio.tela && triangulos > 0; if (congelado) { hud.congelar(passeio.som, passeio.tela === 'lago'); passeio.som = ''; return }
  tempo += dt; const e = entradas.ler(), m = jogo.mov, usa = jogo.modo === 'aviao' || jogo.feitos.has('pa')
  e.agir = teclas.has('KeyF') || rato && usa; e.subir = teclas.has('Space') || !!e.segurarSalto; e.planar = planar; planar = false; if (voltar) { e.voltar = true; voltar = false }
  cam.getWorldDirection(frente); e.mira = { x: cam.position.x, y: cam.position.y, z: cam.position.z, dx: frente.x, dy: frente.y, dz: frente.z }
  if (jogo.feitos.has('pa') && !jogo.feitos.has('roda')) e.inclina = .40 // de cima vê-se o canal
  jogo.passo(dt, e, vista.az); passeio.observar(dt); if (passeio.festa) { passeio.festa = false; heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) } const { modo } = jogo, voando = modo === 'aviao', p = m.pos, mexe = e.x || e.z, dentro = voando
  if (dentro !== eraDentro) { eraDentro = dentro; veu = 1; novoVoo = true; antes.angulo = m.angulo; cam.up.set(0, 1, 0); if (!dentro) vista.por(m.angulo + PI, .16) }
  veu = max(0, veu - dt * 1.1); corte.style.opacity = min(1, veu * 1.6)
  for (const v of jogo.eventos) { brinq.evento(v, jogo); areia.evento?.(v, jogo); if (['entrega', 'cozinha', 'concha', 'farol', 'roda'].includes(v.tipo)) { heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) } if (v.tipo === 'fim') fazer('festejar'); if (v.tipo === 'cava') cavou = .3 }
  hud.atualizar(jogo, dt, voando ? jogo.aviao.rumo + PI : vista.az, cam); if (passeio.som) { hud.tocar(passeio.som); passeio.som = '' } jogo.eventos.length = 0; cavou = max(0, cavou - dt); if (modo === 'cavar') cavou = max(cavou, .15)

  // corpo do menino
  const pisa = voando || m.noChao, aterrou = m.noChao && !antes.chao && !voando ? max(0, -antes.vy) : 0
  if (mexe || !pisa || voando || cavou) { if (gesto !== 'travar' || !m.derrapa || voando) gesto = null; quieto = 0 } else if (aterrou > 1.5) fazer('aterrar'); else if (m.derrapa && !derrapava) fazer('travar'); else if (!gesto && (quieto += dt) > 8) fazer(Math.random() < .6 ? 'olhar' : 'espreguicar')
  derrapava = m.derrapa; if (gesto && (resta -= dt) <= 0) gesto = null
  const nome = voando ? 'parado' : gesto ?? m.estado, ritmo = VISUAL[IDADE].passo[nome]
  corpo.restaurar(); heroi.estado(nome, nome === 'saltar' && m.saltos !== antes.saltos); let giro = voando ? jogo.aviao.rola * -1.6 : m.angulo - antes.angulo; if (!voando) giro = dt ? atan2(sin(giro), cos(giro)) / dt : 0
  if (voando) { brinq.atualizar(tempo, dt, jogo, alt); brinq.grupo.updateMatrixWorld(true); eu.set(0, -.12, .0).applyMatrix4(brinq.aviao.matrixWorld); heroi.modelo.position.copy(eu); heroi.modelo.rotation.copy(brinq.aviao.rotation) } else { heroi.modelo.position.set(p.x, p.y, p.z); heroi.modelo.rotation.set(0, m.angulo, 0, 'YXZ') }
  const mole = heroi.atualizar(dt, ritmo && !gesto ? min(1.5, max(.55, m.velocidade / ritmo)) : 1, gesto ? cam : null, voando ? { velocidade: jogo.aviao.velocidade * .4, giro, noChao: true, vy: 0, fracaoSalto: 1, acelera: 0, derrapa: false, aterrou: 0 } : { velocidade: m.velocidade, giro, noChao: m.noChao, vy: m.vy, fracaoSalto: m.fracaoSalto, acelera: m.acelera, derrapa: m.derrapa, aterrou })
  if (!voando) { heroi.modelo.rotation.set(mole.inclinaX, m.angulo, mole.inclinaZ, 'YXZ'); const lado = 1 - mole.achata * .5; heroi.modelo.scale.set(lado, 1 + mole.achata, lado) } else heroi.modelo.scale.setScalar(1)
  const quer = voando || cavou ? 1 : 0; braco1 += (quer - braco1) * (1 - exp(-dt * 10))
  if (braco1 > .01) {
    corpo.guardar(); const golpe = sin(tempo * 9), r = voando ? jogo.aviao.rola : 0
    if (voando) corpo.inclinar(corpo.tronco, .10 * braco1, 0, -r * .22 * braco1); else corpo.inclinar(corpo.tronco, (.42 + .14 * golpe) * braco1, .12 * golpe * braco1, 0)
    for (const { s, braco, manga, cotovelo } of corpo.lados) { if (voando) { corpo.apontar(braco, s * .22, -.42 + s * r * .25, .9, braco1, manga); corpo.apontar(cotovelo, -s * .35, .10 + s * r * .25, 1, braco1) } else { corpo.apontar(braco, -s * .10 + .10, -.95 + .22 * golpe, .75, braco1, manga); corpo.apontar(cotovelo, -s * .22, -.55 + .3 * golpe, 1, braco1) } } corpo.limitar(dt)
  } else corpo.esquecer()
  if (pa) { pa.visible = !voando && jogo.feitos.has('pa') && !jogo.feitos.has('farol'); if (pa.visible) { const g = sin(tempo * 9) * braco1, a = m.angulo; if (braco1 > .3) { pa.position.set(p.x + sin(a) * .52 + cos(a) * .10, p.y + .34 + .07 * g, p.z + cos(a) * .52 - sin(a) * .10); pa.rotation.set(-.62 + .22 * g, a, 0, 'YXZ') } else { pa.position.set(p.x - sin(a) * .20, p.y + .55, p.z - cos(a) * .20); pa.rotation.set(.12, a + PI / 2, .75, 'YXZ') } } }

  // raposa: ao leme do trenzinho ou atrás do menino
  if (raposa) {
    if (voando) { const l = brinq.locomotiva; banco.set(0, .98, -.98).applyMatrix4(l.matrixWorld); solto.pos.copy(banco); solto.angulo = l.rotation.y; raposa.guia.pos && Object.assign(raposa.guia.pos, { x: banco.x, y: banco.y, z: banco.z }); raposa.atualizar(dt, solto, heroi, false); raposa.modelo.visible = true; raposa.modelo.position.copy(banco); raposa.modelo.rotation.set(l.rotation.x, l.rotation.y, 0); raposa.modelo.scale.setScalar(.72) }
    else raposa.atualizar(dt, olhoRaposa, heroi, false)
  }
  antes = { chao: m.noChao, vy: m.vy, saltos: m.saltos, angulo: m.angulo }

  // câmera, luz e cenário
  if (voando) seguirAviao(dt, jogo.aviao); else vista.atualizar(dt, m, modo, e)
  lugares.cozinha.visible = brinq.grupo.visible = dentro; lugares.grupo.visible = areia.grupo.visible = !dentro
  uni.t.value = tempo; uni.eu.value.copy(heroi.modelo.position); luz.atualizar(tempo, dt, heroi.modelo.position, cam, jogo.noite, dentro, jogo); imagem.fim.tinta.value.lerp(tinta.copy(luz.at.tinta).multiplyScalar(.78 + .22 * pref.brilho / 100), 1 - exp(-dt * 4)); imagem.fim.forca.value = pref.calmo ? 0 : (voando ? .55 : 1) * pref.desfoque / 100
  mata.atualizar(tempo, cam, alt, jogo.noite, dentro, jogo); lugares.atualizar(tempo, dt, jogo); if (!dentro) areia.atualizar(tempo, dt, jogo, cam)
  const foco = voando ? cam.position : heroi.modelo.position; for (const l of acesas) l.d = l.ligada && !l.ligada() ? 1e9 : l.p.distanceToSquared(foco) / (l.alc * l.alc); acesas.sort((a, b) => a.d - b.d)
  pontos.forEach((l, i) => { const a = acesas[i]; if (!a || a.d > 1e6) { l.intensity *= .9; return } if (!l.position.equals(a.p)) { l.position.copy(a.p); l.intensity = 0; l.color.set(a.cor ?? 0xffa04a); l.distance = a.alc } const q = (dentro ? 60 : mistura(3, 8, jogo.noite)) * min(3, a.forca ?? 1) * (.9 + (pref.calmo ? 0 : .1) * sin(tempo * 7 + i * 3) * sin(tempo * 3.1 + i)); l.intensity += (q * T.MathUtils.smoothstep(2.6 - sqrt(a.d), 0, .8) - l.intensity) * (1 - exp(-dt * 5)) })
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, voando ? longe : vista.dist); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
const mistura = P.mistura
diz('Pronto', 100); quadro(1 / 60); lugares.cozinha.visible = brinq.grupo.visible = true; await renderer.compileAsync(cena, cam); quadro(1 / 60)
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()

let ant = performance.now(), media = 14, conta = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, vista, cam, cena, renderer, luz, imagem, mata, lugares, areia, brinq, heroi, raposa, P, T, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }
