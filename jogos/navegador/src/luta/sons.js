// Sons da Luta de Legumes usando apenas MP3 que já existem em public/mapa/sons,
// ligados ao painel de conforto (volumes, limite de sons fortes e modo calmo) via audioDaPagina.
import { audioDaPagina } from '../conforto/audio.js'

const PREPARAR = [
  'valdora', 'bronze', 'asa', 'pinca', 'madeira', 'cristal',
  'rolha', 'concha', 'perola', 'disco', 'madeiraVelha', 'mosaico', 'aro',
]

const MAPA_SOM = {
  inicio_ronda: ['aro', 0.36, 1.04],
  aviso_soco: ['bronze', 0.22, 1.28],
  soco: ['asa', 0.32, 1.36],
  defendeu: ['madeira', 0.40, 1.12],
  aparou: ['cristal', 0.52, 1.18],
  membro_solto: ['rolha', 0.50, 1.06],
  membro_apanhado: ['concha', 0.42, 1.14],
  cresceu: ['perola', 0.44, 1.18],
  fim_ronda: ['disco', 0.46, 0.86],
  empate_ronda: ['madeiraVelha', 0.38, 0.96],
  fim_luta: ['mosaico', 0.50, 1.0],
}

export function criarSonsLuta(pref) {
  let ativo = false
  return audioDaPagina(pref, (mix) => ({
    atualizar(estado) {
      if (!ativo) {
        ativo = true
        mix.ajustar({ valdora: 0.22 })
      }
      if (!estado?.eventos?.length) return
      for (const ev of estado.eventos) {
        if (ev.tipo === 'acerto') {
          const tom = 0.90 + (ev.combo || 1) * 0.11
          mix.tocar('pinca', ev.combo === 3 ? 0.50 : 0.40, tom)
        } else if (MAPA_SOM[ev.tipo]) {
          const [nome, vol, vel] = MAPA_SOM[ev.tipo]
          mix.tocar(nome, vol, vel)
        }
      }
    },
    desligar() {},
  }), PREPARAR, [])
}
