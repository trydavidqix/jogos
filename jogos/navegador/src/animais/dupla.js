// Controle da dupla (menino e raposa): 1 jogador (Tab troca, C chama) ou 2 jogadores.
// Quem fica para trás continua o que fazia (ex.: urso segurando o portão ou menino na alavanca).
// Módulo puro: sem Three.js e sem DOM.

import { dadosForma } from './formas.js'

const { hypot, min, max } = Math

const ENTRADA_VAZIA = Object.freeze({
  x: 0,
  z: 0,
  saltar: false,
  segurarSalto: false,
  trocar: false,
  poder: false,
  segurarPoder: false,
})

function normalizarEntrada(e) {
  if (!e || typeof e !== 'object') return { ...ENTRADA_VAZIA }
  const x = Number.isFinite(e.x) ? max(-1, min(1, e.x)) : 0
  const z = Number.isFinite(e.z) ? max(-1, min(1, e.z)) : 0
  const mag = hypot(x, z)
  const k = mag > 1 ? 1 / mag : 1
  return {
    x: x * k,
    z: z * k,
    saltar: Boolean(e.saltar),
    segurarSalto: Boolean(e.segurarSalto),
    trocar: Boolean(e.trocar),
    poder: Boolean(e.poder),
    segurarPoder: Boolean(e.segurarPoder),
  }
}

export function criarBoneco(dono, x = 0, y = 0, z = 0) {
  const forma = dono === 'raposa' ? 'raposa' : 'menino'
  const info = dadosForma(forma)
  return {
    dono,
    forma,
    formaAnterior: forma,
    x, y, z,
    vx: 0, vy: 0, vz: 0,
    angulo: Math.PI / 2, // olha para +X (frente das salas)
    noChao: true,
    naAgua: false,
    emCorrente: false,
    velocidade: 0,
    energia: 1,
    yDecolagem: y,
    trocando: 0,
    abano: 0,
    acaoTempo: 0,
    acaoTipo: null,
    segurando: null, // id do mecanismo que este boneco mantém ativo (ex.: 'portao_s5', 'valvula_s6')
    ultimoSeguro: { x, y, z },
    raio: info.raio,
    altura: info.altura,
    coyote: 0,
    saltoPendente: 0,
  }
}

export class Dupla {
  constructor({ jogadores = 1 } = {}) {
    this.jogadores = jogadores === 2 ? 2 : 1
    this.ativo = 0 // 0 = menino, 1 = raposa (usado em 1 jogador)
    this.bonecos = [
      criarBoneco('menino', 2.0, 0, -1.0),
      criarBoneco('raposa', 2.0, 0, 1.0),
    ]
    this.chamando = false
    this.aviso = ''
    this.tempoAviso = 0
  }

  get menino() { return this.bonecos[0] }
  get raposa() { return this.bonecos[1] }
  get bonecoAtivo() { return this.bonecos[this.ativo] }
  get bonecoOutro() { return this.bonecos[1 - this.ativo] }

  avisar(texto, duracao = 2.4) {
    this.aviso = texto || ''
    this.tempoAviso = texto ? duracao : 0
  }

  definirJogadores(n) {
    const novo = n === 2 ? 2 : 1
    if (novo === this.jogadores) return false
    this.jogadores = novo
    this.chamando = false
    this.avisar(novo === 2 ? 'Modo 2 jogadores ativo!' : 'Modo 1 jogador · Tab troca de amigo', 2.2)
    return true
  }

  /**
   * Em 1 jogador, alterna entre menino e raposa.
   * Quem fica para trás mantém `segurando` intacto (ex.: urso continua segurando o portão).
   */
  trocarAtivo() {
    if (this.jogadores === 2) return this.ativo
    this.ativo = 1 - this.ativo
    this.chamando = false
    const atual = this.bonecoAtivo
    this.avisar(`Agora você controla: ${dadosForma(atual.forma).nome}`, 1.6)
    return this.ativo
  }

  /**
   * Em 1 jogador (tecla C), chama o outro boneco se houver caminho livre.
   * `temCaminho(origem, destino)`: fornecido pela fase para nunca mandar o parceiro para um abismo.
   */
  chamarOutro(temCaminho) {
    if (this.jogadores === 2) return false
    const quem = this.bonecoOutro
    const alvo = this.bonecoAtivo
    const dist = hypot(alvo.x - quem.x, alvo.z - quem.z)
    if (dist < 1.35) {
      this.chamando = false
      return true
    }
    const pode = typeof temCaminho === 'function' ? temCaminho(quem, alvo) : true
    if (!pode) {
      this.chamando = false
      this.avisar('Sem caminho livre para o outro vir até você.', 2.2)
      return false
    }
    // Só solta o que segurava se realmente há caminho para acompanhar.
    quem.segurando = null
    this.chamando = true
    return true
  }

  /**
   * Distribui as entradas do quadro para [entradaMenino, entradaRaposa].
   * Em 1 jogador: `e1` vai para o boneco ativo; o outro espera mantendo `segurando`
   * ou caminha até o ativo quando `chamando` está ligado e o caminho continua livre.
   */
  distribuir(e1, e2, { dt = 1 / 60, temCaminho = null } = {}) {
    if (this.tempoAviso > 0) {
      this.tempoAviso = max(0, this.tempoAviso - max(0, dt))
      if (this.tempoAviso === 0) this.aviso = ''
    }

    const p1 = normalizarEntrada(e1)
    if (this.jogadores === 2) {
      this.chamando = false
      return [p1, normalizarEntrada(e2)]
    }

    const entradas = [{ ...ENTRADA_VAZIA }, { ...ENTRADA_VAZIA }]
    entradas[this.ativo] = p1

    const outroIdx = 1 - this.ativo
    const quem = this.bonecos[outroIdx]
    const alvo = this.bonecos[this.ativo]

    if (this.chamando) {
      const dx = alvo.x - quem.x
      const dz = alvo.z - quem.z
      const d = hypot(dx, dz)
      const livre = typeof temCaminho === 'function' ? temCaminho(quem, alvo) : true
      if (!livre) {
        this.chamando = false
        this.avisar('O outro encontrou um obstáculo no caminho.', 1.8)
      } else if (d <= 1.25) {
        this.chamando = false
      } else {
        const precisaSubir = alvo.y - quem.y > 0.35 && quem.noChao
        entradas[outroIdx] = {
          ...ENTRADA_VAZIA,
          x: dx / d,
          z: dz / d,
          saltar: precisaSubir,
          segurarSalto: precisaSubir,
        }
      }
    }

    return entradas
  }
}
