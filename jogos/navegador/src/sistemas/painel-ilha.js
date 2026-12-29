// Painel de jogo para o mapa (mundo.html): minimapa redondo, objetivo, moedas, bolsa e nível.
// - Relevo pintado uma única vez num canvas auxiliar; em cada quadro só roda e desloca.
// - Nível lido pela regra de src/heroi/evolucao.js (IDADES, localStorage['heroi-xp-v1']), sem gravar.
// - Sem criar objetos por quadro em passo(dt, estado).
import './painel-ilha.css'
import { IDADES } from '../heroi/evolucao.js'
import * as relevoPadrao from '../mapa/relevo.js'
import * as lugaresPadrao from '../mapa/lugares.js'

const { abs, atan2, cos, floor, hypot, max, min, round, sin, PI } = Math
const XP_CHAVE = 'heroi-xp-v1'
const CONFORTO_CHAVE = 'conforto-v1'
const POOL_FLUTUANTES = 12
const RAIO_VISAO_NORMAL = 30 // metros do centro até a borda no minimapa normal
const RAIO_VISAO_GRANDE = 54 // metros do centro até a borda no minimapa ampliado

/** Calcula nível e progresso seguindo exatamente a tabela IDADES de src/heroi/evolucao.js. */
export function calcularNivel(xpBruto) {
  const xp = Number.isFinite(xpBruto) && xpBruto >= 0 ? min(xpBruto, 999999) : IDADES[1].xp
  let faixa = IDADES[0]
  for (let i = IDADES.length - 1; i >= 0; i--) {
    if (xp >= IDADES[i].xp) { faixa = IDADES[i]; break }
  }
  const prox = IDADES[faixa.id] ?? null
  const de = faixa.xp
  const ate = prox ? prox.xp : null
  const fracao = ate === null ? 1 : max(0, min(1, (xp - de) / (ate - de)))
  return { xp, nivel: faixa.id, nome: faixa.nome, de, ate, fracao }
}

/** Lê o XP atual de localStorage['heroi-xp-v1'] sem modificar nada. */
export function lerXpSalvo(storage) {
  try {
    const loja = storage ?? globalThis.localStorage
    const xp = JSON.parse(loja?.getItem(XP_CHAVE) ?? 'null')
    if (Number.isFinite(xp) && xp >= 0) return min(xp, 999999)
  } catch {
    // Armazenamento indisponível ou inválido.
  }
  return IDADES[1].xp
}

function lerCalmoSalvo() {
  try {
    const d = JSON.parse(globalThis.localStorage?.getItem(CONFORTO_CHAVE) ?? 'null')
    return !!(d && typeof d === 'object' && d.calmo === true)
  } catch {
    return false
  }
}

function faixaDeXp(xpBruto) {
  const xp = Number.isFinite(xpBruto) && xpBruto >= 0 ? min(xpBruto, 999999) : IDADES[1].xp
  for (let i = IDADES.length - 1; i >= 0; i--) {
    if (xp >= IDADES[i].xp) return IDADES[i]
  }
  return IDADES[0]
}

// ---------- Pintura única do relevo em canvas auxiliar ----------
function corRelevo(h, distCaminho, sombra) {
  let r, g, b
  if (h < -2.4) { r = 24; g = 86; b = 112 }
  else if (h < -0.25) { r = 41; g = 128; b = 148 }
  else if (h <= 0.14) { r = 98; g = 184; b = 182 }
  else if (h <= 0.62) { r = 230; g = 202; b = 142 }
  else if (h <= 2.45) { r = 116; g = 172; b = 98 }
  else if (h <= 5.2) { r = 82; g = 138; b = 82 }
  else { r = 160; g = 146; b = 120 }

  if (h > 0.22 && distCaminho < 1.25) {
    const k = max(0, min(1, 1 - distCaminho / 1.25)) * 0.72
    r = r + (218 - r) * k
    g = g + (181 - g) * k
    b = b + (116 - b) * k
  }
  if (h > 0.14) {
    const luz = max(-0.22, min(0.24, sombra * 0.14))
    r = max(0, min(255, round(r * (1 + luz))))
    g = max(0, min(255, round(g * (1 + luz))))
    b = max(0, min(255, round(b * (1 + luz))))
  }
  return (255 << 24) | (b << 16) | (g << 8) | r
}

function criarCanvasRelevo(relevo, lugares) {
  const x0 = Number.isFinite(relevo?.x0) ? relevo.x0 : -66
  const z0 = Number.isFinite(relevo?.z0) ? relevo.z0 : -88
  const passo = Number.isFinite(relevo?.passo) && relevo.passo > 0 ? relevo.passo : 0.4
  const lado = Number.isInteger(relevo?.lado) && relevo.lado > 1 ? relevo.lado : 331
  const linhas = Number.isInteger(relevo?.linhas) && relevo.linhas > 1 ? relevo.linhas : 341
  const largMundo = (lado - 1) * passo
  const altMundo = (linhas - 1) * passo

  // Subamostragem de 2x deixa a textura pronta em poucos ms (~166x171 px) com nitidez excelente.
  const escalaGrade = lado > 200 ? 2 : 1
  const w = Math.ceil(lado / escalaGrade)
  const h = Math.ceil(linhas / escalaGrade)
  const meta = { canvas: null, x0, z0, largMundo, altMundo, w, h }

  if (typeof document === 'undefined') return meta
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext?.('2d')
  if (!ctx) return meta

  const alturas = relevo?.alturas
  const caminhos = relevo?.caminhos
  const consultar = typeof relevo?.terreno === 'function' ? relevo.terreno : null
  const img = ctx.createImageData(w, h)
  const px32 = new Uint32Array(img.data.buffer)

  for (let py = 0; py < h; py++) {
    const gy = min(linhas - 1, py * escalaGrade)
    const wz = z0 + gy * passo
    for (let px = 0; px < w; px++) {
      const gx = min(lado - 1, px * escalaGrade)
      const wx = x0 + gx * passo
      let elev = -3
      let cam = 99
      let sombra = 0
      if (alturas && alturas.length >= lado * linhas) {
        const idx = gy * lado + gx
        elev = alturas[idx]
        if (caminhos && caminhos.length > idx) cam = caminhos[idx]
        const gxE = max(0, gx - 1)
        const gyN = max(0, gy - 1)
        sombra = (elev - alturas[gy * lado + gxE]) + (elev - alturas[gyN * lado + gx])
      } else if (consultar) {
        elev = consultar(wx, wz)
        sombra = (elev - consultar(wx - passo, wz)) + (elev - consultar(wx, wz - passo))
      }
      px32[py * w + px] = corRelevo(elev, cam, sombra)
    }
  }
  ctx.putImageData(img, 0, 0)

  const paraPxX = (x) => ((x - x0) / largMundo) * w
  const paraPxY = (z) => ((z - z0) / altMundo) * h

  // Pontes desenhadas uma única vez sobre o mapa base
  const pontes = relevo?.pontes
  if (Array.isArray(pontes)) {
    ctx.lineCap = 'round'
    for (let i = 0; i < pontes.length; i++) {
      const p = pontes[i]
      const ax = paraPxX(p.x + p.u * p.inicio)
      const az = paraPxY(p.z + p.v * p.inicio)
      const bx = paraPxX(p.x + p.u * p.fim)
      const bz = paraPxY(p.z + p.v * p.fim)
      ctx.strokeStyle = '#6c411e'
      ctx.lineWidth = 4.2
      ctx.beginPath()
      ctx.moveTo(ax, az)
      ctx.lineTo(bx, bz)
      ctx.stroke()
      ctx.strokeStyle = '#c88c4b'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(ax, az)
      ctx.lineTo(bx, bz)
      ctx.stroke()
    }
  }

  // Construções fixas (farol, moinho, casas e mercado)
  const construcoes = lugares?.construcoes
  if (Array.isArray(construcoes)) {
    for (let i = 0; i < construcoes.length; i++) {
      const c = construcoes[i]
      const cx = paraPxX(c.x)
      const cy = paraPxY(c.z)
      ctx.fillStyle = 'rgba(14, 34, 38, 0.45)'
      ctx.beginPath()
      ctx.arc(cx + 0.8, cy + 1, 2.4, 0, PI * 2)
      ctx.fill()
      ctx.fillStyle = c === lugares.farol ? '#ffe285' : c === lugares.moinho ? '#d9693b' : '#c96237'
      ctx.beginPath()
      ctx.arc(cx, cy, c === lugares.farol ? 2.8 : 2.1, 0, PI * 2)
      ctx.fill()
    }
  }

  meta.canvas = canvas
  return meta
}

// ---------- Ícones simples no minimapa (fase, casa, animal, pesca) ----------
function desenharIconeMarca(ctx, sx, sy, tipo) {
  ctx.save()
  ctx.translate(sx, sy)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (tipo === 'casa') {
    ctx.fillStyle = '#fff5d8'
    ctx.strokeStyle = '#18363c'
    ctx.lineWidth = 1.6
    ctx.fillRect(-4.5, -1, 9, 6.5)
    ctx.strokeRect(-4.5, -1, 9, 6.5)
    ctx.fillStyle = '#e45d3a'
    ctx.beginPath()
    ctx.moveTo(-6.2, -0.5)
    ctx.lineTo(0, -6.5)
    ctx.lineTo(6.2, -0.5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else if (tipo === 'animal') {
    ctx.fillStyle = '#ff9d47'
    ctx.strokeStyle = '#2c1c12'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(0, 1.4, 3.6, 0, PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffd17d'
    ctx.beginPath()
    ctx.arc(-3.2, -3.2, 1.5, 0, PI * 2)
    ctx.arc(0, -4.3, 1.5, 0, PI * 2)
    ctx.arc(3.2, -3.2, 1.5, 0, PI * 2)
    ctx.fill()
  } else if (tipo === 'pesca') {
    ctx.fillStyle = '#5ee8dc'
    ctx.strokeStyle = '#0e3c44'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(-1, 0, 4.8, 3, 0, 0, PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(3.4, 0)
    ctx.lineTo(6.6, -2.8)
    ctx.lineTo(6.6, 2.8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else {
    // 'fase' ou padrão: estrela/losango dourado de expedição
    ctx.fillStyle = '#ffd562'
    ctx.strokeStyle = '#4f2c12'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, -6.2)
    ctx.lineTo(2.1, -2.1)
    ctx.lineTo(6.2, 0)
    ctx.lineTo(2.1, 2.1)
    ctx.lineTo(0, 6.2)
    ctx.lineTo(-2.1, 2.1)
    ctx.lineTo(-6.2, 0)
    ctx.lineTo(-2.1, -2.1)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

function desenharObjetivoMapa(ctx, sx, sy, naBorda, angBorda) {
  ctx.save()
  ctx.translate(sx, sy)
  ctx.fillStyle = '#ffd966'
  ctx.strokeStyle = '#5c2c0e'
  ctx.lineWidth = 1.8
  if (naBorda) {
    ctx.rotate(angBorda)
    ctx.beginPath()
    ctx.moveTo(0, -7.5)
    ctx.lineTo(5.6, 4.5)
    ctx.lineTo(0, 1.8)
    ctx.lineTo(-5.6, 4.5)
    ctx.closePath()
  } else {
    ctx.beginPath()
    ctx.moveTo(0, -6.5)
    ctx.lineTo(6, 0)
    ctx.lineTo(0, 6.5)
    ctx.lineTo(-6, 0)
    ctx.closePath()
  }
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function desenharHeroiMapa(ctx, cx, cy) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = 'rgba(8, 28, 34, 0.42)'
  ctx.beginPath()
  ctx.arc(0, 1.5, 7.2, 0, PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ff6a45'
  ctx.strokeStyle = '#fff9e6'
  ctx.lineWidth = 2.1
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(0, -8.5)
  ctx.lineTo(6.4, 6.2)
  ctx.lineTo(0, 3.2)
  ctx.lineTo(-6.4, 6.2)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

const SVG_MOEDA = `<svg class="pi-icone" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="10" fill="#f2ad35" stroke="#fff3c6" stroke-width="1.8"/>
  <circle cx="12" cy="12" r="6.8" fill="#ffd970" stroke="#b9721b" stroke-width="1.2"/>
  <path fill="#a35814" d="M12 7.5 14.3 12 12 16.5 9.7 12Z"/>
</svg>`

const SVG_BOLSA = `<svg class="pi-icone" viewBox="0 0 24 24" aria-hidden="true">
  <path fill="#c87b3e" stroke="#fff2cf" stroke-width="1.6" stroke-linejoin="round" d="M8 7h8l2.6 4.4c1 2.4.5 7.6-1.8 8.6H7.2C4.9 19 4.4 13.8 5.4 11.4Z"/>
  <path fill="#f1b45a" d="M8.4 4.2h7.2L14.3 7H9.7Z"/>
  <path stroke="#ffd978" stroke-width="1.8" stroke-linecap="round" d="M8.5 8.8h7"/>
</svg>`

/**
 * Cria o painel de jogo para o mapa (mundo.html).
 * Não vincula a tecla M porque M já abre a vista geral do arquipélago em src/sistemas/vista.js.
 */
export function criarPainelIlha({ raiz, relevo = relevoPadrao, lugares = lugaresPadrao } = {}) {
  const destino = raiz ?? globalThis.document?.body
  const baseMapa = criarCanvasRelevo(relevo, lugares)

  const el = document.createElement('div')
  el.className = 'pi-raiz'
  el.setAttribute('aria-label', 'Painel da ilha')
  el.innerHTML = `
    <div class="pi-esq">
      <div class="pi-mapa-caixa">
        <div class="pi-mapa-visor">
          <canvas class="pi-mapa-canvas" width="220" height="220"></canvas>
        </div>
        <span class="pi-norte" aria-hidden="true">N</span>
        <button type="button" class="pi-btn-mapa" aria-label="Aumentar minimapa" aria-pressed="false" title="Aumentar minimapa">+</button>
      </div>
      <section class="pi-objetivo" hidden aria-label="Objetivo atual">
        <div class="pi-obj-topo">
          <span class="pi-obj-texto"></span>
          <span class="pi-obj-conta"></span>
        </div>
        <div class="pi-trilho"><div class="pi-barra"></div></div>
      </section>
    </div>
    <div class="pi-dir">
      <div class="pi-cartao pi-moedas" aria-label="Moedas">${SVG_MOEDA}<span class="pi-valor">0</span></div>
      <div class="pi-cartao pi-bolsa" aria-label="Bolsa">${SVG_BOLSA}<span class="pi-valor">0/24</span></div>
      <div class="pi-cartao pi-nivel" aria-label="Nível">
        <div class="pi-nivel-linha">
          <span class="pi-nivel-rotulo">Nv. 2</span>
          <span class="pi-nivel-nome">Menino</span>
        </div>
        <div class="pi-trilho"><div class="pi-barra"></div></div>
      </div>
    </div>
    <div class="pi-flutuantes" aria-hidden="true"></div>
    <div class="pi-subiu" role="status" aria-live="polite" hidden>
      <small>Subiu de nível!</small>
      <strong></strong>
    </div>`

  destino?.append(el)

  const caixaMapa = el.querySelector('.pi-mapa-caixa')
  const canvas = el.querySelector('.pi-mapa-canvas')
  const ctxMapa = canvas.getContext?.('2d') ?? null
  const seloNorte = el.querySelector('.pi-norte')
  const btnMapa = el.querySelector('.pi-btn-mapa')
  const boxObjetivo = el.querySelector('.pi-objetivo')
  const elObjTexto = el.querySelector('.pi-obj-texto')
  const elObjConta = el.querySelector('.pi-obj-conta')
  const elObjBarra = el.querySelector('.pi-objetivo .pi-barra')
  const elMoedasBox = el.querySelector('.pi-moedas')
  const elMoedas = el.querySelector('.pi-moedas .pi-valor')
  const elBolsaBox = el.querySelector('.pi-bolsa')
  const elBolsa = el.querySelector('.pi-bolsa .pi-valor')
  const elNivelBox = el.querySelector('.pi-nivel')
  const elNivelRotulo = el.querySelector('.pi-nivel-rotulo')
  const elNivelNome = el.querySelector('.pi-nivel-nome')
  const elNivelBarra = el.querySelector('.pi-nivel .pi-barra')
  const boxFlutuantes = el.querySelector('.pi-flutuantes')
  const elSubiu = el.querySelector('.pi-subiu')
  const elSubiuTexto = el.querySelector('.pi-subiu strong')

  // Pool fixo de elementos flutuantes (zero criação de nós ou objetos em passo/ganhar)
  const flutuantes = []
  for (let i = 0; i < POOL_FLUTUANTES; i++) {
    const fEl = document.createElement('span')
    fEl.className = 'pi-flutua'
    fEl.hidden = true
    boxFlutuantes.append(fEl)
    flutuantes.push({ el: fEl, ativo: false, t: 0, dur: 0.9, x: 0, y: 0, dy: 42 })
  }
  let proxFlutuante = 0

  // Estado interno escalar (sem alocações por quadro)
  let desligado = false
  let grande = false
  let escondidoAtual = false
  let calmoSalvo = lerCalmoSalvo()
  const mqReduzido = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
  const checarCalmo = (estadoCalmo) => {
    if (typeof estadoCalmo === 'boolean') return estadoCalmo
    if (globalThis.document?.body?.classList?.contains('calmo')) return true
    if (mqReduzido?.matches) return true
    return calmoSalvo
  }
  function aoMudarStorage(ev) {
    if (!ev.key || ev.key === CONFORTO_CHAVE) calmoSalvo = lerCalmoSalvo()
  }
  globalThis.addEventListener?.('storage', aoMudarStorage)
  let calmoAtual = checarCalmo()
  el.classList.toggle('pi-calmo', calmoAtual)

  let moedasAlvo = 0
  let moedasVisivel = 0
  let moedasTexto = '0'

  let bolsaQtd = 0
  let bolsaMaxAtual = 24
  let bolsaTexto = '0/24'
  let bolsaCheia = false

  const xpInicial = lerXpSalvo()
  let xpAlvo = xpInicial
  let xpVisivel = xpInicial
  let nivelInicializado = false
  let nivelConhecido = calcularNivel(xpInicial).nivel
  let nivelRotuloCache = ''
  let nivelNomeCache = ''
  let nivelPctCache = -1

  let objVisivel = false
  let objTextoCache = ''
  let objContaCache = ''
  let objPctCache = -1

  let avisoNivelTempo = 0
  let pulsoMoedas = 0
  let pulsoBolsa = 0
  let pulsoNivel = 0

  // Cache de desenho do minimapa (evita redesenhar se nada mudou)
  let ultX = NaN
  let ultZ = NaN
  let ultAng = NaN
  let ultObjX = NaN
  let ultObjZ = NaN
  let ultTemObj = false
  let ultGrande = false
  let ultMarcasLen = -1
  let ultMarcas = null
  let ultNorteAng = NaN

  function aplicarNivel(xpNum) {
    const xp = Number.isFinite(xpNum) && xpNum >= 0 ? min(xpNum, 999999) : IDADES[1].xp
    const faixa = faixaDeXp(xp)
    const prox = IDADES[faixa.id] ?? null
    const de = faixa.xp
    const ate = prox ? prox.xp : null
    const fracao = ate === null ? 1 : max(0, min(1, (xp - de) / (ate - de)))
    const rotulo = 'Nv. ' + faixa.id
    if (rotulo !== nivelRotuloCache) {
      nivelRotuloCache = rotulo
      elNivelRotulo.textContent = rotulo
    }
    if (faixa.nome !== nivelNomeCache) {
      nivelNomeCache = faixa.nome
      elNivelNome.textContent = faixa.nome
    }
    const pct = round(fracao * 1000) / 10
    if (pct !== nivelPctCache) {
      nivelPctCache = pct
      elNivelBarra.style.width = pct + '%'
    }
    return faixa
  }
  aplicarNivel(xpInicial)

  function dispararSubiuNivel(faixa) {
    elSubiuTexto.textContent = 'Nv. ' + faixa.id + ' · ' + faixa.nome
    elSubiu.hidden = false
    avisoNivelTempo = calmoAtual ? 2.2 : 2.8
    if (!calmoAtual) {
      elNivelBox.classList.remove('pi-pulso')
      pulsoNivel = 0.3
      elNivelBox.classList.add('pi-pulso')
    }
  }

  function lancarFlutuante(texto, tipo, pos, alvoEl) {
    const slot = flutuantes[proxFlutuante]
    proxFlutuante = (proxFlutuante + 1) % POOL_FLUTUANTES
    let x = 0
    let y = 0
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) {
      x = pos.x
      y = pos.y
    } else if (alvoEl && typeof alvoEl.getBoundingClientRect === 'function') {
      const r = alvoEl.getBoundingClientRect()
      x = r.width ? r.left + r.width * 0.5 : (globalThis.innerWidth || 1280) - 120
      y = r.height ? r.bottom + 8 : 58
    } else {
      x = (globalThis.innerWidth || 1280) * 0.5
      y = 90
    }
    slot.ativo = true
    slot.t = 0
    slot.dur = calmoAtual ? 0.85 : 0.95
    slot.x = x
    slot.y = y
    slot.dy = calmoAtual ? 0 : 44
    slot.el.dataset.tipo = tipo
    slot.el.textContent = texto
    slot.el.style.opacity = '1'
    slot.el.style.transform = `translate3d(${round(x)}px, ${round(y)}px, 0) translate(-50%, 0)`
    slot.el.hidden = false
  }

  function atualizarNorte(ang) {
    const theta = ang - PI
    if (abs(theta - ultNorteAng) < 0.004 && ultGrande === grande) return
    ultNorteAng = theta
    const raio = (caixaMapa.clientWidth || (grande ? 250 : 154)) * 0.5 - 3
    const nx = sin(theta) * raio
    const ny = -cos(theta) * raio
    seloNorte.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`
  }

  function desenharMinimap(hx, hz, ang, obj, marcas) {
    if (!ctxMapa) return
    const tam = grande ? 300 : 220
    if (canvas.width !== tam || canvas.height !== tam) {
      canvas.width = tam
      canvas.height = tam
    }
    const cx = tam * 0.5
    const cy = tam * 0.5
    const raioPx = cx
    const raioVisao = grande ? RAIO_VISAO_GRANDE : RAIO_VISAO_NORMAL
    const pxPorMetro = raioPx / raioVisao
    const theta = ang - PI
    const cosA = cos(ang)
    const sinA = sin(ang)

    ctxMapa.clearRect(0, 0, tam, tam)
    ctxMapa.save()
    ctxMapa.beginPath()
    ctxMapa.arc(cx, cy, raioPx, 0, PI * 2)
    ctxMapa.clip()

    ctxMapa.fillStyle = '#185168'
    ctxMapa.fillRect(0, 0, tam, tam)

    // Desenha o canvas de relevo pré-pintado apenas deslocado e rodado
    if (baseMapa.canvas) {
      const wDes = baseMapa.largMundo * pxPorMetro
      const hDes = baseMapa.altMundo * pxPorMetro
      const offX = (baseMapa.x0 - hx) * pxPorMetro
      const offY = (baseMapa.z0 - hz) * pxPorMetro
      ctxMapa.save()
      ctxMapa.translate(cx, cy)
      ctxMapa.rotate(theta)
      ctxMapa.drawImage(baseMapa.canvas, offX, offY, wDes, hDes)
      ctxMapa.restore()
    }

    // Marcas do mapa (fase, casa, animal, pesca)
    const raioLimite = raioPx - 12
    if (Array.isArray(marcas)) {
      const visiveis = []
      for (let i = 0; i < marcas.length; i++) {
        const m = marcas[i]
        if (!m || !Number.isFinite(m.x) || !Number.isFinite(m.z)) continue
        const dx = m.x - hx
        const dz = m.z - hz
        const rx = (-dx * cosA + dz * sinA) * pxPorMetro
        const ry = (-dx * sinA - dz * cosA) * pxPorMetro
        const d2 = rx * rx + ry * ry
        if (d2 < 16 ** 2 || d2 > raioLimite * raioLimite) continue
        if (visiveis.some(p => (p.x - m.x) ** 2 + (p.z - m.z) ** 2 < (15 / pxPorMetro) ** 2)) continue
        visiveis.push(m)
        desenharIconeMarca(ctxMapa, cx + rx, cy + ry, m.tipo)
      }
    }

    // Objetivo: dentro do minimapa ou preso à borda quando está longe
    if (obj && Number.isFinite(obj.x) && Number.isFinite(obj.z)) {
      const dx = obj.x - hx
      const dz = obj.z - hz
      const rx = (-dx * cosA + dz * sinA) * pxPorMetro
      const ry = (-dx * sinA - dz * cosA) * pxPorMetro
      const d = hypot(rx, ry)
      const borda = raioPx - 11
      if (d > borda && d > 0.001) {
        const k = borda / d
        const angSeta = atan2(rx, -ry)
        desenharObjetivoMapa(ctxMapa, cx + rx * k, cy + ry * k, true, angSeta)
      } else {
        desenharObjetivoMapa(ctxMapa, cx + rx, cy + ry, false, 0)
      }
    }

    // Herói sempre no centro, apontando para cima
    desenharHeroiMapa(ctxMapa, cx, cy)
    ctxMapa.restore()
  }

  function alternarTamanho() {
    grande = !grande
    el.classList.toggle('pi-grande', grande)
    btnMapa.textContent = grande ? '−' : '+'
    btnMapa.setAttribute('aria-pressed', String(grande))
    btnMapa.setAttribute('aria-label', grande ? 'Diminuir minimapa' : 'Aumentar minimapa')
    btnMapa.title = grande ? 'Diminuir minimapa' : 'Aumentar minimapa'
    btnMapa.blur()
    ultGrande = !grande // força redesenho no próximo passo
    if (Number.isFinite(ultX)) {
      atualizarNorte(ultAng)
      desenharMinimap(ultX, ultZ, ultAng, ultTemObj ? { x: ultObjX, z: ultObjZ } : null, ultMarcas)
    }
  }
  btnMapa.addEventListener('click', alternarTamanho)

  function passo(dt, estado) {
    if (desligado) return
    const delta = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const e = estado || null

    const calmo = checarCalmo(e ? e.calmo : undefined)
    if (calmo !== calmoAtual) {
      calmoAtual = calmo
      el.classList.toggle('pi-calmo', calmoAtual)
    }

    const esconder = !!(e && e.escondido)
    if (esconder !== escondidoAtual) {
      escondidoAtual = esconder
      el.hidden = esconder
    }
    if (esconder) return

    // Moedas: contagem animada suave (ou imediata no modo calmo)
    if (e && Number.isFinite(e.moedas)) {
      moedasAlvo = max(0, e.moedas)
    }
    if (moedasVisivel !== moedasAlvo) {
      if (calmoAtual || delta <= 0) {
        moedasVisivel = moedasAlvo
      } else {
        const dif = moedasAlvo - moedasVisivel
        const passoNum = abs(dif) < 1 ? dif : dif * min(1, delta * 10)
        moedasVisivel = abs(dif) < 0.5 ? moedasAlvo : moedasVisivel + passoNum
      }
      const txt = String(round(moedasVisivel))
      if (txt !== moedasTexto) {
        moedasTexto = txt
        elMoedas.textContent = txt
      }
    }

    // Bolsa: atual/máximo
    if (e && (Number.isFinite(e.bolsa) || Number.isFinite(e.bolsaMax))) {
      if (Number.isFinite(e.bolsa)) bolsaQtd = max(0, floor(e.bolsa))
      if (Number.isFinite(e.bolsaMax) && e.bolsaMax > 0) bolsaMaxAtual = floor(e.bolsaMax)
      const txt = bolsaQtd + '/' + bolsaMaxAtual
      if (txt !== bolsaTexto) {
        bolsaTexto = txt
        elBolsa.textContent = txt
      }
      const cheia = bolsaQtd >= bolsaMaxAtual
      if (cheia !== bolsaCheia) {
        bolsaCheia = cheia
        elBolsaBox.classList.toggle('pi-cheia', cheia)
      }
    }

    // XP e nível (regra oficial de src/heroi/evolucao.js)
    if (e && Number.isFinite(e.xp) && e.xp >= 0) {
      const novoXp = min(e.xp, 999999)
      if (!nivelInicializado) {
        nivelInicializado = true
        xpAlvo = novoXp
        xpVisivel = novoXp
        const faixaInit = aplicarNivel(xpVisivel)
        nivelConhecido = faixaInit.id
      } else if (novoXp !== xpAlvo) {
        xpAlvo = novoXp
        const faixaAlvo = faixaDeXp(xpAlvo)
        if (faixaAlvo.id > nivelConhecido) {
          nivelConhecido = faixaAlvo.id
          dispararSubiuNivel(faixaAlvo)
        } else if (faixaAlvo.id < nivelConhecido) {
          nivelConhecido = faixaAlvo.id
        }
      }
    }
    if (xpVisivel !== xpAlvo) {
      if (calmoAtual || delta <= 0) {
        xpVisivel = xpAlvo
      } else {
        const dif = xpAlvo - xpVisivel
        xpVisivel = abs(dif) < 0.4 ? xpAlvo : xpVisivel + dif * min(1, delta * 8)
      }
      aplicarNivel(xpVisivel)
    }

    // Objetivo (faixa abaixo do minimapa)
    const obj = e ? e.objetivo : null
    const mostrarObj = !!(obj && obj.texto)
    if (mostrarObj !== objVisivel) {
      objVisivel = mostrarObj
      boxObjetivo.hidden = !mostrarObj
    }
    if (mostrarObj) {
      if (obj.texto !== objTextoCache) {
        objTextoCache = obj.texto
        elObjTexto.textContent = obj.texto
      }
      const total = Number.isFinite(obj.total) && obj.total > 0 ? obj.total : 0
      const feito = Number.isFinite(obj.feito) ? max(0, min(total || obj.feito, obj.feito)) : 0
      const contaTxt = total > 0 ? feito + '/' + total : ''
      if (contaTxt !== objContaCache) {
        objContaCache = contaTxt
        elObjConta.textContent = contaTxt
      }
      const pct = total > 0 ? round((feito / total) * 1000) / 10 : 0
      if (pct !== objPctCache) {
        objPctCache = pct
        elObjBarra.style.width = pct + '%'
        elObjBarra.parentElement.hidden = total <= 0
      }
    }

    // Minimapa (só redesenha quando posição, rumo, objetivo, marcas ou tamanho mudam)
    const hx = e && Number.isFinite(e.x) ? e.x : 0
    const hz = e && Number.isFinite(e.z) ? e.z : 0
    const ang = e && Number.isFinite(e.angulo) ? e.angulo : PI
    const temObjPos = !!(obj && Number.isFinite(obj.x) && Number.isFinite(obj.z))
    const ox = temObjPos ? obj.x : NaN
    const oz = temObjPos ? obj.z : NaN
    const marcas = e && Array.isArray(e.marcas) ? e.marcas : null
    const marcasLen = marcas ? marcas.length : 0

    const mudouMapa =
      abs(hx - ultX) > 0.04 ||
      abs(hz - ultZ) > 0.04 ||
      abs(ang - ultAng) > 0.005 ||
      temObjPos !== ultTemObj ||
      (temObjPos && (abs(ox - ultObjX) > 0.05 || abs(oz - ultObjZ) > 0.05)) ||
      grande !== ultGrande ||
      marcasLen !== ultMarcasLen ||
      marcas !== ultMarcas

    if (mudouMapa) {
      ultX = hx
      ultZ = hz
      ultAng = ang
      ultTemObj = temObjPos
      ultObjX = ox
      ultObjZ = oz
      ultGrande = grande
      ultMarcasLen = marcasLen
      ultMarcas = marcas
      atualizarNorte(ang)
      desenharMinimap(hx, hz, ang, temObjPos ? obj : null, marcas)
    }

    // Pulsos dos cartões
    if (pulsoMoedas > 0 && (pulsoMoedas -= delta) <= 0) elMoedasBox.classList.remove('pi-pulso')
    if (pulsoBolsa > 0 && (pulsoBolsa -= delta) <= 0) elBolsaBox.classList.remove('pi-pulso')
    if (pulsoNivel > 0 && (pulsoNivel -= delta) <= 0) elNivelBox.classList.remove('pi-pulso')

    // Temporizador do cartão de subir de nível
    if (avisoNivelTempo > 0) {
      avisoNivelTempo -= delta
      if (avisoNivelTempo <= 0) {
        avisoNivelTempo = 0
        elSubiu.hidden = true
      }
    }

    // Atualiza flutuantes ativos sem alocar nada
    for (let i = 0; i < POOL_FLUTUANTES; i++) {
      const f = flutuantes[i]
      if (!f.ativo) continue
      f.t += delta
      if (f.t >= f.dur) {
        f.ativo = false
        f.el.hidden = true
        continue
      }
      const u = f.t / f.dur
      const ease = 1 - (1 - u) * (1 - u)
      const yy = f.y - f.dy * ease
      const op = u < 0.7 ? 1 : max(0, (1 - u) / 0.3)
      f.el.style.transform = `translate3d(${round(f.x)}px, ${round(yy)}px, 0) translate(-50%, 0)`
      f.el.style.opacity = op.toFixed(2)
    }
  }

  function ganhar(dados) {
    if (desligado || !dados) return
    const pos = dados.posicaoEcra
    let offsetY = 0

    if (Number.isFinite(dados.moedas) && dados.moedas > 0) {
      const ganho = round(dados.moedas)
      moedasAlvo += ganho
      if (calmoAtual) {
        moedasVisivel = moedasAlvo
        moedasTexto = String(round(moedasVisivel))
        elMoedas.textContent = moedasTexto
      } else {
        elMoedasBox.classList.remove('pi-pulso')
        pulsoMoedas = 0.28
        elMoedasBox.classList.add('pi-pulso')
      }
      lancarFlutuante('+' + ganho, 'moeda', pos, elMoedasBox)
      offsetY += 32
    }

    if (Number.isFinite(dados.xp) && dados.xp > 0) {
      const ganhoXp = round(dados.xp)
      nivelInicializado = true
      const antesNivel = faixaDeXp(xpAlvo).id
      xpAlvo = min(999999, xpAlvo + ganhoXp)
      const faixaDepois = faixaDeXp(xpAlvo)
      if (calmoAtual) {
        xpVisivel = xpAlvo
        aplicarNivel(xpVisivel)
      }
      const posXp = pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)
        ? { x: pos.x, y: pos.y + offsetY }
        : null
      lancarFlutuante('+' + ganhoXp + ' XP', 'xp', posXp, elNivelBox)
      offsetY += 32
      if (faixaDepois.id > max(nivelConhecido, antesNivel)) {
        nivelConhecido = faixaDepois.id
        dispararSubiuNivel(faixaDepois)
      }
    }

    if (dados.item) {
      const nomeItem = typeof dados.item === 'string' ? dados.item : (dados.item.nome || 'Item')
      if (!calmoAtual) {
        elBolsaBox.classList.remove('pi-pulso')
        pulsoBolsa = 0.28
        elBolsaBox.classList.add('pi-pulso')
      }
      const posItem = pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)
        ? { x: pos.x, y: pos.y + offsetY }
        : null
      lancarFlutuante('+1 ' + nomeItem, 'item', posItem, elBolsaBox)
    }
  }

  function desligar() {
    if (desligado) return
    desligado = true
    btnMapa.removeEventListener('click', alternarTamanho)
    globalThis.removeEventListener?.('storage', aoMudarStorage)
    el.remove()
  }

  return { passo, ganhar, desligar }
}
