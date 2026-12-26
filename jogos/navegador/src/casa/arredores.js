// Arredores 3D das casas das 7 outras ilhas de O Segredo das Oito Ilhas (20 a 160 m).
// API do contrato: criarArredores(T, id) -> { grupo, atualizar(t, dt, { noite, calmo, camera }), liberar() }
// Metros, Y para cima; círculo de 17 m à volta de (2,5; 0; 2,5) livre para a casa do Claude.
import { criarArredoresForte } from './arredores/forte.js'
import { criarArredoresValdora } from './arredores/valdora.js'
import { criarArredoresFloresta } from './arredores/floresta.js'
import { criarArredoresForja } from './arredores/forja.js'
import { criarArredoresGeada } from './arredores/geada.js'
import { criarArredoresCeleste } from './arredores/celeste.js'
import { criarArredoresEcos } from './arredores/ecos.js'

const FABRICAS = {
  forte: criarArredoresForte,
  valdora: criarArredoresValdora,
  floresta: criarArredoresFloresta,
  forja: criarArredoresForja,
  geada: criarArredoresGeada,
  celeste: criarArredoresCeleste,
  ecos: criarArredoresEcos,
}

export const ILHAS_ARREDORES = Object.keys(FABRICAS)

/** Cria o cenário de arredores (20 a 160 m) e partículas aéreas para a ilha `id`. */
export function criarArredores(T, id) {
  const chave = typeof id === 'string' ? id.toLowerCase() : ''
  const fn = FABRICAS[chave]
  if (fn) return fn(T)

  const grupo = new T.Group()
  grupo.name = `arredores-${chave || 'vazio'}`
  return {
    grupo,
    atualizar() {},
    liberar() {},
  }
}
