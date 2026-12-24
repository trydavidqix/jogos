// Lógica pura da Luta de Legumes (minijogo da feira de Valdora — O Segredo das Oito Ilhas).
// Sem Three.js nem DOM: passo fixo de 1/120 s, um contra um visto de lado, 3 socos seguidos,
// defender, aparar no momento certo (deixa o atacante tonto), braço/perna que se solta para
// virar arma e volta a crescer, rondas com tempo e melhor de três. Cómico e sem sangue.

const { abs, max, min } = Math

export const PASSO_FIXO = 1 / 120
export const LIMITE_ARENA = 4.2
const RAIO_CORPO = 0.56
const VEL_ANDAR = 3.8
const JANELA_APARA = 0.18
const RECARGA_APARA = 0.42
const TEMPO_TONTO = 1.25
const TEMPO_CRESCER = 5.5

// Tabela dos três golpes do combo: aviso (telegrafo), golpe (ativo), fim (recuperação), dano, empurrão e alcance
const GOLPES = [
  null,
  { pose: 'soco1', aviso: 0.13, golpe: 0.08, fim: 0.16, dano: 8, empurrao: 1.9, alcance: 1.38, solta: false },
  { pose: 'soco2', aviso: 0.15, golpe: 0.09, fim: 0.19, dano: 11, empurrao: 2.6, alcance: 1.48, solta: false },
  { pose: 'soco3', aviso: 0.21, golpe: 0.11, fim: 0.28, dano: 17, empurrao: 5.4, alcance: 1.62, solta: true },
]

function normalizarComando(c) {
  if (!c || typeof c !== 'object') {
    return { mover: 0, atacar: false, defender: false, aparar: false, pegar: false }
  }
  let m = Number.isFinite(c.mover) ? c.mover : (Number.isFinite(c.andar) ? c.andar : 0)
  if (c.esq) m -= 1
  if (c.dir) m += 1
  return {
    mover: max(-1, min(1, m)),
    atacar: Boolean(c.atacar || c.soco),
    defender: Boolean(c.defender || c.defende),
    aparar: Boolean(c.aparar || c.apara),
    pegar: Boolean(c.pegar || c.apanhar),
  }
}

function criarLutador(id, tipo, x, vira, avisoExtra) {
  return {
    id,
    tipo,
    x,
    vx: 0,
    vira,
    energia: 100,
    pose: 'parado',
    t: 0,
    tempoEstado: 0,
    faseAtaque: null,
    combo: 0,
    acertouGolpe: false,
    comboJanela: 0,
    comboBuffer: false,
    janelaApara: 0,
    recargaApara: 0,
    tempoTonto: 0,
    semBraco: null, // 'E' | 'D' | null
    semPerna: null, // 'E' | 'D' | null
    tempoCrescer: 0,
    arma: null,     // { dono, tipo, parte, usos } | null
    humor: 'alegre',
    avisoExtra: Number.isFinite(avisoExtra) && avisoExtra > 0 ? avisoExtra : 0,
    antAtacar: false,
    antDefender: false,
    antAparar: false,
    membrosSoltos: 0,
  }
}

/** Simulação determinística da luta de legumes em passo fixo de 1/120 s. */
export class Luta {
  constructor(opcoes = {}) {
    this.passoFixo = Number.isFinite(opcoes.passoFixo) && opcoes.passoFixo > 0 ? opcoes.passoFixo : PASSO_FIXO
    this.tempoRondaMax = Number.isFinite(opcoes.tempoRonda) && opcoes.tempoRonda > 0 ? opcoes.tempoRonda : 45
    this.vitoriasAlvo = Number.isFinite(opcoes.vitoriasAlvo) && opcoes.vitoriasAlvo >= 1 ? opcoes.vitoriasAlvo : 2
    this.pausaRondaMax = Number.isFinite(opcoes.pausaRonda) && opcoes.pausaRonda >= 0 ? opcoes.pausaRonda : 1.6
    this.tipos = [
      Number.isInteger(opcoes.tipo1) ? opcoes.tipo1 : 0,
      Number.isInteger(opcoes.tipo2) ? opcoes.tipo2 : 1,
    ]
    this.avisosExtras = [
      Number.isFinite(opcoes.avisoExtra1) ? opcoes.avisoExtra1 : 0,
      Number.isFinite(opcoes.avisoExtra2) ? opcoes.avisoExtra2 : 0,
    ]
    this.reiniciar()
  }

  reiniciar() {
    this.fase = 'luta' // 'luta' | 'pausa' | 'fim'
    this.ronda = 1
    this.vitorias = [0, 0]
    this.empates = 0
    this.vencedor = null
    this.tempo = this.tempoRondaMax
    this.tempoTotal = 0
    this.pausa = 0
    this.acumulador = 0
    this.proxIdMembro = 1
    this.membros = []
    this.eventos = []
    this.lutadores = [
      criarLutador(0, this.tipos[0], -1.6, 1, this.avisosExtras[0]),
      criarLutador(1, this.tipos[1], 1.6, -1, this.avisosExtras[1]),
    ]
    this.emitir({ tipo: 'inicio_ronda', ronda: this.ronda })
  }

  definirAvisoExtra(indice, segundos) {
    const i = indice === 1 ? 1 : 0
    const s = Number.isFinite(segundos) && segundos > 0 ? segundos : 0
    this.avisosExtras[i] = s
    this.lutadores[i].avisoExtra = s
  }

  emitir(ev) {
    this.eventos.push({ ...ev, tempo: this.tempoTotal })
  }

  consumirEventos() {
    const copia = this.eventos.slice()
    this.eventos.length = 0
    return copia
  }

  /** Avança a simulação em passos fixos de 1/120 s. */
  passo(dt, comandos1 = undefined, comandos2 = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.25) : 0
    const c1 = normalizarComando(comandos1)
    const c2 = normalizarComando(comandos2)
    this.acumulador += d
    let passos = 0
    while (this.acumulador + 1e-9 >= this.passoFixo && passos < 60) {
      this.acumulador -= this.passoFixo
      this._passoUnico(this.passoFixo, c1, c2)
      passos++
    }
    return this.estado
  }

  _passoUnico(dt, c1, c2) {
    this.tempoTotal += dt
    if (this.fase === 'fim') {
      this._atualizarPosesFinais(dt)
      return
    }
    if (this.fase === 'pausa') {
      this.pausa -= dt
      this._atualizarPosesFinais(dt)
      if (this.pausa <= 0) this._iniciarNovaRonda()
      return
    }

    this.tempo = max(0, this.tempo - dt)
    const cmds = [c1, c2]

    // 1. Atualiza temporizadores, entradas e golpes de cada lutador
    for (let i = 0; i < 2; i++) {
      this._atualizarLutador(this.lutadores[i], this.lutadores[1 - i], cmds[i], dt)
    }

    // 2. Resolve impactos de socos (incluindo apara e defesa)
    for (let i = 0; i < 2; i++) {
      this._verificarImpacto(this.lutadores[i], this.lutadores[1 - i])
    }

    // 3. Física dos membros soltos na bancada e apanha
    this._atualizarMembros(dt, cmds)

    // 4. Integra posição horizontal, impede sobreposição e mantém na bancada
    for (const f of this.lutadores) {
      f.x += f.vx * dt
      f.vx *= Math.exp(-dt * 12)
      if (abs(f.vx) < 0.01) f.vx = 0
      f.x = max(-LIMITE_ARENA, min(LIMITE_ARENA, f.x))
    }
    const dx = this.lutadores[1].x - this.lutadores[0].x
    const distMin = RAIO_CORPO * 2
    if (abs(dx) < distMin) {
      const sinal = dx >= 0 ? 1 : -1
      const emp = (distMin - abs(dx)) * 0.5
      this.lutadores[0].x = max(-LIMITE_ARENA, this.lutadores[0].x - sinal * emp)
      this.lutadores[1].x = min(LIMITE_ARENA, this.lutadores[1].x + sinal * emp)
    }

    // 5. Checa fim de ronda (energia zerada ou tempo esgotado)
    const e0 = this.lutadores[0].energia
    const e1 = this.lutadores[1].energia
    if (e0 <= 0 || e1 <= 0) {
      if (e0 <= 0 && e1 <= 0) this._encerrarRonda(null, 'empate')
      else this._encerrarRonda(e0 > 0 ? 0 : 1, 'nocaute')
    } else if (this.tempo <= 0) {
      if (abs(e0 - e1) < 1e-6) this._encerrarRonda(null, 'tempo')
      else this._encerrarRonda(e0 > e1 ? 0 : 1, 'tempo')
    }
  }

  _atualizarLutador(f, outro, c, dt) {
    const novoAtacar = c.atacar && !f.antAtacar
    const novoDefender = c.defender && !f.antDefender
    const novoAparar = c.aparar && !f.antAparar
    f.antAtacar = c.atacar
    f.antDefender = c.defender
    f.antAparar = c.aparar

    if (f.recargaApara > 0) f.recargaApara = max(0, f.recargaApara - dt)
    if (f.janelaApara > 0) f.janelaApara = max(0, f.janelaApara - dt)
    if (f.comboJanela > 0) {
      f.comboJanela = max(0, f.comboJanela - dt)
      if (f.comboJanela === 0 && !f.faseAtaque) f.combo = 0
    }

    // Regrowth do membro solto (volta a crescer com humor!)
    if (f.semBraco || f.semPerna) {
      f.tempoCrescer -= dt
      if (f.tempoCrescer <= 0) {
        const parte = f.semBraco ? 'braco' : 'perna'
        f.semBraco = null
        f.semPerna = null
        f.tempoCrescer = 0
        this.emitir({ tipo: 'cresceu', lutador: f.id, parte })
      }
    }

    // Estado tonto (após ter o soco aparado!)
    if (f.tempoTonto > 0) {
      f.tempoTonto = max(0, f.tempoTonto - dt)
      f.pose = 'tonto'
      f.humor = 'tonto'
      f.faseAtaque = null
      f.t = 1 - f.tempoTonto / TEMPO_TONTO
      if (f.tempoTonto === 0) {
        f.pose = 'parado'
        f.humor = 'alegre'
        f.t = 0
      }
      return
    }

    // Em ataque (soco1, soco2 ou soco3)
    if (f.faseAtaque) {
      const g = GOLPES[f.combo]
      const tAviso = g.aviso + f.avisoExtra
      const tGolpe = tAviso + g.golpe
      const tTot = tGolpe + g.fim
      f.tempoEstado += dt
      f.t = min(1, f.tempoEstado / tTot)
      if (novoAtacar && f.combo < 3 && f.tempoEstado > tAviso * 0.6) f.comboBuffer = true

      if (f.tempoEstado < tAviso) {
        f.faseAtaque = 'aviso'
      } else if (f.tempoEstado < tGolpe) {
        if (f.faseAtaque !== 'golpe') {
          f.faseAtaque = 'golpe'
          f.vx += f.vira * (f.combo === 3 ? 2.4 : 1.1)
          this.emitir({ tipo: 'soco', lutador: f.id, combo: f.combo, arma: Boolean(f.arma) })
        }
      } else if (f.tempoEstado < tTot) {
        f.faseAtaque = 'fim'
        if (f.comboBuffer && f.combo < 3) {
          this._iniciarSoco(f, f.combo + 1)
          return
        }
      } else {
        f.faseAtaque = null
        f.acertouGolpe = false
        f.comboBuffer = false
        f.comboJanela = f.combo < 3 ? 0.34 : 0
        if (f.combo >= 3) f.combo = 0
        f.pose = 'parado'
        f.t = 0
      }
      return
    }

    // Vira sempre para o adversário quando livre
    f.vira = outro.x >= f.x ? 1 : -1

    // Apara (botão próprio ou toque fresco em defender)
    if ((novoAparar || novoDefender) && f.recargaApara <= 0) {
      f.janelaApara = JANELA_APARA
      f.recargaApara = RECARGA_APARA
      f.pose = 'apara'
      f.humor = 'foco'
      f.tempoEstado = 0
      f.t = 0
      this.emitir({ tipo: 'tenta_apara', lutador: f.id })
      return
    }

    if (f.janelaApara > 0) {
      f.pose = 'apara'
      f.t = 1 - f.janelaApara / JANELA_APARA
      return
    }

    // Defesa contínua
    if (c.defender) {
      f.pose = 'defende'
      f.humor = 'foco'
      f.tempoEstado += dt
      f.t = (f.tempoEstado % 1)
      return
    }

    // Iniciar golpe (ou continuar sequência de 3 socos dentro da janela!)
    if (novoAtacar) {
      // Se há um membro no chão mesmo ao lado e o lutador não tem arma, apanha com o botão pegar ou perto
      const prox = f.comboJanela > 0 && f.combo > 0 && f.combo < 3 ? f.combo + 1 : 1
      this._iniciarSoco(f, prox)
      return
    }

    // Andar / parado (sem perna anda um pouco mais devagar e cómico!)
    const fatorPerna = f.semPerna ? 0.72 : 1.0
    if (abs(c.mover) > 0.1) {
      f.vx = c.mover * VEL_ANDAR * fatorPerna
      f.pose = 'anda'
      f.humor = 'alegre'
      f.tempoEstado += dt * 3.2
      f.t = f.tempoEstado % 1
    } else {
      f.pose = 'parado'
      f.humor = 'alegre'
      f.tempoEstado += dt
      f.t = f.tempoEstado % 1
    }
  }

  _iniciarSoco(f, num) {
    const g = GOLPES[num]
    f.combo = num
    f.pose = g.pose
    f.humor = 'foco'
    f.faseAtaque = 'aviso'
    f.tempoEstado = 0
    f.t = 0
    f.acertouGolpe = false
    f.comboBuffer = false
    f.comboJanela = 0
    this.emitir({ tipo: 'aviso_soco', lutador: f.id, combo: num, duracao: g.aviso + f.avisoExtra })
  }

  _verificarImpacto(at, def) {
    if (at.faseAtaque !== 'golpe' || at.acertouGolpe) return
    const g = GOLPES[at.combo]
    const bonusAlcance = at.arma ? 0.55 : (at.semBraco ? -0.14 : 0)
    const alcance = g.alcance + bonusAlcance
    const dx = (def.x - at.x) * at.vira
    if (dx < -0.2 || dx > alcance) return

    at.acertouGolpe = true

    // 1. Defensor aparou no momento certo!
    if (def.janelaApara > 0) {
      def.janelaApara = 0
      def.recargaApara = 0.15
      def.humor = 'alegre'
      at.faseAtaque = null
      at.combo = 0
      at.comboJanela = 0
      at.tempoTonto = TEMPO_TONTO
      at.pose = 'tonto'
      at.humor = 'tonto'
      at.vx = -at.vira * 4.2
      this.emitir({ tipo: 'aparou', defensor: def.id, atacante: at.id, x: (at.x + def.x) * 0.5 })
      return
    }

    // Consome uso da arma de legume se estava segurando uma
    const comArma = Boolean(at.arma)
    const danoBase = g.dano + (comArma ? 5 : 0)
    if (at.arma) {
      at.arma.usos -= 1
      if (at.arma.usos <= 0) {
        this.emitir({ tipo: 'arma_gasta', lutador: at.id })
        at.arma = null
      }
    }

    // 2. Defensor a defender (bloqueio normal)
    if (def.pose === 'defende') {
      const danoDef = max(1, Math.round(danoBase * 0.25))
      def.energia = max(0, def.energia - danoDef)
      def.vx = at.vira * g.empurrao * 0.45
      this.emitir({ tipo: 'defendeu', defensor: def.id, atacante: at.id, dano: danoDef })
      return
    }

    // 3. Acerto limpo!
    const estavaTonto = def.tempoTonto > 0
    const dano = estavaTonto ? Math.round(danoBase * 1.25) : danoBase
    def.energia = max(0, def.energia - dano)
    def.vx = at.vira * (g.empurrao + (comArma ? 1.5 : 0))
    def.humor = 'surpreso'
    // Interrompe ataque do defensor se levou o 3.º soco ou um golpe com arma
    if (g.solta || comArma) {
      def.faseAtaque = null
      def.combo = 0
    }
    this.emitir({ tipo: 'acerto', atacante: at.id, defensor: def.id, combo: at.combo, dano, comArma })

    // Solta um braço ou perna de legume de forma cómica em golpe forte ou ao cruzar marcos de energia!
    const deveSoltar = !def.semBraco && !def.semPerna && def.energia > 0 && (
      g.solta ||
      estavaTonto ||
      (def.membrosSoltos === 0 && def.energia <= 68) ||
      (def.membrosSoltos === 1 && def.energia <= 34)
    )
    if (deveSoltar) this._soltarMembro(def, at.vira)
  }

  _soltarMembro(vitima, dirGolpe) {
    const ehBraco = vitima.membrosSoltos % 2 === 0
    const lado = vitima.id === 0 ? 'D' : 'E'
    if (ehBraco) vitima.semBraco = lado
    else vitima.semPerna = lado
    vitima.tempoCrescer = TEMPO_CRESCER
    vitima.membrosSoltos += 1

    const membro = {
      id: this.proxIdMembro++,
      dono: vitima.id,
      tipo: vitima.tipo,
      parte: ehBraco ? 'braco' : 'perna',
      lado,
      x: vitima.x,
      y: 0.62,
      vx: -dirGolpe * 0.6,
      vy: 2.8,
      noChao: false,
      tempoVida: 9.0,
    }
    this.membros.push(membro)
    this.emitir({ tipo: 'membro_solto', vitima: vitima.id, membroId: membro.id, parte: membro.parte, lado, x: membro.x })
  }

  _atualizarMembros(dt, cmds) {
    for (let i = this.membros.length - 1; i >= 0; i--) {
      const m = this.membros[i]
      m.tempoVida -= dt
      if (!m.noChao) {
        m.vy -= 14.0 * dt
        m.x = max(-LIMITE_ARENA + 0.3, min(LIMITE_ARENA - 0.3, m.x + m.vx * dt))
        m.y += m.vy * dt
        if (m.y <= 0) {
          m.y = 0
          m.vy = 0
          m.vx *= 0.25
          m.noChao = true
        }
      } else {
        m.vx *= Math.exp(-dt * 10)
        m.x = max(-LIMITE_ARENA + 0.3, min(LIMITE_ARENA - 0.3, m.x + m.vx * dt))
      }

      if (m.tempoVida <= 0) {
        this.membros.splice(i, 1)
        continue
      }

      // Qualquer um dos dois lutadores pode apanhar o membro solto no chão como arma!
      if (m.noChao) {
        for (let j = 0; j < 2; j++) {
          const f = this.lutadores[j]
          if (f.arma || f.tempoTonto > 0 || f.faseAtaque) continue
          const perto = abs(f.x - m.x) <= 0.95
          if (perto && cmds[j].pegar) {
            f.arma = { dono: m.dono, tipo: m.tipo, parte: m.parte, usos: 3 }
            this.emitir({ tipo: 'membro_apanhado', lutador: f.id, dono: m.dono, parte: m.parte, membroId: m.id })
            this.membros.splice(i, 1)
            break
          }
        }
      }
    }
  }

  _encerrarRonda(vencedorRonda, motivo) {
    if (vencedorRonda === null) {
      this.empates += 1
      this.lutadores[0].pose = 'parado'
      this.lutadores[1].pose = 'parado'
      this.emitir({ tipo: 'empate_ronda', ronda: this.ronda, motivo })
    } else {
      this.vitorias[vencedorRonda] += 1
      const perdedor = 1 - vencedorRonda
      // Cómico e sem sangue: vencido fica sentado e tonto; vencedor comemora!
      this.lutadores[vencedorRonda].pose = 'ganha'
      this.lutadores[vencedorRonda].humor = 'vitoria'
      this.lutadores[vencedorRonda].t = 0
      this.lutadores[perdedor].pose = 'cai'
      this.lutadores[perdedor].humor = 'tonto'
      this.lutadores[perdedor].t = 0
      this.emitir({ tipo: 'fim_ronda', ronda: this.ronda, vencedor: vencedorRonda, motivo })
    }

    if (this.vitorias[0] >= this.vitoriasAlvo || this.vitorias[1] >= this.vitoriasAlvo) {
      this.fase = 'fim'
      this.vencedor = this.vitorias[0] >= this.vitoriasAlvo ? 0 : 1
      this.emitir({ tipo: 'fim_luta', vencedor: this.vencedor, vitorias: [...this.vitorias] })
    } else {
      this.fase = 'pausa'
      this.pausa = this.pausaRondaMax
    }
  }

  _atualizarPosesFinais(dt) {
    for (const f of this.lutadores) {
      f.t = min(1, f.t + dt * 1.4)
    }
  }

  _iniciarNovaRonda() {
    this.ronda += 1
    this.fase = 'luta'
    this.tempo = this.tempoRondaMax
    this.membros = []
    this.lutadores = [
      criarLutador(0, this.tipos[0], -1.6, 1, this.avisosExtras[0]),
      criarLutador(1, this.tipos[1], 1.6, -1, this.avisosExtras[1]),
    ]
    this.emitir({ tipo: 'inicio_ronda', ronda: this.ronda })
  }

  /** Instantâneo somente-leitura para a interface, o som, o 3D e o rival. */
  get estado() {
    return {
      fase: this.fase,
      ronda: this.ronda,
      tempo: this.tempo,
      vitorias: [this.vitorias[0], this.vitorias[1]],
      empates: this.empates,
      vencedor: this.vencedor,
      lutadores: this.lutadores.map((f) => ({
        id: f.id,
        tipo: f.tipo,
        x: f.x,
        vira: f.vira,
        energia: f.energia,
        pose: f.pose,
        t: f.t,
        faseAtaque: f.faseAtaque,
        combo: f.combo,
        semBraco: f.semBraco,
        semPerna: f.semPerna,
        arma: f.arma ? { ...f.arma } : null,
        humor: f.humor,
      })),
      membros: this.membros.map((m) => ({ ...m })),
      eventos: this.eventos.slice(),
    }
  }
}
