// Página para ouvir todos os sons do jogo, com a mesma mistura das fases, e dizer o que fica e o que muda.
import { audioDaPagina } from '../conforto/audio.js'
import { PARTES } from './catalogo.js'
import { SAVE, VOTOS, contar, essenciais, ficheiros, ler, resumo } from './votos.js'

const $ = (s, e = document) => e.querySelector(s), nav = $('#partes'), lista = $('#lista'), cheias = PARTES.filter((p) => p.sons.length), curtas = essenciais(cheias)
let partes = curtas, todos = partes.flatMap((p) => p.sons), seguida = false
const votos = ler(localStorage.getItem(SAVE)); let parte = partes[0], aqui = 0, audio, mix, saida, fundo = {}, tocando = null, avulso = null, fim = 0
const texto = (tag, t, classe) => { const e = document.createElement(tag); e.textContent = t; if (classe) e.className = classe; return e }

function abrirAudio() { parar(); audio?.desligar(); mix = saida = null; audio = audioDaPagina(null, (m, s) => { mix = m; saida = s.ctx; return { atualizar() {}, desligar() {} } }, [], parte.acoes ?? []) }
function parar() { seguida = false; calar() }
function calar() { fundo = {}; mix?.ajustar({}, true); try { avulso?.stop() } catch { /* já tinha acabado */ } avulso = null; tocando = null; clearTimeout(fim); marcar() }
function marcar() { const b = $('#seguida'); if (b) b.textContent = seguida ? '■ Parar' : '▶ Tocar em seguida'; lista.querySelectorAll('.som').forEach((e) => { const t = e.dataset.id === tocando; e.classList.toggle('toca', t); const b = $('.ouvir', e); b.textContent = t ? '■' : '▶'; b.setAttribute('aria-label', (t ? 'Parar ' : 'Ouvir ') + e.dataset.nome) }) }
function avisar(id, t) { const e = lista.querySelector(`[data-id="${CSS.escape(id)}"] p`); if (e) { e.textContent = t; e.classList.add('erro') } }

/** Toca a parte inteira a partir do som escolhido; quem ouve só marca o que não gosta. */
async function tocarSeguida() {
  if (seguida) return parar(); seguida = true
  while (seguida && aqui < parte.sons.length) {
    const s = parte.sons[aqui], p = parte; escolher(aqui); await ouvir(s); if (!seguida || p !== parte) return
    const ate = performance.now() + (s.fundo ? 5000 : 9000); while (seguida && tocando === s.id && performance.now() < ate) await new Promise((r) => setTimeout(r, 60))
    if (!seguida || p !== parte) return
    calar(); await new Promise((r) => setTimeout(r, 450)); if (!seguida || p !== parte) return; if (parte.sons[aqui] === s) { if (aqui + 1 >= parte.sons.length) break; escolher(aqui + 1) }
  }
  parar()
}
async function ouvir(s, novo = false) {
  const parar = tocando === s.id && s.fundo && !novo; calar(); if (parar || !mix) return
  tocando = s.id; marcar()
  if (novo) {
    try {
      const r = await fetch(s.novo.url); if (!r.ok) throw r.status
      const b = await saida.decodeAudioData(await r.arrayBuffer()); if (tocando !== s.id) return
      const f = saida.createBufferSource(), g = saida.createGain(); f.buffer = b; f.playbackRate.value = s.novo.velocidade ?? 1; f.loop = !!s.fundo; g.gain.value = s.novo.volume; f.connect(g).connect(saida.destination); f.start(); avulso = f; f.onended = () => { if (avulso === f) calar() }
    } catch { calar(); avisar(s.id, 'O som novo não abriu.') }
    return
  }
  const usados = await Promise.all(ficheiros(s).map((n) => mix.carregar(n))); if (tocando !== s.id) return
  if (usados.some((b) => !b)) { calar(); avisar(s.id, 'Este som não abriu.'); return }
  if (s.fundo) { fundo = s.fundo; mix.ajustar(fundo) } else { s.tocar(mix, { ctx: saida, nivel: () => 1 }); fim = setTimeout(calar, 1000 * Math.max(.6, ...usados.map((b) => b.duration))) }
}
setInterval(() => mix?.ajustar(fundo, true), 400) // fecha os ambientes que já baixaram

function gravar() { localStorage.setItem(SAVE, JSON.stringify(votos)); pintarPartes() }
function votar(s, v) { if (votos[s.id]?.voto === v) delete votos[s.id]; else votos[s.id] = { voto: v, nota: votos[s.id]?.nota ?? '' }; gravar(); pintarSom(s) }
function pintarPartes() {
  $('#conta').textContent = `${contar(todos, votos)} de ${todos.length} sons respondidos`
  nav.replaceChildren(...partes.map((p) => { const b = texto('button', p.nome); b.append(texto('small', `${contar(p.sons, votos)}/${p.sons.length}`)); b.setAttribute('aria-current', p === parte); b.onclick = () => { parte = p; aqui = 0; abrirAudio(); pintar() }; return b }))
}
function linha(s, i) {
  const e = texto('article', '', 'som' + (i === aqui ? ' aqui' : '')), v = votos[s.id]; e.dataset.id = s.id; e.dataset.nome = s.nome; e.onpointerdown = () => escolher(i, false)
  const o = texto('button', '▶', 'ouvir'); o.onclick = () => { seguida = false; ouvir(s) }
  const t = document.createElement('div'); t.append(texto('strong', s.nome), texto('p', s.quando))
  const q = texto('div', '', 'votos'); for (const k of ['bom', 'trocar', ...(s.novo ? ['novo'] : [])]) { const b = texto('button', VOTOS[k]); b.dataset.v = k; b.setAttribute('aria-pressed', v?.voto === k); b.onclick = () => votar(s, k); q.append(b) }
  e.append(o, t, q)
  if (s.novo) { const n = texto('div', '', 'novo'), b = texto('button', '▶ Som novo'); b.onclick = () => { seguida = false; ouvir(s, true) }; n.append(b, texto('span', s.novo.porque ?? '')); e.append(n) }
  if (v?.voto === 'trocar') { const n = document.createElement('input'); n.className = 'nota'; n.placeholder = 'Como devia ser? (opcional)'; n.maxLength = 200; n.value = v.nota; n.setAttribute('aria-label', 'Como devia ser ' + s.nome); n.oninput = () => { v.nota = n.value; gravar() }; e.append(n) }
  return e
}
function pintarSom(s) { const i = parte.sons.indexOf(s); lista.querySelectorAll('.som')[i]?.replaceWith(linha(s, i)); marcar() }
function pintar() { pintarPartes(); lista.replaceChildren(topo(), ...parte.sons.map(linha)); lista.scrollTop = 0; marcar() }
function topo() {
  const t = texto('div', '', 'topo'), a = texto('button', '', 'principal'), b = texto('button', 'O resto está bom'); a.id = 'seguida'; a.onclick = tocarSeguida
  b.onclick = () => { for (const s of parte.sons) votos[s.id] ??= { voto: 'bom', nota: '' }; gravar(); parte.sons.forEach(pintarSom) }
  t.append(texto('h2', parte.nome), a, b); return t
}
function escolher(i, rolar = true) { aqui = Math.max(0, Math.min(parte.sons.length - 1, i)); lista.querySelectorAll('.som').forEach((e, k) => { e.classList.toggle('aqui', k === aqui); if (rolar && k === aqui) e.scrollIntoView({ block: 'nearest' }) }) }

addEventListener('keydown', (e) => {
  if (e.target.matches('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return
  const s = parte.sons[aqui], a = { ArrowDown: () => escolher(aqui + 1), ArrowUp: () => escolher(aqui - 1), Space: () => { seguida = false; ouvir(s) }, Digit1: () => votar(s, 'bom'), Digit2: () => votar(s, 'trocar'), Digit3: () => s.novo && votar(s, 'novo'), KeyN: () => { if (s.novo) { seguida = false; ouvir(s, true) } }, KeyT: tocarSeguida }[e.code]
  if (a) { e.preventDefault(); if (e.code === 'Space') document.activeElement?.blur?.(); a() }
})
$('#copiar').onclick = async (e) => {
  const t = resumo(partes, votos), b = e.currentTarget
  try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Copiar resultado' }, 1800) } catch { const a = document.createElement('textarea'); a.value = t; a.readOnly = true; lista.prepend(a); a.select() }
}
$('#todos').onchange = (e) => { const id = parte.id; partes = e.target.checked ? cheias : curtas; todos = partes.flatMap((p) => p.sons); parte = partes.find((p) => p.id === id) ?? partes[0]; aqui = 0; abrirAudio(); pintar() }
abrirAudio(); pintar()
