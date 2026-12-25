// Peças do Final — Porto das Velas ao anoitecer (O Segredo das Oito Ilhas).
// criarPecas(T, mats) devolve todas as fábricas na origem, base em y = 0, viradas para +z,
// com materiais e geometrias partilhados e setIndex sempre com array simples.
import { criarMatsFinal } from './pecas/baseF.js'
import { prepararLanterna } from './pecas/lanternas.js'
import { prepararReliquia } from './pecas/reliquias.js'
import { prepararTroco, prepararEstaca, prepararEntrada } from './pecas/cais.js'
import { prepararFarol, prepararMesaLente, prepararNovelo } from './pecas/farol.js'
import {
  prepararBanca, prepararMesaFesta, prepararBandeirolas,
  prepararBarquinho, prepararCaixotes, prepararLanternaPapel,
} from './pecas/festa.js'
import { prepararPorta, prepararBotas, prepararBoia, prepararBiscoito } from './pecas/memoria.js'

/** Cria o conjunto de fábricas de peças da festa final no Porto das Velas. */
export function criarPecas(T, mats = {}) {
  const mF = criarMatsFinal(T, mats)
  return {
    lanterna: prepararLanterna(T, mF),
    reliquia: prepararReliquia(T, mF),
    troco: prepararTroco(T, mF),
    estaca: prepararEstaca(T, mF),
    entrada: prepararEntrada(T, mF),
    farol: prepararFarol(T, mF),
    mesaLente: prepararMesaLente(T, mF),
    novelo: prepararNovelo(T, mF),
    banca: prepararBanca(T, mF),
    mesaFesta: prepararMesaFesta(T, mF),
    bandeirolas: prepararBandeirolas(T, mF),
    barquinho: prepararBarquinho(T, mF),
    caixotes: prepararCaixotes(T, mF),
    lanternaPapel: prepararLanternaPapel(T, mF),
    porta: prepararPorta(T, mF),
    botas: prepararBotas(T, mF),
    boia: prepararBoia(T, mF),
    biscoito: prepararBiscoito(T, mF),
  }
}
