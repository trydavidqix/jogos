// Fase 5 — Forte da Ressaca.
// API do contrato: criarLugares(T, mats, pecas) -> { grupo, colisores, luzes, atualizar(t, dt, jogo) }
import { criarMatsFase5 } from './lugares/base5.js'
import { construirNavios } from './lugares/navios.js'
import { construirCaisEPassadico } from './lugares/cais.js'
import { construirForteETorre } from './lugares/forte.js'
import { construirObstaculosETesouros } from './lugares/obstaculos.js'
import { construirVila } from './lugares/vila.js'

/** Constrói todos os lugares da Fase 5 agrupados por trecho para culling limpo. */
export function criarLugares(T, mats = {}, pecas = {}) {
  const grupo = new T.Group()
  grupo.name = 'fase5-lugares'

  const colisores = []
  const luzes = []
  const m5 = criarMatsFase5(T, mats)
  const ctx = { T, mats, pecas: pecas || {}, grupo, colisores, luzes, m5 }

  // 1. Navios e destroços (escuna, galeão, chata, destroços)
  const atNavios = construirNavios(ctx)
  // 2. Cais de pedra, passadiço e molinete
  const atCais = construirCaisEPassadico(ctx)
  // 3. Forte (rampa, muralha, ponte levadiça) e praça da torre (lanterna, arco, ficha de frete)
  const atForte = construirForteETorre(ctx)
  // 4. Obstáculos da fuga, conchinhas e tesouros
  const atObs = construirObstaculosETesouros(ctx)
  // 5. Vila do cais (casas de pescadores, barcos virados, redes, covos e colisores)
  construirVila(ctx)

  function atualizar(t = 0, dt = 0, jogo = undefined) {
    atNavios(t, dt, jogo)
    atCais(t, dt, jogo)
    atForte(t, dt, jogo)
    atObs(t, dt, jogo)
  }

  // Garante estado inicial coerente mesmo quando jogo vem undefined
  atualizar(0, 0, undefined)

  return { grupo, colisores, luzes, atualizar }
}
