// Fase 4 — Alto do Moinho → Cozinha do Moinho → Enseada da Lua.
// API do contrato: criarLugares(T, mats, pecas) -> { grupo, cozinha, colisores, luzes, atualizar(t, dt, jogo) }
import { construirCascaCozinha } from './lugares/casca.js'
import { construirMoveisCozinha } from './lugares/moveis.js'
import { construirLoucaCozinha } from './lugares/louca.js'
import { construirEngrenagemERelogio } from './lugares/engrenagem.js'
import { construirMoinho } from './lugares/moinho.js'
import { construirFarolEVigilia } from './lugares/farol.js'
import { construirPraiaEExtras } from './lugares/praia.js'

/** Constrói todos os lugares de fora (`grupo`) e a cozinha em escala 10x (`cozinha`). */
export function criarLugares(T, mats = {}, pecas = {}) {
  const grupo = new T.Group()
  grupo.name = 'fase4-exterior'

  const cozinha = new T.Group()
  cozinha.name = 'fase4-cozinha'

  const colisores = []
  const luzes = []
  const ctx = { T, mats, pecas: pecas || {}, grupo, cozinha, colisores, luzes }

  // 1. Cozinha do moinho (escala 10x em x = 300, grupo próprio)
  construirCascaCozinha(ctx)
  const atMoveis = construirMoveisCozinha(ctx)
  const atTorroes = construirLoucaCozinha(ctx)
  const atEngRel = construirEngrenagemERelogio(ctx)

  // 2. Exterior: Alto do Moinho, Farol + Vigília e Enseada da Lua (conchas, rochas, pá, cata-ventos, argolas)
  const atMoinho = construirMoinho(ctx)
  const atFarol = construirFarolEVigilia(ctx)
  const atPraia = construirPraiaEExtras(ctx)

  function atualizar(t = 0, dt = 0, jogo = undefined) {
    atMoveis(t)
    atTorroes(t, jogo)
    atEngRel(t, dt, jogo)
    atMoinho(t, dt, jogo)
    atFarol(t, dt, jogo)
    atPraia(t, dt, jogo)
  }

  // Garante estado inicial coerente mesmo antes do primeiro quadro com jogo definido
  atualizar(0, 0, undefined)

  return { grupo, cozinha, colisores, luzes, atualizar }
}
