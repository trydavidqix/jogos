// Painel do mar: ferramentas, tensão da linha, sonda do gancho, peixe apanhado e álbum.
import { PEIXES, TESOUROS, MODOS, ZONAS } from './plano.js'
const S = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const ICONES = {
  vara: S('<path d="M8 42C16 26 26 14 41 6"/><path d="M41 6v21" stroke-width="2"/><circle cx="41" cy="31" r="4.5" fill="#e0402e"/><circle cx="15" cy="32" r="4" fill="#3f86b8"/>'),
  rede: S('<path d="M7 14c10-8 24-8 34 0-2 14-8 24-17 28C15 38 9 28 7 14Z" fill="#fff4d6"/><path d="M8 20h32M12 29h24M17 37h14M16 10c0 12 3 24 8 32M32 10c0 12-3 24-8 32" stroke-width="2"/>'),
  corso: S('<path d="M5 26h20l-3 8H9Z" fill="#1c9a92"/><path d="M14 26V8l9 13h-9" fill="#fff4d6"/><path d="M24 24c8 0 9 9 19 9" stroke-width="2"/><path d="M34 37c3-4 7-4 10 0-3 4-7 4-10 0Z" fill="#f2a03a"/>'),
  gancho: S('<path d="M24 5v20"/><circle cx="24" cy="6" r="3" fill="#f0c04a"/><path d="M24 25c0 0 0 0 0 5M12 27c0 18 24 18 24 0M12 27l-3 5M12 27l5 4M36 27l3 5M36 27l-5 4"/>'),
  sol: S('<circle cx="24" cy="24" r="9" fill="#f2b53a"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M11 11l3 3M34 34l3 3M37 11l-3 3M14 34l-3 3"/>'),
  lua: S('<path d="M33 31A16 16 0 0 1 18 9a16 16 0 1 0 22 20 14 14 0 0 1-7 2Z" fill="#b98be0"/>'),
}
const LUGAR = { porto: 'Perto do porto', arco: 'Junto ao arco', jardim: 'Ilha verde', agulhas: 'Entre as agulhas', largo: 'Mar alto' }
const no = (t, c, h = '') => { const e = document.createElement(t); e.className = c; e.innerHTML = h; return e }

export function criarPaineis(raiz, { trocar, esperar, aoFechar }) {
  const barra = no('div', 'ferramentas'), luta = no('div', 'luta', '<i class="puxa e">◀</i><div class="trilho"><b></b><em></em></div><i class="puxa d">▶</i>'), sonda = no('div', 'sonda', '<span></span><b></b><i></i>'), alb = no('aside', 'album'); luta.hidden = sonda.hidden = alb.hidden = true; barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Ferramentas de pesca'); alb.setAttribute('role', 'dialog'); alb.setAttribute('aria-label', 'Álbum do mar')
  const bts = MODOS.map((m, i) => { const b = no('button', '', `${ICONES[m.id]}<span>${m.nome}</span><small>${i + 1}</small>`); b.type = 'button'; b.setAttribute('aria-label', m.nome); b.onclick = () => trocar(m.id); barra.append(b); return b }), hora = no('button', 'hora'); hora.type = 'button'; hora.onclick = esperar; barra.append(hora); raiz.append(barra, luta, sonda, alb)
  let aberto = false, eraTarde = null, fotos = {}; const [bar, fim] = luta.querySelectorAll('b,em'), [esq, dir] = luta.querySelectorAll('.puxa'), [zona, gan, certo] = sonda.children
  const fechar = () => { aberto = false; alb.hidden = true }
  return {
    get aberto() { return aberto }, fechar, fotos(f) { fotos = f },
    album(j) {
      const n = Object.keys(j.album).length; alb.innerHTML = `<header><h2>Álbum do mar</h2><b>${n + j.tesouros.size} / ${PEIXES.length + TESOUROS.length}</b><button type="button" aria-label="Fechar">✕</button></header><div class="fichas">${PEIXES.map((p) => { const a = j.album[p.id]; return `<div class="${a ? 'tem' : ''}"><img src="${fotos[p.id] ?? ''}" alt="">${a ? `<strong>${p.nome}</strong><span>${a.maior} cm</span>` : `<strong>?</strong><span>${LUGAR[p.zona]}</span><span class="com">${ICONES[p.modo]}${p.hora ? ICONES[p.hora === 'dia' ? 'sol' : 'lua'] : ''}</span>`}</div>` }).join('')}${TESOUROS.map((t) => { const a = j.tesouros.has(t.id); return `<div class="${a ? 'tem' : ''}"><img src="${fotos[t.id] ?? ''}" alt=""><strong>${a ? t.nome : '?'}</strong>${a ? '' : `<span>No fundo</span><span class="com">${ICONES.gancho}</span>`}</div>` }).join('')}</div>`; alb.querySelector('button').onclick = () => { fechar(); aoFechar() }; aberto = true; alb.hidden = false; alb.querySelector('button').focus({ preventScroll: true })
    },
    atualizar(j) {
      const f = j.pesca; bts.forEach((b, i) => { const s = MODOS[i].id === f.modo; if (b.classList.contains('sim') !== s) { b.classList.toggle('sim', s); b.setAttribute('aria-pressed', s) } b.disabled = f.prende && !s }); if (eraTarde !== j.querTarde) { eraTarde = j.querTarde; hora.innerHTML = `${ICONES[eraTarde ? 'sol' : 'lua']}<span>Esperar</span><small>Q</small>`; hora.setAttribute('aria-label', eraTarde ? 'Esperar o dia' : 'Esperar a tarde') }
      const l = f.fase === 'luta', r = f.fase === 'puxarede'; luta.hidden = !(l || r); if (l || r) { const t = l ? min1(f.tensao) : .45; bar.style.width = t * 100 + '%'; bar.className = l && t > .84 ? 'mau' : t > .68 ? 'quase' : ''; fim.style.width = (l ? 1 - Math.max(0, Math.min(1, (f.longe - 1.9) / Math.max(1, f.inicio - 1.9))) : f.puxada) * 100 + '%'; esq.classList.toggle('v', l && f.puxa > 0); dir.classList.toggle('v', l && f.puxa < 0); luta.classList.toggle('bem', !!f.certo && l) }
      sonda.hidden = f.fase !== 'gancho'; if (!sonda.hidden) { zona.style.top = (f.meta - f.larga) * 100 + '%'; zona.style.height = f.larga * 200 + '%'; gan.style.top = f.fundo * 100 + '%'; certo.style.height = f.certo * 100 + '%'; sonda.classList.toggle('bem', f.dentro) }
    },
  }
}
const min1 = (x) => Math.min(1, x)
