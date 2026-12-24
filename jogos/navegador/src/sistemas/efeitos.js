import {criarAudio, eventosDeTransicao, sonsDasArmas} from './audio.js'

// O catálogo comum dá nomes aos eventos. O mapa tem seu próprio banco de gravações.
export function criarEfeitosDoJogo(criar = url => new Audio(url)) {
  return criarAudio({criarPlayer: url => criar(url.replace(/^\/audio\//, '/mapa/acoes/'))})
}

export function sonsDeCombate(eventos) {
  if (!eventos.length) return []
  // A onda da âncora reutiliza o desenho de bolhas. O metal já soou
  // no impacto. Erguer o escudo também não é um golpe de remo.
  const sons = sonsDasArmas(eventos.filter(e => {
    if (e.tipo === 'explosao_bolhas') return e.arma?.startsWith('baiacu_')
    return !(e.tipo === 'disparou' && e.tipoArma === 'escudo' && e.modo === 'forte')
  }))
  if (!sons.includes('escudo') && eventos.some(e => e.tipo === 'disparou' &&
    e.tipoArma === 'escudo' && e.modo === 'forte')) sons.push('escudo')
  return sons
}

// Se a pesca for cancelada antes de soltar a boia, a vara não chega a soar.
export function avancarPesca(pesca, dt, cana, angulo, alcance) {
  const antes = cana.fase
  const passo = pesca.passo(dt, cana, angulo, alcance)
  if (antes === 'solta' && cana.fase === 'voa') passo.evento = 'lancamento'
  return passo
}

export function transicoesDoJogo(antes, atual, armas) {
  const eventos = eventosDeTransicao(antes, atual)
  // Uma pisada ou uma rede também atordoa. Só houve aparo se o golpe
  // encontrou o escudo levantado. Um bloqueio da arma já tem seu impacto.
  return eventos.filter(som => {
    // O arco do templo já entrega o nadador em profundidade, sem cair na superfície.
    if (som === 'aguaEntrada') return !atual.submerso
    if (som === 'derrapagem') return !atual.transicao && !atual.passagem
    if (som === 'aparo') return atual.aparou
    if (som === 'escudo') return !armas.includes('escudo')
    if (som === 'inimigoDerrotado') return !eventos.includes('conclusao')
    return true
  })
}
