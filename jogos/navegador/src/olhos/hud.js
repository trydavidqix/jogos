// O que se vê por cima da imagem: caminho, sentido, contas, bússola do sol e a roda da dança.
import { icone } from '../conforto/arte.js'
import { SOL_RUMO, PASSO } from './abelha.js'
import { giro, atan2, sin, cos } from './base.js'
const $ = (s) => document.querySelector(s)
const NOMES = { abelha: ['Ver como abelha', 'Dançar'], esquilo: ['Farejar', 'Cavar'], peixe: ['Sentir as ondas', 'Chamar'] }
export function criarHud(jogo, pref) {
  const { bicho } = jogo, seta = $('#seta'), agulha = seta.querySelector('svg'), texto = seta.querySelector('span'), conta = $('#conta'), bussola = $('#bussola'), sol = bussola.firstElementChild, roda = $('#roda'), barra = $('#barra'), sentido = $('#sentido'), veu = $('#veu')
  sentido.innerHTML = `<span data-k="v"><b>V</b>${NOMES[bicho][0]}</span><span data-k="f"><b>F</b><em style="font-style:normal"></em></span><span data-k="t"><b>A D</b>virar</span><span data-k="n"><b>W S</b>distância</span><span data-k="g"><svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true"><path d="M2 11Q17-6 32 11 17 28 2 11Z" fill="#fff" stroke="#45352a" stroke-width="2.5"/><circle cx="17" cy="11" r="6" fill="#2f74cf"/><circle cx="17" cy="11" r="3" fill="#111"/><path d="M1 11Q17-9 33 11Z" fill="#7fb7f2" stroke="#45352a" stroke-width="2.5"/></svg><em style="font-style:normal"></em></span>`
  const [bv, bf, bt, bn, bg] = sentido.children, palp = bg.querySelector('path:last-of-type'), diz = bg.querySelector('em'), rotulo = bf.querySelector('em'), quantas = bicho === 'abelha' ? 3 : 5; conta.innerHTML = '<i></i>'.repeat(quantas); conta.setAttribute('aria-hidden', 'true')
  const por = (el, t) => { if (el.textContent !== t) el.textContent = t }; let desenho = '', escuro = 0, acabou = 0; const fim = $('#fim')
  /** Roda da dança: o sol em cima; a seta mostra o ângulo e as bolinhas, a distância. */
  function pintar(k, n, minha) {
    const chave = [k, n, minha].join(); if (chave === desenho) return; desenho = chave
    const marcas = Array.from({ length: 8 }, (_, i) => { const a = i * PASSO; return `<path d="M${100 + sin(a) * 78} ${100 - cos(a) * 78}L${100 + sin(a) * 88} ${100 - cos(a) * 88}" stroke="#7a4a2c" stroke-width="4" stroke-linecap="round"/>` }).join('')
    const a = (k ?? 0) * PASSO, s = k == null ? '' : `<g transform="rotate(${a * 180 / Math.PI} 100 100)"><path d="M100 150V52" stroke="#d0632c" stroke-width="9" stroke-linecap="round"/><path d="M82 66 100 40l18 26Z" fill="#d0632c"/>${Array.from({ length: 3 }, (_, i) => `<circle cx="100" cy="${136 - i * 24}" r="8" fill="${i < n ? '#ffc03c' : '#f6e6c0'}" stroke="#7a4a2c" stroke-width="3"/>`).join('')}</g>`
    roda.innerHTML = `<circle cx="100" cy="100" r="94" fill="#f6e6c0" stroke="#7a4a2c" stroke-width="5"/>${marcas}<circle cx="100" cy="17" r="12" fill="#ffc03c" stroke="#7a4a2c" stroke-width="3"/>${s}`
  }
  return {
    escurecer() { escuro = 1 },
    atualizar(j, dt, passeio) {
      const o = j.objetivo, p = j.mov.pos, a = j.ritmo, guia = passeio.dica >= 2 || passeio.sinal, some = !!passeio.tela
      seta.hidden = some; por(texto, o.texto); const mostra = !o.segredo || guia; agulha.style.visibility = 'visible'; agulha.style.opacity = mostra && o.id !== 'fim' ? 1 : .18; if (mostra) agulha.style.rotate = -giro(atan2(o.x - p.x, o.z - p.z) - j.mov.rumo) + 'rad'
      bv.classList.toggle('sim', j.sentido > .5); bg.hidden = bicho !== 'esquilo' || j.lembrar; if (!bg.hidden) { const v = j.gaio.alerta; por(diz, v ? 'O gaio está de olho' : 'O gaio se distraiu'); palp.style.display = v ? 'none' : ''; bg.classList.toggle('sim', !v) } let f = '', b = 0
      if (bicho === 'abelha') {
        const ens = j.modo === 'ensinar'; if (ens) f = 'Dançar'; else if (j.feitos.has('achou') && !j.terminada && j.noPalco) f = 'Ensinar a dança'
        bv.hidden = ens; bt.hidden = bn.hidden = !ens; bussola.hidden = some || ens; const g = -giro(SOL_RUMO - j.mov.rumo); sol.style.left = 50 + Math.max(-50, Math.min(50, g / 1.1 * 50)) + '%'; sol.style.opacity = Math.abs(g) > 1.1 ? .45 : 1
        const d = j.dancando; if (ens) pintar(j.minha.k, j.minha.n, 1); else if (d && a?.desenho && (j.noPalco || j.lida && guia)) pintar(a.desenho > 1 || guia ? d.k : null, d.n, 0); roda.toggleAttribute('hidden', some || !(ens || d && a?.desenho && (j.noPalco || j.lida && guia)))
        ;[...conta.children].forEach((el, i) => { el.className = i < j.nectar ? 'sim' : '' }); conta.hidden = some || j.ronda > 2; b = j.flor >= 0 ? j.bebe / (a?.bebe ?? 1) : 0
      } else {
        bt.hidden = bn.hidden = true; conta.hidden = some
        if (bicho === 'esquilo') { f = j.monte >= 0 && j.mov.noChao ? (j.lembrar ? 'Cavar' : j.leva >= 0 ? 'Esconder' : 'Cavar a fingir') : ''; b = j.cava;[...conta.children].forEach((el, i) => { el.className = j.lembrar ? (i < j.achadas ? 'sim' : '') : i < j.guardadas ? 'sim' : i === j.guardadas && j.leva >= 0 ? 'meio' : '' }) } else {
          f = j.perto || o.id === 'amigos' && Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < 1.5 ? 'Chamar' : '';[...conta.children].forEach((el, i) => { el.className = i < j.cardume.length ? 'sim' : '' })
        }
      }
      bf.hidden = !f; por(rotulo, f); barra.hidden = !(b > .02); barra.firstElementChild.style.width = b * 100 + '%'; sentido.hidden = some
      acabou = j.terminada ? acabou + dt : 0; const abre = acabou > 4 && !some; if (abre && fim.hidden) document.exitPointerLock?.(); fim.hidden = !abre
      escuro = Math.max(0, escuro - dt * 1.3); veu.style.opacity = Math.min(1, escuro * 1.4)
    },
  }
}
export function escolher(el) {
  const c = (id, nome, frase, fig) => `<a href="?bicho=${id}"><svg viewBox="0 0 64 64" aria-hidden="true" stroke="#45352a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${fig}</svg>${nome}<small>${frase}</small></a>`
  el.hidden = false; el.innerHTML = `<h1>Olhos de bicho</h1><nav>${c('abelha', 'Abelha', 'A irmã dança um mapa', '<ellipse cx="22" cy="19" rx="10" ry="15" transform="rotate(-28 22 19)" fill="#d8ecf2"/><ellipse cx="40" cy="18" rx="10" ry="15" transform="rotate(20 40 18)" fill="#d8ecf2"/><ellipse cx="33" cy="40" rx="22" ry="15" fill="#f5b83a"/><path d="M27 26v28M38 26v28" stroke-width="6"/><circle cx="50" cy="37" r="2.5" fill="#45352a"/><path d="M50 28q5-10 9-9M46 26q1-10 5-12" fill="none"/>')}${c('esquilo', 'Esquilo', 'Onde mesmo eu escondi?', '<path d="M22 56C2 50 4 16 22 14c14 0 12 16 3 17" fill="#d8703a"/><ellipse cx="36" cy="46" rx="14" ry="12" fill="#d8703a"/><circle cx="45" cy="26" r="11" fill="#d8703a"/><path d="m38 18-1-9 8 6" fill="#d8703a"/><circle cx="49" cy="25" r="2" fill="#45352a"/><path d="M48 40q8-3 8 5-1 6-7 5" fill="#8a5a30"/>')}${c('peixe', 'Peixe', 'Quem mexe a água?', '<path d="M5 33q18-23 40-6l14-9v30L45 38Q22 56 5 33Z" fill="#f08a4b"/><path d="M25 23q8 10 0 21M35 23q7 10 0 19" fill="none" stroke="#fff3da"/><circle cx="16" cy="30" r="2.5" fill="#45352a"/>')}</nav><p><a href="jogo.html" style="all:unset;cursor:pointer;color:#f6e6c0;text-decoration:underline">Voltar à ilha</a></p>`
  el.querySelector('a').focus()
}
export { icone }
