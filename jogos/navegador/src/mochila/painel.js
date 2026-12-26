// Painel da Mochila Única (O Segredo das Oito Ilhas).
// export function criarPainelMochila({ raiz, aoComer, aoGuardar, aoFechar })
//   -> { aberto, abrir(estado), atualizar(estado), fechar(), liberar() }
// estado = { itens:[{tipo,nome,quantos,comida}], cheia, cabe, noBau, podeGuardar, fase, apanhados, total }
// Sem innerHTML com dados externos; ouvintes e timers sempre limpos ao fechar e liberar.
import './painel.css'

// Desenhos SVG originais de TODOS os 17 tipos de ITENS (src/casa/regras.js), sem emojis!
export const DESENHOS_ITENS = {
  maca: '<svg viewBox="0 0 48 48" fill="none" stroke="#5a221a" stroke-width="2.4" stroke-linejoin="round"><path fill="#c8382c" d="M24 15c-6-4-14 1-14 11 0 10 6 16 11 16 2 0 3-1 3-1s1 1 3 1c5 0 11-6 11-16 0-10-8-15-14-11Z"/><path stroke="#5c361a" stroke-width="3" stroke-linecap="round" d="M24 15c0-4 2-7 4-9"/><path fill="#528c38" d="M25 12c5-4 10-3 11 1-4 3-8 3-11-1Z"/><ellipse cx="17" cy="23" rx="2.2" ry="4" fill="#f6c4a4" stroke="none"/></svg>',
  banana: '<svg viewBox="0 0 48 48" fill="none" stroke="#6b4414" stroke-width="2.4" stroke-linejoin="round"><path fill="#f2c43c" d="M10 30c8 10 24 8 30-10 1-3 0-6-2-8-3 10-13 17-24 14-3-1-5 1-4 4Z"/><path stroke="#5a3614" stroke-width="3" stroke-linecap="round" d="M38 12l2-3M10 30l-2 2"/></svg>',
  melancia: '<svg viewBox="0 0 48 48" fill="none" stroke="#364a22" stroke-width="2.4" stroke-linejoin="round"><path fill="#3e7c38" d="M6 26c3 11 11 16 18 16s15-5 18-16H6Z"/><path fill="#d64236" d="M10 26c2 8 8 12 14 12s12-4 14-12H10Z"/><circle cx="19" cy="30" r="1.5" fill="#2e1812" stroke="none"/><circle cx="24" cy="33" r="1.5" fill="#2e1812" stroke="none"/><circle cx="29" cy="30" r="1.5" fill="#2e1812" stroke="none"/></svg>',
  abacaxi: '<svg viewBox="0 0 48 48" fill="none" stroke="#5a3814" stroke-width="2.3" stroke-linejoin="round"><path fill="#488434" d="M24 16l-8-9 6 3 2-6 2 6 6-3-8 9Z"/><ellipse cx="24" cy="29" rx="11" ry="13" fill="#e6a834"/><path stroke="#8f5b18" stroke-width="1.8" d="M16 23l14 12M16 35l14-12M20 18l10 10M18 30l10 10"/></svg>',
  coco: '<svg viewBox="0 0 48 48" fill="none" stroke="#422614" stroke-width="2.4"><circle cx="24" cy="25" r="15" fill="#7a4c2a"/><circle cx="24" cy="25" r="10.5" fill="#f6ebd0"/><circle cx="24" cy="25" r="6" fill="#d9e8ec" stroke="#8aa8b4" stroke-width="1.8"/></svg>',
  carne: '<svg viewBox="0 0 48 48" fill="none" stroke="#522018" stroke-width="2.4" stroke-linejoin="round"><path fill="#f6e6c0" d="M29 21l9-9a3 3 0 1 1 3 3l-9 9Z"/><path fill="#b84434" d="M10 31c0-9 7-15 15-15 6 0 10 4 10 9 0 8-7 14-15 14-6 0-10-3-10-8Z"/><ellipse cx="19" cy="26" rx="4" ry="2.6" fill="#df7a62" stroke="none"/></svg>',
  tempero: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2c16" stroke-width="2.4" stroke-linejoin="round"><rect x="19" y="8" width="10" height="7" rx="2" fill="#cfa870"/><path fill="#b86642" d="M16 15h16l4 10c2 8-2 15-12 15s-14-7-12-15Z"/><path fill="#a8463c" d="M14 24h20v6H14Z"/><circle cx="24" cy="27" r="2.2" fill="#f6e6c0" stroke="none"/></svg>',
  madeira: '<svg viewBox="0 0 48 48" fill="none" stroke="#4a2a14" stroke-width="2.4" stroke-linejoin="round"><path fill="#8e5b38" d="M8 21l30-8 3 9-30 8Z"/><path fill="#7a4a2c" d="M9 30l30-4 1 9-30 4Z"/><path stroke="#e2c082" stroke-width="3.2" d="M21 16v22M29 14v23"/></svg>',
  peixe: '<svg viewBox="0 0 48 48" fill="none" stroke="#284660" stroke-width="2.4" stroke-linejoin="round"><path fill="#3f6f96" d="M8 24c7-11 19-11 26-3l8-6v18l-8-6c-7 8-19 8-26-3Z"/><circle cx="16" cy="22" r="2.4" fill="#f6e6c0" stroke="none"/><path stroke="#86b8d8" d="M22 19c2 3 2 7 0 10"/></svg>',
  concha: '<svg viewBox="0 0 48 48" fill="none" stroke="#6d3a2c" stroke-width="2.4" stroke-linejoin="round"><path fill="#edd5aa" d="M24 10c11 0 17 8 15 19-2 6-8 9-15 9s-13-3-15-9C7 18 13 10 24 10Z"/><path d="M24 38V11M24 38l-9-22M24 38l9-22"/></svg>',
  alga: '<svg viewBox="0 0 48 48" fill="none" stroke="#1e523a" stroke-width="3.2" stroke-linecap="round"><path d="M15 40c-4-9 4-15 0-26M24 40c4-10-4-16 0-28M33 40c-4-8 4-14 1-24"/><circle cx="19" cy="18" r="2.5" fill="#6cc088" stroke="none"/><circle cx="29" cy="24" r="2.5" fill="#6cc088" stroke="none"/></svg>',
  queijo: '<svg viewBox="0 0 48 48" fill="none" stroke="#6b4218" stroke-width="2.4" stroke-linejoin="round"><path fill="#eab848" d="M8 32l24-18 8 10v12H8Z"/><circle cx="22" cy="29" r="3" fill="#b87c24" stroke="none"/><circle cx="31" cy="26" r="2.5" fill="#b87c24" stroke="none"/><circle cx="27" cy="21" r="2" fill="#b87c24" stroke="none"/></svg>',
  cogumelo: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.4"><path fill="#b84632" d="M10 25c0-9 6-14 14-14s14 5 14 14H10Z"/><rect x="19" y="25" width="10" height="14" rx="4" fill="#f6e6c0"/><circle cx="19" cy="18" r="2.6" fill="#f6e6c0" stroke="none"/><circle cx="28" cy="17" r="2.6" fill="#f6e6c0" stroke="none"/><circle cx="24" cy="22" r="2" fill="#f6e6c0" stroke="none"/></svg>',
  pimenta: '<svg viewBox="0 0 48 48" fill="none" stroke="#5a1c14" stroke-width="2.4" stroke-linecap="round"><path fill="#c83024" d="M14 16c6-2 16 4 22 14 2 4-1 8-6 6-9-4-17-9-19-16Z"/><path stroke="#3d7a32" stroke-width="3.6" d="M14 16c-2-4-1-7 2-9"/></svg>',
  amora: '<svg viewBox="0 0 48 48" fill="#462b68" stroke="#261638" stroke-width="2.2"><circle cx="24" cy="22" r="5"/><circle cx="18" cy="26" r="5"/><circle cx="30" cy="26" r="5"/><circle cx="21" cy="33" r="5"/><circle cx="27" cy="33" r="5"/><path fill="none" stroke="#3d7a32" stroke-width="3" stroke-linecap="round" d="M19 15l5 3 5-3M24 12v5"/></svg>',
  nuvem: '<svg viewBox="0 0 48 48" fill="#fff8ec" stroke="#7a6852" stroke-width="2.4"><path d="M12 34h24a8 8 0 0 0 1-16 10 10 0 0 0-19-2 8 8 0 0 0-6 18Z"/><circle cx="16" cy="13" r="2.2" fill="#e8b64a" stroke="none"/><circle cx="34" cy="12" r="2" fill="#e8b64a" stroke="none"/></svg>',
  tamara: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2a14" stroke-width="2.3"><path stroke="#b88844" stroke-width="3" stroke-linecap="round" d="M14 12c6 2 14 2 20 0"/><ellipse cx="18" cy="27" rx="5.5" ry="9" fill="#884420"/><ellipse cx="30" cy="27" rx="5.5" ry="9" fill="#884420"/><ellipse cx="24" cy="31" rx="5.5" ry="8.5" fill="#a2582c"/></svg>',
}

const SVG_FECHAR = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M8 8l16 16M24 8L8 24"/></svg>'
const SVG_MOCHILA_VAZIA = '<svg viewBox="0 0 64 64" fill="none" stroke="#6b3e20" stroke-width="3" stroke-linejoin="round"><path fill="#d8b67c" d="M18 22c-6 6-8 16-7 25 1 7 9 10 21 10s20-3 21-10c1-9-1-19-7-25Z"/><path fill="#b8894c" d="M18 14h28l-3 10H21Z"/><path stroke="#a8463c" stroke-width="3.5" d="M21 24h22"/><rect x="26" y="34" width="12" height="10" rx="3" fill="#f6e6c0"/></svg>'
const SVG_PADRAO = '<svg viewBox="0 0 48 48" fill="none" stroke="#5b341c" stroke-width="2.5"><circle cx="24" cy="25" r="13" fill="#e8b64a"/></svg>'

let parserSvg = null

function criarSvgStr(txt, classe = '') {
  let el
  if (typeof DOMParser !== 'undefined') {
    if (!parserSvg) parserSvg = new DOMParser()
    const doc = parserSvg.parseFromString(txt.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml')
    el = document.importNode(doc.documentElement, true)
  } else {
    el = document.createElement('span')
  }
  if (classe) el.setAttribute('class', classe)
  el.setAttribute('aria-hidden', 'true')
  return el
}

export function criarSvgItem(tipo, classe = 'mp-item-svg') {
  return criarSvgStr(DESENHOS_ITENS[tipo] || SVG_PADRAO, classe)
}

function criarNo(tag, classe = '', texto = '') {
  const el = document.createElement(tag)
  if (classe) el.className = classe
  if (texto) el.textContent = texto
  return el
}

function semMovimento() {
  const calmo = Boolean(typeof document !== 'undefined' && document.body?.classList?.contains('calmo'))
  const reduz = Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  return calmo || reduz
}

function normalizarEstado(e) {
  const est = e && typeof e === 'object' ? e : {}
  const itens = Array.isArray(est.itens)
    ? est.itens.filter((it) => it && typeof it.tipo === 'string' && (it.quantos ?? 0) > 0).map((it) => ({
      tipo: it.tipo,
      nome: typeof it.nome === 'string' && it.nome ? it.nome : it.tipo,
      quantos: Math.max(0, Math.floor(Number(it.quantos) || 0)),
      comida: Boolean(it.comida),
    }))
    : []
  const cabe = Math.max(1, Math.floor(Number(est.cabe) || 24))
  const cheia = Math.max(0, Math.floor(Number(est.cheia) || 0))
  const noBau = Math.max(0, Math.floor(Number(est.noBau) || 0))
  const total = Math.max(0, Math.floor(Number(est.total) || 0))
  const apanhados = Math.max(0, Math.min(total || 99, Math.floor(Number(est.apanhados) || 0)))
  return {
    itens,
    cheia,
    cabe,
    noBau,
    podeGuardar: Boolean(est.podeGuardar),
    fase: est.fase ?? null,
    apanhados,
    total,
  }
}

/**
 * Cria o painel da Mochila Única (mochila de pano aberta).
 * API: { aberto, abrir(estado), atualizar(estado), fechar(), liberar() }.
 */
export function criarPainelMochila({ raiz, aoComer, aoGuardar, aoFechar } = {}) {
  const pai = raiz || (typeof document !== 'undefined' ? document.body : null)
  const fundo = criarNo('div', 'mp-fundo')
  fundo.hidden = true

  const bolsa = criarNo('div', 'mp-bolsa')
  bolsa.setAttribute('role', 'dialog')
  bolsa.setAttribute('aria-modal', 'true')
  bolsa.setAttribute('aria-label', 'Mochila')

  // Aba superior
  const aba = criarNo('div', 'mp-aba')
  const abaEsq = criarNo('div', 'mp-aba-esq')
  const tituloEl = criarNo('h2', 'mp-titulo', 'Mochila')
  const tagCap = criarNo('span', 'mp-etiqueta', '0 / 24')
  const tagBau = criarNo('span', 'mp-etiqueta bau', '')
  tagBau.hidden = true
  abaEsq.append(tituloEl, tagCap, tagBau)

  const abaDir = criarNo('div', 'mp-aba-dir')
  const faseBox = criarNo('div', 'mp-fase-box')
  faseBox.hidden = true
  const faseRotulo = criarNo('span', '', 'Achados')
  const bolinhasEl = criarNo('span', 'mp-bolinhas')
  faseBox.append(faseRotulo, bolinhasEl)

  const btnFechar = criarNo('button', 'mp-fechar')
  btnFechar.type = 'button'
  btnFechar.setAttribute('aria-label', 'Fechar mochila')
  btnFechar.setAttribute('data-mp-foco', '1')
  btnFechar.append(criarSvgStr(SVG_FECHAR))
  abaDir.append(faseBox, btnFechar)
  aba.append(abaEsq, abaDir)

  // Interior de pano
  const interior = criarNo('div', 'mp-interior')
  const avisoCheia = criarNo('div', 'mp-aviso-cheia', 'Mochila cheia! O próximo item vai direto para o baú da casa.')
  avisoCheia.hidden = true

  const colunas = criarNo('div', 'mp-colunas')
  const bolsoItens = criarNo('div', 'mp-bolso-itens')
  const bolsoAcao = criarNo('div', 'mp-bolso-acao')
  colunas.append(bolsoItens, bolsoAcao)
  interior.append(avisoCheia, colunas)

  bolsa.append(aba, interior)
  fundo.append(bolsa)
  if (pai) pai.appendChild(fundo)

  let estaAberto = false
  let liberado = false
  let estadoAtual = normalizarEstado(null)
  let selTipo = ''
  let mensagemRetorno = ''
  let timerFechar = 0
  let timerRetorno = 0
  let rafAbrir = 0
  let escutaTeclado = false

  function limparTimers() {
    if (timerFechar) { clearTimeout(timerFechar); timerFechar = 0 }
    if (timerRetorno) { clearTimeout(timerRetorno); timerRetorno = 0 }
    if (rafAbrir && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafAbrir)
      rafAbrir = 0
    }
  }

  function focarBotoesVisiveis() {
    return Array.from(bolsa.querySelectorAll('button[data-mp-foco="1"]:not(:disabled)'))
  }

  function onTecla(e) {
    if (!estaAberto || liberado) return
    const key = e.key
    if (key === 'Escape') {
      e.preventDefault?.()
      fecharInterno(true)
      return
    }
    if (key === 'ArrowRight' || key === 'ArrowLeft' || key === 'ArrowDown' || key === 'ArrowUp') {
      const lista = focarBotoesVisiveis()
      if (!lista.length) return
      e.preventDefault?.()
      const idx = lista.indexOf(document.activeElement)
      const passo = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1
      const prox = idx < 0 ? 0 : (idx + passo + lista.length) % lista.length
      lista[prox].focus?.({ preventScroll: true })
    }
  }

  function ligarTeclado() {
    if (escutaTeclado || typeof window === 'undefined') return
    window.addEventListener('keydown', onTecla)
    escutaTeclado = true
  }

  function desligarTeclado() {
    if (!escutaTeclado || typeof window === 'undefined') return
    window.removeEventListener('keydown', onTecla)
    escutaTeclado = false
  }

  function onClickFechar() {
    fecharInterno(true)
  }

  function onClickFundo(e) {
    if (e.target === fundo) fecharInterno(true)
  }

  btnFechar.addEventListener('click', onClickFechar)
  fundo.addEventListener('click', onClickFundo)

  function desenhar(manterFoco = false) {
    const est = estadoAtual
    const livres = Math.max(0, est.cabe - est.cheia)
    const lotada = est.cheia >= est.cabe

    // Garante seleção válida
    if (!est.itens.some((it) => it.tipo === selTipo)) {
      selTipo = est.itens[0]?.tipo || ''
    }
    const sel = est.itens.find((it) => it.tipo === selTipo) || null

    // Cabeçalho
    tagCap.textContent = lotada ? `Cheia! ${est.cheia} / ${est.cabe}` : `${est.cheia} / ${est.cabe}`
    tagCap.className = lotada ? 'mp-etiqueta cheia' : 'mp-etiqueta'

    if (est.noBau > 0) {
      tagBau.textContent = `No baú: ${est.noBau}`
      tagBau.hidden = false
    } else {
      tagBau.hidden = true
    }

    if (est.total > 0) {
      faseBox.hidden = false
      faseRotulo.textContent = est.fase ? `Fase ${est.fase}: ${est.apanhados}/${est.total}` : `Nesta fase: ${est.apanhados}/${est.total}`
      bolinhasEl.textContent = ''
      for (let i = 0; i < est.total; i++) {
        bolinhasEl.append(criarNo('span', i < est.apanhados ? 'mp-bolinha achado' : 'mp-bolinha'))
      }
    } else {
      faseBox.hidden = true
    }

    avisoCheia.hidden = !lotada

    // Bolso principal de itens
    bolsoItens.textContent = ''
    const cab = criarNo('div', 'mp-bolso-cab')
    cab.append(
      criarNo('span', 'mp-subtitulo', 'Bolsos da mochila'),
      criarNo('span', 'mp-livres-tag', livres === 1 ? '1 lugar livre' : `${livres} lugares livres`),
    )
    bolsoItens.append(cab)

    if (est.itens.length === 0) {
      const vazia = criarNo('div', 'mp-vazia')
      vazia.append(
        criarSvgStr(SVG_MOCHILA_VAZIA, 'mp-vazia-ico'),
        criarNo('p', 'mp-vazia-frase', 'Sua mochila está leve!'),
        criarNo('p', 'mp-vazia-sub', 'Explore as fases para achar frutas, conchas e surpresas.'),
      )
      bolsoItens.append(vazia)
    } else {
      const muitos = est.itens.length > 8
      const grade = criarNo('div', muitos ? 'mp-grade cheia-grade' : 'mp-grade')
      for (const it of est.itens) {
        const ativo = sel && sel.tipo === it.tipo
        const btn = criarNo('button', ativo ? 'mp-bolsinho selecionado' : 'mp-bolsinho')
        btn.type = 'button'
        btn.setAttribute('data-mp-foco', '1')
        btn.setAttribute('data-mp-tipo', it.tipo)
        btn.setAttribute('aria-pressed', ativo ? 'true' : 'false')
        btn.setAttribute('aria-label', `${it.nome}, quantidade ${it.quantos}`)
        btn.append(
          criarSvgItem(it.tipo, 'mp-item-svg'),
          criarNo('span', 'mp-item-nome', it.nome),
          criarNo('span', 'mp-qtd', String(it.quantos)),
        )
        btn.addEventListener('click', () => {
          selTipo = it.tipo
          mensagemRetorno = ''
          desenhar(true)
        })
        grade.append(btn)
      }

      // Mostra bolsos livres visíveis sem estourar o ecrã (até completar 12 ou 15 lugares visuais)
      const capVisual = muitos ? 15 : 12
      const vaziosVisiveis = Math.min(livres, Math.max(0, capVisual - est.itens.length))
      for (let i = 0; i < vaziosVisiveis; i++) {
        const v = criarNo('div', 'mp-bolsinho livre', 'Livre')
        v.setAttribute('aria-hidden', 'true')
        grade.append(v)
      }
      bolsoItens.append(grade)
    }

    // Bolso lateral de detalhes e botões
    bolsoAcao.textContent = ''
    const det = criarNo('div', 'mp-detalhe')
    if (sel) {
      const icoWrap = criarNo('div', 'mp-detalhe-ico')
      icoWrap.append(criarSvgItem(sel.tipo, ''))
      det.append(
        icoWrap,
        criarNo('h3', 'mp-detalhe-nome', sel.nome),
        criarNo('p', 'mp-detalhe-qtd', sel.quantos === 1 ? 'Você tem 1' : `Você tem ${sel.quantos}`),
        criarNo(
          'p',
          'mp-detalhe-desc',
          sel.comida ? 'Gostoso para comer agora ou cozinhar na casa.' : 'Ótimo para guardar e usar na casa.',
        ),
      )
    } else {
      det.append(
        criarNo('h3', 'mp-detalhe-nome', 'Tudo pronto!'),
        criarNo('p', 'mp-detalhe-desc', 'Quando você achar algo, toque aqui para ver ou comer.'),
      )
    }

    const retEl = criarNo('div', 'mp-retorno', mensagemRetorno)
    retEl.setAttribute('aria-live', 'polite')

    const acoes = criarNo('div', 'mp-acoes')
    const btnComer = criarNo('button', 'mp-btn comer', 'Comer')
    btnComer.type = 'button'
    btnComer.setAttribute('data-mp-foco', '1')
    btnComer.setAttribute('data-mp-acao', 'comer')
    btnComer.disabled = !sel || !sel.comida || sel.quantos <= 0
    btnComer.addEventListener('click', () => {
      if (!sel || !sel.comida) return
      mensagemRetorno = 'Humm! Que delícia!'
      if (timerRetorno) clearTimeout(timerRetorno)
      timerRetorno = setTimeout(() => {
        timerRetorno = 0
        mensagemRetorno = ''
        if (estaAberto && !liberado) desenhar(false)
      }, 1400)
      aoComer?.(sel.tipo)
      if (estaAberto && !liberado) desenhar(false)
    })
    acoes.append(btnComer)

    if (est.podeGuardar) {
      const btnGuardar = criarNo('button', 'mp-btn', 'Guardar no baú')
      btnGuardar.type = 'button'
      btnGuardar.setAttribute('data-mp-foco', '1')
      btnGuardar.setAttribute('data-mp-acao', 'guardar')
      btnGuardar.disabled = !sel || sel.quantos <= 0
      btnGuardar.addEventListener('click', () => {
        if (!sel) return
        mensagemRetorno = 'Guardado no baú!'
        aoGuardar?.(sel.tipo)
        if (estaAberto && !liberado) desenhar(false)
      })
      acoes.append(btnGuardar)
    }

    const dicaTec = criarNo('div', 'mp-dica-teclado', 'Setas escolhem · Enter usa · Esc fecha')
    bolsoAcao.append(det, retEl, acoes, dicaTec)

    if (manterFoco && sel) {
      bolsa.querySelector(`[data-mp-tipo="${sel.tipo}"]`)?.focus?.({ preventScroll: true })
    }
  }

  function abrir(estado) {
    if (liberado) return
    limparTimers()
    estadoAtual = normalizarEstado(estado)
    mensagemRetorno = ''
    estaAberto = true
    fundo.hidden = false
    desenhar(false)
    ligarTeclado()

    if (semMovimento() || typeof requestAnimationFrame !== 'function') {
      fundo.classList.add('aberta')
    } else {
      rafAbrir = requestAnimationFrame(() => {
        rafAbrir = 0
        if (estaAberto && !liberado) fundo.classList.add('aberta')
      })
    }

    const primeiro = focarBotoesVisiveis()[0] || btnFechar
    primeiro.focus?.({ preventScroll: true })
  }

  function atualizar(estado) {
    if (liberado) return
    estadoAtual = normalizarEstado(estado)
    if (estaAberto) desenhar(false)
  }

  function fecharInterno(notificar) {
    if (!estaAberto && fundo.hidden) return
    const estavaAberto = estaAberto
    estaAberto = false
    limparTimers()
    desligarTeclado()
    fundo.classList.remove('aberta')

    if (semMovimento()) {
      fundo.hidden = true
    } else {
      timerFechar = setTimeout(() => {
        timerFechar = 0
        if (!estaAberto) fundo.hidden = true
      }, 240)
    }

    if (notificar && estavaAberto) aoFechar?.()
  }

  function fechar() {
    fecharInterno(false)
  }

  function liberar() {
    if (liberado) return
    liberado = true
    estaAberto = false
    limparTimers()
    desligarTeclado()
    btnFechar.removeEventListener('click', onClickFechar)
    fundo.removeEventListener('click', onClickFundo)
    fundo.remove()
  }

  return {
    get aberto() {
      return estaAberto
    },
    abrir,
    atualizar,
    fechar,
    liberar,
  }
}
