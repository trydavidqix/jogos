// Lógica pura dos bichos vivos do Deserto dos Ecos (Fase 11 — O Segredo das Oito Ilhas).
// Sem Three.js, sem Math.random e sem alocações dentro de passo(dt, menino).
// Cada bicho age por vontades (sono, brincar, curiosidade, medo) e reage ao menino:
// devagar → chega perto e cheira; correndo → afasta-se e espreita; parado → feneco senta ao lado.

const { sin, cos, hypot, atan2, abs, min, max, PI } = Math

function criarPrng(seed) {
  let a = (Math.floor(Number(seed) || 1) >>> 0) || 1
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function normAng(a) {
  let r = (a + PI) % (PI * 2)
  if (r < 0) r += PI * 2
  return r - PI
}

function lim(v, a = 0, b = 1) {
  return v < a ? a : (v > b ? b : v)
}

const PERFIS = {
  feneco: { vAnda: 1.55, vCorre: 3.85, sepMenino: 1.05, gira: 5.5 },
  camelo: { vAnda: 1.15, vCorre: 2.30, sepMenino: 1.65, gira: 2.1 },
  lagarto: { vAnda: 1.25, vCorre: 3.60, sepMenino: 0.85, gira: 7.2 },
  falcao: { vAnda: 0.90, vCorre: 6.40, sepMenino: 1.05, gira: 3.2 },
}

/** Simulação autônoma dos bichos do deserto (feneco, camelo, lagarto, falcao). */
export class Vida {
  constructor(seed = 11, lista = [], altura = null) {
    this._rng = criarPrng(seed)
    this._altura = typeof altura === 'function' ? altura : () => 0
    this._tempo = 0
    this._meninoParado = 0
    this.bichos = []
    this._int = []

    const itens = Array.isArray(lista) ? lista : []
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i] || {}
      const tipo = PERFIS[it.tipo] ? it.tipo : 'feneco'
      const ox = Number.isFinite(it.x) ? it.x : 0
      const oz = Number.isFinite(it.z) ? it.z : 0
      const raio = Number.isFinite(it.raio) && it.raio > 1 ? it.raio : 10
      const ang0 = (this._rng() - 0.5) * PI * 2
      const rIni = this._rng() * raio * 0.35
      const x = ox + sin(ang0) * rIni
      const z = oz + cos(ang0) * rIni
      const chao = this._altura(x, z)
      const voando = tipo === 'falcao' && this._rng() > 0.35
      const altVoo = voando ? 4.8 + this._rng() * 3.8 : 0

      this.bichos.push({
        tipo,
        x,
        y: chao + altVoo,
        z,
        ang: ang0,
        acao: voando ? 'voa' : 'olha',
        k: 0,
        v: voando ? 5.2 : 0,
        olha: 0,
        perto: 0,
      })

      this._int.push({
        ox, oz, raio,
        alvoX: x, alvoZ: z,
        tempoAcao: 0,
        duracao: 2.5 + this._rng() * 3.5,
        // Vontades (0..1)
        sono: 0.25 + this._rng() * 0.45,
        brincar: 0.35 + this._rng() * 0.45,
        curiosidade: 0.30 + this._rng() * 0.40,
        medo: 0,
        // Estado auxiliar de voo e social
        altVoo,
        altAlvo: voando ? altVoo : 0,
        pousando: false,
        angCirc: this._rng() * PI * 2,
        raioCirc: min(raio * 0.72, 6.5 + this._rng() * 4.5),
        parceiro: -1,
        fugaAtiva: false,
      })
    }
  }

  _mudarAcao(b, st, nova, dur) {
    b.acao = nova
    st.tempoAcao = 0
    st.duracao = max(0.5, dur)
    b.k = 0
  }

  _escolherDestino(st, fracMin = 0.2, fracMax = 0.82) {
    const a = this._rng() * PI * 2
    const r = st.raio * (fracMin + this._rng() * (fracMax - fracMin))
    st.alvoX = st.ox + sin(a) * r
    st.alvoZ = st.oz + cos(a) * r
  }

  _acharFenecoParceiro(idx) {
    const eu = this.bichos[idx]
    const stEu = this._int[idx]
    let melhor = -1
    let melhorD = 14
    for (let j = 0; j < this.bichos.length; j++) {
      if (j === idx) continue
      const out = this.bichos[j]
      if (out.tipo !== 'feneco') continue
      const d = hypot(out.x - eu.x, out.z - eu.z)
      // Só brinca junto se o parceiro estiver dentro de um alcance compatível com o raio
      if (d < melhorD && hypot(out.x - stEu.ox, out.z - stEu.oz) < stEu.raio + 2.5) {
        melhorD = d
        melhor = j
      }
    }
    return melhor
  }

  /** Avança todos os bichos em `dt` segundos; zero alocações por quadro. */
  passo(dt, menino = null) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.05) : 0
    if (d <= 0) return this.bichos
    this._tempo += d

    const temMenino = Boolean(menino && Number.isFinite(menino.x) && Number.isFinite(menino.z))
    const mx = temMenino ? menino.x : 1e6
    const mz = temMenino ? menino.z : 1e6
    const mv = temMenino && Number.isFinite(menino.v) ? abs(menino.v) : 0
    const acena = Boolean(temMenino && menino.acena)

    if (temMenino && mv < 0.22) this._meninoParado = min(20, this._meninoParado + d)
    else this._meninoParado = 0

    for (let i = 0; i < this.bichos.length; i++) {
      const b = this.bichos[i]
      const st = this._int[i]
      const pf = PERFIS[b.tipo]

      st.tempoAcao += d
      b.k = lim(st.tempoAcao / max(0.01, st.duracao), 0, 1)

      // Evolução contínua das vontades
      st.sono = lim(st.sono + d * (b.acao === 'dorme' ? -0.11 : 0.018))
      st.brincar = lim(st.brincar + d * (b.acao === 'rola' || b.acao === 'brinca' || b.acao === 'corre' ? -0.09 : 0.032))
      st.curiosidade = lim(st.curiosidade + d * (acena ? 0.24 : 0.012))
      st.medo = lim(st.medo - d * 0.22)

      // Relação com o menino
      const dxM = mx - b.x
      const dzM = mz - b.z
      const distM = temMenino ? hypot(dxM, dzM) : 1e6
      const alcancePerto = b.tipo === 'camelo' ? 9.5 : 8.0
      b.perto = temMenino ? lim(1 - distM / alcancePerto, 0, 1) : 0
      const meninoDentroRaio = temMenino && hypot(mx - st.ox, mz - st.oz) <= st.raio + 2.0

      // === 1. REAÇÃO AO MENINO ===
      const sustoDist = b.tipo === 'camelo' ? 3.2 : 6.8
      if (temMenino && distM < sustoDist && mv > 2.65) {
        st.medo = lim(st.medo + d * 1.4)
        st.fugaAtiva = true
        if (b.tipo === 'falcao') {
          st.pousando = false
          if (b.acao !== 'voa') {
            this._mudarAcao(b, st, 'voa', 7.5 + this._rng() * 5.0)
            st.altAlvo = 6.0 + this._rng() * 3.0
          }
        } else if (b.acao !== 'corre') {
          // Foge para o lado oposto do menino, respeitando o raio
          const afx = distM > 0.05 ? -dxM / distM : sin(b.ang)
          const afz = distM > 0.05 ? -dzM / distM : cos(b.ang)
          st.alvoX = b.x + afx * min(st.raio * 0.75, 5.5)
          st.alvoZ = b.z + afz * min(st.raio * 0.75, 5.5)
          this._mudarAcao(b, st, 'corre', 1.4 + this._rng() * 0.9)
        }
      } else if (b.tipo === 'feneco' && temMenino && meninoDentroRaio && distM < 7.5 && st.medo < 0.25) {
        // Se o menino ficar parado, o feneco aproxima-se e senta-se ao lado!
        if (this._meninoParado > 1.4) {
          if (distM > 1.55 && b.acao !== 'anda' && b.acao !== 'senta') {
            const angLado = atan2(b.x - mx, b.z - mz)
            st.alvoX = mx + sin(angLado) * 1.35
            st.alvoZ = mz + cos(angLado) * 1.35
            this._mudarAcao(b, st, 'anda', 3.5)
          } else if (distM <= 1.75 && b.acao !== 'senta' && b.acao !== 'rola') {
            this._mudarAcao(b, st, 'senta', 4.5 + this._rng() * 3.0)
          }
        } else if ((mv <= 2.2 || acena) && distM < 6.5 && b.acao !== 'brinca' && b.acao !== 'rola' && b.acao !== 'anda') {
          // Menino devagar ou acenando: chega perto e cheira!
          if (distM > 1.7) {
            const angLado = atan2(b.x - mx, b.z - mz)
            st.alvoX = mx + sin(angLado) * 1.45
            st.alvoZ = mz + cos(angLado) * 1.45
            this._mudarAcao(b, st, 'anda', 3.0)
          } else {
            this._mudarAcao(b, st, acena ? 'brinca' : 'olha', 2.6 + this._rng() * 1.8)
          }
        }
      } else if (b.tipo === 'camelo' && temMenino && meninoDentroRaio && distM < 6.5 && (mv <= 2.2 || acena)) {
        if (b.acao === 'dorme' && distM < 3.4) {
          this._mudarAcao(b, st, 'acorda', 1.6)
        } else if (acena && b.acao === 'olha' && distM > 2.4) {
          const angLado = atan2(b.x - mx, b.z - mz)
          st.alvoX = mx + sin(angLado) * 2.15
          st.alvoZ = mz + cos(angLado) * 2.15
          this._mudarAcao(b, st, 'anda', 3.5)
        }
      }

      // === 2. TROCA AUTÔNOMA DE AÇÃO AO FIM DO TEMPO ===
      if (st.tempoAcao >= st.duracao) {
        if (st.fugaAtiva) {
          // Após fugir, pára e espreita para o menino!
          st.fugaAtiva = false
          this._mudarAcao(b, st, 'olha', 2.2 + this._rng() * 1.8)
        } else if (b.tipo === 'feneco') {
          this._decidirFeneco(i, b, st)
        } else if (b.tipo === 'camelo') {
          this._decidirCamelo(b, st)
        } else if (b.tipo === 'lagarto') {
          this._decidirLagarto(b, st)
        } else {
          this._decidirFalcao(b, st)
        }
      }

      // === 3. MOVIMENTO E FÍSICA POR TIPO/AÇÃO ===
      if (b.tipo === 'falcao' && b.acao === 'voa') {
        st.angCirc += d * (0.48 + (i % 2) * 0.10)
        const tx = st.ox + sin(st.angCirc) * st.raioCirc
        const tz = st.oz + cos(st.angCirc) * st.raioCirc
        const ddx = tx - b.x
        const ddz = tz - b.z
        const angAlvo = atan2(ddx, ddz)
        b.ang = normAng(b.ang + normAng(angAlvo - b.ang) * min(1, d * pf.gira))
        const velAlvo = st.pousando ? 2.8 : (5.4 + sin(this._tempo * 0.7 + i) * 0.9)
        b.v += (velAlvo - b.v) * min(1, d * 2.5)
        b.x += sin(b.ang) * b.v * d
        b.z += cos(b.ang) * b.v * d
        if (st.pousando) {
          st.altVoo = max(0, st.altVoo - d * 2.2)
          if (st.altVoo <= 0.05) {
            st.altVoo = 0
            st.pousando = false
            this._mudarAcao(b, st, 'olha', 4.5 + this._rng() * 4.0)
          }
        } else {
          st.altVoo += (st.altAlvo - st.altVoo) * min(1, d * 1.4)
        }
      } else {
        // Se for falcão a pousar, desce suavemente até y = altura(x, z)
        if (b.tipo === 'falcao' && st.altVoo > 0.001) {
          st.altVoo = max(0, st.altVoo - d * 2.6)
        }
        // Se feneco está a perseguir parceiro em 'corre'/'brinca', atualiza o alvo para o parceiro!
        if (b.tipo === 'feneco' && st.parceiro >= 0 && (b.acao === 'corre' || b.acao === 'brinca')) {
          const parc = this.bichos[st.parceiro]
          if (parc) {
            const dp = hypot(parc.x - b.x, parc.z - b.z)
            if (dp < 1.15 && b.acao === 'corre') {
              this._mudarAcao(b, st, 'rola', 2.4 + this._rng() * 1.4)
            } else {
              st.alvoX = parc.x
              st.alvoZ = parc.z
            }
          }
        }

        const movendo = b.acao === 'anda' || b.acao === 'corre'
        if (movendo) {
          const ddx = st.alvoX - b.x
          const ddz = st.alvoZ - b.z
          const distAlvo = hypot(ddx, ddz)
          if (distAlvo < 0.45) {
            b.v *= max(0, 1 - d * 8)
            st.tempoAcao = st.duracao
          } else {
            const angAlvo = atan2(ddx, ddz)
            b.ang = normAng(b.ang + normAng(angAlvo - b.ang) * min(1, d * pf.gira))
            const velAlvo = b.acao === 'corre' ? pf.vCorre : pf.vAnda
            b.v += (velAlvo - b.v) * min(1, d * 5.0)
            b.x += sin(b.ang) * b.v * d
            b.z += cos(b.ang) * b.v * d
          }
        } else {
          b.v *= max(0, 1 - d * 9.0)
          if (b.v < 0.02) b.v = 0
        }
      }

      // === 4. LIMITES: NUNCA SAI DO RAIO E NUNCA ATRAVESSA O MENINO ===
      const rx = b.x - st.ox
      const rz = b.z - st.oz
      const rDist = hypot(rx, rz)
      if (rDist > st.raio) {
        const esc = st.raio / rDist
        b.x = st.ox + rx * esc
        b.z = st.oz + rz * esc
        // Aponta suavemente de volta para o centro do território
        const angCentro = atan2(-rx, -rz)
        b.ang = normAng(b.ang + normAng(angCentro - b.ang) * min(1, d * 5))
      }

      if (temMenino && st.altVoo < 0.6) {
        const px = b.x - mx
        const pz = b.z - mz
        const pd = hypot(px, pz)
        if (pd < pf.sepMenino) {
          const ux = pd > 1e-4 ? px / pd : sin(b.ang)
          const uz = pd > 1e-4 ? pz / pd : cos(b.ang)
          b.x = mx + ux * pf.sepMenino
          b.z = mz + uz * pf.sepMenino
          // Re-clamp ao raio caso o empurrão encoste na borda
          const rx2 = b.x - st.ox
          const rz2 = b.z - st.oz
          const r2 = hypot(rx2, rz2)
          if (r2 > st.raio) {
            b.x = st.ox + (rx2 / r2) * st.raio
            b.z = st.oz + (rz2 / r2) * st.raio
          }
        }
      }

      // === 5. ALTURA EXATA DO CHÃO + OLHAR DA CABEÇA ===
      const chaoY = this._altura(b.x, b.z)
      b.y = b.tipo === 'falcao' ? chaoY + st.altVoo : chaoY

      let olhaAlvo = 0
      if (b.acao === 'dorme') {
        olhaAlvo = 0
      } else if (temMenino && distM < alcancePerto) {
        const angM = atan2(mx - b.x, mz - b.z)
        olhaAlvo = lim(normAng(angM - b.ang), -0.95, 0.95)
      } else if (b.acao === 'olha' || b.acao === 'senta') {
        olhaAlvo = sin(this._tempo * 1.15 + i * 2.1) * 0.58
      }
      b.olha += (olhaAlvo - b.olha) * min(1, d * 4.5)
    }

    return this.bichos
  }

  _decidirFeneco(idx, b, st) {
    st.parceiro = -1
    if (b.acao === 'dorme') {
      this._mudarAcao(b, st, 'acorda', 1.2)
      return
    }
    if (b.acao === 'acorda') {
      this._mudarAcao(b, st, 'espreguica', 2.0)
      return
    }
    const r = this._rng()
    if (st.sono > 0.72 && r < 0.55) {
      this._mudarAcao(b, st, 'dorme', 6.0 + this._rng() * 5.0)
      return
    }
    // Dois fenecos perseguem-se e rolam juntos!
    const parc = this._acharFenecoParceiro(idx)
    if (parc >= 0 && st.brincar > 0.45 && r < 0.52) {
      st.parceiro = parc
      this._mudarAcao(b, st, r < 0.30 ? 'corre' : 'brinca', 2.6 + this._rng() * 2.0)
      return
    }
    if (r < 0.18) {
      this._mudarAcao(b, st, 'rola', 2.6 + this._rng() * 1.6)
    } else if (r < 0.34) {
      this._mudarAcao(b, st, 'cava', 2.2 + this._rng() * 1.5)
    } else if (r < 0.48) {
      this._mudarAcao(b, st, 'senta', 3.0 + this._rng() * 2.5)
    } else if (r < 0.62) {
      this._mudarAcao(b, st, 'olha', 2.2 + this._rng() * 1.8)
    } else if (r < 0.85) {
      this._escolherDestino(st, 0.25, 0.85)
      this._mudarAcao(b, st, 'anda', 3.2 + this._rng() * 2.4)
    } else {
      this._escolherDestino(st, 0.35, 0.88)
      this._mudarAcao(b, st, 'corre', 2.0 + this._rng() * 1.4)
    }
  }

  _decidirCamelo(b, st) {
    if (b.acao === 'dorme' || b.acao === 'senta') {
      if (this._rng() < 0.55) this._mudarAcao(b, st, 'acorda', 2.0)
      else this._mudarAcao(b, st, b.acao === 'senta' ? 'dorme' : 'senta', 5.5 + this._rng() * 4.5)
      return
    }
    if (b.acao === 'acorda') {
      this._mudarAcao(b, st, 'espreguica', 2.4)
      return
    }
    const r = this._rng()
    if (st.sono > 0.65 && r < 0.45) {
      this._mudarAcao(b, st, 'senta', 5.0 + this._rng() * 4.0)
    } else if (r < 0.52) {
      this._mudarAcao(b, st, 'olha', 3.5 + this._rng() * 3.5) // pára e rumina!
    } else {
      this._escolherDestino(st, 0.20, 0.80)
      this._mudarAcao(b, st, 'anda', 4.5 + this._rng() * 4.0)
    }
  }

  _decidirLagarto(b, st) {
    if (b.acao === 'corre' || b.acao === 'anda') {
      // Corre em arranques curtos e pára alerta!
      this._mudarAcao(b, st, 'olha', 2.0 + this._rng() * 2.8)
      return
    }
    const r = this._rng()
    if (r < 0.58) {
      this._escolherDestino(st, 0.22, 0.85)
      this._mudarAcao(b, st, r < 0.44 ? 'corre' : 'anda', 0.85 + this._rng() * 0.95)
    } else if (r < 0.80) {
      this._mudarAcao(b, st, 'espreguica', 2.4 + this._rng() * 1.6)
    } else {
      this._mudarAcao(b, st, 'dorme', 4.0 + this._rng() * 3.5)
    }
  }

  _decidirFalcao(b, st) {
    const r = this._rng()
    if (b.acao === 'voa') {
      // Inicia planeio suave até tocar y = altura(x, z) antes de dobrar as asas
      if (!st.pousando && (st.sono > 0.42 || r < 0.42)) {
        st.pousando = true
        st.altAlvo = 0
        st.duracao = st.tempoAcao + 6.0
      } else {
        st.pousando = false
        st.altAlvo = 4.6 + this._rng() * 4.5
        this._mudarAcao(b, st, 'voa', 6.5 + this._rng() * 5.0)
      }
      return
    }
    if (b.acao === 'dorme') {
      this._mudarAcao(b, st, 'acorda', 1.4)
      return
    }
    if (r < 0.58) {
      st.pousando = false
      st.altAlvo = 5.2 + this._rng() * 4.2
      this._mudarAcao(b, st, 'voa', 8.0 + this._rng() * 6.0)
    } else if (r < 0.82) {
      this._mudarAcao(b, st, 'espreguica', 2.2 + this._rng() * 1.4)
    } else {
      this._mudarAcao(b, st, 'dorme', 4.5 + this._rng() * 3.5)
    }
  }
}
