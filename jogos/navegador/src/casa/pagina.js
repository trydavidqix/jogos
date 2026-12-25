import { comando } from '../sistemas/comando.js'
// Página da casa do Porto das Velas: luz, casa, itens, regras, herói e raposa num só ciclo.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { criarLuz, criarImagem } from '../fase1/luz.js'
import { criarCamera } from '../fase1/camera.js'
import { uni, carregarMateriais } from '../fase1/materiais.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { criarCana } from '../heroi/cana.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { InventarioArmas } from '../armas/inventario.js'
import { TIPOS_ARMA, porTipoNivel } from '../armas/catalogo.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { audioDaPagina } from '../conforto/audio.js'
import { carregarPecas } from './pecas.js'
import { criarPaineis } from './paineis.js'
import { criarCeu, criarMar, criarRede, CEU } from './fora.js'
import { criarSonsCasa, preparar, acoes } from './sons.js'
import { Mochila, TIPOS } from './regras.js'
import { Chao, SALA, planoDe } from './plano.js'
import { CASAS, ilhaDe, guardar } from './ilhas.js'
import { criarVizinhos } from './vizinhos.js'
import { JogoCasa } from './jogo.js'
import { Passeio, retomar } from './ritmo.js'

const { min, max, exp, atan2, sin, cos, abs, PI } = Math, IDADE = 2, ILHA = ilhaDe(location.search), casa = CASAS[ILHA] ?? null
if (casa) { document.title = `O Segredo das Oito Ilhas • ${casa.titulo}`; document.querySelector('#abre h1').textContent = casa.titulo; document.getElementById('tela').setAttribute('aria-label', casa.titulo) }
const abre = document.getElementById('abre'), corte = document.getElementById('corte'), seta = document.getElementById('seta'), agulha = seta.querySelector('svg'), rumo = seta.querySelector('span')
const diz = (t, p) => { document.getElementById('passo').textContent = t; abre.style.setProperty('--p', p + '%') }
const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), luz = criarLuz(cena, renderer), hemi0 = luz.hemi.intensity, sol0 = luz.sol.intensity, ceu = criarCeu(luz.ceu, casa?.ceu ?? CEU), mar = criarMar(casa?.ceu ?? CEU, casa ? 16 : 18.6); cena.fog = null; cena.add(mar)
if (casa) { mar.visible = casa.mar != null; mar.position.y = casa.mar ?? 0; luz.sol.color.multiply(new T.Color(...casa.sol)); cena.fog = new T.Fog(new T.Color().setRGB(...casa.ceu.borda), 34, 230) }
const chegaHeroi = carregarHeroi(renderer, IDADE), chegaRaposa = carregarRaposa().catch((e) => { console.warn('raposa', e); return null })
const chegaChao = fetch(casa ? `/casa/${ILHA}.bin` : '/casa/chao.bin').then((r) => { if (!r.ok) throw new Error('chao.bin ' + r.status); return r.arrayBuffer() }); diz('Varrendo a areia', 15)
const chao = new Chao(await chegaChao, planoDe(ILHA)), extra = casa ? await Promise.all([import('./pecas-ilha.js'), import('./terreno.js'), import('./moradores.js'), carregarMateriais(renderer, new GLTFLoader()), import('./arredores.js').catch((e) => { console.warn('arredores', e); return null })]) : null
const pecas = casa ? await extra[0].carregarPecasIlha(T, GLTFLoader, ILHA, (x, z) => chao.piso(x, z, 1.4)) : await carregarPecas(T, GLTFLoader); cena.add(pecas.grupo); const rede = casa ? null : criarRede(pecas.pontos.cama.y); if (rede) cena.add(rede); diz('Acendendo o fogão', 60)
const terreno = extra?.[1].criarTerreno(ILHA), morador = casa ? await extra[2].criarMorador(ILHA, extra[3], (x, z) => chao.piso(x, z, 1.4)) : null, arredores = extra?.[4]?.criarArredores(T, ILHA) ?? null
if (casa) { cena.add(terreno.grupo, morador.grupo); pecas.colisores.push(morador.colisor)
  const pedra = casa.chaoTipo === 'pedra', livre = (x, z) => { const h = chao.terra(x, z), y = chao.piso(x, z, 3); return (h == null || (y != null && y < h + .06)) && !(abs(x - 2.5) < 1.5 && z < 0) && !(pedra && Math.hypot(x - 2.5, z - 2.5) < 11) && !pecas.colisores.some((c) => c.r ? Math.hypot(x - c.x, z - c.z) < c.r : x > c.x0 - .1 && x < c.x1 + .1 && z > c.z0 - .1 && z < c.z1 + .1) }
  terreno.livrar(livre); cena.add((await criarVizinhos(ILHA, livre, casa.terreno)).grupo); if (arredores) cena.add(arredores.grupo) }
const heroi = await chegaHeroi, raposa = await chegaRaposa; diz('Pondo a mesa', 88)

// A casa vem com a luz pintada. Fica quase toda como foi pintada e só um pouco recebe sol, sombra e lanternas.
const pintados = []
pecas.grupo.traverse((o) => {
  if (!o.isMesh) return
  if (o.material.isMeshBasicMaterial && o.material.map) { const m = o.material, n = new T.MeshLambertMaterial({ map: m.map, emissiveMap: m.map, emissive: 0xffffff, side: m.side, alphaTest: m.alphaTest }); n.color.setScalar(.3); pintados.push(n); o.material = n; o.receiveShadow = true }
  else o.castShadow = o.receiveShadow = true
})
const pref = preferencias(), armas = new InventarioArmas(), mochila = new Mochila({ armas, ilha: ILHA })
const cana = criarCana(cena, heroi); cana.mostrar(false)
// só móveis: paredes e corrimões já vêm no chão medido
const moveis = pecas.colisores.filter((c) => c.r != null || min(c.x1 - c.x0, c.z1 - c.z0) > .36)
const jogo = new JogoCasa({ chao, mochila, pontos: pecas.pontos, volumes: moveis, cana }), passeio = new Passeio(jogo, pref); if (pref.iniciado) retomar(passeio, ler(guardar(ILHA)))
const vista = criarCamera(tela, [], (x, z) => (chao.piso(x, z, 2) ?? -2), null, .9, (x, y, z) => chao.solido(x, y, z)), { cam } = vista, imagem = criarImagem(renderer, cena, cam)
cena.add(heroi.modelo); heroi.cana(false); heroi.modelo.traverse((o) => { if (o.isMesh) o.castShadow = true })
const NL = min(5, pecas.luzes.length), pontos = Array.from({ length: NL }, () => { const l = new T.PointLight(0xffb95e, 0, 7, 1.7); cena.add(l); return l }), brilho = new T.PointLight(0xffe2a0, 0, 6, 1.6); cena.add(brilho)

// ---- itens no chão: rodam devagar com um anel de luz por baixo
const aro = new T.InstancedMesh(new T.CircleGeometry(.34, 28).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: uni.t }, vertexShader: 'varying vec2 q; void main(){ q=position.xz/.34; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform float t; void main(){ float r=length(q); float a=(1.-smoothstep(.0,1.,r))*.35+(1.-smoothstep(.03,.12,abs(r-.82)))*(.45+.2*sin(t*3.)); gl_FragColor=vec4(vec3(1.3,.95,.42)*a,1.); }' }), 24); aro.frustumCulled = false; cena.add(aro)
const M4 = new T.Matrix4(); let vistos = [], fonte = null
function porItens() { for (const v of vistos) cena.remove(v.o); fonte = jogo.itens; vistos = fonte.map((i) => { const o = pecas.itens.criar(i.tipo); o.scale.multiplyScalar(1.7); cena.add(o); return { i, o, f: i.i * 1.7 } }) }
function moverItens() {
  if (fonte !== jogo.itens) porItens(); let n = 0
  for (const v of vistos) { v.o.visible = !v.i.levado; if (v.i.levado) continue; v.o.position.set(v.i.x, v.i.y + .16 + (pref.calmo ? 0 : .05 * sin(tempo * 2 + v.f)), v.i.z); v.o.rotation.y = tempo * .8 + v.f; aro.setMatrixAt(n++, M4.makeTranslation(v.i.x, v.i.y + .035, v.i.z)) }
  aro.count = n; aro.instanceMatrix.needsUpdate = true
}
// ---- imagem de cada item para os ecrãs, tirada dos próprios modelos
function tirarFotos(lista) {
  const L = 160, so = new T.Scene(), c = new T.PerspectiveCamera(28, 1, .01, 20), rt = new T.WebGLRenderTarget(L, L, { samples: 4 }), buf = new Uint8Array(L * L * 4), fotos = {}; so.add(new T.HemisphereLight(0xffffff, 0xb08a60, 2.6)); const s = new T.DirectionalLight(0xfff0d8, 2.4); s.position.set(2, 3, 3); so.add(s)
  const folha = document.createElement('canvas'); folha.width = folha.height = L; const g = folha.getContext('2d'), cx = new T.Box3(), e = new T.Sphere()
  for (const [t, o, perto] of lista) {
    so.add(o); o.updateMatrixWorld(true); cx.setFromObject(o).getBoundingSphere(e); if (perto) { e.center.addScaledVector(perto, e.radius * .62); e.radius *= .4 } c.position.set(.55, .5, 1).setLength(e.radius * 4.3).add(e.center); c.lookAt(e.center); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(so, c); renderer.readRenderTargetPixels(rt, 0, 0, L, L, buf); so.remove(o)
    const im = g.createImageData(L, L); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const a = ((L - 1 - y) * L + x) * 4, b = (y * L + x) * 4, k = buf[a + 3] || 1; for (let i = 0; i < 3; i++) im.data[b + i] = 255 * (min(1, buf[a + i] / k)) ** (1 / 2.2); im.data[b + 3] = buf[a + 3] }
    g.putImageData(im, 0, 0); fotos[t] = folha.toDataURL()
  }
  renderer.setRenderTarget(null); rt.dispose(); return fotos
}
const icones = tirarFotos(TIPOS.map((t) => [t, pecas.itens.criar(t)]))
/** Fotos das armas: só se carregam quando se abre a bancada, uma vez por nível. */
const comFoto = new Map()
async function fotografarArmas() {
  const quais = TIPOS_ARMA.map((t) => porTipoNivel(t, armas.nivelDe(t))).filter((a) => a && comFoto.get(a.tipo) !== a.id); if (!quais.length) return
  const l = await Promise.all(quais.map(async (a) => { try { const g = new T.Group(), o = (await new GLTFLoader().loadAsync('/armas/' + a.ficheiro)).scene; o.rotation.z = a.altura > .7 ? -.75 : 0; g.add(o); comFoto.set(a.tipo, a.id); return [a.tipo, g, a.altura > .7 && a.tipo !== 'escudo' ? new T.Vector3(sin(.75), cos(.75), 0).multiplyScalar(a.tipo === 'cana' ? -1 : 1) : null] } catch (e) { console.warn('arma', a.id, e); return null } }))
  const certas = l.filter(Boolean); Object.assign(icones, tirarFotos(certas)); for (const [, g] of certas) g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose() } })
  if (paineis.aberto === 'bancada') paineis.abrir('bancada')
}

// ---- faíscas dos pratos, dos achados e do rasto de cores
const NP = 220, graos = [], gp = new T.BufferGeometry(), lp = new T.BufferAttribute(new Float32Array(NP * 3), 3), cp = new T.BufferAttribute(new Float32Array(NP * 4), 4); gp.setAttribute('position', lp); gp.setAttribute('tom', cp); gp.setDrawRange(0, 0)
const nuvem = new T.Points(gp, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 tom; varying vec4 c; void main(){ c=tom; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(34.*projectionMatrix[1][1]/max(.4,-v.z),2.,34.); }', fragmentShader: 'varying vec4 c; void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(c.rgb*(1.-smoothstep(.1,1.,r))*c.a,1.); }' })); nuvem.frustumCulled = false; cena.add(nuvem)
const cor = new T.Color()
function solta(p, n, tom = null, f = 1.6) { for (let i = 0; i < n && graos.length < NP; i++) { const a = Math.random() * 2 * PI, v = f * (.3 + Math.random() * .7); cor.setHSL(tom ?? .11 + Math.random() * .04, .9, .6); graos.push({ x: p.x, y: p.y + .3, z: p.z, vx: cos(a) * v * .6, vy: v, vz: sin(a) * v * .6, r: cor.r * 1.6, g: cor.g * 1.6, b: cor.b * 1.6, vida: .5 + Math.random() * .5 }) } }
function voar(dt) {
  for (let i = graos.length - 1; i >= 0; i--) { const g = graos[i]; if ((g.vida -= dt) <= 0) graos.splice(i, 1); else { g.vy -= 3 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt } }
  graos.forEach((g, i) => { lp.setXYZ(i, g.x, g.y, g.z); cp.setXYZW(i, g.r, g.g, g.b, min(1, g.vida * 3)) }); gp.setDrawRange(0, graos.length); lp.needsUpdate = cp.needsUpdate = true
}

// ---- sons, ecrãs e teclas
const sons = audioDaPagina(pref, (mix) => criarSonsCasa(mix, ILHA), preparar, acoes); let cozinha = 0, bancada = 0, tampa = 0
const paineis = criarPaineis(document.getElementById('hud'), {
  mochila, armas, icones, ilha: ILHA, som: (n) => sons.tocar(preparar.includes(n) ? n : 'ui-click'),
  aoCozinhar(l) { const r = mochila.cozinhar(l); jogo.cozinhou(r); if (r.ok) cozinha = 7; return r },
  aoMelhorar(t) { const r = armas.melhorar(t); if (r) { bancada = 2.5; jogo.emitir('melhorou'); fotografarArmas() } return r },
})
let entradas = ligarEntradas(window), voltar = false, congelado = false, ecra = ''
const largar = () => { entradas.desligar(); entradas = ligarEntradas(window); voltar = false }
const abrir = (n) => { jogo.largar(); ecra = n; if (document.pointerLockElement) document.exitPointerLock(); paineis.dica(null); paineis.abrir(n); if (n === 'bancada') fotografarArmas() }
addEventListener('keydown', (e) => {
  if (passeio.tela) return
  if (paineis.aberto) { if (paineis.tecla(e)) { e.preventDefault(); e.stopImmediatePropagation() } return }
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); abrir('mochila') } else if (e.code === 'KeyR') voltar = true
}, true)
const conforto = ligarGuia(passeio, tela, largar, () => { paineis.fechar(); vista.por(jogo.mov.angulo + PI, .2) }); vista.por(jogo.mov.angulo + PI, .2)
let escala = 1, larg = 0, alt = 0
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); if (congelado) imagem.desenhar(tempo, foco()) }
addEventListener('resize', medir); medir()

const m = jogo.mov, olhoRaposa = { get pos() { return m.pos }, get angulo() { return m.angulo }, get noChao() { return m.noChao }, get velocidade() { return m.velocidade }, get vy() { return m.vy }, get vx() { return m.vx }, get vz() { return m.vz }, nadando: false, galeria: { bloqueado: (x, z) => m.bloqueado(x, z, m.pos.y) }, piso: (x, z) => m.piso(x, z, m.pos.y) ?? m.pos.y, get estado() { return m.estado }, get agil() { return null } }
let contente = 0, tamanho = 1; const corNoite = casa ? new T.Color().setRGB(...casa.ceu.bordaN) : null, RASTOS = [['bolhas', .5, .5], ['estrelas', .14, .6], ['brasas', .04, .3], ['neve', .58, 1.1]]
let tempo = 0, antes = { chao: true, vy: 0, saltos: 0, angulo: m.angulo }, gesto = null, resta = 0, derrapava = false, quieto = 0, triangulos = 0, chamadas = 0, veu = 0, noite = mochila.noite ? 1 : 0, rasto = 0
// Na sala e ao fogão não cabe uma câmera atrás do menino: olha-se de um ponto fixo, como para uma casa de bonecas.
const fogao = pecas.pontos.fogao, alvo = new T.Vector3(), fixa = new T.PerspectiveCamera(), deOnde = new T.Vector3(), comoVia = new T.Quaternion()
const PALCOS = casa ? [] : [
  { az: PI, luz: 7, dentro: (p, ja) => p.y > 2.4 && p.x > SALA.x0 && p.x < SALA.x1 && p.z > SALA.z0 + (ja ? .35 : .8) && p.z < SALA.z1, olho: (p) => [2.95 - (p.x - 2.75) * .12, 5, -4.15], meio: new T.Vector3(2.72, 3.75, -.5), peso: .6, fov: 50 },
  { az: -.5, luz: 0, dentro: (p, ja) => p.y > 2.4 && Math.hypot(p.x - fogao.x, p.z - fogao.z) < (ja ? 2 : 1.5), olho: () => [fogao.x - 2, fogao.y + 2.15, fogao.z + 3.7], meio: new T.Vector3(fogao.x + .5, fogao.y + 1.2, fogao.z), peso: .5, fov: 44 },
]
let palco = null, perto1 = 0, entrou = false, seguro = null; const foco = () => perto1 ? cam.position.distanceTo(m.pos) : vista.dist
function verPalco(dt) {
  const novo = PALCOS.find((q) => q.dentro(m.pos, q === palco && entrou))
  if (novo && (novo !== palco || !entrou)) { palco = novo; entrou = true; seguro = ultimo; perto1 = vePos.lengthSq() ? 0 : 1; deOnde.copy(vePos); comoVia.copy(veRumo) } else if (!novo) entrou = false
  perto1 = entrou ? min(1, perto1 + dt * 2.2) : max(0, perto1 - dt * 2.2); if (entrou) vista.por(palco.az, .2); if (palco && (entrou || perto1)) {
    fixa.position.set(...palco.olho(m.pos)); alvo.set(m.pos.x, m.pos.y + .75, m.pos.z).lerp(palco.meio, palco.peso); fixa.lookAt(alvo); const s = perto1 * perto1 * (3 - 2 * perto1)
    if (entrou) { cam.position.copy(deOnde); cam.quaternion.copy(comoVia) }
    cam.position.lerp(fixa.position, s); cam.quaternion.slerp(fixa.quaternion, s); cam.fov += (palco.fov - cam.fov) * s; cam.updateProjectionMatrix(); cam.updateMatrixWorld()
  }
  vePos.copy(cam.position); veRumo.copy(cam.quaternion)
}
const vePos = new T.Vector3(), veRumo = new T.Quaternion()
/** Enquanto a mesma tecla está carregada, a direção não muda, mesmo que a câmera troque de lado. */
function rumoDasTeclas(e) {
  if (seguro && (e.x !== seguro.x || e.z !== seguro.z || !entrou && !perto1)) seguro = null
  const az = seguro ? seguro.az : vista.az; if ((e.x || e.z) && !seguro && !entrou) ultimo = { x: e.x, z: e.z, az }; else if (!e.x && !e.z) ultimo = null
  return az
}
let ultimo = null; addEventListener('pagehide', () => passeio.salvar())
const fazer = (n) => { gesto = n; resta = heroi.duracao(n); quieto = 0 }, sorrir = (n = 'feliz') => { heroi.expressao(n); setTimeout(() => heroi.expressao(null), 2400) }, tinta = new T.Vector3(), nada = { x: 0, z: 0 }
const DICAS = { bau: 'Abrir o baú', bancada: 'Melhorar a arma', fogao: 'Cozinhar', cama: 'Dormir', agua: 'Pescar' }

function quadro(dt, desenhar = true) {
  if (comando(dt, jogo, passeio, paineis.aberto)) return
  dt = min(dt, .05); passeio.tempo(dt); conforto(); document.body.classList.toggle('com-ecra', !!paineis.aberto); document.body.classList.toggle('calmo', !!pref.calmo); if (passeio.tela && paineis.aberto) paineis.fechar()
  document.getElementById('hud').hidden = seta.hidden = !!passeio.tela; congelado = !!passeio.tela && triangulos > 0; if (congelado) { sons.congelar(passeio.som, passeio.tela === 'lago'); passeio.som = ''; return }
  tempo += dt; let e = entradas.ler(); if (paineis.aberto) e = nada; else if (ecra) { if (ecra === 'bau' && Object.values(mochila.bau).some((n) => n > 0)) jogo.guardou(); ecra = ''; largar(); tela.focus() } if (voltar) { e.voltar = true; voltar = false }
  jogo.passo(dt, e, rumoDasTeclas(e)); passeio.observar(dt); if (passeio.festa) { passeio.festa = false; sorrir() }
  const p = m.pos, ef = jogo.efeitos, pesca = jogo.pesca.fase
  for (const v of jogo.eventos) {
    if (v.tipo === 'item') { solta(v, 8); paineis.apanhou(v.item, 1) }
    if (v.tipo === 'cheia') paineis.cheio()
    if (v.tipo === 'abrir') abrir(v.ecra)
    if (v.tipo === 'pescou') { paineis.apanhou('peixe', 1); if (v.bonus) paineis.apanhou('concha', 1); fazer('festejar'); sorrir() }
    if (v.tipo === 'prato') { contente = 6; solta(pecas.pontos.fogao, 40, null, 2.6); sorrir() }
    if (v.tipo === 'dormiu') { veu = 1.6; vista.por(m.angulo + PI, .2); noite = mochila.noite ? 1 : 0; fazer('espreguicar') }
    if (v.tipo === 'voltar') veu = .8
    if (v.tipo === 'fim') fazer('festejar')
  }
  jogo.eventos.length = 0
  veu = max(0, veu - dt * 1.1); corte.style.opacity = min(1, veu)

  // corpo do menino
  const aterrou = m.noChao && !antes.chao ? max(0, -antes.vy) : 0, mexe = e.x || e.z
  if (mexe || !m.noChao || pesca) { if (gesto !== 'travar' || !m.derrapa) gesto = null; quieto = 0 } else if (aterrou > 1.5) fazer('aterrar'); else if (m.derrapa && !derrapava) fazer('travar'); else if (!gesto && (quieto += dt) > 8) fazer(Math.random() < .6 ? 'olhar' : 'espreguicar')
  derrapava = m.derrapa; if (gesto && (resta -= dt) <= 0) gesto = null
  const nome = pesca ?? gesto ?? m.estado, passo = VISUAL[IDADE].passo[nome]; let giro = m.angulo - antes.angulo; giro = dt ? atan2(sin(giro), cos(giro)) / dt : 0
  const comCana = !!pesca || cana.fase !== 'solta'; heroi.cana(comCana); cana.mostrar(comCana)
  heroi.estado(nome, nome === 'saltar' && m.saltos !== antes.saltos); heroi.modelo.position.set(p.x, p.y, p.z); heroi.modelo.rotation.set(0, m.angulo, 0, 'YXZ')
  const mole = heroi.atualizar(dt, passo && !gesto && !pesca ? min(1.7, max(.55, m.velocidade / passo)) : 1, gesto ? cam : null, { velocidade: m.velocidade, giro, noChao: m.noChao, vy: m.vy, fracaoSalto: m.fracaoSalto, acelera: m.acelera, derrapa: m.derrapa, aterrou }), lado = 1 - mole.achata * .5
  heroi.modelo.rotation.set(mole.inclinaX, m.angulo, mole.inclinaZ, 'YXZ'); heroi.modelo.scale.set(lado, 1 + mole.achata, lado); cana.atualizar(dt, jogo.forca)
  if (raposa) raposa.atualizar(dt, olhoRaposa, heroi, false)
  antes = { chao: m.noChao, vy: m.vy, saltos: m.saltos, angulo: m.angulo }

  // casa, itens e efeitos dos pratos
  cozinha = max(0, cozinha - dt); bancada = max(0, bancada - dt); tampa += ((paineis.aberto === 'bau' ? 1 : 0) - tampa) * (1 - exp(-dt * 6))
  pecas.atualizar(pref.calmo ? tempo * .4 : tempo, dt, { bauAberto: tampa, cozinhando: cozinha > 0 ? 1 : .35, melhorando: bancada > 0 ? 1 : 0, noite }); moverItens()
  if ((rasto += dt) > .05) { rasto = 0; if (ef.tem('cores') && m.velocidade > .5) solta({ x: p.x, y: p.y - .1, z: p.z }, 2, tempo * .6 % 1, .7); if (ef.tem('vento') && m.velocidade > 3) solta({ x: p.x, y: p.y - .25, z: p.z }, 1, .55, .5) }
  if (casa) {
    contente = max(0, contente - dt); morador.atualizar(pref.calmo ? tempo * .6 : tempo, dt, p, contente > 0); terreno.u.noite.value = noite; terreno.u.t.value = pref.calmo ? tempo * .4 : tempo
    arredores?.atualizar(tempo, dt, { noite, calmo: !!pref.calmo, camera: cam }); cena.fog.color.setRGB(...casa.ceu.borda).lerp(corNoite, noite)
    if (rasto === 0 && !pref.calmo) for (const [e2, tom, alto] of RASTOS) if (ef.tem(e2)) solta({ x: p.x + Math.random() * .6 - .3, y: p.y + alto, z: p.z + Math.random() * .6 - .3 }, 1, tom, .6)
  }
  const quer = ef.tem('gigante') ? 1.45 : ef.tem('pequeno') ? .55 : 1; tamanho += (quer - tamanho) * (1 - exp(-dt * 4)); if (abs(tamanho - 1) > .003) heroi.modelo.scale.multiplyScalar(tamanho)
  voar(dt); brilho.position.set(p.x, p.y + 1, p.z); brilho.intensity += ((ef.tem('brilho') ? 9 : 0) + (entrou ? palco.luz : 0) - brilho.intensity) * (1 - exp(-dt * 3))
  for (const [i, l] of pontos.entries()) { const a = pecas.luzes[i]; if (!a) break; l.position.set(a.x, a.y, a.z); l.color.set(a.cor); l.distance = a.alcance; l.intensity = a.forca * (casa ? .5 + 11 * noite : a.z > -2.6 && a.z < 1.4 ? 22 : .8 + 13 * noite) * (pref.calmo ? 1 : 1 + .06 * sin(tempo * 6 + i * 2)) }

  // ecrãs, câmera e luz
  const { objetivo: o, perto } = jogo; seta.hidden = !!paineis.aberto || o.id === 'fim'; agulha.style.rotate = (atan2(o.x - p.x, p.z - o.z) + vista.az) + 'rad'; if (rumo.textContent !== o.texto) rumo.textContent = o.texto
  if (!paineis.aberto) { if (pesca === 'puxar') paineis.dica('F', 'Puxar!'); else if (pesca) paineis.dica('F', pesca === 'esperar' ? 'Espere morder…' : 'Lançando'); else if (perto) paineis.dica('F', DICAS[perto]); else paineis.dica(null) }
  paineis.pedido(!paineis.aberto && jogo.pedido && Math.hypot(p.x - pecas.pontos.fogao.x, p.z - pecas.pontos.fogao.z) < 4 ? jogo.pedido : null); paineis.efeitos(ef.ativos)
  if (e.olharX == null) e = { ...e, olharX: 0, olharY: 0 }; vista.atualizar(dt, m, 'pe', e); verPalco(dt); sons.atualizar(jogo, dt); if (passeio.som) { sons.tocar(passeio.som); passeio.som = '' }
  uni.t.value = tempo; luz.atualizar(tempo, heroi.modelo.position, cam); luz.sol.intensity = sol0 * (1 - .93 * noite); luz.hemi.intensity = hemi0 * (1 - .45 * noite); cena.environmentIntensity = .85 - .6 * noite
  for (const n of pintados) n.emissiveIntensity = .72 - .34 * noite; ceu.noite.value = mar.material.uniforms.noite.value = noite; mar.material.uniforms.t.value = pref.calmo ? tempo * .4 : tempo; if (rede) rede.rotation.x = pref.calmo ? 0 : .03 * sin(tempo * .9)
  imagem.fim.tinta.value.lerp(noite ? tinta.set(.50, .62, .98) : tinta.set(1, 1, 1), 1 - exp(-dt * 4)).multiplyScalar(1); imagem.fim.forca.value = pref.calmo ? 0 : .7 * pref.desfoque / 100
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, foco()); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
diz('Pronto', 100); quadro(1 / 60); await renderer.compileAsync(cena, cam); quadro(1 / 60)
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()
let ant = performance.now(), media = 14, conta = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, paineis, vista, cam, cena, renderer, luz, imagem, pecas, pintados, heroi, raposa, chao, T, abrir, morador, terreno, arredores, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }
