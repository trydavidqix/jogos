// Sons da casa: passos pelo chão que se pisa, mar ao fundo, grilos à noite. Mistura comum em src/conforto/audio.js.
export const acoes = ['fishing-cast', 'fishing-bite', 'fishing-escape', 'fish-reward', 'discovery', 'expedition-complete', 'fall-return', 'ui-click', 'world-interaction', 'progression-growth']
export const preparar = ['areia', 'madeira', 'poca', 'pulo', 'concha', 'bolhas', 'rolha', 'brasa', ...acoes]
const ganho = { areia: .34, madeira: .23, poca: .42 }
export function criarSonsCasa(mix) {
  let jogo, desligar, passo = 0, pe = true, lado = 1, espera = 0
  const piso = (m) => m.molhado ? 'poca' : m.pos.y > 2 ? 'madeira' : 'areia'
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
      const m = j.mov, dentro = m.pos.y > 2.6 && m.pos.z > -2.8 && m.pos.z < 1.6
      if ((espera -= dt) <= 0) { espera = .15; const n = j.mochila.noite; mix.ajustar({ porto: (dentro ? .16 : .42) * (n ? .6 : 1), noite: n ? .3 : 0, brasa: j.perto === 'fogao' ? .3 : 0 }) }
      if (!m.noChao || m.velocidade < .12) { passo = 0; if (m.noChao && !pe && m.impacto > .9) pisar(m, 1.5) } else if ((passo += Math.min(.05, dt) * m.velocidade / (.5 + .105 * m.velocidade)) >= 1) { passo--; pisar(m) }
      pe = m.noChao
    },
    desligar() { desligar?.(); mix.ajustar({}) },
  }
}
