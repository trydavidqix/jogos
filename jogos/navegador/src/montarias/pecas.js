// Peças 3D do Vale das Montarias (O Segredo das Oito Ilhas).
// criarPecas(T, mats) devolve as 20 fábricas de peças com origem no chão (y = 0) ao centro,
// geometrias e materiais partilhados, até 6 mil triângulos por peça, sem luzes novas nem sombras à mão.
import { criarMatsMontarias } from './pecas/baseM.js'
import { prepararSela, prepararNinho, prepararOvo, prepararPetisco } from './pecas/selas.js'
import { prepararFeto, prepararCicadacea, prepararAraucaria, prepararOsso } from './pecas/flora.js'
import { prepararColuna, prepararTemplo, prepararEstatua, prepararPira, prepararAlvo } from './pecas/grecia.js'
import {
  prepararPedraRachada, prepararTronco, prepararPortao,
  prepararPortaCoral, prepararCoral, prepararArgola, prepararPlaca,
} from './pecas/provas.js'

/** Cria o catálogo de peças 3D partilhadas do Vale das Montarias. */
export function criarPecas(T, mats = {}) {
  const mM = criarMatsMontarias(T, mats)
  return {
    sela: prepararSela(T, mM),
    ninho: prepararNinho(T, mM),
    ovo: prepararOvo(T, mM),
    petisco: prepararPetisco(T, mM),
    feto: prepararFeto(T, mM),
    cicadacea: prepararCicadacea(T, mM),
    araucaria: prepararAraucaria(T, mM),
    osso: prepararOsso(T, mM),
    coluna: prepararColuna(T, mM),
    templo: prepararTemplo(T, mM),
    estatua: prepararEstatua(T, mM),
    pira: prepararPira(T, mM),
    alvo: prepararAlvo(T, mM),
    pedraRachada: prepararPedraRachada(T, mM),
    tronco: prepararTronco(T, mM),
    portao: prepararPortao(T, mM),
    portaCoral: prepararPortaCoral(T, mM),
    coral: prepararCoral(T, mM),
    argola: prepararArgola(T, mM),
    placa: prepararPlaca(T, mM),
  }
}
