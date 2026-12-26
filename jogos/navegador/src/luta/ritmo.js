// Ritmo, conforto e ajuda progressiva da raposa para a Luta de Legumes (O Segredo das Oito Ilhas).
// Liga Passeio / Aventura / Desafio aos 5 degraus do rival via ajuste.js.
// Sem Three.js nem DOM. Grava localStorage SOMENTE na chave 'luta-v1' dentro de try/catch.
import { trilha, nivel, tentativa, falhar, fechar } from '../conforto/ajuste.js'
import { padrao, mudarCalmo, ritmos } from '../conforto/regras.js'

export const CHAVE_LUTA = 'luta-v1'

export const FRASES_AJUDA = [
  '',
  'O que ele faz antes de bater?',
  'Olha o brilho dourado quando ele prepara o soco!',
  'Eu aviso na hora certinha de apertar K para aparar!',
]

function lerLuta() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    return JSON.parse(window.localStorage.getItem(CHAVE_LUTA))
  } catch {
    return null
  }
}

function gravarLuta(dados) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false
    window.localStorage.setItem(CHAVE_LUTA, JSON.stringify(dados))
    return true
  } catch {
    return false
  }
}

function limparPref(salvo) {
  const p = padrao()
  p.claro = false // Nunca clarões!
  p.tremor = 0    // Nunca tremor!
  if (!salvo || typeof salvo !== 'object') return p
  if (ritmos.includes(salvo.combate)) p.combate = salvo.combate
  if (typeof salvo.calmo === 'boolean') p.calmo = salvo.calmo
  for (const k of ['ambiente', 'efeitos', 'brilho']) {
    if (Number.isInteger(salvo[k]) && salvo[k] >= 0 && salvo[k] <= 100) p[k] = salvo[k]
  }
  if (typeof salvo.limite === 'boolean') p.limite = salvo.limite
  const t = salvo.pista
  if (t && [1, 2, 3, 4, 5].includes(t.degrau)) {
    p.pistas.combate.degrau = t.degrau
    if ([0, 1, 2].includes(t.rapidos)) p.pistas.combate.rapidos = t.rapidos
    if ([-1, 0, 1].includes(t.ultimo)) p.pistas.combate.ultimo = t.ultimo
  }
  if (p.calmo) {
    p.calmo = false
    mudarCalmo(p, true)
  }
  p.claro = false
  p.tremor = 0
  return p
}

/** Controla degrau do rival pelo ajuste.js, modo calmo e ajuda em 3 níveis da raposa. */
export class RitmoLuta {
  constructor(dadosIniciais = lerLuta()) {
    this.p = limparPref(dadosIniciais)
    this.tipo1 = Number.isInteger(dadosIniciais?.tipo1) && dadosIniciais.tipo1 >= 0 && dadosIniciais.tipo1 < 4 ? dadosIniciais.tipo1 : 0
    this.tipo2 = Number.isInteger(dadosIniciais?.tipo2) && dadosIniciais.tipo2 >= 0 && dadosIniciais.tipo2 < 4 ? dadosIniciais.tipo2 : 1
    this.modo = dadosIniciais?.modo === 'dupla' ? 'dupla' : 'solo'
    this.rodada = tentativa(this.p.combate, this.p.pistas.combate)
    this.derrotasSeguidas = 0
    this.nivelAjuda = 0 // 0 nenhuma, 1 pergunta, 2 sinal do rival, 3 aviso no instante de aparar
    this.ofertaAjuda = false
    this.falaRaposa = ''
    this.tempoFala = 0
  }

  /** Degrau efetivo do rival (1..5), ligado a Passeio / Aventura / Desafio via ajuste.js. */
  get degrau() {
    if (this.rodada.ritmo !== this.p.combate) {
      this.rodada = tentativa(this.p.combate, this.p.pistas.combate)
    }
    const base = nivel(this.p.combate, this.p.pistas.combate)
    return this.nivelAjuda >= 3 ? Math.max(1, base - 1) : base
  }

  get mostraSinalRival() {
    return this.modo === 'solo' && this.nivelAjuda >= 2
  }

  get mostraAvisoAparar() {
    return this.modo === 'solo' && this.nivelAjuda >= 3
  }

  definirRitmo(valor) {
    if (!ritmos.includes(valor)) return
    this.p.combate = valor
    this.rodada = tentativa(this.p.combate, this.p.pistas.combate)
    this.salvar()
  }

  definirCalmo(ligar) {
    mudarCalmo(this.p, Boolean(ligar))
    this.p.claro = false
    this.p.tremor = 0
    this.salvar()
  }

  novaPartida() {
    this.rodada = tentativa(this.p.combate, this.p.pistas.combate)
    this.ofertaAjuda = false
  }

  /** Registra o fim de uma ronda no modo contra o rival. */
  registrarRonda(vencedor, duracaoSegundos = 15) {
    if (this.modo !== 'solo') return
    this.rodada.tempo += Number.isFinite(duracaoSegundos) ? duracaoSegundos : 0
    if (vencedor === 1) {
      this.derrotasSeguidas += 1
      falhar(this.rodada)
      if (this.derrotasSeguidas >= 2 && this.derrotasSeguidas % 2 === 0 && this.nivelAjuda < 3) {
        this.ofertaAjuda = true
      }
    } else if (vencedor === 0) {
      this.derrotasSeguidas = 0
      this.ofertaAjuda = false
      if (this.nivelAjuda > 0) {
        this.dizer('Você pegou o jeito! Que golpe bonito!')
      }
    }
  }

  /** Registra o fim da partida melhor de três para ajustar o degrau no modo Aventura. */
  registrarFimPartida(vencedor) {
    if (this.modo !== 'solo') return
    if (vencedor === 0) {
      fechar(this.p.pistas.combate, this.rodada, 28)
      this.nivelAjuda = 0
      this.derrotasSeguidas = 0
      this.ofertaAjuda = false
    } else if (vencedor === 1) {
      fechar(this.p.pistas.combate, this.rodada, 28)
    }
    this.salvar()
  }

  /** Jogador aceita a ajuda da raposa: 1 pergunta -> 2 sinal do rival -> 3 aviso de aparar. */
  aceitarAjuda() {
    this.ofertaAjuda = false
    this.nivelAjuda = Math.min(3, this.nivelAjuda + 1)
    this.rodada.ajudas += 1
    this.dizer(FRASES_AJUDA[this.nivelAjuda], 5.5)
    return this.nivelAjuda
  }

  recusarAjuda() {
    this.ofertaAjuda = false
    this.dizer('Beleza! Estou torcendo aqui na bancada.', 3.2)
  }

  dizer(texto, duracao = 4.0) {
    this.falaRaposa = texto
    this.tempoFala = duracao
  }

  atualizar(dt) {
    if (this.tempoFala > 0) {
      this.tempoFala = Math.max(0, this.tempoFala - (Number.isFinite(dt) ? dt : 0))
      if (this.tempoFala === 0) this.falaRaposa = ''
    }
  }

  salvar() {
    return gravarLuta({
      combate: this.p.combate,
      calmo: this.p.calmo,
      ambiente: this.p.ambiente,
      efeitos: this.p.efeitos,
      brilho: this.p.brilho,
      limite: this.p.limite,
      pista: {
        degrau: this.p.pistas.combate.degrau,
        rapidos: this.p.pistas.combate.rapidos,
        ultimo: this.p.pistas.combate.ultimo,
      },
      tipo1: this.tipo1,
      tipo2: this.tipo2,
      modo: this.modo,
    })
  }
}
