// Sons já existentes em `audio.js` para os momentos da história (etapa 6).
// Módulo puro: sem DOM, sem Three.js e sem ficheiros de áudio novos.
//
// - Os papéis comuns ficam em silêncio, para não cansar.
// - Cada momento toca uma vez por sessão, nunca durante um aviso, um ataque ou com H.
// - Na primeira vitória `audio.js` já toca `conclusao`: o nó só soa ao repetir a rota.
//
// A arena e o resumo passam pela mesma instância em apresentarHistoria.
// Confronto.feita indica se esta visita começou com a rota já vencida.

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
  passo({ abertura, vitorias = 0, repetida, cartao, final, inimigos, perigo, oculto } = {}) {
    const gestos = final?.gestos ?? []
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
    // O efeito da primeira vitória não gasta a descoberta da próxima visita.
    if (repetida !== undefined) this.calado = !repetida
    if (oculto || perigo || inimigos?.some(ameaca)) return null

    const imagem = final?.origem === 'verso' && final.indice < 3 && 'folha:' + final.indice
    let gesto
    for (const g of gestos) {
      if (!this.tocados.has('gesto:' + g)) { gesto = 'gesto:' + g; break }
    }
    const momentos = [
      [final?.concluido && 'final', 'final'],
      [no && !this.calado, 'noSolto'],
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
