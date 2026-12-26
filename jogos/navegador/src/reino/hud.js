// Botões do Reino: recursos, terras com as suas adivinhas, obras, ajudantes, melhorias e o Grande Farol.
import { TERRAS, RECURSOS, OFICIOS, MELHORIAS, ETAPAS, TEXTOS, PEDIDOS } from './regras.js'
import './hud.css'
export const NOMES = { madeira: 'Madeira', pedra: 'Pedra', fruta: 'Fruta', peixe: 'Peixe', trigo: 'Trigo', brasa: 'Brasa', cristal: 'Cristal' }
export const OFICIO = { lenhador: 'Lenhador', pedreiro: 'Pedreiro', agricultor: 'Agricultor', pescador: 'Pescador' }
export const FERRAMENTAS = { mao: 'Mão', cabana: 'Cabana', armazem: 'Armazém', poco: 'Poço', fogueira: 'Fogueira', caminho: 'Caminho', tirar: 'Tirar' }
const T = (s) => `<svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`
const I = { noite: T('<path d="M19 14.5A8 8 0 0 1 9.500 5 8 8 0 1 0 19 14.500Z"/>'), fechar: T('<path d="m5 5 14 14M19 5 5 19"/>'), tirar: T('<path d="m5 5 14 14M19 5 5 19"/>'), mao: T('<path d="M8 12V6a1.500 1.500 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8c0 4-2.500 7-6 7-3 0-4.500-1.500-6-4l-2-3.500c-.8-1.500 1-2.500 2-1.500Z"/>'), arvore: T('<path d="M12 21v-6M5 9h5v5H5zM14 9h5v5h-5zM9.500 2h5v5h-5zM12 7v3M7.500 14v2h9v-2"/>'), farol: T('<path d="M9 21 10 9h4l1 12ZM9 9h6V6l-3-3-3 3ZM4 6h2M18 6h2"/>') }

export function criarHud(raiz, jogo, a) {
  raiz.innerHTML = `<div class="r-bens" role="group" aria-label="Recursos">${RECURSOS.map((r) => `<div data-r="${r}" title="${NOMES[r]}"><img alt="${NOMES[r]}"><b>0</b></div>`).join('')}</div>
    <div class="i-topo"><button data-a="noite" title="Dia e noite • N" aria-pressed="false">${I.noite}</button><button data-a="melhorias" title="Melhorias • M">${I.arvore}<b></b></button><button data-a="farol" class="i-forte" title="O Grande Farol • G">${I.farol}<span></span></button></div>
    <div class="r-meta" aria-live="polite"><small>Agora</small><span></span></div><div class="r-terras" role="group" aria-label="Terras"></div>
    <section class="r-carta" hidden></section><section class="r-arvore" hidden></section>
    <div class="i-caixa" role="group" aria-label="Construir">${Object.keys(FERRAMENTAS).map((f, i) => `<button data-f="${f}" title="${FERRAMENTAS[f]} • ${i + 1}"><i>${I[f] ?? ''}</i><span>${FERRAMENTAS[f]}</span><em class="r-custo"></em></button>`).join('')}</div>
    <div class="i-nota" aria-live="polite"></div>`
  const $ = (s) => raiz.querySelector(s), carta = $('.r-carta'), arvore = $('.r-arvore'), nota = $('.i-nota'), meta = $('.r-meta span')
  let aberto = null, escolhidos = [], frase = '', fotos = {}, resta = 0, antes = '', relogio = 0, versao = ''
  const vistos = {}, img = (r) => `<img alt="${NOMES[r]}" src="${fotos[r] ?? ''}">`, R = () => jogo.reino, cor = (t) => a.corDe(t)
  const porque = (m) => TEXTOS.motivos[m] ?? m, cab = (t) => `<header><h2>${t}</h2><button data-a="fechar" aria-label="Fechar">${I.fechar}</button></header>`
  const custo = (c) => Object.entries(c ?? {}).filter(([, n]) => n).map(([r, n]) => `<span class="${R().tem[r] >= n ? '' : 'falta'}">${img(r)}${n}</span>`).join('')

  function cartaTerra(t) {
    const x = TEXTOS.terras[t]
    if (!R().abertas.has(t)) {
      const p = PEDIDOS[t]
      return `${cab(x.nome)}<blockquote>“${x.adivinha}”</blockquote><p>Escolha <b>${p.tipos} coisas</b>. Vai levar ${p.cada} de cada. Se errar, nada se gasta.</p>
        <div class="r-escolhas">${RECURSOS.map((r) => `<button data-e="${r}" aria-pressed="${escolhidos.includes(r)}" title="${NOMES[r]}">${img(r)}<small>${R().tem[r]}/${p.cada}</small></button>`).join('')}</div>
        ${frase ? `<p class="dica">${frase}</p>` : ''}<footer><button class="forte" data-a="oferecer">Oferecer</button></footer>`
    }
    const l = jogo.dela(t), n = l.filter((f) => f.acordada).length
    if (!l.length) return `${cab(x.nome)}<p>A terra onde tudo começou. A madeira e a pedra daqui voltam sempre.</p>`
    return `${cab(x.nome)}<blockquote>“${x.segredo}”</blockquote><p><b>${n} de ${l.length}</b> fontes acordadas.</p>${frase ? `<p class="dica">${frase}</p>` : ''}<footer>${n < l.length ? '<button data-a="dica">Uma dica</button>' : ''}</footer>`
  }
  function cartaCabana(c) {
    const o = R().construcoes.find((x) => x.c === c && x.tipo === 'cabana'); if (!o) return ''
    const m = R().ajudantes.filter((x) => x.casa === o.id).find((x) => x.motivo)?.motivo
    return `${cab(OFICIO[o.oficio])}<p>${m ? porque(m) : 'Está trabalhando.'}</p>
      <div class="r-escolhas">${Object.keys(OFICIOS).map((k) => `<button data-o="${k}" aria-pressed="${o.oficio === k}"><img alt="" src="${fotos[k] ?? ''}"><small>${OFICIO[k]}</small></button>`).join('')}</div><p>Busca: ${OFICIOS[o.oficio].map((r) => NOMES[r].toLowerCase()).join(', ')}. Trocar é grátis.</p>`
  }
  function cartaFarol() {
    const k = R().farol, e = ETAPAS[k]; if (!e) return `<div class="r-obra">${cab('O Grande Farol')}<p>A luz dele chega às oito ilhas. O reino é seu!</p></div>`
    const p = R().pode({ tipo: 'etapa' })
    return `<div class="r-obra">${cab('O Grande Farol')}<p>Etapa ${k + 1} de 6</p><ul>${Object.entries(e).map(([r, n]) => `<li class="${R().tem[r] >= n ? 'sim' : ''}">${img(r)}<span>${NOMES[r]}</span><b>${Math.min(n, R().tem[r])}/${n}</b></li>`).join('')}</ul>${p.ok || !p.motivo ? '' : `<p class="dica">${porque(p.motivo)}</p>`}<button data-a="etapa" ${p.ok ? '' : 'disabled'}>Erguer</button></div>`
  }
  function pintarCarta() {
    const h = !aberto ? '' : aberto.terra ? cartaTerra(aberto.terra) : aberto.farol ? cartaFarol() : cartaCabana(aberto.c); if (!h) aberto = null; carta.hidden = !h; if (h === antes) return
    // o botão com o teclado em cima continua escolhido depois de redesenhar
    const f = carta.contains(document.activeElement) ? document.activeElement.dataset : null, s = f && Object.entries(f).map(([k, v]) => `[data-${k}="${v}"]`).join(''); carta.innerHTML = h; antes = h; if (s) carta.querySelector(s)?.focus()
  }
  function pintarArvore() {
    arvore.innerHTML = `${cab('Melhorias')}<p>De cada par, só uma fica ligada. Depois de pagar, pode trocar quando quiser.</p><div>${TERRAS.map((t) => {
      const ab = R().abertas.has(t), paga = R().pagas.has(t)
      return `<div class="r-par ${ab ? '' : 'fechada'}" style="--c:${cor(t)}"><h3>${TEXTOS.terras[t].nome}${paga || !ab ? '' : `<span class="r-custo">${custo(R().custo({ tipo: 'melhorar', id: MELHORIAS[t][0] }))}</span>`}</h3>${ab ? MELHORIAS[t].map((id) => `<button data-m="${id}" aria-pressed="${R().ligadas[t] === id}"><b>${TEXTOS.melhorias[id].nome}</b><small>${TEXTOS.melhorias[id].efeito}</small></button>`).join('') : '<p>Abra esta terra primeiro.</p>'}</div>` }).join('')}</div>`
  }
  function pintar() {
    const r = R()
    for (const b of raiz.querySelectorAll('[data-f]')) { const f = b.dataset.f; b.setAttribute('aria-pressed', f === jogo.ferramenta); if (f === 'mao' || f === 'tirar') continue; const h = custo(r.custo({ tipo: 'por', qual: f, oficio: jogo.oficio })), e = b.querySelector('em'); if (e.dataset.h !== h) { e.innerHTML = h; e.dataset.h = h } }
    const g = $('.r-terras'), h = TERRAS.map((t) => { const ab = r.abertas.has(t), l = jogo.dela(t), n = l.filter((f) => f.acordada).length; return `<button data-t="${t}" class="${ab ? '' : 'fechada'}" style="--c:${cor(t)}" aria-pressed="${aberto?.terra === t}"><i>${ab ? '✓' : '?'}</i><span>${TEXTOS.terras[t].nome}<small>${!ab ? 'Adivinha' : l.length ? `${n}/${l.length} acordadas` : 'Sua casa'}</small></span></button>` }).join(''); if (g.dataset.h !== h) { g.innerHTML = h; g.dataset.h = h }
    $('[data-a=melhorias] b').textContent = `${r.pagas.size}/6`; $('[data-a=farol] span').textContent = `Farol ${r.farol}/6`; pintarCarta(); if (!arvore.hidden) pintarArvore()
  }
  function bens() {
    const r = R(); for (const d of raiz.querySelectorAll('[data-r]')) { const k = d.dataset.r, n = r.tem[k], v = n + '/' + r.limite; if (vistos[k] === v) continue; if (parseInt(vistos[k]) < n) { d.classList.add('sobe'); setTimeout(() => d.classList.remove('sobe'), 350) } vistos[k] = v; d.querySelector('b').textContent = n; d.classList.toggle('cheio', n >= r.limite); d.title = `${NOMES[k]}: ${n} de ${r.limite}` }
  }
  function oferecer() {
    const t = aberto.terra, p = PEDIDOS[t], f = p.tipos - escolhidos.length; if (f > 0) { frase = f > 1 ? `Faltam escolher ${f}.` : 'Falta escolher uma.'; return pintar() }
    const r = a.fazer({ tipo: 'abrir', terra: t, recursos: [...escolhidos] }, true); if (r.ok) { h.fechar(); a.ver(t) } else { frase = r.motivo === 'acesso' ? 'Acertou! Mas suas obras tapam a passagem. Segure uma delas e arraste para outro lugar.' : r.certos == null ? porque(r.motivo) : r.certos ? `${r.certos} de ${p.tipos} combina${r.certos > 1 ? 'm' : ''}. O que mais serve?` : 'Nenhuma combina ainda. Leia de novo, com calma.'; pintar() }
  }
  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset
    if (d.f) a.ferramenta(d.f); else if (d.t) h.abrir({ terra: d.t }, true); else if (d.m) { a.fazer({ tipo: 'melhorar', id: d.m }); pintar() }
    else if (d.e) { escolhidos = escolhidos.includes(d.e) ? escolhidos.filter((x) => x !== d.e) : [...escolhidos, d.e].slice(-PEDIDOS[aberto.terra].tipos); frase = ''; a.som(); pintar() }
    else if (d.o) { a.fazer({ tipo: 'oficio', c: aberto.c, oficio: d.o }); jogo.oficio = d.o; pintar() }
    else if (d.a === 'fechar') h.fechar(); else if (d.a === 'melhorias') h.melhorias(); else if (d.a === 'farol') h.abrir({ farol: true }, true)
    else if (d.a === 'etapa') { a.fazer({ tipo: 'etapa' }); pintar() } else if (d.a === 'dica') { frase = R().dica(aberto.terra).texto; a.som(); pintar() } else if (d.a === 'oferecer') oferecer(); else a[d.a]?.()
    if (document.activeElement === b && !carta.contains(b)) b.blur()
  })
  const h = {
    pintar, get aberto() { return !arvore.hidden || !!aberto },
    abrir(q, toca) { arvore.hidden = true; aberto = JSON.stringify(q) === JSON.stringify(aberto) ? null : q; escolhidos = []; frase = ''; if (toca) a.som(); if (toca && aberto?.terra) a.ver(q.terra); pintar() },
    melhorias() { arvore.hidden = !arvore.hidden; aberto = null; a.som(); pintar() },
    fechar() { const f = !arvore.hidden || aberto; arvore.hidden = true; aberto = null; escolhidos = []; frase = ''; pintar(); return !!f },
    fotos(f) { fotos = f; for (const d of raiz.querySelectorAll('[data-r] img')) d.src = f[d.parentElement.dataset.r] ?? ''; for (const b of raiz.querySelectorAll('[data-f]')) if (f[b.dataset.f]) b.querySelector('i').innerHTML = `<img alt="" src="${f[b.dataset.f]}">`; antes = ''; pintar() },
    nota(t, s = 2.8) { if (!t) return; nota.textContent = porque(t); nota.classList.add('ve'); resta = s }, noite(n) { $('[data-a=noite]').setAttribute('aria-pressed', n) },
    atualizar(dt) {
      bens(); if ((relogio -= dt) <= 0) {
        relogio = .25; const o = R().objetivo().texto; if (meta.textContent !== o) meta.textContent = o
        const v = [R().versao, ...RECURSOS.map((r) => R().tem[r]), R().fontes.filter((f) => f.acordada).length, aberto?.c != null && R().ajudantes.map((g) => g.motivo)].join(); if (v !== versao) { versao = v; pintar() }
      }
      if (resta > 0 && (resta -= dt) <= 0) nota.classList.remove('ve')
    },
  }
  return h
}
