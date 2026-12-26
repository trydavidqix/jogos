// Liga cada fase ao jogo inteiro: regista a visita, marca a fase quando o cartão de fim
// aparece e põe nele o caminho para a fase seguinte e para a ilha-maquete.
// É importado pelo painel de conforto, que todas as fases já usam.
import { porPagina, TRAVESSIA } from './lugares.js'
import { visitar, concluir, proximo } from './registo.js'

export const MAPA = 'jogo.html'
export const irParaIlhas = () => { location.href = MAPA }

export function ligarPassagem(doc = document) {
  const caminho = doc.location?.pathname ?? '', lugar = porPagina(caminho) ?? (/(^|\/)brinquedo(\.html)?$/.test(caminho) ? TRAVESSIA : null)
  if (!lugar) return null
  visitar(lugar.id)
  let feito = false
  const ver = () => {
    const fim = doc.querySelector('.f1-fim')
    if (feito || !fim || fim.hidden) return
    feito = true; olho.disconnect(); concluir(lugar.id)
    const prox = proximo(lugar.id), linha = doc.createElement('div')
    linha.style.cssText = 'display:flex;gap:.6em;justify-content:center;flex-wrap:wrap;margin-top:.7em'
    const botao = (texto, pagina) => {
      const b = doc.createElement('button'); b.type = 'button'; b.textContent = texto
      b.style.pointerEvents = 'auto'; b.onclick = () => { doc.location.href = pagina }; linha.append(b); return b
    }
    if (prox) botao(`Seguir para ${prox.nome}`, prox.pagina).dataset.seguir = prox.id
    botao('Ver as ilhas', MAPA)
    fim.append(linha)
  }
  const olho = new MutationObserver(ver)
  olho.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] })
  ver()
  return lugar
}
