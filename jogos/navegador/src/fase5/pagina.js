// Página da fase 5: junta luz, ilhota, forte, navios, mar, polvo, Tenaz, regras, herói e raposa num só ciclo.
import * as T from 'three'
import { criarLuz } from './luz5.js'
import { criarImagem } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { criarCamera } from '../fase1/camera.js'
import { desfaz } from '../fase2/desfaz.js'
import { criarMata5 } from './mata5.js'
import { criarCameraFuga } from './camera5.js'
import { criarPolvo, criarCorrente } from './polvo.js'
import { criarTenaz } from './tenaz.js'
import { criarLugares } from './lugares.js'
import { criarMar } from './mar.js'
import { criarHud } from './hud.js'
import { JogoFase5 } from './jogo.js'
import * as P from './plano.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { criarArticulacao } from '../heroi/articula.js'
import { criarPoseAgil } from '../heroi/pose-agil.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'

const { min, max, abs, exp, atan2, sin, cos, sqrt, PI } = Math, IDADE = 2
const abre = document.getElementById('abre'), corte = document.getElementById('corte'), passoTexto = document.getElementById('passo'), diz = (t, p) => { passoTexto.textContent = t; abre.style.setProperty('--p', p + '%') }, folga = () => new Promise((r) => setTimeout(r))
const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), luz = criarLuz(cena, renderer); diz('Juntando as nuvens', 12)
const chegaHeroi = carregarHeroi(renderer, IDADE), chegaRaposa = carregarRaposa().catch((e) => { console.warn('raposa', e); return null })
const M = await carregarMateriais(renderer); diz('Pondo as redes a secar', 35); await folga()
const mata = await criarMata5(cena, M); diz('Encalhando os navios', 55); await folga()
const lugares = criarLugares(T, M, mata.pecas); cena.add(lugares.grupo); diz('Levantando a ressaca', 72); await folga()
const mar = criarMar(T, M); cena.add(mar.grupo); const polvo = criarPolvo(), tenaz = criarTenaz(), corrente = criarCorrente(150, .42), presa = criarCorrente(110, .42); cena.add(polvo.grupo, tenaz.grupo, corrente.malha, presa.malha)
const heroi = await chegaHeroi, raposa = await chegaRaposa; diz('Acordando quem dorme', 88); desfaz(mata.grupo); desfaz(lugares.grupo)
const colisores = [...mata.colisores, ...lugares.colisores], jogo = new JogoFase5({ colisores }), hud = criarHud(document.getElementById('hud'))
const chaoCam = (x, z) => z < -60 ? Math.hypot(x - P.TORRE.x, z - P.TORRE.z) < P.TORRE.r + 1 ? P.TORRE.y : P.altura(x, z) : max(P.altura(x, z), abs(x) < 3.2 && z < 42 && z > 24 ? P.ILHOTA.y : -9)
const vista = criarCamera(tela, colisores, chaoCam, null, 2.4), { cam } = vista, corre = criarCameraFuga(cam), imagem = criarImagem(renderer, cena, cam)
cena.add(heroi.modelo); heroi.cana(false); heroi.modelo.traverse((o) => { if (o.isMesh) o.castShadow = true }); const corpo = criarArticulacao(heroi), agil = criarPoseAgil(heroi)
const NL = 6, pontos = Array.from({ length: NL }, () => { const l = new T.PointLight(0xffa04a, 0, 9, 1.8); cena.add(l); return l }), acesas = lugares.luzes.map((l) => ({ ...l, p: new T.Vector3(l.x, l.y, l.z), alc: l.alcance ?? 11 }))

// ---- sombra redonda que avisa onde cai o tentáculo ou a pinça
const mAviso = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { u: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform float u,t; void main(){ float r=length(q); float s=smoothstep(1.,.35,r)*mix(.25,.72,u), a=smoothstep(.05,.0,abs(r-mix(1.,.30,u)))*.8+smoothstep(.035,.0,abs(r-.97))*.55; vec3 c=mix(vec3(.02,.03,.05),vec3(1.4,.62,.18),clamp(a,0.,1.)); gl_FragColor=vec4(c,clamp(s+a*(.6+.4*sin(t*18.)),0.,.92)); }' })
const avisos = Array.from({ length: 4 }, () => { const x = new T.Mesh(new T.CircleGeometry(1, 40), mAviso()); x.rotation.order = 'YXZ'; x.renderOrder = 6; x.visible = false; cena.add(x); return x })
// ---- chamas dos braseiros: cartões virados para a câmera
const fogos = lugares.luzes.filter((l) => l.fogo), chamas = new T.InstancedMesh(new T.PlaneGeometry(1.0, 1.7).translate(0, .62, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: uni.t }, vertexShader: 'varying vec2 q; varying float k; void main(){ q=uv; vec3 c=instanceMatrix[3].xyz; k=c.x+c.z; vec3 d=normalize(vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z)); gl_Position=projectionMatrix*viewMatrix*vec4(c+vec3(d.z,0.,-d.x)*position.x+vec3(0.,position.y,0.),1.); }', fragmentShader: `varying vec2 q; varying float k; uniform float t; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ float y=q.y, m=n(vec2(q.x*4.+k,y*3.-t*2.6))*.6+n(vec2(q.x*9.,y*7.-t*4.4+k))*.4; float x=(q.x-.5+(m-.5)*.34*y)*2.; float l=mix(.62,.05,pow(y,.75))*smoothstep(0.,.10,y); float f=smoothstep(l,l*.35,abs(x))*smoothstep(1.,.35,y+(m-.5)*.7); gl_FragColor=vec4(mix(vec3(1.7,.32,.04),vec3(3.,1.7,.62),smoothstep(.35,1.,f)*(1.-y*.7))*f,1.); }` }), Math.max(1, fogos.length)); fogos.forEach((l, i) => chamas.setMatrixAt(i, new T.Matrix4().makeTranslation(l.x, l.fogo, l.z))); chamas.count = fogos.length; chamas.frustumCulled = false; chamas.renderOrder = 7; cena.add(chamas)
// ---- lascas, espuma e pó, tudo no mesmo punhado
const NP = 420, gotas = new T.InstancedMesh(new T.TetrahedronGeometry(.09, 0), new T.MeshStandardMaterial({ roughness: .8 }), NP), gs = []; gotas.frustumCulled = false; gotas.castShadow = true; { const c = new T.Color(1, 1, 1); for (let i = 0; i < NP; i++) gotas.setColorAt(i, c) } gotas.count = 0; cena.add(gotas)
const CORES = { lasca: [.42, .27, .15], agua: [.75, .86, .88], po: [.55, .49, .40], ouro: [1.5, .85, .25] }
function solta(tipo, p, n, f = 4) { for (let i = 0; i < n && gs.length < NP; i++) { const a = Math.random() * 6.28, v = f * (.3 + Math.random() * .7); gs.push({ x: p.x + (Math.random() - .5), y: p.y + .2 + Math.random() * .4, z: p.z + (Math.random() - .5), vx: cos(a) * v * .6, vy: v * (.6 + Math.random() * .6), vz: sin(a) * v * .6, r: Math.random() * 6, g: Math.random() * 9 - 4, s: tipo === 'lasca' ? .7 + Math.random() * 1.8 : .4 + Math.random() * .7, vida: .9 + Math.random() * .7, cor: CORES[tipo] }) } }
const mg = new T.Matrix4(), qg = new T.Quaternion(), eg = new T.Euler(), pg = new T.Vector3(), sg = new T.Vector3(), cg = new T.Color()
function voarGotas(dt) { let k = 0; for (let i = gs.length - 1; i >= 0; i--) { const g = gs[i]; g.vida -= dt; if (g.vida <= 0) { gs.splice(i, 1); continue } g.vy -= 12 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.r += g.g * dt } for (const g of gs) { const s = g.s * min(1, g.vida * 3); mg.compose(pg.set(g.x, g.y, g.z), qg.setFromEuler(eg.set(g.r, g.r * 1.3, 0)), sg.set(s, s * .5, s * 1.4)); gotas.setMatrixAt(k, mg); gotas.setColorAt(k++, cg.setRGB(...g.cor)) } gotas.count = k; gotas.instanceMatrix.needsUpdate = gotas.instanceColor.needsUpdate = true }

const entradas = ligarEntradas(window), teclas = new Set(); let voltar = false
addEventListener('keydown', (e) => { teclas.add(e.code); if (e.repeat) return; if (e.code === 'KeyR') voltar = true }); addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear()); vista.por(P.INICIO.rumo + PI, .02)
let escala = 1, larg = 0, alt = 0
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h) }
addEventListener('resize', medir); medir()

const olhoRaposa = { get pos() { return jogo.mov.pos }, get angulo() { return jogo.mov.angulo }, get noChao() { return jogo.mov.noChao }, get velocidade() { return jogo.mov.velocidade }, get vy() { return jogo.mov.vy }, get vx() { return jogo.mov.vx }, get vz() { return jogo.mov.vz }, nadando: false, galeria: { bloqueado: (x, z) => jogo.mov.bloqueado(x, z, jogo.mov.pos.y) }, piso: (x, z) => jogo.mov.piso(x, z, jogo.mov.pos.y + .4), get estado() { return jogo.mov.estado }, get agil() { return null } }
// Na fuga a raposa vai à frente e mostra o que fazer: desvia-se, salta os vãos e os obstáculos.
const guiaFuga = { lado: 0, s: 0 }
function raposaFoge(dt) {
  const c = jogo.corrida, g = raposa.guia, s = min(P.FIM, c.s + (c.trecho.camera === 'frente' ? 1.1 : 2.3)); let quer = c.lado > 0 ? -.95 : .95, salta = 0
  for (const o of P.OBSTACULOS) { const d = o.s - s; if (o.tipo === 'desviar' && d > -1.4 && d < 5) quer = -o.lado * 1.15; if (o.tipo === 'saltar' && abs(d) < 1.7) salta = max(salta, cos(d / 1.7 * PI / 2) * 1.05) }
  for (const [a, b] of P.VAOS) { const m = (a + b) / 2, l = (b - a) / 2 + 1.1; if (abs(s - m) < l) salta = max(salta, (1 - ((s - m) / l) ** 2) * 1.25) }
  if (abs(s - guiaFuga.s) > 6) guiaFuga.lado = quer; guiaFuga.s = s; guiaFuga.lado += (quer - guiaFuga.lado) * (1 - exp(-dt * 4.5)); const p = P.fuga(s, guiaFuga.lado)
  Object.assign(g.pos, { x: p.x, y: p.y + salta, z: p.z }); g.angulo = p.rumo; g.estado = salta > .12 ? 'saltar' : 'correr'; g.ritmo = 3.1; g.fracaoSalto = salta > .12 ? .5 : 1; g.visivel = true; g.presenca = 1; g.subida = 0; g.tempo += dt
}
const fingido = { agil: { modo: null, correndo: false, progresso: 0, lado: 1, impulso: null }, noChao: true, tempo: 0, vy: 0, velocidade: 0, angulo: 0 }

let tempo = 0, antes = { chao: true, vy: 0, saltos: 0, angulo: jogo.mov.angulo }, gesto = null, resta = 0, derrapava = false, quieto = 0, triangulos = 0, chamadas = 0, modoAntes = 'pe', veu = 0, tontura = 0, pego = 0, bracoSolto = false
const fazer = (n) => { gesto = n; resta = heroi.duracao(n); quieto = 0 }, foco = new T.Vector3(), a0 = new T.Vector3(), a1 = new T.Vector3(), boia = new T.Vector3()
function quadro(dt, desenhar = true) {
  dt = min(dt, .05); tempo += dt; const e = entradas.ler(), m = jogo.mov, p = m.pos; e.agir = teclas.has('KeyF'); e.deslizar = teclas.has('ShiftLeft') || teclas.has('ShiftRight') || teclas.has('KeyC') || !!e.deslizar; if (voltar) { e.voltar = true; voltar = false }
  jogo.passo(dt, e, vista.az); const { modo } = jogo, fuga = modo === 'fuga', apanhado = modo === 'apanhado', cenaP = modo === 'cena', mexe = e.x || e.z || fuga
  if (modo !== modoAntes) { if (fuga && modoAntes !== 'cena') { corre.novo(); veu = 1 } if (cenaP) corre.novo(); if (modo === 'pe') { vista.por(modoAntes === 'fuga' ? m.angulo + PI : vista.az, .24); veu = 1 } modoAntes = modo; antes.angulo = m.angulo }
  veu = max(0, veu - dt * 1.5); corte.style.opacity = min(1, veu * 1.5)
  for (const v of jogo.eventos) {
    polvo.evento?.(v, jogo); tenaz.evento(v, jogo); mar.evento?.(v, jogo)
    if (v.tipo === 'golpe') { const g = P.GOLPES[v.indice], q = P.fuga(g.s, g.lado); solta('lasca', q, 12, 5); solta('agua', q, 20, 6); corre.tremer(1) }
    if (v.tipo === 'partiu') { const q = P.fuga(v.s, 0); solta(v.s > 309 ? 'po' : 'lasca', q, 22, 5) }
    if (v.tipo === 'tropeca') { tontura = .9; corre.tremer(.8) } if (v.tipo === 'agarra') { corre.tremer(1.3); solta('agua', p, 26, 6) }
    if (v.tipo === 'tesouro' || v.tipo === 'conchinha') solta('ouro', { x: p.x, y: p.y + .8, z: p.z }, 7, 3); if (v.tipo === 'pisada') { solta('ouro', p, 26, 6); corre.tremer(1) }
    if (['torre', 'pisada', 'solta', 'arco'].includes(v.tipo)) { heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2400) } if (v.tipo === 'agarra' || v.tipo === 'acorda') { heroi.expressao('surpresa'); setTimeout(() => heroi.expressao(null), 2000) } if (v.tipo === 'fim') fazer('festejar')
  }
  hud.atualizar(jogo, dt, vista.az, cam); jogo.eventos.length = 0

  // corpo do menino
  const pisa = m.noChao, aterrou = m.noChao && !antes.chao ? max(0, -antes.vy) : 0
  if (mexe || !pisa || apanhado || cenaP) { if (gesto !== 'travar' || !m.derrapa || fuga) gesto = null; quieto = 0 } else if (aterrou > 1.5) fazer('aterrar'); else if (m.derrapa && !derrapava) fazer('travar'); else if (!gesto && (quieto += dt) > 8) fazer(Math.random() < .6 ? 'olhar' : 'espreguicar')
  derrapava = m.derrapa; if (gesto && (resta -= dt) <= 0) gesto = null
  const nome = apanhado ? 'parado' : cenaP ? 'parado' : gesto ?? m.estado, ritmo = VISUAL[IDADE].passo[nome]; let giro = m.angulo - antes.angulo; giro = dt ? atan2(sin(giro), cos(giro)) / dt : 0
  agil.restaurar(); corpo.restaurar(); heroi.estado(nome, nome === 'saltar' && m.saltos !== antes.saltos); heroi.modelo.position.set(p.x, p.y, p.z); heroi.modelo.rotation.set(0, m.angulo, 0, 'YXZ')
  const mole = heroi.atualizar(dt, ritmo && !gesto ? min(fuga ? 1.9 : 1.5, max(.55, m.velocidade / ritmo)) : 1, gesto ? cam : null, { velocidade: m.velocidade, giro: fuga ? giro + jogo.corrida.lateral * .5 : giro, noChao: m.noChao, vy: m.vy, fracaoSalto: m.fracaoSalto, acelera: m.acelera, derrapa: m.derrapa, aterrou })
  const incl = fuga ? (jogo.corrida.lateral ?? 0) * .045 : 0, lado = 1 - mole.achata * .5; tontura = max(0, tontura - dt); heroi.modelo.rotation.set(mole.inclinaX + (fuga ? .08 + .32 * sin(min(1, tontura) * PI) : 0), m.angulo, mole.inclinaZ + incl, 'YXZ'); heroi.modelo.scale.set(lado, 1 + mole.achata, lado)
  pego += ((apanhado ? 1 : 0) - pego) * (1 - exp(-dt * 12))
  if (pego > .02) { // suspenso pelo tentáculo, a espernear
    agil.restaurar(); corpo.guardar(); bracoSolto = true; const w = tempo * 13; corpo.inclinar(corpo.tronco, .22 * pego, .15 * sin(w * .5) * pego, 0)
    for (const { s, braco, manga, cotovelo, coxa, joelho } of corpo.lados) { corpo.apontar(braco, s * .75, .75 + .3 * sin(w + s), .25, pego, manga); corpo.apontar(cotovelo, s * .2, 1, .3 * sin(w * 1.3 + s), pego); corpo.apontar(coxa, s * .2, -.8, .55 * sin(w + s * 1.6), pego); corpo.apontar(joelho, s * .05, -1, -.6 + .4 * sin(w + s), pego) } corpo.limitar(dt); heroi.modelo.rotation.z += .28 * sin(tempo * 7) * pego
  } else {
    if (bracoSolto) { corpo.esquecer(); bracoSolto = false } const c = jogo.corrida; Object.assign(fingido, { noChao: m.noChao, vy: m.vy, velocidade: m.velocidade, angulo: m.angulo, tempo }); fingido.agil.correndo = fuga && !tontura; fingido.agil.modo = fuga && c.desliza > .02 ? 'deslizar' : null; agil.animar(fingido, dt)
  }
  if (raposa) { if (fuga || apanhado) raposa.guia.passo = raposaFoge; else delete raposa.guia.passo; raposa.atualizar(dt, olhoRaposa, heroi, false) }
  antes = { chao: m.noChao, vy: m.vy, saltos: m.saltos, angulo: m.angulo }

  // bichos e correntes
  foco.set(p.x, p.y + 1, p.z); const naTorre = p.z > -135 && p.z < -60 && p.x < -10; polvo.atualizar(tempo, dt, jogo, foco); tenaz.grupo.visible = jogo.corrida.s > 300 || jogo.feitos.has('torre'); if (tenaz.grupo.visible) tenaz.atualizar(tempo, dt, jogo, foco)
  const b = jogo.polvo, livre = jogo.solta ?? 0; a1.copy(polvo.linha[4][14]); const puxa = jogo.feitos.has('molinete')
  if (naTorre) { tenaz.presilha(a0); corrente.malha.visible = livre < .98; boia.copy(a1).lerp(a0, .0); boia.y -= livre * 14; a0.y -= livre * 4; corrente.por(a0, boia, 1.5 + livre * 5) } else { corrente.malha.visible = p.z > -120 && !jogo.feitos.has('torre'); a0.set(P.MOLINETE.x, P.ILHOTA.y + 1.0, P.MOLINETE.z - .9); if (!puxa) a1.set(-3, -1.5, 8); corrente.por(a0, a1, puxa ? .8 : .25) }
  presa.malha.visible = livre < .5 && !naTorre && puxa; if (presa.malha.visible) { const c = P.fuga(P.FIM); a0.set(c.x, c.y - 1, c.z); a0.sub(a1).setLength(min(38, a0.length())).add(a1); a0.y = -1.4; presa.por(a1, a0, -.4) }
  avisos.forEach((x, i) => { let q = jogo.tentaculos[i], r = 1.45; if (i === 3) { q = jogo.pinca; r = 1.75; if (q?.fase !== 'aviso' || !jogo.feitos.has('lanterna') || jogo.pisadas === 3) q = null } x.visible = !!q && q.fase === 'aviso'; if (!x.visible) return; const y = (i === 3 ? P.TORRE.y : q.y) + .045; x.position.set(q.x, y, q.z); const f = i === 3 ? null : P.fuga(q.s); x.rotation.set(-PI / 2 + (f ? -f.inclina * -1 : 0), f ? f.rumo + PI : 0, 0); x.scale.setScalar(r); x.material.uniforms.u.value = q.t; x.material.uniforms.t.value = tempo })
  voarGotas(dt)

  // câmera, luz e cenário
  if (cenaP) corre.cena(dt, tempo, jogo, jogo.cena / 5); else if (fuga) corre.fuga(dt, tempo, jogo); else if (apanhado) corre.agarrado(dt, tempo, p); else { if (jogo.feitos.has('torre') && !jogo.feitos.has('fim')) e.inclina = .30; vista.atualizar(dt, m, modo, e) }
  const sol = jogo.sol ?? 0; uni.t.value = tempo; uni.eu.value.copy(heroi.modelo.position); luz.atualizar(tempo, dt, heroi.modelo.position, cam, sol); imagem.fim.tinta.value.lerp(luz.at.tinta, 1 - exp(-dt * 4)); imagem.fim.forca.value = fuga ? .55 : .9
  mata.atualizar(tempo, cam, alt, sol); lugares.atualizar(tempo, dt, jogo); mar.atualizar(tempo, dt, jogo, cam)
  for (const l of acesas) l.d = l.ligada && !l.ligada(jogo) ? 1e9 : l.p.distanceToSquared(heroi.modelo.position) / (l.alc * l.alc); acesas.sort((x, y) => x.d - y.d)
  pontos.forEach((l, i) => { const a = acesas[i]; if (!a || a.d > 1e6) { l.intensity *= .9; return } if (!l.position.equals(a.p)) { l.position.copy(a.p); l.intensity = 0; l.color.set(a.cor ?? 0xffa04a); l.distance = a.alc } const q = 7 * min(3, a.forca ?? 1) * (.9 + .1 * sin(tempo * 7 + i * 3) * sin(tempo * 3.1 + i)); l.intensity += (q * T.MathUtils.smoothstep(2.6 - sqrt(a.d), 0, .8) - l.intensity) * (1 - exp(-dt * 6)) })
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, modo === 'pe' ? vista.dist : corre.dist); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
diz('Pronto', 100); quadro(1 / 60); tenaz.grupo.visible = true; await renderer.compileAsync(cena, cam); quadro(1 / 60)
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); tela.focus()

let ant = performance.now(), media = 14, conta = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, vista, corre, cam, cena, renderer, luz, imagem, mata, lugares, mar, polvo, tenaz, heroi, raposa, P, T, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }
