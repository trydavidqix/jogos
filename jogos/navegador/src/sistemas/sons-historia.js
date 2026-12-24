// Sons já existentes em `audio.js` para os momentos da história (etapa 6).
// Módulo puro: sem DOM, sem Three.js e sem ficheiros de áudio novos.
//
// - Os papéis comuns ficam em silêncio, para não cansar.
// - Cada momento toca uma vez por sessão, nunca durante um aviso, um ataque ou com H.
// - Na primeira vitória `audio.js` já toca `conclusao`: o nó só soa ao repetir a rota.
//
// Como ligar em `src/mundo.js`, no fim de `quadro(dt)`, depois de `textos.historia`:
//   const sonsHistoria = new SonsHistoria()
//   const som = sonsHistoria.passo({
//     abertura: folha.abertura, vitorias: expedicao.vitorias, cartao: fala ?? ilha,
//     final: folha.final, inimigos: (expedicao.jogo ?? noturnos)?.todos,
//     perigo: mov.emRecuo || expedicao.jogo?.queimadura > 0,
//     oculto: document.body.classList.contains('limpo'),
//   })
//   if (som) audio.tocar(som)
// `resumoFinal(dt)` também vira a folha: chamar lá com a mesma informação.

export const SONS_HISTORIA = Object.freeze({
  papelNovo: 'interacao',
  noSolto: 'descoberta',
  folhaVirando: 'ui',
  gestoFinal: 'interacao',
  final: 'conclusao',
})

const ameaca = o => o.vida > 0 && (o.fase === 'aviso' || o.fase === 'ataque')

export class SonsHistoria {
  tocados = new Set()
  vitorias = null

  // Devolve o som a tocar neste quadro, ou null.
  passo({ abertura, vitorias = 0, cartao, final, inimigos, perigo, oculto } = {}) {
    const gestos = [...final?.gestos ?? []]
    const no = cartao?.no === 'noAberto' && 'no:' + cartao.texto
    // O que já vinha feito no progresso guardado não toca ao abrir o jogo.
    if (this.vitorias === null) {
      if (abertura) this.tocados.add('papelNovo')
      if (final?.concluido) this.tocados.add('final')
      for (const g of gestos) this.tocados.add('gesto:' + g)
      this.vitorias = vitorias
    }
    if (vitorias > this.vitorias) {
      this.vitorias = vitorias
      this.calado = true
    }
    if (no && this.calado) {
      this.tocados.add(no)
      this.calado = false
    }
    if (oculto || perigo || inimigos?.some(ameaca)) return null

    const imagem = final?.origem === 'verso' && final.indice < 3 && 'folha:' + final.indice
    const gesto = gestos.map(g => 'gesto:' + g).find(g => !this.tocados.has(g))
    const momentos = [
      [final?.concluido && 'final', 'final'],
      [no, 'noSolto'],
      [imagem, 'folhaVirando'],
      [gesto, 'gestoFinal'],
      [abertura && 'papelNovo', 'papelNovo'],
    ]
    for (const [chave, som] of momentos) {
      if (!chave || this.tocados.has(chave)) continue
      this.tocados.add(chave)
      return SONS_HISTORIA[som]
    }
    return null
  }
}
