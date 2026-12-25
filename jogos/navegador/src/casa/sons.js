// audioDaPagina aplica os volumes, o limite e a redução do modo calmo.
export const acoes = ['fishing-cast', 'fishing-bite', 'fishing-escape', 'fish-reward', 'discovery', 'expedition-complete', 'fall-return', 'ui-click', 'world-interaction', 'progression-growth']
export const preparar = ['areia', 'madeira', 'poca', 'pulo', 'concha', 'bolhas', 'rolha', 'brasa', ...acoes]
const ganho = { areia: .34, madeira: .23, poca: .42, terra: .26, pedra: .21, nevePasso: .22, folhas: .19 }
const ambientes = {
  forte: { porto: .21, ceu: .075 },
  valdora: { valdora: .18 },
  floresta: { bosque: .2, riacho: .07 },
  forja: { vulcao: .14 },
  geada: { neve: .16 },
  celeste: { ceu: .2 },
  ecos: { deserto: .16 },
}
export function criarSonsCasa(mix, ilha = 'porto') {
  let jogo, desligar, passo = 0, pe = true, lado = 1, espera = 0
  const fundo = typeof ilha === 'string' && Object.hasOwn(ambientes, ilha) ? ambientes[ilha] : null
  if (fundo) for (const nome of ['pedra', 'nevePasso', 'folhas', 'terra']) mix.carregar?.(nome)
  function piso(m) {
    if (m.molhado) return 'poca'
    if (!fundo) return m.pos.y > 2 ? 'madeira' : 'areia'
    const nome = jogo.casa.piso(m.pos)
    if (nome === 'neve') return 'nevePasso'
    return Object.hasOwn(ganho, nome) ? nome : 'terra'
  }
  const pisar = (m, f = 1) => { const n = piso(m); lado = -lado; mix.tocar(n, ganho[n] * f, 1 + lado * .04, .08 * lado) }
  function ouvir({ tipo, ecra, bonus }) {
    if (tipo === 'salto') mix.tocar('pulo', .4); if (tipo === 'item') mix.tocar('concha', .5, 1.05 + Math.random() * .2); if (tipo === 'cheia') mix.tocar('rolha', .4)
    if (tipo === 'lancou') mix.tocar('fishing-cast', .5); if (tipo === 'mordida') mix.tocar('fishing-bite', .7); if (tipo === 'fugiu') mix.tocar('fishing-escape', .4); if (tipo === 'pescou') mix.tocar('fish-reward', bonus ? .6 : .45)
    if (tipo === 'abrir') mix.tocar(ecra === 'bau' ? 'world-interaction' : 'ui-click', .4); if (tipo === 'prato') mix.tocar('discovery', .6); if (tipo === 'mistura') mix.tocar('bolhas', .5); if (tipo === 'melhorou') mix.tocar('progression-growth', .5)
    if (tipo === 'dormiu' || tipo === 'fim') mix.tocar('expedition-complete', .4); if (tipo === 'voltar') mix.tocar('fall-return', .35)
  }
  return {
    atualizar(j, dt) {
      if (jogo !== j) { desligar?.(); jogo = j; desligar = j.ouvir(ouvir) }
      const m = j.mov
      if ((espera -= dt) <= 0) {
        espera = .15
        const n = j.mochila.noite, fogao = j.perto === 'fogao'
        if (fundo) {
          const dentro = j.casa.dentro(m.pos)
          const escala = (dentro ? .42 : 1) * (n ? .65 : 1)
          const volumes = { noite: n ? (dentro ? .05 : .12) : 0, brasa: fogao ? .18 : 0 }
          for (const [nome, volume] of Object.entries(fundo)) volumes[nome] = volume * escala
          mix.ajustar(volumes)
        } else {
          const dentro = m.pos.y > 2.6 && m.pos.z > -2.8 && m.pos.z < 1.6
          mix.ajustar({ porto: (dentro ? .16 : .42) * (n ? .6 : 1), noite: n ? .3 : 0, brasa: fogao ? .3 : 0 })
        }
      }
      if (!m.noChao || m.velocidade < .12) { passo = 0; if (m.noChao && !pe && m.impacto > .9) pisar(m, 1.5) } else if ((passo += Math.min(.05, dt) * m.velocidade / (.5 + .105 * m.velocidade)) >= 1) { passo--; pisar(m) }
      pe = m.noChao
    },
    desligar() { desligar?.(); mix.ajustar({}) },
  }
}
