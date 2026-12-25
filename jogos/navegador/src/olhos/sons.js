// O volume, o limite e o modo calmo passam pela mistura de audioDaPagina.
export const acoes = ['ui-click', 'discovery', 'expedition-complete', 'fall-return']
const efeitos = {
  pousar: ['grama', .19], saltar: ['pulo', .21], certo: ['concha', .26, .92],
  errado: ['ui-click', .22, .72], parte: ['discovery', .24, .93],
  fim: ['expedition-complete', .28], voltar: ['fall-return', .2],
  nectar: ['perola', .24, .94], mel: ['resina', .28],
  cavar: ['cava', .27], enterrar: ['terra', .29, .78], folhas: ['folhas', .2],
  juntou: ['bolhas', .27],
}
// A cadência vem do jogo. Um único ataque por onda, sem ecos que mudem a contagem.
const ondas = { amigo: ['rolha', 1.08], caranguejo: ['madeira', .82], lanterna: ['lanterna', .93] }
export const preparar = [...new Set([
  'bosque', 'mergulho', 'gaivota', 'patas', ...acoes,
  ...Object.values(efeitos).map(([nome]) => nome),
  ...Object.values(ondas).map(([nome]) => nome),
])]

export function criarSonsOlhos(mix, bicho) {
  const fundo = bicho === 'peixe' ? 'mergulho' : 'bosque'
  let jogo, remover, espera = 0, lado = 1

  function ouvir(e) {
    switch (e.tipo) {
      case 'sentido': return mix.tocar('ui-click', .19, e.ligado ? 1 : .78)
      case 'abano': return mix.tocar('rolha', .35, e.n % 2 ? .94 : 1.02)
      case 'passo':
        lado = -lado
        return mix.tocar(jogo.mov.preso ? 'madeira' : 'patas', .16, 1 + lado * .05, lado * .08)
      case 'gaio': return mix.tocar('gaivota', e.olha ? .15 : .08, e.olha ? .96 : .81)
      case 'onda': {
        const [nome, tom] = ondas[e.ritmo]
        return mix.tocar(nome, .34 / (1 + Math.max(0, e.dist) / 6), tom)
      }
      default:
        if (Object.hasOwn(efeitos, e.tipo)) mix.tocar(...efeitos[e.tipo])
    }
  }

  return {
    atualizar(j, dt) {
      if (jogo !== j) {
        remover?.()
        jogo = j
        remover = j.ouvir(ouvir)
        espera = 0
      }
      if ((espera -= dt) <= 0) {
        espera = .1
        const base = bicho === 'peixe' ? .26 : .21
        mix.ajustar({ [fundo]: base * (1 - .72 * j.sentido) * (1 - .25 * j.perigo) })
      }
    },
    desligar() {
      remover?.()
      remover = jogo = null
      mix.ajustar({})
    },
  }
}
