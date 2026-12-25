import { audioDaPagina } from '../conforto/audio.js'

const efeitos = {
  abrir: ['rolha', .16, .91],
  guardar: ['madeira', .21, 1.17],
  comer: ['cogumelo', .2, 1.09],
  pegar: ['perola', .24, .93],
}

export function sonsMochila(pref) {
  let mix
  const audio = audioDaPagina(pref, m => {
    mix = m
    return { atualizar() {}, desligar() {} }
  }, Object.values(efeitos).map(([nome]) => nome), [])
  return {
    tocar(evento) {
      audio.atualizar(null, 0)
      mix?.tocar(...efeitos[evento])
    },
    desligar: () => audio.desligar(),
  }
}
