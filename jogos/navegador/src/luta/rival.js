// Rival do computador para a Luta de Legumes (5 degraus, semente determinística).
// Avisa sempre antes de bater (mais tempo nos degraus baixos), varia o ritmo para não se decorar
// e nunca lê comandos escondidos do jogador — só o estado visível da bancada.

const { abs, max, min } = Math

/** Gerador determinístico Mulberry32 para testes repetíveis. */
export function criarRngLuta(semente = 1) {
  let a = (Math.floor(Number(semente) || 1) >>> 0) || 1
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Perfis dos 5 degraus: Passeio (degrau 1) avisa bem antes e pausa bastante; rondas de 20 a 35 s.
const DEGRAUS = [
  null,
  { avisoExtra: 0.42, pausaMin: 0.90, pausaMax: 1.50, chanceCombo: 0.22, chanceApara: 0.04, chanceDef: 0.14, chancePegar: 0.20, ritmoPasso: 0.56 },
  { avisoExtra: 0.26, pausaMin: 0.64, pausaMax: 1.12, chanceCombo: 0.44, chanceApara: 0.12, chanceDef: 0.22, chancePegar: 0.36, ritmoPasso: 0.72 },
  { avisoExtra: 0.16, pausaMin: 0.50, pausaMax: 0.92, chanceCombo: 0.54, chanceApara: 0.20, chanceDef: 0.28, chancePegar: 0.56, ritmoPasso: 0.84 },
  { avisoExtra: 0.07, pausaMin: 0.38, pausaMax: 0.72, chanceCombo: 0.72, chanceApara: 0.36, chanceDef: 0.34, chancePegar: 0.74, ritmoPasso: 0.94 },
  { avisoExtra: 0.00, pausaMin: 0.26, pausaMax: 0.54, chanceCombo: 0.88, chanceApara: 0.52, chanceDef: 0.36, chancePegar: 0.90, ritmoPasso: 1.00 },
]

/** Inteligência do computador (degraus 1..5), alimentada apenas com estado visível. */
export class RivalLuta {
  constructor(degrau = 2, semente = 42) {
    this.degrau = max(1, min(5, Math.round(Number(degrau) || 1)))
    this.perfil = DEGRAUS[this.degrau]
    this.rng = criarRngLuta(semente)
    this.avisoExtra = this.perfil.avisoExtra
    this.espera = 0.25 + this.rng() * 0.35
    this.alvoCombo = 1
    this.passoPausa = 0
    this.mantemDefesa = 0
    this.reagiuAviso = false
    this.pulsoAtacar = false
  }

  /** Decide os comandos usando apenas a visão pública de `estadoVisivel` (meuIndice = 0 ou 1). */
  decidir(estadoVisivel, dt = 1 / 60, meuIndice = 1) {
    const cmd = { mover: 0, atacar: false, defender: false, aparar: false, pegar: false }
    if (!estadoVisivel || estadoVisivel.fase !== 'luta') return cmd
    const eu = estadoVisivel.lutadores?.[meuIndice]
    const outro = estadoVisivel.lutadores?.[1 - meuIndice]
    if (!eu || !outro) return cmd

    const d = Number.isFinite(dt) && dt > 0 ? dt : 1 / 60
    const p = this.perfil
    const dx = outro.x - eu.x
    const dist = abs(dx)
    const dirAlvo = dx >= 0 ? 1 : -1

    this.espera = max(0, this.espera - d)
    if (this.mantemDefesa > 0) this.mantemDefesa = max(0, this.mantemDefesa - d)

    // 1. Reação apenas ao que está visível: quando o oponente entra na fase pública 'aviso' do soco!
    const outroAvisa = outro.faseAtaque === 'aviso' && (outro.combo < 3 || outro.t >= 0.12)
    if (outroAvisa && dist < 1.95 && !eu.faseAtaque) {
      if (!this.reagiuAviso) {
        this.reagiuAviso = true
        const r = this.rng()
        if (r < p.chanceApara) {
          cmd.aparar = true
          return cmd
        }
        if (r < p.chanceApara + p.chanceDef) {
          this.mantemDefesa = 0.22 + this.rng() * 0.14
        }
      }
    } else if (!outroAvisa) {
      this.reagiuAviso = false
    }

    if (this.mantemDefesa > 0) {
      cmd.defender = true
      return cmd
    }

    // 2. Se há membro solto no chão por perto e não temos arma, tentar apanhar!
    const membros = estadoVisivel.membros || []
    if (!eu.arma && membros.length > 0 && !eu.faseAtaque) {
      let melhor = null, melhorD = 2.6
      for (const m of membros) {
        if (!m.noChao) continue
        const dm = abs(m.x - eu.x)
        if (dm < melhorD) { melhorD = dm; melhor = m }
      }
      if (melhor && this.rng() < p.chancePegar) {
        if (melhorD <= 0.88) {
          cmd.pegar = true
          return cmd
        }
        cmd.mover = (melhor.x >= eu.x ? 1 : -1) * p.ritmoPasso
        return cmd
      }
    }

    // 3. Continuação de combo já em curso (borda de subida alternada para disparar soco2 e soco3!)
    if (eu.faseAtaque) {
      if (eu.combo < this.alvoCombo && eu.faseAtaque === 'golpe' && !this.pulsoAtacar) {
        cmd.atacar = true
        this.pulsoAtacar = true
      } else if (eu.faseAtaque === 'aviso') {
        this.pulsoAtacar = false
      }
      return cmd
    }
    this.pulsoAtacar = false

    // 4. Ataque se estiver ao alcance (ou aproveita o oponente tonto!)
    const alcance = eu.arma ? 1.85 : 1.38
    if (dist <= alcance) {
      if (outro.pose === 'tonto' && this.espera > 0.12) {
        this.espera *= 0.4
      }
      if (this.espera <= 0) {
        cmd.atacar = true
        // Escolhe tamanho do combo (1, 2 ou 3) e nova pausa variada para não ficar mecânico!
        let tam = 1
        if (this.rng() < p.chanceCombo) tam = 2
        if (tam === 2 && this.rng() < p.chanceCombo * 0.85) tam = 3
        this.alvoCombo = tam
        this.espera = p.pausaMin + this.rng() * (p.pausaMax - p.pausaMin)
        return cmd
      }
      // Pequeno jogo de pés enquanto espera a cadência variável
      if (this.degrau >= 3 && dist < 1.05) {
        cmd.mover = -dirAlvo * 0.45 * p.ritmoPasso
      }
      return cmd
    }

    // 5. Aproximação até o alcance de luta (com ritmo próprio de cada degrau)
    this.passoPausa -= d
    if (this.passoPausa <= 0) {
      this.passoPausa = 0.25 + this.rng() * 0.35
    }
    if (this.degrau === 1 && this.passoPausa < 0.12) {
      cmd.mover = 0
    } else {
      cmd.mover = dirAlvo * p.ritmoPasso
    }
    return cmd
  }
}

export function criarRival(degrau = 2, semente = 42) {
  return new RivalLuta(degrau, semente)
}
