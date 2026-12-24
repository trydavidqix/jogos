// Peças 3D da Luta de Legumes (minijogo da feira de Valdora — O Segredo das Oito Ilhas).
// API: criarPecas(T, mats) -> { lutador, membro, bancada, publico }
import { criarMatsLuta } from './pecas/baseLuta.js'
import { prepararLutador, prepararMembro } from './pecas/lutadores.js'
import { prepararBancada, prepararPublico } from './pecas/bancada.js'

/** Cria o conjunto de fábricas de peças da Luta de Legumes com materiais e geometrias partilhados. */
export function criarPecas(T, mats = {}) {
  const mL = criarMatsLuta(T, mats)
  return {
    lutador: prepararLutador(T, mL),
    membro: prepararMembro(T, mL),
    bancada: prepararBancada(T, mL),
    publico: prepararPublico(T, mL),
  }
}
