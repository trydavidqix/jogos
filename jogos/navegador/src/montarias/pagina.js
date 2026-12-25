import { comando } from '../sistemas/comando.js'
// Vale das Montarias: junta cenário, bichos, menino, regras e painéis num só ciclo.
import * as T from 'three'
import { criarLuz, criarImagem } from '../fase1/luz.js'
import { uni } from '../fase1/materiais.js'
import { criarCeu } from '../casa/fora.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { audioDaPagina } from '../conforto/audio.js'
import { retomar } from '../conforto/guia.js'
import { criarCenario, AR, FUNDO } from './cenario.js'
import { criarCamera } from './camera.js'
import { criarCavaleiro, criarArco } from './sela.js'
import { criarEfeitos } from './efeitos.js'
import { criarPaineis } from './paineis.js'
import { criarSonsVale, preparar, acoes } from './sons.js'
import { carregarCriatura } from './criaturas.js'
import { BICHOS, porId } from './bichos.js'
import { JogoMontarias, Passeio, SAVE } from './jogo.js'
import { LUGARES, piso, distanciaLago } from './plano.js'

const { min, max, exp, atan2, sin, cos, PI, hypot, abs } = Math, IDADE = 2
const $ = (id) => document.getElementById(id), abre = $('abre'), seta = $('seta'), agulha = seta.querySelector('svg'), rumo = seta.querySelector('span'), dica = $('dica'), oferta = $('oferta'), nomeEl = $('nome')
const diz = (t, p) => { $('passo').textContent = t; abre.style.setProperty('--p', p + '%') }
const tela = $('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), luz = criarLuz(cena, renderer), ceu = criarCeu(luz.ceu); cena.fog = new T.FogExp2(AR.getHex(), .0042); cena.fog.color.copy(AR)
let chegou = 0; const conta = (x) => { diz(chegou < 9 ? 'Acordando os gigantes' : 'Chamando os dragões', 10 + 70 * ++chegou / BICHOS.length); return x }
const chegaHeroi = carregarHeroi(renderer, IDADE), chegam = Promise.all(BICHOS.map((b) => carregarCriatura(b.id).then(conta)))
const vale = await criarCenario(cena, renderer), heroi = await chegaHeroi, criaturas = new Map((await chegam).map((c) => [c.id, c])); diz('Pondo as selas', 88)

const pref = preferencias(), jogo = new JogoMontarias(BICHOS), passeio = new Passeio(jogo, pref); if (pref.iniciado) retomar(passeio, ler(SAVE))
const vista = criarCamera(tela, vale.colisores), { cam } = vista, imagem = criarImagem(renderer, cena, cam), ef = criarEfeitos(cena)
cena.add(heroi.modelo); heroi.cana(false); heroi.modelo.traverse((o) => { if (o.isMesh) o.castShadow = true })
const cavaleiro = criarCavaleiro(heroi, vale.pecas, cena)

// ---- cada bicho no seu canto, com o ninho ao lado e o petisco preferido lá dentro
const moradores = BICHOS.map((b, i) => {
  const c = criaturas.get(b.id); cena.add(c.grupo); let ninho = null
  if (b.meio !== 'mar') {
    ninho = vale.pecas.ninho(b.grupo); const a = i * 2.1, r = b.raio + 2.6, x = b.casa.x + sin(a) * r, z = b.casa.z + cos(a) * r; ninho.position.set(x, piso(x, z), z)
    const ovo = vale.pecas.ovo(['#e8d6a8', '#9fc4c8', '#d99a78', '#b9a3d0'][i % 4]); ovo.position.set(.35, .3, .1); ninho.add(ovo); const p = vale.pecas.petisco(b.gosta); p.position.set(-.35, .32, .1); p.scale.setScalar(1.25); ninho.add(p)
    ninho.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); cena.add(ninho)
  }
  return { b, c, ninho, angulo: atan2(LUGARES.inicio.x - b.casa.x, LUGARES.inicio.z - b.casa.z) + (i % 3 - 1) * .5, giro: 0, resto: 0, y: null }
}), morador = new Map(moradores.map((m) => [m.b.id, m]))
const arco = criarArco(), centauro = criaturas.get('sagitario'); { const mao = centauro.osso('maoE'); if (mao) { cena.add(arco); arco.userData.mao = mao } }

// ---- sons, painéis e teclas
const sons = audioDaPagina(pref, (mix) => vozes = criarSonsVale(mix), preparar, acoes); let vozes = null
const paineis = criarPaineis($('hud'), { aoFechar() { tela.focus() } })
const TIPOS = ['carne', 'folha', 'fruta', 'peixe', 'cristal'], NOMES = { carne: 'Carne', folha: 'Folha', fruta: 'Fruta', peixe: 'Peixe', cristal: 'Cristal' }
let petisco = null, chamar = false, errado = null
const botoes = TIPOS.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', NOMES[t]); b.append(paineis.icone(t), Object.assign(document.createElement('small'), { textContent: i + 1 }), document.createElement('b')); b.addEventListener('click', () => { petisco = t; tela.focus() }); oferta.append(b); return b })
let entradas = ligarEntradas(window); const largar = () => { entradas.desligar(); entradas = ligarEntradas(window); petisco = null; chamar = false }
addEventListener('keydown', (e) => {
  if (passeio.tela || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); if (paineis.aberto) { paineis.fechar(); tela.focus() } else { if (document.pointerLockElement) document.exitPointerLock(); paineis.album(jogo.amigos, BICHOS.length) } }
  else if (e.code === 'KeyQ') chamar = true
  else if (!oferta.hidden && /^(Digit|Numpad)[1-5]$/.test(e.code)) petisco = TIPOS[+e.code.at(-1) - 1]
}, true)
const conforto = ligarGuia(passeio, tela, largar, () => { paineis.fechar(); vista.por(jogo.mov.angulo + PI) }); vista.por(jogo.mov.angulo + PI)
addEventListener('pagehide', () => passeio.salvar())
let escala = 1, larg = 0, alt = 0
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); if (congelado) imagem.desenhar(tempo, vista.dist) }

const mov = jogo.mov, v = new T.Vector3(), u = new T.Vector3(), tinta = new T.Vector3(), alvoLuz = new T.Vector3()
let tempo = 0, congelado = false, antes = { chao: true, vy: 0, saltos: 0, angulo: mov.angulo }, gesto = null, resta = 0, quieto = 0, montado = null, domAntes = 0, triangulos = 0, chamadas = 0, nomeAte = 0, bolha = 0, passoPo = 0, vez = 0, naAgua = false, caixaDica = ''
addEventListener('resize', medir); medir()
const mostra = (t, s = 2.6) => { nomeEl.textContent = t; nomeEl.classList.add('v'); nomeAte = tempo + s }
const fazer = (n) => { gesto = n; resta = heroi.duracao(n); quieto = 0 }, sorrir = () => { heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2400) }
const frente = (c, ate = .92) => { const g = c.grupo; v.set(0, c.caixa.y * .72, c.caixa.z * .5 * ate); const n = c.pescoco.at(-1); if (n) n.getWorldPosition(v); else g.localToWorld(v); return v.clone() }

/** O que se vê quando a montaria usa o dom. */
function mostrarDom(m, c) {
  const d = u.set(sin(m.angulo), 0, cos(m.angulo)).clone(), boca = frente(c), id = m.bicho.dom; vozes?.dom(m.bicho.id, id)
  if (id === 'rugido') { for (let i = 0; i < 3; i++) setTimeout(() => ef.anel(boca, d, '#ffd9a0', 9, .9), i * 130); if (!pref.calmo) vista.tremer(1) }
  if (id === 'canto') for (let i = 0; i < 4; i++) setTimeout(() => ef.anel(boca, d, '#7fe8ff', 11, 1.5), i * 260)
  if (id === 'forca' || id === 'alto') { ef.estouro(u.copy(m.pos).addScaledVector(d, m.bicho.raio + 1).clone(), 26, '#c8a878', 2.6, .5); if (!pref.calmo) vista.tremer(.5) }
  if (id === 'corrida' || id === 'voo') ef.estouro(u.copy(m.pos).clone(), 18, '#e8dcc0', 2, .4)
  if (id === 'mergulho') ef.estouro(boca, 20, '#bdf4ff', 2, .2)
  if (id === 'arco') { const p = LUGARES.provas.find((x) => x.id === 'alvo'), perto = hypot(p.x - m.pos.x, p.z - m.pos.z) < 15 && !antesProvas.has('alvo'), de = arco.position.clone(), ate = perto ? vale.provas.alvo.position.clone().add(new T.Vector3(0, 1.5, 0)) : de.clone().addScaledVector(d, 26).setY(piso(de.x + d.x * 26, de.z + d.z * 26)); ef.flecha(de, ate, () => ef.estouro(ate, perto ? 40 : 10)) }
}
let antesProvas = new Set(jogo.provas)

function bichos(dt) {
  const m = jogo.montada, eu = m ? m.pos : mov.pos; vez++
  moradores.forEach((r, i) => {
    const { b, c } = r, p = jogo.posicoes[b.id], g = c.grupo, meu = m?.bicho === b, d = hypot(p.x - eu.x, p.z - eu.z)
    const alcance = 60 + c.caixa.y * 9, visivel = meu || d < alcance; g.visible = visivel; if (r.ninho) r.ninho.visible = d < 75; if (!visivel) return
    r.resto += dt; if (!meu && d > 22 && (vez + i) % (d > 50 ? 4 : 2)) return; const passo = min(.1, r.resto); r.resto = 0
    let e
    if (meu) { r.angulo = m.angulo; e = { estado: m.estado, velocidade: m.velocidade, inclina: m.inclina, rola: m.rola, giro: m.giro, vy: m.vy } }
    else {
      // solto, olha para quem chega perto, sem pressa
      const quer = d < b.raio + 11 ? atan2(eu.x - p.x, eu.z - p.z) : r.angulo + sin(tempo * .13 + i * 2) * .3, q = atan2(sin(quer - r.angulo), cos(quer - r.angulo)); const gi = abs(q) > .5 || abs(r.giro) > .06 ? max(-.55, min(.55, q * .8)) : 0; r.giro += (gi - r.giro) * (1 - exp(-passo * 3)); r.angulo += r.giro * passo
      const mar = b.meio === 'mar'; e = { estado: mar ? 'nada' : abs(r.giro) > .08 ? 'anda' : 'parado', velocidade: mar ? 1.2 : abs(r.giro) > .08 ? min(b.anda * .5, abs(r.giro) * c.caixa.z * .4) : 0, giro: r.giro }
    }
    // no mar, o dorso fica à tona e a barriga nunca entra na areia
    let y = p.y; if (b.meio === 'mar') { y -= max(0, min(c.bancoFixo.y * .86 - .1, p.y - piso(p.x, p.z) - .25)); y += .09 * sin(tempo * 1.1 + i) }
    if (!meu && b.meio !== 'mar') { const k = max(.6, c.caixa.z * .2), sx = sin(r.angulo) * k, sz = cos(r.angulo) * k; e.inclina = Math.atan((piso(p.x + sx, p.z + sz) - piso(p.x - sx, p.z - sz)) / (2 * k)) }
    g.position.set(p.x, y, p.z); g.rotation.y = r.angulo; e.corre = b.corre; e.anda = b.anda; if (b.meio !== 'mar' && d < 32) e.chao = piso
    c.atualizar(passo, e)
  })
  if (arco.userData.mao) { arco.visible = centauro.grupo.visible; arco.userData.mao.getWorldPosition(arco.position); arco.quaternion.setFromAxisAngle(u.set(0, 1, 0), centauro.grupo.rotation.y) }
}

function quadro(dt, desenhar = true) {
  if (comando(dt, jogo, passeio, paineis.aberto)) return
  dt = min(dt, .05); passeio.tempo(dt); conforto(); document.body.classList.toggle('com-ecra', paineis.aberto); document.body.classList.toggle('calmo', !!pref.calmo)
  if (passeio.tela && paineis.aberto) paineis.fechar(); $('hud').hidden = seta.hidden = !!passeio.tela; if (passeio.tela) dica.hidden = oferta.hidden = true
  congelado = !!passeio.tela && triangulos > 0; if (congelado) { sons.congelar(passeio.som, passeio.tela === 'lago'); passeio.som = ''; return }
  tempo += dt; let e = entradas.ler(); if (paineis.aberto) e = { x: 0, z: 0 }
  Object.assign(e, { subir: e.segurarSalto, descer: e.deslizar, dom: e.acenar, chamar, petisco: petisco ?? undefined }); chamar = false; petisco = null
  cavaleiro.guardar(); antesProvas = new Set(jogo.provas); jogo.passo(dt, e, vista.az); passeio.observar(dt); if (passeio.festa) { passeio.festa = false; sorrir() }
  const m = jogo.montada, p = jogo.mov.pos, eventos = [...jogo.eventos]
  if (m !== montado) { montado = m; domAntes = 0; cavaleiro.vestir(m?.bicho, m && criaturas.get(m.bicho.id)); if (!m) { heroi.modelo.quaternion.identity(); antes.angulo = mov.angulo } }
  bichos(dt); const c = m && criaturas.get(m.bicho.id)
  for (const x of eventos) {
    vozes?.evento(x); const b = porId.get(x.id)
    if (x.tipo === 'petisco') ef.estouro(v.set(x.x, piso(x.x, x.z) + .6, x.z), 14, '#ffd070', 1.8, .12)
    if (x.tipo === 'amigo') { const q = criaturas.get(x.id); mostra(b.nome); for (let i = 0; i < 26; i++) ef.grao(u.copy(q.grupo.position).add(v.set((Math.random() - .5) * b.raio * 2, q.bancoFixo.y * (.6 + Math.random() * .6), (Math.random() - .5) * b.raio * 2)), { x: 0, y: 1.2, z: 0 }, '#ff9a8a', 1.6, .2, -.2); sorrir(); fazer('festejar'); errado = null }
    if (x.tipo === 'pista') { mostra(x.texto, 2.2); if (jogo.perto && x.texto.includes('ninho')) errado = jogo.perto.id }
    if (x.tipo === 'prova') { const o = vale.provas[x.id]; ef.estouro(o.position.clone().add(new T.Vector3(0, 1.4, 0)), 70, '#ffc85a', 4.5, .22); mostra({ pedra: 'A pedra abriu!', tronco: 'O caminho está livre!', fenda: 'Que salto!', alvo: 'No alvo!', pira: 'Fogo aceso!', coral: 'O coral ouviu!' }[x.id]); sorrir(); if (!pref.calmo) vista.tremer(.7) }
    if (x.tipo === 'fim') mostra('O vale é seu!', 5)
    if (x.tipo === 'chamar') { const r = morador.get(x.id); r.angulo = atan2(p.x - x.x, p.z - x.z); ef.estouro(u.set(x.x, piso(x.x, x.z) + 1, x.z).clone(), 24, '#bfe8ff', 2.4, .3) }
  }
  jogo.eventos.length = 0

  // ---- corpo do menino, a pé ou montado
  const mexe = e.x || e.z, noChao = m ? true : mov.noChao, aterrou = !m && mov.noChao && !antes.chao ? max(0, -antes.vy) : 0
  if (m || mexe || !noChao) { gesto = null; quieto = 0 } else if (aterrou > 1.5) fazer('aterrar'); else if (!gesto && (quieto += dt) > 9) fazer(Math.random() < .6 ? 'olhar' : 'espreguicar')
  if (gesto && (resta -= dt) <= 0) gesto = null
  const nome = m ? 'parado' : gesto ?? mov.estado, ritmo = VISUAL[IDADE].passo[nome]; let giro = mov.angulo - antes.angulo; giro = dt ? atan2(sin(giro), cos(giro)) / dt : 0
  heroi.estado(nome, nome === 'saltar' && mov.saltos !== antes.saltos); if (!m) { heroi.modelo.position.set(p.x, p.y, p.z); heroi.modelo.rotation.set(0, mov.angulo, 0, 'YXZ') }
  const mole = heroi.atualizar(dt, ritmo && !gesto && !m ? min(1.7, max(.55, mov.velocidade / ritmo)) : 1, gesto ? cam : null, m ? { velocidade: min(4, m.velocidade * .4), giro: m.giro, noChao: true, vy: 0, fracaoSalto: 0, acelera: 0, derrapa: 0, aterrou: 0 } : { velocidade: mov.velocidade, giro, noChao, vy: mov.vy, fracaoSalto: mov.fracaoSalto, acelera: mov.acelera, derrapa: mov.derrapa, aterrou })
  if (m) cavaleiro.sentar(dt, m, pref.calmo); else { const l = 1 - mole.achata * .5; heroi.modelo.rotation.set(mole.inclinaX, mov.angulo, mole.inclinaZ, 'YXZ'); heroi.modelo.scale.set(l, 1 + mole.achata, l) }
  antes = { chao: mov.noChao, vy: mov.vy, saltos: mov.saltos, angulo: mov.angulo }

  // ---- dons, pó das patas, salpicos e bolhas
  if (m) {
    if (m.tempoDom > domAntes) mostrarDom(m, c); domAntes = m.tempoDom
    if (m.bicho.dom === 'fogo' && m.tempoDom > .05) { u.set(sin(m.angulo) * cos(m.inclina), sin(m.inclina) - .06, cos(m.angulo) * cos(m.inclina)); ef.fogo(frente(c).addScaledVector(u, .5), u) }
    if ((passoPo += dt * m.velocidade) > 1.6) { passoPo = 0
      if (m.noChao && m.velocidade > m.bicho.anda * 1.1) for (let i = 0; i < 3; i++) ef.grao(u.set(p.x - sin(m.angulo) * m.bicho.raio + (Math.random() - .5) * m.bicho.raio, p.y + .15, p.z - cos(m.angulo) * m.bicho.raio + (Math.random() - .5) * m.bicho.raio), { x: 0, y: .7, z: 0 }, '#b89a70', .9, .45, .2, .35)
      if (m.mar && p.y > -.5) for (let i = 0; i < 5; i++) ef.grao(u.set(p.x + (Math.random() - .5) * m.bicho.raio * 2, .1, p.z + (Math.random() - .5) * m.bicho.raio * 2), { x: 0, y: 1.6 + Math.random(), z: 0 }, '#dff8ff', .6, .18, 6, .8)
    }
    if (m.mar && p.y < -1 && (bolha += dt) > .12) { bolha = 0; ef.grao(u.copy(heroi.modelo.position).add(v.set((Math.random() - .5) * .3, 1.1, (Math.random() - .5) * .3)), { x: 0, y: 1.2, z: 0 }, '#c8f6ff', 1.6, .08, -.4) }
  }
  ef.atualizar(dt)

  // ---- painéis
  const o = jogo.objetivo, livre = !paineis.aberto, perto = jogo.perto; seta.hidden = !livre || o.id === 'fim' || !!passeio.tela; agulha.style.rotate = (atan2(o.x - p.x, p.z - o.z) + vista.az) + 'rad'; if (rumo.textContent !== o.texto) rumo.textContent = o.texto
  const oferece = livre && !m && perto && !jogo.amigos.has(perto.id); oferta.hidden = !oferece || !!passeio.tela
  if (oferece) botoes.forEach((b, i) => { const n = jogo.petiscos[TIPOS[i]]; b.disabled = !n; b.lastChild.textContent = n })
  const T_ = !livre ? '' : m ? (m.mar ? '<kbd>Espaço</kbd> subir <kbd>C</kbd> mergulhar <kbd>E</kbd> dom <kbd>F</kbd> descer' : m.voando ? '<kbd>Espaço</kbd> subir <kbd>C</kbd> mergulho no ar <kbd>Shift</kbd> embalar <kbd>E</kbd> dom' : `${m.bicho.meio === 'ar' ? '<kbd>Espaço</kbd> voar' : m.bicho.pula ? '<kbd>Espaço</kbd> saltar' : ''} <kbd>Shift</kbd> correr <kbd>E</kbd> dom <kbd>F</kbd> descer`) : oferece ? '' : perto ? '<kbd>F</kbd> Montar' : jogo.ultimo ? `<kbd>Q</kbd> Chamar ${porId.get(jogo.ultimo).nome}` : ''
  if (caixaDica !== T_) { caixaDica = T_; dica.innerHTML = T_ } dica.hidden = !T_ || !!passeio.tela
  if (errado && perto?.id === errado && oferece) { const q = criaturas.get(errado), s = vista.noEcra(v.copy(q.grupo.position).setY(q.grupo.position.y + q.bancoFixo.y + 1.2)); s ? paineis.balao(perto.gosta, s[0], s[1]) : paineis.balao(null) } else paineis.balao(null)
  paineis.dom(m ? m.bicho.dom : null, m ? !m.tempoDom : false); if (nomeAte && tempo > nomeAte) { nomeAte = 0; nomeEl.classList.remove('v') }

  // ---- câmera, luz e água
  const alto = c ? min(7.5, c.bancoFixo.y * (m.mar ? 0 : 1) + .75) : 1.15, comprido = c ? 4.4 + .62 * max(c.caixa.z * .62, c.caixa.y * .9) + (m.voando ? 1.6 : 0) : 4.9
  vista.atualizar(dt, p, { angulo: m ? m.angulo : mov.angulo, velocidade: m ? m.velocidade : mov.velocidade, corre: m ? m.bicho.corre : 4.2, rola: m ? m.rola : 0, vy: m ? m.vy : 0, altura: alto, longe: comprido, voa: !!m?.voando, mar: !!m?.mar, calmo: pref.calmo }, e)
  sons.atualizar(jogo, dt); if (passeio.som) { sons.tocar(passeio.som); passeio.som = '' }
  naAgua = cam.position.y < 0 && distanciaLago(cam.position.x, cam.position.z) < 0
  uni.t.value = pref.calmo ? tempo * .5 : tempo; uni.eu.value.copy(heroi.modelo.position); ceu.t.value = tempo; luz.atualizar(tempo, alvoLuz.set(p.x, max(p.y, piso(p.x, p.z)), p.z), cam)
  vale.atualizar(dt, tempo, jogo, cam, naAgua); luz.ceu.visible = !naAgua; cena.background = naAgua ? FUNDO : null
  cena.fog.color.copy(naAgua ? FUNDO : AR); cena.fog.density = naAgua ? .034 : .0042; imagem.fim.tinta.value.lerp(naAgua ? tinta.set(.62, 1.08, 1.2) : tinta.set(1, 1, 1), 1 - exp(-dt * 5)); imagem.fim.forca.value = pref.calmo ? 0 : .5 * pref.desfoque / 100
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, vista.dist); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
diz('Pronto', 100); quadro(1 / 60); await renderer.compileAsync(cena, cam); quadro(1 / 60)
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()
let ant = performance.now(), media = 14, conta90 = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta90 > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta90 = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta90 = 0; medir() } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, paineis, vista, cam, cena, renderer, luz, imagem, vale, heroi, criaturas, ef, T, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }
