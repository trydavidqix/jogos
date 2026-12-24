// Peças da Fase 9 — Cordilheira de Cristal (O Segredo das Oito Ilhas).
// API: criarPecas(T, mats) -> { lobo, trotinete, helicoptero, cabana, objeto, sino, braseiro, cristal, pegada, floco }
// Cada fábrica cria { grupo, atualizar(t, dt, estado) } na origem, base em y = 0, virada para +z.
// floco(tipo) devolve { geometrias, materiais, atualizar } para InstancedMesh (<= 2 geos, <= 700 tris).
import { criarMatsFase9 } from './pecas/base9.js'
import { prepararLobo } from './pecas/lobo.js'
import { prepararTrotinete, prepararHelicoptero } from './pecas/veiculos.js'
import { prepararCabana, prepararObjeto } from './pecas/cabana.js'
import {
  prepararSino, prepararBraseiro, prepararCristal, prepararPegada,
} from './pecas/enigmas.js'
import { prepararFloco } from './pecas/floco.js'

/** Cria o conjunto de fábricas de peças da Fase 9 com materiais e geometrias partilhados. */
export function criarPecas(T, mats = {}) {
  const m9 = criarMatsFase9(T, mats)
  return {
    lobo: prepararLobo(T, m9),
    trotinete: prepararTrotinete(T, m9),
    helicoptero: prepararHelicoptero(T, m9),
    cabana: prepararCabana(T, m9),
    objeto: prepararObjeto(T, m9),
    sino: prepararSino(T, m9),
    braseiro: prepararBraseiro(T, m9),
    cristal: prepararCristal(T, m9),
    pegada: prepararPegada(T, m9),
    floco: prepararFloco(T, m9),
  }
}
