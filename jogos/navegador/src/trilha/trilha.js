// Trilha sonora: uma música por lugar, que passa à de luta ou de fuga e volta.
// Toca em fluxo com <audio>: descodificar tudo gastaria dezenas de MB por faixa.
import { ler, CHAVE } from '../conforto/regras.js'

export const lugares = {
  index: 'vila', jogo: 'abertura', mundo: 'mapa', casa: 'noite', mar: 'mar', montarias: 'vila', animais: 'vila',
  ilha: 'mar', reino: 'reino', luta: 'luta', olhos: 'floresta', brinquedo: 'kart', final: 'final',
  fase1: 'vila', fase2: 'floresta', fase3: 'mar', fase4: 'noite', fase5: 'piratas', fase6: 'reino', fase7: 'floresta',
  fase8: 'deserto', fase9: 'gelo', fase10: 'abertura', fase11: 'deserto', fase12: 'kart',
}
const chefes = new Set(['fase8', 'fase10', 'fase11', 'fase12'])
const PASSAGEM = 2.2, EMENDA = 4, BASE = .5

export function escolher(pagina, j) {
  const lugar = lugares[pagina]
  if (!lugar || !j) return lugar
  if (j.terminada) return lugar
  if (j.emCombate) return chefes.has(pagina) ? 'chefe' : 'luta'
  return j.modo === 'fuga' ? 'fuga' : lugar
}

export function volume(p) {
  const v = Number.isFinite(p?.musica) ? p.musica : 70
  return Math.max(0, Math.min(1, v / 100)) * (p?.calmo ? .62 : 1) * BASE
}

/** novoAudio(url) devolve um elemento de áudio; trocável nos testes. */
export function criarTrilha(pagina, novoAudio = url => new Audio(url), prefs = () => ler(CHAVE)) {
  const vozes = []
  let nome = lugares[pagina], baixo = false, solto = false, oculto = false, alvo = volume(prefs()), espera = 0

  function comecar(faixa) {
    const el = novoAudio('/musica/' + faixa + '.ogg')
    el.preload = 'auto'; el.volume = 0
    const v = { faixa, el, ganho: 0, sai: false }
    vozes.push(v)
    tocar(v)
  }
  function tocar(v) {
    // Antes do primeiro gesto o navegador recusa: o próximo toque tenta de novo.
    Promise.resolve(v.el.play()).then(() => { solto = true }, () => {})
  }
  return {
    vozes,
    get faixa() { return nome },
    ouvir(j, cartao = false) {
      baixo = cartao
      const nova = j ? escolher(pagina, j) : nome
      if (nova) nome = nova
    },
    acordar() { for (const v of vozes) if (v.el.paused && !oculto) tocar(v) },
    esconder(sim) {
      oculto = sim
      for (const v of vozes) sim ? v.el.pause() : tocar(v)
    },
    passo(dt) {
      if (!nome || oculto) return
      espera -= dt
      if (espera <= 0) { espera = .5; alvo = volume(prefs()) }
      const atual = vozes.find(v => !v.sai)
      if (atual && atual.faixa !== nome) atual.sai = true
      if (!vozes.some(v => !v.sai) && alvo > 0) comecar(nome)
      for (let i = vozes.length - 1; i >= 0; i--) {
        const v = vozes[i], fim = v.el.duration - v.el.currentTime
        if (!v.sai && Number.isFinite(fim) && fim < EMENDA && v.el.currentTime > EMENDA) v.sai = true
        if (alvo <= 0) v.sai = true
        v.ganho = Math.max(0, Math.min(1, v.ganho + (v.sai ? -1 : solto ? 1 : 0) * dt / PASSAGEM))
        v.el.volume = Math.max(0, Math.min(1, v.ganho * alvo * (baixo ? .45 : 1)))
        if (v.sai && !v.ganho) { v.el.pause(); v.el.removeAttribute?.('src'); vozes.splice(i, 1) }
      }
    },
  }
}

let unica = null
/** As páginas contam o que se passa; sem trilha ligada, nada acontece. */
export const ouvir = (j, cartao) => unica?.ouvir(j, cartao)

export function ligar(pagina) {
  if (unica || !lugares[pagina] || !window.Audio) return
  unica = criarTrilha(pagina)
  const acordar = () => unica.acordar()
  for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, acordar, true)
  document.addEventListener('visibilitychange', () => unica.esconder(document.hidden))
  let antes = performance.now()
  // Relógio próprio: a música continua a mudar de volume com o jogo em pausa.
  setInterval(() => {
    const agora = performance.now()
    unica.passo(Math.min(.25, (agora - antes) / 1000)); antes = agora
  }, 60)
  if (import.meta.env?.DEV) window.trilha = unica
}
