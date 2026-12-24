// Peças da Fase 7 — Floresta dos Antigos.
// API: criarPecas(T, mats) -> { cervo, furgao, encomenda, salgueiro, cogumelo, gota, capim, bichinho }
// Cada fábrica cria { grupo, atualizar(t, dt, estado) } na origem, base em y = 0, virada para +z.
// bichinho(tipo) devolve { geometrias, materiais, atualizar } para InstancedMesh (<= 2 geos, <= 700 tris).
import { criarMatsFase7 } from './pecas/base7.js'
import { prepararCervo } from './pecas/cervo.js'
import { prepararFurgao, prepararEncomenda } from './pecas/furgao.js'
import { prepararSalgueiro, prepararCogumelo, prepararGota, prepararCapim } from './pecas/floresta.js'
import { prepararBichinho } from './pecas/bichinho.js'

/** Cria o conjunto de fábricas de peças da Fase 7 com materiais e geometrias partilhados. */
export function criarPecas(T, mats = {}) {
  const m7 = criarMatsFase7(T, mats)
  return {
    cervo: prepararCervo(T, m7),
    furgao: prepararFurgao(T, m7),
    encomenda: prepararEncomenda(T, m7),
    salgueiro: prepararSalgueiro(T, m7),
    cogumelo: prepararCogumelo(T, m7),
    gota: prepararGota(T),
    capim: prepararCapim(T, m7),
    bichinho: prepararBichinho(T),
  }
}
