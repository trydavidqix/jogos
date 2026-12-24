// Peças da Fase 10 — Arquipélago Celestial (O Segredo das Oito Ilhas).
// API: criarPecas(T, mats) -> { montaria, serpe, argola, luzinha, penhasco, cascata, ponte, roda, astrolabio, espelho, varinha, vespa }
// Cada fábrica cria { grupo, atualizar(t, dt, estado) } na origem, base em y = 0, virada para +z.
// luzinha() e vespa(tipo) devolvem { geometrias, materiais, atualizar } para InstancedMesh.
import { criarMatsFase10 } from './pecas/base10.js'
import { prepararMontaria, prepararSerpe } from './pecas/criaturas.js'
import {
  prepararPenhasco, prepararCascata, prepararArgola, prepararLuzinha,
} from './pecas/ceu.js'
import {
  prepararPonte, prepararRoda, prepararAstrolabio, prepararEspelho, prepararVarinha,
} from './pecas/pontes.js'
import { prepararVespa } from './pecas/vespa.js'

/** Cria o conjunto de fábricas de peças da Fase 10 com materiais e geometrias partilhados. */
export function criarPecas(T, mats = {}) {
  const m10 = criarMatsFase10(T, mats)
  return {
    montaria: prepararMontaria(T, m10),
    serpe: prepararSerpe(T, m10),
    argola: prepararArgola(T, m10),
    luzinha: prepararLuzinha(T, m10),
    penhasco: prepararPenhasco(T, m10),
    cascata: prepararCascata(T, m10),
    ponte: prepararPonte(T, m10),
    roda: prepararRoda(T, m10),
    astrolabio: prepararAstrolabio(T, m10),
    espelho: prepararEspelho(T, m10),
    varinha: prepararVarinha(T, m10),
    vespa: prepararVespa(T, m10),
  }
}
