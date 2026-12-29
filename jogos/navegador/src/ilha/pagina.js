import { comando } from '../sistemas/comando.js'
// Página de A Minha Ilha: luz, chão, mar, casas, coisas, vizinhos, menino e raposa num só ciclo.
import * as T from 'three'
import { criarLuz, criarImagem } from '../fase1/luz.js'
import { criarCamera } from '../fase1/camera.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { criarCana } from '../heroi/cana.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { audioDaPagina } from '../conforto/audio.js'
import { criarCeu, CEU } from '../casa/fora.js'
import { criarTerreno } from './terreno.js'
import { criarCasas } from './casas.js'
import { cantos, porta } from './planta.js'
import { criarCoisa } from './pecas/coisas.js'
import { criarEspecial } from './pecas/especiais.js'
import { criarMorador } from './pecas/moradores.js'
import { folhar, miolo } from './folhas.js'
import { criarVista } from './camera.js'
import { criarHud } from './hud.js'
import { criarSonsIlha, preparar, acoes } from './sons.js'
import { COISAS, NOMES as PECAS } from './regras.js'
import { NOMES } from './recados.js'
import { N, CELULA, TERRA, altura, centro, cel } from './relevo.js'
import { JogoIlha, FERRAMENTAS } from './jogo.js'
import { ANDAR } from './planta.js'
import { Passeio, retomar, SAVE } from './ritmo.js'

const { min, max, exp, atan2, sin, cos, abs, PI, hypot, floor } = Math, IDADE = 2
const abre = document.getElementById('abre'), corte = document.getElementById('corte'), diz = (t, p) => { document.getElementById('passo').textContent = t; abre.style.setProperty('--p', p + '%') }
const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), luz = criarLuz(cena, renderer), hemi0 = luz.hemi.intensity * 1.15, sol0 = luz.sol.intensity * .92, ceu = criarCeu(luz.ceu, CEU); cena.fog = null
const chegaHeroi = carregarHeroi(renderer, IDADE), chegaRaposa = carregarRaposa().catch((e) => { console.warn('raposa', e); return null }); diz('Juntando areia', 20)
const pref = preferencias(), jogo = new JogoIlha(), passeio = new Passeio(jogo, pref); if (pref.iniciado) retomar(passeio, ler(SAVE))
const terreno = criarTerreno(), casas = criarCasas(); cena.add(terreno.grupo, casas.grupo)

// ---- coisas soltas: uma malha repetida por peça e variante
const LOTE = 160, VAR = { arvore: 3, palmeira: 2, flores: 3, horta: 2, banca: 2, barco: 2 }, lotes = {}, az = (n) => { const v = sin(n * 91.7 + 13.1) * 43758.5453; return v - floor(v) }
const corVento = { t: { value: 0 } }, ventar = (m, k) => { m.onBeforeCompile = (s) => { s.uniforms.tv = corVento.t; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float tv;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n vec3 ov=instanceMatrix[3].xyz; float kv=max(0.,position.y-.6)*${k}; transformed.xz+=kv*vec2(sin(tv*1.1+ov.x*.4+position.y),.7*cos(tv*.9+ov.z*.5+position.x));\n#endif`) }; return m }
const partesDe = (nome, v) => { const l = criarCoisa(T, nome, v).partes; if (nome !== 'arvore') return l; const f = folhar(l[1].geo); f.folha = true; return [l[0], { geo: miolo(l[1].geo), mat: l[1].mat }, f] }
for (const nome of COISAS) lotes[nome] = Array.from({ length: VAR[nome] ?? 1 }, (_, v) => partesDe(nome, v).map((p) => { if (['arvore', 'palmeira'].includes(nome)) ventar(p.mat, nome === 'arvore' ? '.018' : '.03'); const o = new T.InstancedMesh(p.geo, p.mat, LOTE); o.count = 0; o.castShadow = !p.folha; o.receiveShadow = true; o.frustumCulled = false; cena.add(o); return o }))
diz('Plantando árvores', 45)
const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), EU = new T.Euler(), V1 = new T.Vector3(), V2 = new T.Vector3(), nasce = new Map(); let soltas = []
function listar() { soltas = []; for (let c = 0; c < N * N; c++) { const k = jogo.ilha.coisa[c]; if (k) soltas.push(c) } arrumar() }
/** Virada das coisas: bancas, bancos e barcos olham para fora das casas; árvores ficam ao acaso. */
function rumoDe(c, nome) { if (['arvore', 'palmeira', 'flores', 'fogueira', 'lampiao'].includes(nome)) return az(c) * 6.28; for (let r = 0; r < 4; r++) { const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][r], v = c + dz * N + dx; if (jogo.ilha.alto[v]) return r * PI / 2 + (nome === 'barco' ? PI / 2 : PI) } return floor(az(c) * 4) * PI / 2 }
function arrumar() {
  const n = {}; for (const c of soltas) {
    const nome = COISAS[jogo.ilha.coisa[c] - 1], v = floor(az(c * 3) * (VAR[nome] ?? 1)), p = centro(c), chave = nome + v, i = n[chave] = (n[chave] ?? -1) + 1; if (i >= LOTE) continue
    const s = nasce.get(c), e = (s ? 1 + s.s : 1) * (nome === 'arvore' || nome === 'palmeira' ? .86 + .28 * az(c * 7) : 1), b = nome === 'barco', y = b ? .02 + .035 * sin(tempo * 1.3 + c) : altura(jogo.ilha, p.x, p.z) - .02
    const cais = b && jogo.ilha.pecas.find((q) => q.id === 'cais' && q.celulas[1] === c); if (cais) { const h = centro(cais.celulas[0]), r = atan2(p.x - h.x, p.z - h.z); p.x -= cos(r) * .5; p.z += sin(r) * .5 } // o barco dá lugar às tábuas
    M4.compose(V1.set(p.x, y, p.z), Q4.setFromEuler(EU.set(b ? .03 * sin(tempo * 1.1 + c) : 0, rumoDe(c, nome), b ? .05 * sin(tempo * .9 + c * 2) : 0)), V2.set(e * (s ? 1 - s.s * .4 : 1), e, e * (s ? 1 - s.s * .4 : 1))); for (const o of lotes[nome][v]) o.setMatrixAt(i, M4)
  }
  for (const nome of COISAS) lotes[nome].forEach((l, v) => l.forEach((o) => { o.count = min(LOTE, (n[nome + v] ?? -1) + 1); if (o.count) o.instanceMatrix.needsUpdate = true; o.visible = o.count > 0 }))
}

// ---- peças especiais
const especiais = new Map(), COMPECA = ['patio', 'farol', 'moinho', 'jardim', 'castelo', 'lago', 'rua', 'cais', 'festa', 'pomar']
const topo = (c) => TERRA + jogo.ilha.alto[c] * ANDAR
function porEspeciais() {
  const quer = new Map(); for (const e of jogo.ilha.especiais) {
    if (!COMPECA.includes(e.id)) continue
    const a = e.celulas[0], p = centro(a), por = (k, id, x, y, z, r = 0, s = 1) => quer.set(id + ':' + k + ':' + y.toFixed(1) + r.toFixed(1), { id, x, y, z, r, s })
    if (['farol', 'moinho', 'jardim'].includes(e.id)) por(a, e.id, p.x, topo(a), p.z)
    else if (e.id === 'castelo') for (const c of cantos(e.celulas)) { const q = centro(c); por(c, 'castelo', q.x, topo(c), q.z) }
    else if (e.id === 'patio') { if (!jogo.ilha.coisa[a]) por(a, 'patio', p.x, TERRA, p.z) } else if (e.id === 'lago') { if (!jogo.ilha.coisa[a]) por(a, 'lago', p.x, -.02, p.z, 0, .72) }
    else if (e.id === 'rua') e.celulas.forEach((c, i) => { if (i % 2) return; const q = centro(c); por(c, 'rua', q.x, TERRA, q.z, e.rumo % 2 ? PI / 2 : 0) })
    else if (e.id === 'cais') { const b = centro(e.celulas[1]), r = atan2(b.x - p.x, b.z - p.z), l = cos(r) * .86, k = -sin(r) * .86; por(e.celulas[1], 'cais', b.x + l, .12, b.z + k, r + PI / 2) }
    else if (e.id === 'festa') { const c = [...e.celulas].sort((x, y) => jogo.ilha.alto[y] - jogo.ilha.alto[x])[0], q = centro(c); por(0, 'festa', q.x, topo(c) + 1, q.z) }
    else if (e.id === 'pomar') por(a, 'pomar', p.x + CELULA / 2, TERRA, p.z + CELULA / 2)
  }
  for (const [k, v] of especiais) if (!quer.has(k)) { cena.remove(v.o.grupo); v.o.desligar(); especiais.delete(k) }
  for (const [k, q] of quer) { if (especiais.has(k)) continue; const o = criarEspecial(T, q.id); o.grupo.position.set(q.x, q.y, q.z); o.grupo.rotation.y = q.r; o.grupo.scale.setScalar(.01); o.grupo.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); cena.add(o.grupo); especiais.set(k, { o, s: q.s, k: .01, v: 0 }) }
}

// ---- vizinhos: esperam na praia até terem casa e depois passeiam junto da porta
const gente = new Map(); let falando = '', falaResta = 0
function porVizinhos() {
  for (const v of jogo.ilha.vizinhos) {
    if (!v.chegou) continue; let g = gente.get(v.id); if (!g) { const o = criarMorador(T, v.id); o.grupo.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); cena.add(o.grupo); gente.set(v.id, g = { o, x: 0, y: 20, z: 0, r: 0, anda: 0, fala: 0, feliz: 0, novo: true }) }
    const q = jogo.lugar(v);
    g.quer = q; g.contente = v.contente
  }
  for (const [id, g] of gente) if (!jogo.ilha.vizinhos.some((v) => v.id === id && v.chegou)) { cena.remove(g.o.grupo); g.o.desligar(); gente.delete(id) }
}
function moverVizinhos(dt) {
  for (const [id, g] of gente) {
    const q = g.quer, dx = q.x - g.x, dz = q.z - g.z, d = hypot(dx, dz); if (g.novo || d > 14) { Object.assign(g, { x: q.x, y: q.y, z: q.z, r: q.rumo, novo: false }) } else if (d > .05) { const v = min(d, dt * 2.6); g.x += dx / d * v; g.z += dz / d * v; g.r += atan2(sin(atan2(dx, dz) - g.r), cos(atan2(dx, dz) - g.r)) * (1 - exp(-dt * 9)); g.anda += (1 - g.anda) * min(1, dt * 8) } else {
      g.anda *= exp(-dt * 8); let a = q.rumo; if (jogo.modo === 'pe') { const p = jogo.mov.pos, e = hypot(p.x - g.x, p.z - g.z); if (e < 4) a = atan2(p.x - g.x, p.z - g.z) } g.r += atan2(sin(a - g.r), cos(a - g.r)) * (1 - exp(-dt * 4)) }
    const h = d > .3 || !g.contente ? max(.02, topoPisavel(g.x, g.z)) : q.y; g.y += (h - g.y) * (1 - exp(-dt * 12)); g.feliz += ((g.contente ? 1 : 0) - g.feliz) * min(1, dt * 3); g.fala += ((falando === id ? 1 : 0) - g.fala) * min(1, dt * 8)
    g.o.grupo.position.set(g.x, g.y, g.z); g.o.grupo.rotation.y = g.r; g.o.atualizar(tempo, dt, { anda: g.anda, fala: g.fala, contente: g.feliz, noite })
  }
}
const topoPisavel = (x, z) => altura(jogo.ilha, x, z)

const heroi = await chegaHeroi, raposa = await chegaRaposa; diz('Chamando os vizinhos', 80)
cena.add(heroi.modelo); heroi.cana(false); const cana = criarCana(cena, heroi); cana.mostrar(false); heroi.modelo.traverse((o) => { if (o.isMesh) o.castShadow = true }); if (raposa) cena.add(raposa.modelo)
const pe = criarCamera(tela, [], (x, z) => max(0, altura(jogo.ilha, x, z)), null, .9, (x, y, z) => jogo.chao.solido(x, y, z)), { cam } = pe, vista = criarVista(cam), imagem = criarImagem(renderer, cena, cam)
cam.far = 640; const luzes = Array.from({ length: 4 }, () => { const l = new T.PointLight(0xffb45e, 0, 9, 1.6); cena.add(l); return l })

// ---- marca da célula debaixo do ponteiro
const marca = new T.Mesh(new T.PlaneGeometry(CELULA, CELULA).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { c: { value: new T.Color(1, .9, .6) }, t: corVento.t }, vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform vec3 c; uniform float t; void main(){ vec2 a=abs(q); float m=length(max(a-.72,0.))-.22+min(max(a.x,a.y)-.72,0.), b=smoothstep(.07,.02,abs(m))+smoothstep(.0,-.05,m)*(.16+.06*sin(t*4.)); if(b<.01)discard; gl_FragColor=vec4(c*1.8,b*.9); }' })); marca.renderOrder = 9; marca.visible = false; cena.add(marca)

// ---- faíscas e fumo
const NP = 260, graos = [], gp = new T.BufferGeometry(), lp = new T.BufferAttribute(new Float32Array(NP * 3), 3), cp = new T.BufferAttribute(new Float32Array(NP * 4), 4), tp = new T.BufferAttribute(new Float32Array(NP), 1); gp.setAttribute('position', lp); gp.setAttribute('tom', cp); gp.setAttribute('tam', tp); gp.setDrawRange(0, 0)
const nuvem = new T.Points(gp, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { alt: { value: 900 } }, vertexShader: 'attribute vec4 tom; attribute float tam; varying vec4 c; uniform float alt; void main(){ c=tom; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(tam*alt*projectionMatrix[1][1]*.5/max(.4,-v.z),1.5,160.); }', fragmentShader: 'varying vec4 c; void main(){ float r=length(gl_PointCoord*2.-1.); if(r>1.)discard; float s=1.-r*r; gl_FragColor=vec4(c.rgb,c.a*s*s); }' })); nuvem.frustumCulled = false; nuvem.renderOrder = 6; cena.add(nuvem)
const tinta = new T.Color(); function solta(p, n, tom, f = 2.2, tam = .16) { for (let i = 0; i < n && graos.length < NP; i++) { const a = Math.random() * 2 * PI, v = f * (.3 + Math.random() * .7); tinta.setHSL(tom ?? Math.random(), .85, .6); graos.push({ x: p.x + sin(a) * .5, y: p.y, z: p.z + cos(a) * .5, vx: cos(a) * v * .7, vy: v, vz: sin(a) * v * .7, r: tinta.r * 1.5, g: tinta.g * 1.5, b: tinta.b * 1.5, a: 1, vida: .7 + Math.random() * .6, tam, g0: 4 }) } }
let fumaca = 0
function voar(dt) {
  if (!pref.calmo && (fumaca += dt) > .22) { fumaca = 0; const l = casas.fumos; if (l.length && graos.length < NP - 60) { const f = l[floor(Math.random() * l.length)]; graos.push({ x: f.x, y: f.y, z: f.z, vx: .25, vy: .75, vz: .08, r: .62 - .5 * noite, g: .60 - .47 * noite, b: .58 - .40 * noite, a: .26, vida: 3.2, tam: .5, g0: -.05, cresce: .4 }) } }
  for (let i = graos.length - 1; i >= 0; i--) { const g = graos[i]; if ((g.vida -= dt) <= 0) graos.splice(i, 1); else { g.vy -= g.g0 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; if (g.cresce) g.tam += g.cresce * dt } }
  graos.forEach((g, i) => { lp.setXYZ(i, g.x, g.y, g.z); cp.setXYZW(i, g.r, g.g, g.b, g.a * min(1, g.vida * 1.4)); tp.setX(i, g.tam) }); gp.setDrawRange(0, graos.length); lp.needsUpdate = cp.needsUpdate = tp.needsUpdate = true
}

// ---- fotos para os botões, tiradas das próprias peças
function tirarFotos(lista) {
  const L = 144, so = new T.Scene(), c = new T.PerspectiveCamera(28, 1, .01, 60), rt = new T.WebGLRenderTarget(L, L, { samples: 4 }), buf = new Uint8Array(L * L * 4), fotos = {}, folha = document.createElement('canvas'), g = folha.getContext('2d'), cx = new T.Box3(), e = new T.Sphere(); folha.width = folha.height = L; so.add(new T.HemisphereLight(0xffffff, 0xb08a60, 2.4)); const s = new T.DirectionalLight(0xfff0d8, 2.6); s.position.set(2, 3, 3); so.add(s)
  for (const [t, o, cara] of lista) {
    so.add(o); o.updateMatrixWorld(true); cx.setFromObject(o).getBoundingSphere(e); if (cara) { e.center.y = cx.max.y - (cx.max.y - cx.min.y) * .27; e.radius = (cx.max.y - cx.min.y) * .34; c.position.set(.25, .12, 1) } else c.position.set(.6, .55, 1); c.position.setLength(e.radius * 4.3).add(e.center); c.lookAt(e.center); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(so, c); renderer.readRenderTargetPixels(rt, 0, 0, L, L, buf); so.remove(o)
    const im = g.createImageData(L, L); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const a = ((L - 1 - y) * L + x) * 4, b = (y * L + x) * 4, k = buf[a + 3] || 1; for (let i = 0; i < 3; i++) im.data[b + i] = 255 * (min(1, buf[a + i] / k)) ** (1 / 2.2); im.data[b + 3] = buf[a + 3] } g.putImageData(im, 0, 0); fotos[t] = folha.toDataURL()
  }
  renderer.setRenderTarget(null); rt.dispose(); return fotos
}
function todasFotos() {
  const l = [], base = () => { const z = () => new Uint8Array(N * N), i = { terra: z(), alto: z(), cor: z(), coisa: z(), especiais: [] }; return i }, k = N * 10 + 10
  const i1 = base(); i1.terra[k] = 1; i1.alto[k] = 2; i1.cor[k] = 1; const m = criarCasas(); m.refazer(i1); const gr = new T.Group(); gr.add(...m.grupo.children.filter((o) => o.visible)); l.push(['casa', gr])
  const t = new T.Mesh(new T.CylinderGeometry(1.2, 1.5, .5, 9), new T.MeshStandardMaterial({ color: 0x6d9a3a, flatShading: true })), t2 = new T.Mesh(new T.CylinderGeometry(1.52, 1.75, .3, 9), new T.MeshStandardMaterial({ color: 0xe0bd80, flatShading: true })); t2.position.y = -.38; const tg = new T.Group(); tg.add(t, t2); l.push(['terra', tg])
  for (const nome of COISAS) { const g = new T.Group(); for (const p of partesDe(nome, 0)) g.add(new T.Mesh(p.geo, p.mat)); l.push([nome, g]) }
  for (const id of COMPECA) { const g = criarEspecial(T, id).grupo; const fora = []; g.traverse((o) => { if (o.isMesh && o.material.transparent && id === 'farol') fora.push(o) }); fora.forEach((o) => o.removeFromParent()); l.push(['peca-' + id, g]) }
  const par = (alt, esp) => { const i = base(); for (const [c, a, cor] of alt) { i.terra[c] = 1; i.alto[c] = a; i.cor[c] = cor } i.especiais = esp; const m2 = criarCasas(); m2.refazer(i); const g = new T.Group(); g.add(...m2.grupo.children.filter((o) => o.visible)); return g }
  l.push(['peca-passagem', par([[k - 1, 2, 2], [k + 1, 2, 4]], [{ id: 'passagem', celulas: [k], rumo: 1 }])], ['peca-escadaria', par([[k, 1, 0], [k + 1, 2, 1], [k + 2, 3, 2], [k + 3, 4, 4]], [{ id: 'escadaria', celulas: [k, k + 1, k + 2, k + 3], rumo: 1 }])])
  for (const id of Object.keys(NOMES)) l.push([id, criarMorador(T, id).grupo, true])
  return tirarFotos(l)
}

// ---- sons, botões e teclas
let andado = 0, lado = 1
const sons = audioDaPagina(pref, (mix) => { const s = criarSonsIlha(mix); return { ...s, atualizar(j, dt) { s.atualizar(j, dt); const m = j.mov; if (j.modo === 'pe' && m.noChao && (andado += m.velocidade * dt) > .72) { andado = 0; lado = -lado; mix.tocar(m.pos.y > 1 ? 'madeira' : 'areia', .13, 1 + lado * .05, lado * .08) } }, desligar: () => s.desligar() } }, [...new Set([...preparar, 'areia', 'madeira'])], acoes)
let entradas = ligarEntradas(window), congelado = false, noite = 0, querNoite = 0, tempo = 0, dedo = null, alvoC = -1, ferrAntes = ''
const largar = () => { entradas.desligar(); entradas = ligarEntradas(window); teclas.clear(); dedo = null }
const hud = criarHud(document.getElementById('hud'), jogo, {
  som: () => sons.tocar('ui-click'), ferramenta(f) { jogo.ferramenta = f; hud.pintar(); sons.tocar('ui-click') }, cor(k) { jogo.cor = k; hud.pintar(); sons.tocar('ui-click') },
  desfazer: () => { if (jogo.desfazer()) mudou() }, refazer: () => { if (jogo.desfazer(true)) mudou() }, noite: () => { querNoite = querNoite ? 0 : 1; hud.noite(!!querNoite) }, descer: () => trocar(), ver(c, brilha) { const p = centro(c); vista.ver(p.x, p.z); if (brilha) { solta({ x: p.x, y: 1 + topo(c), z: p.z }, 14, .13); alvoC = c } },
})
function trocar() {
  if (jogo.modo === 'pe') { jogo.subir(); if (document.pointerLockElement) document.exitPointerLock(); vista.entrar(jogo.mov.pos.x, jogo.mov.pos.z) }
  else { hud.fechar(); if (!jogo.descer(vista.alvo)) return hud.nota('Deixe um cantinho de terra livre para descer.'); veu = 1; pe.por(jogo.mov.angulo + PI, .22); cam.fov = 42; cam.updateProjectionMatrix() }
  largar(); hud.pintar(); tela.focus()
}
/** Depois de qualquer mudança: refaz só o que for preciso. */
function mudou() { terreno.refazer(jogo.ilha); casas.refazer(jogo.ilha, true); listar(); porEspeciais(); porVizinhos(); hud.pintar() }
function usar(c, f, calado) {
  const r = jogo.usar(c, f ?? jogo.ferramenta); if (!r.ok) { if (r.motivo && !calado) hud.nota(r.motivo); return false }
  const F = f ?? jogo.ferramenta; mudou(); if (jogo.ilha.alto[c]) casas.pular(c, F === 'casa' ? -.30 / jogo.ilha.alto[c] : -.06); if (jogo.ilha.coisa[c]) nasce.set(c, { s: -.7, v: 0 }); const p = centro(c); if (F === 'casa' && !pref.calmo) solta({ x: p.x, y: topo(c) - 1.4, z: p.z }, 6, .1, 1.4, .12)
  hud.nota(''); return true
}
const teclas = new Set(), rato = { x: 0, y: 0 }
addEventListener('keydown', (e) => {
  if (passeio.tela || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'KeyC' && !e.repeat) { e.stopImmediatePropagation(); return trocar() } if (e.code === 'KeyN' && !e.repeat) { querNoite = querNoite ? 0 : 1; return hud.noite(!!querNoite) }
  if (jogo.modo === 'pe') { if (e.code === 'KeyR') jogo.voltar(); return }
  if (e.code === 'Escape' && hud.fechar()) return e.stopImmediatePropagation(); if (e.code === 'KeyL' && !e.repeat) return hud.livro()
  if (e.code === 'KeyZ') { if (jogo.desfazer()) mudou(); return } if (e.code === 'KeyY') { if (jogo.desfazer(true)) mudou(); return }
  if (/^Digit[1-6]$/.test(e.code)) { jogo.cor = +e.code[5] - 1; return hud.pintar() }
  teclas.add(e.code)
}, true); addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', () => { teclas.clear(); dedo = null })
const onde = (e) => { rato.x = e.clientX / innerWidth * 2 - 1; rato.y = 1 - e.clientY / innerHeight * 2; rato.dentro = e.target === tela }
const cima = () => jogo.modo === 'cima' && !passeio.tela
// em cima, o rato constrói; a câmera a pé não pode ouvir estes gestos
addEventListener('pointerdown', (e) => { if (!cima() || e.target !== tela) return; e.stopPropagation(); onde(e); tela.focus(); if (hud.aberto) { hud.fechar(); return } if (e.button) { dedo = { gira: e.button === 2, move: e.button === 1 }; e.preventDefault(); return } const c = vista.tocar(jogo.ilha, rato.x, rato.y); dedo = { c, espera: .42, feitas: new Set([c]) }; usar(c) }, true)
addEventListener('pointermove', (e) => {
  if (!cima()) return; onde(e); if (dedo?.gira) return vista.girar(e.movementX * .006, e.movementY * .005); if (dedo?.move) return vista.andar(-e.movementX * vista.real.dist * .0011, -e.movementY * vista.real.dist * .0014)
  if (dedo) { const c = vista.tocar(jogo.ilha, rato.x, rato.y); if (c !== dedo.c) { dedo.c = c; dedo.espera = 9; if (!dedo.feitas.has(c)) { dedo.feitas.add(c); usar(c, null, true) } } }
}, true)
addEventListener('pointerup', () => { dedo = null }); addEventListener('contextmenu', (e) => { if (e.target === tela) e.preventDefault() })
addEventListener('click', (e) => { if (cima() && e.target === tela) e.stopPropagation() }, true)
addEventListener('wheel', (e) => { if (cima() && e.target === tela) { e.stopPropagation(); vista.zoom(exp(e.deltaY * .0011)) } }, { capture: true, passive: true })
const conforto = ligarGuia(passeio, tela, largar, () => { jogo.modo = 'cima'; mudou(); vista.entrar(0, 0) })

let escala = 1, larg = 0, alt = 0; const foco = () => jogo.modo === 'pe' ? max(1.5, cam.position.distanceTo(V1.copy(heroi.modelo.position).setY(heroi.modelo.position.y + 1.1))) : vista.real.dist
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); nuvem.material.uniforms.alt.value = h; if (congelado) imagem.desenhar(tempo, foco()) }
addEventListener('resize', medir); medir()

const m = jogo.mov, olhoRaposa = { get pos() { return m.pos }, get angulo() { return m.angulo }, get noChao() { return m.noChao }, get velocidade() { return m.velocidade }, get vy() { return m.vy }, get vx() { return m.vx }, get vz() { return m.vz }, nadando: false, galeria: { bloqueado: (x, z) => m.bloqueado(x, z, m.pos.y) }, piso: (x, z) => m.piso(x, z, m.pos.y) ?? m.pos.y, get estado() { return m.estado }, get agitacao() { return 0 } }
let antes = { chao: true, vy: 0, saltos: 0, angulo: m.angulo }, gesto = null, resta = 0, derrapava = false, quieto = 0, triangulos = 0, chamadas = 0, veu = 0
const fazer = (g) => { gesto = g; resta = heroi.duracao?.(g) ?? .8 }, corNoite = new T.Vector3(.50, .62, .98), corDia = new T.Vector3(1, 1, 1), alvoSol = new T.Vector3()

function quadro(dt, desenhar = true) {
  if (comando(dt, jogo, passeio)) return
  conforto(); if (passeio.tela) { congelado = true; sons.congelar(passeio.som); passeio.som = ''; passeio.tempo(dt); return } congelado = false
  dt = max(0, min(dt, .05)); tempo += dt; const aPe = jogo.modo === 'pe'; let e = entradas.ler()
  if (aPe) jogo.passo(dt, e, pe.az); else {
    const a = dt * vista.real.dist * .75, t = (x) => teclas.has(x); vista.andar(((t('KeyD') || t('ArrowRight')) - (t('KeyA') || t('ArrowLeft'))) * a, ((t('KeyS') || t('ArrowDown')) - (t('KeyW') || t('ArrowUp'))) * a); if (t('KeyQ') || t('KeyE')) vista.girar((t('KeyE') - t('KeyQ')) * dt * 1.6, 0)
    if (dedo && dedo.c >= 0 && !dedo.gira && jogo.ferramenta === 'casa' && (dedo.espera -= dt) <= 0) { dedo.espera = .26; if (!usar(dedo.c, null, true)) dedo.espera = 9 }
  }
  for (const v of jogo.eventos) {
    if (v.tipo === 'descobriu') { const s = jogo.ilha.especiais.find((x) => x.id === v.id), c = v.celulas?.[0] ?? s?.celulas[0]; if (c >= 0) { const p = centro(c); solta({ x: p.x, y: topo(c) + .6, z: p.z }, 46, null, 4.2, .2) } hud.nota(`Nasceu uma peça: ${PECAS[v.id] ?? ''}!`, 4) }
    if (v.tipo === 'chegou') hud.nota(`${NOMES[v.id] ?? 'Alguém'} chegou e procura uma casa!`, 4)
    if (v.tipo === 'contente') { const g = gente.get(v.id); if (g) solta({ x: g.x, y: g.y + 1, z: g.z }, 12, .95, 2, .14) }
    if (v.tipo === 'festa' || v.tipo === 'entregou') for (let i = 0; i < 6; i++) solta({ x: m.pos.x * +aPe + (Math.random() - .5) * 8, y: 4 + Math.random() * 3, z: m.pos.z * +aPe + (Math.random() - .5) * 8 }, 22, null, 4, .22)
    if (v.tipo === 'falou') { falando = v.quem; falaResta = 2.6; hud.fala(v.quem, v.texto); hud.pintar(); if (v.tipo === 'falou') passeio.salvar() }
    if (v.tipo === 'refez') { especiais.forEach((x) => cena.remove(x.o.grupo)); especiais.clear() }
  }
  if (falaResta > 0 && (falaResta -= dt) <= 0) falando = ''
  passeio.observar(dt); passeio.tempo(dt); if (gravaEm && (gravaEm -= dt) <= 0) { gravaEm = 0; passeio.salvar() } if (jogo.ilha.versao !== gravada) { gravada = jogo.ilha.versao; gravaEm = 1.5 }
  sons.atualizar(jogo, dt); if (passeio.som) { sons.tocar(passeio.som); passeio.som = '' } jogo.eventos.length = 0

  // corpo do menino, só quando anda na ilha
  heroi.modelo.visible = aPe; if (raposa) raposa.modelo.visible = aPe; const p = m.pos
  if (aPe) {
    const aterrou = m.noChao && !antes.chao ? max(0, -antes.vy) : 0, mexe = e.x || e.z
    if (mexe || !m.noChao) { if (gesto !== 'travar' || !m.derrapa) gesto = null; quieto = 0 } else if (aterrou > 1.5) fazer('aterrar'); else if (m.derrapa && !derrapava) fazer('travar'); else if (!gesto && (quieto += dt) > 8) { fazer('acenar'); quieto = 0 }
    derrapava = m.derrapa; if (gesto && (resta -= dt) <= 0) gesto = null; const nome = gesto ?? m.estado, passo = VISUAL[IDADE].passo[nome]; let giro = m.angulo - antes.angulo; giro = dt ? atan2(sin(giro), cos(giro)) / dt : 0
    heroi.estado(nome, nome === 'saltar' && m.saltos !== antes.saltos); heroi.modelo.position.set(p.x, p.y, p.z); heroi.modelo.rotation.set(0, m.angulo, 0, 'YXZ')
    const mole = heroi.atualizar(dt, passo && !gesto ? min(1.7, max(.55, m.velocidade / passo)) : 1, gesto ? cam : null, { velocidade: m.velocidade, giro, noChao: m.noChao, vy: m.vy, fracaoSalto: m.fracaoSalto, acelera: m.acelera, derrapa: m.derrapa, aterrou }), l = 1 - mole.achata * .5
    heroi.modelo.rotation.set(mole.inclinaX, m.angulo, mole.inclinaZ, 'YXZ'); heroi.modelo.scale.set(l, 1 + mole.achata, l); if (raposa) raposa.atualizar(dt, olhoRaposa, heroi, false); antes = { chao: m.noChao, vy: m.vy, saltos: m.saltos, angulo: m.angulo }
  }
  // ilha
  const calma = pref.calmo ? .4 : 1; noite += (querNoite - noite) * (1 - exp(-dt * 1.4)); corVento.t.value = tempo * calma; terreno.atualizar(tempo * calma, dt, noite); casas.atualizar(tempo, dt, noite)
  let anima = false; for (const [c, s] of nasce) { for (let i = 0; i < 3; i++) { s.v += (-s.s * 300 - s.v * 13) * dt / 3; s.s += s.v * dt / 3 } anima = true; if (abs(s.s) + abs(s.v) * .05 < .003 || !jogo.ilha.coisa[c]) nasce.delete(c) } if (anima || soltas.some((c) => jogo.ilha.coisa[c] === 8)) arrumar()
  for (const x of especiais.values()) { if (x.k !== x.s) { for (let i = 0; i < 3; i++) { x.v += ((x.s - x.k) * 160 - x.v * 12) * dt / 3; x.k += x.v * dt / 3 } if (abs(x.k - x.s) + abs(x.v) * .05 < .002) x.k = x.s; x.o.grupo.scale.setScalar(max(.01, x.k)) } x.o.atualizar(tempo, dt, { noite, calmo: !!pref.calmo }) }
  moverVizinhos(dt); voar(dt)
  // câmera e marca
  if (aPe) { if (e.olharX == null) e = { ...e, olharX: 0, olharY: 0 }; pe.atualizar(dt, m, 'pe', e) } else vista.atualizar(dt); veu = max(0, veu - dt * 2); corte.style.opacity = veu
  if (!aPe) { alvoC = rato.dentro && !dedo?.gira && !dedo?.move ? vista.tocar(jogo.ilha, rato.x, rato.y) : -1; marca.visible = alvoC >= 0; if (marca.visible) { const q = centro(alvoC), r = jogo.ilha.pode({ tipo: COISAS.includes(jogo.ferramenta) ? 'coisa' : jogo.ferramenta, x: alvoC % N, z: floor(alvoC / N), cor: jogo.cor, qual: jogo.ferramenta }); marca.position.set(q.x, (jogo.ilha.alto[alvoC] ? topo(alvoC) + 1.2 : jogo.ilha.terra[alvoC] ? TERRA : 0) + .08, q.z); marca.material.uniforms.c.value.setRGB(...(r.ok ? [1, .86, .5] : [.85, .42, .30])) } } else marca.visible = false
  hud.atualizar(dt)
  // luz: o sol acompanha o sítio que se olha; de noite acendem-se os lampiões mais próximos
  if (aPe) alvoSol.copy(heroi.modelo.position); else { cam.getWorldDirection(alvoSol).setY(0).normalize().multiplyScalar(-24); alvoSol.x += vista.real.x * .5; alvoSol.z += vista.real.z * .5; alvoSol.y = 0 } luz.atualizar(tempo, alvoSol, cam); ceu.noite.value = noite; ceu.t.value = tempo
  luz.sol.intensity = sol0 * (1 - .93 * noite); luz.hemi.intensity = hemi0 * (1 - .32 * noite); cena.environmentIntensity = .85 - .6 * noite
  const ox = aPe ? p.x : vista.real.x, oz = aPe ? p.z : vista.real.z; if (noite > .01) { const l = soltas.filter((c) => [6, 9].includes(jogo.ilha.coisa[c])).map((c) => ({ c, ...centro(c) })).sort((a, b) => hypot(a.x - ox, a.z - oz) - hypot(b.x - ox, b.z - oz)); luzes.forEach((q, i) => { const a = l[i]; q.intensity = a ? 26 * noite : 0; if (a) q.position.set(a.x, TERRA + (jogo.ilha.coisa[a.c] === 6 ? 2.3 : .9), a.z) }) } else for (const q of luzes) q.intensity = 0
  imagem.fim.tinta.value.lerp(noite > .5 ? corNoite : corDia, 1 - exp(-dt * 3)); imagem.fim.forca.value = pref.calmo ? 0 : .7 * pref.desfoque / 100
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, foco()); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
let gravaEm = 0, gravada = jogo.ilha.versao
hud.fotos(todasFotos()); mudou(); vista.entrar(0, 0); jogo.modo = 'cima'
diz('Pronto', 100); quadro(1 / 60); await renderer.compileAsync(cena, cam); quadro(1 / 60)
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()
let ant = performance.now(), media = 14, conta = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.6, escala - .08); medir(); conta = 0 } else if (media < 12.5 && escala < 1) { escala = min(1, escala + .05); medir(); conta = 0 } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, vista, pe, cam, cena, renderer, luz, imagem, casas, terreno, heroi, raposa, hud, gente, especiais, usar, mudou, trocar, T, pausa: false, get medida() { return { triangulos, chamadas, escala, larg, alt } } }
