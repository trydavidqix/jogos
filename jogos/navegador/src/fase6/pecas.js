// Peças da Fase 6 — Reino de Valdora (feira antiga).
// API: criarPecas(T, mats) -> { rival, cavaleiro, gatos, mira, cenoura, banca, casa }
// Cada fábrica cria { grupo, atualizar(t, dt, estado) } na origem, base em y = 0, virada para +z.
import { criarMatsPecas } from './pecas/base6.js'
import { prepararRival } from './pecas/rival.js'
import { prepararCavaleiro } from './pecas/cavaleiro.js'
import { prepararGatos } from './pecas/gatos.js'
import { prepararMira, prepararCenoura } from './pecas/mira.js'
import { prepararBanca, prepararCasa } from './pecas/feira.js'

/** Cria o conjunto de fábricas de peças da Fase 6 com materiais e geometrias partilhados. */
export function criarPecas(T, mats = {}) {
  const m6 = criarMatsPecas(T, mats)
  return {
    rival: prepararRival(T, m6),
    cavaleiro: prepararCavaleiro(T, m6),
    gatos: prepararGatos(T, m6),
    mira: prepararMira(T, m6),
    cenoura: prepararCenoura(T, m6),
    banca: prepararBanca(T, m6),
    casa: prepararCasa(T, m6),
  }
}
