// Peças da Fase 11 — Deserto dos Ecos (O Segredo das Oito Ilhas).
// API: criarPecas(T, mats) -> { mandibula, tornado, carro, duna, ruina, espelho, relogioSol, ponte, cacto, vespa }
// Cada fábrica cria { grupo, atualizar(t, dt, estado) } na origem, base em y = 0, virada para +z.
// vespa(tipo) devolve { geometrias, materiais, atualizar } para InstancedMesh (<= 2 geos, <= 700 tris).
import { criarMatsFase11 } from './pecas/base11.js'
import { prepararMandibula, prepararTornado, prepararCarro } from './pecas/mandibula.js'
import {
  prepararEspelho, prepararRelogioSol, prepararDuna, prepararRuina, prepararPonte, prepararCacto,
} from './pecas/deserto.js'
import { prepararVespa } from './pecas/vespa.js'

/** Cria o conjunto de fábricas de peças da Fase 11 com materiais e geometrias partilhados. */
export function criarPecas(T, mats = {}) {
  const m11 = criarMatsFase11(T, mats)
  return {
    mandibula: prepararMandibula(T, m11),
    tornado: prepararTornado(T, m11),
    carro: prepararCarro(T, m11),
    duna: prepararDuna(T, m11),
    ruina: prepararRuina(T, m11),
    espelho: prepararEspelho(T, m11),
    relogioSol: prepararRelogioSol(T, m11),
    ponte: prepararPonte(T, m11),
    cacto: prepararCacto(T, m11),
    vespa: prepararVespa(T, m11),
  }
}
