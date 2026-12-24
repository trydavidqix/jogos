// Efeitos curtos do arquipélago. Só reagimos ao que de fato mudou no mundo.
export function criarSonsMapa(criar = url => new Audio(url)) {
  const sons = {}
  for (const [nome, volume] of Object.entries({ mapa: .7, gancho: .68, raposa: .48 })) {
    const som = criar('/mapa/sons/' + nome + '.mp3')
    som.preload = 'auto'
    som.volume = volume
    sons[nome] = som
  }
  function tocar(nome) {
    const som = sons[nome]
    som.currentTime = 0
    som.play()?.catch(erro => {
      // Antes do primeiro gesto, o navegador pode recusar o chamado espontâneo.
      if (!['NotAllowedError', 'AbortError'].includes(erro.name)) console.warn(nome, erro)
    })
  }
  let sentada = false, proximo = 0
  return {
    mapa(aberto) {
      if (aberto) tocar('mapa')
      else sons.mapa.pause()
    },
    argola(anterior, salto) {
      if (salto && salto !== anterior) tocar('gancho')
    },
    companheira(guia, mov, ocupado) {
      const sentou = guia?.estado === 'sentar'
      const chegou = sentou && !sentada
      sentada = sentou
      if (ocupado || !guia?.visivel || mov.nadando || !sentou) {
        if (!sons.raposa.paused) sons.raposa.pause()
        return
      }
      if (!chegou || mov.tempo < proximo || !mov.noChao || guia.presenca < .9) return
      if (Math.hypot(guia.pos.x - mov.pos.x, guia.pos.z - mov.pos.z) > 3) return
      tocar('raposa')
      proximo = mov.tempo + 15
    },
  }
}
