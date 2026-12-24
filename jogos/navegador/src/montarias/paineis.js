// Painéis e HUD do Vale das Montarias (O Segredo das Oito Ilhas).
// criarPaineis(raiz, { aoFechar }) -> { album(amigos, total), balao(tipo, x, y), objetivo(texto, icone), dom(id, pronto), fechar() }
// Todos os desenhos em SVG com xmlns; nada tapa o centro nem o canto do Conforto (200 x 110 px).
import './paineis.css'

const NS = 'http://www.w3.org/2000/svg'

const GRUPOS_ALBUM = [
  {
    id: 'prehistoria',
    nome: 'Planície dos Gigantes',
    bichos: [
      ['tirano', 'Tiranossauro'], ['raptor', 'Velociraptor'], ['estego', 'Estegossauro'], ['gigante', 'Argentinossauro'],
      ['pterano', 'Pteranodonte'], ['pisto', 'Pistossauro'], ['mamute', 'Mamute'], ['couraca', 'Sauropelta'],
    ],
  },
  {
    id: 'grecia',
    nome: 'Ruínas Gregas',
    bichos: [['pegaso', 'Pégaso'], ['grifo', 'Grifo de chifres'], ['hipocampo', 'Hipocampo'], ['sagitario', 'Sagitário']],
  },
  {
    id: 'dragao',
    nome: 'Dragões',
    bichos: [['dragao-longo', 'Dragão-serpente'], ['dragao-bronze', 'Dragão de bronze'], ['riku', 'Dragão filhote']],
  },
  {
    id: 'mar',
    nome: 'Lagoa Funda',
    bichos: [['baleia-mitica', 'Baleia das runas'], ['jubarte', 'Baleia jubarte'], ['arraia', 'Arraia-manta']],
  },
]

const NOMES_DOM = {
  rugido: 'Rugido',
  corrida: 'Corrida',
  forca: 'Força',
  alto: 'Pescoço alto',
  voo: 'Voo',
  arco: 'Arco',
  fogo: 'Fogo',
  mergulho: 'Mergulho',
  canto: 'Canto',
}

// Desenhos SVG estáticos com xmlns explícito (sem emojis e sem interpolação de dados externos)
const SVGS = {
  fechar: `<svg xmlns="${NS}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M8 8l16 16M24 8L8 24"/></svg>`,
  // Petiscos
  carne: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.6" stroke-linejoin="round"><path stroke="#f6e6c0" stroke-width="6" stroke-linecap="round" d="M8 24h32"/><ellipse cx="24" cy="24" rx="13" ry="10" fill="#a8463c"/><ellipse cx="22" cy="22" rx="4" ry="2.5" fill="#e8b64a" stroke="none"/></svg>`,
  folha: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#2c4f24" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path fill="#5d9442" d="M10 38C9 16 24 8 40 8c-1 18-11 31-30 30Z"/><path d="M10 38L34 14M20 28l-2-8M26 22l8 1"/></svg>`,
  fruta: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#5b3118" stroke-width="2.6"><circle cx="24" cy="27" r="13" fill="#d95a38"/><path fill="#5d9442" d="M24 14c1-6 8-8 12-5-3 5-8 6-12 5Z"/><path d="M24 14l-3-7" stroke-linecap="round"/></svg>`,
  peixe: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#284c69" stroke-width="2.6" stroke-linejoin="round"><path fill="#3f6f96" d="M8 24c7-11 19-11 26-3l8-6v18l-8-6c-7 8-19 8-26-3Z"/><circle cx="16" cy="22" r="2.2" fill="#f6e6c0"/></svg>`,
  cristal: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#245c6b" stroke-width="2.5" stroke-linejoin="round"><path fill="#6ed4df" d="M24 6l11 14-5 21H18L13 20Z"/><path fill="#a9edf2" d="M24 6l5 14-5 21-5-21Z"/></svg>`,
  coracao: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="#a8463c" stroke="#5b2019" stroke-width="2.6"><path d="M24 40C10 30 7 22 9 15c2-6 9-8 15-2 6-6 13-4 15 2 2 7-1 15-15 25Z"/></svg>`,
  // Dons
  rugido: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#a8463c" stroke-width="3.6" stroke-linecap="round"><path d="M12 24h7l9-9v18l-9-9Z" fill="#e8b64a" stroke="#7a4a2c"/><path d="M33 17a9 9 0 0 1 0 14M38 12a16 16 0 0 1 0 24"/></svg>`,
  corrida: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#3f6f96" stroke-width="3.8" stroke-linecap="round"><path d="M8 18h20M12 26h26M8 34h18"/><path stroke="#e8b64a" d="M30 14l10 10-10 10"/></svg>`,
  forca: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#7a4a2c" stroke-width="3" stroke-linejoin="round"><path fill="#e8b64a" d="M10 34l6-16 10-6 12 8-4 14Z"/><path d="M18 18l8 6M28 16l4 10"/></svg>`,
  alto: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#4f7c38" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M24 40V10"/><path d="M14 19l10-10 10 10"/></svg>`,
  voo: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#3f6f96" stroke-width="3" stroke-linejoin="round"><path fill="#e8b64a" d="M6 28c6-12 18-16 36-14-6 12-16 18-28 20l-4-6Z"/><path d="M12 28c10-4 18-8 26-12"/></svg>`,
  arco: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#7a4a2c" stroke-width="3.2" stroke-linecap="round"><path d="M14 10c14 6 14 22 0 28"/><path stroke="#3f6f96" d="M14 10v28"/><path stroke="#a8463c" d="M10 24h28M32 18l6 6-6 6"/></svg>`,
  fogo: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#7a2a1c" stroke-width="2.6" stroke-linejoin="round"><path fill="#e88a32" d="M24 6c9 10 14 17 12 26-2 6-7 10-12 10s-10-4-12-10c-2-9 4-15 7-20 1 4 3 6 5 6 0-5 0-9 0-12Z"/><path fill="#f5d25c" stroke="none" d="M24 22c4 5 6 9 5 13-1 3-3 5-5 5s-4-2-5-5c-1-4 1-8 5-13Z"/></svg>`,
  mergulho: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#3f6f96" stroke-width="3.6" stroke-linecap="round"><path d="M6 18q6-5 12 0t12 0 12 0"/><path d="M24 22v16M16 32l8 8 8-8"/></svg>`,
  canto: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#3f6f96" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 34V14l18-4v20"/><circle cx="14" cy="34" r="5" fill="#e8b64a"/><circle cx="32" cy="30" r="5" fill="#e8b64a"/></svg>`,
  // Emblemas dos 4 grupos no álbum
  gr_prehistoria: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5" stroke-linejoin="round"><path fill="#5d9442" d="M12 36v-8c0-6 4-10 10-10h6l5-10 7 2-3 12c2 2 3 6 3 14h-6v-6H18v6Z"/></svg>`,
  gr_grecia: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#4f2d18" stroke-width="2.5" stroke-linejoin="round"><path fill="#f6e6c0" d="M10 34c4-10 12-16 26-18-3 10-10 16-20 18Z"/><path fill="#e8b64a" d="M16 34c4-6 10-10 20-12-3 7-9 11-16 12Z"/></svg>`,
  gr_dragao: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#5b2019" stroke-width="2.5" stroke-linejoin="round"><path fill="#a8463c" d="M8 32c6-12 12-16 20-14l8-8 2 10 4 4-8 4c-2 6-10 10-26 4Z"/><circle cx="32" cy="21" r="2" fill="#e8b64a"/></svg>`,
  gr_mar: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="none" stroke="#244864" stroke-width="2.5" stroke-linejoin="round"><path fill="#3f6f96" d="M8 28c6-12 20-12 28-4l6-6v12l-6-3c-8 9-22 9-28 1Z"/><circle cx="17" cy="25" r="2" fill="#f6e6c0"/></svg>`,
  estrela: `<svg xmlns="${NS}" viewBox="0 0 48 48" fill="#e8b64a" stroke="#7a4a2c" stroke-width="2.6" stroke-linejoin="round"><path d="M24 6l5 11 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2Z"/></svg>`,
}

const parserSvg = typeof DOMParser !== 'undefined' ? new DOMParser() : null

function criarSvg(chave, silhueta = false) {
  const txt = SVGS[chave] || SVGS.estrela
  let el
  if (parserSvg) {
    const doc = parserSvg.parseFromString(txt, 'image/svg+xml')
    el = document.importNode(doc.documentElement, true)
  } else {
    el = document.createElementNS(NS, 'svg')
  }
  el.setAttribute('aria-hidden', 'true')
  if (silhueta && el.querySelectorAll) {
    el.querySelectorAll('*').forEach((n) => {
      if (n.getAttribute('fill') && n.getAttribute('fill') !== 'none') n.setAttribute('fill', '#7a5a40')
      if (n.getAttribute('stroke')) n.setAttribute('stroke', '#5e422c')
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

/** Cria o HUD e o álbum do Vale das Montarias sem tapar o centro nem o canto do Conforto (200x110). */
export function criarPaineis(raiz, { aoFechar } = {}) {
  const cont = criarNo('div', 'mp-raiz')
  raiz.appendChild(cont)

  // 1. Objetivo no topo-centro (bem longe do canto superior esquerdo 200x110)
  const objEl = criarNo('div', 'mp-objetivo')
  objEl.hidden = true
  const objIco = criarNo('span', 'mp-objetivo-ico')
  const objTxt = criarNo('span')
  objEl.append(objIco, objTxt)

  // 2. Balão de petisco/carinho posicionado sobre o bicho
  const balaoEl = criarNo('div', 'mp-balao')
  balaoEl.hidden = true

  // 3. Medalhão do dom no canto inferior direito
  const domEl = criarNo('div', 'mp-dom')
  domEl.hidden = true
  const domCirc = criarNo('div', 'mp-dom-circ')
  const domTextos = criarNo('div')
  const domNome = criarNo('div', 'mp-dom-nome')
  const domEst = criarNo('div', 'mp-dom-estado')
  domTextos.append(domNome, domEst)
  domEl.append(domCirc, domTextos)

  // 4. Álbum lateral direito (nunca tapa o centro nem o canto do Conforto)
  const albumEl = criarNo('aside', 'mp-album')
  albumEl.setAttribute('role', 'dialog')
  albumEl.setAttribute('aria-label', 'Álbum de montarias')
  albumEl.hidden = true

  const papel = criarNo('div', 'mp-album-papel')
  const cab = criarNo('div', 'mp-album-cab')
  const tit = criarNo('h2', 'mp-album-tit', 'Amigos')
  const contAlbum = criarNo('span', 'mp-album-cont', '0 / 18')
  const btnFechar = criarNo('button', 'mp-fechar')
  btnFechar.type = 'button'
  btnFechar.setAttribute('role', 'button')
  btnFechar.setAttribute('aria-label', 'Fechar álbum')
  btnFechar.append(criarSvg('fechar'))
  btnFechar.addEventListener('click', () => {
    fechar()
    aoFechar?.()
  })
  cab.append(tit, contAlbum, btnFechar)

  const gruposEl = criarNo('div', 'mp-album-grupos')
  papel.append(cab, gruposEl)
  albumEl.append(papel)

  cont.append(objEl, balaoEl, domEl, albumEl)

  let albumAberto = false
  let ultimoDom = ''
  let ultimoObjIco = ''
  let ultimoBalaoTipo = ''

  function onKeyDown(e) {
    if (!albumAberto || e.repeat) return
    if (e.code === 'Escape') {
      e.preventDefault()
      fechar()
      aoFechar?.()
    }
  }
  window.addEventListener('keydown', onKeyDown)

  function normalizarAmigos(amigos) {
    if (amigos instanceof Set) return amigos
    if (Array.isArray(amigos)) return new Set(amigos)
    return new Set()
  }

  /** Abre/atualiza o álbum de amigos na lateral direita. */
  function album(amigos, total = 18) {
    const conj = normalizarAmigos(amigos)
    const qtd = typeof amigos === 'number' ? Math.max(0, Math.floor(amigos)) : conj.size
    const tot = Number.isFinite(total) && total > 0 ? Math.floor(total) : 18
    contAlbum.textContent = `${qtd} / ${tot}`

    gruposEl.replaceChildren()
    for (const gr of GRUPOS_ALBUM) {
      const sec = criarNo('section', 'mp-grupo')
      sec.append(criarNo('div', 'mp-grupo-tit', gr.nome))
      const grade = criarNo('div', 'mp-grade')
      for (const [id, nome] of gr.bichos) {
        const ehAmigo = conj.has(id)
        const card = criarNo('div', ehAmigo ? 'mp-ficha amigo' : 'mp-ficha')
        card.setAttribute('aria-label', ehAmigo ? nome : 'Por descobrir')
        card.append(criarSvg(`gr_${gr.id}`, !ehAmigo), criarNo('span', 'mp-ficha-nome', ehAmigo ? nome : '???'))
        grade.append(card)
      }
      sec.append(grade)
      gruposEl.append(sec)
    }

    albumAberto = true
    albumEl.hidden = false
    domEl.classList.add('desvia')
    btnFechar.focus({ preventScroll: true })
  }

  /** Mostra um balão de petisco/pista em (x, y), sem entrar no canto 200x110 do Conforto. */
  function balao(tipo, x = 0, y = 0) {
    if (!tipo) {
      balaoEl.hidden = true
      ultimoBalaoTipo = ''
      return
    }
    const chave = String(tipo)
    if (chave !== ultimoBalaoTipo) {
      ultimoBalaoTipo = chave
      balaoEl.replaceChildren(criarSvg(SVGS[chave] ? chave : 'coracao'))
    }
    const w = window.innerWidth || 1280
    const h = window.innerHeight || 720
    let px = Math.max(44, Math.min(w - 44, Number(x) || w * 0.5))
    let py = Math.max(190, Math.min(h - 24, Number(y) || h * 0.4))
    // Nunca tapa o canto do Conforto (top-left 200 x 110 px)
    if (px < 240 && py < 190) py = 196
    balaoEl.style.left = `${px}px`
    balaoEl.style.top = `${py}px`
    balaoEl.hidden = false
  }

  /** Mostra o objetivo curto no topo-centro com ícone SVG. */
  function objetivo(texto, icone = 'estrela') {
    if (!texto) {
      objEl.hidden = true
      objTxt.textContent = ''
      return
    }
    const chave = String(icone || 'estrela')
    if (chave !== ultimoObjIco) {
      ultimoObjIco = chave
      objIco.replaceChildren(criarSvg(SVGS[chave] ? chave : 'estrela'))
    }
    objTxt.textContent = String(texto)
    objEl.hidden = false
  }

  /** Mostra o medalhão do dom da montaria atual no canto inferior direito. */
  function dom(id, pronto = false) {
    if (!id) {
      domEl.hidden = true
      ultimoDom = ''
      return
    }
    const chave = String(id)
    if (chave !== ultimoDom) {
      ultimoDom = chave
      domCirc.replaceChildren(criarSvg(SVGS[chave] ? chave : 'estrela'))
      domNome.textContent = NOMES_DOM[chave] || chave
    }
    domEl.classList.toggle('pronto', Boolean(pronto))
    domEst.textContent = pronto ? 'Pronto!' : 'Aguardando...'
    domEl.hidden = false
  }

  /** Fecha o álbum e limpa estados abertos. */
  function fechar() {
    albumAberto = false
    albumEl.hidden = true
    domEl.classList.remove('desvia')
  }

  return {
    icone: (nome) => criarSvg(SVGS[nome] ? nome : 'estrela'),
    get aberto() { return albumAberto },
    album,
    balao,
    objetivo,
    dom,
    fechar,
    desligar() {
      fechar()
      window.removeEventListener('keydown', onKeyDown)
      cont.remove()
    },
  }
}
