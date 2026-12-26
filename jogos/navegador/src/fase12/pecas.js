// Peças da Fase 12 — Abismo Esquecido (O Segredo das Oito Ilhas).
// criarPecas(T, mats) devolve todas as fábricas na origem, base em y = 0, viradas para +z,
// com materiais e geometrias partilhados e setIndex sempre em array simples.
import { criarMatsFase12 } from './pecas/base12.js'
import { prepararMoldura } from './pecas/molduras.js'
import {
  prepararCasa, prepararCipreste, prepararOliveira, prepararArbusto,
  prepararTufoFlores, prepararVeleiro, prepararVila, prepararCavalete, prepararGizGrande,
} from './pecas/costa.js'
import {
  prepararFarol, prepararColuna, prepararElo, prepararCristal,
  prepararMesaDobra, prepararArcoAurora,
} from './pecas/abismo.js'
import { prepararSombra } from './pecas/sombra.js'

/** Cria o conjunto de fábricas de peças da Fase 12 com materiais e geometrias partilhados. */
export function criarPecas(T, mats = {}) {
  const m12 = criarMatsFase12(T, mats)
  return {
    moldura: prepararMoldura(T, m12),
    casa: prepararCasa(T, m12),
    cipreste: prepararCipreste(T, m12),
    oliveira: prepararOliveira(T, m12),
    arbusto: prepararArbusto(T, m12),
    tufoFlores: prepararTufoFlores(T, m12),
    veleiro: prepararVeleiro(T, m12),
    vila: prepararVila(T, m12),
    cavalete: prepararCavalete(T, m12),
    gizGrande: prepararGizGrande(T, m12),
    farol: prepararFarol(T, m12),
    coluna: prepararColuna(T, m12),
    elo: prepararElo(T, m12),
    cristal: prepararCristal(T, m12),
    mesaDobra: prepararMesaDobra(T, m12),
    arcoAurora: prepararArcoAurora(T, m12),
    sombra: prepararSombra(T, m12),
  }
}
