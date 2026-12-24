import { describe, expect, it, vi } from 'vitest'
import { existsSync } from 'node:fs'
import { TIPOS_ARMA } from '../src/armas/catalogo.js'
import { criarAudio, criarPassadas, eventosDeTransicao, sonsDasArmas } from '../src/sistemas/audio.js'

it('o aviso corta a cauda do som narrativo, mas não corta um novo uso do mesmo efeito', () => {
  const players = new Map()
  const audio = criarAudio({ criarPlayer(url) {
    const player = { play:vi.fn(), pause:vi.fn() }
    players.set(url,player)
    return player
  }})
  const papel = players.get('/audio/world-interaction.mp3')
  audio.tocar('interacao',true)
  audio.tocar('avisoCombate')
  expect(papel.pause).toHaveBeenCalledOnce()
  audio.tocar('interacao',true)
  audio.tocar('interacao')
  audio.pararHistoria()
  expect(papel.pause).toHaveBeenCalledOnce()
})

describe('audio do jogo', () => {
  it('prepara e reproduz um player para cada efeito', () => {
    const players = new Map()
    const criarPlayer = vi.fn((url) => {
      const player = { currentTime: 2, volume: 0, preload: '', play: vi.fn(() => Promise.resolve()) }
      players.set(url, player)
      return player
    })
    const audio = criarAudio({ criarPlayer })

    expect([...players.keys()]).toEqual([
      '/audio/fishing-cast.mp3',
      '/audio/fishing-bite.mp3',
      '/audio/fishing-escape.mp3',
      '/audio/fish-reward.mp3',
      '/audio/movement-footstep.mp3',
      '/audio/movement-jump.mp3',
      '/audio/movement-land.mp3',
      '/audio/movement-skid.mp3',
      '/audio/water-entry.mp3',
      '/audio/water-exit.mp3',
      '/audio/flight-takeoff.mp3',
      '/audio/world-interaction.mp3',
      '/audio/ui-click.mp3',
      '/audio/discovery.mp3',
      '/audio/medal-award.mp3',
      '/audio/lighthouse-activate.mp3',
      '/audio/expedition-complete.mp3',
      '/audio/combat-hit.mp3',
      '/audio/combat-player-hit.mp3',
      '/audio/combat-shield.mp3',
      '/audio/combat-defeat.mp3',
      '/audio/progression-growth.mp3',
      '/audio/fall-return.mp3',
      '/audio/underwater-dive.mp3',
      '/audio/surface-emerge.mp3',
      '/audio/combat-warning.mp3',
      '/audio/combat-parry.mp3',
      '/audio/weapon-swing.mp3',
      '/audio/weapon-heavy-swing.mp3',
      '/audio/weapon-throw.mp3',
      '/audio/weapon-reel.mp3',
      '/audio/weapon-net.mp3',
      '/audio/weapon-anchor.mp3',
      '/audio/weapon-slingshot.mp3',
      '/audio/weapon-bubbles.mp3',
      '/audio/weapon-water.mp3',
      '/audio/weapon-puffer.mp3',
      '/audio/element-fire.mp3',
      '/audio/element-ice.mp3',
      '/audio/element-shock.mp3',
      '/audio/element-poison.mp3',
      '/audio/movement-dash.mp3',
      '/audio/movement-slide.mp3',
      '/audio/movement-roll.mp3',
      '/audio/movement-climb.mp3',
      '/audio/movement-vault.mp3',
      '/audio/vehicle-start.mp3',
      '/audio/vehicle-stop.mp3',
    ])
    audio.tocar('lancamento')
    expect(players.get('/audio/fishing-cast.mp3').currentTime).toBe(0)
    expect(players.get('/audio/fishing-cast.mp3').play).toHaveBeenCalledOnce()
  })

  it('rejeita eventos sem um asset associado', () => {
    const audio = criarAudio({ criarPlayer: () => ({ play: vi.fn() }) })

    expect(() => audio.tocar('evento-inexistente')).toThrow(RangeError)
  })

  it('reporta falha de reprodução bloqueada pelo navegador', async () => {
    const erro = new Error('playback blocked')
    const avisar = vi.fn()
    const audio = criarAudio({
      criarPlayer: () => ({ currentTime: 0, play: () => Promise.reject(erro) }),
      avisar,
    })

    audio.tocar('recompensa')
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(avisar).toHaveBeenCalledWith('recompensa', erro)
  })
})

describe('passadas de áudio', () => {
  it('toca uma passada após a distância percorrida no chão', () => {
    const avancar = criarPassadas(0.8)

    expect(avancar(0.4)).toBe(false)
    expect(avancar(0.4)).toBe(true)
    expect(avancar(0.2)).toBe(false)
    expect(avancar(0.7)).toBe(true)
  })

  it('reinicia o ciclo quando o herói para ou sai do chão', () => {
    const avancar = criarPassadas(0.8)

    expect(avancar(0.6)).toBe(false)
    expect(avancar(0.6, false)).toBe(false)
    expect(avancar(0.6)).toBe(false)
    expect(avancar(0.2)).toBe(true)
  })

  it('rejeita uma distância de passada inválida', () => {
    expect(() => criarPassadas(0)).toThrow(RangeError)
  })
})

describe('transições de áudio do gameplay', () => {
  const estado = (valores = {}) => ({
    saltos: 0, noChao: true, derrapa: false, nadando: false, submerso: false, quedas: 0,
    voo: false, passagem: false, lanternas: 0, aros: 0, pulsos: 0,
    mapa: false, mercador: false, pulso: 0,
    descobertas: 0, medalhas: 0, farol: false, campanha: false, transicao: false, reliquia: false,
    vida: 6, dano: 0, escudo: 0, vidaInimigos: 10, inimigosDerrotados: 0, conclusoes: 0,
    avisos: [], atordoados: [],
    ...valores,
  })

  it('detecta movimento, água, voo e interação uma vez por transição', () => {
    const antes = estado()
    const atual = estado({ saltos: 1, noChao: false, derrapa: true, nadando: true, passagem: true })

    expect(eventosDeTransicao(antes, atual)).toEqual([
      'salto', 'derrapagem', 'aguaEntrada', 'interacao',
    ])
    expect(eventosDeTransicao(atual, atual)).toEqual([])
    expect(eventosDeTransicao(antes, estado({ voo: true }))).toEqual(['decolagem'])
    expect(eventosDeTransicao(
      estado({ campanha: true }), estado({ campanha: true, transicao: true }),
    )).toEqual(['interacao'])
  })

  it('usa o som de saída da água sem sobrepor o pouso', () => {
    const antes = estado({ noChao: false, nadando: true })
    const atual = estado({ nadando: false })

    expect(eventosDeTransicao(antes, atual)).toEqual(['aguaSaida'])
    expect(eventosDeTransicao(estado({ noChao: false }), estado())).toEqual(['pouso'])
  })

  it('detecta submersão, retorno à superfície e queda sem confundir respawn com pouso', () => {
    expect(eventosDeTransicao(
      estado({ nadando: true }), estado({ nadando: true, submerso: true }),
    )).toEqual(['mergulho'])
    expect(eventosDeTransicao(
      estado({ nadando: true, submerso: true }),
      estado({ nadando: true, submerso: false }),
    )).toEqual(['superficie'])
    expect(eventosDeTransicao(
      estado({ noChao: false }), estado({ quedas: 1 }),
    )).toEqual(['retornoQueda'])
  })

  it('separa descoberta, medalha e ativação do farol', () => {
    expect(eventosDeTransicao(estado(), estado({ descobertas: 1, medalhas: 1 })))
      .toEqual(['descoberta', 'medalha'])
    expect(eventosDeTransicao(estado({ descobertas: 2 }), estado({ descobertas: 3, farol: true })))
      .toEqual(['farol'])
    expect(eventosDeTransicao(estado(), estado({ lanternas: 1, aros: 1, pulsos: 1 })))
      .toEqual(['descoberta'])
  })

  it('liga sons de UI, compra e consumo do amuleto aos estados correspondentes', () => {
    expect(eventosDeTransicao(estado(), estado({ mapa: true }))).toEqual(['ui'])
    expect(eventosDeTransicao(
      estado({ campanha: true }), estado({ campanha: true, mercador: true, pulso: 1 }),
    )).toEqual(['interacao'])
    expect(eventosDeTransicao(
      estado({ campanha: true, pulso: 1 }), estado({ campanha: true }),
    )).toEqual(['escudo'])
  })

  it('detecta combate e conclusão sem sons falsos ao iniciar a campanha', () => {
    const antes = estado({
      campanha: true, vidaInimigos: 10,
    })
    const atual = estado({
      campanha: true, vidaInimigos: 9, inimigosDerrotados: 1,
      vida: 5, dano: 0.36, escudo: 0.72, avisos: [0], atordoados: [1], conclusoes: 1,
    })

    expect(eventosDeTransicao(antes, atual)).toEqual([
      'golpe', 'inimigoDerrotado', 'danoJogador', 'escudo', 'avisoCombate', 'aparo', 'conclusao',
    ])
    expect(eventosDeTransicao(estado(), estado({
      campanha: true, vidaInimigos: 9, inimigosDerrotados: 1, vida: 5, dano: 0.36,
    }))).toEqual([])
  })
})

describe('sons das armas e dos movimentos novos', () => {
  it('cada arma tem um som que existe em disco', () => {
    const urls = []
    const audio = criarAudio({ criarPlayer: (url) => (urls.push(url), { play() {} }) })
    for (const url of urls) expect(existsSync(new URL('../public' + url, import.meta.url)), url).toBe(true)
    for (const tipoArma of TIPOS_ARMA) for (const modo of ['normal', 'forte']) {
      const sons = sonsDasArmas([{ tipo: 'disparou', tipoArma, modo }])
      expect(sons).toHaveLength(1)
      expect(() => audio.tocar(sons[0])).not.toThrow()
    }
  })
  it('vários alvos no mesmo quadro tocam uma vez', () => {
    const raio = { tipo: 'efeito_elemental', elemento: 'raio' }
    expect(sonsDasArmas([raio, raio, { tipo: 'errou' }])).toEqual(['raio'])
  })
  it('arrancada, ações ágeis e veículos tocam só ao começar', () => {
    const parado = { quedas: 0, saltos: 0, noChao: true, modo: null, correndo: false, veiculo: null }
    const rola = { ...parado, modo: 'rolar' }
    expect(eventosDeTransicao(parado, rola)).toEqual(['rolamento'])
    expect(eventosDeTransicao(rola, rola)).toEqual([])
    expect(eventosDeTransicao(parado, { ...parado, correndo: true })).toEqual(['arrancada'])
    expect(eventosDeTransicao(parado, { ...parado, veiculo: 'kart' })).toEqual(['veiculoLiga'])
    expect(eventosDeTransicao({ ...parado, veiculo: 'kart' }, parado)).toEqual(['veiculoDesliga'])
  })
})
