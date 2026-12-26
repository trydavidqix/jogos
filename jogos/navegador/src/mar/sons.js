// Sons do mar: vento e água sobem com a velocidade; cada ferramenta e a baleia têm a sua voz.
export const acoes = ['fishing-cast', 'fishing-bite', 'fishing-escape', 'fish-reward', 'weapon-reel', 'weapon-net', 'weapon-throw', 'water-entry', 'water-exit', 'surface-emerge', 'underwater-dive', 'discovery', 'medal-award', 'expedition-complete', 'ui-click', 'world-interaction']
export const preparar = ['porto', 'gaivota', 'golfinho', 'bolhas', 'saltoMar', 'madeira', 'cristal', 'concha', ...acoes]
export function criarSonsMar(mix) {
  let t = 0, grita = 4, carreto = 0, bate = 0
  return {
    evento(x) {
      const v = (n, a = .5, r = 1) => mix.tocar(n, a, r)
      switch (x.tipo) {
        case 'lancou': v('fishing-cast', .6); break; case 'rede': v('weapon-net', .6); break; case 'caiu': v('water-entry', x.n === undefined ? .25 : .5, 1.3); break; case 'mordida': v('fishing-bite', .7); break; case 'fisgou': v('weapon-reel', .5); break
        case 'escapou': v('fishing-escape', .55); break; case 'vazia': v('water-exit', .35); break; case 'salto': v('saltoMar', .6); break; case 'pescou': v('fish-reward', .65); break; case 'tesouro': v('discovery', .65); v('cristal', .4); break; case 'gancho': v('water-entry', .4); break
        case 'pedido': v('medal-award', .55); break; case 'fim': v('expedition-complete', .6); break; case 'trocou': v('ui-click', .4); break; case 'aterrou': v('water-entry', .25 + .5 * x.forca, .8); if (x.forca > .4) v('madeira', .3, .6); break; case 'bateu': v('madeira', Math.min(.8, x.forca * .16), .55); break
        case 'baleia': v('golfinho', .5, .38); break; case 'sopro': v('surface-emerge', .8, .7); v('golfinho', .5, .33); break; case 'cauda': v('saltoMar', .9, .55); v('water-entry', .8, .55); break
      }
    },
    atualizar(j, dt) {
      const b = j.mov, vel = Math.min(1, b.velocidade / 10); if ((t -= dt) < 0) { t = .15; mix.ajustar({ porto: .2 + .4 * vel, bolhas: .05 + .12 * vel }) }
      const g = j.cardumes.find((s) => s.gaivotas && Math.hypot(s.x - b.pos.x, s.z - b.pos.z) < 40); if (g && (grita -= dt) < 0) { grita = 3 + Math.random() * 5; mix.tocar('gaivota', .28, .95 + Math.random() * .15) }
      if (j.pesca.prende && j.pesca.antesF && (carreto -= dt) < 0) { carreto = .42; mix.tocar('weapon-reel', .22, .8 + j.pesca.forca * .5) }
      if (Math.abs(b.vi) > .9 && (bate -= dt) < 0) { bate = .7; mix.tocar('water-entry', .14 + .1 * vel, 1.1) }
    }, desligar() { mix.ajustar({}) },
  }
}
