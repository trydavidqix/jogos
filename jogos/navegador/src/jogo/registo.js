// Gravação comum: que lugares já foram concluídos, onde o jogador estava e a cópia de tudo.
// Cada fase continua dona da sua chave; aqui só se regista o que é do jogo inteiro. Sem DOM.
import { LUGARES, TRAVESSIA } from './lugares.js'

export const CHAVE_JOGO = 'oito-ilhas-v1'
/** Só estas chaves entram e saem numa cópia. */
export const CHAVES = [
  CHAVE_JOGO, ...LUGARES.map((l) => l.save), TRAVESSIA.save, 'geada-semente', 'celeste-semente', 'ecos-semente', 'abismo-semente', 'volta-semente',
  'conforto-v1', 'mochila-v1', 'casa-v1', ...['forte', 'valdora', 'floresta', 'forja', 'geada', 'celeste', 'ecos'].map((i) => `casa-${i}-v1`), 'mar-v1', 'montarias-v1', 'animais-fase-v1', 'luta-v1', 'olhos-abelha-v1', 'olhos-esquilo-v1', 'olhos-peixe-v1', 'ilha-v1', 'reino-v1', 'formas-mapa-v1',
  'heroi-xp-v1', 'armas-v1', 'ambar-bilhete-v1', 'ambar-expedicoes-v1', 'ambar-fase-1-v1',
]
const ids = new Set(LUGARES.map((l) => l.id))
const casa = () => { try { return globalThis.localStorage ?? null } catch { return null } }

export function lerJogo(loja = casa()) {
  let d = null
  try { d = JSON.parse(loja.getItem(CHAVE_JOGO)) } catch {}
  return {
    feitas: Array.isArray(d?.feitas) ? [...new Set(d.feitas.filter((i) => ids.has(i)))] : [],
    ultima: ids.has(d?.ultima) ? d.ultima : '',
  }
}
function guardar(e, loja) { try { loja.setItem(CHAVE_JOGO, JSON.stringify(e)); return true } catch { return false } }
export function visitar(id, loja = casa()) {
  const e = lerJogo(loja); if (!ids.has(id) || e.ultima === id) return e
  e.ultima = id; guardar(e, loja); return e
}
export function concluir(id, loja = casa()) {
  const e = lerJogo(loja); if (!ids.has(id) || e.feitas.includes(id)) return e
  e.feitas.push(id); guardar(e, loja); return e
}
/** Lugar a seguir na história a partir de um deles; null no fim. */
export const seguinte = (id) => LUGARES[LUGARES.findIndex((l) => l.id === id) + 1] ?? null
/** O que o cartão de fim oferece: a travessia, quando há uma pelo caminho, ou o lugar a seguir. */
export const proximo = (id) => id === TRAVESSIA.de ? TRAVESSIA : id === TRAVESSIA.id ? LUGARES.find((l) => l.id === TRAVESSIA.para) : seguinte(id)
/** Para onde o botão "Continuar" leva: o que ficou a meio ou o primeiro por fazer. */
export function continuar(e) {
  if (e.ultima && !e.feitas.includes(e.ultima)) return LUGARES.find((l) => l.id === e.ultima)
  return LUGARES.find((l) => !e.feitas.includes(l.id)) ?? LUGARES[0]
}
export const comecou = (l, loja = casa()) => { try { return loja.getItem(l.save) !== null } catch { return false } }

export function copiar(loja = casa()) {
  const dados = {}
  for (const k of CHAVES) { const v = loja.getItem(k); if (v !== null) dados[k] = v }
  return JSON.stringify({ jogo: 'O Segredo das Oito Ilhas', versao: 1, dados })
}
/** Repõe uma cópia. Ou entra toda ou não muda nada. Devolve quantas partes repôs; 0 se não serve. */
export function repor(texto, loja = casa()) {
  let d; try { d = JSON.parse(texto) } catch { return 0 }
  if (d?.versao !== 1 || !d.dados || typeof d.dados !== 'object') return 0
  const pares = Object.entries(d.dados).filter(([k]) => CHAVES.includes(k))
  if (!pares.length) return 0
  for (const [, v] of pares) { if (typeof v !== 'string') return 0; try { JSON.parse(v) } catch { return 0 } }
  const antes = CHAVES.map((k) => [k, loja.getItem(k)])
  try {
    for (const k of CHAVES) loja.removeItem(k)
    for (const [k, v] of pares) loja.setItem(k, v)
    return pares.length
  } catch {
    for (const [k, v] of antes) { try { v === null ? loja.removeItem(k) : loja.setItem(k, v) } catch {} }
    return 0
  }
}
