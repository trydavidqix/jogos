// Peças da Fase 8 — Coração Vulcânico (O Segredo das Oito Ilhas).
// API: criarPecas(T, mats) -> { brasa, carrinho, pista, valvula, engrenagem, molde, balanca, porta, besouro }
// Cada fábrica cria { grupo, atualizar(t, dt, estado) } na origem, base em y = 0, virada para +z.
// besouro(tipo) devolve { geometrias, materiais, atualizar } para InstancedMesh (<= 2 geos, <= 700 tris).
import { criarMatsFase8 } from './pecas/base8.js'
import { prepararBrasa } from './pecas/brasa.js'
import { prepararCarrinho } from './pecas/carrinho.js'
import { prepararPista } from './pecas/pista.js'
import {
  prepararValvula, prepararEngrenagem, prepararMolde, prepararBalanca, prepararPorta,
} from './pecas/enigmas.js'
import { prepararBesouro } from './pecas/besouro.js'

/** Cria o conjunto de fábricas de peças da Fase 8 com materiais e geometrias partilhados. */
export function criarPecas(T, mats = {}) {
  const m8 = criarMatsFase8(T, mats)
  return {
    brasa: prepararBrasa(T, m8),
    carrinho: prepararCarrinho(T, m8),
    pista: prepararPista(T, m8),
    valvula: prepararValvula(T, m8),
    engrenagem: prepararEngrenagem(T, m8),
    molde: prepararMolde(T, m8),
    balanca: prepararBalanca(T, m8),
    porta: prepararPorta(T, m8),
    besouro: prepararBesouro(T, m8),
  }
}
