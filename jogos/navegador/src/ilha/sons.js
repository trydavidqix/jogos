// A mistura da página aplica os volumes, o limite e o modo calmo.
export const acoes = ['ui-click', 'discovery', 'expedition-complete']
const efeitos = {
  terra: ['terra', .24, .93], planta: ['folhas', .21, .94], objeto: ['rolha', .19, .9],
  barco: ['poca', .16, .91], tirar: ['cava', .18, .86], pintar: ['poca', .18, 1.09],
  nao: ['ui-click', .13, .68], descobriu: ['discovery', .22, .93],
  chegou: ['concha', .19, .94], contente: ['perola', .18, .96],
  festa: ['expedition-complete', .25, .97],
}
export const preparar = [...new Set(['porto', 'pedra', 'madeira',
  ...Object.values(efeitos).map(([nome]) => nome)])]

export function criarSonsIlha(mix) {
  let ultimo, espera = 0, fundo = 0
  function tocar(e) {
    if (e.tipo === 'por') {
      if (e.oque === 'casa') {
        mix.tocar(e.palafita ? 'madeira' : 'pedra', .21, .78 + (e.nivel - 1) * .075)
        return
      }
      const planta = ['arvore','palmeira','flores','horta'].includes(e.qual)
      const nome = e.oque === 'terra' ? 'terra' : planta ? 'planta' : e.qual === 'barco' ? 'barco' : 'objeto'
      mix.tocar(...efeitos[nome])
    } else if (e.tipo === 'nao') {
      if (espera <= 0) mix.tocar(...efeitos.nao)
      espera = .24
    } else if (Object.hasOwn(efeitos, e.tipo)) mix.tocar(...efeitos[e.tipo])
  }
  return {
    atualizar(ilha, dt = 0) {
      espera -= dt
      if ((fundo -= dt) <= 0) {
        mix.ajustar({ porto: .13 })
        fundo = .2
      }
      // Não consumir os eventos da página. Um arrasto toca só o último gesto do quadro.
      const fila = ilha.eventos
      let gesto, aviso
      for (let i = fila.length - 1; i >= 0 && fila[i] !== ultimo; i--) {
        const e = fila[i]
        if (['por','tirar','pintar','nao'].includes(e.tipo)) gesto ??= e
        else if (e.tipo === 'festa' || (!aviso && efeitos[e.tipo])) aviso = e
      }
      ultimo = fila.at(-1)
      if (gesto) tocar(gesto)
      if (aviso) tocar(aviso)
    },
    desligar() {
      mix.ajustar({})
      fundo = espera = 0
      ultimo = null
    },
  }
}

