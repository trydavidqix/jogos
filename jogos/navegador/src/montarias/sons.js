// Sons do vale. As vozes usam gravações nossas do mapa, mais graves ou mais agudas conforme o tamanho do bicho.
export const acoes = ['discovery', 'expedition-complete', 'medal-award', 'ui-click', 'world-interaction', 'element-fire', 'weapon-throw', 'flight-takeoff', 'underwater-dive', 'surface-emerge', 'water-entry', 'water-exit', 'movement-land', 'movement-dash']
const VOZ = { tirano: ['rosnado', .55], raptor: ['rosnado', 1.35], estego: ['cervo', .6], gigante: ['cervo', .42], couraca: ['rosnado', .8], mamute: ['cervo', .75], pterano: ['gaivota', .7], pisto: ['golfinho', .7], pegaso: ['cervo', 1.25], sagitario: ['cervo', 1.05], grifo: ['serpe', 1.1], hipocampo: ['golfinho', 1], 'dragao-longo': ['serpe', .7], 'dragao-bronze': ['serpe', .55], riku: ['raposa', 1.2], 'baleia-mitica': ['golfinho', .45], jubarte: ['golfinho', .35], arraia: ['raia', 1] }
export const preparar = ['grama', 'pulo', 'concha', 'asa', 'pedra', 'madeira', 'cristal', 'bolhas', 'bosque', 'porto', ...new Set(Object.values(VOZ).map((v) => v[0])), ...acoes]
export function criarSonsVale(mix) {
  let passo = 0, espera = 0, fundo = false, bate = 0
  const voz = (id, v = .5) => { const s = VOZ[id]; if (s) mix.tocar(s[0], v, s[1] * (.96 + Math.random() * .08)) }
  return {
    voz,
    dom(id, dom) { if (dom === 'fogo') mix.tocar('element-fire', .6, .8); else if (dom === 'arco') mix.tocar('weapon-throw', .6, 1.1); else if (dom === 'corrida') mix.tocar('movement-dash', .6); else voz(id, .8) },
    evento(v) {
      if (v.tipo === 'petisco') mix.tocar('concha', .5, 1.1); if (v.tipo === 'amigo') { mix.tocar('discovery', .6); voz(v.id, .5) } if (v.tipo === 'montar') mix.tocar('world-interaction', .45); if (v.tipo === 'descer') mix.tocar('grama', .5, .8)
      if (v.tipo === 'pista') mix.tocar('madeira', .22, 1.2); if (v.tipo === 'chamar') voz(v.id, .45); if (v.tipo === 'fim') mix.tocar('expedition-complete', .6)
      if (v.tipo === 'prova') { mix.tocar('medal-award', .5); if (v.id === 'pedra') mix.tocar('pedra', .9, .5); if (v.id === 'tronco') mix.tocar('madeira', .8, .5); if (v.id === 'coral') mix.tocar('cristal', .7, .7) }
    },
    atualizar(j, dt) {
      const m = j.montada, q = m ?? j.mov, baixo = !!m?.mar && m.pos.y < -1
      if (baixo !== fundo) { mix.tocar(baixo ? 'underwater-dive' : 'surface-emerge', .5); fundo = baixo }
      if ((espera -= dt) <= 0) { espera = .15; mix.ajustar({ bosque: baixo ? .05 : .32, porto: baixo ? .02 : Math.max(0, .5 - Math.hypot(q.pos.x - 54, q.pos.z - 32) / 160), bolhas: baixo ? .22 : 0 }) }
      if (m?.voando) { if ((bate += dt * (m.vy > 0 ? 1.5 : .6)) > 1) { bate = 0; mix.tocar('asa', .4, 1.2 - m.bicho.raio * .3) } }
      else if (!m?.mar && (m ? m.noChao : j.mov.noChao) && q.velocidade > .3) {
        const longo = m ? 1.1 + m.bicho.raio * 1.1 : .55 + q.velocidade * .11
        if ((passo += dt * q.velocidade / longo) > 1) { passo = 0; m && m.bicho.raio > 1.3 ? mix.tocar('movement-land', .12 * m.bicho.raio, .75 - m.bicho.raio * .08) : mix.tocar('grama', m ? .4 : .28, .92 + Math.random() * .16) }
      }
    },
    desligar() { mix.ajustar({}) },
  }
}
