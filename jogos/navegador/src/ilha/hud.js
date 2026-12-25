// Botões de A Minha Ilha: caixa de construir, vizinhos com os seus pedidos, adivinhas e conversa a pé.
import { COISAS, NOMES as PECAS, ADIVINHAS } from './regras.js'
import { NOMES } from './recados.js'
import { PALETA } from './casas.js'
import './hud.css'
export const ROTULOS = { terra: 'Terra', casa: 'Casa', pintar: 'Pintar', arvore: 'Árvore', palmeira: 'Palmeira', flores: 'Flores', horta: 'Horta', banco: 'Banco', lampiao: 'Lampião', banca: 'Banca', barco: 'Barco', fogueira: 'Fogueira', apagar: 'Tirar' }
const NOMECOR = ['Areia', 'Coral', 'Sol', 'Hortelã', 'Mar', 'Uva'], IDS = Object.keys(ADIVINHAS), T = (s) => `<svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`
const I = { desfazer: T('<path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3"/>'), refazer: T('<path d="m15 5 5 5-5 5M20 10H10a5 5 0 0 0 0 10h3"/>'), noite: T('<path d="M19 14.5A8 8 0 0 1 9.500 5 8 8 0 1 0 19 14.500Z"/>'), descer: T('<path d="M12 3v14M6 12l6 6 6-6M5 21h14"/>'), subir: T('<path d="M12 21V7M6 12l6-6 6 6M5 3h14"/>'), livro: T('<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1ZM12 6v14"/>'), apagar: T('<path d="m5 5 14 14M19 5 5 19"/>'), pintar: T('<path d="M4 20c0-4 2-5 4-5s3 3 1 4-3 1-5 1ZM10 14l9-10 1 1-9 10Z"/>') }

export function criarHud(raiz, jogo, a) {
  raiz.innerHTML = `<div class="i-topo"><button data-a="desfazer" title="Desfazer • Z">${I.desfazer}</button><button data-a="refazer" title="Refazer • Y">${I.refazer}</button><button data-a="noite" title="Dia e noite • N" aria-pressed="false">${I.noite}</button><button data-a="livro" title="Adivinhas • L">${I.livro}<b></b></button><button data-a="descer" class="i-forte">${I.descer}<span>Descer</span></button></div>
    <div class="i-viz" role="group" aria-label="Vizinhos"></div><section class="i-cartao" hidden></section><section class="i-livro" hidden></section>
    <div class="i-cores" role="group" aria-label="Cor">${PALETA.map((c, k) => `<button data-cor="${k}" style="--c:${c[0]};--t:${c[1]}" title="${NOMECOR[k]} • ${k + 1}" aria-label="${NOMECOR[k]}"></button>`).join('')}</div>
    <div class="i-caixa" role="group" aria-label="Construir">${['terra', 'casa', 'pintar', ...COISAS, 'apagar'].map((f) => `<button data-f="${f}"><i>${I[f] ?? ''}</i><span>${ROTULOS[f]}</span></button>`).join('')}</div>
    <div class="i-nota" aria-live="polite"></div><div class="i-fala" hidden aria-live="polite"></div><div class="i-recado" hidden></div><div class="i-dica" hidden></div>`
  const $ = (s) => raiz.querySelector(s), viz = $('.i-viz'), cartao = $('.i-cartao'), livro = $('.i-livro'), nota = $('.i-nota'), fala = $('.i-fala'), rec = $('.i-recado'), dica = $('.i-dica')
  let aberto = '', nivel = 0, frase = '', fotos = {}, resta = 0, falaResta = 0, antes = '', veVer = -1
  function pintarCartao() {
    const v = jogo.ilha.vizinhos.find((x) => x.id === aberto); cartao.hidden = !v || jogo.modo === 'pe'; if (cartao.hidden) return
    const html = `<header><img alt="" src="${fotos[v.id] ?? ''}"><div><h2>${NOMES[v.id]}</h2><p>${v.casa < 0 ? 'Muda-se quando uma casa tiver tudo isto' : 'Adora a casa nova!'}</p></div><button data-a="fechar" aria-label="Fechar">${I.apagar}</button></header>
      <ul>${v.pedidos.map((p) => `<li class="${p.certo ? 'sim' : ''}"><b>${p.certo ? '✓' : '?'}</b>${p.texto}</li>`).join('')}</ul>${frase ? `<p class="i-ajuda">${frase}</p>` : ''}
      <footer>${v.casa >= 0 ? '<button data-a="ver">Ver a casa</button>' : ''}${v.contente ? '' : `<button data-a="dica">${nivel > 2 ? 'Mostrar de novo' : 'Uma dica'}</button>`}</footer>`
    if (html !== antes) { cartao.innerHTML = html; antes = html }
  }
  function pintarLivro() { livro.innerHTML = `<header><h2>Adivinhas da ilha</h2><button data-a="fechar" aria-label="Fechar">${I.apagar}</button></header><p>Construa a forma certa e a peça nasce sozinha.</p><div>${IDS.map((id) => { const s = jogo.ilha.descobertas.has(id); return `<article class="${s ? 'sim' : ''}">${s ? `<img alt="" src="${fotos['peca-' + id] ?? ''}"><h3>${PECAS[id]}</h3>` : '<i>?</i>'}<p>${ADIVINHAS[id]}</p></article>` }).join('')}</div>` }
  function abrir(id) { livro.hidden = true; aberto = aberto === id ? '' : id; nivel = 0; frase = ''; pintar() }
  function pintar() {
    veVer = jogo.ilha.versao; const pe = jogo.modo === 'pe', l = jogo.ilha.vizinhos.filter((v) => v.chegou); raiz.classList.toggle('pe', pe)
    viz.innerHTML = l.map((v) => `<button data-v="${v.id}" class="${v.casa < 0 ? 'fora' : v.contente ? 'sim' : ''}" aria-pressed="${aberto === v.id}" title="${NOMES[v.id]}"><img alt="${NOMES[v.id]}" src="${fotos[v.id] ?? ''}"><b>${v.contente ? '♥' : v.pedidos.filter((p) => p.certo).length + '/' + v.pedidos.length}</b></button>`).join('')
    for (const b of raiz.querySelectorAll('[data-f]')) b.setAttribute('aria-pressed', b.dataset.f === jogo.ferramenta); for (const b of raiz.querySelectorAll('[data-cor]')) b.setAttribute('aria-pressed', +b.dataset.cor === jogo.cor)
    $('.i-cores').hidden = pe || !['casa', 'pintar'].includes(jogo.ferramenta); $('[data-a=desfazer]').disabled = !jogo.ilha.podeDesfazer; $('[data-a=refazer]').disabled = !jogo.ilha.podeRefazer; $('[data-a=livro] b').textContent = jogo.ilha.descobertas.size + '/12'
    const d = $('[data-a=descer]'); d.innerHTML = pe ? `${I.subir}<span>Construir • C</span>` : `${I.descer}<span>Descer • C</span>`; pintarCartao(); if (!livro.hidden) pintarLivro()
    const r = jogo.recados.atual; rec.hidden = !pe || !r; if (r) rec.innerHTML = `<img alt="" src="${fotos[r.de] ?? ''}"><p><b>Leve ${r.leva}</b>${r.pista}</p>`
  }
  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset
    if (d.f) { a.ferramenta(d.f) } else if (d.cor) a.cor(+d.cor); else if (d.v) { abrir(d.v); a.som() } else if (d.a === 'fechar') { livro.hidden = true; aberto = ''; pintar() } else if (d.a === 'livro') h.livro()
    else if (d.a === 'ver') { const v = jogo.ilha.vizinhos.find((x) => x.id === aberto); if (v) a.ver(v.casa) }
    else if (d.a === 'dica') { nivel = Math.min(3, nivel + 1); const r = jogo.ilha.dica(aberto, nivel); frase = r?.texto ?? ''; if (r?.celula >= 0) a.ver(r.celula, true); pintar() } else a[d.a]?.()
    b.blur()
  })
  const h = {
    pintar, abrir, get aberto() { return !livro.hidden },
    fotos(f) { fotos = f; for (const b of raiz.querySelectorAll('[data-f]')) if (f[b.dataset.f]) b.querySelector('i').innerHTML = `<img alt="" src="${f[b.dataset.f]}">`; pintar() },
    livro() { livro.hidden = !livro.hidden; aberto = ''; pintar(); a.som() }, fechar() { const f = !livro.hidden || aberto; livro.hidden = true; aberto = ''; pintar(); return !!f },
    nota(t, s = 2.4) { if (!t) return; nota.textContent = t; nota.classList.add('ve'); resta = s },
    fala(id, t) { fala.innerHTML = `<img alt="" src="${fotos[id] ?? ''}"><p><b>${NOMES[id]}</b>${t}</p>`; fala.hidden = false; falaResta = 7 },
    noite(n) { $('[data-a=noite]').setAttribute('aria-pressed', n) },
    atualizar(dt) {
      if (veVer !== jogo.ilha.versao) pintar(); if (resta > 0 && (resta -= dt) <= 0) nota.classList.remove('ve'); if (falaResta > 0 && ((falaResta -= dt) <= 0 || jogo.modo !== 'pe')) { fala.hidden = true; falaResta = 0 }
      const t = jogo.modo === 'pe' && jogo.perto ? 'Conversar' : ''; dica.hidden = !t; if (t && dica.dataset.t !== t) { dica.dataset.t = t; dica.innerHTML = `<kbd>F</kbd>${t}` }
    },
  }
  return h
}
