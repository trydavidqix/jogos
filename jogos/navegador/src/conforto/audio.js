// Som de uma página de fase, com os volumes e o limite escolhidos no painel de conforto.
import { criarMistura } from '../sistemas/mistura.js'
import { pedirSom, largarSom } from '../sistemas/contexto-som.js'
import { ouvir } from '../trilha/trilha.js'

/**
 * criarSons(mistura, saida) -> { atualizar(jogo, dt), desligar(), congelar?() }; acoes: nomes que vivem em /mapa/acoes.
 * saida = { ctx, nivel }: para sons contínuos com ritmo próprio, como motores. Ligar a ctx.destination e multiplicar por nivel('ambiente').
 */
export function audioDaPagina(p, criarSons, preparar, acoes) {
  let ctx, som, ultimo, mix, limite
  // 80 é o volume de sempre. O modo calmo baixa mais um pouco.
  const nivel = (k) => p ? p[k] / 80 * (p.calmo ? .62 : 1) : 1
  const limitar = () => { if (limite) limite.threshold.value = p.limite || p.calmo ? -14 : 0 }
  function ativar() {
    if (!window.AudioContext || document.hidden) return
    if (!ctx) {
      ctx = pedirSom(); if (!ctx) return
      if (p) {
        limite = ctx.createDynamicsCompressor(); limite.knee.value = 6; limite.ratio.value = 14; limite.attack.value = .003
        limite.connect(ctx.destination); limitar()
      }
      const saida = !p ? ctx : {
        destination: limite, sampleRate: ctx.sampleRate, createBuffer: (...a) => ctx.createBuffer(...a), get currentTime() { return ctx.currentTime }, get state() { return ctx.state },
        createGain: () => ctx.createGain(), createBufferSource: () => ctx.createBufferSource(), createStereoPanner: () => ctx.createStereoPanner(), decodeAudioData: (b) => ctx.decodeAudioData(b),
      }
      const mistura = criarMistura(saida, (url) => { const nome = url.split('/').pop().slice(0, -4); return fetch(acoes.includes(nome) ? '/mapa/acoes/' + nome + '.mp3' : url) })
      mix = {
        carregar: (nome) => mistura.carregar(nome),
        ajustar: (v, rapido) => mistura.ajustar(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x * nivel('ambiente')])), rapido),
        tocar: (nome, volume, ...resto) => { const f = nivel('efeitos'); if (f) mistura.tocar(nome, volume * f, ...resto) },
      }
      som = criarSons(mix, { ctx: saida, nivel }); if (ultimo) som.atualizar(ultimo, 0)
      for (const nome of preparar) mistura.carregar(nome)
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  }
  function visibilidade() { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ativar() }
  window.addEventListener('keydown', ativar, true); window.addEventListener('pointerdown', ativar, true); document.addEventListener('visibilitychange', visibilidade)
  return {
    atualizar(j, dt) { ouvir(j?.j ?? j, !!j?.pausa); ultimo = j; if (p) limitar(); som?.atualizar(j, dt) },
    tocar(nome) { mix?.tocar(nome, .36) },
    /** Com um cartão aberto fica só um fundo baixo. */
    congelar(nome, lago) { ouvir(null, true); if (!mix) return; limitar(); som?.congelar?.(); mix.ajustar({ bosque: lago ? .2 : .1, riacho: lago ? .22 : 0 }); if (nome) mix.tocar(nome, .36) },
    desligar() {
      window.removeEventListener('keydown', ativar, true); window.removeEventListener('pointerdown', ativar, true); document.removeEventListener('visibilitychange', visibilidade)
      som?.desligar(); limite?.disconnect?.(); if (ctx) largarSom()
    },
  }
}
