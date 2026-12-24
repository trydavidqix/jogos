// Lado visual puro das etapas 4 e 5 ("O verso e a volta" e "Os desvios").
// Devolve apenas strings HTML a partir do estado de `Final`, `Desvios`, `Jornada` e `Fase`.
// Sem DOM, sem Three.js e sem textos inventados: todas as falas vêm dos módulos existentes.
//
// Como ligar em `mundo.html` / `marcos.js` / `textos.js`:
//   import './mapa/folhaVerso.css'
//   import { htmlVerso, htmlFinal, htmlLembrancas } from './mapa/folhaVerso.js'
//   // Revelação após R8: container.innerHTML = htmlVerso({ ...final.estado(), r8, p6, p8, passo: final.indice })
//   // Página final (P9): container.innerHTML = htmlFinal({ ...final.estado(), r8, p8 })
//   // Segunda página do diário M: container.innerHTML = htmlLembrancas({ ...desvios.estado(), tesouros: progresso.tesouros, r8 })
//
// Sigilo: antes de R8 vencida (`!r8` e `!(vitorias >= 8)`), `htmlVerso` e `htmlFinal`
// devolvem '' e `htmlLembrancas` não expõe `posR8` de Mira nem qualquer dado da revelação.
// Segurança: nada vindo do progresso salvo é interpolado no HTML sem corresponder a um id conhecido.

import { desenho } from './desenhos.js'
import {
  tituloHistoria,
  fundoFinal,
  quadrosDoVerso,
  resumoOitoLuzes,
  notaDoBiscoito,
} from './verso.js'
import {
  lendas,
  frasesIdade,
  catalogoDesvios,
  reciboDeMira,
} from './desvios.js'
import { reliquias } from '../campanha/falas.js'
import { IDADES } from '../heroi/evolucao.js'

const temR8 = e => Boolean(e?.r8 || (Number.isFinite(e?.vitorias) && e.vitorias >= 8))
const temP8 = e => Boolean(e?.p8 || e?.farol)
const temP6 = e => Boolean(e?.p6 || e?.guardia)

const IDS_LENDAS = new Set(lendas.map(l => l.id))
const IDS_DESVIOS = new Set(catalogoDesvios.map(d => d.id))
const IDS_GESTOS = new Set(['aceno', 'pesca'])

function coletarIds(fonte, permitidos) {
  const out = new Set()
  if (!fonte) return out
  const lista = fonte instanceof Set ? fonte : Array.isArray(fonte) ? fonte : null
  if (!lista) return out
  for (const item of lista) {
    if (permitidos.has(item)) out.add(item)
  }
  return out
}

function coletarReliquias(estado) {
  const out = new Set()
  const mask = estado?.tesouros
  if (Number.isInteger(mask) && mask > 0) {
    for (let i = 0; i < reliquias.length; i++) {
      if (mask & (1 << i)) out.add(i)
    }
  }
  const lista = estado?.reliquias instanceof Set
    ? estado.reliquias
    : Array.isArray(estado?.reliquias)
      ? estado.reliquias
      : null
  if (lista) {
    for (const i of lista) {
      if (Number.isInteger(i) && i >= 0 && i < reliquias.length) out.add(i)
    }
  }
  return out
}

function coletarIdades(fonte) {
  const out = new Set()
  if (!fonte) return out
  const lista = fonte instanceof Set ? fonte : Array.isArray(fonte) ? fonte : null
  if (!lista) return out
  for (const n of lista) {
    if (Number.isInteger(n) && frasesIdade[n]) out.add(n)
  }
  return out
}

function svgDecorativo(svg) {
  if (!svg) return ''
  return svg
    .replace(/\srole="img"/g, '')
    .replace(/<title>.*?<\/title>/, '')
    .replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
}

// Ornamentos puramente decorativos (sem texto, sempre com aria-hidden="true").
const SVG_FUNDO_LENTE =
  '<svg class="fv-marca-svg" viewBox="0 0 420 260" aria-hidden="true" focusable="false" fill="none">' +
  '<circle cx="210" cy="130" r="108" stroke="currentColor" stroke-width="1.6" stroke-dasharray="6 8"/>' +
  '<circle cx="210" cy="130" r="76" stroke="currentColor" stroke-width="1.4"/>' +
  '<circle cx="210" cy="130" r="44" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 6"/>' +
  '<path d="M26 130 L132 130 M288 130 L394 130 M210 14 L210 54 M210 206 L210 246" stroke="currentColor" stroke-width="1.2"/>' +
  '<path d="M68 58 L152 100 M352 58 L268 100 M68 202 L152 160 M352 202 L268 160" stroke="currentColor" stroke-width="1.1"/>' +
  '</svg>'

const SVG_FUNDO_ASA =
  '<svg class="fv-marca-svg" viewBox="0 0 420 260" aria-hidden="true" focusable="false" fill="none">' +
  '<path d="M26 206 C76 112 146 66 210 108 C274 66 344 112 394 206" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
  '<path d="M52 216 C102 142 156 106 210 136 C264 106 318 142 368 216" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
  '<path d="M84 222 C128 168 168 140 210 164 C252 140 292 168 336 222" stroke="currentColor" stroke-width="1.2" stroke-dasharray="5 7" stroke-linecap="round"/>' +
  '</svg>'

const SVG_FUNDO_LISO =
  '<svg class="fv-marca-svg" viewBox="0 0 420 260" aria-hidden="true" focusable="false" fill="none">' +
  '<circle cx="210" cy="128" r="88" stroke="currentColor" stroke-width="1.3" stroke-dasharray="6 8"/>' +
  '<path d="M54 198 C108 124 158 92 210 124 C262 92 312 124 366 198" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
  '</svg>'

const SVG_LINHA_SOLTA =
  '<svg class="fv-linha-svg" viewBox="0 0 260 28" aria-hidden="true" focusable="false" fill="none">' +
  '<path class="fv-fio-solto" d="M8 16 C48 4 82 24 126 13 C164 4 196 22 232 12 C242 9 250 11 254 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
  '</svg>'

const SVG_ACENO =
  '<svg class="fv-gesto-svg" viewBox="0 0 120 120" role="img" fill="none" stroke="var(--tinta,#23414a)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">' +
  '<title>Mão acenando</title>' +
  '<path d="M44 74 L36 42 C35 37 41 35 44 40 L51 60 L50 31 C50 26 57 26 58 31 L60 58 L66 33 C67 28 74 30 73 35 L68 61 L78 44 C81 40 87 43 84 48 L72 74 C69 86 58 92 48 90 C38 88 33 80 32 70 L28 60 C26 55 32 52 36 56 L44 74 Z" fill="var(--aguada,#7aa9b2)" fill-opacity=".24"/>' +
  '<path d="M22 34 Q18 44 22 54 M96 32 Q102 42 96 52" stroke="var(--ambar,#e08a2e)" stroke-width="2.8"/>' +
  '</svg>'

const FUNDOS_SVG = Object.freeze({
  lente: SVG_FUNDO_LENTE,
  asa: SVG_FUNDO_ASA,
  liso: SVG_FUNDO_LISO,
})

// A primeira pata assina o papel. A outra chega junto da mão no primeiro passo.
export function htmlGesto(origem, cartao) {
  if (origem === 'duasPartes') return cartao.desenho ? SVG_LINHA_SOLTA + desenho('noAberto') : ''
  if (origem === 'p9Abertura' || origem === 'p9Sentou') return desenho('pata') + desenho('boia')
  if (origem === 'p9Gesto' || origem === 'p9OutroGesto') {
    return (cartao.desenho === 'boia' ? desenho('boia') : SVG_ACENO) + desenho('maoEPata')
  }
  if (origem === 'p9Fim' && cartao.desenho === 'maoEPata') return desenho('pata') + desenho('maoEPata')
  return desenho(cartao.desenho)
}

// A folha virada: três imagens da revelação, uma de cada vez em destaque,
// fala por baixo e as anteriores pequenas ao lado. Antes de R8 vencida devolve ''.
export function htmlVerso(estado = {}) {
  if (!temR8(estado)) return ''
  const p6 = temP6(estado)
  const p8 = temP8(estado)
  const quadros = quadrosDoVerso({ r8: true, p6, p8 })
  const bruto = Number.isInteger(estado.passo)
    ? estado.passo
    : Number.isInteger(estado.indice)
      ? estado.indice
      : 2
  const passo = Math.max(0, Math.min(quadros.length - 1, bruto))
  const imagemAtiva = Math.min(passo, 2)
  const atual = quadros[passo]
  const artePrincipal = imagemAtiva === 0 ? 'verso1' : imagemAtiva === 1 ? 'verso2' : 'verso3'

  const anteriores = []
  for (let i = 0; i < imagemAtiva; i++) {
    const q = quadros[i]
    anteriores.push(
      `<figure class="fv-anterior">` +
        `<div class="fv-miniatura">${desenho(q.desenho)}</div>` +
      `</figure>`,
    )
  }

  const pontos = [0, 1, 2].map(i =>
    `<i class="fv-ponto${i === imagemAtiva ? ' fv-ponto-ativo' : i < imagemAtiva ? ' fv-ponto-feito' : ''}" aria-hidden="true"></i>`,
  ).join('')

  const assinatura = passo >= 2
    ? `<span class="fv-assinatura fv-carimbo${p8 ? ' fv-acesa' : ''}">${desenho('pata')}</span>`
    : ''

  const resumo = estado.resumo || (estado.resumo !== false && passo === quadros.length - 1)
    ? resumoOitoLuzes({ r8: true, p8 }) : null
  const rodape = resumo
    ? `<footer class="fv-rodape-verso">` +
        `<span class="fv-rodape-arte" aria-hidden="true">${svgDecorativo(desenho(resumo.desenho))}</span>` +
        `<p class="fv-rodape-texto">${resumo.texto}</p>` +
      `</footer>`
    : ''

  return (
    `<article class="fv-folha fv-verso${anteriores.length ? ' fv-com-anteriores' : ''}" data-passo="${passo}">` +
      `<header class="fv-cabecalho">` +
        `<div class="fv-cabecalho-texto">` +
          `<small class="fv-etiqueta">${atual.titulo}</small>` +
          `<h2 class="fv-titulo">${tituloHistoria({ r8: true, segundaPata: false })}</h2>` +
        `</div>` +
        `<div class="fv-passos" aria-hidden="true">${pontos}</div>` +
      `</header>` +
      `<div class="fv-corpo-verso">` +
        (anteriores.length ? `<aside class="fv-anteriores" aria-label="Imagens anteriores">${anteriores.join('')}</aside>` : '') +
        `<div class="fv-palco">` +
          `<figure class="fv-destaque">` +
            `<div class="fv-quadro">${desenho(artePrincipal)}</div>` +
            `<figcaption class="fv-fala fv-fala-${atual.tipo}${assinatura ? ' fv-fala-assinada' : ''}">` +
              `<div class="fv-fala-corpo">` +
                `<strong class="fv-falante">${atual.titulo}</strong>` +
                `<p class="fv-texto">${atual.texto}</p>` +
              `</div>` +
              assinatura +
            `</figcaption>` +
          `</figure>` +
        `</div>` +
      `</div>` +
      rodape +
    `</article>`
  )
}

// A última página: mão e pata, fundo (lente, asa ou liso), boia se pescou,
// título inteiro e nota do biscoito. Antes de R8 vencida devolve ''.
export function htmlFinal(estado = {}) {
  if (!temR8(estado)) return ''
  const segundaPata = Boolean(estado.segundaPata)
  const p8 = estado.p8 === undefined && estado.farol === undefined ? segundaPata : temP8(estado)
  if (!p8 && !segundaPata) return ''

  const primeiraConclusao = estado.primeiraConclusao === 'farol' || estado.primeiraConclusao === 'nos'
    ? estado.primeiraConclusao
    : null
  const fundo = fundoFinal({ r8: true, p8: true, primeiraConclusao }) ?? 'liso'
  const gestos = coletarIds(estado.gestos, IDS_GESTOS)
  const titulo = tituloHistoria({ r8: true, segundaPata })
  const nota = notaDoBiscoito({ r8: true, segundaPata })

  const marcasGesto = []
  if (gestos.has('aceno')) {
    marcasGesto.push(`<div class="fv-gesto fv-gesto-aceno">${SVG_ACENO}</div>`)
  }
  if (gestos.has('pesca')) {
    marcasGesto.push(`<div class="fv-gesto fv-gesto-pesca">${desenho('boia')}</div>`)
  }

  const centroArte = segundaPata
    ? '<div class="fv-primeira-pata">' + desenho('pata') + '</div>' + desenho('maoEPata')
    : desenho('pata')

  const blocoNota = nota
    ? `<aside class="fv-nota-biscoito">` +
        `<div class="fv-biscoito-arte">${desenho(nota.desenho)}</div>` +
        `<div class="fv-biscoito-texto">` +
          `<strong class="fv-etiqueta">${nota.titulo}</strong>` +
          `<p class="fv-texto-nota">${nota.texto}</p>` +
        `</div>` +
      `</aside>`
    : ''

  return (
    `<article class="fv-folha fv-final fv-fundo-${fundo}">` +
      `<div class="fv-marca-fundo" aria-hidden="true">${FUNDOS_SVG[fundo]}</div>` +
      `<header class="fv-cabecalho-final">` +
        `<div class="fv-linha-solta" aria-hidden="true">${SVG_LINHA_SOLTA}</div>` +
        `<h2 class="fv-titulo-final">${titulo}</h2>` +
      `</header>` +
      `<div class="fv-centro-final">` +
        `<div class="fv-selo-final${segundaPata ? ' fv-carimbo' : ''}">${centroArte}</div>` +
        (marcasGesto.length ? `<div class="fv-gestos">${marcasGesto.join('')}</div>` : '') +
      `</div>` +
      blocoNota +
    `</article>`
  )
}

// Segunda página do diário: lendas (frente e verso), relíquias, desvios e frases de idade.
// O que falta aparece como espaço vazio, sem revelar o que é.
export function htmlLembrancas(estado = {}) {
  const r8 = temR8(estado)
  const lendasVistas = coletarIds(estado?.lendas, IDS_LENDAS)
  const reliquiasVistas = coletarReliquias(estado)
  const desviosFeitos = coletarIds(estado?.feitos, IDS_DESVIOS)
  const idadesVistas = coletarIdades(estado?.idades)
  const temMira = Boolean(estado?.mercador) || desviosFeitos.has('s11')
  const recibo = temMira ? reciboDeMira({ mercador: true, r8 }) : null

  const itensLendas = lendas.map(l => {
    if (!lendasVistas.has(l.id)) {
      return `<li class="fv-item fv-vazio" aria-label="Lenda ainda não encontrada"><span class="fv-lacuna" aria-hidden="true">◇</span></li>`
    }
    return (
      `<li class="fv-item fv-item-lenda">` +
        `<strong class="fv-item-titulo">${l.titulo}</strong>` +
        `<p class="fv-lenda-frente">${l.frente}</p>` +
        `<p class="fv-lenda-verso">${l.verso}</p>` +
      `</li>`
    )
  }).join('')

  const itensReliquias = reliquias.map((rel, i) => {
    if (!reliquiasVistas.has(i)) {
      return `<li class="fv-item fv-vazio" aria-label="Relíquia ainda não encontrada"><span class="fv-lacuna" aria-hidden="true">◇</span></li>`
    }
    return (
      `<li class="fv-item fv-item-reliquia">` +
        `<strong class="fv-item-titulo"><span class="fv-diamante" aria-hidden="true">◆</span>${rel.titulo}</strong>` +
        `<p class="fv-item-texto">${rel.texto}</p>` +
      `</li>`
    )
  }).join('')

  const itensDesvios = catalogoDesvios.map(d => {
    if (!desviosFeitos.has(d.id)) {
      return `<li class="fv-item fv-vazio" aria-label="Desvio ainda não encontrado"><span class="fv-lacuna" aria-hidden="true">○</span></li>`
    }
    const detalhe = d.id !== 's11' && d.cartao
      ? `<p class="fv-item-texto">${d.cartao.texto}</p>`
      : ''
    return (
      `<li class="fv-item fv-item-desvio">` +
        `<strong class="fv-item-titulo"><span class="fv-feito" aria-hidden="true">✓</span>${d.nome}</strong>` +
        `<small class="fv-item-lugar">${d.lugar}</small>` +
        detalhe +
      `</li>`
    )
  }).join('')

  const blocoRecibo = recibo
    ? `<div class="fv-recibo">` +
        `<ul class="fv-recibo-falas">` +
          recibo.linhas.map(f => `<li class="fv-recibo-linha"><strong>${f.titulo}:</strong> ${f.texto}</li>`).join('') +
          (recibo.posR8
            ? `<li class="fv-recibo-linha fv-recibo-pos">${svgDecorativo(desenho(recibo.posR8.desenho))}<span><strong>${recibo.posR8.titulo}:</strong> ${recibo.posR8.texto}</span></li>`
            : '') +
        `</ul>` +
      `</div>`
    : ''

  const itensIdades = IDADES.map(faixa => {
    if (!idadesVistas.has(faixa.id)) {
      return `<li class="fv-item fv-item-idade fv-vazio" aria-label="Lembrança de idade ainda não registrada"><span class="fv-risco" aria-hidden="true"></span><span class="fv-lacuna" aria-hidden="true">—</span></li>`
    }
    return (
      `<li class="fv-item fv-item-idade">` +
        `<span class="fv-risco fv-risco-cheio" aria-hidden="true"></span>` +
        `<div class="fv-idade-corpo">` +
          `<strong class="fv-item-titulo">${faixa.nome} · ${faixa.anos} anos</strong>` +
          `<p class="fv-item-texto">${frasesIdade[faixa.id].texto}</p>` +
        `</div>` +
      `</li>`
    )
  }).join('')

  return (
    `<article class="fv-folha fv-lembrancas">` +
      `<header class="fv-cabecalho fv-cabecalho-lembrancas">` +
        `<div class="fv-cabecalho-texto">` +
          `<small class="fv-etiqueta">Diário do Mar de Âmbar</small>` +
          `<h2 class="fv-titulo">Lembranças</h2>` +
        `</div>` +
        `<div class="fv-resumo-contas">` +
          `<span class="fv-conta">${lendasVistas.size}/${lendas.length} lendas</span>` +
          `<span class="fv-conta">${reliquiasVistas.size}/${reliquias.length} relíquias</span>` +
          `<span class="fv-conta">${desviosFeitos.size}/${catalogoDesvios.length} desvios</span>` +
        `</div>` +
      `</header>` +
      `<div class="fv-grade-lembrancas">` +
        `<section class="fv-secao">` +
          `<h3 class="fv-subtitulo">Lendas <span class="fv-contagem">${lendasVistas.size}/${lendas.length}</span></h3>` +
          `<ul class="fv-lista fv-lista-lendas">${itensLendas}</ul>` +
        `</section>` +
        `<section class="fv-secao">` +
          `<h3 class="fv-subtitulo">Relíquias <span class="fv-contagem">${reliquiasVistas.size}/${reliquias.length}</span></h3>` +
          `<ul class="fv-lista fv-lista-reliquias">${itensReliquias}</ul>` +
        `</section>` +
        `<section class="fv-secao">` +
          `<h3 class="fv-subtitulo">Desvios <span class="fv-contagem">${desviosFeitos.size}/${catalogoDesvios.length}</span></h3>` +
          `<ul class="fv-lista fv-lista-desvios">${itensDesvios}</ul>` +
          blocoRecibo +
        `</section>` +
        `<section class="fv-secao">` +
          `<h3 class="fv-subtitulo">Tamanhos de mão <span class="fv-contagem">${idadesVistas.size}/${IDADES.length}</span></h3>` +
          `<ol class="fv-lista fv-lista-idades">${itensIdades}</ol>` +
        `</section>` +
      `</div>` +
    `</article>`
  )
}
