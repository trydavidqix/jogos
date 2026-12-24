const SONS = Object.freeze({
  lancamento: '/audio/fishing-cast.mp3',
  mordida: '/audio/fishing-bite.mp3',
  fuga: '/audio/fishing-escape.mp3',
  recompensa: '/audio/fish-reward.mp3',
  passo: '/audio/movement-footstep.mp3',
  salto: '/audio/movement-jump.mp3',
  pouso: '/audio/movement-land.mp3',
  derrapagem: '/audio/movement-skid.mp3',
  aguaEntrada: '/audio/water-entry.mp3',
  aguaSaida: '/audio/water-exit.mp3',
  decolagem: '/audio/flight-takeoff.mp3',
  interacao: '/audio/world-interaction.mp3',
  ui: '/audio/ui-click.mp3',
  descoberta: '/audio/discovery.mp3',
  medalha: '/audio/medal-award.mp3',
  farol: '/audio/lighthouse-activate.mp3',
  conclusao: '/audio/expedition-complete.mp3',
  golpe: '/audio/combat-hit.mp3',
  danoJogador: '/audio/combat-player-hit.mp3',
  escudo: '/audio/combat-shield.mp3',
  inimigoDerrotado: '/audio/combat-defeat.mp3',
  crescimento: '/audio/progression-growth.mp3',
  retornoQueda: '/audio/fall-return.mp3',
  mergulho: '/audio/underwater-dive.mp3',
  superficie: '/audio/surface-emerge.mp3',
  avisoCombate: '/audio/combat-warning.mp3',
  aparo: '/audio/combat-parry.mp3',
  golpeLeve: '/audio/weapon-swing.mp3',
  golpePesado: '/audio/weapon-heavy-swing.mp3',
  arremesso: '/audio/weapon-throw.mp3',
  carretilha: '/audio/weapon-reel.mp3',
  redeAberta: '/audio/weapon-net.mp3',
  ancora: '/audio/weapon-anchor.mp3',
  estilingue: '/audio/weapon-slingshot.mp3',
  bolhas: '/audio/weapon-bubbles.mp3',
  jatoAgua: '/audio/weapon-water.mp3',
  baiacu: '/audio/weapon-puffer.mp3',
  fogo: '/audio/element-fire.mp3',
  gelo: '/audio/element-ice.mp3',
  raio: '/audio/element-shock.mp3',
  veneno: '/audio/element-poison.mp3',
  arrancada: '/audio/movement-dash.mp3',
  deslize: '/audio/movement-slide.mp3',
  rolamento: '/audio/movement-roll.mp3',
  escalada: '/audio/movement-climb.mp3',
  transpor: '/audio/movement-vault.mp3',
  veiculoLiga: '/audio/vehicle-start.mp3',
  veiculoDesliga: '/audio/vehicle-stop.mp3',
})

const DISPAROS = {
  cana: 'golpeLeve', arpao: 'arremesso', lanca: 'golpeLeve', tridente: 'golpeLeve', rede: 'redeAberta',
  ancora: 'golpePesado', estilingue: 'estilingue', bolhas: 'bolhas', lanca_agua: 'jatoAgua', baiacu: 'arremesso',
  remo: 'golpePesado', escudo: 'golpePesado', gancho: 'arremesso',
}
const DISPAROS_FORTES = { cana: 'arremesso', lanca: 'arremesso', tridente: 'golpePesado' }
const ACOES_AGEIS = { deslizar: 'deslize', rolar: 'rolamento', trepar: 'escalada', passar: 'transpor' }

// Sons do que o combate fez neste quadro. Cada som entra uma só vez, mesmo com vários alvos.
export function sonsDasArmas(eventos) {
  const sons = new Set()
  for (const e of eventos) {
    if (e.tipo === 'disparou') sons.add((e.modo === 'forte' && DISPAROS_FORTES[e.tipoArma]) || DISPAROS[e.tipoArma] || 'golpeLeve')
    else if (e.tipo === 'impacto_pesado') sons.add('ancora')
    else if (e.tipo === 'explosao_bolhas') sons.add('baiacu')
    else if (e.tipo === 'puxou') sons.add('carretilha')
    else if (e.tipo === 'bloqueou') sons.add('escudo')
    else if (e.tipo === 'efeito_elemental' && ['fogo', 'gelo', 'raio', 'veneno'].includes(e.elemento)) sons.add(e.elemento)
  }
  return [...sons]
}

export function criarPassadas(distancia = 0.88) {
  if (!Number.isFinite(distancia) || distancia <= 0) {
    throw new RangeError('A distância entre passadas deve ser positiva.')
  }
  let restante = distancia
  return function avancarPassada(distanciaPercorrida, ativo = true) {
    if (!ativo) {
      restante = distancia
      return false
    }
    if (!Number.isFinite(distanciaPercorrida) || distanciaPercorrida <= 0) return false
    restante -= distanciaPercorrida
    if (restante > Number.EPSILON * distancia * 4) return false
    restante += distancia
    return true
  }
}

export function eventosDeTransicao(antes, atual) {
  const eventos = []
  if (atual.quedas > antes.quedas) eventos.push('retornoQueda')
  if (!atual.voo && atual.saltos > antes.saltos) eventos.push('salto')
  if (antes.quedas === atual.quedas && !antes.noChao && atual.noChao &&
    !antes.nadando && !atual.nadando) eventos.push('pouso')
  if (!antes.derrapa && atual.derrapa) eventos.push('derrapagem')
  if (!antes.correndo && atual.correndo) eventos.push('arrancada')
  if (antes.modo !== atual.modo && ACOES_AGEIS[atual.modo]) eventos.push(ACOES_AGEIS[atual.modo])
  if (!antes.veiculo && atual.veiculo) eventos.push('veiculoLiga')
  if (antes.veiculo && !atual.veiculo) eventos.push('veiculoDesliga')
  if (!antes.nadando && atual.nadando) eventos.push('aguaEntrada')
  if (antes.nadando && !atual.nadando) eventos.push('aguaSaida')
  if (!antes.submerso && atual.submerso) eventos.push('mergulho')
  if (antes.submerso && !atual.submerso && atual.nadando) eventos.push('superficie')
  if (antes.mapa !== atual.mapa) eventos.push('ui')
  if (!antes.voo && atual.voo) eventos.push('decolagem')
  if (!antes.passagem && atual.passagem) eventos.push('interacao')
  if (antes.campanha && atual.campanha && !antes.mercador && atual.mercador) eventos.push('interacao')
  if (antes.campanha && atual.campanha && !antes.transicao && atual.transicao) eventos.push('interacao')

  const farolAcendeu = !antes.farol && atual.farol
  const progressoDesafio = atual.lanternas > antes.lanternas ||
    atual.aros > antes.aros || atual.pulsos > antes.pulsos
  if (farolAcendeu) eventos.push('farol')
  else if (progressoDesafio || atual.descobertas > antes.descobertas ||
    (antes.campanha && atual.campanha && !antes.reliquia && atual.reliquia)) {
    eventos.push('descoberta')
  }
  if (atual.medalhas > antes.medalhas) eventos.push('medalha')

  if (antes.campanha && atual.campanha) {
    if (atual.vidaInimigos < antes.vidaInimigos) eventos.push('golpe')
    if (atual.inimigosDerrotados > antes.inimigosDerrotados) eventos.push('inimigoDerrotado')
    if (atual.vida < antes.vida || atual.dano > antes.dano) eventos.push('danoJogador')
    if (atual.escudo > antes.escudo || antes.pulso > atual.pulso) eventos.push('escudo')
    if (atual.avisos.some(id => !antes.avisos.includes(id))) eventos.push('avisoCombate')
    if (atual.atordoados.some(id => !antes.atordoados.includes(id))) eventos.push('aparo')
    if (atual.conclusoes > antes.conclusoes) eventos.push('conclusao')
  }
  return eventos
}

export function criarAudio({
  criarPlayer = (url) => new Audio(url),
  avisar = (evento, erro) => console.warn(`Não foi possível reproduzir o som de ${evento}.`, erro),
} = {}) {
  const players = new Map()
  let narrativa = null
  for (const [evento, url] of Object.entries(SONS)) {
    const player = criarPlayer(url)
    player.preload = 'auto'
    player.volume = 0.72
    players.set(evento, player)
  }

  function pararHistoria() {
    narrativa?.pause()
    narrativa = null
  }
  return {
    pararHistoria,
    tocar(evento, historia = false) {
      const player = players.get(evento)
      if (!player) throw new RangeError(`Evento de áudio desconhecido: ${evento}`)
      if (historia || evento === 'avisoCombate') pararHistoria()
      if (historia) narrativa = player
      else if (player === narrativa) narrativa = null
      player.currentTime = 0
      const reproducao = player.play()
      if (reproducao && typeof reproducao.catch === 'function') {
        void reproducao.catch((erro) => {
          if (erro.name !== 'AbortError') avisar(evento, erro)
        })
      }
    },
  }
}
