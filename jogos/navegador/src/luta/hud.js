// HUD, escolha de lutador/modo, painel de conforto e frases da Luta de Legumes (pt-BR).
// Visual creme, verde-jade e laranja com o desenho da raposa; avisos durante a luta sempre no topo
// em uma linha abaixo do relógio; fim de ronda acima das caras; nenhuma pastilha vazia visível.
import './hud.css'
import { icone as svg } from '../conforto/arte.js'
import * as rivais from './rival.js'

export const NOMES_LEGUMES = ['Batata', 'Cenoura', 'Beringela', 'Abóbora']
const CORES_CHIP = ['#c49254', '#e07228', '#683684', '#de7a24']

/** Pista curta sobre o jeito de cada rival (vazia se ainda não existir). */
export const dicaRival = (tipo) => rivais.DICAS_RIVAL?.[tipo] || ''

const FRASES_VITORIA = [
  'Isso dá um bom purê!',
  'Que soco temperado!',
  'A bancada inteira aplaudiu!',
  'Direto para a salada campeã!',
]

const FRASES_EMPATE = [
  'Empate no forno! Mais uma!',
  'Ninguém cedeu um tempero!',
]

/** Cria e gerencia a interface completa da página luta.html. */
export function criarHudLuta(el, ritmo, acoes) {
  el.className = 'luta-hud'
  el.innerHTML = `
    <div class="luta-topo" hidden>
      <div class="luta-lado esq">
        <div class="luta-cab"><span data-nome="0">Batata</span><div class="luta-bolas" data-bolas="0"><span class="luta-bola"></span><span class="luta-bola"></span></div></div>
        <div class="luta-barra"><i data-folego="0"></i></div>
      </div>
      <div class="luta-relogio"><span data-tempo>60</span><small class="luta-ronda-tag" data-ronda>Ronda 1</small></div>
      <div class="luta-lado dir">
        <div class="luta-cab"><div class="luta-bolas" data-bolas="1"><span class="luta-bola"></span><span class="luta-bola"></span></div><span data-nome="1">Cenoura</span></div>
        <div class="luta-barra"><i data-folego="1"></i></div>
      </div>
    </div>
    <button class="luta-btn-conf" data-cmd="conforto" hidden>☰ Conforto · O</button>
    <div class="luta-aviso-topo" hidden></div>
    <div class="luta-frase" hidden></div>
    <div class="luta-raposa" hidden aria-live="polite"></div>
    <div class="luta-teclas" hidden></div>
    <div class="luta-modal" data-modal hidden><div class="luta-cartao" role="dialog" aria-modal="true"></div></div>
  `

  const $ = (s) => el.querySelector(s)
  const topo = $('.luta-topo')
  const btnConf = $('.luta-btn-conf')
  const avisoTopoEl = $('.luta-aviso-topo')
  const fraseEl = $('.luta-frase')
  const raposaEl = $('.luta-raposa')
  const teclasEl = $('.luta-teclas')
  const modal = $('[data-modal]')
  const cartao = $('.luta-cartao')

  let tela = 'escolha' // 'escolha' | 'jogando' | 'fim' | 'conforto'
  let telaAntes = 'jogando'
  let avisoTexto = ''
  let tempoAviso = 0
  let fraseTexto = ''
  let tempoFrase = 0
  let contadorFrase = 0
  let ultimaRaposa = ''
  let ultimoTempo = -1
  let ultimaRonda = -1
  let ultimoFim = null

  /** O legume seguinte da feira, sem repetir o do jogador. */
  function proximoRival() {
    let t = (ritmo.tipo2 + 1) % 4
    if (t === ritmo.tipo1) t = (t + 1) % 4
    return t
  }

  function focarModal(sel) {
    const alvo = (sel && cartao.querySelector(sel)) || cartao.querySelector('.principal') || cartao.querySelector('button')
    alvo?.focus({ preventScroll: true })
  }

  function limparAvisos() {
    avisoTexto = ''
    tempoAviso = 0
    avisoTopoEl.textContent = ''
    avisoTopoEl.classList.remove('apara')
    avisoTopoEl.hidden = true
    fraseTexto = ''
    tempoFrase = 0
    fraseEl.textContent = ''
    fraseEl.hidden = true
  }

  function desenharModal(selFoco = '') {
    document.body.classList.toggle('calmo', ritmo.p.calmo)
    const aberto = tela !== 'jogando'
    modal.hidden = !aberto
    modal.classList.toggle('escolha', tela === 'escolha')
    topo.hidden = tela === 'escolha'
    btnConf.hidden = tela === 'escolha' || tela === 'conforto'
    teclasEl.hidden = tela !== 'jogando'
    if (aberto) {
      raposaEl.replaceChildren()
      raposaEl.hidden = true
      ultimaRaposa = ''
      avisoTopoEl.textContent = ''
      avisoTopoEl.hidden = true
    }
    if (!aberto) {
      cartao.replaceChildren()
      acoes.focarTela()
      return
    }

    if (tela === 'escolha') {
      const botoesJ1 = NOMES_LEGUMES.map((nome, i) =>
        `<button class="luta-btn" data-leg1="${i}" aria-pressed="${ritmo.tipo1 === i}"><span class="luta-cor-chip" style="background:${CORES_CHIP[i]}"></span>${nome}</button>`
      ).join('')
      const botoesJ2 = NOMES_LEGUMES.map((nome, i) =>
        `<button class="luta-btn" data-leg2="${i}" aria-pressed="${ritmo.tipo2 === i}"><span class="luta-cor-chip" style="background:${CORES_CHIP[i]}"></span>${nome}</button>`
      ).join('')
      cartao.innerHTML = `
        <div class="luta-cab-modal">${svg('raposa')}<div><h2>Luta de Legumes</h2><h3>Feira de Valdora</h3></div></div>
        <h3>Escolha seu lutador</h3>
        <div class="luta-grade">${botoesJ1}</div>
        <h3>Como quer jogar?</h3>
        <div class="luta-linha">
          <button class="luta-btn" data-modo="solo" aria-pressed="${ritmo.modo === 'solo'}">Contra o rival</button>
          <button class="luta-btn" data-modo="dupla" aria-pressed="${ritmo.modo === 'dupla'}">Dois jogadores</button>
        </div>
        ${ritmo.modo === 'dupla' ? `<h3>Lutador 2</h3><div class="luta-grade">${botoesJ2}</div>` : `
        <div class="luta-linha">
          ${[['passeio', 'Passeio'], ['aventura', 'Aventura'], ['desafio', 'Desafio']].map(([v, t]) =>
            `<button class="luta-btn" data-ritmo="${v}" aria-pressed="${ritmo.p.combate === v}">${t}</button>`
          ).join('')}
          <button class="luta-btn" data-calmo="toggle" aria-pressed="${ritmo.p.calmo}">Modo calmo ${ritmo.p.calmo ? '✓' : '○'}</button>
        </div>
        <h3>Quem é o rival?</h3>
        <div class="luta-linha rivais">${NOMES_LEGUMES.map((nome, i) => i === ritmo.tipo1 ? '' :
          `<button class="luta-btn" data-leg2="${i}" aria-pressed="${ritmo.tipo2 === i}"><span class="luta-cor-chip" style="background:${CORES_CHIP[i]}"></span>${nome}</button>`).join('')}</div>`}
        <div class="luta-linha"><button class="luta-btn principal" data-cmd="comecar">Começar a luta</button><button class="luta-btn" data-cmd="ilhas">Ver as ilhas</button></div>
      `
    } else if (tela === 'fim') {
      const n0 = NOMES_LEGUMES[ritmo.tipo1]
      const n1 = NOMES_LEGUMES[ritmo.tipo2]
      const ganhouJ1 = ultimoFim === 0
      const titulo = ritmo.modo === 'solo'
        ? (ganhouJ1 ? `${n0} venceu!` : `${n1} levou esta!`)
        : `${ganhouJ1 ? `Jogador 1 (${n0})` : `Jogador 2 (${n1})`} venceu!`
      const sub = ganhouJ1 ? 'A feira inteira vibrou na bancada!' : 'Sem problema! A tábua já está pronta.'
      const blocoAjuda = ritmo.ofertaAjuda
        ? `<div class="luta-linha"><button class="luta-btn" data-cmd="ajuda-sim">${svg('raposa')} Quero uma ajuda da raposa</button></div>`
        : (ritmo.falaRaposa ? `<div class="luta-linha"><span class="luta-fala-fim">${svg('raposa')}<span>${ritmo.falaRaposa}</span></span></div>` : '')
      cartao.innerHTML = `
        <div class="luta-cab-modal">${svg('raposa')}<h2>${titulo}</h2></div>
        <h3>${sub}</h3>
        ${blocoAjuda}
        <div class="luta-linha">
          ${ritmo.modo === 'solo' && ganhouJ1 ? `<button class="luta-btn principal" data-cmd="proximo">Próximo rival: ${NOMES_LEGUMES[proximoRival()]}</button>` : ''}
          <button class="luta-btn ${ritmo.modo === 'solo' && ganhouJ1 ? '' : 'principal'}" data-cmd="mais-uma">Mais uma?</button>
          <button class="luta-btn" data-cmd="trocar">Trocar legume</button>
        </div>
      `
    } else if (tela === 'conforto') {
      cartao.innerHTML = `
        <div class="luta-cab-modal">${svg('raposa')}<h2>Conforto e ritmo</h2></div>
        <div class="luta-linha">
          ${[['passeio', 'Passeio'], ['aventura', 'Aventura'], ['desafio', 'Desafio']].map(([v, t]) =>
            `<button class="luta-btn" data-ritmo="${v}" aria-pressed="${ritmo.p.combate === v}">${t}</button>`
          ).join('')}
          <button class="luta-btn" data-calmo="toggle" aria-pressed="${ritmo.p.calmo}">Modo calmo ${ritmo.p.calmo ? '✓' : '○'}</button>
        </div>
        <div class="luta-faixas">
          <label>Ambiente <input type="range" min="0" max="100" data-vol="ambiente" value="${ritmo.p.ambiente}"><output>${ritmo.p.ambiente}</output></label>
          <label>Efeitos <input type="range" min="0" max="100" data-vol="efeitos" value="${ritmo.p.efeitos}"><output>${ritmo.p.efeitos}</output></label>
        </div>
        <div class="luta-linha">
          <button class="luta-btn principal" data-cmd="fechar-conf">Voltar • O</button>
          <button class="luta-btn" data-cmd="trocar">Trocar legume</button>
        </div>
      `
    }
    focarModal(selFoco)
  }

  function atualizarLegenda() {
    if (ritmo.modo === 'dupla') {
      teclasEl.textContent = 'J1: A/D andar · J soco · K defender/aparar · F apanhar   |   J2: ←/→ andar · Num 1 soco · Num 2 defender/aparar · Num 3 apanhar'
    } else {
      teclasEl.textContent = 'A / D andar  ·  J soco  ·  K defender (toque certo apara)  ·  F apanhar membro  ·  O conforto'
    }
    $('[data-nome="0"]').textContent = NOMES_LEGUMES[ritmo.tipo1]
    $('[data-nome="1"]').textContent = ritmo.modo === 'solo' ? `${NOMES_LEGUMES[ritmo.tipo2]} (Rival)` : NOMES_LEGUMES[ritmo.tipo2]
  }

  function mostrarAvisoTopo(texto, dur = 1.6) {
    avisoTexto = texto
    tempoAviso = dur
    avisoTopoEl.textContent = texto
    avisoTopoEl.classList.remove('apara')
    avisoTopoEl.hidden = false
  }

  function mostrarFraseRonda(texto, dur = 1.8) {
    fraseTexto = texto
    tempoFrase = dur
    fraseEl.textContent = texto
    fraseEl.hidden = false
  }

  el.addEventListener('input', (e) => {
    const inp = e.target
    const k = inp.dataset?.vol
    if (!k) return
    ritmo.p[k] = Number(inp.value)
    if (inp.nextElementSibling) inp.nextElementSibling.value = inp.value
    ritmo.salvar()
    acoes.aplicarConforto()
  })

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const d = b.dataset
    if (d.leg1 != null) {
      ritmo.tipo1 = Number(d.leg1)
      if (ritmo.modo === 'solo' && ritmo.tipo2 === ritmo.tipo1) ritmo.tipo2 = (ritmo.tipo1 + 1) % 4
      ritmo.salvar()
      acoes.trocarVisual()
      desenharModal(`[data-leg1="${ritmo.tipo1}"]`)
    } else if (d.leg2 != null) {
      ritmo.tipo2 = Number(d.leg2)
      ritmo.salvar()
      acoes.trocarVisual()
      desenharModal(`[data-leg2="${ritmo.tipo2}"]`)
    } else if (d.modo) {
      ritmo.modo = d.modo
      if (ritmo.modo === 'solo' && ritmo.tipo2 === ritmo.tipo1) ritmo.tipo2 = (ritmo.tipo1 + 1) % 4
      ritmo.salvar()
      acoes.trocarVisual()
      desenharModal(`[data-modo="${ritmo.modo}"]`)
    } else if (d.ritmo) {
      ritmo.definirRitmo(d.ritmo)
      acoes.aplicarConforto()
      desenharModal(`[data-ritmo="${d.ritmo}"]`)
    } else if (d.calmo) {
      ritmo.definirCalmo(!ritmo.p.calmo)
      acoes.aplicarConforto()
      desenharModal('[data-calmo="toggle"]')
    } else if (d.cmd === 'comecar' || d.cmd === 'mais-uma' || d.cmd === 'proximo') {
      if (d.cmd === 'proximo') { ritmo.tipo2 = proximoRival(); ritmo.salvar() }
      tela = 'jogando'
      ultimoFim = null
      limparAvisos()
      atualizarLegenda()
      acoes.iniciarPartida()
      if (ritmo.modo === 'solo' && dicaRival(ritmo.tipo2)) ritmo.dizer(dicaRival(ritmo.tipo2), 6)
      desenharModal()
    } else if (d.cmd === 'ilhas') {
      location.href = 'jogo.html'
    } else if (d.cmd === 'trocar') {
      tela = 'escolha'
      limparAvisos()
      acoes.pausar()
      acoes.trocarVisual()
      desenharModal()
    } else if (d.cmd === 'conforto') {
      telaAntes = tela
      tela = 'conforto'
      acoes.pausar()
      desenharModal()
    } else if (d.cmd === 'fechar-conf') {
      tela = telaAntes === 'conforto' ? 'jogando' : telaAntes
      desenharModal()
    } else if (d.cmd === 'ajuda-sim') {
      ritmo.aceitarAjuda()
      if (tela === 'fim') desenharModal('.principal')
    } else if (d.cmd === 'ajuda-nao') {
      ritmo.recusarAjuda()
    }
  })

  // Navegação completa por teclado nos modais e tecla O para abrir/fechar conforto
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.code === 'KeyO' && !e.repeat && tela !== 'escolha') {
      e.preventDefault()
      if (tela === 'conforto') { tela = telaAntes; desenharModal() }
      else { telaAntes = tela; tela = 'conforto'; acoes.pausar(); desenharModal() }
      return
    }
    if (tela === 'jogando') return
    if (e.code === 'Escape' && tela === 'conforto') {
      e.preventDefault()
      tela = telaAntes
      desenharModal()
      return
    }
    if (e.code.startsWith('Arrow')) {
      e.preventDefault()
      const lista = [...cartao.querySelectorAll('button:not(:disabled)')]
      if (!lista.length) return
      const dir = (e.code === 'ArrowLeft' || e.code === 'ArrowUp') ? -1 : 1
      const atual = lista.indexOf(document.activeElement)
      lista[(atual + dir + lista.length) % lista.length]?.focus()
    } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
      if (document.activeElement && cartao.contains(document.activeElement)) {
        e.preventDefault()
        document.activeElement.click()
      }
    }
  })

  desenharModal()

  return {
    get tela() { return tela },
    get pausado() { return tela !== 'jogando' },
    atualizar(est, dt, avisarApara = false) {
      if (tempoAviso > 0) {
        tempoAviso -= dt
        if (tempoAviso <= 0) { avisoTexto = ''; tempoAviso = 0 }
      }
      if (tempoFrase > 0) {
        tempoFrase -= dt
        if (tempoFrase <= 0) {
          fraseTexto = ''
          tempoFrase = 0
          fraseEl.textContent = ''
          fraseEl.hidden = true
        }
      }

      // Atualiza barras de fôlego, bolinhas e relógio
      const [p1, p2] = est.lutadores
      $('[data-folego="0"]').style.width = `${Math.max(0, Math.min(100, p1.energia))}%`
      $('[data-folego="1"]').style.width = `${Math.max(0, Math.min(100, p2.energia))}%`

      const seg = Math.ceil(est.tempo)
      if (seg !== ultimoTempo) { ultimoTempo = seg; $('[data-tempo]').textContent = String(seg) }
      if (est.ronda !== ultimaRonda) { ultimaRonda = est.ronda; $('[data-ronda]').textContent = `Ronda ${est.ronda}` }

      for (let i = 0; i < 2; i++) {
        const bolinhas = el.querySelectorAll(`[data-bolas="${i}"] .luta-bola`)
        bolinhas.forEach((b, k) => b.classList.toggle('ganha', k < est.vitorias[i]))
      }

      // Avisos durante a luta ficam na faixa superior; só fim de ronda usa a faixa central acima das caras
      for (const ev of est.eventos) {
        if (ev.tipo === 'fim_ronda') {
          const nome = NOMES_LEGUMES[ev.vencedor === 0 ? ritmo.tipo1 : ritmo.tipo2]
          mostrarFraseRonda(`Ponto: ${nome}. ${FRASES_VITORIA[contadorFrase++ % FRASES_VITORIA.length]}`, 2.6)
        } else if (ev.tipo === 'empate_ronda') {
          mostrarFraseRonda(FRASES_EMPATE[contadorFrase++ % FRASES_EMPATE.length], 1.75)
        } else if (ev.tipo === 'aparou') {
          mostrarAvisoTopo('Apara perfeita!', 1.2)
        } else if (ev.tipo === 'membro_solto') {
          mostrarAvisoTopo('Ops! Voou um pedaço! Aperte F para pegar!', 2.0)
        } else if (ev.tipo === 'fim_luta' && tela === 'jogando') {
          ultimoFim = ev.vencedor
          tela = 'fim'
          limparAvisos()
          desenharModal('.principal')
        }
      }

      // Aviso no topo (uma linha abaixo do relógio): prioriza dica de aparar quando ativa
      if (tela === 'jogando' && avisarApara) {
        avisoTopoEl.textContent = 'K · Apara agora!'
        avisoTopoEl.classList.add('apara')
        avisoTopoEl.hidden = false
      } else if (tela === 'jogando' && avisoTexto) {
        avisoTopoEl.textContent = avisoTexto
        avisoTopoEl.classList.remove('apara')
        avisoTopoEl.hidden = false
      } else {
        avisoTopoEl.textContent = ''
        avisoTopoEl.classList.remove('apara')
        avisoTopoEl.hidden = true
      }

      // Cartão da raposa durante o jogo (escondido e vazio sempre que não há fala nem oferta)
      const chaveRap = tela === 'jogando'
        ? (ritmo.ofertaAjuda ? 'OFERTA' : (ritmo.falaRaposa || ''))
        : ''
      if (chaveRap !== ultimaRaposa) {
        ultimaRaposa = chaveRap
        if (!chaveRap) {
          raposaEl.replaceChildren()
          raposaEl.hidden = true
        } else if (chaveRap === 'OFERTA') {
          raposaEl.innerHTML = `${svg('raposa')}<span>Vamos tentar juntos?</span>
            <div class="luta-raposa-acoes">
              <button class="luta-btn principal" data-cmd="ajuda-sim">Quero uma ajuda</button>
              <button class="luta-btn" data-cmd="ajuda-nao">Tento de novo</button>
            </div>`
          raposaEl.hidden = false
        } else {
          raposaEl.innerHTML = `${svg('raposa')}<span></span>`
          raposaEl.querySelector('span').textContent = chaveRap
          raposaEl.hidden = false
        }
      }
      if (!fraseTexto) {
        fraseEl.textContent = ''
        fraseEl.hidden = true
      }
    },
  }
}
