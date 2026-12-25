// Ecrãs e HUD da casa do Porto das Velas (O Segredo das Oito Ilhas):
// Mochila (24 lugares + peixes/conchas), Baú (2 lados + Guardar tudo), Cozinha (panela 3 lugares
// + 6 receitas) e Bancada (3 armas equipadas + setas + melhoria).
// Feito para leitura fácil por crianças: imagens grandes, pouco texto, rato e teclado,
// zero innerHTML com dados da gravação e zero temporizadores presos ao fechar/desligar.
import './paineis.css'
import { CABE, COMIDA, ITENS, LUGARES, RECEITAS } from './regras.js'
import { TIPOS_ARMA, nivelMaximoDe, porTipoNivel } from '../armas/catalogo.js'

const EFEITO_DURA_PADRAO = {
  vento: 60, mola: 60, brilho: 90, ima: 60, pluma: 60, cores: 90,
  bolhas: 75, estrelas: 75, pequeno: 75, brasas: 75, neve: 75, gigante: 75,
}

const NOME_ILHA = {
  porto: 'Porto das Velas',
  forte: 'Forte da Ressaca',
  valdora: 'Reino de Valdora',
  floresta: 'Floresta dos Antigos',
  forja: 'Coração Vulcânico',
  geada: 'Cordilheira de Cristal',
  celeste: 'Arquipélago Celestial',
  ecos: 'Deserto dos Ecos',
  viagem: 'Pratos da viagem',
}

const ORDEM_ILHAS = [
  'porto', 'forte', 'valdora', 'floresta', 'forja', 'geada', 'celeste', 'ecos', 'viagem',
]

// Desenhos SVG estáticos (sem emojis e sem nenhum dado externo interpolado)
const SVGS = {
  saco: '<svg viewBox="0 0 64 64" fill="none" stroke="#4f2d18" stroke-width="3" stroke-linejoin="round"><path fill="#d8b67c" d="M20 20c-8 6-12 18-10 28 2 8 11 11 22 11s20-3 22-11c2-10-2-22-10-28Z"/><path fill="#c49a5c" d="M21 10h22l-4 10H25Z"/><path stroke="#a8463c" stroke-width="4" d="M20 21h24"/></svg>',
  fechar: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M8 8l16 16M24 8L8 24"/></svg>',
  setaEsq: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L10 16l10 10"/></svg>',
  setaDir: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6l10 10-10 10"/></svg>',
  estrelaCheia: '<svg viewBox="0 0 32 32"><path fill="#e8b64a" stroke="#7a4a2c" stroke-width="2" stroke-linejoin="round" d="M16 3l4 8 9 1-6.5 6.3 1.5 8.7L16 22.8 8 27l1.5-8.7L3 12l9-1Z"/></svg>',
  estrelaVazia: '<svg viewBox="0 0 32 32"><path fill="#e5cfa2" stroke="#9e7446" stroke-width="2" stroke-linejoin="round" d="M16 3l4 8 9 1-6.5 6.3 1.5 8.7L16 22.8 8 27l1.5-8.7L3 12l9-1Z"/></svg>',
  lagosta: '<svg viewBox="0 0 64 64" fill="#cf3b2e" stroke="#5b221c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path fill="none" d="M27 20C24 10 18 6 12 6M37 20c3-10 9-14 15-14M24 34l-9 4M24 40l-8 6M40 34l9 4M40 40l8 6"/><path d="M22 28C10 28 6 20 8 12c4 1 6 4 7 7 2-3 5-4 8-3 1 5-1 8-4 9ZM42 28c12 0 16-8 14-16-4 1-6 4-7 7-2-3-5-4-8-3-1 5 1 8 4 9Z"/><path d="M32 16c7 0 11 6 11 14 0 9-4 18-6 24H27c-2-6-6-15-6-24 0-8 4-14 11-14Z"/><path d="M27 54l-6 6h22l-6-6Z"/><path fill="none" d="M23 38h18M25 46h14"/><circle cx="28" cy="25" r="2" fill="#2a1512"/><circle cx="36" cy="25" r="2" fill="#2a1512"/></svg>',
  pecaChefe: '<svg viewBox="0 0 48 48" fill="none" stroke="#5c3318" stroke-width="2.5" stroke-linejoin="round"><path fill="#e8b64a" d="M24 5l15 9v20l-15 9-15-9V14Z"/><circle cx="24" cy="24" r="7" fill="#3f6f96"/></svg>',
  arma: '<svg viewBox="0 0 64 64" fill="none" stroke="#4f2d18" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 50L48 16"/><path fill="#3f6f96" d="M40 12l12 0 0 12-6-6Z"/><circle cx="14" cy="50" r="5" fill="#e8b64a"/></svg>',
  // Efeitos dos pratos
  ef_vento: '<svg viewBox="0 0 48 48" fill="none" stroke="#3f6f96" stroke-width="4" stroke-linecap="round"><path d="M6 18h24a6 6 0 1 0-6-6M6 26h32a5 5 0 1 1-5 5M10 34h16"/></svg>',
  ef_mola: '<svg viewBox="0 0 48 48" fill="none" stroke="#a8463c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 38h24M14 32l20-6-20-6 20-6-10-5"/></svg>',
  ef_brilho: '<svg viewBox="0 0 48 48" fill="#e8b64a" stroke="#7a4a2c" stroke-width="2.5" stroke-linejoin="round"><path d="M24 5l5 13 14 6-14 6-5 13-5-13-14-6 14-6Z"/></svg>',
  ef_ima: '<svg viewBox="0 0 48 48" fill="none" stroke="#a8463c" stroke-width="5" stroke-linecap="round"><path d="M13 12v14a11 11 0 0 0 22 0V12"/><path stroke="#3f6f96" d="M13 10v6M35 10v6"/></svg>',
  ef_pluma: '<svg viewBox="0 0 48 48" fill="none" stroke="#3f6f96" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path fill="#f6e6c0" d="M38 10C22 10 12 22 10 38c14-2 26-10 28-28Z"/><path d="M10 38L34 14"/></svg>',
  ef_cores: '<svg viewBox="0 0 48 48" fill="none" stroke-width="4.5" stroke-linecap="round"><path stroke="#a8463c" d="M8 34a16 16 0 0 1 32 0"/><path stroke="#e8b64a" d="M13 34a11 11 0 0 1 22 0"/><path stroke="#3f6f96" d="M18 34a6 6 0 0 1 12 0"/></svg>',
  ef_bolhas: '<svg viewBox="0 0 48 48" fill="none" stroke="#3f6f96" stroke-width="3"><circle cx="19" cy="28" r="9" fill="#d8edf6"/><circle cx="32" cy="18" r="6" fill="#d8edf6"/><circle cx="29" cy="34" r="4" fill="#d8edf6"/></svg>',
  ef_estrelas: '<svg viewBox="0 0 48 48" fill="#e8b64a" stroke="#7a4a2c" stroke-width="2.2" stroke-linejoin="round"><path d="M24 6l4 10 11 1-8 7 2 11-9-5-9 5 2-11-8-7 11-1Z"/></svg>',
  ef_pequeno: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.6"><path fill="#a8463c" d="M10 26c0-9 6-14 14-14s14 5 14 14H10Z"/><rect x="19" y="26" width="10" height="12" rx="3" fill="#f6e6c0"/></svg>',
  ef_brasas: '<svg viewBox="0 0 48 48" fill="#e87a30" stroke="#7a2c1c" stroke-width="2.5" stroke-linejoin="round"><path d="M24 7c7 8 12 14 12 22a12 12 0 1 1-24 0c0-6 3-11 7-15 0 4 2 6 5 6 0-5 1-9 0-13Z"/></svg>',
  ef_neve: '<svg viewBox="0 0 48 48" fill="none" stroke="#3f6f96" stroke-width="3.2" stroke-linecap="round"><path d="M24 8v32M10 16l28 16M38 16L10 32"/></svg>',
  ef_gigante: '<svg viewBox="0 0 48 48" fill="none" stroke="#7a4a2c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M24 38V10M14 20l10-10 10 10"/></svg>',
  // Pratos (usados cheios ou em silhueta)
  pr_espetinho: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5" stroke-linecap="round"><path d="M8 40L40 8"/><ellipse cx="18" cy="30" rx="6" ry="4" transform="rotate(-45 18 30)" fill="#3f6f96"/><ellipse cx="26" cy="22" rx="6" ry="4" transform="rotate(-45 26 22)" fill="#e8b64a"/><ellipse cx="33" cy="15" rx="5" ry="3.5" transform="rotate(-45 33 15)" fill="#a8463c"/></svg>',
  pr_salada: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5"><path fill="#3f6f96" d="M8 24h32c-2 11-9 16-16 16S10 35 8 24Z"/><circle cx="17" cy="20" r="6" fill="#a8463c"/><circle cx="26" cy="17" r="6" fill="#e8b64a"/><circle cx="33" cy="21" r="5" fill="#5e8d46"/></svg>',
  pr_moqueca: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5"><path fill="#a8463c" d="M7 22h34c-1 12-8 17-17 17S8 34 7 22Z"/><ellipse cx="24" cy="22" rx="17" ry="5" fill="#e8b64a"/><path stroke="#7a4a2c" stroke-linecap="round" d="M18 13c0-4 3-4 3-7M27 12c0-4 3-4 3-7"/></svg>',
  pr_assado: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5"><ellipse cx="24" cy="32" rx="18" ry="8" fill="#d7be8f"/><path fill="#a8463c" d="M12 28c0-9 6-14 13-14 8 0 12 6 12 13 0 4-5 7-13 7s-12-2-12-6Z"/><path stroke="#f6e6c0" stroke-width="3" d="M35 23h7"/></svg>',
  pr_suco: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5" stroke-linejoin="round"><path fill="#e8b64a" d="M14 14h20l-3 26H17Z"/><path d="M28 14l5-8"/><circle cx="15" cy="14" r="5" fill="#5e8d46"/></svg>',
  pr_bolo: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5" stroke-linejoin="round"><path fill="#f6e6c0" d="M10 22h28v16H10Z"/><path fill="#a8463c" d="M10 22c0-5 6-8 14-8s14 3 14 8H10Z"/><path stroke="#3f6f96" stroke-width="3" d="M10 30h28"/><circle cx="24" cy="12" r="3" fill="#e8b64a"/></svg>',
  pr_caldo: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5"><path fill="#3f6f96" d="M7 22h34c-1 12-8 17-17 17S8 34 7 22Z"/><ellipse cx="24" cy="22" rx="17" ry="5" fill="#4f9468"/><circle cx="19" cy="13" r="3" fill="#a8d8ec"/><circle cx="29" cy="11" r="2.5" fill="#a8d8ec"/></svg>',
  pr_torta: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5" stroke-linejoin="round"><path fill="#e8b64a" d="M8 26l16-14 16 14v11H8Z"/><path fill="#c88636" d="M8 26h32v5H8Z"/><circle cx="24" cy="18" r="3" fill="#a8463c"/></svg>',
  pr_ensopado: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5"><path fill="#7a4a2c" d="M8 23h32c-1 11-8 16-16 16S9 34 8 23Z"/><ellipse cx="24" cy="23" rx="16" ry="5" fill="#c47a44"/><path fill="#a8463c" d="M18 19c0-4 3-6 6-6s6 2 6 6Z"/></svg>',
  pr_churrasco: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5" stroke-linecap="round"><path d="M9 38L39 10"/><ellipse cx="21" cy="27" rx="8" ry="5" transform="rotate(-42 21 27)" fill="#a8463c"/><path fill="#d83c28" d="M30 14c4 1 6 4 5 8-3 1-6-1-7-4Z"/></svg>',
  pr_geleia: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5" stroke-linejoin="round"><rect x="13" y="16" width="22" height="23" rx="6" fill="#5e3a7a"/><rect x="15" y="10" width="18" height="6" rx="2" fill="#e8b64a"/><circle cx="24" cy="27" r="4" fill="#d8e8f8"/></svg>',
  pr_suspiro: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5"><ellipse cx="24" cy="34" rx="16" ry="5" fill="#3f6f96"/><path fill="#fff8ea" d="M12 31c0-6 4-10 9-10 1-5 7-7 11-3 5 1 7 6 5 13Z"/></svg>',
  pr_doce: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5"><ellipse cx="24" cy="34" rx="16" ry="5" fill="#d8be88"/><circle cx="18" cy="27" r="6" fill="#8e4a24"/><circle cx="30" cy="27" r="6" fill="#8e4a24"/><circle cx="24" cy="19" r="6" fill="#c8863c"/></svg>',
  pr_viagem: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5" stroke-linejoin="round"><path fill="#e8b64a" d="M9 24h30v14H9Z"/><path fill="#3f6f96" d="M9 24c0-6 6-10 15-10s15 4 15 10Z"/><circle cx="17" cy="21" r="3" fill="#a8463c"/><circle cx="24" cy="18" r="3" fill="#e8b64a"/><circle cx="31" cy="21" r="3" fill="#5e3a7a"/></svg>',
  // Fallback de itens caso `icones[tipo]` falte
  it_padrao: '<svg viewBox="0 0 48 48" fill="none" stroke="#5b341c" stroke-width="2.6"><circle cx="24" cy="26" r="14" fill="#e8b64a"/></svg>',
  it_peixe: '<svg viewBox="0 0 48 48" fill="none" stroke="#2f4f6b" stroke-width="2.6" stroke-linejoin="round"><path fill="#3f6f96" d="M8 24c7-11 19-11 26-3l8-6v18l-8-6c-7 8-19 8-26-3Z"/><circle cx="16" cy="22" r="2.2" fill="#f6e6c0"/></svg>',
  it_concha: '<svg viewBox="0 0 48 48" fill="none" stroke="#6d3a2c" stroke-width="2.5" stroke-linejoin="round"><path fill="#e8cfa2" d="M24 10c11 0 17 8 15 19-2 6-8 9-15 9s-13-3-15-9C7 18 13 10 24 10Z"/><path d="M24 38V11M24 38l-9-22M24 38l9-22"/></svg>',
  it_madeira: '<svg viewBox="0 0 48 48" fill="none" stroke="#4a2a14" stroke-width="2.5" stroke-linejoin="round"><path fill="#8e5b38" d="M8 22l30-8 3 9-30 8Z"/><path fill="#7a4a2c" d="M9 30l30-4 1 9-30 4Z"/><path stroke="#d8b67c" stroke-width="3" d="M22 17v21M29 15v22"/></svg>',
  it_alga: '<svg viewBox="0 0 48 48" fill="none" stroke="#1e523a" stroke-width="3" stroke-linecap="round"><path d="M16 40c-4-9 4-15 0-26M24 40c4-10-4-16 0-28M32 40c-4-8 4-14 1-24"/></svg>',
  it_queijo: '<svg viewBox="0 0 48 48" fill="none" stroke="#6b4218" stroke-width="2.5" stroke-linejoin="round"><path fill="#eab848" d="M8 32l24-18 8 10v12H8Z"/><circle cx="22" cy="29" r="3" fill="#b87c24"/><circle cx="31" cy="26" r="2.5" fill="#b87c24"/></svg>',
  it_cogumelo: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5"><path fill="#b84632" d="M10 25c0-9 6-14 14-14s14 5 14 14H10Z"/><rect x="19" y="25" width="10" height="14" rx="4" fill="#f6e6c0"/><circle cx="19" cy="18" r="2.5" fill="#f6e6c0"/><circle cx="28" cy="17" r="2.5" fill="#f6e6c0"/></svg>',
  it_pimenta: '<svg viewBox="0 0 48 48" fill="none" stroke="#5a1c14" stroke-width="2.5" stroke-linecap="round"><path fill="#c83024" d="M14 16c6-2 16 4 22 14 2 4-1 8-6 6-9-4-17-9-19-16Z"/><path stroke="#3d7a32" stroke-width="3.5" d="M14 16c-2-4-1-7 2-9"/></svg>',
  it_amora: '<svg viewBox="0 0 48 48" fill="#462b68" stroke="#261638" stroke-width="2.2"><circle cx="24" cy="22" r="5"/><circle cx="18" cy="26" r="5"/><circle cx="30" cy="26" r="5"/><circle cx="21" cy="33" r="5"/><circle cx="27" cy="33" r="5"/><path fill="none" stroke="#3d7a32" stroke-width="3" d="M19 15l5 3 5-3M24 12v5"/></svg>',
  it_nuvem: '<svg viewBox="0 0 48 48" fill="#fff8ec" stroke="#7a6852" stroke-width="2.5"><path d="M12 34h24a8 8 0 0 0 1-16 10 10 0 0 0-19-2 8 8 0 0 0-6 18Z"/></svg>',
  it_tamara: '<svg viewBox="0 0 48 48" fill="none" stroke="#4f2a14" stroke-width="2.4"><path stroke="#b88844" stroke-width="3" d="M14 12c6 2 14 2 20 0"/><ellipse cx="18" cy="27" rx="5.5" ry="9" fill="#884420"/><ellipse cx="30" cy="27" rx="5.5" ry="9" fill="#884420"/><ellipse cx="24" cy="31" rx="5.5" ry="8.5" fill="#a2582c"/></svg>',
}

const parserSvg = typeof DOMParser !== 'undefined' ? new DOMParser() : null

function criarSvg(chave, classe = '') {
  const txt = SVGS[chave] || SVGS.it_padrao
  let el
  if (parserSvg) {
    const doc = parserSvg.parseFromString(txt.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml')
    el = document.importNode(doc.documentElement, true)
  } else {
    el = document.createElement('span')
  }
  if (classe) el.setAttribute('class', classe)
  el.setAttribute('aria-hidden', 'true')
  return el
}

function chavePratoSvg(idReceita) {
  const id = String(idReceita || '').toLowerCase()
  if (SVGS[`pr_${id}`]) return `pr_${id}`
  if (/caldo|mare/.test(id)) return 'pr_caldo'
  if (/viagem|ilhas/.test(id)) return 'pr_viagem'
  if (/torta|feira/.test(id)) return 'pr_torta'
  if (/ensopado|raiz/.test(id)) return 'pr_ensopado'
  if (/churrasco|vulcao/.test(id)) return 'pr_churrasco'
  if (/geleia|neve/.test(id)) return 'pr_geleia'
  if (/suspiro|nuvem/.test(id)) return 'pr_suspiro'
  if (/doce|dunas/.test(id)) return 'pr_doce'
  return 'pr_moqueca'
}

function criarPratoSvg(idReceita, silhueta = false) {
  const el = criarSvg(chavePratoSvg(idReceita), silhueta ? 'cp-silhueta' : '')
  if (silhueta && el.querySelectorAll) {
    el.querySelectorAll('*').forEach((n) => {
      if (n.getAttribute('fill') && n.getAttribute('fill') !== 'none') n.setAttribute('fill', '#4b3120')
      if (n.getAttribute('stroke')) n.setAttribute('stroke', '#362114')
    })
  }
  return el
}

function criarNo(tag, classe = '', texto = '') {
  const el = document.createElement(tag)
  if (classe) el.className = classe
  if (texto) el.textContent = texto
  return el
}

function criarIconeItem(tipo, icones) {
  const url = icones && typeof icones[tipo] === 'string' ? icones[tipo] : ''
  if (url) {
    const img = document.createElement('img')
    img.src = url
    img.alt = ''
    img.setAttribute('aria-hidden', 'true')
    return img
  }
  return criarSvg(SVGS[`it_${tipo}`] ? `it_${tipo}` : 'it_padrao')
}

function modoCalmo() {
  return Boolean(document.body && document.body.classList.contains('calmo'))
}

/** Cria e controla o HUD e os 4 ecrãs da casa (Porto das Velas e demais ilhas). */
export function criarPaineis(raiz, { mochila, armas, icones = {}, aoCozinhar, aoMelhorar, som, ilha = 'porto' } = {}) {
  const ilhaAtual = typeof ilha === 'string' && ilha ? ilha : 'porto'
  const cont = criarNo('div', 'cp-raiz')
  raiz.appendChild(cont)

  // === 1. HUD PERMANENTE ===
  const efeitosEl = criarNo('div', 'cp-efeitos')
  efeitosEl.setAttribute('aria-live', 'polite')

  const pedidoEl = criarNo('div', 'cp-pedido')
  pedidoEl.hidden = true

  const topoDir = criarNo('div', 'cp-topo-dir')
  const recHud = criarNo('div', 'cp-recursos-hud')
  const chipPeixe = criarNo('span', 'cp-rec-chip')
  chipPeixe.append(criarIconeItem('peixe', icones))
  const numPeixeHud = criarNo('span', '', '0')
  chipPeixe.append(numPeixeHud)

  const chipConcha = criarNo('span', 'cp-rec-chip')
  chipConcha.append(criarIconeItem('concha', icones))
  const numConchaHud = criarNo('span', '', '0')
  chipConcha.append(numConchaHud)
  recHud.append(chipPeixe, chipConcha)

  const btnSaco = criarNo('button', 'cp-saco')
  btnSaco.type = 'button'
  btnSaco.setAttribute('role', 'button')
  btnSaco.setAttribute('aria-label', 'Abrir mochila')
  const numSaco = criarNo('span', 'cp-saco-num', `0/${CABE}`)
  btnSaco.append(criarSvg('saco'), numSaco)
  btnSaco.addEventListener('click', () => {
    if (aberto === 'mochila') fechar()
    else abrir('mochila')
  })
  topoDir.append(recHud, btnSaco)

  const dicaEl = criarNo('div', 'cp-dica')
  dicaEl.hidden = true
  const dicaCap = criarNo('span', 'cp-tecla-cap')
  const dicaTxt = criarNo('span')
  dicaEl.append(dicaCap, dicaTxt)

  // === 2. MODAL DOS 4 ECRÃS ===
  const fundo = criarNo('div', 'cp-fundo')
  fundo.hidden = true
  const quadro = criarNo('div', 'cp-quadro')
  quadro.setAttribute('role', 'dialog')
  quadro.setAttribute('aria-modal', 'true')
  const papel = criarNo('div', 'cp-papel')

  const cab = criarNo('div', 'cp-cab')
  const cabEsq = criarNo('div', 'cp-cab-esq')
  const tituloEl = criarNo('h2', 'cp-titulo')
  const contTag = criarNo('span', 'cp-cont-tag')
  cabEsq.append(tituloEl, contTag)

  const btnFechar = criarNo('button', 'cp-fechar')
  btnFechar.type = 'button'
  btnFechar.setAttribute('role', 'button')
  btnFechar.setAttribute('aria-label', 'Fechar')
  btnFechar.setAttribute('data-foco', '1')
  btnFechar.append(criarSvg('fechar'))
  btnFechar.addEventListener('click', () => fechar())
  cab.append(cabEsq, btnFechar)

  const corpo = criarNo('div', 'cp-corpo')
  papel.append(cab, corpo)
  quadro.append(papel)
  fundo.append(quadro)

  fundo.addEventListener('click', (e) => {
    if (e.target === fundo) fechar()
  })

  cont.append(efeitosEl, pedidoEl, topoDir, dicaEl, fundo)

  // === ESTADO INTERNO E GESTÃO SEGURA DE TEMPORIZADORES ===
  let aberto = ''
  let teclaAbriu = ''
  let abriuTs = 0
  let ultimoCode = ''
  let ultimoCodeTs = 0
  let panela = []
  let retornoCozinha = null // { tipo: 'ok'|'mistura'|'lenha', ... }
  let armaIdx = 0 // índice na lista ordenada (equipadas primeiro, depois restantes)
  let desligado = false

  const timersModal = new Set()
  const timersHud = new Set()
  const voosAtivos = new Set()
  const efeitosNos = new Map()
  const efeitosMax = new Map()

  function agendar(fn, ms, deModal = true) {
    if (desligado) return 0
    const conjunto = deModal ? timersModal : timersHud
    const id = setTimeout(() => {
      conjunto.delete(id)
      if (!desligado) fn()
    }, ms)
    conjunto.add(id)
    return id
  }

  function limparTimers(conjunto) {
    for (const id of conjunto) clearTimeout(id)
    conjunto.clear()
  }

  function limparVoos() {
    for (const v of voosAtivos) v.remove()
    voosAtivos.clear()
  }

  // Regista a tecla recente usada para abrir o ecrã (para fechar com a mesma tecla!)
  function onKeyCapture(e) {
    ultimoCode = e.code || ''
    ultimoCodeTs = performance.now()
  }
  window.addEventListener('keydown', onKeyCapture, true)

  function atualizarSacoHud() {
    if (!mochila) return
    numSaco.textContent = `${mochila.cheia}/${CABE}`
    const r = armas?.recursos || { peixes: 0, conchas: 0 }
    numPeixeHud.textContent = String(r.peixes ?? 0)
    numConchaHud.textContent = String(r.conchas ?? 0)
  }

  function voarIcone(tipo, deRect, paraRect, deModal = true) {
    if (modoCalmo() || !deRect || !paraRect) return
    const v = criarNo('div', 'cp-voo')
    v.append(criarIconeItem(tipo, icones))
    const x0 = deRect.left + deRect.width * 0.5 - 24
    const y0 = deRect.top + deRect.height * 0.5 - 24
    const x1 = paraRect.left + paraRect.width * 0.5 - 24
    const y1 = paraRect.top + paraRect.height * 0.5 - 24
    v.style.left = `${x0}px`
    v.style.top = `${y0}px`
    v.style.transform = 'translate(0px, 0px) scale(1)'
    cont.appendChild(v)
    voosAtivos.add(v)
    requestAnimationFrame(() => {
      v.style.transform = `translate(${x1 - x0}px, ${y1 - y0}px) scale(0.72)`
      v.style.opacity = '0.2'
    })
    agendar(() => {
      v.remove()
      voosAtivos.delete(v)
    }, 380, deModal)
  }

  function listarArmasOrdenadas() {
    const eq = armas?.espacos || ['cana', 'arpao', 'lanca']
    const resto = TIPOS_ARMA.filter((t) => !eq.includes(t))
    return [...eq, ...resto]
  }

  function focarPrimeiro(sel = '') {
    const cand = sel ? quadro.querySelector(sel) : null
    const alvo = (cand && !cand.disabled)
      ? cand
      : (corpo.querySelector('button[data-foco="1"]:not(:disabled)') || btnFechar)
    alvo?.focus({ preventScroll: true })
  }

  // ==================== DESENHO DOS 4 ECRÃS ====================

  function desenharMochila() {
    tituloEl.textContent = 'Mochila'
    contTag.textContent = `${mochila.cheia} / ${CABE}`
    contTag.hidden = false

    const topo = criarNo('div', 'cp-mochila-topo')
    const rec = criarNo('div', 'cp-mochila-rec')
    const r = armas?.recursos || { peixes: 0, conchas: 0 }

    const bPeixe = criarNo('div', 'cp-rec-grande')
    bPeixe.append(criarIconeItem('peixe', icones), criarNo('span', '', String(r.peixes ?? 0)))
    bPeixe.setAttribute('aria-label', `Peixes: ${r.peixes ?? 0}`)

    const bConcha = criarNo('div', 'cp-rec-grande')
    bConcha.append(criarIconeItem('concha', icones), criarNo('span', '', String(r.conchas ?? 0)))
    bConcha.setAttribute('aria-label', `Conchas: ${r.conchas ?? 0}`)

    rec.append(bPeixe, bConcha)
    const legenda = criarNo('span', 'cp-legenda', 'Sempre com você')
    topo.append(rec, legenda)

    const grade = criarNo('div', 'cp-grade-24')
    const entradas = Object.entries(mochila.mochila || {}).filter(([, n]) => n > 0)

    for (let i = 0; i < CABE; i++) {
      const par = entradas[i]
      if (par) {
        const [tipo, qtd] = par
        const info = ITENS[tipo]
        const btn = criarNo('button', 'cp-slot')
        btn.type = 'button'
        btn.setAttribute('role', 'button')
        btn.setAttribute('data-foco', '1')
        btn.setAttribute('aria-label', `${info?.nome || tipo}: ${qtd}`)
        btn.append(criarIconeItem(tipo, icones), criarNo('span', 'cp-badge', String(qtd)))
        btn.addEventListener('focus', () => { legenda.textContent = `${info?.nome || tipo} · ${qtd}` })
        btn.addEventListener('click', () => {
          legenda.textContent = `${info?.nome || tipo} · ${qtd}`
          som?.('toque')
        })
        grade.append(btn)
      } else {
        const vazio = criarNo('div', 'cp-slot vazio')
        vazio.setAttribute('aria-hidden', 'true')
        grade.append(vazio)
      }
    }

    corpo.append(topo, grade)
  }

  function desenharBau(focoTipo = '') {
    tituloEl.textContent = 'Baú'
    contTag.hidden = true

    const cols = criarNo('div', 'cp-bau-colunas')

    // Lado esquerdo: Mochila
    const ladoEsq = criarNo('div', 'cp-lado-box')
    const cabE = criarNo('div', 'cp-lado-cab')
    cabE.append(criarNo('span', '', 'Mochila'), criarNo('span', '', `${mochila.cheia}/${CABE}`))
    const gradeM = criarNo('div', 'cp-grade-lado')
    const itensM = Object.entries(mochila.mochila || {}).filter(([t, n]) => n > 0 && !ITENS[t]?.recurso)
    for (let i = 0; i < Math.max(8, itensM.length); i++) {
      const par = itensM[i]
      if (par) {
        const [tipo, qtd] = par
        const btn = criarNo('button', 'cp-slot')
        btn.type = 'button'
        btn.setAttribute('role', 'button')
        btn.setAttribute('data-foco', '1')
        btn.setAttribute('data-bau-m', tipo)
        btn.setAttribute('aria-label', `Guardar ${ITENS[tipo]?.nome || tipo} (${qtd})`)
        btn.append(criarIconeItem(tipo, icones), criarNo('span', 'cp-badge', String(qtd)))
        btn.addEventListener('click', () => {
          const deR = btn.getBoundingClientRect()
          const paraR = ladoDir.getBoundingClientRect()
          if (mochila.guardar(tipo, 1) > 0) {
            som?.('guardar')
            voarIcone(tipo, deR, paraR, true)
            atualizarSacoHud()
            redesenhar(`[data-bau-m="${tipo}"]`)
          }
        })
        gradeM.append(btn)
      } else {
        const v = criarNo('div', 'cp-slot vazio')
        v.setAttribute('aria-hidden', 'true')
        gradeM.append(v)
      }
    }
    ladoEsq.append(cabE, gradeM)

    // Lado direito: Baú
    const ladoDir = criarNo('div', 'cp-lado-box')
    const totalBau = Object.values(mochila.bau || {}).reduce((a, b) => a + b, 0)
    const cabD = criarNo('div', 'cp-lado-cab')
    cabD.append(criarNo('span', '', 'Baú'), criarNo('span', '', String(totalBau)))
    const gradeB = criarNo('div', 'cp-grade-lado')
    const itensB = Object.entries(mochila.bau || {}).filter(([t, n]) => n > 0 && !ITENS[t]?.recurso)
    for (let i = 0; i < Math.max(8, itensB.length); i++) {
      const par = itensB[i]
      if (par) {
        const [tipo, qtd] = par
        const btn = criarNo('button', 'cp-slot')
        btn.type = 'button'
        btn.setAttribute('role', 'button')
        btn.setAttribute('data-foco', '1')
        btn.setAttribute('data-bau-b', tipo)
        btn.setAttribute('aria-label', `Pegar ${ITENS[tipo]?.nome || tipo} (${qtd})`)
        btn.append(criarIconeItem(tipo, icones), criarNo('span', 'cp-badge', String(qtd)))
        btn.addEventListener('click', () => {
          if (mochila.livre <= 0) {
            cheio()
            return
          }
          const deR = btn.getBoundingClientRect()
          const paraR = ladoEsq.getBoundingClientRect()
          if (mochila.tirar(tipo, 1) > 0) {
            som?.('pegar')
            voarIcone(tipo, deR, paraR, true)
            atualizarSacoHud()
            redesenhar(`[data-bau-b="${tipo}"]`)
          }
        })
        gradeB.append(btn)
      } else {
        const v = criarNo('div', 'cp-slot vazio')
        v.setAttribute('aria-hidden', 'true')
        gradeB.append(v)
      }
    }
    ladoDir.append(cabD, gradeB)
    cols.append(ladoEsq, ladoDir)

    const rodape = criarNo('div', 'cp-bau-rodape')
    const nota = criarNo('span', 'cp-legenda', 'Toque em um item para passar. Peixes e conchas ficam com você.')
    const btnTudo = criarNo('button', 'cp-btn-acao', 'Guardar tudo')
    btnTudo.type = 'button'
    btnTudo.setAttribute('role', 'button')
    btnTudo.setAttribute('data-foco', '1')
    btnTudo.setAttribute('aria-label', 'Guardar tudo no baú')
    btnTudo.disabled = mochila.cheia <= 0
    btnTudo.addEventListener('click', () => {
      const amostra = Object.keys(mochila.mochila || {}).slice(0, 4)
      const deR = ladoEsq.getBoundingClientRect()
      const paraR = ladoDir.getBoundingClientRect()
      if (mochila.guardarTudo() > 0) {
        som?.('guardar')
        amostra.forEach((tp, idx) => agendar(() => voarIcone(tp, deR, paraR, true), idx * 55, true))
        atualizarSacoHud()
        redesenhar()
      }
    })
    rodape.append(nota, btnTudo)
    corpo.append(cols, rodape)
    if (focoTipo) focarPrimeiro(focoTipo)
  }

  function desenharCozinha(selFoco = '') {
    tituloEl.textContent = 'Cozinha'
    // No Porto conta só os 6 pratos do Porto; nas outras ilhas mostra o progresso geral do caderno
    if (ilhaAtual === 'porto') {
      const recPorto = RECEITAS.filter((r) => (r.ilha || 'porto') === 'porto')
      const descPorto = recPorto.filter((r) => mochila.receitas.includes(r.id)).length
      contTag.textContent = `${descPorto} / ${recPorto.length}`
    } else {
      contTag.textContent = `${mochila.receitas.length} / ${RECEITAS.length}`
    }
    contTag.hidden = false

    const grid = criarNo('div', 'cp-cozinha-grid')
    const esq = criarNo('div', 'cp-fogao-area')

    // Topo: panela com 3 lugares + indicador de madeira (lenha)
    const pTopo = criarNo('div', 'cp-panela-topo')
    const pBox = criarNo('div', 'cp-panela-box')
    if (retornoCozinha?.tipo === 'mistura' && retornoCozinha.animar) pBox.classList.add('abana')

    const pLugares = criarNo('div', 'cp-panela-lugares')
    for (let i = 0; i < LUGARES; i++) {
      const tipo = panela[i]
      if (tipo) {
        const b = criarNo('button', 'cp-slot')
        b.type = 'button'
        b.setAttribute('role', 'button')
        b.setAttribute('data-foco', '1')
        b.setAttribute('aria-label', `Tirar ${ITENS[tipo]?.nome || tipo} da panela`)
        b.append(criarIconeItem(tipo, icones))
        if (retornoCozinha?.tipo === 'mistura' && retornoCozinha.animar) b.classList.add('salta-fora')
        b.addEventListener('click', () => {
          panela.splice(i, 1)
          retornoCozinha = null
          som?.('toque')
          redesenhar()
        })
        pLugares.append(b)
      } else {
        const v = criarNo('div', 'cp-slot vazio')
        v.setAttribute('aria-hidden', 'true')
        pLugares.append(v)
      }
    }
    pBox.append(pLugares)

    const lenhaBox = criarNo('div', 'cp-lenha-box')
    const qtdLenha = mochila.tem('madeira')
    lenhaBox.append(criarIconeItem('madeira', icones), criarNo('span', '', String(qtdLenha)))
    lenhaBox.setAttribute('aria-label', `Madeira para o fogo: ${qtdLenha}`)
    if (retornoCozinha?.tipo === 'lenha') lenhaBox.classList.add('pisca')

    pTopo.append(pBox, lenhaBox)

    // Área de retorno (prato pronto, quase com bolinhas, ou falta madeira)
    let areaRet
    if (retornoCozinha?.tipo === 'ok') {
      const r = retornoCozinha.receita
      areaRet = criarNo('div', 'cp-prato-pronto')
      const ico = criarNo('div', 'cp-prato-pronto-ico')
      ico.append(criarPratoSvg(r.id, false))
      const txt = criarNo('div')
      txt.append(criarNo('h4', '', r.nome), criarNo('p', '', r.diz))
      areaRet.append(ico, txt)
    } else {
      areaRet = criarNo('div', 'cp-coz-retorno')
      if (retornoCozinha?.tipo === 'mistura') {
        const bolas = criarNo('span', 'cp-bolas-certos')
        const totalB = Math.max(2, retornoCozinha.total || 2)
        for (let i = 0; i < totalB; i++) {
          const b = criarNo('span', i < retornoCozinha.certos ? 'cp-bola-c acesa' : 'cp-bola-c')
          bolas.append(b)
        }
        areaRet.append(bolas, criarNo('span', '', 'Quase! Tente outra mistura'))
      } else if (retornoCozinha?.tipo === 'lenha') {
        areaRet.append(criarNo('span', '', 'Precisa de madeira para o fogo!'))
      } else {
        areaRet.append(criarNo('span', '', 'Escolha 2 ou 3 ingredientes'))
      }
    }

    // Grade de ingredientes disponíveis (base + ilha atual + qualquer ingrediente trazido de outra ilha)
    const ingsVisiveis = COMIDA.filter((tipo) => {
      const ilh = ITENS[tipo]?.ilha
      return !ilh || ilh === 'porto' || ilh === ilhaAtual || mochila.tem(tipo) > 0 || panela.includes(tipo)
    })
    const ingGrade = criarNo('div', ingsVisiveis.length > 8 ? 'cp-ing-grade muitos' : 'cp-ing-grade')
    for (const tipo of ingsVisiveis) {
      const naPanela = panela.filter((x) => x === tipo).length
      const disp = Math.max(0, mochila.tem(tipo) - naPanela)
      const btn = criarNo('button', 'cp-slot')
      btn.type = 'button'
      btn.setAttribute('role', 'button')
      btn.setAttribute('data-foco', '1')
      btn.setAttribute('data-ing', tipo)
      btn.setAttribute('aria-label', `Colocar ${ITENS[tipo]?.nome || tipo} (${disp})`)
      btn.disabled = disp <= 0 || panela.length >= LUGARES
      btn.append(criarIconeItem(tipo, icones), criarNo('span', 'cp-badge', String(disp)))
      btn.addEventListener('click', () => {
        if (panela.length >= LUGARES || disp <= 0) return
        panela.push(tipo)
        retornoCozinha = null
        som?.('toque')
        redesenhar(`[data-ing="${tipo}"]`)
      })
      ingGrade.append(btn)
    }

    // Botão grande Cozinhar (só ativo com 2 ou 3 ingredientes!)
    const btnCoz = criarNo('button', 'cp-btn-acao quente', 'Cozinhar')
    btnCoz.type = 'button'
    btnCoz.setAttribute('role', 'button')
    btnCoz.setAttribute('data-foco', '1')
    btnCoz.setAttribute('data-coz-btn', '1')
    btnCoz.setAttribute('aria-label', 'Cozinhar')
    btnCoz.disabled = panela.length < 2 || panela.length > LUGARES
    btnCoz.addEventListener('click', () => {
      const lista = [...panela]
      const res = typeof aoCozinhar === 'function' ? aoCozinhar(lista) : mochila.cozinhar(lista)
      atualizarSacoHud()
      if (res?.ok) {
        panela = []
        retornoCozinha = { tipo: 'ok', receita: res.receita }
        som?.('cozinhou')
        redesenhar('[data-coz-btn="1"]')
      } else if (res?.motivo === 'mistura') {
        retornoCozinha = { tipo: 'mistura', certos: res.certos || 0, total: lista.length, animar: true }
        som?.('erro')
        redesenhar('[data-coz-btn="1"]')
        agendar(() => {
          panela = []
          if (retornoCozinha?.tipo === 'mistura') retornoCozinha.animar = false
          if (aberto === 'cozinha') redesenhar()
        }, modoCalmo() ? 180 : 440, true)
      } else if (res?.motivo === 'lenha') {
        retornoCozinha = { tipo: 'lenha' }
        som?.('lenha')
        redesenhar('[data-coz-btn="1"]')
      }
    })

    esq.append(pTopo, areaRet, ingGrade, btnCoz)

    // Direita: caderno agrupado por ilha (ilha atual primeiro; outras só quando tiverem >= 1 prato descoberto)
    const caderno = criarNo('div', 'cp-caderno')
    caderno.append(criarNo('div', 'cp-caderno-tit', 'Caderno de receitas'))
    const listaRec = criarNo('div', 'cp-rec-lista')

    const porIlha = new Map()
    for (const r of RECEITAS) {
      const g = r.ilha || 'porto'
      if (!porIlha.has(g)) porIlha.set(g, [])
      porIlha.get(g).push(r)
    }
    const chavesIlha = [
      ilhaAtual,
      ...ORDEM_ILHAS.filter((k) => k !== ilhaAtual),
      ...[...porIlha.keys()].filter((k) => k !== ilhaAtual && !ORDEM_ILHAS.includes(k)),
    ]

    for (const gIlha of chavesIlha) {
      const receitasGrupo = porIlha.get(gIlha)
      if (!receitasGrupo || !receitasGrupo.length) continue
      const temDescoberta = receitasGrupo.some((r) => mochila.receitas.includes(r.id))
      if (gIlha !== ilhaAtual && !temDescoberta) continue

      const cabIlha = criarNo(
        'div',
        gIlha === ilhaAtual ? 'cp-rec-ilha atual' : 'cp-rec-ilha',
        NOME_ILHA[gIlha] || gIlha,
      )
      listaRec.append(cabIlha)

      for (const r of receitasGrupo) {
        const desc = mochila.receitas.includes(r.id)
        const lin = criarNo('div', desc ? 'cp-rec-item descoberta' : 'cp-rec-item')
        const rEsq = criarNo('div', 'cp-rec-esq')
        const pratoBox = criarNo('div', 'cp-rec-prato')
        pratoBox.append(criarPratoSvg(r.id, !desc))
        rEsq.append(pratoBox, criarNo('span', 'cp-rec-nome', desc ? r.nome : '???'))

        const rIngs = criarNo('div', 'cp-rec-ings')
        if (desc) {
          for (const t of r.com) {
            const m = criarNo('span', 'cp-mini-ing')
            m.append(criarIconeItem(t, icones))
            rIngs.append(m)
          }
        } else {
          for (const t of r.pista) {
            const m = criarNo('span', 'cp-mini-ing')
            m.append(criarIconeItem(t, icones))
            rIngs.append(m)
          }
          const faltam = Math.max(0, r.com.length - r.pista.length)
          for (let k = 0; k < faltam; k++) {
            rIngs.append(criarNo('span', 'cp-mini-ing duvida', '?'))
          }
        }
        lin.append(rEsq, rIngs)
        listaRec.append(lin)
      }
    }

    caderno.append(listaRec)
    grid.append(esq, caderno)
    corpo.append(grid)
    if (selFoco) focarPrimeiro(selFoco)
  }

  function desenharBancada(selFoco = '', brilhou = false) {
    tituloEl.textContent = 'Bancada'
    contTag.hidden = true

    const todas = listarArmasOrdenadas()
    if (armaIdx < 0 || armaIdx >= todas.length) armaIdx = 0
    const tipoSel = todas[armaIdx]
    const nivel = armas.nivelDe(tipoSel)
    const maxN = nivelMaximoDe(tipoSel)
    const armaAtual = porTipoNivel(tipoSel, nivel)
    const armaProx = nivel < maxN ? porTipoNivel(tipoSel, nivel + 1) : null
    const custo = armas.custoMelhoria(tipoSel)
    const pode = armas.podeMelhorar(tipoSel)
    const rec = armas.recursos

    // Faixa superior: seta esquerda, 3 armas equipadas, seta direita
    const topo = criarNo('div', 'cp-bancada-topo')
    const btnEsq = criarNo('button', 'cp-seta')
    btnEsq.type = 'button'
    btnEsq.setAttribute('role', 'button')
    btnEsq.setAttribute('data-foco', '1')
    btnEsq.setAttribute('data-seta', 'esq')
    btnEsq.setAttribute('aria-label', 'Arma anterior')
    btnEsq.append(criarSvg('setaEsq'))
    btnEsq.addEventListener('click', () => {
      armaIdx = (armaIdx - 1 + todas.length) % todas.length
      som?.('toque')
      redesenhar('[data-seta="esq"]')
    })

    const eqWrap = criarNo('div', 'cp-equipadas')
    const equipadas = armas.espacos
    for (let i = 0; i < equipadas.length; i++) {
      const tp = equipadas[i]
      const nv = armas.nivelDe(tp)
      const info = porTipoNivel(tp, nv)
      const tab = criarNo('button', tp === tipoSel ? 'cp-arma-tab ativa' : 'cp-arma-tab')
      tab.type = 'button'
      tab.setAttribute('role', 'button')
      tab.setAttribute('data-foco', '1')
      tab.setAttribute('data-eq', tp)
      tab.setAttribute('aria-label', `${info?.nome || tp}, nível ${nv}`)
      const ico = criarNo('div', 'cp-arma-tab-ico')
      ico.append(icones[tp] ? criarIconeItem(tp, icones) : criarSvg('arma'))
      const txt = criarNo('div')
      txt.append(criarNo('div', 'cp-arma-tab-nome', info?.nome || tp), criarNo('div', 'cp-arma-tab-nv', `Nível ${nv}/${nivelMaximoDe(tp)}`))
      tab.append(ico, txt)
      tab.addEventListener('click', () => {
        armaIdx = todas.indexOf(tp)
        som?.('toque')
        redesenhar(`[data-eq="${tp}"]`)
      })
      eqWrap.append(tab)
    }

    const btnDir = criarNo('button', 'cp-seta')
    btnDir.type = 'button'
    btnDir.setAttribute('role', 'button')
    btnDir.setAttribute('data-foco', '1')
    btnDir.setAttribute('data-seta', 'dir')
    btnDir.setAttribute('aria-label', 'Próxima arma')
    btnDir.append(criarSvg('setaDir'))
    btnDir.addEventListener('click', () => {
      armaIdx = (armaIdx + 1) % todas.length
      som?.('toque')
      redesenhar('[data-seta="dir"]')
    })

    topo.append(btnEsq, eqWrap, btnDir)

    // Centro: imagem da arma, nível agora e a seguir, custos em peixes, conchas e peças
    const centro = criarNo('div', 'cp-bancada-centro')
    const visao = criarNo('div', brilhou ? 'cp-arma-visao brilhou' : 'cp-arma-visao')
    const visIco = criarNo('div', 'cp-arma-visao-ico')
    visIco.append(icones[tipoSel] ? criarIconeItem(tipoSel, icones) : criarSvg('arma'))
    const estrelas = criarNo('div', 'cp-estrelas')
    for (let s = 1; s <= maxN; s++) {
      estrelas.append(criarSvg(s <= nivel ? 'estrelaCheia' : 'estrelaVazia'))
    }
    visao.append(
      visIco,
      criarNo('h3', '', armaAtual?.nome || tipoSel),
      estrelas,
      criarNo('span', 'cp-legenda', `${armaIdx + 1} de ${todas.length}`),
    )

    const infoCol = criarNo('div', 'cp-arma-info')
    const comp = criarNo('div', 'cp-niveis-comp')

    const bAgora = criarNo('div', 'cp-nv-bloco')
    bAgora.append(
      criarNo('div', 'cp-nv-tag', `Agora · Nível ${nivel}`),
      criarNo('div', 'cp-nv-nome', armaAtual?.nome || tipoSel),
    )
    const setaMeio = criarSvg('setaDir')
    setaMeio.style.width = '24px'
    setaMeio.style.height = '24px'
    setaMeio.style.color = '#7a4a2c'

    const bProx = criarNo('div', 'cp-nv-bloco')
    bProx.append(
      criarNo('div', 'cp-nv-tag', armaProx ? `A seguir · Nível ${nivel + 1}` : 'No máximo!'),
      criarNo('div', 'cp-nv-nome', armaProx ? armaProx.nome : 'Pronta!'),
    )
    comp.append(bAgora, setaMeio, bProx)

    const custosEl = criarNo('div', 'cp-custos')
    if (custo) {
      const itensCusto = [
        { chave: 'peixe', nome: 'Peixes', precisa: custo.peixes, tem: rec.peixes, svg: null },
        { chave: 'concha', nome: 'Conchas', precisa: custo.conchas, tem: rec.conchas, svg: null },
        { chave: 'pecaChefe', nome: 'Peças', precisa: custo.pecasChefe, tem: rec.pecasChefe, svg: 'pecaChefe' },
      ]
      for (const ic of itensCusto.filter((i) => i.precisa > 0)) {
        const falta = ic.tem < ic.precisa
        const pill = criarNo('div', falta ? 'cp-custo-item falta' : 'cp-custo-item')
        pill.append(
          ic.svg && !icones[ic.chave] ? criarSvg(ic.svg) : criarIconeItem(ic.chave, icones),
          criarNo('span', '', `${ic.tem}/${ic.precisa}`),
        )
        pill.setAttribute('aria-label', `${ic.nome}: tem ${ic.tem} de ${ic.precisa}`)
        custosEl.append(pill)
      }
    } else {
      custosEl.append(criarNo('span', 'cp-legenda', 'Esta arma já está no nível máximo!'))
    }

    const rodape = criarNo('div', 'cp-bancada-rodape')
    const btnMel = criarNo('button', 'cp-btn-acao ouro', armaProx ? 'Melhorar' : 'Nível máximo')
    btnMel.type = 'button'
    btnMel.style.flex = '1'
    btnMel.setAttribute('role', 'button')
    btnMel.setAttribute('data-foco', '1')
    btnMel.setAttribute('data-melhorar', '1')
    btnMel.setAttribute('aria-label', armaProx ? `Melhorar ${armaAtual?.nome || tipoSel}` : 'Nível máximo')
    btnMel.disabled = !pode
    btnMel.addEventListener('click', () => {
      const res = typeof aoMelhorar === 'function' ? aoMelhorar(tipoSel) : armas.melhorar(tipoSel)
      atualizarSacoHud()
      if (res?.ok) {
        som?.('melhorar')
        desenharTela('[data-melhorar="1"]', true)
      }
    })
    rodape.append(btnMel)

    infoCol.append(comp, custosEl, rodape)
    centro.append(visao, infoCol)
    corpo.append(topo, centro)
    if (selFoco) focarPrimeiro(selFoco)
  }

  function desenharTela(selFoco = '', extra = false) {
    corpo.replaceChildren()
    atualizarSacoHud()
    if (aberto === 'mochila') desenharMochila()
    else if (aberto === 'bau') desenharBau(selFoco)
    else if (aberto === 'cozinha') desenharCozinha(selFoco)
    else if (aberto === 'bancada') desenharBancada(selFoco, extra)
    if (!selFoco) focarPrimeiro()
  }

  function redesenhar(selFoco = '') {
    if (!aberto) return
    desenharTela(selFoco)
  }

  // ==================== API PÚBLICA ====================

  function abrir(nome) {
    if (!['mochila', 'bau', 'cozinha', 'bancada'].includes(nome)) return
    limparTimers(timersModal)
    limparVoos()
    aberto = nome
    abriuTs = performance.now()
    teclaAbriu = (abriuTs - ultimoCodeTs < 120) ? ultimoCode : ''
    retornoCozinha = null
    if (nome === 'cozinha') panela = []
    if (nome === 'bancada') {
      const todas = listarArmasOrdenadas()
      const idxAtual = todas.indexOf(armas?.tipoAtual)
      armaIdx = idxAtual >= 0 ? idxAtual : 0
    }
    fundo.hidden = false
    desenharTela()
    som?.('abrir')
  }

  function fechar() {
    if (!aberto) return
    limparTimers(timersModal)
    limparVoos()
    aberto = ''
    teclaAbriu = ''
    panela = []
    retornoCozinha = null
    fundo.hidden = true
    corpo.replaceChildren()
    som?.('fechar')
  }

  function apanhou(tipo, n = 1) {
    atualizarSacoHud()
    if (!modoCalmo()) {
      const orig = {
        left: window.innerWidth * 0.5 - 24,
        top: window.innerHeight * 0.66 - 24,
        width: 48,
        height: 48,
      }
      voarIcone(tipo, orig, btnSaco.getBoundingClientRect(), false)
      numSaco.classList.remove('salta')
      void numSaco.offsetWidth
      numSaco.classList.add('salta')
      agendar(() => numSaco.classList.remove('salta'), 360, false)
    }
    if (n > 0 && aberto) redesenhar()
  }

  function cheio() {
    som?.('cheio')
    if (modoCalmo()) return
    btnSaco.classList.remove('abana')
    void btnSaco.offsetWidth
    btnSaco.classList.add('abana')
    agendar(() => btnSaco.classList.remove('abana'), 400, false)
  }

  function dica(teclaTxt, texto) {
    if (!teclaTxt && !texto) {
      dicaEl.hidden = true
      dicaCap.textContent = ''
      dicaTxt.textContent = ''
      return
    }
    dicaCap.textContent = String(teclaTxt || '')
    dicaCap.hidden = !teclaTxt
    dicaTxt.textContent = String(texto || '')
    dicaEl.hidden = false
  }

  function pedido(rec) {
    pedidoEl.replaceChildren()
    if (!rec) {
      pedidoEl.hidden = true
      return
    }
    const lagosta = criarNo('div', 'cp-pedido-lagosta')
    lagosta.append(criarSvg('lagosta'))

    const prato = criarNo('div', 'cp-pedido-prato')
    prato.append(criarPratoSvg(rec.id, true))

    const lista = criarNo('div', 'cp-pedido-lista')
    const pistas = Array.isArray(rec.pista) ? rec.pista : []
    const total = Array.isArray(rec.com) ? rec.com.length : pistas.length
    for (const t of pistas) {
      const m = criarNo('span', 'cp-mini-ing')
      m.append(criarIconeItem(t, icones))
      lista.append(m)
    }
    for (let k = pistas.length; k < total; k++) {
      lista.append(criarNo('span', 'cp-mini-ing duvida', '?'))
    }

    pedidoEl.append(lagosta, prato, lista)
    pedidoEl.hidden = false
  }

  function efeitos(mapa) {
    if (!mapa || typeof mapa.entries !== 'function') {
      efeitosEl.replaceChildren()
      efeitosNos.clear()
      return
    }
    const vivos = new Set()
    const perim = 2 * Math.PI * 26

    for (const [ef, seg] of mapa.entries()) {
      if (!Number.isFinite(seg) || seg <= 0) continue
      vivos.add(ef)
      const maxAtual = Math.max(efeitosMax.get(ef) || EFEITO_DURA_PADRAO[ef] || 60, seg)
      efeitosMax.set(ef, maxAtual)

      let item = efeitosNos.get(ef)
      if (!item) {
        const bolha = criarNo('div', 'cp-efeito')
        bolha.setAttribute('aria-label', `${ef}: ${Math.ceil(seg)}s`)

        const ns = 'http://www.w3.org/2000/svg'
        const svgAnel = document.createElementNS(ns, 'svg')
        svgAnel.setAttribute('class', 'cp-efeito-anel')
        svgAnel.setAttribute('viewBox', '0 0 60 60')
        const cTrilha = document.createElementNS(ns, 'circle')
        cTrilha.setAttribute('class', 'cp-efeito-trilha')
        cTrilha.setAttribute('cx', '30')
        cTrilha.setAttribute('cy', '30')
        cTrilha.setAttribute('r', '26')
        const cProg = document.createElementNS(ns, 'circle')
        cProg.setAttribute('class', 'cp-efeito-prog')
        cProg.setAttribute('cx', '30')
        cProg.setAttribute('cy', '30')
        cProg.setAttribute('r', '26')
        cProg.style.strokeDasharray = String(perim)
        svgAnel.append(cTrilha, cProg)

        const ico = criarSvg(SVGS[`ef_${ef}`] ? `ef_${ef}` : 'ef_brilho', 'cp-efeito-ico')
        const txt = criarNo('span', 'cp-efeito-seg', `${Math.ceil(seg)}s`)
        bolha.append(svgAnel, ico, txt)
        efeitosEl.append(bolha)
        item = { bolha, cProg, txt }
        efeitosNos.set(ef, item)
      }

      const frac = Math.max(0, Math.min(1, seg / maxAtual))
      item.cProg.style.strokeDashoffset = String(perim * (1 - frac))
      item.txt.textContent = `${Math.ceil(seg)}s`
    }

    for (const [ef, item] of efeitosNos.entries()) {
      if (!vivos.has(ef)) {
        item.bolha.remove()
        efeitosNos.delete(ef)
        efeitosMax.delete(ef)
      }
    }
  }

  /** Navegação espacial por setas, Enter/Espaço e Esc/tecla que abriu. */
  function tecla(evento) {
    if (!aberto || !evento) return false
    const code = evento.code || ''

    if ((code === 'Escape' || (teclaAbriu && code === teclaAbriu)) && !evento.repeat && (performance.now() - abriuTs > 40)) {
      evento.preventDefault?.()
      fechar()
      return true
    }

    if (code === 'Enter' || code === 'Space') {
      const ativo = document.activeElement
      if (ativo && quadro.contains(ativo) && typeof ativo.click === 'function') {
        evento.preventDefault?.()
        ativo.click()
        return true
      }
    }

    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown') {
      evento.preventDefault?.()
      const botoes = [...quadro.querySelectorAll('button[data-foco="1"]:not(:disabled)')]
      if (!botoes.length) return true
      const atual = document.activeElement
      const idx = botoes.indexOf(atual)
      if (idx < 0) {
        botoes[0].focus({ preventScroll: true })
        return true
      }
      if (code === 'ArrowLeft' || code === 'ArrowRight') {
        const dir = code === 'ArrowLeft' ? -1 : 1
        botoes[(idx + dir + botoes.length) % botoes.length].focus({ preventScroll: true })
        return true
      }
      // Para cima/baixo escolhe o botão mais próximo na direção vertical
      const r0 = atual.getBoundingClientRect()
      const cx0 = r0.left + r0.width * 0.5
      const cy0 = r0.top + r0.height * 0.5
      const querBaixo = code === 'ArrowDown'
      let melhor = null
      let melhorDist = Infinity
      for (const b of botoes) {
        if (b === atual) continue
        const r = b.getBoundingClientRect()
        const cx = r.left + r.width * 0.5
        const cy = r.top + r.height * 0.5
        const dy = cy - cy0
        if (querBaixo ? dy <= 12 : dy >= -12) continue
        const dist = Math.hypot((cx - cx0) * 1.4, dy)
        if (dist < melhorDist) { melhorDist = dist; melhor = b }
      }
      if (melhor) melhor.focus({ preventScroll: true })
      else botoes[(idx + (querBaixo ? 1 : -1) + botoes.length) % botoes.length].focus({ preventScroll: true })
      return true
    }

    // Consome teclas de movimento enquanto há ecrã aberto para não mover o menino por trás
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Tab'].includes(code)) {
      if (code !== 'Tab') evento.preventDefault?.()
      return code !== 'Tab'
    }
    return false
  }

  function desligar() {
    desligado = true
    limparTimers(timersModal)
    limparTimers(timersHud)
    limparVoos()
    window.removeEventListener('keydown', onKeyCapture, true)
    efeitosNos.clear()
    efeitosMax.clear()
    cont.remove()
  }

  atualizarSacoHud()

  return {
    abrir,
    fechar,
    get aberto() { return aberto },
    apanhou,
    cheio,
    dica,
    pedido,
    efeitos,
    tecla,
    desligar,
  }
}
